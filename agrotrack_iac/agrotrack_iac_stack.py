from aws_cdk import (
    Stack,
    CfnOutput,
    aws_cognito as cognito,
    aws_lambda as _lambda,
    aws_apigateway as apigw,
    aws_dynamodb as ddb,
    aws_sns as sns,
    RemovalPolicy
)
from constructs import Construct

class AgrotrackIacStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # ─────────────────────────────────────────────
        # 👤 Cognito User Pool + Client
        # ─────────────────────────────────────────────
        user_pool = cognito.UserPool(
            self, "AgroTrackUserPool",
            user_pool_name="AgroTrackUsers",
            self_sign_up_enabled=True,
            sign_in_aliases=cognito.SignInAliases(username=True, email=True),
            auto_verify=cognito.AutoVerifiedAttrs(email=True),
            password_policy=cognito.PasswordPolicy(
                min_length=8,
                require_lowercase=True,
                require_uppercase=True,
                require_digits=True,
                require_symbols=False
            ),
            account_recovery=cognito.AccountRecovery.EMAIL_ONLY
        )

        user_pool_client = cognito.UserPoolClient(
            self, "AgroTrackUserPoolClient",
            user_pool=user_pool,
            generate_secret=False
        )

        # ─────────────────────────────────────────────
        # 🗃️ DynamoDB Table for Sensor Data
        # ─────────────────────────────────────────────
        table = ddb.Table(
            self, "AgroSensorData",
            partition_key={"name": "sensor_id", "type": ddb.AttributeType.STRING},
            sort_key={"name": "timestamp", "type": ddb.AttributeType.STRING},
            removal_policy=RemovalPolicy.DESTROY
        )

        # ─────────────────────────────────────────────
        # 🔔 SNS Topic
        # ─────────────────────────────────────────────
        topic = sns.Topic.from_topic_arn(
            self, "AgroTrackAlertTopicRef",
            "arn:aws:sns:us-west-2:850995580187:AgroTrackAlertTopic"
        )

        # ─────────────────────────────────────────────
        # 🧠 Lambda Function
        # ─────────────────────────────────────────────
        agro_lambda = _lambda.Function(
            self, "AgroTrackLambda",
            runtime=_lambda.Runtime.PYTHON_3_10,
            handler="hello.lambda_handler",
            code=_lambda.Code.from_asset("lambda"),
            environment={
                "TABLE_NAME": table.table_name,
                "SNS_TOPIC_ARN": topic.topic_arn
            }
        )

        table.grant_read_write_data(agro_lambda)
        topic.grant_publish(agro_lambda)

        # ─────────────────────────────────────────────
        # 🌐 API Gateway
        # ─────────────────────────────────────────────
        api = apigw.RestApi(
            self, "AgroTrackAPI",
            rest_api_name="AgroTrack API",
            default_cors_preflight_options=apigw.CorsOptions(
                allow_origins=apigw.Cors.ALL_ORIGINS,
                allow_methods=["GET", "POST", "OPTIONS"]
            )
        )

        # Public Root Endpoints (optional)
        api.root.add_method("GET", apigw.LambdaIntegration(agro_lambda))
        api.root.add_method("POST", apigw.LambdaIntegration(agro_lambda))

        # Public /submit Endpoint (auth removed)
        submit = api.root.add_resource("submit")
        submit.add_method(
            "POST",
            apigw.LambdaIntegration(agro_lambda),
            authorization_type=apigw.AuthorizationType.NONE
        )
        submit.add_method(
            "GET",
            apigw.LambdaIntegration(agro_lambda),
            authorization_type=apigw.AuthorizationType.NONE
        )

        # Outputs
        CfnOutput(self, "AgroTrackAPIEndpoint", value=api.url)
        CfnOutput(self, "UserPoolId", value=user_pool.user_pool_id)
        CfnOutput(self, "UserPoolClientId", value=user_pool_client.user_pool_client_id)
