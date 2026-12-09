# GymPulse — Multi-Gym Admin PWA (v1.0)

Zero-subscription ($0/month) Progressive Web App for gym owners to manage **members, expiry alerts, simple workout batches, income & expense ledgers, white-label logos/themes, and 1-tap WhatsApp reminders**.

- **Frontend PWA:** React 18 + Vite + TypeScript + Tailwind CSS + Recharts + `vite-plugin-pwa`
- **Backend & Storage:** Supabase Free Tier (Postgres + Auth + Row-Level Security + WebP compressed Storage)
- **Hosting:** Cloudflare Pages Free Tier (commercial-friendly, unlimited static bandwidth)

---

## Quick Local Test (Works Even Before Supabase Setup!)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. You can click **"Launch Interactive Demo Gym"** on the login screen to test all features immediately in local sandbox mode, or connect your Supabase project below for real multi-gym cloud persistence.

---

## Step 1: Set Up Supabase Free Tier (3 Minutes)

1. Go to [supabase.com](https://supabase.com) and create a **New Project** (Free tier, $0).
2. In the left sidebar, open **SQL Editor** -> **New Query**.
3. Copy and paste the entire contents of [`supabase/schema.sql`](./supabase/schema.sql) and click **Run**.
   - This creates all 6 tables (`gyms`, `batches`, `plans`, `members`, `subscriptions`, `transactions`), Row-Level Security (RLS) multi-gym isolation policies, and the `gym-assets` public storage bucket.
4. *(Recommended for smooth testing on Free tier)* Go to **Authentication -> Providers -> Email** and toggle **OFF "Confirm email"** so new gym owners can sign up and enter onboarding immediately without hitting Supabase's default 2/hr email cap. (Later, you can connect a free Brevo/Resend SMTP key if you want confirmation emails.)
5. Go to **Project Settings -> API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`)

Create a `.env` file in the project root (copied from `.env.example`):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

---

## Step 2: Push to GitHub & Deploy Free on Cloudflare Pages

1. Push this repository to your GitHub account:
   ```bash
   git init
   git add .
   git commit -m "Initial GymPulse PWA v1"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/gympulse-pwa.git
   git push -u origin main
   ```
2. Log in to [dash.cloudflare.com](https://dash.cloudflare.com) -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
3. Select your `gympulse-pwa` repository and use these build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Expand **Environment variables** and add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Click **Save and Deploy**. Within ~60 seconds your PWA will be live on `https://your-app.pages.dev` and ready to install on mobile/tablet/desktop via **"Add to Home Screen"**!

---

## Keeping Supabase Free Tier Awake Automatically

Supabase Free projects pause after 7 consecutive days of zero traffic. This repo includes [`.github/workflows/keep-supabase-awake.yml`](./.github/workflows/keep-supabase-awake.yml) which pings your project every Monday & Thursday. Just add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under your GitHub repo's **Settings -> Secrets and variables -> Actions**.
