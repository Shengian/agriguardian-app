# AgriGuardian – Full Project Status Report

**Application:** AgriGuardian React + Vite  
**Report date:** March 2025  
**Scope:** Project structure, routing, AI pipeline, pages, performance, next steps.

---

## 1. Project Structure

### Current folder structure under `src/`

```
src/
├── ai/                    # AI / TensorFlow pipeline
│   ├── predict.js         # Prediction entry + model/labels loading
│   ├── labels.txt         # Class labels (Leaf Blight, Leaf Rust, Healthy)
│   └── model.tflite       # Placeholder; replace with real .tflite binary
├── components/
│   ├── Navbar.jsx         # Top navigation with NavLinks
│   ├── Hero.jsx           # Home hero + feature grid + CTAs
│   ├── FeatureCard.jsx    # Reusable card (badge, title, description, metrics, list, children)
│   └── SplashScreen.jsx   # Short splash/summary section on Home
├── pages/
│   ├── Home.jsx           # Home page (Hero + SplashScreen)
│   ├── CameraAI.jsx       # AI disease detection (upload, analyze, result)
│   ├── LiveSurveillance.jsx  # Live camera IP + stream placeholder
│   ├── Weather.jsx        # Weather dashboard (mocked data)
│   └── RobotDashboard.jsx # Robot monitoring (static data)
├── styles/
│   └── theme.css          # Global theme (variables, layout, components)
├── App.jsx                # Router + layout (Navbar + Routes)
└── main.jsx               # React root + BrowserRouter + theme import
```

### File roles (brief)

| File | Role |
|------|------|
| **src/main.jsx** | Entry: creates root, wraps app in `BrowserRouter`, imports `theme.css`. |
| **src/App.jsx** | Layout: renders `Navbar` and `Routes` for all five pages. |
| **src/styles/theme.css** | Global CSS: variables, nav, hero, sections, cards, forms, responsive rules. |
| **src/components/Navbar.jsx** | Sticky nav with logo and NavLinks (Home, AI Camera, Live, Weather, Robot). |
| **src/components/Hero.jsx** | Home hero: heading, subtitle, pills, CTAs (navigate to camera/live/weather), right-side feature grid. |
| **src/components/FeatureCard.jsx** | Reusable card: optional badge, title, description, metrics rows, list, children. |
| **src/components/SplashScreen.jsx** | Extra section on Home with title and short description. |
| **src/pages/Home.jsx** | Composes `Hero` and `SplashScreen`. |
| **src/pages/CameraAI.jsx** | Image picker, preview, “Analyze Leaf” calls `runPrediction(image)`, shows loading state and result card. |
| **src/pages/LiveSurveillance.jsx** | Camera IP input, Test Connection / Start Live Stream (UI-only), stream area placeholder. |
| **src/pages/Weather.jsx** | Location input and current/forecast UI; data is hardcoded (no APIs). |
| **src/pages/RobotDashboard.jsx** | Static scan summary and system status; prepared for backend integration. |
| **src/ai/predict.js** | Loads model + labels, resizes image to 224×224, runs or simulates prediction, returns `{ disease, confidence, treatment, index }`. |
| **src/ai/labels.txt** | One label per line; used to map prediction index to disease name. |
| **src/ai/model.tflite** | Placeholder file; replace with real TFLite binary for live inference. |

---

## 2. Routing

### Configuration

- **Router:** React Router v6.
- **Setup:** `BrowserRouter` in `main.jsx`; `Routes` and `Route` in `App.jsx`.
- **Navigation:** `NavLink` and `Link`/`useNavigate` used in `Navbar` and `Hero`.

### Routes and components

| Route | Component | Purpose |
|-------|-----------|---------|
| `/` | `Home` | Landing: Hero + SplashScreen. |
| `/camera` | `CameraAI` | AI disease detection (upload image, run prediction, show result). |
| `/live` | `LiveSurveillance` | Enter camera IP, test connection, stream placeholder. |
| `/weather` | `Weather` | Weather dashboard (mocked). |
| `/robot` | `RobotDashboard` | Robot monitoring (static). |

All expected routes are present and correctly wired. No catch-all or 404 route is defined.

---

## 3. AI Pipeline

### TensorFlow integration

- **predict.js** imports:
  - `@tensorflow/tfjs`
  - `@tensorflow/tfjs-tflite`
- **package.json** includes:
  - `"@tensorflow/tfjs": "^4.21.0"`
  - `"@tensorflow/tfjs-tflite": "^0.0.1"`

### Assets and API

