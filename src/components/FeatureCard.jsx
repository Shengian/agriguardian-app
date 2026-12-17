import React from "react";

const FeatureCard = ({ badge, title, description, metrics, list, children }) => {
  return (
    <div className="card">
      {badge && <div className="card-badge">{badge}</div>}
      {title && <h3>{title}</h3>}
      {description && <p>{description}</p>}

      {Array.isArray(metrics) &&
        metrics.map((metric) => (
          <div className="metric-row" key={metric.label}>
            <span className="metric-label">{metric.label}</span>
            <span className="metric-value">{metric.value}</span>
          </div>
        ))}

      {Array.isArray(list) && (
        <ul className="metrics-list">
          {list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}

      {children}
    </div>
  );
};

export default FeatureCard;

