import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(1).optional()
);

const clientUrlSchema = z
  .string()
  .default('http://localhost:5173')
  .refine(
    (value) => {
      const origins = value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      return (
        origins.length > 0 &&
        origins.every((origin) => {
          try {
            const parsed = new URL(origin);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        })
      );
    },
    { message: 'CLIENT_URL must contain one or more valid http(s) URLs' }
  );

const optionalBoolean = z.preprocess((value) => {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
    if (normalized === '') return undefined;
  }
  return value;
}, z.boolean().optional());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_PRODUCTION_URL: optionalNonEmptyString,
  MONGODB_URI: optionalNonEmptyString,
  MONGO_DB_NAME: optionalNonEmptyString,
  JWT_SECRET: optionalNonEmptyString,
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  CLIENT_URL: clientUrlSchema,
  COOKIE_SECURE: optionalBoolean,
  SMTP_HOST: optionalNonEmptyString,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optionalNonEmptyString,
  SMTP_PASSWORD: optionalNonEmptyString,
  AWS_REGION: optionalNonEmptyString,
  AWS_S3_BUCKET: optionalNonEmptyString,
  AWS_BUCKET_NAME: optionalNonEmptyString,
  AWS_ACCESS_KEY_ID: optionalNonEmptyString,
  AWS_SECRET_ACCESS_KEY: optionalNonEmptyString,
  AWS_S3_PUBLIC_URL: optionalNonEmptyString,
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid environment configuration:', parsedEnv.error.flatten().fieldErrors);
  process.exit(1);
}

const rawEnv = parsedEnv.data;

if (rawEnv.NODE_ENV === 'production' && !rawEnv.JWT_SECRET) {
  console.error('JWT_SECRET must be set in production environment');
  process.exit(1);
}

const clientOrigins = rawEnv.CLIENT_URL.split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const awsS3Bucket = rawEnv.AWS_S3_BUCKET ?? rawEnv.AWS_BUCKET_NAME;

export const env = {
  ...rawEnv,
  clientOrigins,
  awsS3Bucket,
  mongoUri: rawEnv.MONGO_PRODUCTION_URL ?? rawEnv.MONGODB_URI,
  jwtSecret: rawEnv.JWT_SECRET ?? 'dev-only-jwt-secret-change-in-production',
} as const;
