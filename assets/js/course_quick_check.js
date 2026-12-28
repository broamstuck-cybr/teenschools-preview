/**
 * Tự kiểm tra nhanh sau phần Lý thuyết (3 câu mỗi bài, dùng chung cho các khóa online).
 * Không tính điểm, không lưu, không khóa bài: trả lời sai thì chỉ ra mục lý thuyết cần xem lại.
 * Dữ liệu: assets/data/quick_check/{course}.json — { lessonId: [{ s: mục, q, o: [..], a: chỉ số đúng, e: giải thích }] }
 */
(function () {
    'use strict';
    var VERSION = '1';
    var cache = {};

    var CSS = '.tsqc{border:1px solid var(--cs-border,#1e293b);background:var(--cs-surface,#0f172a);color:var(--cs-text,#f1f5f9);border-radius:16px;padding:20px;margin:0}'
        + '.tsqc-h{font-size:16px;font-weight:800;margin:0}'
        + '.tsqc-sub{font-size:13px;color:var(--cs-muted,#94a3b8);margin:4px 0 0}'
        + '.tsqc-q{border-top:1px solid var(--cs-border,#1e293b);margin-top:16px;padding-top:16px}'
        + '.tsqc-t{font-size:15px;font-weight:700;line-height:1.6;margin:0 0 10px}'
        + '.tsqc-o{display:flex;gap:10px;align-items:flex-start;width:100%;min-height:44px;text-align:left;padding:10px 12px;margin-top:8px;border:1px solid var(--cs-border,#334155);border-radius:12px;background:transparent;color:inherit;font-size:14px;line-height:1.6;cursor:pointer}'
        + '.tsqc-o:hover:not(:disabled){border-color:var(--cs-accent,#38bdf8)}'
        + '.tsqc-o:focus-visible,.tsqc-l:focus-visible{outline:2px solid var(--cs-accent,#38bdf8);outline-offset:2px}'
        + '.tsqc-o:disabled{cursor:default;opacity:1}'
        + '.tsqc-o b{flex:none}'
        + '.tsqc-o.ok{border-color:#10b981;background:rgba(16,185,129,.12)}'
        + '.tsqc-o.no{border-color:#f43f5e;background:rgba(244,63,94,.1)}'
        + '.tsqc-r{font-size:14px;line-height:1.6;margin-top:10px;color:var(--cs-body,#cbd5e1)}'
        + '.tsqc-l{display:inline-flex;align-items:center;min-height:44px;margin-top:6px;padding:0 14px;border:1px solid var(--cs-border,#334155);border-radius:999px;background:transparent;color:var(--cs-accent,#38bdf8);font-size:13px;font-weight:700;cursor:pointer}'
        + '.tsqc-t,.tsqc-r,.tsqc-o span{min-width:0;overflow-x:auto;overflow-y:hidden}'
        + '.tsqc code{font-family:ui-monospace,Consolas,monospace;font-size:.95em;padding:1px 5px;border-radius:5px;background:rgba(148,163,184,.18)}';

    function addCss() {
        if (document.getElementById('tsqcCss')) return;
        var st = document.createElement('style');
        st.id = 'tsqcCss';
        st.textContent = CSS;
        document.head.appendChild(st);
    }

    function fmt(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
            .replace(/`([^`]+)`/g, '<code>$1</code>');
    }

    function load(course) {
        if (!cache[course]) {
            cache[course] = fetch('assets/data/quick_check/' + encodeURIComponent(course) + '.json?v=' + VERSION)
                .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
                .catch(function (e) { delete cache[course]; throw e; });
        }
        return cache[course];
    }

    function render(box, items, opts) {
        var right = 0;
        var answered = 0;
        box.innerHTML = '<section class="tsqc" aria-label="Tự kiểm tra nhanh">'
            + '<h3 class="tsqc-h">Tự kiểm tra nhanh</h3>'
            + '<p class="tsqc-sub">' + items.length + ' câu, không tính điểm. Câu nào chưa đúng, em xem lại mục được gợi ý trước khi sang bước sau.</p>'
            + items.map(function (it, i) {
                return '<div class="tsqc-q" data-i="' + i + '"><p class="tsqc-t">' + (i + 1) + '. ' + fmt(it.q) + '</p>'
                    + it.o.map(function (o, k) {
                        return '<button type="button" class="tsqc-o" data-k="' + k + '"><b>' + 'ABCD'[k] + '.</b><span>' + fmt(o) + '</span></button>';
                    }).join('')
                    + '<div class="tsqc-r" role="status"></div></div>';
            }).join('')
            + '<p class="tsqc-sub tsqc-sum" role="status"></p></section>';

        box.onclick = function (ev) {
            var link = ev.target.closest('.tsqc-l');
            if (link) {
                var sec = opts.section && opts.section(parseInt(link.dataset.s, 10) - 1);
                if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
                return;
            }
            var btn = ev.target.closest('.tsqc-o');
            if (!btn || btn.disabled) return;
            var wrap = btn.closest('.tsqc-q');
            var it = items[parseInt(wrap.dataset.i, 10)];
            var ok = parseInt(btn.dataset.k, 10) === it.a;
            wrap.querySelectorAll('.tsqc-o').forEach(function (b) {
                b.disabled = true;
                if (parseInt(b.dataset.k, 10) === it.a) b.classList.add('ok');
            });
            if (!ok) btn.classList.add('no');
            var res = wrap.querySelector('.tsqc-r');
            res.innerHTML = '<strong>' + (ok ? 'Đúng.' : 'Chưa đúng. Đáp án là ' + 'ABCD'[it.a] + '.') + '</strong> ' + fmt(it.e)
                + (ok ? '' : '<br><button type="button" class="tsqc-l" data-s="' + it.s + '">Xem lại mục ' + it.s + '</button>');
            if (opts.typeset) opts.typeset(res);
            answered++;
            if (ok) right++;
            if (answered === items.length) {
                box.querySelector('.tsqc-sum').textContent = right === items.length
                    ? 'Em trả lời đúng cả ' + items.length + ' câu. Sang bước tiếp theo nhé.'
                    : 'Em trả lời đúng ' + right + '/' + items.length + ' câu. Xem lại các mục được gợi ý rồi hãy đi tiếp.';
            }
        };
        if (opts.typeset) opts.typeset(box);
    }

    window.TSQuickCheck = {
        /** opts: { course, lessonId, section(idx) → phần tử mục lý thuyết, typeset(el) }. Lỗi tải thì không hiện gì. */
        mount: function (box, opts) {
            if (!box) return;
            addCss();
            load(opts.course).then(function (all) {
                var items = all[opts.lessonId];
                if (box.isConnected && Array.isArray(items) && items.length) render(box, items, opts);
            }).catch(function () { box.innerHTML = ''; });
        }
    };
})();
