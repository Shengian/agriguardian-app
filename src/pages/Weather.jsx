import React, { useState, useEffect, useCallback, useRef } from "react";
import FeatureCard from "../components/FeatureCard.jsx";

const OPEN_METEO_FORECAST = "https://api.open-meteo.com/v1/forecast";
const OPEN_METEO_GEOCODE = "https://geocoding-api.open-meteo.com/v1/search";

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
  const [cityQuery, setCityQuery] = useState("");
  const [locationLabel, setLocationLabel] = useState("Current Location");
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchWeather = useCallback(async (lat, lon, label = "Current Location") => {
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
      const res = await fetch(`${OPEN_METEO_FORECAST}?${params}`);
      if (!res.ok) throw new Error("Weather request failed");
      const data = await res.json();
      if (!mountedRef.current) return;
      setLatitude(lat);
      setLongitude(lon);
      setLocationLabel(label);
      setWeatherData(data);
    } catch {
      if (mountedRef.current) {
        setError("Unable to load weather. Check internet connection or try searching a city.");
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  const requestGpsWeather = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Location is not supported by this device. Search your city above.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!mountedRef.current) return;
        fetchWeather(pos.coords.latitude, pos.coords.longitude, "GPS Location");
      },
      (err) => {
        if (!mountedRef.current) return;
        if (err.code === 1) {
          setError("Location permission denied. Enable location access or search your city above.");
        } else {
          setError("Could not get GPS location. Search your city above.");
        }
        setLoading(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }, [fetchWeather]);

  useEffect(() => {
    requestGpsWeather();
  }, [requestGpsWeather]);

  const handleCitySearch = async (e) => {
    e.preventDefault();
    const query = cityQuery.trim();
    if (!query) return;

    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        name: query,
        count: "1",
        language: "en",
        format: "json",
      });
      const res = await fetch(`${OPEN_METEO_GEOCODE}?${params}`);
      if (!res.ok) throw new Error("Location lookup failed");
      const geo = await res.json();
      const match = geo?.results?.[0];
      if (!match) {
        if (mountedRef.current) {
          setError(`No location found for "${query}". Try a nearby town or city.`);
          setLoading(false);
        }
        return;
      }
      const label = [match.name, match.admin1, match.country].filter(Boolean).join(", ");
      await fetchWeather(match.latitude, match.longitude, label);
    } catch {
      if (mountedRef.current) {
        setError("Unable to search city. Check your internet connection.");
        setLoading(false);
      }
    }
  };

  const current = weatherData?.current_weather;
  const daily = weatherData?.daily;

  return (
    <section className="section" aria-labelledby="weather-title">
      <div className="section-header">
        <h2 className="section-title" id="weather-title">
          Weather Monitoring
        </h2>
        <p className="section-subtitle">
          Real-time weather and a 5-day forecast for irrigation, spraying, and harvesting planning.
        </p>
      </div>

      <form className="weather-search-row" onSubmit={handleCitySearch}>
        <input
          type="text"
          className="input"
          placeholder="Search city or town (e.g. Idukki, Munnar)"
          value={cityQuery}
          onChange={(e) => setCityQuery(e.target.value)}
          aria-label="City search"
        />
        <button type="submit" className="btn btn-primary" disabled={loading || !cityQuery.trim()}>
          Search
        </button>
        <button type="button" className="btn btn-outline" disabled={loading} onClick={requestGpsWeather}>
          Use GPS
        </button>
      </form>

      {loading && <p className="status neutral">Fetching weather data...</p>}

      {error && <p className="status error">{error}</p>}

      {!loading && !error && weatherData && (
        <div className="section-grid" style={{ marginTop: 20 }}>
          <div style={{ textAlign: "left" }}>
            <FeatureCard
              badge="Current weather"
              title={locationLabel}
              metrics={[
                {
                  label: "Coordinates",
                  value:
                    latitude != null && longitude != null ? `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°` : "—",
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

          <aside style={{ textAlign: "left" }}>
            <h3 style={{ fontSize: "1rem", marginBottom: 10, color: "var(--accent)" }}>5-Day Forecast</h3>
            {daily?.time?.length ? (
              <div className="forecast-cards">
                {daily.time.slice(0, 5).map((date, i) => (
                  <FeatureCard
                    key={date}
                    title={formatDay(date)}
                    metrics={[
                      {
                        label: "Max",
                        value:
                          daily.temperature_2m_max?.[i] != null ? `${Math.round(daily.temperature_2m_max[i])}°C` : "—",
                      },
                      {
                        label: "Min",
                        value:
                          daily.temperature_2m_min?.[i] != null ? `${Math.round(daily.temperature_2m_min[i])}°C` : "—",
                      },
                    ]}
                  />
                ))}
              </div>
            ) : (
              <p className="hint">No forecast data available.</p>
            )}
            <p className="hint" style={{ marginTop: 12 }}>
              Use this forecast to plan irrigation, spraying, and harvesting. Data from Open-Meteo.
            </p>
          </aside>
        </div>
      )}
    </section>
  );
};

export default Weather;
