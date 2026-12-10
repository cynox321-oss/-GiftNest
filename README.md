# GiftNest

A local-first, mobile-responsive gift planning PWA. GiftNest keeps people, occasions, gift ideas, budgets, reminders and gift history together.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173/`).

## Production build

```bash
npm run build
npm run preview
```

The production build includes a web app manifest and service worker for installability and offline app-shell support.

## Data and privacy

- GiftNest v1 is a no-login, local-first app.
- People, occasions, gifts, history, reminder logs and settings are stored in IndexedDB through Dexie.
- Data stays in the browser on the current device. It is not automatically synced between devices.
- Use Settings → Export full backup to save a JSON backup before clearing browser data or moving devices.
- Settings → Import and merge backup restores records from a GiftNest JSON export.

## Product link previews

The optional “Fetch preview” action sends the public product URL to Microlink to request title, description, publisher and image metadata. The provider applies a small free daily quota and some retailer pages can block or fail metadata extraction. A failed preview never blocks manual gift entry; you can still save the URL and type the details yourself.

## Gift catalogue

The discovery catalogue is bundled with the app and uses locally bundled WebP images. Catalogue prices are approximate planning references, not live product prices. The product-search link opens a general shopping search rather than a verified seller listing.

## Reminders

GiftNest checks reminder dates when the app opens. Browser notifications are optional and require permission. A static web app cannot guarantee scheduled alerts while the browser is fully closed, so the in-app reminder list remains the reliable source.

## Budget calculations

- Planned: estimates for Idea + Shortlisted gifts.
- Committed: estimates for Shortlisted gifts.
- Spent: actual prices for Bought + Given gifts, less recorded refunds for Returned gifts.
- Remaining: budget − spent − committed.

## Deployment

The `dist` folder produced by `npm run build` can be deployed to a static host such as Cloudflare Pages. No backend environment variables are required.

## Publish the website

For a public static deployment (for example, Cloudflare Pages):

- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: none required

The website can be public while each visitor's gift records remain private in that visitor's browser. Local records do not automatically sync between devices in this no-login build.
