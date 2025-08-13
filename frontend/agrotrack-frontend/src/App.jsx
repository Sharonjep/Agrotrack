import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import iotImage from './img/iot-image.jpeg';
import axios from 'axios';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Scatter
} from 'recharts';

const App = () => {
  const [formData, setFormData] = useState({
    sensor_id: '',
    temperature: '',
    humidity: '',
  });

  const [message, setMessage] = useState(null);
  const [sensorData, setSensorData] = useState([]);
  const [summary, setSummary] = useState({
    avgTemp: 0,
    avgHumidity: 0,
    total: 0,
    anomalies: 0,
    activeSensors: 0,
    lastUpdate: '-',
  });
  const [isLive, setIsLive] = useState(false);

  const apiUrl = 'https://jrf1thlbf6.execute-api.us-west-2.amazonaws.com/prod/submit';
  const getBaseUrl = () => apiUrl.replace('/submit', '');

  
  const getPredictedRisk = (temperature, humidity) => {
    if (temperature > 30 && humidity < 40) return 'High';
    if (temperature < 15 && humidity > 85) return 'Moderate';
    return 'Low';
  };

  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const result = await res.json();

      if (res.ok) {
        const anomaly = result.anomaly === 'True' || result.anomaly === true;
        setMessage({
          type: anomaly ? 'warning' : 'success',
          text: anomaly
            ? ' Data saved but flagged as anomaly!'
            : ' Data saved successfully!',
        });
        setFormData({ sensor_id: '', temperature: '', humidity: '' });
        await fetchSensorData(); 
      } else {
        setMessage({ type: 'danger', text: result.error || '❌ Failed to save data.' });
      }
    } catch (err) {
      setMessage({ type: 'danger', text: '🚫 Network error. Try again.' });
    }
  };

  
  const fetchSensorData = async () => {
    try {
      const res = await fetch(getBaseUrl(), {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      const result = await res.json();
      const rows = (result.data || []).map((entry, idx) => {
        const anomaly = entry.anomaly === 'True' || entry.anomaly === true;
        const ml_risk = getPredictedRisk(
          parseFloat(entry.temperature),
          parseFloat(entry.humidity)
        );
        return {
          ...entry,
          id: entry.id || entry._id || idx,
          sensor_id: entry.sensor_id || entry.sensorId || entry.sensor || 'unknown',
          temperature: Number(entry.temperature),
          humidity: Number(entry.humidity),
          anomaly,
          ml_risk, 
          timestamp: entry.timestamp ? new Date(entry.timestamp).toISOString() : new Date().toISOString(),
        };
      });

     
      rows.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      setSensorData(rows);

     
      computeSummary(rows);
    } catch (err) {
      console.error('Failed to fetch sensor data:', err);
    }
  };

  const computeSummary = (rows) => {
    if (!rows || rows.length === 0) {
      setSummary({
        avgTemp: 0,
        avgHumidity: 0,
        total: 0,
        anomalies: 0,
        activeSensors: 0,
        lastUpdate: '-',
      });
      setIsLive(false);
      return;
    }

    const total = rows.length;
    const avgTemp = (rows.reduce((s, r) => s + (Number(r.temperature) || 0), 0) / total) || 0;
    const avgHumidity = (rows.reduce((s, r) => s + (Number(r.humidity) || 0), 0) / total) || 0;
    const anomalies = rows.filter(r => r.anomaly === true).length;
    const activeSensors = new Set(rows.map(r => r.sensor_id)).size;
    const latest = rows[rows.length - 1];
    const lastUpdate = new Date(latest.timestamp).toLocaleString();

    setSummary({
      avgTemp: Number(avgTemp.toFixed(1)),
      avgHumidity: Number(avgHumidity.toFixed(1)),
      total,
      anomalies,
      activeSensors,
      lastUpdate,
    });

    const now = Date.now();
    const latestTs = new Date(latest.timestamp).getTime();
    setIsLive(now - latestTs < 30000);
  };

 
  const handleDownloadCSV = async () => {
    try {
      const response = await axios.get(
        `${getBaseUrl()}?export=csv`
      );
      const { download_url } = response.data;
      if (download_url) {
        window.open(download_url, '_blank');
      } else {
        alert('No CSV URL returned.');
      }
    } catch (error) {
      console.error('CSV download error:', error);
      alert('Failed to download CSV.');
    }
  };

  
  const intervalRef = useRef(null);
  useEffect(() => {
    fetchSensorData();
    intervalRef.current = setInterval(fetchSensorData, 10000); // 10s
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
   
  }, []);

 
  const generateInsight = (latest) => {
    if (!latest) return { text: "No sensor data available yet.", level: "info" };

    const temp = Number(latest.temperature || 0);
    const hum = Number(latest.humidity || 0);

    if (hum < 30) {
      return { text: "Soil moisture is low — consider irrigating within 3 hours.", level: "warning" };
    }
    if (hum > 85) {
      return { text: "High humidity detected — risk of fungal disease. Inspect crop.", level: "danger" };
    }
    if (temp > 35) {
      return { text: "High temperature detected — consider shading or cooling measures.", level: "warning" };
    }
    if (temp < 5) {
      return { text: "Low temperature — frost risk. Protect sensitive crops.", level: "warning" };
    }

    return { text: "Sensor readings are within normal ranges.", level: "success" };
  };

  
  const chartData = sensorData.length > 0 ? sensorData.slice(-20).map((d) => ({
    ...d,
    
  })) : [];

  const highAnomalies = chartData.filter(d => d.ml_risk === 'High' || d.ml_risk === 'high');
  const moderateAnomalies = chartData.filter(d => d.ml_risk === 'Moderate' || d.ml_risk === 'moderate');

  return (
    <Router>
      <div className="app-container text-white">
       
        {[...Array(7)].map((_, i) => (
          <div
            key={i}
            className="leaf"
            style={{
              left: `${Math.random() * 100}vw`,
              animationDuration: `${5 + Math.random() * 5}s`,
              animationDelay: `${Math.random() * 5}s`,
            }}
          ></div>
        ))}

       
        <nav className="navbar navbar-dark bg-success">
          <div className="container-fluid">
            <Link to="/" className="navbar-brand fw-bold fs-4 m-0">
              AgroTrack
            </Link>
            <div className="d-flex gap-2">
              <Link to="/" className="btn btn-outline-light btn-sm">Home</Link>
              <Link to="/dashboard" className="btn btn-light btn-sm">Dashboard</Link>
            </div>
          </div>
        </nav>

        <Routes>
          
          <Route
            path="/"
            element={
              <div className="container mt-5 text-center">
                <h1 className="display-4 fw-bold mb-4 text-success">Welcome to AGROTRACK</h1>

                <p className="fs-5 text-dark mb-4">
                  Monitor your farm’s soil in real-time and get AI-driven alerts for anomalies.
                </p>

                <img
                  src={iotImage}
                  alt="AgroTrack Smart Farming"
                  className="img-fluid rounded shadow mb-4"
                  style={{
                    maxHeight: '300px',
                    width: '100%',
                    objectFit: 'cover',
                    borderRadius: '12px'
                  }}
                />

                <Link to="/dashboard" className="btn btn-success btn-lg mb-5">
                  Launch Dashboard
                </Link>

                <section className="text-start px-3">
                  <h3 className="text-success fw-bold mb-3">🌾 About AgroTrack</h3>
                  <p className="text-dark fs-5">
                    AgroTrack is a smart soil monitoring solution that combines real-time sensor data,
                    anomaly detection, and cloud-based intelligence to support sustainable farming practices.
                  </p>
                  <p className="text-dark fs-5">
                    Designed for smallholder farmers and researchers, it delivers instant insights using
                    machine learning and AWS cloud services enabling proactive decisions and early alerts.
                  </p>
                </section>
              </div>
            }
          />

          
          <Route
            path="/dashboard"
            element={
              <div className="container mt-4">
                
                <div className="row mb-4">
                  <div className="col-12 col-sm-6 col-md-3 mb-3">
                    <div className="card summary-card p-3 text-center">
                      <h6>Average Temp</h6>
                      <div className="display-6 text-danger">{summary.avgTemp}°C</div>
                      <small className="text-muted">Across all sensors</small>
                    </div>
                  </div>

                  <div className="col-md-3">
                    <div className="card summary-card p-3 text-center">
                      <h6>Average Humidity</h6>
                      <div className="display-6 text-primary">{summary.avgHumidity}%</div>
                      <small className="text-muted">Across all sensors</small>
                    </div>
                  </div>

                  <div className="col-md-3">
                    <div className="card summary-card p-3 text-center">
                      <h6>Active Sensors</h6>
                      <div className="display-6 text-success">{summary.activeSensors}</div>
                      <small className="text-muted">Unique sensor IDs</small>
                    </div>
                  </div>

                  <div className="col-md-3">
                    <div className="card summary-card p-3 text-center">
                      <h6>Last Update <span style={{marginLeft:8}}>{isLive ? <span className="live-dot" title="Live"></span> : null}</span></h6>
                      <div className="text-muted small">{summary.lastUpdate}</div>
                      <small className="text-muted">Latest reading</small>
                    </div>
                  </div>
                </div>

                {/* Insight Card */}
                <div className="mb-4">
                  <InsightBox latest={sensorData.length ? sensorData[sensorData.length - 1] : null} />
                </div>

                {/* Submit form (unchanged) */}
                <div className="card glass-card p-4 mb-4">
                  <h4 className="text-center mb-3">Submit Sensor Data</h4>
                  {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
                  <form onSubmit={handleSubmit}>
                    <input className="form-control mb-2" name="sensor_id" placeholder="Sensor ID" value={formData.sensor_id} onChange={handleChange} required />
                    <input className="form-control mb-2" name="temperature" type="number" step="0.1" placeholder="Temperature (°C)" value={formData.temperature} onChange={handleChange} required />
                    <input className="form-control mb-3" name="humidity" type="number" step="0.1" placeholder="Humidity (%)" value={formData.humidity} onChange={handleChange} required />
                    <button type="submit" className="btn btn-success w-100" disabled={!formData.sensor_id || !formData.temperature || !formData.humidity}>Submit</button>
                  </form>
                </div>

                {/* Table unchanged (keeps existing look) */}
                <div className="card glass-card p-3 mb-4">
                  <h5 className="text-center mb-3">Sensor Data Records</h5>
                  <div className="table-responsive">
                    <table className="table table-hover table-bordered table-sm text-white">
                      <thead className="table-success text-dark">
                        <tr>
                          <th>Sensor ID</th>
                          <th>Temperature (°C)</th>
                          <th>Humidity (%)</th>
                          <th>Anomaly</th>
                          <th>ML Risk Level</th>
                          <th>Timestamp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sensorData.length > 0 ? (
                          sensorData.slice().reverse().map((entry) => (
                            <tr key={entry.id}>
                              <td>{entry.sensor_id}</td>
                              <td>{entry.temperature}</td>
                              <td>{entry.humidity}</td>
                              <td>{entry.anomaly ? <span className="badge bg-danger">Anomaly</span> : <span className="badge bg-success">Normal</span>}</td>
                              <td>{entry.ml_risk === 'High' ? <span className="badge bg-danger">High Risk</span> : entry.ml_risk === 'Moderate' ? <span className="badge bg-warning text-dark">Moderate</span> : <span className="badge bg-info">Low Risk</span>}</td>
                              <td>{new Date(entry.timestamp).toLocaleString()}</td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan="6" className="text-center">No data available</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Trends chart with anomaly markers */}
                <div className="card glass-card p-4 mb-5">
                  <h4 className="text-center mb-3">Sensor Trends</h4>
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="timestamp" tickFormatter={(tick) => new Date(tick).toLocaleTimeString()} />
                        <YAxis />
                        <Tooltip labelFormatter={(label) => new Date(label).toLocaleString()} />
                        <Legend />
                        <Line type="monotone" dataKey="temperature" stroke="#ff7300" name="Temperature (°C)" dot={false} />
                        <Line type="monotone" dataKey="humidity" stroke="#387908" name="Humidity (%)" dot={false} />
                        {/* Anomaly scatter markers (temperature-based) */}
                        <Scatter data={highAnomalies} fill="red" line shape="circle" />
                        <Scatter data={moderateAnomalies} fill="yellow" line shape="circle" />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-center">No chart data to display.</p>
                  )}
                </div>

                <div className="text-center mb-5">
                  <button onClick={handleDownloadCSV} className="btn btn-outline-success">
                    Download Sensor Data CSV
                  </button>
                </div>
              </div>
            }
          />
        </Routes>

        <footer className="bg-success text-white text-center py-3 mt-5">
          <div className="container">
            <p className="mb-1">
              © 2025 AgroTrack | Developed by <strong>Sharon Jepngetich</strong>
            </p>
            <div>
              <a href="https://github.com/Sharonjep" target="_blank" rel="noopener noreferrer" className="text-white text-decoration-none me-3">🌐 GitHub</a>
              <a href="https://www.linkedin.com/in/sharon-jepngetich" target="_blank" rel="noopener noreferrer" className="text-white text-decoration-none">🔗 LinkedIn</a>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
};


const InsightBox = ({ latest }) => {
  const insight = (latest) ? (() => {
    const temp = Number(latest.temperature || 0);
    const hum = Number(latest.humidity || 0);
    if (hum < 30) return { text: "Soil moisture is low — consider irrigating within 3 hours.", level: "warning" };
    if (hum > 85) return { text: "High humidity detected — risk of fungal disease. Inspect crop.", level: "danger" };
    if (temp > 35) return { text: "High temperature detected — consider shading or cooling measures.", level: "warning" };
    if (temp < 5) return { text: "Low temperature — frost risk. Protect sensitive crops.", level: "warning" };
    return { text: "Sensor readings are within normal ranges.", level: "success" };
  })() : { text: "No sensor data available yet.", level: "info" };

  const cls = insight.level === 'danger' ? 'bg-danger text-white' : insight.level === 'warning' ? 'bg-warning' : insight.level === 'success' ? 'bg-success text-white' : 'bg-light';

  return (
    <div className={`card p-3 ${cls}`}>
      <h6 className="mb-2">AI Insight</h6>
      <p className="mb-0">{insight.text}</p>
      {latest && <small className="d-block mt-2 text-muted">Last: {latest.sensor_id} — {latest.temperature}°C / {latest.humidity}% at {new Date(latest.timestamp).toLocaleString()}</small>}
    </div>
  );
};

export default App;
