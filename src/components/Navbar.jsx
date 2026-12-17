import React from "react";
import { NavLink } from "react-router-dom";

const Navbar = () => {
  return (
    <header className="nav">
      <div className="nav-left">
        <img 
          src="/logo.jpeg" 
          alt="Logo" 
          className="nav-img-logo" 
          style={{ mixBlendMode: 'multiply' }}
          onError={(e) => { e.target.style.display = 'none'; }}
        />
        <div>
          <div className="nav-title-main">
            <span className="text-agri">Agri</span>
            <span className="text-guardian">Guardian</span>
          </div>
        </div>
      </div>
      <nav className="nav-links">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `nav-link ${isActive ? "primary" : ""}`
          }
        >
          Home
        </NavLink>
        <NavLink to="/camera" className={({ isActive }) => `nav-link ${isActive ? "primary" : ""}`}>
          AI Camera
        </NavLink>
        <NavLink to="/live" className={({ isActive }) => `nav-link ${isActive ? "primary" : ""}`}>
          Live Surveillance
        </NavLink>
        <NavLink to="/weather" className={({ isActive }) => `nav-link ${isActive ? "primary" : ""}`}>
          Weather
        </NavLink>
        <NavLink to="/robot" className={({ isActive }) => `nav-link ${isActive ? "primary" : ""}`}>
          Robot
        </NavLink>
      </nav>
    </header>
  );
};

export default Navbar;
