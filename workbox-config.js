// Workbox config — precache core assets, runtime-cache pages for offline.
module.exports = {
  globDirectory: 'public',
  globPatterns: ['**/*.{html,js,css,svg,json,webmanifest}'],
  swDest: 'public/sw.js',
  clientsClaim: true,
  skipWaiting: true,
  runtimeCaching: [
    {
      // PageFind's search index (wasm/meta) — cache at runtime, never precache (large).
      urlPattern: ({ url }) => url.pathname.includes('/pagefind/'),
      handler: 'CacheFirst',
      options: { cacheName: 'pagefind', expiration: { maxEntries: 32 } }
    },
    {
      urlPattern: ({ request }) => request.destination === 'document',
      handler: 'NetworkFirst',
      options: { cacheName: 'pages', networkTimeoutSeconds: 4 }
    }
  ]
};
