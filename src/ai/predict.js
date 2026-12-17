import * as tf from "@tensorflow/tfjs";
import * as tflite from "@tensorflow/tfjs-tflite/dist/tf-tflite.fesm.js";

/**
 * Default model configuration (overridden at runtime by /model/model_config.json).
 * - "raw_0_255": RGB float32 in [0, 255] (EfficientNetB0 with internal Rescaling/Normalization).
 * - "neg1_to_1": RGB float32 in [-1, 1] via (x - 127.5) / 127.5 (standard MobileNetV2 without internal Rescaling).
 * - "zero_to_1": RGB float32 in [0, 1] via x / 255.
 */
const DEFAULT_MODEL_CONFIG = {
  modelFile: "/model/cardamom_model.tflite",
  preprocessing: "raw_0_255",
  colorOrder: "RGB",
  inputSize: 224,
};

let model = null;
let modelLoadPromise = null;
let modelConfig = { ...DEFAULT_MODEL_CONFIG };
let classIndices = null;
let solutions = null;
let dataLoadPromise = null;

async function loadData() {
  if (classIndices && solutions) return;
  if (dataLoadPromise) return dataLoadPromise;

  dataLoadPromise = (async () => {
    const [classRes, solRes, cfgRes] = await Promise.all([
      fetch("/model/class_indices.json"),
      fetch("/model/solution.json"),
      fetch("/model/model_config.json").catch(() => null),
    ]);

    if (!classRes.ok) {
      throw new Error(`Failed to load class_indices.json (HTTP ${classRes.status})`);
    }
    if (!solRes.ok) {
      throw new Error(`Failed to load solution.json (HTTP ${solRes.status})`);
    }

    const classData = await classRes.json();
    const solData = await solRes.json();

    if (cfgRes && cfgRes.ok) {
      const cfgData = await cfgRes.json();
      modelConfig = { ...DEFAULT_MODEL_CONFIG, ...cfgData };
    }

    const inverted = {};
    for (const [key, value] of Object.entries(classData)) {
      inverted[value] = key;
    }

    classIndices = inverted;
    solutions = solData;
  })().catch((err) => {
    dataLoadPromise = null;
    throw err;
  });

  return dataLoadPromise;
}

export async function loadModel() {
  await loadData();
  if (model) return model;
  if (modelLoadPromise) return modelLoadPromise;

  modelLoadPromise = (async () => {
    if (tf.getBackend() !== "cpu") {
      await tf.setBackend("cpu");
    }
    await tf.ready();

    // Serve WASM runtime locally from public/tflite/ so inference works offline.
    tflite.setWasmPath("/tflite/");

    const modelPath = modelConfig.modelFile || DEFAULT_MODEL_CONFIG.modelFile;
    const modelResponse = await fetch(modelPath);
    if (!modelResponse.ok) {
      throw new Error(`Failed to load TFLite model (HTTP ${modelResponse.status})`);
    }
    const modelBuffer = await modelResponse.arrayBuffer();

    // Force single-threaded XNNPACK: Android WebView / Capacitor does not serve COOP/COEP
    // headers, so SharedArrayBuffer is unavailable and multi-threading can abort.
    const loaded = await tflite.loadTFLiteModel(modelBuffer, { numThreads: 1 });

    // Warm up the WASM/XNNPACK runner once so the first user inference never returns
    // uninitialized/zeroed buffers (observed returning 33.3% uniform output on first call).
    const inputCfg = loaded.inputs?.[0];
    const warmupShape = (inputCfg?.shape || [1, modelConfig.inputSize || 224, modelConfig.inputSize || 224, 3]).map((d) =>
      d > 0 ? d : 1
    );
    const warmupDtype = inputCfg?.dtype === "int32" ? "int32" : "float32";
    const warmupInput = tf.zeros(warmupShape, warmupDtype);
    try {
      const warmupOut = loaded.predict(warmupInput);
      if (warmupOut?.dispose) {
        warmupOut.dispose();
      } else if (warmupOut) {
        Object.values(warmupOut).forEach((t) => t?.dispose?.());
      }
    } finally {
      warmupInput.dispose();
    }

    model = loaded;
    return model;
  })().catch((err) => {
    modelLoadPromise = null;
    throw err;
  });

  return modelLoadPromise;
}

