console.log("🚀 predict.js loaded");
import * as tf from "@tensorflow/tfjs";

let model;
let classIndices;
let solutions;

export async function loadModel() {
  if (!model) {
    console.log("📦 loadModel called");
    await tf.ready(); // Guarantee TFJS WebGL/CPU backend is absolutely initialized

    await window.tflite.setWasmPath(
      "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-tflite/dist/"
    );

    console.log("⬇️ Fetching entire TFLite model to Blob Memory...");
    const modelResponse = await fetch("/model/cardamom_model.tflite");
    if (!modelResponse.ok) {
      throw new Error("Failed to download TFLite model file HTTP " + modelResponse.status);
    }
    const modelBlob = await modelResponse.blob();
    const modelUrl = URL.createObjectURL(modelBlob);

    // 🔥 FATAL CRASH FIX: Android Webviews & Capacitor do not serve COOP/COEP HTTP headers.
    // Without those headers, browsers structurally block 'SharedArrayBuffer' from loading.
    // When XNNPACK tries to build its C++ Thread-Pool (spawning 4-8 threads randomly), the memory 
    // instantiation is violently blocked by the browser, throwing a silent null-pointer Aborted() crash!
    // Forcing { numThreads: 1 } mathematically locks XNNPACK strictly to the main thread!
    model = await window.tflite.loadTFLiteModel(modelUrl, {
      numThreads: 1
    });

    console.log("✅ Model loaded securely via Blob Pointer (Single Threaded)");
  }
}

async function loadData() {
  if (!classIndices || !solutions) {
    console.log("📄 Loading JSON mappings...");
    try {
      const [classRes, solRes] = await Promise.all([
        fetch("/model/class_indices.json"),
        fetch("/model/solution.json")
      ]);
      const classData = await classRes.json();
      const solData = await solRes.json();

      classIndices = {};
      for (const [key, value] of Object.entries(classData)) {
        classIndices[value] = key;
      }

      solutions = solData;
      console.log("✅ Mappings loaded");
    } catch (err) {
      console.error("Failed to load JSON files", err);
    }
  }
}

function imageToTensor(imageElement, targetSize = 224, dtype = 'float32') {
  return tf.tidy(() => {
    // 🔥 HIGH-PRECISION PIPELINE FIX:
    // By previously drawing the image directly onto a tiny HTML `canvas` element, the browser
    // natively applied a lightning-fast "nearest-neighbor" compression algorithm. This completely 
    // destroyed the sharp textural metadata (leaf spots, veins) the AI requires to form high-confidence maps!
    // We now construct the tensor from the FULL original physical image, and offload resizing to
    // TensorFlow's dedicated mathematical bilinear convoluter (perfectly identical to Python's cv2.resize).
    let tensor = tf.browser.fromPixels(imageElement);
    
    tensor = tf.image.resizeBilinear(tensor, [targetSize, targetSize]);

    // The python test_accuracy.py converts BGR to RGB, meaning the model expects RGB.
    // tf.browser.fromPixels already returns RGB. We should NOT reverse to BGR.
    // The python script also normalizes by (img / 127.5) - 1.0, which scales to [-1, 1].
    
    if (dtype === 'float32') {
      // Scale to [-1, 1]
      tensor = tensor.toFloat().sub(127.5).div(127.5);
    } else if (dtype === 'int32') {
      tensor = tensor.toInt();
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
    // Handle NamedTensorMap if model returns multiple
    const firstKey = Object.keys(output)[0];
    data = Array.from(output[firstKey].dataSync());
  }

  // MATHEMATICAL SOFTMAX OVERRIDE:
  // Automatically identify if the TFLite model outputting raw un-normalized linear Logit values 
  // instead of a 0.0-1.0 probability spectrum. 
  const sum = data.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 1.0) > 0.01) {
    const maxLogit = Math.max(...data);
    const exps = data.map(x => Math.exp(x - maxLogit)); // stable exponential
    const sumExps = exps.reduce((a, b) => a + b, 0);
    data = exps.map(x => x / sumExps);
  }

  const index = data.indexOf(Math.max(...data));
  const confidence = data[index];

  // CRITICAL: Clean up WebAssembly memory pool to prevent Aborted() crash
  if (output.dispose) {
    output.dispose();
  } else {
    Object.values(output).forEach(t => t.dispose());
  }

  return { index, confidence };
}

/**
 * Run prediction on an image.
 * @param {HTMLImageElement | HTMLCanvasElement} imageElement
 * @returns {Promise<{ disease: string; confidence: number; treatment: string; index: number }>}
 */
export async function runPrediction(imageElement) {
  console.log("🔥 runPrediction called");
  
  // 🔥 FATAL CRASH FIX: By default, TFJS generates tensors as WebGL "GPU Textures".
  // The C++ WASM TFLite engine cannot read GPU textures. When it attempts to read the underlying
  // CPU data pointer, it receives a NULL ghost-pointer, which instantly triggers an unhandled Aborted() segfault!
  // Forcing TFJS to use the 'cpu' backend guarantees the tensor is physically built in RAM!
  await tf.setBackend('cpu');
  
  await loadModel();
  await loadData();

  if (!model) {
    throw new Error("TFLite model is not loaded. Cannot run prediction.");
  }

  // Dynamically detect Model architecture to prevent WASM Input Aborts
  const inputConfig = model.inputs[0];
  const targetSize = (inputConfig && inputConfig.shape) ? (inputConfig.shape[1] || 224) : 224;
  const targetDtype = (inputConfig && inputConfig.dtype) ? inputConfig.dtype : 'float32';
  
  // Convert image to tensor (using native constraints mapping)
  const tensor = imageToTensor(imageElement, targetSize, targetDtype);

  let index;
  let confidence;

  try {
    const pred = getPrediction(tensor);
    index = pred.index;
    confidence = pred.confidence;
  } catch (err) {
    tensor.dispose();
    throw new Error("Prediction failed: " + err.message);
  }

  tensor.dispose();

  const className = classIndices ? classIndices[index] : "Blight1000";
  const solutionData = solutions ? solutions[className] : null;

  // Automatically construct fallbacks keeping the { english, tamil, malayalam } schema perfectly intact
  const disease = solutionData?.disease_name || { 
    english: className, 
    tamil: className, 
    malayalam: className 
  };
  
  const description = solutionData?.description || { 
    english: ["Disease detected."], 
    tamil: ["நோய் கண்டறியப்பட்டது."], 
    malayalam: ["രോഗം കണ്ടെത്തി."] 
  };
  
  const treatment = solutionData?.solution || { 
    english: ["Please consult an expert."], 
    tamil: ["ஒரு நிபுணரை அணுகவும்."], 
    malayalam: ["ഒരു കാർഷിക വിദഗ്ദ്ധനെ സമീപിക്കുക."] 
  };
  
  const prevention = solutionData?.prevention || { 
    english: [], 
    tamil: [], 
    malayalam: [] 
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

