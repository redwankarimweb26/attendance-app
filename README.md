# Hajira (Attendance) + Live Location – Next.js

## Chalate hole
1. `npm install`
2. `.env.example` copy kore `.env.local` banan, `AUTH_SECRET` ar `OWNER_PASSWORD` bodlan
3. Test: `npm run dev`  →  http://localhost:3000
4. Production: `npm run build && npm start`

Prothom run e owner account auto toiri hoy (`OWNER_USERNAME` / `OWNER_PASSWORD`).
Owner login kore "কর্মী তালিকা" theke worker/manager add korben. Keu nije signup korte pare na.

## Niyom
- Worker: shudhu hajira dey (login → "হাজিরা দিন"). Hajira dile live location share shuru.
- 10:00–22:00 (Dhaka) location off thakle worker-er page lock hoy, manager/owner dekhen "লোকেশন বন্ধ".
- Check-out shudhu 22:00 er por. Manager/owner "জোর করে চেকআউট" dite pare.
- Manager/owner: live map, hajira record, location-off count.
- Somoy poriborton: `TRACK_START_HOUR`, `TRACK_END_HOUR` in .env.local

## Gurutwopurno
- Phone e location kaj korte HTTPS lage (localhost bade). Domain + SSL (Caddy/Nginx/Cloudflare) dorkar.
- SQLite file `data/app.db` e save hoy, tai persistent disk wala server/VPS lagbe (Vercel e chalbe na). Vercel chaile Postgres e shift korte hobe.
- Browser location zore off thekano jay na; app shudhu detect kore lock kore ar manager ke jānay.
- Worker der ke age jānie nin je location track hocche (privacy/legal).
