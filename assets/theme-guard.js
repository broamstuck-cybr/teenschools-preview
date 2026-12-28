/* TeenSchools Dark-mode Enforcer & Safe Cleanup
 * Chuẩn hóa giao diện Dark Tech đồng bộ toàn hệ thống (loại bỏ trạng thái theme-light cũ lưu trong trình duyệt).
 */
(function () {
    if (window.__tsGuard) return;
    window.__tsGuard = true;
    var root = document.documentElement;
    function enforceDark() {
        try {
            root.classList.remove('theme-light', 'light');
            root.classList.add('theme-dark', 'dark');
            root.setAttribute('data-theme', 'dark');
            localStorage.setItem('teenschools_theme', 'dark');
            document.querySelectorAll('[data-ts-fix]').forEach(function (el) {
                el.removeAttribute('data-ts-fix');
            });
        } catch (e) {}
    }
    enforceDark();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enforceDark);
    }
})();

/* ===== TeenSchools a11y helper: tự gán nhãn cho ô nhập/nút thiếu tên truy cập (không đổi giao diện) ===== */
(function () {
    'use strict';
    var timer = null;
    function txt(n) { return ((n && (n.innerText || n.textContent)) || '').replace(/\s+/g, ' ').trim(); }
    function humanize(s) { return (s || '').replace(/[\[\]_\-]+/g, ' ').replace(/\s+/g, ' ').trim(); }
    function fieldName(el) {
        var td = el.closest('td,th');
        if (td) {
            var tr = td.parentElement, table = td.closest('table');
            if (table && tr) {
                var idx = Array.prototype.indexOf.call(tr.children, td);
                var head = table.querySelector('thead tr') || table.querySelector('tr');
                var th = head && head.children[idx];
                var t = txt(th);
                if (t && t.length < 60) return t;
            }
        }
        var prev = el.previousElementSibling;
        if (prev && /^(LABEL|SPAN|DIV|P|STRONG|SMALL)$/.test(prev.tagName)) { var p = txt(prev); if (p && p.length < 60) return p; }
        var wrap = el.parentElement;
        if (wrap) {
            var lab = wrap.querySelector('label,.label,[class*="label"]');
            if (lab && !lab.contains(el)) { var l = txt(lab); if (l && l.length < 60) return l; }
        }
        var n = humanize(el.getAttribute('name') || el.id);
        if (n) return n;
        if (el.type === 'search') return 'Tìm kiếm';
        if (el.type === 'checkbox') return 'Chọn';
        return el.tagName === 'SELECT' ? 'Lựa chọn' : 'Nhập nội dung';
    }
    function pass() {
        var fields = document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea');
        for (var i = 0; i < fields.length; i++) {
            var el = fields[i];
            if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || el.getAttribute('placeholder')) continue;
            if (el.closest('label')) continue;
            if (el.id && document.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) + '"]')) continue;
            if (el.closest('.ace_editor,.monaco-editor,.CodeMirror')) {
                el.setAttribute('aria-label', 'Vùng soạn thảo mã nguồn');
                continue;
            }
            el.setAttribute('aria-label', fieldName(el));
        }
        var btns = document.querySelectorAll('button,[role=button],a[href]');
        for (var j = 0; j < btns.length; j++) {
            var b = btns[j];
            if (b.getAttribute('aria-label') || b.getAttribute('aria-labelledby')) continue;
            if (txt(b)) continue;
            var img = b.querySelector('img[alt]:not([alt=""])'); if (img) continue;
            var t = b.getAttribute('title') || b.getAttribute('data-tooltip') || humanize(b.id || b.getAttribute('name') || '');
            if (!t && b.parentElement && b.parentElement.querySelector('input[type=password],input[type=text][name*=pass],input[id*=pass]')) t = 'Hiện hoặc ẩn mật khẩu';
            if (!t && b.closest('table')) t = 'Thao tác';
            if (t) b.setAttribute('aria-label', t);
        }
    }
    function schedule() { clearTimeout(timer); timer = setTimeout(function () { try { pass(); } catch (e) {} }, 900); }
    function start() {
        schedule();
        window.addEventListener('load', schedule);
        try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
/* ===== TeenSchools math-fit: công thức inline quá dài trên màn hình hẹp -> tự cuộn ngang trong khung, không bị cắt mất ===== */
(function () {
    'use strict';
    var timer = null, lastCount = -1, lastW = -1;
    function blockAncestor(el) {
        var p = el.parentElement;
        while (p && p !== document.body) {
            var d = getComputedStyle(p).display;
            if (d !== 'inline' && d !== 'contents') return p;
            p = p.parentElement;
        }
        return document.body;
    }
    function pass() {
        if (document.body.classList.contains('is-presentation-mode')) return;
        var list = document.querySelectorAll('mjx-container:not([display="true"]):not(.ts-math-scroll)');
        var n = list.length, w = window.innerWidth;
        if (n === lastCount && w === lastW) return;
        lastCount = n; lastW = w;
        var todo = [];
        for (var i = 0; i < list.length; i++) {
            var m = list[i];
            if (m.parentElement && m.parentElement.closest('mjx-container,mjx-assistive-mml')) continue;
            var r = m.getBoundingClientRect();
            if (r.width < 40) continue;
            var host = blockAncestor(m);
            var hr = host.getBoundingClientRect();
            var cs = getComputedStyle(host);
            var limit = hr.right - (parseFloat(cs.paddingRight) || 0);
            if (r.right > limit + 1 || r.right > w + 1) todo.push(m);
        }
        for (var k = 0; k < todo.length; k++) todo[k].classList.add('ts-math-scroll');
    }
    function schedule(reset) {
        if (reset) lastCount = -1;
        clearTimeout(timer);
        timer = setTimeout(function () { try { pass(); } catch (e) {} }, 550);
    }
    function start() {
        schedule(true);
        window.addEventListener('load', function () { schedule(true); setTimeout(function () { schedule(true); }, 2500); });
        window.addEventListener('resize', function () { lastW = -1; schedule(true); });
        document.addEventListener('click', function (e) {
            if (e.target && e.target.closest('button,[role="tab"],a')) schedule(true);
        }, true);
        try {
            new MutationObserver(function () { schedule(true); })
                .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
        } catch (e) {}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();