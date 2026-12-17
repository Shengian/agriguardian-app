import React, { useEffect, useRef, useState } from "react";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import FeatureCard from "../components/FeatureCard.jsx";
import { runPrediction } from "../ai/predict.js";

const CameraAI = () => {
  const [status, setStatus] = useState("Waiting for image...");
  const [isLoading, setIsLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [result, setResult] = useState(null);
  const [language, setLanguage] = useState("english");
  const imageRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const processImage = (url) => {
    setPreviewUrl((prev) => {
      if (prev?.startsWith("blob:")) {
        URL.revokeObjectURL(prev);
      }
      return url;
    });
    setResult(null);
    setStatus("Loading image...");

    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setStatus("Image loaded. Ready to analyze.");
    };
    img.onerror = () => {
      setStatus("Failed to load image. Please try again.");
      imageRef.current = null;
    };
    img.src = url;
  };

  const handleCapture = async (source, allowWebFallback) => {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source,
      });

      if (image?.dataUrl) {
        processImage(image.dataUrl);
      }
    } catch (error) {
      const message = error?.message || "";
      if (/cancel/i.test(message)) {
        setStatus("Image selection cancelled.");
        return;
      }
      if (allowWebFallback && fileInputRef.current) {
        fileInputRef.current.click();
      } else {
        setStatus("Unable to open camera or gallery.");
      }
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          processImage(evt.target.result);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const handleAnalyze = async () => {
    if (isLoading) return;
    if (!imageRef.current) {
      setStatus("Please select an image first.");
      return;
    }

    setIsLoading(true);
    setStatus("Analyzing leaf… AI processing…");

    try {
      const prediction = await runPrediction(imageRef.current);
      setResult(prediction);
      setStatus("Analysis complete.");
    } catch (err) {
      console.error(err);
      setStatus("Failed: " + (err.message || "Unknown error"));
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  const statusTone = status.includes("complete")
    ? "success"
    : status.toLowerCase().includes("failed")
      ? "error"
      : "neutral";

  return (
    <section className="section" aria-labelledby="ai-camera-title">
      <div className="section-header">
        <h2 className="section-title" id="ai-camera-title">
          AI Crop Disease Detection
        </h2>
        <p className="section-subtitle">
          Capture or upload a cardamom leaf image. AgriGuardian runs on-device AI offline to detect diseases and
          recommend treatments.
        </p>
      </div>

      <div className="section-grid">
        <div>
          <div className="field">
            <label>Leaf Image</label>
            <div className="btn-row">
              <input
                ref={fileInputRef}
                type="file"
                id="hidden-file-input"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleFileChange}
              />
              <button
                type="button"
                className="btn btn-outline"
                disabled={isLoading}
                onClick={() => handleCapture(CameraSource.Camera, true)}
              >
                Take Photo
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={isLoading}
                onClick={() => handleCapture(CameraSource.Photos, true)}
              >
                Select from Gallery
              </button>
            </div>

            {previewUrl && (
              <div className="leaf-preview-wrap">
                <img src={previewUrl} alt="Selected leaf" className="leaf-preview-img" />
              </div>
            )}
          </div>

          <div className="field">
            <button type="button" className="btn btn-primary" disabled={isLoading} onClick={handleAnalyze}>
              {isLoading ? "Analyzing..." : "Analyze Leaf"}
            </button>
            <div className={`status ${statusTone}`}>{status}</div>
          </div>
        </div>

        <aside style={{ textAlign: "left" }}>
          <h3 style={{ fontSize: "1rem", marginBottom: 10, color: "var(--accent)" }}>Analysis Result</h3>
          {!result && (
            <p className="hint">
              Select a leaf photo and click <strong>Analyze Leaf</strong> to see the detected disease, confidence score,
              and treatment recommendation.
            </p>
          )}
          {result && (
            <FeatureCard badge="Disease Detected" title={result.disease[language]}>
              <div className="lang-tabs">
                <button
                  type="button"
                  onClick={() => setLanguage("english")}
                  className={`btn lang-tab ${language === "english" ? "btn-primary" : "btn-outline"}`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("tamil")}
                  className={`btn lang-tab ${language === "tamil" ? "btn-primary" : "btn-outline"}`}
                >
                  தமிழ்
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("malayalam")}
                  className={`btn lang-tab ${language === "malayalam" ? "btn-primary" : "btn-outline"}`}
                >
                  മലയാളം
                </button>
              </div>

              <p className="confidence-line">Confidence: {(result.confidence * 100).toFixed(1)}%</p>

              {result.description?.[language]?.length > 0 && (
                <>
                  <h4 className="result-section-title">
                    {language === "tamil" ? "விளக்கம்" : language === "malayalam" ? "വിവരണം" : "Description"}
                  </h4>
                  <ul className="result-list">
                    {result.description[language].map((desc, i) => (
                      <li key={i}>{desc}</li>
                    ))}
                  </ul>
                </>
              )}

              {result.treatment?.[language]?.length > 0 && (
                <>
                  <h4 className="result-section-title">
                    {language === "tamil"
                      ? "பரிந்துரைக்கப்படும் சிகிச்சை"
                      : language === "malayalam"
                        ? "ചികിത്സ"
                        : "Recommended Treatment"}
                  </h4>
                  <ul className="result-list">
                    {result.treatment[language].map((treat, i) => (
                      <li key={i}>{treat}</li>
                    ))}
                  </ul>
                </>
              )}

              {result.prevention?.[language]?.length > 0 && (
                <>
                  <h4 className="result-section-title">
                    {language === "tamil" ? "தடுப்பு முறை" : language === "malayalam" ? "പ്രതിരോധം" : "Prevention"}
                  </h4>
                  <ul className="result-list">
                    {result.prevention[language].map((prev, i) => (
                      <li key={i}>{prev}</li>
                    ))}
                  </ul>
                </>
              )}
            </FeatureCard>
          )}
        </aside>
      </div>
    </section>
  );
};

export default CameraAI;
