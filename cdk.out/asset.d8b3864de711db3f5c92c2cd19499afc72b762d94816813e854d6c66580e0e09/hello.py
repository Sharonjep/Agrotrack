import React, { useState, useEffect } from 'react';
import './App.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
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
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (res.ok) {
        setMessage({ type: 'success', text: '✅ Data saved successfully!' });
        setFormData({ sensor_id: '', temperature: '', humidity: '' });
        fetchSensorData();
      } else {
        setMessage({
          type: 'danger',
          text: result.error || '❌ Failed to save data.',
        });
      }
    } catch (err) {
      setMessage({ type: 'danger', text: '🚫 Network error. Try again.' });
    }
  };

  const fetchSensorData = async () => {
    try {
      const res = await fetch(apiUrl, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      const result = await res.json();
      const formatted = (result.data || []).map((entry) => ({
        ...entry,
        timestamp: new Date(entry.timestamp).toISOString(),
      }));
      setSensorData(formatted);
    } catch (err) {
      console.error('Failed to fetch sensor data:', err);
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

        <nav className="navbar navbar-dark bg-success">
          <div className="container-fluid">
            <a className="navbar-brand fw-bold fs-4 m-0" href="#">
              AgroTrack
            </a>
          </div>
        </nav>

        <Routes>
          <Route
            path="/"
            element={
              <div className="container mt-4">
                <div className="card glass-card p-4 mb-4">
                  <h4 className="text-center mb-3">📡 Submit Sensor Data</h4>
                  {message && (
                    <div className={`alert alert-${message.type}`}>
                      {message.text}
                    </div>
                  )}
                  <form onSubmit={handleSubmit}>
                    <input
                      className="form-control mb-2"
                      name="sensor_id"
                      placeholder="Sensor ID"
                      value={formData.sensor_id}
                      onChange={handleChange}
                      required
                    />
                    <input
                      className="form-control mb-2"
                      name="temperature"
                      type="number"
                      step="0.1"
                      placeholder="Temperature (°C)"
                      value={formData.temperature}
                      onChange={handleChange}
                      required
                    />
                    <input
                      className="form-control mb-3"
                      name="humidity"
                      type="number"
                      step="0.1"
                      placeholder="Humidity (%)"
                      value={formData.humidity}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="submit"
                      className="btn btn-success w-100"
                      disabled={
                        !formData.sensor_id ||
                        !formData.temperature ||
                        !formData.humidity
                      }
                    >
                      Submit
                    </button>
                  </form>
                </div>

                <div className="card glass-card p-3 mb-5">
                  <h5 className="text-center mb-3">📊 Sensor Data Records</h5>
                  <div className="table-responsive">
                    <table className="table table-hover table-bordered table-sm text-white">
                      <thead className="table-success text-dark">
                        <tr>
                          <th>Sensor ID</th>
                          <th>Temperature (°C)</th>
                          <th>Humidity (%)</th>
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
                              <td>
                                {new Date(entry.timestamp).toLocaleString()}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="4" className="text-center">
                              No data available
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card glass-card p-4 mb-5">
                  <h4 className="text-center mb-3">📈 Sensor Trends</h4>
                  {sensorData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart
                        data={sensorData.slice(-10)}
                        margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="timestamp"
                          tickFormatter={(tick) =>
                            new Date(tick).toLocaleTimeString()
                          }
                        />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="temperature"
                          stroke="#ff7300"
                          name="Temperature (°C)"
                        />
                        <Line
                          type="monotone"
                          dataKey="humidity"
                          stroke="#387908"
                          name="Humidity (%)"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-center">No chart data to display.</p>
                  )}
                </div>
              </div>
            }
          />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
