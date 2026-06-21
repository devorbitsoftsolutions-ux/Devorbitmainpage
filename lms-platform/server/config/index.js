import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load RS256 keys
const privateKeyPath = resolve(__dirname, '..', process.env.JWT_PRIVATE_KEY_PATH || 'keys/private.pem');
const publicKeyPath = resolve(__dirname, '..', process.env.JWT_PUBLIC_KEY_PATH || 'keys/public.pem');

let jwtPrivateKey, jwtPublicKey;
try {
  jwtPrivateKey = readFileSync(privateKeyPath, 'utf8');
  jwtPublicKey = readFileSync(publicKeyPath, 'utf8');
} catch {
  console.warn('JWT RSA keys not found, falling back to HS256. Generate keys with: node -e "..."');
}

const config = {
  port: process.env.PORT || 5000,

  // RS256 JWT
  jwtPrivateKey: jwtPrivateKey || process.env.JWT_SECRET || 'lms-jwt-secret-dev',
  jwtPublicKey: jwtPublicKey || process.env.JWT_SECRET || 'lms-jwt-secret-dev',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',

  // Stripe
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',

  // AI
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',

  // Cloudinary (legacy)
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',

  // AWS S3
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  awsRegion: process.env.AWS_REGION || 'us-east-1',
  awsS3Bucket: process.env.AWS_S3_BUCKET || 'lms-uploads',

  // Redis
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

  // SMTP
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: process.env.SMTP_PORT || 587,
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  fromEmail: process.env.FROM_EMAIL || 'noreply@lms.com',

  // Client
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(s => s.trim()),

  // Payments
  certificatePriceCents: parseInt(process.env.CERTIFICATE_PRICE_CENTS || '999'),

  // Twilio
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || '',
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || '',
  twilioWhatsappNumber: process.env.TWILIO_WHATSAPP_NUMBER || '',

  // Email
  emailUser: process.env.EMAIL_USER || process.env.SMTP_USER || '',
  emailPass: process.env.EMAIL_PASS || process.env.SMTP_PASS || '',

  // MFA
  mfaIssuer: process.env.MFA_ISSUER || 'LMS Platform',
};

export default config;
