// 一度開いたあと、電波がなくても遊べるようにする。
// ページは新しいものを先に取りに行き、だめなら前のもの。名前に印のつく assets は、取ったものを使う
const NAME = 'fhi-v1';
self.addEventListener('install', () => self.skipWaiting());
// 同じ場所にあるほかのゲームの保存には、さわらない
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('fhi-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), font = u.host === 'fonts.gstatic.com' || u.host === 'fonts.googleapis.com';
  if (e.request.method !== 'GET' || (!font && !u.href.startsWith(self.registration.scope))) return;
  // 開発者画面は、いつも新しいものを見せる。ここで扱うと、ゲーム側の保存を片づけてしまう
  if (u.href.startsWith(`${self.registration.scope}dev/`)) return;
  e.respondWith(
    caches.open(NAME).then(async (c) => {
      const old = await c.match(e.request);
      if (old && (font || u.pathname.includes('/assets/'))) return old;
      try {
        const r = await fetch(e.request);
        // 文字の形の一覧は、中身の見えない返事（opaque）で届く
        if (r.ok || (font && r.type === 'opaque')) {
          await c.put(e.request, r.clone());
          // ページが新しくなったら、使わなくなった古い assets を片づける
          if (e.request.mode === 'navigate') {
            const html = await r.clone().text();
            for (const k of await c.keys()) if (k.url.includes('/assets/') && !html.includes(k.url.split('/').pop())) await c.delete(k);
          }
        }
        return r;
      } catch (err) {
        const back = old ?? (e.request.mode === 'navigate' ? await c.match(self.registration.scope) : undefined);
        if (back) return back;
        throw err;
      }
    }),
  );
});
