import json
import boto3
import os
import uuid
from datetime import datetime
from boto3.dynamodb.conditions import Key
import numpy as np
import joblib

print("Initializing Lambda...")

# Initialize DynamoDB table
try:
    table_name = os.environ['TABLE_NAME']
    print("DynamoDB table name from env:", table_name)
    dynamodb = boto3.resource('dynamodb')
    table = dynamodb.Table(table_name)
except Exception as init_error:
    print("Environment or DynamoDB init error:", str(init_error))
    raise init_error

# Initialize SNS client
sns_client = boto3.client('sns')
sns_topic_arn = os.environ.get('SNS_TOPIC_ARN')

# Load the Isolation Forest model
try:
    model_path = os.path.join(os.path.dirname(__file__), "soil_anomaly_model.pkl")
    anomaly_model = joblib.load(model_path)
    print("Isolation Forest model loaded successfully.")
except Exception as model_error:
    print("Failed to load model:", str(model_error))
    anomaly_model = None

def lambda_handler(event, context):
    print("Received event:", json.dumps(event))
    method = event.get("httpMethod", "")

    headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "OPTIONS,POST,GET",
        "Access-Control-Allow-Headers": "*"
    }

    if method == "OPTIONS":
        return {
            "statusCode": 200,
            "headers": headers,
            "body": json.dumps({"message": "CORS preflight passed"})
        }

    try:
        if method == 'POST':
            if not event.get("body"):
                return {
                    "statusCode": 400,
                    "headers": headers,
                    "body": json.dumps({"error": "Missing or empty request body"})
                }

            data = json.loads(event["body"])
            required_fields = ["sensor_id", "temperature", "humidity"]
            for field in required_fields:
                if field not in data:
                    return {
                        "statusCode": 400,
                        "headers": headers,
                        "body": json.dumps({"error": f"Missing field: {field}"})
                    }

            temperature = float(data["temperature"])
            humidity = float(data["humidity"])

            item = {
                "id": str(uuid.uuid4()),
                "sensor_id": data["sensor_id"],
                "temperature": str(temperature),
                "humidity": str(humidity),
                "timestamp": datetime.utcnow().isoformat()
            }

            print("Saving item:", item)
            table.put_item(Item=item)

            is_anomaly = False
            reason = ""

            # Anomaly detection with Isolation Forest
            if anomaly_model:
                prediction = anomaly_model.predict(np.array([[temperature, humidity]]))[0]
                if prediction == -1:
                    is_anomaly = True
                    reason = "Detected by Isolation Forest model"

            # Rule-based alert
            if temperature > 35 or humidity < 30:
                is_anomaly = True
                reason = "Temperature or humidity out of range"

            if is_anomaly:
                alert_message = (
                    f"⚠️ AgroTrack Alert!\n"
                    f"Sensor ID: {data['sensor_id']}\n"
                    f"Temperature: {temperature}°C\n"
                    f"Humidity: {humidity}%\n"
                    f"Reason: {reason}\n"
                    f"Timestamp: {item['timestamp']}"
                )
                print("Sending alert via SNS:", alert_message)
                sns_client.publish(
                    TopicArn=sns_topic_arn,
                    Message=alert_message,
                    Subject="AgroTrack Sensor Alert"
                )

            return {
                "statusCode": 200,
                "headers": headers,
                "body": json.dumps({"message": "Data saved successfully", "item": item})
            }

        elif method == 'GET':
            params = event.get("queryStringParameters") or {}
            if "sensor_id" in params:
                sensor_id = params["sensor_id"]
                response = table.query(
                    KeyConditionExpression=Key("sensor_id").eq(sensor_id)
                )
                items = response.get("Items", [])
            else:
                scan = table.scan()
                items = scan.get("Items", [])

            return {
                "statusCode": 200,
                "headers": headers,
                "body": json.dumps({"data": items})
            }

        else:
            return {
                "statusCode": 405,
                "headers": headers,
                "body": json.dumps({"error": f"Method {method} not allowed"})
            }

    except Exception as e:
        print("Exception occurred:", str(e))
        return {
            "statusCode": 500,
            "headers": headers,
            "body": json.dumps({
                "error": "Internal server error",
                "details": str(e)
            })
        }
