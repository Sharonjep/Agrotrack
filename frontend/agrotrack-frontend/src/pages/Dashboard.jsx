import React, { useEffect, useState } from "react";

const Dashboard = () => {
  const [data, setData] = useState([]);

  const fetchSensorData = async () => {
    try {
      const response = await fetch(
        "https://jrf1thlbf6.execute-api.us-west-2.amazonaws.com/prod/submit"
      );
      const json = await response.json();
      setData(json.data || []);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    }
  };

  useEffect(() => {
    fetchSensorData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <h1 className="text-2xl font-bold mb-4 text-green-700">Sensor Dashboard</h1>
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200 rounded-md">
          <thead>
            <tr className="bg-green-100 text-left">
              <th className="p-2">Sensor ID</th>
              <th className="p-2">Temperature (°C)</th>
              <th className="p-2">Humidity (%)</th>
              <th className="p-2">Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.id} className="border-t">
                <td className="p-2">{item.sensor_id}</td>
                <td className="p-2">{item.temperature}</td>
                <td className="p-2">{item.humidity}</td>
                <td className="p-2">{new Date(item.timestamp).toLocaleString()}</td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan="4" className="text-center p-4">
                  No data available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Dashboard;
