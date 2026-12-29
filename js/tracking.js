/**
 * Shared Google tag, conversion events, and attribution persistence.
 * Load synchronously in <head> so landing UTMs/click IDs are restored
 * before HighLevel external-tracking.js reads the page URL.
 */
(function () {
    'use strict';

    if (window.__mmTrackingLoaded) return;
    window.__mmTrackingLoaded = true;

    var ADS_ID = 'AW-17849517433';
    var GA4_ID = 'G-YWSKNK3NLS';
    var ATTR_KEYS = [
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'utm_term',
        'utm_content',
        'gclid',
        'gbraid',
        'wbraid',
        'fbclid'
    ];
    var STORAGE_KEY = 'mm_attr';
    var COOKIE_NAME = 'mm_attr';
    var HIGHLEVEL_HOSTS = [
        'my.mikeymobile.com',
        'api.leadconnectorhq.com',
        'link.msgsndr.com'
    ];

    function isMikeyHost(hostname) {
        return hostname === 'mikeymobile.com' || hostname.slice(-16) === '.mikeymobile.com';
    }

    function readCookie(name) {
        try {
            var parts = ('; ' + document.cookie).split('; ' + name + '=');
            if (parts.length < 2) return null;
            return decodeURIComponent(parts.pop().split(';').shift() || '');
        } catch (e) {
            return null;
        }
    }

    function writeCookie(name, value) {
        try {
            var cookie = name + '=' + encodeURIComponent(value) + '; path=/; SameSite=Lax';
            if (isMikeyHost(location.hostname)) cookie += '; domain=.mikeymobile.com';
            if (location.protocol === 'https:') cookie += '; Secure';
            document.cookie = cookie;
        } catch (e) {}
    }

    function parseStored(raw) {
        if (!raw) return null;
        try {
            var data = JSON.parse(raw);
            return data && typeof data === 'object' ? data : null;
        } catch (e) {
            return null;
        }
    }

    function loadAttribution() {
        var fromSession = null;
        try {
            fromSession = parseStored(sessionStorage.getItem(STORAGE_KEY));
        } catch (e) {}
        if (fromSession) return fromSession;
        return parseStored(readCookie(COOKIE_NAME));
    }

    function saveAttribution(data) {
        var raw = JSON.stringify(data);
        try {
            sessionStorage.setItem(STORAGE_KEY, raw);
        } catch (e) {}
        writeCookie(COOKIE_NAME, raw);
    }

    function paramsFromUrl() {
        var found = {};
        var search;
        try {
            search = new URLSearchParams(location.search);
        } catch (e) {
            return found;
        }
        ATTR_KEYS.forEach(function (key) {
            var value = search.get(key);
            if (value) found[key] = value;
        });
        return found;
    }

    function hasAnyAttr(data) {
        if (!data) return false;
        for (var i = 0; i < ATTR_KEYS.length; i++) {
            if (data[ATTR_KEYS[i]]) return true;
        }
        return false;
    }

    function captureAttribution() {
        var stored = loadAttribution() || {};
        if (!hasAnyAttr(stored)) {
            var incoming = paramsFromUrl();
            if (hasAnyAttr(incoming)) {
                stored = incoming;
                saveAttribution(stored);
            }
        } else {
            saveAttribution(stored);
        }
        window.__mmAttr = stored;
        return stored;
    }

    function restoreAttributionToUrl(attr) {
        if (!hasAnyAttr(attr) || !window.history || !history.replaceState) return;
        try {
            var url = new URL(location.href);
            var changed = false;
            ATTR_KEYS.forEach(function (key) {
                if (attr[key] && !url.searchParams.has(key)) {
                    url.searchParams.set(key, attr[key]);
                    changed = true;
                }
            });
            if (changed) {
                history.replaceState(history.state, '', url.pathname + url.search + url.hash);
            }
        } catch (e) {}
    }

    function currentAttr() {
        return window.__mmAttr || loadAttribution() || {};
    }

    function appendAttrToUrl(rawUrl) {
        var attr = currentAttr();
        if (!hasAnyAttr(attr) || !rawUrl) return rawUrl;
        try {
            var url = new URL(rawUrl, location.href);
            var host = url.hostname.toLowerCase();
            var match = HIGHLEVEL_HOSTS.some(function (allowed) {
                return host === allowed || host.slice(-(allowed.length + 1)) === '.' + allowed;
            });
            if (!match) return rawUrl;
            ATTR_KEYS.forEach(function (key) {
                if (attr[key] && !url.searchParams.has(key)) {
                    url.searchParams.set(key, attr[key]);
                }
            });
            return url.toString();
        } catch (e) {
            return rawUrl;
        }
    }

    function decorateHighLevelTargets(root) {
        var scope = root && root.querySelectorAll ? root : document;
        var nodes = scope.querySelectorAll('a[href], iframe[src]');
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (el.tagName === 'A') {
                var nextHref = appendAttrToUrl(el.getAttribute('href'));
                if (nextHref && nextHref !== el.getAttribute('href')) el.setAttribute('href', nextHref);
            } else if (el.tagName === 'IFRAME') {
                var nextSrc = appendAttrToUrl(el.getAttribute('src'));
                if (nextSrc && nextSrc !== el.getAttribute('src')) el.setAttribute('src', nextSrc);
            }
        }
        if (root && root.tagName === 'IFRAME') {
            var selfSrc = appendAttrToUrl(root.getAttribute('src'));
            if (selfSrc && selfSrc !== root.getAttribute('src')) root.setAttribute('src', selfSrc);
        }
        if (root && root.tagName === 'A') {
            var selfHref = appendAttrToUrl(root.getAttribute('href'));
            if (selfHref && selfHref !== root.getAttribute('href')) root.setAttribute('href', selfHref);
        }
    }

    function isFormspreeForm(form) {
        var action = (form.getAttribute('action') || '').toLowerCase();
        return action.indexOf('formspree.io') !== -1;
    }

    function fillHiddenFields(form) {
        if (!form || !isFormspreeForm(form)) return;
        var attr = currentAttr();
        ATTR_KEYS.forEach(function (key) {
            if (!attr[key]) return;
            var input = form.querySelector('input[name="' + key + '"]');
            if (!input) {
                input = document.createElement('input');
                input.type = 'hidden';
                input.name = key;
                form.appendChild(input);
            }
            input.value = attr[key];
        });
    }

    function fillAllFormspreeForms(root) {
        var scope = root && root.querySelectorAll ? root : document;
        var forms = scope.querySelectorAll('form');
        for (var i = 0; i < forms.length; i++) fillHiddenFields(forms[i]);
        if (root && root.tagName === 'FORM') fillHiddenFields(root);
    }

    function sendGa4Event(name, params) {
        if (typeof window.gtag !== 'function') return;
        var payload = params || {};
        payload.send_to = GA4_ID;
        payload.transport_type = 'beacon';
        window.gtag('event', name, payload);
    }

    function closestAnchor(node) {
        while (node && node !== document) {
            if (node.tagName === 'A') return node;
            node = node.parentNode;
        }
        return null;
    }

    function onDocumentClick(event) {
        var anchor = closestAnchor(event.target);
        if (!anchor) return;
        var href = (anchor.getAttribute('href') || '').trim();
        var lower = href.toLowerCase();
        if (lower.indexOf('tel:') === 0) {
            sendGa4Event('phone_click', { link_url: href });
        } else if (lower.indexOf('sms:') === 0) {
            sendGa4Event('sms_click', { link_url: href });
        }
        var decorated = appendAttrToUrl(href);
        if (decorated && decorated !== href) anchor.setAttribute('href', decorated);
    }

    function onDocumentSubmit(event) {
        var form = event.target;
        if (!form || form.tagName !== 'FORM') return;
        fillHiddenFields(form);
        var id = form.id || '';
        if (id === 'bookingForm' && isFormspreeForm(form)) {
            sendGa4Event('booking_request');
        } else if (id === 'hp-booking-form') {
            sendGa4Event('quote_request');
        } else if (id === 'contactForm') {
            sendGa4Event('contact_submit');
        }
    }

    function loadGoogleTag() {
        window.dataLayer = window.dataLayer || [];
        if (typeof window.gtag !== 'function') {
            window.gtag = function () {
                window.dataLayer.push(arguments);
            };
        }

        var existing = document.querySelector('script[src*="googletagmanager.com/gtag/js"]');
        if (!existing) {
            var script = document.createElement('script');
            script.async = true;
            script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID);
            (document.head || document.documentElement).appendChild(script);
        }

        if (!window.__mmGtagConfigured) {
            window.__mmGtagConfigured = true;
            window.gtag('js', new Date());
            window.gtag('config', ADS_ID);
            window.gtag('config', GA4_ID, {
                linker: {
                    domains: ['mikeymobile.com', 'my.mikeymobile.com']
                }
            });
        }
    }

    function observeDom() {
        fillAllFormspreeForms(document);
        decorateHighLevelTargets(document);
        if (!window.MutationObserver) return;
        var observer = new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
                var added = mutations[i].addedNodes;
                for (var j = 0; j < added.length; j++) {
                    var node = added[j];
                    if (!node || node.nodeType !== 1) continue;
                    fillAllFormspreeForms(node);
                    decorateHighLevelTargets(node);
                }
            }
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    var attribution = captureAttribution();
    restoreAttributionToUrl(attribution);
    loadGoogleTag();

    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('submit', onDocumentSubmit, true);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', observeDom);
    } else {
        observeDom();
    }
})();
