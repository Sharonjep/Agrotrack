import aws_cdk as core
import aws_cdk.assertions as assertions

from agrotrack_iac.agrotrack_iac_stack import AgrotrackIacStack

# example tests. To run these tests, uncomment this file along with the example
# resource in agrotrack_iac/agrotrack_iac_stack.py
def test_sqs_queue_created():
    app = core.App()
    stack = AgrotrackIacStack(app, "agrotrack-iac")
    template = assertions.Template.from_stack(stack)

#     template.has_resource_properties("AWS::SQS::Queue", {
#         "VisibilityTimeout": 300
#     })
