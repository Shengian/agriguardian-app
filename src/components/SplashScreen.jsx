import React, { useState, useEffect } from "react";

const SplashScreen = () => {
  const [stage, setStage] = useState(() => {
    try {
      return sessionStorage.getItem("ag_splash_shown") ? "hidden" : "centered";
    } catch {
      return "centered";
    }
  });

  useEffect(() => {
    if (stage === "hidden") return;

    try {
      sessionStorage.setItem("ag_splash_shown", "1");
    } catch {
      // Ignore storage failures in restricted WebViews
    }

    const timer1 = setTimeout(() => {
      setStage("animating");
    }, 1500);

    const timer2 = setTimeout(() => {
      setStage("hidden");
    }, 2300);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [stage]);

  if (stage === "hidden") return null;

  return (
    <div className={`splash-overlay ${stage}`} aria-label="AgriGuardian splash">
      <div
        className="splash-logo-container"
        style={{ position: "relative", display: "flex", justifyContent: "center", alignItems: "center" }}
      >
        <img
          src="/logo.jpeg"
          alt="AgriGuardian Logo"
          className="splash-logo-img"
          style={{ mixBlendMode: "multiply" }}
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
      </div>
    </div>
  );
};

export default SplashScreen;
