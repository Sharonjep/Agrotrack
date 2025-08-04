from sklearn.ensemble import IsolationForest
import numpy as np
import joblib

# Sample training data (temperature, humidity)
X = np.array([
    [23.1, 55],
    [22.5, 53],
    [24.0, 50],
    [100, 10],  # anomaly
    [23.3, 54]
])

# Train Isolation Forest model
model = IsolationForest(contamination=0.1, random_state=42)
model.fit(X)

# Save model to file
joblib.dump(model, "soil_anomaly_model.pkl")
print("Model trained and saved as soil_anomaly_model.pkl")
