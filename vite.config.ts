import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function normalizeBasePath(input: string): string {
  const trimmed = input.trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

const appVersion = process.env.npm_package_version || '1.0.0';
const buildTimestamp = new Date().toISOString();

export default defineConfig(({ command }) => {
  // Always default to root '/' for https://simplykateskitchen.com and previews.
  // Only honor '/Kitchen-App/' when explicitly passed by the legacy GitHub Pages job
  // (prevents stale env vars like '/Simply-Kates-Kitchen/' from breaking PWA scope/start_url).
  const requestedBase = process.env.VITE_BASE_PATH
    ? normalizeBasePath(process.env.VITE_BASE_PATH)
    : '/';
  const basePath = requestedBase === '/Kitchen-App/' ? '/Kitchen-App/' : '/';
  const joinBase = (asset: string) =>
    `${basePath}${asset.replace(/^\/+/, '')}`.replace(/\/+/g, '/');

  return {
    base: basePath,
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __BUILD_TIME__: JSON.stringify(buildTimestamp),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: [
          'favicon.ico',
          'favicon-32x32-v2.png',
          'apple-touch-icon-v2.png',
          'apple-touch-icon.png',
          'pwa-192x192-v2.png',
          'pwa-192x192.png',
          'pwa-512x512-v2.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512-v2.png',
          'pwa-maskable-512x512.png',
          'robots.txt',
          'push-sw.js',
        ],
        manifest: {
          id: basePath,
          name: "Simply Kate's — Where flavor meets intention",
          short_name: "Simply Kate's",
          description:
            "Fresh meals, weekly menu prep, pop-up events, and catering inquiries from Simply Kate's LLC.",
          categories: ['food', 'lifestyle', 'health'],
          prefer_related_applications: false,
          theme_color: '#FDF4F6',
          background_color: '#000000',
          display: 'standalone',
          orientation: 'any',
          start_url: basePath,
          scope: basePath,
          icons: [
            {
              src: joinBase('pwa-192x192-v2.png'),
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: joinBase('pwa-512x512-v2.png'),
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: joinBase('pwa-maskable-512x512-v2.png'),
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Weekly Menu',
              short_name: 'Menu',
              url: `${basePath}#/menu`,
              icons: [
                {
                  src: joinBase('pwa-192x192-v2.png'),
                  sizes: '192x192',
                  type: 'image/png',
                },
              ],
            },
            {
              name: 'Pop-Up Events',
              short_name: 'Events',
              url: `${basePath}#/events`,
              icons: [
                {
                  src: joinBase('pwa-192x192-v2.png'),
                  sizes: '192x192',
                  type: 'image/png',
                },
              ],
            },
            {
              name: 'Catering Inquiry',
              short_name: 'Catering',
              url: `${basePath}#/catering`,
              icons: [
                {
                  src: joinBase('pwa-192x192-v2.png'),
                  sizes: '192x192',
                  type: 'image/png',
                },
              ],
            },
          ],
        },
        workbox: {
          importScripts: ['push-sw.js'],
          cleanupOutdatedCaches: true,
          skipWaiting: false,
          clientsClaim: true,
          globIgnores: ['404.html', 'version.json', 'push-sw.js'],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,webp}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallback: joinBase('index.html'),
          navigateFallbackDenylist: [/\.xml(\?|$)/i, /\/discover\//, /^\/api\//, /^\/__\//, /\/version\.json(\?|$)/i],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/assets\/aistudio\/.*\.(webp|png|jpg|jpeg)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'brand-media-cache',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: ({ request }) => request.destination === 'image',
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'dish-gallery-images-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(
              path.resolve(distDir, 'version.json'),
              JSON.stringify({ version: appVersion, buildTime: buildTimestamp })
            );
          }
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 700,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-firebase',
                test: /node_modules[\\/](firebase|@firebase)[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
                priority: 20,
              },
            ],
          },
        },
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
