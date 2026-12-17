import React from "react";

const RobotDashboard = () => {
  return (
    <section className="section" aria-labelledby="robot-title" style={{ maxWidth: '800px', margin: '40px auto' }}>
      <div className="section-header">
        <div>
          <h2 className="section-title" id="robot-title" style={{ fontSize: '2.5rem', color: '#0f172a' }}>
            Hardware Integration
          </h2>
          <p className="section-subtitle" style={{ fontSize: '1.15rem', color: '#475569', marginBottom: '30px' }}>
            Empower your farm by connecting IoT devices to the cloud for real-time monitoring.
          </p>
        </div>
      </div>

      <div className="card" style={{ padding: '30px', border: '2px solid #fde047', background: '#ffffff', textAlign: 'left' }}>
        <h3 style={{ fontSize: '1.5rem', color: '#1e3a8a', marginBottom: '20px' }}>Deploy ESP32 in Farmland</h3>
        
        <p style={{ fontSize: '1.1rem', color: '#334155', marginBottom: '16px', lineHeight: '1.6' }}>
          <span style={{ color: '#eab308', fontWeight: 'bold' }}>1. Connect & Configure:</span> Set up your ESP32 module with a camera and sensors, then connect it to your local farm network.
        </p>
        
        <p style={{ fontSize: '1.1rem', color: '#334155', marginBottom: '16px', lineHeight: '1.6' }}>
          <span style={{ color: '#eab308', fontWeight: 'bold' }}>2. Link to Cloud:</span> Program the device to capture images and telemetry, pushing the data securely to the cloud backend.
        </p>
        
        <p style={{ fontSize: '1.1rem', color: '#334155', lineHeight: '1.6' }}>
          <span style={{ color: '#eab308', fontWeight: 'bold' }}>3. Field Deployment:</span> Mount the hardware centrally in your farmland or attach it to an autonomous rover to continuously analyze crop health.
        </p>
      </div>
    </section>
  );
};

export default RobotDashboard;
