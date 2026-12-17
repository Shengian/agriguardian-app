import React from "react";

const RobotDashboard = () => {
  return (
    <section className="section" aria-labelledby="robot-title" style={{ maxWidth: 800, marginInline: "auto" }}>
      <div className="section-header">
        <h2 className="section-title" id="robot-title">
          Hardware Integration
        </h2>
        <p className="section-subtitle">
          Deploy ESP32-CAM modules and autonomous farm rovers to stream field footage and monitor crop health.
        </p>
      </div>

      <div className="card" style={{ textAlign: "left" }}>
        <div className="card-badge">Setup Guide</div>
        <h3 style={{ marginBottom: 14 }}>Deploy ESP32 in Farmland</h3>
        <ul className="steps-list">
          <li>
            <span className="step-num">1.</span>
            <span>
              <strong>Connect &amp; Configure:</strong> Set up your ESP32-CAM module and sensors, then connect it to
              your farm Wi-Fi network.
            </span>
          </li>
          <li>
            <span className="step-num">2.</span>
            <span>
              <strong>Enable Live Video:</strong> Flash the standard CameraWebServer sketch (port 81{" "}
              <code>/stream</code>) and open the Live Surveillance tab with the device IP.
            </span>
          </li>
          <li>
            <span className="step-num">3.</span>
            <span>
              <strong>Field Deployment:</strong> Mount the hardware centrally in your plantation or on a rover to
              inspect cardamom leaves across rows.
            </span>
          </li>
        </ul>
      </div>
    </section>
  );
};

export default RobotDashboard;
