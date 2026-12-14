// Only cache this demo's own assets. Never handle unrelated GitHub Pages traffic.
const scope = self.registration.scope
const prefix = 'ritsu-demo-' + new URL(scope).pathname + '-'
const name = prefix + '4f571cc38b71dd'
const entry = new URL('index.html', scope).href
const core = ['index.html', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'].map(
  (f) => new URL(f, scope).href
)
const ocr = new URL('ocr.json', scope).href
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const store = await caches.open(name)
      await store.addAll(core)
      await self.skipWaiting()
    })()
  )
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      await Promise.all(
        (await caches.keys())
          .filter((key) => key.startsWith(prefix) && key !== name)
          .map((key) => caches.delete(key))
      )
      await clients.claim()
    })()
  )
)
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return
  url.search = ''
  if (request.mode === 'navigate' && (url.href === scope || url.href === entry)) {
    event.respondWith(
      (async () => {
        const store = await caches.open(name)
        try {
          const res = await fetch(request, { signal: AbortSignal.timeout(3500) })
          if (res.ok) return res
          return (await store.match(entry)) || res
        } catch {
          return (await store.match(entry)) || Response.error()
        }
      })()
    )
    return
  }
  if (core.includes(request.url) || request.url === ocr) {
    event.respondWith(
      (async () => {
        const store = await caches.open(name)
        const hit = await store.match(request)
        if (hit) return hit
        const res = await fetch(request)
        if (request.url === ocr && res.ok && res.type === 'basic')
          await store.put(request, res.clone()).catch(() => {})
        return res
      })()
    )
  }
})
