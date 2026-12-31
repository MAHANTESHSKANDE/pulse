# Publish Pulse 2

This package uses the upgraded source from the chat. Your Windows folder stays separate. Use only fictional data. Hosted mode polls every two seconds. Local Docker uses WebSockets. Role passwords are shared by role. This is a portfolio simulator with no clinical validation.

## 1. GitHub

Use the Windows instructions in chat to clone MAHANTESHSKANDE/pulse, extract the archive into the clone and push. Check that GitHub now shows api, web and render.yaml. Keep the original README. The local guide is LOCAL.md. Never upload your existing .env or your backup ZIP.

## 2. Backend option on Render

**Paid resources.** Review the current total before approving anything. The blueprint requests two Standard instances, one Starter Key Value store and one Basic PostgreSQL database. Ongoing compute, traffic and storage charges can apply even when you close the browser. Skip this step if you need free hosting.

1. In Vercel, choose the available project name you want for the production frontend. If the actual domain differs later, update WEB_ORIGIN on Render and redeploy the API and worker.
2. In Render choose New → Blueprint. Connect the repository and select main, using render.yaml in the root. Review the plan names and prices before applying. Keep one worker instance.
3. Supply WEB_ORIGIN as the exact anticipated Vercel production URL including https and no final slash, for example https://your-pulse-project.vercel.app. Supply ADMIN, DOCTOR, NURSE and SENIOR as new unique random passwords from a password manager. Never put them in Git or the frontend. Database and Redis connection strings are linked by the blueprint.
4. When ready, open the pulse-api public URL followed by /health. Wait for both api and stream to be true. Check worker logs if stream stays false. This starts a new hosted simulation. Local records stay local.

## 3. Frontend on Vercel

1. Open https://vercel.com/new and import MAHANTESHSKANDE/pulse. Choose the planned project name, framework Next.js and Root Directory web. Keep default build settings and Node 24.x.
2. Add API_ORIGIN to the Production environment before building. Enter the public Render API origin including https with no trailing slash and no /health. Use a separate backend for previews or disable preview deployments. The build deliberately fails if API_ORIGIN is absent on Vercel.
3. Deploy. Check that the production domain matches WEB_ORIGIN exactly. Correct the Render variable if necessary. Redeploy Vercel whenever API_ORIGIN changes.
4. Open /api/health on the Vercel site. Verify both flags are true. Sign in with the new admin password. In a separate private window sign in as doctor. Call doctor from an occupied bed, accept in the second session and verify the status updates. A 403 during login suggests mismatched origins. Confirm both services use HTTPS.
5. Monitor usage. Polling and continuous simulated writes consume resources. Delete unused cloud services when finished after saving any needed data. Stopping local Docker does not stop hosted services.
