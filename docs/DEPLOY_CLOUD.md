# Deploying CodeArena for Free (Render + Neon PostgreSQL)

This setup runs **CodeArena** online in HTTPS with **zero credit card required**:
- **App Container**: **Render.com Free Web Service** (750 h/month free, direct GitHub auto-deploy via `render.yaml`) running Nginx + Angular 19 + WildFly 34 + real **Java 21 & Python 3** evaluation (`CODEARENA_JUDGE_MODE=local`).
- **Database**: **Neon.tech** (native IPv4 PostgreSQL, free forever).

---

## 1. Create a Free PostgreSQL Database on Neon (1 minute)

1. Sign up free with GitHub on **https://neon.tech** (no credit card).
2. Create a project (`codearena`) in region **Europe (Frankfurt)**.
3. Click **Just give me the connection strings** and copy the URI (`postgresql://neondb_owner:...@...aws.neon.tech/neondb?sslmode=require`).

## 2. Deploy in 3 Clicks on Render (Zero Credit Card)

1. Sign up free with **GitHub** on **https://dashboard.render.com** (no credit card).
2. Click **New +** → **Blueprint** and select your `CodeArena_JEE` GitHub repository.
   - Render automatically reads `render.yaml` (`docker/cloud/Dockerfile`, region **Frankfurt**, plan **Free**, health check `/api/hello`).
3. Paste your Neon connection string into **`DATABASE_URL`** and click **Deploy Blueprint**.
   - *(Optional)* Later, under **Environment**, you can add `GEMINI_API_KEY` or `GROQ_API_KEY` to enable live LLM generation in AI Course Studio.

Once the Docker build finishes (~4 minutes), your app is live in HTTPS at `https://codearena-xxxx.onrender.com`.

> **Note on Render Free Tier**: Free web services sleep after 15 minutes of inactivity and wake automatically in ~30–50 seconds on the first request. `docker/cloud/entrypoint.sh` auto-detects the 512 MB memory limit and applies a tuned low-RAM WildFly + judge profile automatically.
