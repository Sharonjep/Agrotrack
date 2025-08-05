import json
import os
import boto3
import uuid
from datetime import datetime

dynamodb = boto3.resource('dynamodb')
table_name = os.environ['TABLE_NAME']
table = dynamodb.Table(table_name)

def lambda_handler(event, context):
    sensor_id = "sensor-001"
    timestamp = datetime.utcnow().isoformat()
    temperature = 25.6

    response = table.put_item(
        Item={
            "sensor_id": sensor_id,
            "timestamp": timestamp,
            "temperature": temperature,
        }
    )

    return {
        "statusCode": 200,
        "body": json.dumps({"message": "Data stored successfully", "response": response})
    }