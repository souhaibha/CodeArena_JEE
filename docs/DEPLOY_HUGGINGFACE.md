# Deploying CodeArena for Free (Hugging Face Spaces + Neon / Supabase)

This setup runs **CodeArena** online in HTTPS with **zero credit card required**:
- **App Container**: Hugging Face Spaces (Docker SDK — **2 vCPU / 16 GB RAM free**) running Nginx + Angular 19 + WildFly 34 + real **Java 21 & Python 3** evaluation (`CODEARENA_JUDGE_MODE=local`).
- **Database**: **Neon.tech** (recommended: native IPv4, free forever, never pauses after 7 days) or **Supabase Session Pooler** (PostgreSQL 16 free tier).

---

## 1. Create a Free PostgreSQL Database (1 minute)

1. Sign up free with GitHub on **https://neon.tech** (no credit card).
2. Create a project (`codearena`) in region **Europe (Frankfurt)**.
3. Copy the **Connection string** (`postgresql://neondb_owner:...@ep-....aws.neon.tech/neondb?sslmode=require`).
   - *(If using Supabase instead, copy the **Session Pooler** URI on port `5432`, not the direct IPv6 host.)*

## 2. Create a Free Docker Space on Hugging Face (1 minute)

1. Sign up / log in on **https://huggingface.co/new-space** (no credit card).
2. Choose:
   - **Space name**: `codearena`
   - **SDK**: **Docker** → **Blank**
   - **Hardware**: **CPU basic · 2 vCPU · 16 GB** *(Free)*
   - **Visibility**: **Public**
3. Open your Space **Settings → Variables and secrets**:
   - Add Secret **`DATABASE_URL`** = your Neon/Supabase connection string.
   - *(Optional)* Add Secret **`GEMINI_API_KEY`** or **`GROQ_API_KEY`** for live LLM drafting in AI Course Studio.
   - *(Optional)* Add Variable **`CODEARENA_SEED_DEMO`** = `true` (default is already `true`).

## 3. Push CodeArena to Your Hugging Face Space

Create a Space access token (Write) at https://huggingface.co/settings/tokens, then run from a clean temporary copy of this repo:

1. Copy `docker/cloud/Dockerfile` to `Dockerfile` at the root of the Space repo.
2. Prepend the Hugging Face Space header to the Space's `README.md`:
   ```yaml
   ---
   title: CodeArena
   emoji: 💻
   colorFrom: gray
   colorTo: green
   sdk: docker
   app_port: 7860
   ---
   ```
3. Push to `https://huggingface.co/spaces/<your-hf-username>/codearena`.

Once built (~3 minutes), open your live HTTPS app directly at:
`https://<your-hf-username>-codearena.hf.space`
