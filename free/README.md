# Pulse free portfolio mode

Deploy a **single Docker Web Service** from the repository root. Do not apply the paid render.yaml Blueprint. This option uses the same frontend, FastAPI logic and ML model. The Next.js build exports static files. One Uvicorn process serves them and runs the simulator with temporary in-memory storage. It needs no separate worker, Vercel account, Redis or database.

## Render dashboard

1. Open https://dashboard.render.com/ and choose New → Web Service. Connect GitHub, select MAHANTESHSKANDE/pulse and branch main.
2. Give the service an available name. Choose Docker and the Free instance. Leave Root Directory empty. Use ./free/Dockerfile for Dockerfile Path and the repository root (.) for Docker Build Context Directory. Leave the Docker command override empty. Set Health Check Path to /ready.
3. Add four environment variables named ADMIN, DOCTOR, NURSE and SENIOR. Generate a different random password for each, at least 16 characters. Save them privately. Render supplies PORT and RENDER_EXTERNAL_URL automatically. Do not import your local .env or add any database URLs.
4. Confirm the price is $0 before deploying. Use the default onrender.com URL. Visit /api/health on that domain. Both fields should be true. Then sign in on the homepage. The login limit is ten attempts per minute per observed client IP.
5. Open separate browser profiles for admin, doctor and nurse. Use the same service URL for all. Call the team from an occupied bed, accept the requests and test Simulate HR spike. Refresh an old tab and sign in again after a restart.

## Limits

Only use fictional cases. This is a shared demo. Sessions and case changes reset on sleep, restart or redeploy. Monitoring and escalation stop while asleep. The browser polls every two seconds while signed in. Close tabs after testing. Do not scale beyond one process. The original Docker Compose setup remains available for local persistence.

See https://render.com/docs/free for current quotas and limits. A 15-minute idle period can put the service to sleep. Allow time for the next cold start. Keep the free plan and avoid paid add-ons. If a build fails, check Events → deploy logs. Verify the root directory, Dockerfile path and exact environment key names. Never post credentials in logs or screenshots.
