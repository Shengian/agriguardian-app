# Model Integration Guide (For Interns & Maintainers)

The AgriGuardian app runs TensorFlow Lite (`.tflite`) inference **offline inside the app** using `src/ai/predict.js` and local WASM files in `public/tflite/`.

## Files You Edit When Replacing the Model
All model assets live in **`public/model/`**:

| File | Purpose |
| :--- | :--- |
| `public/model/cardamom_model.tflite` | Compiled TFLite binary (`TFL3`, built-in TFLite ops only—no Flex / `SELECT_TF_OPS`) |
| `public/model/model_config.json` | Tells `predict.js` the preprocessing mode, channel order, and input size |
| `public/model/class_indices.json` | Maps exact class keys to output indices `0..N-1` |
| `public/model/solution.json` | Multilingual (`english`, `tamil`, `malayalam`) descriptions, treatments, and prevention tips per class key |

> **Important:** You normally do **not** need to edit `src/ai/predict.js` or `src/pages/CameraAI.jsx` when swapping in a new model—updating the 4 files inside `public/model/` is enough.

---

## Required Model Specifications (e.g. MobileNetV2)
- **Format:** `.tflite` exported with `tf.lite.OpsSet.TFLITE_BUILTINS` only.
- **Input Shape:** `[1, 224, 224, 3]` (NHWC). Any square size `H = W` is supported if `inputSize` in `model_config.json` matches.
- **Input Dtype:** `float32` (`FLOAT32`). Quantized `uint8`/`int8` input tensors are not enabled in `predict.js`.
- **Output Shape:** `[1, N]` (`float32`), where `N` matches the number of classes in `class_indices.json`.
- **Output Activation:** Softmax probabilities or raw logits (both work; `predict.js` applies softmax automatically if outputs do not sum to `1.0`).

---

## Choosing `preprocessing` in `public/model/model_config.json`
Check how your Keras/TensorFlow model was trained and exported:

1. **Standard Keras MobileNetV2 WITHOUT an internal `Rescaling` layer** (trained with `tf.keras.applications.mobilenet_v2.preprocess_input`, which expects `[-1.0, 1.0]`):
   ```json
   {
     "modelFile": "/model/cardamom_model.tflite",
     "preprocessing": "neg1_to_1",
     "colorOrder": "RGB",
     "inputSize": 224
   }
   ```
2. **Model WITH an internal `Rescaling` / `Normalization` layer inside the `.tflite` graph** (such as the current EfficientNetB0 model, expecting raw `[0, 255]`):
   ```json
   {
     "modelFile": "/model/cardamom_model.tflite",
     "preprocessing": "raw_0_255",
     "colorOrder": "RGB",
     "inputSize": 224
   }
   ```
3. **Model trained with simple `pixel / 255.0` scaling** (`[0.0, 1.0]`):
   Set `"preprocessing": "zero_to_1"`.

Getting `preprocessing` wrong will cause the model to output near-uniform garbage or collapse onto a single class!

---

## Verification Checklist Before Opening a Pull Request
1. Verify `class_indices.json` indices match the new model's training class order (`{"ClassKey": 0, ...}`).
2. Verify every key in `class_indices.json` exists in `solution.json` with `disease_name`, `description`, `solution`, and `prevention` in `english`, `tamil`, and `malayalam`.
3. Run the verification script:
   ```bash
   python scripts/verify_model.py
   ```
4. Build and test in the browser (`npm run build && npm run preview`) on at least one sample image from **every** class to confirm predictions and treatments render properly with zero console errors.
