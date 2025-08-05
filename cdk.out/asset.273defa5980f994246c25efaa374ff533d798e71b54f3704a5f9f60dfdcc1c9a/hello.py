import json
import os
import boto3
import uuid
from datetime import datetime

dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table(os.environ['TABLE_NAME'])

def lambda_handler(event, context):
    print("Received event:", json.dumps(event))  # 🪵 Log incoming event

    try:
        body = event.get("body")

        if not body:
            return {
                "statusCode": 400,
                "body": json.dumps({"error": "Missing or empty request body"})
            }

        data = json.loads(body)

        sensor_id = data.get("sensor_id")
        temperature = data.get("temperature")
        humidity = data.get("humidity")

        if not sensor_id or temperature is None or humidity is None:
            return {
                "statusCode": 400,
                "body": json.dumps({"error": "Missing required fields"})
            }

        item = {
            "sensor_id": sensor_id,
            "timestamp": datetime.utcnow().isoformat(),
            "temperature": str(temperature),
            "humidity": str(humidity),
            "id": str(uuid.uuid4())
        }

        table.put_item(Item=item)

        return {
            "statusCode": 200,
            "body": json.dumps({"message": "Data saved successfully", "item": item})
        }

    except Exception as e:
        return {
            "statusCode": 500,
            "body": json.dumps({"error": str(e)})
        }
