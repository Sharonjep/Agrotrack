import os
import boto3
import json
from datetime import datetime

dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table(os.environ['TABLE_NAME'])

def lambda_handler(event, context):
    try:
        # Simulate incoming sensor data
        body = json.loads(event['body'])

        sensor_id = body.get('sensor_id')
        value = body.get('value')
        timestamp = datetime.utcnow().isoformat()

        if not sensor_id or not value:
            return {
                "statusCode": 400,
                "body": json.dumps({"message": "Missing sensor_id or value"})
            }

        # Write to DynamoDB
        table.put_item(Item={
            "sensor_id": sensor_id,
            "timestamp": timestamp,
            "value": value
        })

        return {
            "statusCode": 200,
            "body": json.dumps({"message": "Data stored successfully"})
        }

    except Exception as e:
        return {
            "statusCode": 500,
            "body": json.dumps({"error": str(e)})
        }
