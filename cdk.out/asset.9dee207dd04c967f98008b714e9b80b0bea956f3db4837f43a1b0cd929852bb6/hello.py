import json
import boto3
import os
import uuid
from datetime import datetime
from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table(os.environ['TABLE_NAME'])

def lambda_handler(event, context):
    method = event.get("httpMethod", "")

    try:
        if method == 'POST':
            if not event.get("body"):
                return {
                    "statusCode": 400,
                    "body": json.dumps({"error": "Missing or empty request body"})
                }

            data = json.loads(event["body"])

            item = {
                "id": str(uuid.uuid4()),
                "sensor_id": data["sensor_id"],
                "temperature": str(data["temperature"]),
                "humidity": str(data["humidity"]),
                "timestamp": datetime.utcnow().isoformat()
            }

            table.put_item(Item=item)

            return {
                "statusCode": 200,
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
                "body": json.dumps({"data": items})
            }

        else:
            return {
                "statusCode": 405,
                "body": json.dumps({"error": f"Method {method} not allowed"})
            }

    except Exception as e:
        return {
            "statusCode": 500,
            "body": json.dumps({"error": str(e)})
        }
