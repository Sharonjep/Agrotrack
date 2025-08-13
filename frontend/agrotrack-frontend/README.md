#  AgroTrack - Smart Soil Monitoring Dashboard

AgroTrack is a smart farming solution that allows farmers, researchers, and agricultural enthusiasts to monitor soil conditions in real-time. Built with React and AWS serverless technologies, AgroTrack helps in detecting anomalies and supports sustainable decision-making using AI-driven insights.

---

##  Features

-  Real-time sensor data submission (Temperature, Humidity)
-  Dynamic dashboard with recent sensor data and trend charts
-  Built-in anomaly detection and machine learning risk indicators
-  One-click CSV export of sensor data from AWS S3
-  Clean, responsive interface optimized for mobile
-  Built with AWS Lambda, API Gateway, DynamoDB, and S3

---

##  Tech Stack

- **Frontend**: ReactJS, Bootstrap, Recharts
- **Backend**: AWS Lambda (Python), API Gateway, DynamoDB
- **Storage**: Amazon S3 for exporting sensor data (CSV)
- **Other Tools**: AWS CDK (Python), Axios, Git

---

##  How It Works

1. Sensor data is manually or programmatically submitted to an API Gateway.
2. AWS Lambda processes and stores the data in DynamoDB.
3. The frontend fetches and displays the data, with risk evaluation.
4. A dedicated Lambda function generates and uploads CSV reports to S3.
5. Users can download the CSV directly via the dashboard.


Live Demo
Check out the live AgroTrack dashboard here: [AgroTrack Live]http://agrotrack-frontend.s3-website-us-west-2.amazonaws.com
---

##  Project Structure

```bash
agrotrack-frontend/
├── src/
│   ├── App.jsx
│   ├── App.css
│   └── img/
│       └── iot-image.jpeg
├── public/
├── package.json
└── README.md
