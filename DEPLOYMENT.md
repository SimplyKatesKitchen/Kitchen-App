# Simply Kate's LLC — Phase 1 Deployment Guide

This guide covers zero-cost deployment using GitHub Pages, custom domain setup, Firebase Console verification, and future Cloudflare Workers readiness.

## 1. GitHub Repository & GitHub Pages

1. Push this repository to GitHub with `main` as the default branch.
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Push to `main` or manually run the **Deploy Simply Kate's to GitHub Pages** workflow under **Actions**.
5. If deploying to a project subpath (`https://<user>.github.io/<repo>/`) instead of a custom domain, update `VITE_BASE_PATH` in `.github/workflows/deploy.yml` to `'/<repo>/'`.

## 2. Custom Domain (`simplykateskitchen.shop`)

1. In **Settings → Pages → Custom domain**, enter `simplykateskitchen.shop` and enable **Enforce HTTPS**.
2. Add a `public/CNAME` file containing `simplykateskitchen.shop` (optional if managed via GitHub settings).
3. At your DNS registrar:
   - Point apex `@` A records to GitHub Pages IPs (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`).
   - Point `www` CNAME record to `<your-github-username>.github.io`.
4. Add `simplykateskitchen.shop` to **Firebase Console → Authentication → Settings → Authorized domains**.

## 3. Firebase Authentication Providers

Google Sign-In is configured automatically via Firebase provisioning. To enable **Email & Password** registration and password recovery:

1. Open **Firebase Console → Authentication → Sign-in method**.
2. Click **Add new provider → Email/Password**.
3. Enable **Email/Password** and click **Save**.
4. Confirm both administrator emails are registered and verified:
   - `simplykatesllc@gmail.com`
   - `mynewline2025s@gmail.com`

## 4. Google Search Console Readiness

1. Verify `https://simplykateskitchen.shop` in Google Search Console via DNS TXT record.
2. Submit `https://simplykateskitchen.shop/sitemap.xml`.

## 5. Future Ask Kate AI (Inactive in Phase 1)

`src/lib/askKateAdapter.ts` defines the typed boundary for connecting published menu, event, and business data to a Cloudflare Worker powered by Cloudflare Workers AI in a future phase. Do not activate or attach worker credentials until Phase 2 approval.
