import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from '../config/env';
import { MIME_TO_EXTENSION, UPLOADS_DIR } from '../middleware/upload.middleware';
import { AppError } from '../utils/AppError';

export interface UploadedImageResult {
  url: string;
  filename: string;
  mimetype: string;
  size: number;
  storage: 's3' | 'local';
}

export class StorageService {
  private s3Client: S3Client | null = null;

  private getS3Config(): {
    region: string;
    bucket: string;
    publicUrlBase: string;
  } | null {
    const region = env.AWS_REGION;
    const bucket = env.awsS3Bucket;
    if (!region || !bucket) {
      return null;
    }

    const defaultBase = `https://${bucket}.s3.${region}.amazonaws.com`;
    const publicUrlBase = (env.AWS_S3_PUBLIC_URL ?? defaultBase).replace(/\/+$/, '');

    return { region, bucket, publicUrlBase };
  }

  private getOrCreateS3Client(region: string): S3Client {
    if (this.s3Client) {
      return this.s3Client;
    }

    const hasExplicitCredentials = Boolean(env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY);
    this.s3Client = new S3Client(
      hasExplicitCredentials
        ? {
            region,
            credentials: {
              accessKeyId: env.AWS_ACCESS_KEY_ID as string,
              secretAccessKey: env.AWS_SECRET_ACCESS_KEY as string,
            },
          }
        : { region }
    );

    return this.s3Client;
  }

  async uploadImage(file: Express.Multer.File): Promise<UploadedImageResult> {
    const ext = MIME_TO_EXTENSION[file.mimetype];
    if (!ext) {
      throw new AppError('Only JPEG, PNG, WEBP, and GIF images are allowed', 400);
    }

    const uniqueName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
    const s3Config = this.getS3Config();

    if (s3Config) {
      const objectKey = `events/${uniqueName}`;
      const client = this.getOrCreateS3Client(s3Config.region);

      await client.send(
        new PutObjectCommand({
          Bucket: s3Config.bucket,
          Key: objectKey,
          Body: file.buffer,
          ContentType: file.mimetype,
          CacheControl: 'public, max-age=31536000, immutable',
        })
      );

      return {
        url: `${s3Config.publicUrlBase}/${objectKey}`,
        filename: objectKey,
        mimetype: file.mimetype,
        size: file.size,
        storage: 's3',
      };
    }

    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    const destinationPath = path.join(UPLOADS_DIR, uniqueName);
    await fs.writeFile(destinationPath, file.buffer);

    return {
      url: `/uploads/${uniqueName}`,
      filename: uniqueName,
      mimetype: file.mimetype,
      size: file.size,
      storage: 'local',
    };
  }
}

export const storageService = new StorageService();
