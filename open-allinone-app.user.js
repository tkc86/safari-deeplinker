// ==UserScript==
// @name         Safari DeepLinker Pro (iOS/iPadOS)
// @description  Tự động chuyển hướng các liên kết Safari đến các ứng dụng mod tương ứng trên iOS/iPadOS cho nhiều nền tảng khác nhau.
// @version      1.0.2
// @author       T•K•C (Telegram: @hxckxr86)
// @downloadURL  https://raw.githubusercontent.com/tkc86/safari-deeplinker/main/open-allinone-app.user.js
// @updateURL    https://raw.githubusercontent.com/tkc86/safari-deeplinker/main/open-allinone-app.user.js
// @match        *://*.instagram.com/*
// @match        *://*.facebook.com/*
// @match        *://*.fb.com/*
// @match        *://*.youtube.com/*
// @match        *://youtu.be/*
// @match        *://*.tiktok.com/*
// @match        *://*.reddit.com/*
// @match        *://*.twitter.com/*
// @match        *://*.x.com/*
// @match        *://*.spotify.com/*
// @match        *://*.threads.net/*
// @match        *://*.zalo.me/*
// @match        *://*.t.me/*
// @match        *://*.telegram.org/*
// @match        *://*.github.com/*
// @match        *://*.m.me/*
// @match        *://*.messenger.com/*
// @match        *://*.wa.me/*
// @match        *://*.whatsapp.com/*
// @match        *://*.discord.com/*
// @match        *://*.discord.gg/*
// @match        *://*.soundcloud.com/*
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    if (window.self !== window.top) return;

    const host = location.hostname.toLowerCase();
    const path = location.pathname;
    const href = location.href;
    let targetUrl = null;

    function getTwitterScheme() {
        let segments = path.split('/').filter(Boolean);
        const systemPaths = ['home', 'explore', 'notifications', 'messages', 'search', 'settings', 'i', 'intent', 'compose'];
        let customPath = '';

        if (path.includes('/status/')) {
            let statusIdx = segments.indexOf('status');
            if (statusIdx !== -1 && segments[statusIdx + 1]) {
                let tweetId = segments[statusIdx + 1].replace(/[^0-9]/g, '');
                if (tweetId) customPath = `status?id=${tweetId}`;
            }
        } else if (segments.length === 1 && !systemPaths.includes(segments[0])) {
            customPath = `user?screen_name=${segments[0].replace('@', '')}`;
        }
        return customPath ? `twitter://${customPath}` : `twitter://`;
    }

    // 1. X / Twitter
    if (host.includes('twitter.com') || host.includes('x.com')) {
        const style = document.createElement('style');
        style.innerHTML = `
            div[data-testid="app-banner"],
            a[href*="itunes.apple.com"],
            a[href*="apps.apple.com"],
            div[role="dialog"]:has(a[href*="apple.com"]),
            div[data-testid="sheetDialog"]:has(a[href*="apple.com"]) {
                display: none !important;
                visibility: hidden !important;
                pointer-events: none !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);

        document.addEventListener('click', function (e) {
            const target = e.target.closest('a, button, div[role="button"]');
            if (!target) return;

            const linkHref = target.getAttribute('href') || '';
            const text = (target.innerText || '').toLowerCase();

            if (linkHref.includes('apple.com') || linkHref.includes('app-store') || text.includes('mở x') || text.includes('open app') || text.includes('use app')) {
                e.preventDefault();
                e.stopPropagation();
                window.location.href = getTwitterScheme();
            }
        }, true);

        const redirectKey = 'deeplink_attempted_' + location.href;
        if (!sessionStorage.getItem(redirectKey)) {
            sessionStorage.setItem(redirectKey, 'true');
            window.location.href = getTwitterScheme();
        }
        return;
    }

    const redirectKey = 'deeplink_attempted_' + location.href;
    if (sessionStorage.getItem(redirectKey)) return;

    // 2. Instagram / Threads / Spotify / SoundCloud / Facebook
    if (host.includes('instagram.com')) {
        const segs = path.split('/').filter(Boolean);
        if (segs.length > 0) {
            targetUrl = ['p', 'reel', 'reels'].includes(segs[0]) 
                ? `instagram://p/${segs[1]}` 
                : `instagram://user?username=${segs[0]}`;
        }
    } else if (host.includes('threads.net')) {
        targetUrl = `threads://${path.slice(1)}`;
    } else if (host.includes('spotify.com')) {
        targetUrl = `spotify://${path.replace(/^\//, '')}`;
    } else if (host.includes('soundcloud.com')) {
        targetUrl = `soundcloud://${path.replace(/^\//, '')}`;
    } else if (host.includes('facebook.com') || host.includes('fb.com')) {
        targetUrl = `fb://facewebmodal/f?href=${encodeURIComponent(href)}`;
    }

    // 3. YouTube & Youtu.be
    else if (host.includes('youtube.com') || host.includes('youtu.be')) {
        targetUrl = host.includes('youtu.be')
            ? `youtube://watch?v=${path.replace('/', '')}`
            : `youtube://${path.slice(1)}${location.search}${location.hash}`;
    }

    // 4. TikTok
    else if (host.includes('tiktok.com')) {
        let segments = path.split('/').filter(Boolean);
        if (segments.length > 0 && segments[0].startsWith('@')) {
            targetUrl = `snssdk1233://user/profile/${segments[0].replace('@', '')}`;
        }
    }

    // 5. Reddit
    else if (host.includes('reddit.com')) {
        targetUrl = href.replace(/^https?:\/\//, 'reddit://');
    }

    // 6. Telegram
    else if (host.includes('t.me') || host.includes('telegram.org')) {
        let segments = path.split('/').filter(Boolean);
        if (segments.length > 0) {
            if (segments[0].startsWith('+')) targetUrl = `tg://join?invite=${segments[0].slice(1)}`;
            else if (segments[0] === 'joinchat') targetUrl = `tg://join?invite=${segments[1]}`;
            else if (segments.length === 1) targetUrl = `tg://resolve?domain=${segments[0]}`;
            else if (segments.length >= 2) targetUrl = `tg://resolve?domain=${segments[0]}&post=${segments[1]}`;
        }
    }

    // 7. Zalo
    else if (host.includes('zalo.me')) {
        let segments = path.split('/').filter(Boolean);
        if (segments.length > 0) {
            targetUrl = segments[0] === 'g' ? `zalo://g/${segments[1]}` : `zalo://qr/p/${segments[0]}`;
        }
    }

    // 8. GitHub
    else if (host.includes('github.com')) {
        targetUrl = `github://${path.slice(1)}${location.search}`;
    }

    // 9. Messenger
    else if (host.includes('m.me') || host.includes('messenger.com')) {
        let segments = path.split('/').filter(Boolean);
        if (segments.length > 0) {
            let user = segments[0] === 't' ? segments[1] : segments[0];
            if (user) targetUrl = `fb-messenger://user-thread/${user}`;
        }
    }

    // 10. WhatsApp
    else if (host.includes('wa.me') || host.includes('whatsapp.com')) {
        let phone = path.replace('/', '');
        if (phone) targetUrl = `whatsapp://send?phone=${phone}`;
    }

    // 11. Discord
    else if (host.includes('discord.com') || host.includes('discord.gg')) {
        let segments = path.split('/').filter(Boolean);
        targetUrl = (host.includes('discord.gg') && segments.length > 0)
            ? `discord://invite/${segments[0]}`
            : `discord://${path.slice(1)}`;
    }

    if (targetUrl) {
        sessionStorage.setItem(redirectKey, 'true');
        window.location.replace(targetUrl);
    }
})();
