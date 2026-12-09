import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(1).optional()
);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_PRODUCTION_URL: optionalNonEmptyString,
  MONGODB_URI: optionalNonEmptyString,
  MONGO_DB_NAME: optionalNonEmptyString,
  JWT_SECRET: optionalNonEmptyString,
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  SMTP_HOST: optionalNonEmptyString,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optionalNonEmptyString,
  SMTP_PASSWORD: optionalNonEmptyString,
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

export const env = {
  ...rawEnv,
  mongoUri: rawEnv.MONGO_PRODUCTION_URL ?? rawEnv.MONGODB_URI,
  jwtSecret: rawEnv.JWT_SECRET ?? 'dev-only-jwt-secret-change-in-production',
} as const;
