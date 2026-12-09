/* Jeng Photo service worker: เก็บหน้าเว็บและโมเดลไว้ในเครื่อง เปิดครั้งต่อไปเร็วขึ้น ข้อมูลรูปและการค้นหาไม่ผ่านแคช */
const VERSION = 'jp-v3', SHELL = ['/'];
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

/* เก็บแคชหน้าแรกแบบไม่บังคับ ถ้าไฟล์ไหนหาย ตัวติดตั้งก็ยังทำงานต่อ */
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;                       // การค้นหา (POST) ไปเซิร์ฟเวอร์เสมอ
  if (u.hostname.endsWith('script.google.com') || u.hostname.endsWith('googleusercontent.com')) return;
  if (r.mode === 'navigate') {                          // หน้าเว็บ: เอาของใหม่ก่อน ถ้าไม่มีเน็ตใช้ที่เก็บไว้
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(VERSION).then(x => x.put('/', c)); return res; }).catch(() => caches.match('/')));
    return;
  }
  if (u.origin === location.origin || CDN.includes(u.hostname)) {   // ไฟล์คงที่และโมเดล: ใช้ที่เก็บไว้ก่อน
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(VERSION).then(x => x.put(r, c)); }
      return res;
    })));
  }
});
