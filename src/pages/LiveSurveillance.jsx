import React, { useState, useCallback, useEffect, useRef } from "react";

const STORAGE_KEY = "ag_camera_ip";

const buildStreamUrl = (input) => {
  if (!input || !input.trim()) return null;
  let urlStr = input.trim();

  if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) {
    urlStr = "http://" + urlStr;
  }

  try {
    const parsed = new URL(urlStr);

    // Route Android "IP Webcam" apps (port 8080) to the /video MJPEG stream
    if (parsed.port === "8080" && parsed.pathname === "/") {
      return `${parsed.origin}/video`;
    }

    // Route standard ESP32-CAMs (no port provided) to port 81 /stream
    if (!parsed.port && parsed.pathname === "/") {
      return `${parsed.origin}:81/stream`;
    }

    return urlStr;
  } catch {
    return null;
  }
};

const LiveSurveillance = () => {
  const [ipAddress, setIpAddress] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });
  const [streamUrl, setStreamUrl] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("");
  const [statusTone, setStatusTone] = useState("neutral");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [streamLoadError, setStreamLoadError] = useState(false);
  const testImgRef = useRef(null);
  const testTimerRef = useRef(null);

  const cleanupProbe = useCallback(() => {
    if (testTimerRef.current) {
      clearTimeout(testTimerRef.current);
      testTimerRef.current = null;
    }
    if (testImgRef.current) {
      testImgRef.current.onload = null;
      testImgRef.current.onerror = null;
      testImgRef.current.src = "";
      testImgRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => cleanupProbe();
  }, [cleanupProbe]);

  const persistIp = (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, val);
    } catch {
      // Ignore storage failures
    }
  };

  const handleTestConnection = useCallback(() => {
    const url = buildStreamUrl(ipAddress);
    if (!url) {
      setConnectionStatus("Please enter a valid IP address (e.g. 192.168.1.50).");
      setStatusTone("error");
      return;
    }

    persistIp(ipAddress);
    cleanupProbe();
    setIsTesting(true);
    setStreamLoadError(false);
    setStatusTone("neutral");
    setConnectionStatus(`Testing connection to ${url}...`);

    const img = new Image();
    testImgRef.current = img;

    testTimerRef.current = setTimeout(() => {
      cleanupProbe();
      setIsTesting(false);
      setStatusTone("error");
      setConnectionStatus("Error: Connection timed out. Check IP, port, and Wi-Fi network.");
    }, 6000);

    img.onload = () => {
      cleanupProbe();
      setIsTesting(false);
      setStatusTone("success");
      setConnectionStatus("Connection successful! Click Connect Stream to view live video.");
    };

    img.onerror = () => {
      cleanupProbe();
      setIsTesting(false);
      setStatusTone("error");
      setConnectionStatus("Error: Unable to connect. Check IP and ensure the camera stream is active.");
    };

    img.src = url;
  }, [ipAddress, cleanupProbe]);

  const handleStartStream = useCallback(() => {
    const url = buildStreamUrl(ipAddress);
    if (!url) {
      setConnectionStatus("Please enter a valid IP address (e.g. 192.168.1.50).");
      setStatusTone("error");
      return;
    }
    persistIp(ipAddress);
    cleanupProbe();
    setIsTesting(false);
    setStreamUrl(url);
    setIsStreaming(true);
    setStreamLoadError(false);
    setStatusTone("neutral");
    setConnectionStatus(`Connecting to ${url}...`);
  }, [ipAddress, cleanupProbe]);

  const handleStopStream = useCallback(() => {
    cleanupProbe();
    setIsStreaming(false);
    setStreamUrl("");
    setStreamLoadError(false);
    setStatusTone("neutral");
    setConnectionStatus("Stream stopped.");
  }, [cleanupProbe]);

  const handleStreamError = useCallback(() => {
    setStreamLoadError(true);
    setStatusTone("error");
    setConnectionStatus("Unable to load stream. Verify the camera IP and network.");
  }, []);

  const handleStreamLoad = useCallback(() => {
    setStreamLoadError(false);
    setStatusTone("success");
    setConnectionStatus("Streaming active.");
  }, []);

  return (
    <section className="section" aria-labelledby="live-title" style={{ maxWidth: 720, marginInline: "auto" }}>
      <h2 className="section-title" id="live-title">
        Live Surveillance
      </h2>
      <p className="section-subtitle">
        Connect to your ESP32-CAM or IP Webcam on the same Wi-Fi network for real-time crop monitoring.
      </p>

      <div className="card" style={{ textAlign: "left", marginBottom: 20 }}>
        <div className="field">
          <label htmlFor="camera-ip-input">ESP32-CAM / IP Webcam Address</label>
          <input
            id="camera-ip-input"
            className="input"
            type="text"
            placeholder="e.g. 192.168.1.50 or 192.168.1.50:8080"
            value={ipAddress}
            onChange={(e) => {
              setIpAddress(e.target.value);
              if (!isStreaming) {
                setConnectionStatus("");
              }
            }}
          />
          <p className="hint">
            Bare IP auto-routes to <code>:81/stream</code> (ESP32-CAM); port <code>:8080</code> auto-routes to{" "}
            <code>/video</code> (IP Webcam).
          </p>
        </div>

        <div className="btn-grid-2" style={{ marginTop: 12 }}>
          <button type="button" className="btn btn-blue" disabled={isTesting} onClick={handleTestConnection}>
            {isTesting ? "Testing..." : "Test Connection"}
          </button>
          {isStreaming ? (
            <button type="button" className="btn btn-danger" onClick={handleStopStream}>
              Stop Stream
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={handleStartStream}>
              Connect Stream
            </button>
          )}
        </div>

        {connectionStatus && <div className={`status ${statusTone}`}>{connectionStatus}</div>}

        {isStreaming && streamUrl && (
          <div className="stream-container" style={{ marginTop: 18 }}>
            {streamLoadError ? (
              <div className="stream-placeholder stream-error">
                Unable to connect to camera stream at {streamUrl}.
              </div>
            ) : (
              <img
                src={streamUrl}
                alt="Live feed"
                className="stream-video"
                onError={handleStreamError}
                onLoad={handleStreamLoad}
              />
            )}
          </div>
        )}
      </div>

      <div className="card" style={{ textAlign: "left" }}>
        <h3 style={{ marginBottom: 14 }}>How to Connect</h3>
        <ul className="steps-list">
          <li>
            <span className="step-num">1.</span>
            <span>Ensure your ESP32-CAM or IP camera is powered on and connected to the same Wi-Fi network.</span>
          </li>
          <li>
            <span className="step-num">2.</span>
            <span>Find the local IP address assigned to the camera (from your router or serial monitor).</span>
          </li>
          <li>
            <span className="step-num">3.</span>
            <span>Enter the IP above, test the connection, and click Connect Stream.</span>
          </li>
        </ul>
      </div>
    </section>
  );
};

export default LiveSurveillance;
