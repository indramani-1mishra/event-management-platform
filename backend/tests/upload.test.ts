import fs from 'node:fs/promises';
import path from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import request from 'supertest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { UPLOADS_DIR } from '../src/middleware/upload.middleware';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(40000);

const app = createApp();

describe('Image Upload API (POST /api/uploads/image)', () => {
  const createdLocalFiles: string[] = [];

  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    for (const filename of createdLocalFiles) {
      await fs.rm(path.join(UPLOADS_DIR, filename), { force: true });
    }
    createdLocalFiles.length = 0;
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function registerAuthenticatedOrg() {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Media Org',
      email: `media-${Date.now()}@example.com`,
      phone: '+91 9876543210',
      password: 'Password123',
    });
    return agent;
  }

  it('rejects unauthenticated requests (401), missing files (400), and invalid MIME types (400)', async () => {
    const unauth = await request(app).post('/api/uploads/image');
    expect(unauth.status).toBe(401);

    const agent = await registerAuthenticatedOrg();

    const missingFile = await agent.post('/api/uploads/image');
    expect(missingFile.status).toBe(400);

    const invalidType = await agent
      .post('/api/uploads/image')
      .attach('image', Buffer.from('not-an-image'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      });
    expect(invalidType.status).toBe(400);
  });

  it('uploads valid image to AWS S3 when AWS_REGION and AWS_S3_BUCKET are configured', async () => {
    const agent = await registerAuthenticatedOrg();

    const mutableEnv = env as Record<string, unknown>;
    const prevRegion = mutableEnv.AWS_REGION;
    const prevBucket = mutableEnv.awsS3Bucket;
    const prevPublicUrl = mutableEnv.AWS_S3_PUBLIC_URL;

    mutableEnv.AWS_REGION = 'ap-south-1';
    mutableEnv.awsS3Bucket = 'eventcraft-test-bucket';
    mutableEnv.AWS_S3_PUBLIC_URL = undefined;

    const sendSpy = jest.spyOn(S3Client.prototype, 'send').mockResolvedValue({} as never);

    try {
      const pngBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
      const res = await agent.post('/api/uploads/image').attach('image', pngBytes, {
        filename: 'banner.png',
        contentType: 'image/png',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.storage).toBe('s3');
      expect(res.body.data.url).toMatch(
        /^https:\/\/eventcraft-test-bucket\.s3\.ap-south-1\.amazonaws\.com\/events\/.+\.png$/
      );
      expect(sendSpy).toHaveBeenCalledTimes(1);
      expect(sendSpy.mock.calls[0]?.[0]).toBeInstanceOf(PutObjectCommand);
    } finally {
      mutableEnv.AWS_REGION = prevRegion;
      mutableEnv.awsS3Bucket = prevBucket;
      mutableEnv.AWS_S3_PUBLIC_URL = prevPublicUrl;
    }
  });

  it('falls back cleanly to local disk uploads when S3 env vars are not set', async () => {
    const agent = await registerAuthenticatedOrg();

    const mutableEnv = env as Record<string, unknown>;
    const prevRegion = mutableEnv.AWS_REGION;
    const prevBucket = mutableEnv.awsS3Bucket;

    mutableEnv.AWS_REGION = undefined;
    mutableEnv.awsS3Bucket = undefined;

    try {
      const jpegBytes = Buffer.from([255, 216, 255, 224]);
      const res = await agent.post('/api/uploads/image').attach('image', jpegBytes, {
        filename: 'logo.jpg',
        contentType: 'image/jpeg',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.storage).toBe('local');
      expect(res.body.data.url).toMatch(/^\/uploads\/.+\.jpg$/);

      const savedFilename = res.body.data.filename as string;
      createdLocalFiles.push(savedFilename);
      const stat = await fs.stat(path.join(UPLOADS_DIR, savedFilename));
      expect(stat.size).toBe(jpegBytes.length);
    } finally {
      mutableEnv.AWS_REGION = prevRegion;
      mutableEnv.awsS3Bucket = prevBucket;
    }
  });
});
