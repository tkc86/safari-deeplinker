// ==UserScript==
// @name         Safari DeepLinker Pro (iOS/iPadOS)
// @description  Tự động chuyển hướng các liên kết Safari đến các ứng dụng mod tương ứng trên iOS/iPadOS cho nhiều nền tảng khác nhau.
// @version      3.25.8.1730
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
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    if (window.self !== window.top) return;
    if (location.pathname === '/redirect') return;

    const redirectKey = 'deeplink_attempted_' + location.href;
    if (sessionStorage.getItem(redirectKey)) return;

    const host = location.hostname.toLowerCase();
    const path = location.pathname;
    const href = location.href;

    function launchApp(url) {
        if (!url) return;
        sessionStorage.setItem(redirectKey, 'true');

        const a = document.createElement('a');
        a.href = url;
        a.style.display = 'none';
        document.body.appendChild(a);
        
        a.click();
        
        setTimeout(() => {
            a.remove();
        }, 1000);
    }

    let targetUrl = null;

    // 1. Instagram / Threads / Spotify / SoundCloud / Facebook
    if (host.includes('instagram.com')) {
        const segs = path.split('/').filter(Boolean);
        if (segs.length > 0) {
            if (['p', 'reel', 'reels'].includes(segs[0])) {
                targetUrl = `instagram://media?id=${segs[1]}`;
            } else {
                targetUrl = `instagram://user?username=${segs[0]}`;
            }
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

    // 2. YouTube
    else if (host.includes('youtube.com') || host.includes('youtu.be')) {
        if (host.includes('youtu.be')) {
            targetUrl = `youtube://watch?v=${path.replace('/', '')}`;
        } else {
            targetUrl = `youtube://${path.slice(1)}${location.search}${location.hash}`;
        }
    }

    // 3. TikTok
    else if (host.includes('tiktok.com')) {
        if (path.includes('/view/product/')) {
            try {
                let searchParam = new URLSearchParams(location.search);
                let renderDataEl = document.getElementById('RENDER_DATA')?.textContent;
                if (renderDataEl) {
                    let render_data = JSON.parse(decodeURIComponent(renderDataEl));
                    let productId = render_data[2]?.initialData?.productInfo?.product_id;
                    if (productId) {
                        targetUrl = `snssdk1233://ec/pdp?gd_label=click_wap_pdp&needlaunchlog=1&page_name=reflow_pdp&params_url=${encodeURIComponent(href)}&refer=web&requestParams=${encodeURIComponent(JSON.stringify({ product_id: [productId] }))}&trackParams=${encodeURIComponent(searchParam.get('trackParams') || '')}`;
                    }
                }
            } catch (e) {}
        } else {
            try {
                let rawData = document.getElementById('SIGI_STATE')?.textContent || 
                               document.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__')?.textContent || '{}';
                let data = JSON.parse(rawData);
                let users = data.UserModule?.users || data.MobileUserModule?.users || data.__DEFAULT_SCOPE__?.['webapp.user-detail']?.userInfo?.user;
                if (users) {
                    let userId = users.id || Object.values(users)[0]?.id;
                    if (userId) targetUrl = `snssdk1180://user/profile/${userId}`;
                }
            } catch (e) {}
        }
    }

    // 4. Reddit
    else if (host.includes('reddit.com')) {
        targetUrl = href.replace(/^https?:\/\//, 'reddit://');
    }

    // 5. Twitter & X (Đã tối ưu hóa cho iOS X App)
    else if (host.includes('twitter.com') || host.includes('x.com')) {
        let segments = path.split('/').filter(Boolean);
        const systemPaths = ['home', 'explore', 'notifications', 'messages', 'search', 'settings', 'i', 'intent', 'compose', 'analytics'];

        if (path.includes('/status/')) {
            let statusIdx = segments.indexOf('status');
            if (statusIdx !== -1 && segments[statusIdx + 1]) {
                let tweetId = segments[statusIdx + 1].replace(/[^0-9]/g, ''); // Lọc nguyên chuỗi số ID
                if (tweetId) {
                    targetUrl = `twitter://tweet?id=${tweetId}`; // Đổi về 'tweet?id=' theo chuẩn app iOS
                }
            }
        } else if (segments.length === 1 && !systemPaths.includes(segments[0])) {
            let username = segments[0].replace('@', '');
            targetUrl = `twitter://user?screen_name=${username}`;
        }
    }

    // 6. Telegram
    else if (host.includes('t.me') || host.includes('telegram.org')) {
        let segments = path.split('/').filter(Boolean);
        if (segments.length > 0) {
            if (segments[0].startsWith('+')) {
                targetUrl = `tg://join?invite=${segments[0].slice(1)}`;
            } else if (segments[0] === 'joinchat') {
                targetUrl = `tg://join?invite=${segments[1]}`;
            } else if (segments.length === 1) {
                targetUrl = `tg://resolve?domain=${segments[0]}`;
            } else if (segments.length >= 2) {
                targetUrl = `tg://resolve?domain=${segments[0]}&post=${segments[1]}`;
            }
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
        if (host.includes('discord.gg') && segments.length > 0) {
            targetUrl = `discord://invite/${segments[0]}`;
        } else {
            targetUrl = `discord://${path.slice(1)}`;
        }
    }

    if (targetUrl) {
        launchApp(targetUrl);
    }
})();
