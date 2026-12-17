import React, { useState, useCallback, useEffect } from "react";

const buildStreamUrl = (input) => {
  if (!input || !input.trim()) return null;
  let urlStr = input.trim();
  
  if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) {
    urlStr = "http://" + urlStr; 
  }
  
  try {
    const parsed = new URL(urlStr);
    
    // Automatically route Android "IP Webcam" apps (port 8080) to the /video MJPEG stream
    if (parsed.port === "8080" && parsed.pathname === "/") {
      return `${parsed.origin}/video`;
    }
    
    // Automatically route standard ESP32-CAMs (no port provided) to port 81 /stream
    if (!parsed.port && parsed.pathname === "/") {
      return `${parsed.origin}:81/stream`;
    }
    
    // If they provided a specific path or different port, use exact string
    return urlStr;
  } catch (e) {
    return null;
  }
};

const LiveSurveillance = () => {
  const [ipAddress, setIpAddress] = useState("10.80.34.134:8080");
  const [streamUrl, setStreamUrl] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamLoadError, setStreamLoadError] = useState(false);

  useEffect(() => {
    if (!isStreaming && ipAddress && !connectionStatus.includes("Error") && !connectionStatus.includes("Success")) {
       setConnectionStatus(`Ready to connect to ESP32-CAM at ${ipAddress}`);
    }
  }, [ipAddress, isStreaming, connectionStatus]);

  const handleTestConnection = useCallback(() => {
    const url = buildStreamUrl(ipAddress);
    if (!url) {
      setConnectionStatus("Please enter a valid IP address.");
      return;
    }
    setConnectionStatus("Testing connection to camera...");
    setStreamLoadError(false);
    const img = new Image();
    img.onload = () => {
      setConnectionStatus("Connection Successful! You can now Force Connect.");
    };
    img.onerror = () => {
      setConnectionStatus("Error: Unable to connect. Check IP and network.");
    };
    img.src = url;
  }, [ipAddress]);

  const handleStartStream = useCallback(() => {
    const url = buildStreamUrl(ipAddress);
    if (!url) {
      setConnectionStatus("Please enter a valid IP address.");
      return;
    }
    setStreamUrl(url);
    setIsStreaming(true);
    setStreamLoadError(false);
    setConnectionStatus("Streaming active...");
  }, [ipAddress]);

  const handleStreamError = useCallback(() => {
    setStreamLoadError(true);
  }, []);

  const handleStreamLoad = useCallback(() => {
    setStreamLoadError(false);
  }, []);

  return (
    <div style={{ maxWidth: '600px', margin: '30px auto', textAlign: 'center', padding: '0 10px' }}>
      <h2 className="section-title" style={{ fontSize: '2.8rem', marginBottom: '10px', color: '#0f172a' }}>
        Live Surveillance
      </h2>
      <p className="section-subtitle" style={{ fontSize: '1.15rem', marginBottom: '20px', color: '#475569' }}>
        Connect to your ESP32-CAM for real-time crop monitoring
      </p>
      <p style={{ color: '#16a34a', fontSize: '0.9rem', fontWeight: '600', marginBottom: '35px' }}>
        ⚡ ONE-CLICK CONNECTION: Enter IP and click Connect - stream appears automatically!
      </p>

      <div className="card" style={{ textAlign: 'left', marginBottom: '25px', padding: '30px', border: '2px solid #fde047', boxShadow: '0 8px 30px rgba(0,0,0,0.05)' }}>
        <div className="field">
          <label style={{ fontSize: '1.2rem', color: '#334155', marginBottom: '12px', fontWeight: '600' }}>ESP32-CAM IP Address</label>
          <input
            className="input"
            type="text"
            placeholder="10.170.92.18"
            value={ipAddress}
            onChange={(e) => {
              setIpAddress(e.target.value);
              setConnectionStatus("");
            }}
            style={{ padding: '16px', fontSize: '1.1rem', border: '2px solid #fef08a', borderRadius: '8px' }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '15px', marginTop: '20px', marginBottom: '25px' }}>
          <button type="button" className="btn btn-blue" onClick={handleTestConnection} style={{ width: '100%', padding: '16px', fontSize: '1.05rem', background: '#3b82f6', color: '#fff', borderRadius: '12px' }}>
            Test Connection
          </button>
          <button type="button" className="btn btn-primary" onClick={handleStartStream} style={{ width: '100%', padding: '16px', fontSize: '1.05rem', background: 'linear-gradient(135deg, #facc15, #eab308)', color: '#fff', borderRadius: '12px' }}>
            🚀 Force Connect
          </button>
        </div>

        {connectionStatus && (
          <p style={{ color: '#64748b', fontSize: '0.95rem', alignSelf: 'flex-start' }}>{connectionStatus}</p>
        )}

        {isStreaming && streamUrl && (
          <div className="stream-container" style={{ marginTop: '25px', borderRadius: '12px', overflow: 'hidden', border: '1px solid #e2e8f0', background: '#000' }}>
            {streamLoadError ? (
               <div className="stream-placeholder stream-error" style={{ color: '#ef4444', padding: '30px', textAlign: 'center', background: '#fee2e2' }}>
                 Unable to connect to camera stream at {ipAddress}.
               </div>
            ) : (
               <img src={streamUrl} alt="Live feed" className="stream-video" onError={handleStreamError} onLoad={handleStreamLoad} style={{ width: '100%', height: 'auto', display: 'block' }} />
            )}
          </div>
        )}
      </div>

      <div className="card" style={{ textAlign: 'left', padding: '30px', border: '2px solid #fde047', boxShadow: '0 8px 30px rgba(0,0,0,0.05)' }}>
        <h3 style={{ fontSize: '1.6rem', color: '#0f172a', marginBottom: '24px', fontFamily: 'serif', fontWeight: '800' }}>How to Connect</h3>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <li style={{ color: '#334155', fontSize: '1.05rem', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <span style={{ color: '#eab308', fontWeight: 'bold' }}>1.</span> 
            <span>Ensure your ESP32-CAM is powered on and connected to the same network</span>
          </li>
          <li style={{ color: '#334155', fontSize: '1.05rem', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <span style={{ color: '#eab308', fontWeight: 'bold' }}>2.</span> 
            <span>Find the IP address assigned to your ESP32-CAM (check your router or serial monitor)</span>
          </li>
          <li style={{ color: '#334155', fontSize: '1.05rem', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <span style={{ color: '#eab308', fontWeight: 'bold' }}>3.</span> 
            <span><strong>IMPORTANT:</strong> Access the ESP32-CAM web panel to start the stream.</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default LiveSurveillance;
