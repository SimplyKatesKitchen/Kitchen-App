# Simply Kate's LLC — Deployment Guide

Official Repository: `https://github.com/SimplyKatesKitchen/Kitchen-App`  
Live GitHub Pages URL: `https://simplykateskitchen.github.io/Kitchen-App/`

This guide covers zero-cost deployment using GitHub Pages, custom domain migration (`simplykateskitchen.shop`), Firebase Console verification, and future Cloudflare Workers AI readiness.

## 1. GitHub Pages Setup (Active Configuration)

1. Ensure the project is pushed to `SimplyKatesKitchen/Kitchen-App` on the `main` branch.
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Every push to `main` runs `.github/workflows/deploy.yml` with `VITE_BASE_PATH: '/Kitchen-App/'`, type-checks the codebase, builds the PWA bundle and service worker for `/Kitchen-App/`, and deploys to:
   `https://simplykateskitchen.github.io/Kitchen-App/`
5. Add `simplykateskitchen.github.io` to **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works on the live GitHub Pages site.

## 2. Switching to a Custom Domain Later (`simplykateskitchen.shop`)

This app stays ready for zero-cost custom domain hosting whenever you are ready:

1. In `.github/workflows/deploy.yml`, change `VITE_BASE_PATH` from `'/Kitchen-App/'` to `'/'`.
2. In `vite.config.ts`, optionally change the default build base from `'/Kitchen-App/'` to `'/'` (env var overrides it automatically).
3. In `index.html`, `public/robots.txt`, and `public/sitemap.xml`, update `https://simplykateskitchen.github.io/Kitchen-App/` to `https://simplykateskitchen.shop/`.
4. In **Settings → Pages → Custom domain**, enter `simplykateskitchen.shop` and enable **Enforce HTTPS**.
5. Point DNS records at your registrar:
   - Apex `@` A records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `www` CNAME: `simplykateskitchen.github.io`
6. Add `simplykateskitchen.shop` to **Firebase Console → Authentication → Settings → Authorized domains**.
7. Update **Website URL** inside **Admin → Business Info**.

Note: `public/404.html` already supports **both** `/Kitchen-App/` and root `/` automatically.

## 3. Firebase Authentication Providers

Google Sign-In is configured via Firebase provisioning. To enable **Email & Password** registration and password recovery:

1. Open **Firebase Console → Authentication → Sign-in method**.
2. Click **Add new provider → Email/Password**, enable it, and save.
3. Confirm both administrator emails are verified:
   - `simplykatesllc@gmail.com`
   - `mynewline2025s@gmail.com`

## 4. Google Search Console Readiness

1. Verify `https://simplykateskitchen.github.io/Kitchen-App/` (and later `https://simplykateskitchen.shop`) in Google Search Console.
2. Submit the matching `sitemap.xml`.

## 5. Future Ask Kate AI (Optional & Inactive)

`VITE_ASK_KATE_ENDPOINT` is intentionally optional and left unconfigured until the Cloudflare Workers AI backend is created in a later phase. `src/lib/askKateAdapter.ts` handles missing/empty values safely without errors.
