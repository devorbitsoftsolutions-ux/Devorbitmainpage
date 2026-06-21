import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import config from '../config/index.js';
import crypto from 'crypto';

let s3Client = null;

function getS3Client() {
  if (!s3Client) {
    if (!config.awsAccessKeyId || !config.awsSecretAccessKey) {
      return null;
    }
    s3Client = new S3Client({
      region: config.awsRegion,
      credentials: {
        accessKeyId: config.awsAccessKeyId,
        secretAccessKey: config.awsSecretAccessKey,
      },
    });
  }
  return s3Client;
}

export function isS3Configured() {
  return !!config.awsAccessKeyId && !!config.awsSecretAccessKey;
}

export async function uploadToS3(file, folder = 'uploads') {
  const client = getS3Client();
  if (!client) {
    throw new Error('S3 not configured. Set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY');
  }

  const ext = file.originalname?.split('.').pop() || 'bin';
  const key = `${folder}/${crypto.randomUUID()}.${ext}`;

  await client.send(new PutObjectCommand({
    Bucket: config.awsS3Bucket,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
  }));

  return {
    key,
    url: `https://${config.awsS3Bucket}.s3.${config.awsRegion}.amazonaws.com/${key}`,
    bucket: config.awsS3Bucket,
  };
}

export async function deleteFromS3(key) {
  const client = getS3Client();
  if (!client || !key) return;
  await client.send(new DeleteObjectCommand({
    Bucket: config.awsS3Bucket,
    Key: key,
  }));
}

export async function getSignedDownloadUrl(key, expiresIn = 3600) {
  const client = getS3Client();
  if (!client || !key) return null;
  return getSignedUrl(client, new GetObjectCommand({
    Bucket: config.awsS3Bucket,
    Key: key,
  }), { expiresIn });
}