| Asset / API | Status | Notes |
|-------------|--------|------|
| **model.tflite** | Placeholder | Text file; must be replaced by real `.tflite` binary in `src/ai/`. |
| **labels.txt** | Connected | Fetched via `new URL("./labels.txt", import.meta.url)`; parsed line-by-line; used to map index → disease name. |
| **runPrediction(image)** | Implemented | Exported from `src/ai/predict.js`; accepts `HTMLImageElement` or `HTMLCanvasElement`; returns `{ disease, confidence, treatment, index }`. |

### How the prediction pipeline works

1. **Load model and labels**  
   - `loadModel()`: fetches `./model.tflite` via `loadTFLiteModel(modelUrl.href)`. On failure (e.g. invalid/placeholder file), returns `null` and pipeline falls back to simulated result.  
   - `loadLabels()`: fetches `./labels.txt`, splits by newline, trims, filters empty; fallback `["Leaf Blight"]` on error.

2. **Image → tensor**  
   - `imageToTensor(imageElement, 224)` draws the image into a 224×224 canvas, gets `ImageData`, then uses `tf.browser.fromPixels` → float → normalize [0,1] → shape `[1, 224, 224, 3]` inside `tf.tidy`.

3. **Run prediction**  
   - If model loaded: `model.predict(inputTensor)`, then argmax over output logits to get `index` and `confidence`.  
   - If model is null or predict throws: uses simulated `index = 0`, `confidence = 0.92`.

4. **Map to label and treatment**  
   - `disease = labels[index] || "Leaf Blight"`.  
   - Treatment is currently fixed: `"Spray Copper Oxychloride and remove infected leaves."`

5. **Cleanup**  
   - `inputTensor.dispose()`; output tensor disposed after reading data.

6. **Return**  
   - `{ disease, confidence, treatment, index }` to the UI.

When the real `model.tflite` is placed in `src/ai/`, the same code path will run real inference without UI changes.

---

## 4. CameraAI Page

### Image upload and preview

- **Upload:** `<input type="file" accept="image/*" />` inside a label styled as “Select from Gallery”.  
- **Handler:** `handleFileChange` creates an object URL, sets `previewUrl`, loads an `Image()` and assigns it to `imageRef.current` on load so the same element is passed to `runPrediction(image)`.  
- **Preview:** When `previewUrl` is set, an `<img src={previewUrl} />` is shown below the button (max-width 100%, rounded, bordered).  
- **States:** “Loading image...”, “Image loaded. Ready to analyze.”, or “Failed to load image...” depending on load result.

### Analyze button and runPrediction

- **Button:** “Analyze Leaf” calls `handleAnalyze`, which checks `imageRef.current`, sets loading state, then `await runPrediction(imageRef.current)` and stores the result (or error).  
- **Loading state:** While running: `isLoading === true`, button shows “Analyzing...”, button is `disabled`, and status text is “Analyzing leaf… AI processing…”.  
- **Result display:** On success, the aside shows a `FeatureCard` with badge “Disease Detected”, title = `result.disease`, then confidence (as percentage) and “Recommended Treatment:” plus `result.treatment`.  
- **Status line:** Neutral by default; “success” when status includes “complete”, “error” when it includes “failed”.

### Minor UI note

- There is an extra “Analyze Leaf” button in the section header that only shows an alert (“This is a static demo UI...”). Recommendation: remove this header button so the only “Analyze Leaf” action is the one that calls `runPrediction()`.

---

## 5. Live Surveillance Page

### ESP32 stream pipeline

- **Status:** Not implemented.  
- **Current behavior:** The right-hand “Live Video Feed” area is a static placeholder (gradient + dashed border + text: “Live stream placeholder – integrate your ESP32/RTSP/HTTP camera feed here.”).  
- **Expected format:** ESP32-CAM style stream is often served at `http://IP_ADDRESS:81/stream` (e.g. MJPEG). The app does not yet construct this URL or embed an `<img>` or video element for that stream.

### Connection testing

- **Implementation:** Purely UI-based.  
- **Logic:** `handleConnect` runs for both “Test Connection” and “Start Live Stream”: if `ip` is non-empty, it sets status to “Camera Connected Successfully”; if empty, it sets “Unable to connect to camera...”.  
- **No real check:** No `fetch` to `http://${ip}:81/stream` or similar; no CORS or network validation. So “connection” is not actually tested against the device.

---

## 6. Weather Page

### Geolocation and Weather API

- **Geolocation API:** Not used. Location is a free-text input with default “Chennai”.  
- **Weather API:** Not integrated.  
- **Data:** All values are hardcoded:
  - Current: Temperature 31°C, Humidity 70%, Wind 12 km/h, “Partly Cloudy”.  
  - Forecast: Monday–Friday with fixed temperatures (30–32°C).  
