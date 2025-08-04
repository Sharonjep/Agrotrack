import React, { useState, useEffect } from 'react';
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
  ResponsiveContainer
} from 'recharts';

const App = () => {
  const [formData, setFormData] = useState({
    sensor_id: '',
    temperature: '',
    humidity: '',
  });

  const [message, setMessage] = useState(null);
  const [sensorData, setSensorData] = useState([]);

  const apiUrl = 'https://jrf1thlbf6.execute-api.us-west-2.amazonaws.com/prod/submit';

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
        fetchSensorData();
      } else {
        setMessage({ type: 'danger', text: result.error || '❌ Failed to save data.' });
      }
    } catch (err) {
      setMessage({ type: 'danger', text: '🚫 Network error. Try again.' });
    }
  };

  const fetchSensorData = async () => {
    try {
      const res = await fetch(apiUrl.replace('/submit', ''), {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      const result = await res.json();
      const formatted = (result.data || []).map((entry) => {
        const anomaly = entry.anomaly === 'True' || entry.anomaly === true;
        const ml_risk = getPredictedRisk(
          parseFloat(entry.temperature),
          parseFloat(entry.humidity)
        );
        return {
          ...entry,
          timestamp: new Date(entry.timestamp).toISOString(),
          anomaly,
          ml_risk,
        };
      });
      setSensorData(formatted);
    } catch (err) {
      console.error('Failed to fetch sensor data:', err);
    }
  };

 
  const handleDownloadCSV = async () => {
    try {
      const response = await axios.get(
        'https://jrf1thlbf6.execute-api.us-west-2.amazonaws.com/prod?export=csv'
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

  useEffect(() => {
    fetchSensorData();
  }, []);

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

        {/* Navbar */}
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
                          sensorData.map((entry) => (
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

                <div className="card glass-card p-4 mb-5">
                  <h4 className="text-center mb-3">Sensor Trends</h4>
                  {sensorData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={sensorData.slice(-10)} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="timestamp" tickFormatter={(tick) => new Date(tick).toLocaleTimeString()} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="temperature" stroke="#ff7300" name="Temperature (°C)" />
                        <Line type="monotone" dataKey="humidity" stroke="#387908" name="Humidity (%)" />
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
              © 2025 AgroTrack | Developed by <strong>Sharon Jepngetich</strong> 💻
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

export default App;
