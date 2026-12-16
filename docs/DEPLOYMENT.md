# MARKFLOW AI — Production Deployment Guide

## 1. MongoDB Atlas Setup
1. Create a MongoDB Atlas cluster and database user with read/write privileges on `markflow_ai`.
2. Configure Network Access (allow Render outbound IPs or `0.0.0.0/0` with strong credentials).
3. Copy the SRV connection string (`mongodb+srv://<user>:<password>@cluster.mongodb.net/markflow_ai?retryWrites=true&w=majority`) into `MONGO_URI`.

## 2. Backend Deployment on Render
1. Create a **Web Service** on Render pointing to `backend/` (or using `backend/Dockerfile`).
2. **Build Command** (if using Node runtime): `npm ci && npm run build`
3. **Start Command**: `npm start`
4. **Health Check Path**: `/api/health`
5. Configure environment variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random >= 32 chars>`
   - `INTEGRATION_ENCRYPTION_KEY=<strong random >= 32 chars>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `FRONTEND_URL=https://<your-vercel-app>.vercel.app`
   - `BACKEND_URL=https://<your-render-service>.onrender.com`
   - `GROQ_API_KEY=<your Groq API key>`
   - `GROQ_MODEL=llama-3.3-70b-versatile`
   - `AI_FALLBACK_MODE=true`
   - `LINKEDIN_CLIENT_ID=<your LinkedIn Client ID>`
   - `LINKEDIN_CLIENT_SECRET=<your LinkedIn Client Secret>`
   - `LINKEDIN_REDIRECT_URI=https://<your-render-service>.onrender.com/api/integrations/linkedin/callback`

## 3. Frontend Deployment on Vercel
1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. Framework preset: **Vite** (`npm run build`, output `dist`).
3. Add environment variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
4. Deploy and verify login + `/api/health` connectivity in Settings.

## 4. LinkedIn & WordPress Production Checklist
- Add the production Render callback URL (`https://<your-render-service>.onrender.com/api/integrations/linkedin/callback`) inside LinkedIn Developer Portal → Auth → Authorized redirect URLs.
- Ensure your WordPress site runs over **HTTPS** with REST API (`/wp-json/wp/v2/`) accessible and Application Passwords enabled.
