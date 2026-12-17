import React, { useState, useEffect } from "react";
import FeatureCard from "../components/FeatureCard.jsx";

const OPEN_METEO_BASE = "https://api.open-meteo.com/v1/forecast";

// WMO weather code → short label (Open-Meteo)
const weatherCodeLabel = (code) => {
  if (code === 0) return "Clear";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain showers";
  if (code <= 86) return "Snow showers";
  if (code <= 99) return "Thunderstorm";
  return "Unknown";
};

const formatDay = (isoDate) => {
  const d = new Date(isoDate);
  return d.toLocaleDateString("en-US", { weekday: "short" });
};

const Weather = () => {
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const fetchWeather = async (lat, lon) => {
      try {
        setLoading(true);
        setError(null);
        const params = new URLSearchParams({
          latitude: String(lat),
          longitude: String(lon),
          current_weather: "true",
          daily: "temperature_2m_max,temperature_2m_min",
          timezone: "auto",
        });
        const res = await fetch(`${OPEN_METEO_BASE}?${params}`);
        if (!res.ok) throw new Error("Weather request failed");
        const data = await res.json();
        if (cancelled) return;
        setWeatherData(data);
      } catch (err) {
        if (!cancelled) {
          setError("Unable to load weather. Please try again later.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (!navigator.geolocation) {
      setError("Location is not supported by your browser.");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        if (cancelled) return;
        setLatitude(lat);
        setLongitude(lon);
        fetchWeather(lat, lon);
      },
      (err) => {
        if (cancelled) return;
        if (err.code === 1) {
          setError("Location permission denied. Enable location access to see weather.");
        } else {
          setError("Could not get your location. Please try again.");
        }
        setLoading(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  const current = weatherData?.current_weather;
  const daily = weatherData?.daily;

  return (
    <section className="section" aria-labelledby="weather-title">
      <div className="section-header">
        <div>
          <h2 className="section-title" id="weather-title">
            Weather Monitoring
          </h2>
          <p className="section-subtitle">
            AgriGuardian uses your location to show real-time weather and a 5-day forecast for irrigation, spraying, and
            harvesting planning.
          </p>
        </div>
      </div>

      {loading && (
        <p className="status neutral" style={{ marginBottom: 16 }}>
          Fetching weather data...
        </p>
      )}

      {error && (
        <div className="card" style={{ marginBottom: 16, padding: 16 }}>
          <p className="status error" style={{ margin: 0 }}>
            {error}
          </p>
        </div>
      )}

      {!loading && !error && weatherData && (
        <div className="section-grid">
          <div>
            <FeatureCard
              badge="Current weather"
              title="Location"
              metrics={[
                {
                  label: "Coordinates",
                  value: latitude != null && longitude != null ? `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°` : "—",
                },
                ...(current
                  ? [
                      { label: "Temperature", value: `${Math.round(current.temperature)}°C` },
                      { label: "Wind speed", value: `${current.windspeed} km/h` },
                      { label: "Condition", value: weatherCodeLabel(current.weathercode) },
                    ]
                  : []),
              ]}
            />
          </div>

          <aside>
            <h3 style={{ fontSize: "0.95rem", marginBottom: 8 }}>5-Day Forecast</h3>
            {daily?.time?.length ? (
              <div className="forecast-cards">
                {daily.time.slice(0, 5).map((date, i) => (
                  <FeatureCard
                    key={date}
                    title={formatDay(date)}
                    metrics={[
                      {
                        label: "Max",
                        value: daily.temperature_2m_max?.[i] != null ? `${Math.round(daily.temperature_2m_max[i])}°C` : "—",
                      },
                      {
                        label: "Min",
                        value: daily.temperature_2m_min?.[i] != null ? `${Math.round(daily.temperature_2m_min[i])}°C` : "—",
                      },
                    ]}
                  />
                ))}
              </div>
            ) : (
              <p className="hint">No forecast data available.</p>
            )}
            <p className="hint" style={{ marginTop: 10 }}>
              Use this forecast to plan irrigation, spraying, and harvesting. Data from Open-Meteo.
            </p>
          </aside>
        </div>
      )}
    </section>
  );
};

export default Weather;