function imageToTensor(imageElement, targetSize = 224, dtype = "float32") {
  return tf.tidy(() => {
    let tensor = tf.browser.fromPixels(imageElement);
    tensor = tf.image.resizeBilinear(tensor, [targetSize, targetSize]);

    if ((modelConfig.colorOrder || "RGB").toUpperCase() === "BGR") {
      tensor = tensor.reverse(-1);
    }

    if (dtype === "int32") {
      tensor = tensor.toInt();
    } else {
      tensor = tensor.toFloat();
      const mode = modelConfig.preprocessing || "raw_0_255";
      if (mode === "neg1_to_1") {
        tensor = tensor.sub(127.5).div(127.5);
      } else if (mode === "zero_to_1") {
        tensor = tensor.div(255.0);
      }
      // "raw_0_255": keep float32 values in [0, 255].
    }

    return tensor.expandDims(0);
  });
}

function getPrediction(tensor) {
  const output = model.predict(tensor);

  let data;
  if (output.dataSync) {
    data = Array.from(output.dataSync());
  } else {
    const firstKey = Object.keys(output)[0];
    data = Array.from(output[firstKey].dataSync());
  }

  // Apply softmax if model returns unnormalized logits instead of probabilities.
  const sum = data.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 1.0) > 0.01) {
    const maxLogit = Math.max(...data);
    const exps = data.map((x) => Math.exp(x - maxLogit));
    const sumExps = exps.reduce((a, b) => a + b, 0);
    data = exps.map((x) => x / sumExps);
  }

  const index = data.indexOf(Math.max(...data));
  const confidence = data[index];

  if (output.dispose) {
    output.dispose();
  } else {
    Object.values(output).forEach((t) => t.dispose());
  }

  return { index, confidence };
}

/**
 * Run on-device TFLite leaf disease prediction on an image.
 * @param {HTMLImageElement | HTMLCanvasElement} imageElement
 * @returns {Promise<{ disease: object; confidence: number; treatment: object; description: object; prevention: object; index: number }>}
 */
export async function runPrediction(imageElement) {
  if (tf.getBackend() !== "cpu") {
    await tf.setBackend("cpu");
  }

  await loadModel();

  if (!model) {
    throw new Error("TFLite model is not loaded. Cannot run prediction.");
  }

  const inputConfig = model.inputs[0];
  const targetSize = inputConfig?.shape?.[1] || modelConfig.inputSize || 224;
  const targetDtype = inputConfig?.dtype || "float32";

  const tensor = imageToTensor(imageElement, targetSize, targetDtype);

  let index;
  let confidence;

  try {
    const pred = getPrediction(tensor);
    index = pred.index;
    confidence = pred.confidence;
  } catch (err) {
    throw new Error(`Prediction failed: ${err.message}`);
  } finally {
    tensor.dispose();
  }

  const className = classIndices?.[index];
  if (!className) {
    throw new Error(`Predicted class index ${index} not found in class_indices.json`);
  }

  const solutionData = solutions?.[className] || null;

  const disease = solutionData?.disease_name || {
    english: className,
    tamil: className,
    malayalam: className,
  };

  const description = solutionData?.description || {
    english: ["Disease detected."],
    tamil: ["நோய் கண்டறியப்பட்டது."],
    malayalam: ["രോഗം കണ്ടെത്തി."],
  };

  const treatment = solutionData?.solution || {
    english: ["Please consult an expert."],
    tamil: ["ஒரு நிபுணரை அணுகவும்."],
    malayalam: ["ഒരു കാർഷിക വിദഗ്ദ്ധനെ സമീപിക്കുക."],
  };

  const prevention = solutionData?.prevention || {
    english: [],
    tamil: [],
    malayalam: [],
  };

  return {
    disease,
    confidence,
    treatment,
    description,
    prevention,
    index,
  };
}
