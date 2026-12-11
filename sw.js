/* sw.js — 后台通知通道（Service Worker）
   移动端浏览器不允许页面用 new Notification() 弹系统通知，
   只能由 Service Worker 的 showNotification() 弹出。
   本文件同时被 <script src="sw.js"> 引入用于打包，所以在页面环境下必须立即退出。 */
(function () {
    if (typeof self === 'undefined') return;
    if (!self.registration || typeof self.clients === 'undefined') return;
    if (typeof self.skipWaiting !== 'function') return;

    self.addEventListener('install', function () {
        self.skipWaiting();
    });

    self.addEventListener('activate', function (e) {
        e.waitUntil(self.clients.claim());
    });

    /* 页面通过 postMessage 请求弹通知（页面侧还有 showNotification 直调，双保险） */
    self.addEventListener('message', function (e) {
        var d = (e && e.data) || {};
        if (d.type !== 'notify') return;
        var options = d.options || {};
        var job = self.registration.showNotification(d.title || '传讯', options);
        if (e.waitUntil) e.waitUntil(job);
    });

    self.addEventListener('notificationclick', function (e) {
        e.notification.close();
        var target = (e.notification.data && e.notification.data.url) || '/';
        e.waitUntil((async function () {
            var list = [];
            try { list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); } catch (err) {}
            for (var i = 0; i < list.length; i++) {
                var c = list[i];
                try {
                    if (c.url === target || c.url.indexOf(target) === 0 || target.indexOf(c.url) === 0) {
                        await c.focus();
                        return;
                    }
                } catch (err) {}
            }
            if (self.clients.openWindow) {
                try { await self.clients.openWindow(target); } catch (err) {}
            }
        })());
    });

    /* 兜底：系统推送（暂未接服务端，保留通道避免将来报错） */
    self.addEventListener('push', function (e) {
        var data = {};
        try { data = e.data ? e.data.json() : {}; } catch (err) {}
        var title = data.title || '传讯';
        var options = data.options || { body: data.body || '你有一条新消息', data: { url: data.url || '/' } };
        e.waitUntil(self.registration.showNotification(title, options));
    });
})();
