# Supabase Setup Guide — Arshit Gautam Portfolio Admin Panel

## Overview

The Admin Panel uses Supabase as its backend. All portfolio content (projects, skills, stats, social links, contact info) is stored in Supabase and loaded dynamically by the portfolio website.

The admin password is verified server-side using a Supabase Edge Function — the password hash never appears in frontend JavaScript.

---

## Step 1: Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign in / create an account
2. Click **"New project"**
3. Give it a name (e.g. `arshit-portfolio`)
4. Set a strong database password — save it somewhere safe
5. Choose the region closest to you
6. Click **"Create new project"** and wait ~2 minutes for provisioning

---

## Step 2: Run the Database Schema

1. In your Supabase project, go to **SQL Editor** (left sidebar → "SQL Editor")
2. Click **"New query"**
3. Paste the entire contents of `supabase/schema.sql`
4. Click **"Run"**
5. You should see `Success. No rows returned` — this is correct

---

## Step 3: Get Your API Keys

1. Go to **Project Settings** (gear icon, bottom left) → **API**
2. Copy:
   - **Project URL** (e.g. `https://abcdefgh.supabase.co`)
   - **anon public** key (the safe public key)
   - **service_role** key (keep this secret — only for the Edge Function)

---

## Step 4: Configure the Portfolio

Open `js/config.js` and fill in your details:

```javascript
window.PORTFOLIO_CONFIG = {
  supabaseUrl:    "https://YOUR-PROJECT.supabase.co",
  supabaseAnonKey: "your-anon-public-key-here",
  edgeBase:       "",  // leave blank, defaults to supabaseUrl
};
```

---

## Step 5: Deploy the Edge Function

The Edge Function handles password verification. You need the Supabase CLI.

### Install Supabase CLI

```bash
# macOS/Linux via Homebrew
brew install supabase/tap/supabase

# Windows via Scoop
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# Or via npm
npm install -g supabase
```

### Login and link your project

```bash
supabase login
supabase link --project-ref YOUR-PROJECT-REF
# Your project ref is in Project Settings → General (the code in the URL)
```

### Set environment variables (secrets)

> **IMPORTANT — do NOT set `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY`.**
> The Supabase CLI refuses secret names starting with `SUPABASE_` ("Env name
> cannot start with SUPABASE_"), and it is unnecessary anyway: the Edge
> Function runtime injects `SUPABASE_URL` and the service-role key
> automatically. You only need the two ADMIN secrets below.

Run these one command at a time (pasting both lines at once makes the
second line run as a separate empty command — "No arguments found"):

```bash
supabase secrets set ADMIN_BOOTSTRAP_SECRET=choose-a-long-random-string
```

```bash
supabase secrets set ADMIN_INITIAL_PASSWORD=Arshhi@1
```

- `ADMIN_BOOTSTRAP_SECRET` — one-time key that authorizes the `/init`
  call below. Pick something random; it is used only once.
- `ADMIN_INITIAL_PASSWORD` — the starting admin password. It is hashed
  (bcrypt) server-side and never stored in plain text.

To list the currently configured secrets:

```bash
supabase secrets list
```

### Deploy the function

```bash
supabase functions deploy verify-admin
```

> `supabase/config.toml` already contains
> `[functions.verify-admin] verify_jwt = false`, which lets the browser
> call the function without a Supabase auth JWT (the function does its
> own session auth). If you renamed the function, add a matching block.

### Initialize the admin password

Once deployed, make a one-time POST request to set the initial password hash in the database:

```bash
curl -X POST \
  "https://YOUR-PROJECT.supabase.co/functions/v1/verify-admin/init" \
  -H "Content-Type: application/json" \
  -d '{"secret":"your-ADMIN_BOOTSTRAP_SECRET-value"}'
```

(Windows CMD users: use `^` instead of `\` for line continuation, and
escape the inner quotes of the JSON body — or simply run the whole curl
on one line.)

You should get: `{"success":true,"message":"Admin password initialized successfully."}`

If you re-run schema.sql after initializing, the placeholder hash comes
back — just run the init call again (or run `supabase/repair-admin.sql`).

---

## Step 6: Test the Admin Panel

1. Open your portfolio in a browser
2. Scroll to the very bottom of the page
3. You'll see a very subtle **"Open Admin"** button
4. Click it — the login modal appears
5. Enter password: **`Arshhi@1`**
6. You're in! 🎉

---

## Contact Form Submissions

`schema.sql` also creates a `contact_messages` table with Row Level
Security enabled and a policy that allows **anon INSERT only** (no
SELECT/UPDATE/DELETE for the public):

- The contact form (`contact.html`) inserts a row into `contact_messages`
  using the public anon key.
- If the insert fails (project missing, RLS blocked, network error), the
  form falls back to opening your mail client with a pre-filled message —
  nothing is ever silently lost.
- To read submissions: Supabase Dashboard → Table Editor →
  `contact_messages` (dashboard access bypasses RLS), or query with the
  service_role key from a server.
- Columns: `id`, `created_at`, `name`, `email`, `message`.

> Note: if `config.js` points at a deleted/nonexistent Supabase project,
> the dynamic content loader and the form insert both fail gracefully —
> the site still renders its built-in static content and the mailto
> fallback always works.

---

## Changing the Admin Password

In the Admin Panel, go to **Settings** → **Change Password**.

---

## Troubleshooting

### "Auth failed" on login
- Make sure you ran the init curl command after deploying the Edge Function
- Check that `ADMIN_BOOTSTRAP_SECRET` matches what you sent

### Content not loading on portfolio
- Verify `supabaseUrl` and `supabaseAnonKey` in `config.js`
- Check browser console for errors
- Make sure RLS policies were created correctly (re-run schema.sql if needed)

### Edge Function errors
- Check Supabase Dashboard → Edge Functions → Logs
- Verify all secrets are set correctly

---

## Security Notes

- The **anon key** is safe to expose publicly — it's designed for client-side use
- The **service_role key** must NEVER appear in frontend code — only in the Edge Function
- Row Level Security (RLS) ensures the anon key can only read public portfolio data
- All write operations require a valid admin session token verified by the Edge Function
- Admin session tokens expire after 8 hours

