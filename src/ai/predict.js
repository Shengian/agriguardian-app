import * as tf from "@tensorflow/tfjs";
import * as tflite from "@tensorflow/tfjs-tflite/dist/tf-tflite.fesm.js";

/**
 * Preprocessing configuration for the active .tflite model.
 * - "raw_0_255": RGB float32 in [0, 255] (used by current EfficientNetB0 model,
 *   which embeds Rescaling(1/255) + ImageNet Normalization inside the TFLite graph).
 * - "neg1_to_1": RGB float32 in [-1, 1] via (x - 127.5) / 127.5 (standard MobileNetV2
 *   when exported without an internal Rescaling layer).
 * - "zero_to_1": RGB float32 in [0, 1] via x / 255.
 */
export const MODEL_PREPROCESSING = "raw_0_255";

let model = null;
let modelLoadPromise = null;
let classIndices = null;
let solutions = null;
let dataLoadPromise = null;

export async function loadModel() {
  if (model) return model;
  if (modelLoadPromise) return modelLoadPromise;

  modelLoadPromise = (async () => {
    if (tf.getBackend() !== "cpu") {
      await tf.setBackend("cpu");
    }
    await tf.ready();

    // Serve WASM runtime locally from public/tflite/ so inference works completely offline.
    tflite.setWasmPath("/tflite/");

    const modelResponse = await fetch("/model/cardamom_model.tflite");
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
    const warmupShape = (inputCfg?.shape || [1, 224, 224, 3]).map((d) => (d > 0 ? d : 1));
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

async function loadData() {
  if (classIndices && solutions) return;
  if (dataLoadPromise) return dataLoadPromise;

  dataLoadPromise = (async () => {
    const [classRes, solRes] = await Promise.all([
      fetch("/model/class_indices.json"),
      fetch("/model/solution.json"),
    ]);

    if (!classRes.ok) {
      throw new Error(`Failed to load class_indices.json (HTTP ${classRes.status})`);
    }
    if (!solRes.ok) {
      throw new Error(`Failed to load solution.json (HTTP ${solRes.status})`);
    }

    const classData = await classRes.json();
    const solData = await solRes.json();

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

function imageToTensor(imageElement, targetSize = 224, dtype = "float32") {
  return tf.tidy(() => {
    // Build tensor from the full image in RGB order and use TF bilinear resize
    // to match Python PIL/OpenCV bilinear resizing without canvas downscaling blur.
    let tensor = tf.browser.fromPixels(imageElement);
    tensor = tf.image.resizeBilinear(tensor, [targetSize, targetSize]);

    if (dtype === "int32") {
      tensor = tensor.toInt();
    } else {
      tensor = tensor.toFloat();
      if (MODEL_PREPROCESSING === "neg1_to_1") {
        tensor = tensor.sub(127.5).div(127.5);
      } else if (MODEL_PREPROCESSING === "zero_to_1") {
        tensor = tensor.div(255.0);
      }
      // "raw_0_255": keep RGB float32 values in [0, 255].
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
  // Force TFJS 'cpu' backend so tensors stay in RAM accessible to the C++ TFLite WASM runtime.
  if (tf.getBackend() !== "cpu") {
    await tf.setBackend("cpu");
  }

  await Promise.all([loadModel(), loadData()]);

  if (!model) {
    throw new Error("TFLite model is not loaded. Cannot run prediction.");
  }

  const inputConfig = model.inputs[0];
  const targetSize = inputConfig?.shape?.[1] || 224;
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
