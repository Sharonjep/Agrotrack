import json
import boto3
import os
import uuid
from datetime import datetime
from boto3.dynamodb.conditions import Key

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


def lambda_handler(event, context):
    print("Received event:", json.dumps(event))
    method = event.get("httpMethod", "")

    headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "OPTIONS,POST,GET",
        "Access-Control-Allow-Headers": "*"
    }

    # Handle CORS preflight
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

            item = {
                "id": str(uuid.uuid4()),
                "sensor_id": data["sensor_id"],
                "temperature": str(data["temperature"]),
                "humidity": str(data["humidity"]),
                "timestamp": datetime.utcnow().isoformat()
            }

            print("Saving item:", item)
            table.put_item(Item=item)

            temperature = float(data["temperature"])
            humidity = float(data["humidity"])

            if temperature > 35 or humidity < 30:
                alert_message = (
                    f"⚠️ AgroTrack Alert!\n"
                    f"Sensor ID: {data['sensor_id']}\n"
                    f"Temperature: {temperature}°C\n"
                    f"Humidity: {humidity}%\n"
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
