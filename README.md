# Mufeed portfolio

Use Node 24. Run `npm ci` then `npm start`. Open http://localhost:3000 and /adminpanel. On first start the server generates a private password in data/admin-password unless ADMIN_PASSWORD is set. Restart to invalidate all sessions.

Use one persistent Node server behind HTTPS, set NODE_ENV=production, set a long random ADMIN_PASSWORD through your host's secret settings, and mount a private persistent directory at DATA_DIR (default ./data). Back up portfolio.db. Local SQLite will not persist on Vercel Functions. PORT defaults to 3000.

Replace the sample bio and availability in public/index.html and the About text and contact email in public/app.js. The six illustrative projects use Unsplash photos. Replace them with your own projects before publishing. Samples only initialize a new database.

Run npm test with Chromium installed at /usr/bin/chromium against a fresh local instance with default configuration. Tests create and delete a temporary sample design.
# mufeedportfolio
