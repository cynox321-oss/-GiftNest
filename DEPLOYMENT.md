# GiftNest deployment settings

Use these settings when publishing the Vite application to a static host:

| Setting | Value |
|---|---|
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Root directory | `/` |
| Environment variables | None |

The PWA manifest, app icons and service worker are generated/configured by `vite-plugin-pwa` during the production build.

## Windows local run

```powershell
cd D:\GiftNest
npm install
npm run dev
```

## Production check

```powershell
cd D:\GiftNest
npm run lint
npm run build
npm run preview
```
