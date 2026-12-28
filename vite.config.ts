import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    ...(command === "serve" && !process.env.NO_SSL ? [basicSsl()] : []),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      workbox: {
        // Precache JS, CSS, HTML, fonts
        globPatterns: ["**/*.{js,css,html,woff,woff2}", "assets/*.txt", "assets/pic-*.svg"],
        // Don't precache adhan audio (11MB) — cache on first play instead
        globIgnores: ["**/audio/**"],
        // real files such as sitemap.xml must not open the app
        navigateFallbackDenylist: [/\.[a-z0-9]+$/i],
        runtimeCaching: [
          {
            // Pictures of the sky card: kept as they are shown, so a phone never downloads the desktop ones
            urlPattern: /\/assets\/[\w-]+\.svg$/,
            handler: "CacheFirst",
            options: { cacheName: "scenes", expiration: { maxEntries: 60 } },
          },
          {
            // Cache adhan audio files on first play
            urlPattern: /\/audio\/adhan\/.*\.mp3$/,
            handler: "CacheFirst",
            options: {
              cacheName: "adhan-audio",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 365 * 24 * 60 * 60, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Network-only for OpenStreetMap geocoding
            urlPattern: /nominatim\.openstreetmap\.org/,
            handler: "NetworkOnly",
          },
        ],
      },
      manifest: {
        name: "Falah — Prayer, Fasting & Qibla",
        short_name: "Falah",
        description:
          "Accurate prayer times, Qibla direction, Hijri calendar, fasting schedule, and duas",
        theme_color: "#166534",
        background_color: "#f5f0e8",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        // free on a computer or tablet; the Android app sets its own
        orientation: "any",
        id: "/",
        scope: "/",
        start_url: "/",
        launch_handler: { client_mode: "navigate-existing" },
        categories: ["lifestyle", "utilities"],
        shortcuts: [
          { name: "Qibla", url: "/qibla", icons: [{ src: "pwa-192x192.png", sizes: "192x192" }] },
          { name: "Fasting", url: "/fasting", icons: [{ src: "pwa-192x192.png", sizes: "192x192" }] },
          { name: "Duas", url: "/duas", icons: [{ src: "pwa-192x192.png", sizes: "192x192" }] },
          { name: "Monthly times", url: "/monthly-times", icons: [{ src: "pwa-192x192.png", sizes: "192x192" }] },
        ],
        // shown by the browser when it asks to install
        screenshots: [
          { src: "screens/desktop.webp", sizes: "1440x960", type: "image/webp", form_factor: "wide", label: "Today" },
          { src: "screens/desktop-dark.webp", sizes: "1440x960", type: "image/webp", form_factor: "wide", label: "Today at night" },
          { src: "screens/phone-dhuhr.webp", sizes: "780x1688", type: "image/webp", form_factor: "narrow", label: "Today" },
          { src: "screens/phone-fajr.webp", sizes: "780x1688", type: "image/webp", form_factor: "narrow", label: "Fajr" },
          { src: "screens/phone-isha.webp", sizes: "780x1688", type: "image/webp", form_factor: "narrow", label: "Isha" },
          { src: "screens/phone-qibla.webp", sizes: "780x1688", type: "image/webp", form_factor: "narrow", label: "Qibla" },
        ],
        icons: [
          {
            src: "favicon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any",
          },
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-512x512-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true,
  },
  build: {
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          prayer: ["adhan", "hijri-converter"],
          ui: ["lucide-react", "date-fns"],
        },
      },
    },
  },
}));
