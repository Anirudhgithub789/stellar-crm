# Deploying PulseCRM

The backend (Spring Boot API) and its MySQL database run on **Railway**.
The frontend (the website) runs on **Cloudflare Workers**.

Never put real passwords or secrets in this file, in the code, or in chat. They go only into
the hosts' own settings pages.

## Settings the backend reads

| Variable | What it is | Local default |
|---|---|---|
| `DB_URL` | JDBC address of the MySQL database | `localhost:3306/stellar_crm` |
| `DB_USERNAME` | Database user | `root` |
| `DB_PASSWORD` | Database password | from `backend/config/application.properties` |
| `JWT_SECRET` | Signs login tokens; at least 32 characters. **Required**: the API won't start without it | from `backend/config/application.properties` |
| `REGISTRATION_OPEN` | `false` closes sign-up after the first account (the administrator); the admin adds everyone else on the Employees page | `true` |
| `CORS_ALLOWED_ORIGINS` | Website address(es) allowed to call the API, comma separated | `http://localhost:*,http://127.0.0.1:*` |
| `PORT` | Port to listen on (Railway sets this itself) | `8080` |

On your own computer, the database password and JWT secret live in
`backend/config/application.properties`. Git ignores that file, and Spring Boot loads it
automatically when the backend runs from the `backend` folder.

The frontend reads one value **when it is built**: `VITE_API_BASE_URL`, the API address ending in `/api`.

## 1. Put the code on GitHub

Create a **private**, empty repository on github.com, then from the project folder:

```powershell
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

Keep it private: early commits contain the old local database password and JWT secret.
Production uses new values, but if your local MySQL root password is used anywhere else, change it.

## 2. Backend and database on Railway

1. Sign in at railway.app with GitHub.
2. Click **New Project → Deploy from GitHub repo** and choose the repository.
3. Open the new service, then go to **Settings → Source → Root Directory** and enter `backend`.
   Railway finds `backend/Dockerfile` and builds with it.
4. In the project, click **+ Create → Database → MySQL**.
5. Open the backend service, go to **Variables → Raw Editor**, and paste the block below.
   The `${{MySQL.…}}` parts are filled in by Railway; type them exactly as shown.

   ```
   DB_URL=jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}?sslMode=REQUIRED&serverTimezone=UTC
   DB_USERNAME=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   JWT_SECRET=<paste a new secret here>
   REGISTRATION_OPEN=false
   CORS_ALLOWED_ORIGINS=http://localhost:*
   ```

   Make a new secret for `JWT_SECRET` with this command, then paste its output:

   ```powershell
   $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
   ```

   `CORS_ALLOWED_ORIGINS` is a placeholder until step 4.
6. Click **Deploy**. When the service shows **Active**, go to
   **Settings → Networking → Generate Domain**. You get an address like
   `https://pulsecrm-production.up.railway.app`.
7. Check it: opening `https://<that address>/api/auth/me` in a browser should return an
   error with status **401**. That means the API is up and asking for a login.

## 3. Website on Cloudflare

1. Create a free account at dash.cloudflare.com.
2. In a terminal, from the `frontend` folder, sign in once (this opens the browser):

   ```powershell
   npx wrangler login
   ```

3. Build the site with the API address from step 2.6, then deploy it:

   ```powershell
   $env:VITE_API_BASE_URL = "https://<your-railway-address>/api"; npm run build; npx wrangler deploy --name pulsecrm
   ```

   It prints the site address, for example `https://pulsecrm.<your-subdomain>.workers.dev`.

Run the same command again whenever you change the frontend.

## 4. Connect them

In Railway, open the backend's **Variables** and set `CORS_ALLOWED_ORIGINS` to the exact site
address, with no trailing slash, for example `https://pulsecrm.<your-subdomain>.workers.dev`.
Railway redeploys by itself.

## 5. Check it

**Right away**, open the site and create your own account. The first account becomes the
administrator, and with `REGISTRATION_OPEN=false` nobody else can sign up afterwards. Add your
team on the **Employees** page. Then try customers, leads, deals, meetings and tasks.

## Security built in

- Passwords are stored hashed (BCrypt); sign-in uses signed tokens that expire after 24 hours.
- After 5 wrong passwords, sign-in for that email is locked for 15 minutes.
- Reset codes are random, expire after 10 minutes and allow 5 tries.
- Only the website address in `CORS_ALLOWED_ORIGINS` may call the API from a browser.
- Only admins and managers can add, change or remove employees.

## Known limits and fixes

- **Password reset emails are not sent yet.** The reset code is only written to the backend log
  (Railway → backend → **Deploy Logs**). Real users need an email service added first.
- **"Could not resolve placeholder 'JWT_SECRET'" in the logs:** the variable is missing or misspelt.
- **"Communications link failure" or an SSL error:** make sure the MySQL service is running and
  is named `MySQL`. If the SSL error persists, change `sslMode=REQUIRED` to `sslMode=PREFERRED`
  in `DB_URL`.
- **The site loads but sign-in fails with a network error:** `CORS_ALLOWED_ORIGINS` doesn't
  match the site address exactly (check `https://` and remove any trailing slash), or the site
  was built with the wrong `VITE_API_BASE_URL`.
