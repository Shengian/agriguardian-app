import React, { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";

const CameraAI = lazy(() => import("./pages/CameraAI.jsx"));
const LiveSurveillance = lazy(() => import("./pages/LiveSurveillance.jsx"));
const Weather = lazy(() => import("./pages/Weather.jsx"));
const RobotDashboard = lazy(() => import("./pages/RobotDashboard.jsx"));

const App = () => {
  return (
    <div className="page">
      <Navbar />
      <Suspense fallback={<p className="status neutral" style={{ padding: 24 }}>Loading module...</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/camera" element={<CameraAI />} />
          <Route path="/live" element={<LiveSurveillance />} />
          <Route path="/weather" element={<Weather />} />
          <Route path="/robot" element={<RobotDashboard />} />
        </Routes>
      </Suspense>
    </div>
  );
};

export default App;

