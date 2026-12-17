/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { ExpirationPlugin } from 'workbox-expiration'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies'

declare const self: ServiceWorkerGlobalScope

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// SPA navigation works offline
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))

// Quran text API: offline after first open
registerRoute(({ url }) => url.hostname === 'api.alquran.cloud', new StaleWhileRevalidate({ cacheName: 'quran-api' }))

// Ayah audio: cache what was played
registerRoute(
  ({ url }) => url.hostname === 'cdn.islamic.network',
  new CacheFirst({ cacheName: 'quran-audio', plugins: [new ExpirationPlugin({ maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 90 })] }),
)

// Fonts
registerRoute(({ url }) => url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com', new CacheFirst({ cacheName: 'fonts' }))

// Web Push from the send-reminders edge function
self.addEventListener('push', (event) => {
  const data = (() => {
    try {
      return event.data?.json() ?? {}
    } catch {
      return { title: 'Adwam', body: event.data?.text() }
    }
  })() as { title?: string; body?: string; url?: string; tag?: string }
  event.waitUntil(
    self.registration.showNotification(data.title ?? 'Adwam', {
      body: data.body,
      icon: '/pwa-192x192.png',
      badge: '/badge-96.png',
      tag: data.tag,
      data: { url: data.url ?? '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data as { url?: string })?.url ?? '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          ;(c as WindowClient).navigate(url)
          return (c as WindowClient).focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})
