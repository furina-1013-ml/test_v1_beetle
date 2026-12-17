/* 甲虫冒险 · Service Worker
   缓存优先 + 安装时预缓存全部静态资源；首次成功打开后，断网或 GitHub Pages 波动时仍可启动。
   只有 sw.js 内容变化（新版本发布）时浏览器才会安装新缓存并在下一次打开时切换。 */
const CACHE = 'inkline-ten-gates-v12-browser';
const ASSETS = [
  './',
  './index.html',
  './open-browser.html',
  './style.css',
  './manifest.webmanifest',
  './js/data.js',
  './js/combat.js',
  './js/world.js',
  './js/art.js',
  './js/art-enemies.js',
  './js/art-bosses.js',
  './js/audio.js',
  './js/game.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  // 任一文件没取到就安装失败（旧缓存/旧 SW 保持可用），下次打开会自动重试；全部取到才一次性切换
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  // sw.js 自身永远交给浏览器更新检查，不走 fetch 缓存
  if (url.pathname.endsWith('/sw.js')) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // 页面入口：有缓存就直接返回，离线也能打开
    if (req.mode === 'navigate') {
      // 先按实际路径匹配（open-browser.html / index.html / 目录根），没命中再回退到 index.html
      const hit = await cache.match(req, { ignoreSearch: true }) || await cache.match('./index.html');
      if (hit) return hit;
      try {
        const resp = await fetch(req);
        if (resp && resp.ok) cache.put('./index.html', resp.clone()).catch(() => {});
        return resp;
      } catch (err) {
        return new Response('离线中：页面资源尚未缓存，请联网后再打开一次。', {
          status: 503, statusText: 'Offline',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    }
    // 静态资源：缓存优先，未命中才走网络并回填缓存
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const resp = await fetch(req);
      if (resp && resp.ok) cache.put(req, resp.clone()).catch(() => {});
      return resp;
    } catch (err) {
      return new Response('离线中：该资源尚未缓存。', {
        status: 503, statusText: 'Offline',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
