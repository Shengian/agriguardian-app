import React, { Component, lazy, Suspense } from "react";
import { Routes, Route, Link } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import SplashScreen from "./components/SplashScreen.jsx";
import Home from "./pages/Home.jsx";

const CameraAI = lazy(() => import("./pages/CameraAI.jsx"));
const LiveSurveillance = lazy(() => import("./pages/LiveSurveillance.jsx"));
const Weather = lazy(() => import("./pages/Weather.jsx"));
const RobotDashboard = lazy(() => import("./pages/RobotDashboard.jsx"));

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Unexpected application error." };
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="section">
          <h2 className="section-title">Something went wrong</h2>
          <p className="status error" style={{ maxWidth: 520, margin: "0 auto 16px" }}>
            {this.state.message}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => this.setState({ hasError: false, message: "" })}
          >
            Try Again
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}

const NotFound = () => (
  <section className="section">
    <h2 className="section-title">Page Not Found</h2>
    <p className="section-subtitle">The requested screen does not exist.</p>
    <Link to="/" className="btn btn-primary">
      Back to Home
    </Link>
  </section>
);

const App = () => {
  return (
    <div className="page">
      <SplashScreen />
      <Navbar />
      <ErrorBoundary>
        <Suspense fallback={<p className="status neutral">Loading module...</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/camera" element={<CameraAI />} />
            <Route path="/live" element={<LiveSurveillance />} />
            <Route path="/weather" element={<Weather />} />
            <Route path="/robot" element={<RobotDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </div>
  );
};

export default App;
