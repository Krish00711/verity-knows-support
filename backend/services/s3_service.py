import boto3
from botocore.exceptions import ClientError
from config import settings


class S3KnowledgeBaseService:
    def __init__(self):
        self.client = boto3.client(
            "s3",
            region_name=settings.AWS_REGION,
        )
        self.bucket = settings.AWS_S3_BUCKET

    def get_refund_policy(self):
        try:
            response = self.client.get_object(
                Bucket=self.bucket,
                Key="refund-policy.txt",
            )
            return response["Body"].read().decode("utf-8")
        except ClientError as exc:
            raise RuntimeError(
                "Unable to retrieve the refund policy from S3"
            ) from exc
