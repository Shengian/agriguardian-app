# AgriGuardian – Smart Crop Monitoring App

AgriGuardian is a React + Vite web and Android (Capacitor) application for cardamom crop monitoring, offline on-device leaf disease detection, live ESP32-CAM surveillance, and weather forecasting.

## Tech Stack
- **Frontend:** React 18, React Router v6, Vite 5
- **Mobile Container:** Capacitor 8 (`@capacitor/core`, `@capacitor/android`, `@capacitor/camera`)
- **On-Device AI:** TensorFlow.js (`@tensorflow/tfjs`) + TensorFlow.js TFLite WASM (`@tensorflow/tfjs-tflite`) with local WASM assets in `public/tflite/` (runs 100% offline)
- **Weather:** Open-Meteo Forecast & Geocoding APIs (`https://api.open-meteo.com`, `https://geocoding-api.open-meteo.com`)
- **Live Camera:** Direct HTTP MJPEG stream (`http://<ip>:81/stream` or `:8080/video`)

## Project Structure
- `src/ai/predict.js` — Offline TFLite loader, image preprocessing, warmup, and inference pipeline
- `src/pages/CameraAI.jsx` — Leaf capture/upload UI and multilingual (English/Tamil/Malayalam) treatment display
- `src/pages/LiveSurveillance.jsx` — Local ESP32-CAM / IP Webcam viewer
- `src/pages/Weather.jsx` — GPS and manual city weather forecast
- `src/pages/RobotDashboard.jsx` — Hardware deployment guide
- `public/model/` — Active `.tflite` model, `model_config.json`, `class_indices.json`, and `solution.json`
- `public/tflite/` — Bundled TFLite WASM runtime files for offline inference
- `android/` — Capacitor Android project

## Quick Start (Web)
```bash
npm install
npm run dev
```

To expose on local Wi-Fi for mobile browser testing:
```bash
npm run dev -- --host
```

## Build & Android APK
```bash
npm run build
npx cap sync android
cd android
.\gradlew assembleDebug
```
The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

## Replacing the AI Model
See [MODEL_INTEGRATION.md](./MODEL_INTEGRATION.md) before replacing `cardamom_model.tflite` (for example, when integrating the new MobileNetV2 model). Do **not** modify `src/ai/predict.js` unless the model requires an unsupported tensor format.
