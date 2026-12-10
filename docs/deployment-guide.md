# Production Deployment Guide

This platform is configured for:
- **Frontend:** Vercel (`frontend/`)
- **Backend:** AWS EC2 (PM2 + Nginx + HTTPS) or Render/Railway (`backend/`)
- **Database:** MongoDB Atlas

---

## 1. MongoDB Atlas Setup (Database)

1. Ensure your production cluster is active on MongoDB Atlas.
2. Under **Network Access**, add your AWS EC2 **Elastic IP** (recommended) or Render/Railway outbound IPs.
3. Verify your `MONGO_PRODUCTION_URL` includes a database user with `readWrite` access and keep `MONGO_DB_NAME=event_management_platform`.

---

## 2. Backend Deployment on AWS EC2

### Required Environment Variables (`backend/.env` — never commit!)
```env
NODE_ENV=production
PORT=5000
MONGO_PRODUCTION_URL=<your-mongodb-atlas-uri>
MONGO_DB_NAME=event_management_platform
JWT_SECRET=<strong-random-64-char-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=https://your-frontend.vercel.app
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<your-smtp-email>
SMTP_PASSWORD=<your-app-password>
AWS_REGION=ap-south-1
AWS_S3_BUCKET=<your-s3-bucket-name>
AWS_ACCESS_KEY_ID=<optional-if-using-ec2-iam-role>
AWS_SECRET_ACCESS_KEY=<optional-if-using-ec2-iam-role>
```

> **S3 Bucket Note:** `StorageService` uploads objects under `events/<timestamp>-<random>.<ext>` using `@aws-sdk/client-s3` without legacy object ACLs (compatible with S3 "Bucket owner enforced"). Add a bucket policy allowing `s3:GetObject` on `arn:aws:s3:::<your-s3-bucket-name>/events/*` (or serve via CloudFront + `AWS_S3_PUBLIC_URL`).

> **Note:** `CLIENT_URL` supports comma-separated origins (e.g., `https://your-app.vercel.app,https://customdomain.com`).
> In `NODE_ENV=production`, `auth` cookies use `httpOnly: true, secure: true, sameSite: 'none'`. Because browsers require HTTPS for `SameSite=None; Secure` cookies, configure **HTTPS** on your backend domain (via Nginx + Certbot on EC2, or Render's managed HTTPS).

### Build & Run with PM2 on EC2
```bash
cd event-management-platform/backend
npm ci
npm run build
npx pm2 start ecosystem.config.cjs
npx pm2 save
```

### Nginx Reverse Proxy (`/etc/nginx/sites-available/eventcraft-api`)
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
Enable HTTPS with Certbot:
```bash
sudo certbot --nginx -d api.yourdomain.com
```

---

## 3. Frontend Deployment on Vercel

1. Import the GitHub repository in **Vercel**.
2. Set **Root Directory** to `frontend`.
3. Add environment variable:
   - `VITE_API_BASE_URL=https://api.yourdomain.com/api`
4. `frontend/vercel.json` is already configured with SPA rewrites so direct links like `/event/techfest-2027` and `/dashboard` load properly on refresh.
5. Deploy and verify:
   - `GET https://api.yourdomain.com/api/health` returns `200 OK` (`database: "connected"`).
   - Home page health widget shows **Connected (production)**.
   - Organization registration/login sets `HttpOnly; Secure; SameSite=None` cookie cleanly.

---

## 4. Docker Compose Deployment (Root Nginx Reverse Proxy + MongoDB Atlas)

Run Frontend + Backend + Root Nginx together on a dedicated `eventcraft_net` bridge network while connecting to MongoDB Atlas (via `backend/.env`):

1. Ensure `backend/.env` has `MONGO_PRODUCTION_URL`, `JWT_SECRET`, SMTP, and AWS S3 variables.
2. Build and start locally (HTTP on port `80`):
   ```bash
   docker compose up -d --build
   ```
3. On EC2 with HTTPS (behind TLS/Cloudflare/ALB), pass your production origin and enable `Secure` cookies:
   ```bash
   CLIENT_URL=https://yourdomain.com COOKIE_SECURE=true docker compose up -d --build
   ```

---

## 5. Docker Hub Build/Push (Local) → Pull & Run on AWS EC2 (Recommended for Low-RAM EC2)

Building locally and pushing prebuilt images to Docker Hub avoids running Vite/TypeScript builds on small EC2 instances (e.g., `t2.micro` / `t3.micro`).

### Step 1: Tag & Push Built Images from Your Local Machine
Replace `<your-dockerhub-username>` (defaults to `indrama` in `docker-compose.prod.yml`) with your Docker Hub username:
```powershell
docker login
docker tag event-management-platform-backend:latest <your-dockerhub-username>/event-management-platform-backend:latest
docker tag event-management-platform-frontend:latest <your-dockerhub-username>/event-management-platform-frontend:latest
docker push <your-dockerhub-username>/event-management-platform-backend:latest
docker push <your-dockerhub-username>/event-management-platform-frontend:latest
```
*(Note: If your EC2 instance is AWS Graviton `arm64` such as `t4g.micro`, build multi-arch images instead using `docker buildx build --platform linux/amd64,linux/arm64 --push`.)*

### Step 2: Pull & Run on EC2 Using `docker-compose.prod.yml`
On EC2, copy only `docker-compose.prod.yml`, `nginx.conf`, and your configured `backend/.env` (or pull the repo without building):
```bash
export CLIENT_URL=http://<EC2_PUBLIC_IP>   # Or https://yourdomain.com
export COOKIE_SECURE=false                # Set true once HTTPS is enabled

docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```
