import React from 'react';
import { useNavigate } from 'react-router-dom';


const Home = () => {
    const navigate = useNavigate();

    return (
        <div className="container text-center py-5">
            <h1 className="display-4 fw-bold text-success mb-3">Welcome to AGROTRACK</h1>
            <p className="lead mb-4">
                Empowering smart agriculture with real-time IOT data, AI-driven anomaly detection,
                and automated alerts. Monitor your crops like never before.
                
            </p>
             <img
        src="https://img.freepik.com/free-vector/ai-agriculture-concept-illustration_114360-8932.jpg"
        alt="AgroTrack Illustration"
        className="img-fluid mb-4 rounded shadow"
        style={{ maxHeight: '300px' }}
      />
      <button className="btn btn-success btn-lg px-4" onClick={() => navigate('/dashboard')}>
        Launch Dashboard
      </button>
        </div>
    )
}