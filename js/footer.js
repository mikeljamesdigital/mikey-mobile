/**
 * Footer Loader - Mikey Mobile Oil Change
 * Injects the site footer HTML directly into the <footer> element.
 * Uses hardcoded absolute URLs so it works from any page or subdirectory.
 * Pages with an existing custom footer keep that markup; certification
 * badges are appended so they appear site-wide.
 */
(function() {
    'use strict';

    var FOOTER_HTML = [
        '<div class="footer-content">',
        '    <div class="footer-col">',
        '        <h4>Quick Links</h4>',
        '        <ul>',
        '            <li><a href="/">Home</a></li>',
        '            <li><a href="/about.html">About</a></li>',
        '            <li><a href="/services.html">Services</a></li>',
        '            <li><a href="/locations.html">Locations</a></li>',
        '            <li><a href="/contact.html">Contact</a></li>',
        '        </ul>',
        '    </div>',
        '    <div class="footer-col">',
        '        <h4>Services</h4>',
        '        <ul>',
        '            <li><a href="/#pricing">Oil Change Service</a></li>',
        '            <li><a href="/#pricing">Diesel Service</a></li>',
        '            <li><a href="/services/boat-summer-service-fresno-ca.html">Boat Summer Prep</a></li>',
        '        </ul>',
        '    </div>',
        '    <div class="footer-col">',
        '        <h4>Service Areas</h4>',
        '        <ul>',
        '            <li><a href="/locations.html">Fresno</a></li>',
        '            <li><a href="/locations.html">Clovis</a></li>',
        '            <li><a href="/locations.html">Madera Ranchos</a></li>',
        '        </ul>',
        '    </div>',
        '    <div class="footer-col">',
        '        <h4>Contact</h4>',
        '        <p><a href="tel:5598384267">(559) 838-4267</a></p>',
        '        <p><a href="mailto:mikey@mikeymobile.com">mikey@mikeymobile.com</a></p>',
        '        <p>Mon-Fri: 8am-6pm</p>',
        '        <p>Sat: 9am-3pm</p>',
        '    </div>',
        '    <div class="footer-col">',
        '        <h4>Follow Us</h4>',
        '        <div class="social-links">',
        '            <a href="https://share.google/G0S2Z1Xx6vjRxakwF" target="_blank" rel="noopener">Google</a>',
        '            <a href="https://www.facebook.com/mikeymobileoilchange/" target="_blank" rel="noopener">Facebook</a>',
        '            <a href="https://www.instagram.com/mikeymobileoilchange/" target="_blank" rel="noopener">Instagram</a>',
        '            <a href="https://www.yelp.com/biz/mikey-mobile-oil-change-fresno" target="_blank" rel="noopener">Yelp</a>',
        '        </div>',
        '    </div>',
        '</div>',
        '<div class="footer-bottom">',
        '    &copy; 2025 Mikey Mobile Oil Change. All rights reserved. | Licensed &amp; Insured in California | <a href="/privacy-policy.html" style="color:#aaa; text-decoration:none;">Privacy Policy</a> | <a href="/terms-and-conditions.html" style="color:#aaa; text-decoration:none;">Terms and Conditions</a>',
        '</div>'
    ].join('\n');

    var BADGES_HTML = [
        '<div class="footer-certs" role="group" aria-label="Certifications &amp; Training">',
        '    <p class="footer-certs-heading">Certifications &amp; Training</p>',
        '    <div class="footer-certs-row">',
        '        <div class="footer-cert-epa" role="img" aria-label="EPA Section 609 certified for refrigerant handling">',
        '            <span class="footer-cert-epa-title">EPA Section 609 Certified</span>',
        '            <span class="footer-cert-epa-sub">Refrigerant Handling</span>',
        '        </div>',
        '        <img src="/assets/badges/ali-lift-inspection.webp" srcset="/assets/badges/ali-lift-inspection.webp 1x, /assets/badges/ali-lift-inspection@2x.webp 2x" alt="ALI Certified Lift Inspection Check 360" width="61" height="64" loading="lazy" decoding="async">',
        '        <img src="/assets/badges/alldata-specialist.webp" srcset="/assets/badges/alldata-specialist.webp 1x, /assets/badges/alldata-specialist@2x.webp 2x" alt="Certified ALLDATA Automotive Information Specialist" width="56" height="64" loading="lazy" decoding="async">',
        '        <img src="/assets/badges/sp2.webp" srcset="/assets/badges/sp2.webp 1x, /assets/badges/sp2@2x.webp 2x" alt="S/P2 safety and pollution prevention training" width="194" height="64" loading="lazy" decoding="async">',
        '    </div>',
        '</div>'
    ].join('\n');

    function footerIsEmpty(footer) {
        var html = (footer.innerHTML || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, '');
        return html === '';
    }

    function ensureCertStyles() {
        if (document.querySelector('link[data-footer-certs]')) {
            return;
        }
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/css/footer-certs.css?v=1';
        link.setAttribute('data-footer-certs', '1');
        document.head.appendChild(link);
    }

    function insertBadges(footer) {
        if (footer.querySelector('.footer-certs')) {
            return;
        }
        var bottom = footer.querySelector('.footer-bottom');
        if (bottom) {
            bottom.insertAdjacentHTML('beforebegin', BADGES_HTML);
            return;
        }
        var content = footer.querySelector('.footer-content');
        if (content) {
            content.insertAdjacentHTML('afterend', BADGES_HTML);
            return;
        }
        footer.insertAdjacentHTML('afterbegin', BADGES_HTML);
    }

    function injectFooter() {
        ensureCertStyles();

        var footer = document.querySelector('footer');
        var created = false;
        if (!footer) {
            footer = document.createElement('footer');
            footer.className = 'footer-certs-only';
            document.body.appendChild(footer);
            created = true;
        }

        if (!created && footerIsEmpty(footer)) {
            footer.innerHTML = FOOTER_HTML;
        }

        insertBadges(footer);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectFooter);
    } else {
        injectFooter();
    }
})();
