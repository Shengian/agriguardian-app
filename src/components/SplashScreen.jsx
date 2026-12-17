import React, { useState, useEffect } from "react";

const SplashScreen = () => {
  const [stage, setStage] = useState("centered"); // "centered", "animating", "hidden"

  useEffect(() => {
    // Keep the splash screen centered for 2 seconds
    const timer1 = setTimeout(() => {
      setStage("animating");
    }, 2000);

    // Hide entirely after animation completes so it doesn't block interactions
    const timer2 = setTimeout(() => {
      setStage("hidden");
    }, 2800);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  if (stage === "hidden") return null;

  return (
    <div className={`splash-overlay ${stage}`} aria-label="AgriGuardian splash">
      <div className="splash-logo-container" style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <img 
          src="/logo.jpeg" 
          alt="AgriGuardian Logo" 
          className="splash-logo-img"
          style={{ mixBlendMode: 'multiply' }}
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
      </div>
    </div>
  );
};

export default SplashScreen;
