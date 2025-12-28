# DragonForce Portal — Full Feature Set

## User-Facing
- 📲 Phone OTP auth (Sri Lanka +94), login/register/reset with Text.lk SMS.
- 🧭 Landing page with glassmorphism, animated hero, CTA to login/register.
- 🛡️ Dashboard (responsive, sidebar): Home overview, quick actions.
- 💳 Packages: browse pricing, ISP tiers, promo/offer cards, checkout flow.
- 🛰️ Servers: status view, premium/regular tiers, flags/locations.
- ⚙️ Configs: primary V2Ray configs download/visibility.
- 🛟 Backup Configs: fallback configs shown during outages.
- 🧾 History: purchase/download history listing.
- 📰 Blog: tutorials/guides grid.
- 🔔 WhatsApp channel alerts for offers and outage/recovery notices.
- 🧈 Toast feedback for auth/actions; PWA-friendly metadata and favicons.

## Admin-Facing
- 🔑 Admin gate via session cookie + Supabase check.
- 📊 Admin dashboard: stats + recent users/posts.
- 🛒 Orders: list/update orders.
- 📦 Packages: create/edit/delete packages.
- 🎁 Offers: create/edit/delete offers (image generator helper) with WhatsApp broadcast on create.
- 📰 Posts: manage blog posts.
- 🖥️ Servers: manage server records (status, tier, location, flag).
- 🛠️ Backup Configs: manage backup config records.
- 🛡️ Backup Server: toggle backup server automation settings.
- 🏦 Banks: manage bank accounts for payments.
- 👥 Users: manage user records.
- 🔐 Admin logout/back-to-site links.

## Automation & Integrations
- ✉️ Text.lk SMS for OTP and admin order notifications.
- 🟢 Supabase DB for users, sessions, offers, orders, packages, servers, posts, configs.
- 🔗 3X-UI panel integration (`panel-api`) for status, uptime, resource stats.
- 🔧 SSH health checks for servers (`ssh-health`).
- 🛟 Backup system to enable/disable backup clients in backup 3X-UI panel with configurable UUIDs.
- 🟢 WhatsApp (WaSender) alerts: outage/recovery, daily reports, offer announcements (configurable channels, debug flag).
- ⏱️ In-memory rate limiting for OTP/login/register/reset/checkout/general API.
- 🔒 Cron secret for health/cron endpoints.

## Styling & UX
- 🎨 Glassmorphism dark emerald/teal theme, gradients, 3D hover.
- 🔤 Poppins font, responsive mobile-first layouts.
- 🍞 Global toaster, animated loaders (DragonLoader), modern icons (Lucide).

## Routing Highlights (App Router)
- `/` landing redirect logic based on session.
- `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-otp`.
- `/dashboard` with tabs: home, packages, configs, backup-configs, blog, history, servers.
- `/admin` with sections: orders, packages, backup-configs, backup-server, posts, servers, offers, banks, users.
- `/api` routes for auth (send/verify OTP, login, session), dashboard data, checkout, offers, posts, packages, orders, servers, admin CRUD, backup configs, cron/health.

## What Users Get
- 📲 Simple phone number login with OTP (Sri Lanka +94).
- 🛡️ Premium V2Ray configs for Sri Lankan ISPs (Dialog, Mobitel, SLT, Hutch, Airtel).
- 🚀 Low-latency gaming and torrent-friendly configs where allowed.
- 🛰️ Live server status plus backup configs ready during outages.
- 💳 Package browsing with promos, offer codes, and checkout.
- 🧾 Purchase and download history for all configs.
- 📰 Tutorials and guides via the blog.
- 🔔 WhatsApp channel alerts for new offers and downtime updates.
- 🖥️ Modern glassy dashboard that works on mobile and desktop.
