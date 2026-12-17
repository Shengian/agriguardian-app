import React from "react";
import { useNavigate } from "react-router-dom";
import FeatureCard from "./FeatureCard.jsx";

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="hero">
      <div>
        <h1 className="hero-main-heading">
          <span>AgriGuardian</span>
          <br />
          Smart Crop Monitoring System
        </h1>
        <p className="hero-subtitle">
          AI-powered disease detection, live field surveillance, weather insights, and autonomous robot monitoring to
          protect crops and boost farm productivity.
        </p>
        <div className="hero-badges">
          <div className="pill">
            <span>AI Disease Detection</span> in seconds
          </div>
          <div className="pill">IoT Cameras · Weather · Robots</div>
        </div>
        <div className="hero-ctas">
          <button className="btn btn-primary" onClick={() => navigate("/camera")}>
            Start Monitoring
          </button>
          <button className="btn btn-outline" onClick={() => navigate("/live")}>
            View Live Surveillance
          </button>
          <button className="btn btn-outline" onClick={() => navigate("/weather")}>
            Check Weather
          </button>
        </div>
        <p className="hint">
          Designed for modern agriculture – detect diseases early, reduce losses, and support smarter farming
          decisions.
        </p>
      </div>

      <aside className="hero-right" aria-label="AgriGuardian snapshot">
        <div className="hero-grid">
          <FeatureCard
            badge="AI Camera"
            title="Disease Detection"
            description="Capture a plant leaf photo and let AI analyze it instantly."
          />
          <FeatureCard
            badge="Robot Monitoring"
            title="Autonomous Scans"
            description="Field robots scan crops and upload images to the cloud."
          />
          <FeatureCard
            badge="Weather"
            title="Real-Time Conditions"
            description="Get live weather forecasts and updates directly on your dashboard."
          />
          <FeatureCard
            badge="Field Surveillance"
            title="Live Video"
            description="Connect your IoT cameras and monitor crops remotely."
          />
        </div>
      </aside>
    </section>
  );
};

export default Hero;