- **Copy:** The page mentions “Later, connect your preferred Weather API here,” so the UI is prepared for future API integration but currently fully mocked.

---

## 7. Robot Monitoring Page

### Data and backend readiness

- **Current state:** Fully static.  
- **Displayed:**  
  - Latest Scan Summary: “Last Scan Time: 2 minutes ago”, “Plant Health Status: Healthy”, “Detection Confidence: 96%”, and a fixed “Recommended Action” line.  
  - System Status: “Robot Status: Active”, “Camera Status: Connected”, “AI Analysis Server: Running”, plus pills (e.g. “Scanning...”, “Image Upload OK”, “Field: Zone A”).  
- **Backend:** No API calls or WebSocket. The copy (“Later, connect your cloud robot monitoring pipeline here”) indicates the layout is intended for future integration; no data layer or hooks are in place yet.

---

## 8. Performance

### Dependencies

- **Heavy:** `@tensorflow/tfjs` and `@tensorflow/tfjs-tflite` are large and loaded by the main bundle when any code that imports `predict.js` is loaded (i.e. when the user visits or preloads the CameraAI flow).  
- **Others:** React, React-DOM, React Router are standard and reasonable in size.

### Unused code

- **CameraAI:** Redundant header “Analyze Leaf” button that only triggers an alert; can be removed.  
- **Navbar:** `className` for the Home `NavLink` uses `primary` but the active state is not visually distinct (e.g. `isActive` could add a class for the current route).  
- **Footer:** The original single-page design had a footer; the React app does not render a footer component. If a global footer is desired, it should be added (e.g. in `App.jsx`).

### Lazy loading

- **Not used:** All page components are imported directly in `App.jsx`, so all route chunks load up front.  
- **Opportunity:** Use `React.lazy()` and `<Suspense>` for route components (especially `CameraAI` to defer TensorFlow until the user opens that page) to improve initial load and time-to-interactive.

### Other potential issues

- **TensorFlow backend:** No explicit backend selection (e.g. WebGL) is set; TF.js will choose automatically. For low-end devices, consider documenting or setting a preferred backend.  
- **Object URLs:** `URL.createObjectURL(file)` in CameraAI is never revoked; revoke when the component unmounts or when a new file is selected to avoid small memory leaks.  
- **Vite and `src/ai/`:** `model.tflite` and `labels.txt` are referenced via `import.meta.url`; for a real binary `.tflite`, ensure it is either in `src/ai/` and served by Vite or placed in `public/` and referenced by a known path so the loader can fetch it.

---

## 9. Next Recommended Steps

### High priority

1. **Replace `model.tflite`**  
   - Add a real TFLite model (e.g. 224×224 input, output shape matching `labels.txt`) under `src/ai/` (or `public/` and adjust URL in `predict.js`).  
   - Confirm `labels.txt` order matches the model’s output indices.

2. **Live Surveillance – real connection and stream**  
   - Build stream URL, e.g. `http://${ip}:81/stream`.  
   - Implement actual connection check (e.g. `fetch` stream URL or probe a small endpoint) and show success/failure.  
   - Embed live feed (e.g. `<img src={streamUrl} />` for MJPEG or appropriate element for other formats).

3. **Weather – APIs**  
   - Use Geolocation API (or manual location) and pass coordinates/city to a weather provider (e.g. OpenWeatherMap, WeatherAPI.com).  
   - Replace hardcoded current and forecast with API data and add loading/error states.

### Medium priority

4. **Robot Monitoring – backend**  
   - Define API or WebSocket contract for scan results and system status.  
   - Replace static content with fetched or real-time data and handle loading/error states.

5. **CameraAI polish**  
   - Remove the duplicate “Analyze Leaf” header button.  
   - Revoke object URLs on unmount/new file.  
   - Optionally: disease-specific treatment text (e.g. from a small map or config keyed by `result.disease`).

6. **Performance**  
   - Lazy-load route components (especially `CameraAI`) with `React.lazy` and `Suspense`.  
   - Consider loading the TFLite model only when the user first opens CameraAI (already the case if the page is lazy-loaded).

### Lower priority

7. **Footer**  
   - Add a shared Footer component (e.g. in `App.jsx`) with branding and “© AgriGuardian” as in the original design.

8. **Navbar**  
   - Style active route (e.g. pass `className={({ isActive }) => isActive ? 'nav-link primary' : 'nav-link' }` or similar) so the current page is clearly indicated.

9. **Error boundaries**  
   - Add an error boundary around the app or per route to catch runtime errors (e.g. from TensorFlow or API failures) and show a simple fallback UI.

---

**End of report.**
