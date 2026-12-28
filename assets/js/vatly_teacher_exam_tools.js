/**
 * TEENSCHOOLS - SHARED TEACHER EXAM VIEWER & EXAM BANK TRANSFER TOOLS
 * Dung chung cho hoc_vatly10_online.php, hoc_vatly11_online.php, hoc_vatly12_online.php
 */
(function (global) {
    'use strict';

    function defaultEsc(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function fmtNumPoint(n) {
        const rounded = Math.round(Number(n || 0) * 100) / 100;
        const decimals = (rounded % 1 === 0) ? 1 : ((Math.round(rounded * 100) % 10 === 0) ? 1 : 2);
        return rounded.toFixed(decimals).replace('.', ',');
    }

    function renderCognitivePill(level, customRenderer, esc) {
        if (!level) return '';
        if (typeof customRenderer === 'function') return customRenderer(level);
        return '<span class="px-2 py-0.5 rounded-md text-[11px] font-bold cs-card cs-muted">' + esc(level) + '</span>';
    }

    function renderFigure(imgPath, altText, resolveMediaUrl, esc) {
        if (!imgPath || !String(imgPath).trim()) return '';
        const src = typeof resolveMediaUrl === 'function' ? resolveMediaUrl(imgPath) : imgPath;
        return `
        <div class="text-center pt-1">
            <div class="inline-block bg-white rounded-xl p-2 border border-slate-300/60 shadow-sm max-w-full">
                <img src="${esc(src)}" alt="${esc(altText)}" class="mx-auto max-h-64 object-contain cursor-zoom-in">
            </div>
        </div>`;
    }

    function renderSolutionBox(explanationText, answerSummaryHtml, formatMath, editRef) {
        const rawExp = String(explanationText == null ? '' : explanationText).trim();
        const expHtml = rawExp ? formatMath(rawExp) : '<span class="cs-muted italic">Đang cập nhật hướng dẫn giải chi tiết cho câu này.</span>';
        const editBtn = editRef
            ? `<button type="button" data-tv-edit-part="${editRef.part}" data-tv-edit-idx="${editRef.idx}" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0" style="border-color:rgba(245,158,11,0.55);color:var(--cs-amber);" title="Sửa hướng dẫn giải của câu này">✏️ <span>${rawExp ? 'Sửa lời giải' : 'Thêm lời giải'}</span></button>`
            : '';
        return `
        <div class="rounded-xl p-3.5 sm:p-4 text-xs sm:text-sm space-y-2 border" style="background:rgba(16,185,129,0.08);border-color:rgba(16,185,129,0.38);">
            ${(answerSummaryHtml || editBtn) ? `<div class="flex flex-wrap items-center justify-between gap-2 font-bold"><div class="flex flex-wrap items-center gap-2">${answerSummaryHtml || ''}</div>${editBtn}</div>` : ''}
            <div class="cs-body leading-relaxed whitespace-pre-line">
                <span class="font-extrabold" style="color:var(--cs-green);">💡 Hướng dẫn giải chi tiết:</span>
                <div class="mt-1">${expHtml}</div>
            </div>
        </div>`;
    }

    function renderExamView(opts) {
        const body = opts.body;
        if (!body) return;

        const mode = opts.mode === 'solutions' ? 'solutions' : 'preview';
        const isSol = mode === 'solutions';
        const cfg = opts.cfg || {};
        const lid = Number(opts.lid || 0);
        const isHw = !!opts.isHw;
        const esc = typeof opts.esc === 'function' ? opts.esc : defaultEsc;
        const formatMath = typeof opts.formatMathText === 'function' ? opts.formatMathText : (v) => String(v == null ? '' : v);
        const resolveMediaUrl = typeof opts.resolveMediaUrl === 'function' ? opts.resolveMediaUrl : (u) => u;
        const renderLevelPill = opts.renderLevelPill;

        const mcq = Array.isArray(cfg.mcq_questions) ? cfg.mcq_questions : [];
        const tf = Array.isArray(cfg.true_false_questions) ? cfg.true_false_questions : [];
        const sh = Array.isArray(cfg.short_answer_questions) ? cfg.short_answer_questions : [];
        const totalQ = mcq.length + tf.length + sh.length;
        const examMins = Number(cfg.time_limit_minutes || 50);
        const mcqPt = Number(cfg.mcq_points_per_question ?? 0.25);
        const shPt = Number(cfg.short_points_per_question ?? (sh.length === 6 ? 0.25 : 0.5));
        const letters = ['A', 'B', 'C', 'D'];
        const tfLetters = ['a', 'b', 'c', 'd'];
        const sectionType = isHw ? 'hw_exam' : 'exam';
        const canEditSol = opts.canEdit !== false && (typeof opts.onEditSolution === 'function' || typeof global.openAdminSolutionEditor === 'function' || typeof global.openAdminQuestionEditor === 'function');
        const canEditExam = opts.canEdit !== false && (typeof opts.onEditQuestion === 'function' || typeof global.openAdminQuestionEditor === 'function' || typeof global.openAdminExamEditor === 'function');
        const editQuestion = (part, idx, focusField) => {
            if (focusField === 'explanation' && typeof opts.onEditSolution === 'function') {
                opts.onEditSolution(part, idx);
            } else if (typeof opts.onEditQuestion === 'function') {
                opts.onEditQuestion(part, idx, focusField);
            } else if (typeof global.openAdminQuestionEditor === 'function') {
                global.openAdminQuestionEditor(sectionType, part, idx, focusField || 'question');
            } else if (focusField === 'explanation' && typeof global.openAdminSolutionEditor === 'function') {
                global.openAdminSolutionEditor(sectionType, part, idx);
            } else if (typeof global.openAdminExamEditor === 'function') {
                global.openAdminExamEditor(sectionType);
            }
        };
        const firstPart = mcq.length ? 'mcq' : (tf.length ? 'tf' : 'short');
        const ref = (part, idx) => (canEditSol ? { part, idx } : null);
        const qEditBtn = (part, idx) => canEditExam
            ? `<button type="button" data-tv-edit-q-part="${part}" data-tv-edit-q-idx="${idx}" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 ml-auto" style="border-color:rgba(245,158,11,0.55);color:var(--cs-amber);" title="Sửa đề, đáp án và hướng dẫn giải của câu này"><span>✏️</span> <span>Sửa câu này</span></button>`
            : '';

        const toolbarHtml = (pos) => `
        <div class="flex flex-wrap items-center justify-between gap-2.5 ${pos === 'top' ? 'border-b cs-divider pb-4' : 'border-t cs-divider pt-4'}">
            <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-tv-action="back" class="cs-btn-outline px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer min-h-[38px]">
                    <span>←</span> <span>Quay lại thông tin đề</span>
                </button>
                <div class="inline-flex items-center p-1 rounded-xl cs-card-soft gap-1">
                    <button type="button" data-tv-action="preview" class="${!isSol ? 'cs-btn-primary shadow-sm' : 'cs-muted hover:text-white'} px-3.5 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition">
                        <span>📄</span> <span>Xem đề</span>
                    </button>
                    <button type="button" data-tv-action="solutions" class="${isSol ? 'cs-btn-success shadow-sm' : 'cs-muted hover:text-white'} px-3.5 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition">
                        <span>📖</span> <span>Hướng dẫn giải</span>
                    </button>
                </div>
                ${canEditExam ? `<button type="button" data-tv-action="edit-exam" class="cs-btn-outline px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer min-h-[38px]" style="border-color:rgba(245,158,11,0.6);color:var(--cs-amber);" title="Chỉnh sửa nội dung đề, đáp án đúng và hướng dẫn giải chi tiết"><span>✏️</span> <span>Sửa đề, đáp án &amp; giải</span></button>` : ''}
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-tv-action="download-sol" class="cs-btn-outline px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer min-h-[38px]" style="border-color:rgba(56,189,248,0.6);color:var(--cs-accent);" title="Mở bản in A4 / Lưu PDF đáp án và hướng dẫn giải chi tiết để phát cho học sinh"><span>🖨️</span> <span>Tải hướng dẫn giải</span></button>
                <button type="button" data-tv-action="push-bank" class="cs-btn-outline px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer min-h-[38px]" style="border-color:rgba(16,185,129,0.55);color:var(--cs-green);" title="Lưu trọn bộ câu hỏi, hình ảnh, công thức và đáp án vào Kho đề thi để giao bài"><span>📥</span> <span>Lưu vào kho đề</span></button>
                ${pos === 'bottom' ? `<button type="button" data-tv-action="scroll-top" class="cs-btn-outline px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer min-h-[38px]"><span>⬆</span> <span>Lên đầu đề</span></button>` : ''}
            </div>
        </div>`;

        const mcqHtml = mcq.length ? `
            <div class="space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div class="text-xs font-extrabold uppercase tracking-wider cs-accent font-mono">
                        PHẦN I — TRẮC NGHIỆM NHIỀU LỰA CHỌN (${mcq.length} câu × ${fmtNumPoint(mcqPt)}đ)
                    </div>
                </div>
                ${mcq.map((q, idx) => {
                    const corrIdx = Number(q.correct ?? 0);
                    const optsArr = Array.isArray(q.options) ? q.options : [];
                    const corrLetter = letters[corrIdx] || String(corrIdx);
                    const solText = q.explanation || q.solution || '';
                    return `
                    <div class="cs-card-soft rounded-2xl p-4 sm:p-5 space-y-3">
                        <div class="flex items-start justify-between gap-2">
                            <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed whitespace-pre-line flex-1"><span class="inline-flex items-center gap-1.5 mr-2.5 align-middle relative -top-[1px]"><span class="px-2.5 py-0.5 rounded-lg font-mono text-xs font-bold shrink-0" style="background:var(--cs-accent-soft);color:var(--cs-accent);">Câu ${idx + 1}</span>${renderCognitivePill(q.level, renderLevelPill, esc)}</span>${formatMath(q.question)}</div>
                            ${qEditBtn('mcq', idx)}
                        </div>
                        ${renderFigure(q.image, 'Hình Câu ' + (idx + 1), resolveMediaUrl, esc)}
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            ${optsArr.map((opt, oi) => {
                                const isRight = isSol && (oi === corrIdx);
                                return `
                                <div class="rounded-xl p-3 flex items-start justify-between gap-2.5 text-sm transition ${isRight ? '' : 'cs-card cs-body'}" style="${isRight ? 'background:rgba(16,185,129,0.14);border:2px solid #10b981;color:var(--cs-text);' : ''}">
                                    <div class="flex-1 leading-relaxed">
                                        <strong class="font-mono mr-1.5" style="${isRight ? 'color:#10b981;' : 'color:var(--cs-accent);'}">${letters[oi] || oi}.</strong>${formatMath(opt)}
                                    </div>
                                    ${isRight ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold shrink-0" style="background:#10b981;color:#fff;">✓ Đúng</span>` : ''}
                                </div>`;
                            }).join('')}
                        </div>
                        ${isSol ? renderSolutionBox(solText, `<span>✅ Đáp án đúng: <strong class="px-2 py-0.5 rounded-md font-mono" style="background:rgba(16,185,129,0.2);color:var(--cs-green);">${esc(corrLetter)}</strong></span>`, formatMath, ref('mcq', idx)) : ''}
                    </div>`;
                }).join('')}
            </div>` : '';

        const tfHtml = tf.length ? `
            <div class="space-y-3 pt-2">
                <div class="text-xs font-extrabold uppercase tracking-wider font-mono px-1" style="color:var(--cs-green);">
                    PHẦN II — TRẮC NGHIỆM ĐÚNG / SAI (${tf.length} câu × 1,0đ)
                </div>
                ${tf.map((q, idx) => {
                    const stem = q.question || q.context || q.prompt || '';
                    const items = Array.isArray(q.items) ? q.items : (Array.isArray(q.statements) ? q.statements : []);
                    const solText = q.explanation || q.solution || '';
                    const keySummary = items.map((it, ii) => {
                        const sid = it.id || tfLetters[ii] || String.fromCharCode(97 + ii);
                        return `${sid}) ${it.is_true ? 'Đúng' : 'Sai'}`;
                    }).join(' • ');
                    return `
                    <div class="cs-card-soft rounded-2xl p-4 sm:p-5 space-y-3">
                        <div class="flex items-start justify-between gap-2">
                            <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed whitespace-pre-line flex-1"><span class="inline-flex items-center gap-1.5 mr-2.5 align-middle relative -top-[1px]"><span class="px-2.5 py-0.5 rounded-lg font-mono text-xs font-bold shrink-0" style="background:var(--cs-green-soft);color:var(--cs-green);">Đúng/Sai ${idx + 1}</span>${renderCognitivePill(q.level, renderLevelPill, esc)}</span>${formatMath(stem)}</div>
                            ${qEditBtn('tf', idx)}
                        </div>
                        ${renderFigure(q.image, 'Hình Đúng/Sai ' + (idx + 1), resolveMediaUrl, esc)}
                        <div class="space-y-2">
                            ${items.map((it, ii) => {
                                const sid = it.id || tfLetters[ii] || String.fromCharCode(97 + ii);
                                const txt = typeof it === 'string' ? it : (it.text || it.statement || '');
                                const isTrue = typeof it === 'object' ? !!it.is_true : false;
                                const subExp = (typeof it === 'object' && it.explanation) ? it.explanation : '';
                                return `
                                <div class="cs-card rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5" style="${isSol ? (isTrue ? 'border-color:rgba(16,185,129,0.5);' : 'border-color:rgba(244,63,94,0.4);') : ''}">
                                    <div class="text-sm cs-body flex-1 leading-relaxed">
                                        <strong class="font-mono mr-1.5" style="color:var(--cs-green);">${esc(sid)})</strong>${formatMath(txt)}
                                        ${isSol && subExp ? `<div class="mt-1 text-xs cs-muted">→ ${formatMath(subExp)}</div>` : ''}
                                    </div>
                                    ${isSol
                                        ? `<span class="px-3 py-1 rounded-lg text-xs font-extrabold font-mono shrink-0" style="${isTrue ? 'background:rgba(16,185,129,0.18);color:var(--cs-green);border:1px solid rgba(16,185,129,0.45);' : 'background:rgba(244,63,94,0.14);color:#fb7185;border:1px solid rgba(244,63,94,0.4);'}">${isTrue ? '✓ ĐÚNG' : '✕ SAI'}</span>`
                                        : `<span class="px-2.5 py-1 rounded-lg text-[11px] font-mono cs-muted cs-card-soft shrink-0">Đúng / Sai</span>`}
                                </div>`;
                            }).join('')}
                        </div>
                        ${isSol ? renderSolutionBox(solText, `<span>✅ Đáp án chuẩn: <strong class="font-mono" style="color:var(--cs-green);">${esc(keySummary)}</strong></span>`, formatMath, ref('tf', idx)) : ''}
                    </div>`;
                }).join('')}
            </div>` : '';

        const shHtml = sh.length ? `
            <div class="space-y-3 pt-2">
                <div class="text-xs font-extrabold uppercase tracking-wider font-mono px-1" style="color:var(--cs-amber);">
                    PHẦN III — TRẮC NGHIỆM TRẢ LỜI NGẮN (${sh.length} câu × ${fmtNumPoint(shPt)}đ)
                </div>
                ${sh.map((q, idx) => {
                    const accArr = Array.isArray(q.accepted_answers) ? q.accepted_answers : [];
                    const ansText = q.answer != null && String(q.answer).trim() !== ''
                        ? String(q.answer).trim()
                        : (accArr.length ? accArr.join(' hoặc ') : '—');
                    const solText = q.explanation || q.solution || '';
                    return `
                    <div class="cs-card-soft rounded-2xl p-4 sm:p-5 space-y-3">
                        <div class="flex items-start justify-between gap-2">
                            <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed whitespace-pre-line flex-1"><span class="inline-flex items-center gap-1.5 mr-2.5 align-middle relative -top-[1px]"><span class="px-2.5 py-0.5 rounded-lg font-mono text-xs font-bold shrink-0" style="background:var(--cs-amber-soft);color:var(--cs-amber);">TLN ${idx + 1}</span>${renderCognitivePill(q.level, renderLevelPill, esc)}</span>${formatMath(q.question)}</div>
                            ${qEditBtn('short', idx)}
                        </div>
                        ${renderFigure(q.image, 'Hình Trả lời ngắn ' + (idx + 1), resolveMediaUrl, esc)}
                        ${isSol
                            ? renderSolutionBox(solText, `<span>✅ Đáp án số chuẩn: <strong class="px-2.5 py-0.5 rounded-md font-mono text-sm" style="background:rgba(16,185,129,0.2);color:var(--cs-green);">${esc(ansText)}</strong></span>`, formatMath, ref('short', idx))
                            : `<div class="cs-card rounded-xl px-3.5 py-2.5 text-xs font-mono cs-muted inline-flex items-center gap-2"><span>✏️ Đáp số học sinh điền:</span> <span class="tracking-widest opacity-60">....................</span></div>`}
                    </div>`;
                }).join('')}
            </div>` : '';

        body.innerHTML = `
        <div class="cs-card rounded-2xl p-5 sm:p-8 space-y-6">
            ${toolbarHtml('top')}

            <div class="space-y-2">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase font-mono" style="${isSol ? 'background:rgba(16,185,129,0.16);color:var(--cs-green);' : 'background:var(--cs-accent-soft);color:var(--cs-accent);'}">
                        ${isSol ? '📖 HƯỚNG DẪN GIẢI CHI TIẾT (GIÁO VIÊN)' : '📄 CHẾ ĐỘ XEM ĐỀ ĐẦY ĐỦ (GIÁO VIÊN)'}
                    </span>
                    <span class="px-2.5 py-1 rounded-full text-xs font-mono font-bold cs-card-soft cs-muted">
                        ${totalQ} câu • ${examMins} phút • Đầy đủ 3 phần
                    </span>
                </div>
                <h3 class="text-xl sm:text-2xl font-black cs-text font-heading">${esc(opts.heading || cfg.title || ('Bài ' + lid))}</h3>
                <p class="text-xs sm:text-sm cs-muted">
                    ${isSol
                        ? 'Hiển thị trọn vẹn 100% câu hỏi, đáp án đúng được đánh dấu nổi bật cùng lời giải chi tiết phục vụ giáo viên giảng dạy và đối chiếu.'
                        : 'Hiển thị sạch sẽ toàn bộ 3 phần của đề thi (chưa hiện đáp án và lời giải), thuận tiện để thầy/cô duyệt đề hoặc trình chiếu trên lớp.'}
                </p>
            </div>

            ${totalQ > 0 ? `${mcqHtml}${tfHtml}${shHtml}` : '<div class="p-6 text-center text-sm cs-muted cs-card-soft rounded-xl">Bộ đề này hiện chưa có câu hỏi nào.</div>'}

            ${toolbarHtml('bottom')}
        </div>`;

        body.querySelectorAll('button[data-tv-action]').forEach(btn => {
            btn.addEventListener('click', () => {
                const act = btn.getAttribute('data-tv-action');
                if (act === 'back' && typeof opts.onBack === 'function') {
                    opts.onBack();
                } else if (act === 'preview' && typeof opts.onSwitchMode === 'function') {
                    opts.onSwitchMode('preview');
                } else if (act === 'solutions' && typeof opts.onSwitchMode === 'function') {
                    opts.onSwitchMode('solutions');
                } else if (act === 'push-bank' && typeof global.pushLessonExamToBank === 'function') {
                    global.pushLessonExamToBank(lid, isHw);
                } else if (act === 'scroll-top') {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (act === 'download-sol') {
                    downloadSolutions(opts);
                } else if (act === 'edit-exam' && canEditExam) {
                    editQuestion(firstPart, 0, isSol ? 'explanation' : 'question');
                } else if (act === 'edit-solution' && canEditSol) {
                    editQuestion(firstPart, 0, 'explanation');
                }
            });
        });

        body.querySelectorAll('button[data-tv-edit-q-part]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (!canEditExam) return;
                editQuestion(btn.getAttribute('data-tv-edit-q-part'), Number(btn.getAttribute('data-tv-edit-q-idx') || 0), 'question');
            });
        });

        body.querySelectorAll('button[data-tv-edit-part]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (!canEditSol) return;
                editQuestion(btn.getAttribute('data-tv-edit-part'), Number(btn.getAttribute('data-tv-edit-idx') || 0), 'explanation');
            });
        });

        body.querySelectorAll('img').forEach(img => {
            img.setAttribute('loading', 'lazy');
            img.setAttribute('decoding', 'async');
            if (typeof global.openImgLightbox === 'function') {
                img.onclick = () => global.openImgLightbox(img.src, img.alt);
            }
        });

        if (typeof opts.typesetElement === 'function') {
            opts.typesetElement(body);
        }
    }

    async function postPushExam(apiUrl, lid, customTitle, duration, examKind, folderId, flags) {
        const fd = new FormData();
        fd.append('action', 'push_exam_to_bank');
        fd.append('lesson_id', String(lid));
        fd.append('custom_title', customTitle);
        fd.append('title', customTitle);
        fd.append('duration', String(duration || 45));
        fd.append('exam_kind', examKind || 'quiz');
        if (folderId) fd.append('folder_id', String(folderId));
        if (flags && flags.overwrite) fd.append('overwrite', '1');
        if (flags && flags.createNew) fd.append('create_new', '1');
        const res = await fetch(apiUrl, { method: 'POST', body: fd });
        const text = await res.text();
        try {
            return JSON.parse(text);
        } catch (err) {
            throw new Error('Phản hồi máy chủ không hợp lệ: ' + text.slice(0, 140));
        }
    }

    async function fetchExamFolders(baseUrl, gradeLabel, chapterHint) {
        const params = new URLSearchParams();
        params.set('action', 'list_folders');
        if (gradeLabel) {
            params.set('grade', gradeLabel);
            params.set('subject', gradeLabel);
        }
        if (chapterHint) params.set('chapter', chapterHint);
        const url = `${baseUrl}/teacher/exam_folders_api.php?${params.toString()}`;
        try {
            const res = await fetch(url, { credentials: 'same-origin' });
            const d = await res.json();
            if (d && d.success && Array.isArray(d.folders)) {
                return {
                    folders: d.folders,
                    recommendedId: d.recommended_folder_id ? Number(d.recommended_folder_id) : null
                };
            }
        } catch (e) {}
        return { folders: [], recommendedId: null };
    }

    function buildFolderOptionsHtml(folders, selectedId, rootLabel) {
        const sel = selectedId ? String(selectedId) : '';
        let html = `<option value="" ${sel === '' ? 'selected' : ''}>${defaultEsc(rootLabel || '📁 Thư mục gốc (Chưa phân loại)')}</option>`;
        (folders || []).forEach((f) => {
            const fid = String(f.id);
            const lbl = f.display_label || ('📁 ' + (f.full_path || f.name || ('Thư mục #' + fid)));
            html += `<option value="${defaultEsc(fid)}" ${sel === fid ? 'selected' : ''}>${defaultEsc(lbl)}</option>`;
        });
        return html;
    }

    async function pushExamToBank(opts) {
        const lid = Number(opts.lid || 0);
        const apiUrl = opts.apiUrl;
        const baseUrl = String(opts.baseUrl || '').replace(/\/+$/, '');
        const meta = opts.meta || {};
        const gradeLabel = opts.gradeLabel || 'Vật Lý';
        const chapterHint = opts.chapterHint || meta.category || '';
        const isHw = !!opts.isHw;
        const examKind = opts.examKind || (isHw ? 'homework' : 'quiz');
        const showToast = typeof opts.showToast === 'function' ? opts.showToast : (msg) => alert(msg);

        const defaultDuration = Math.max(5, Number(opts.defaultDuration || meta.exam_minutes || (isHw ? 30 : 50)));
        const prefixLabel = isHw ? 'BTVN Trắc nghiệm' : 'Đề kiểm tra';
        const defTitle = opts.defaultTitle
            || `${prefixLabel} — ${meta.number_label || ('Bài ' + (meta.number || lid))}: ${meta.title || ''} (${gradeLabel})`.replace(/\s+/g, ' ').trim();
        let customTitle = defTitle;
        let durationVal = defaultDuration;
        let selectedFolderId = '';

        // Tải động cây thư mục Kho đề thi & gợi ý thư mục trùng khớp môn/khối
        const folderData = await fetchExamFolders(baseUrl, gradeLabel, chapterHint);
        let foldersList = folderData.folders || [];
        let recommendedFolderId = folderData.recommendedId || null;

        if (typeof global.Swal !== 'undefined') {
            const folderOptsHtml = buildFolderOptionsHtml(foldersList, recommendedFolderId, '📁 Thư mục gốc (Chưa phân loại)');
            const parentOptsHtml = buildFolderOptionsHtml(foldersList, recommendedFolderId, '📁 Thư mục gốc (Tạo ở cấp cao nhất)');
            const recBadgeHtml = recommendedFolderId
                ? `<span id="tsPushFolderAutoTag" style="display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;background:rgba(16,185,129,0.18);color:#34d399;border:1px solid rgba(16,185,129,0.4);">✨ Gợi ý theo môn/khối</span>`
                : `<span id="tsPushFolderAutoTag" style="display:none;"></span>`;

            const ask = await global.Swal.fire({
                title: '📥 Lưu vào Kho đề thi',
                width: 560,
                html: `<div style="text-align:left;display:flex;flex-direction:column;gap:13px;margin-top:6px;">
                    <div>
                        <label for="tsPushExamTitleInp" style="display:block;font-size:12px;font-weight:700;color:#cbd5e1;margin-bottom:5px;">Tên đề thi trong Kho đề (có thể sửa lại nếu muốn):</label>
                        <input id="tsPushExamTitleInp" type="text" value="${defaultEsc(defTitle)}" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:13px;font-weight:600;box-sizing:border-box;">
                    </div>

                    <div>
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                            <label for="tsPushExamFolderSel" style="font-size:12px;font-weight:700;color:#cbd5e1;">Chọn vị trí thư mục lưu trong Kho đề:${recBadgeHtml}</label>
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;">
                            <select id="tsPushExamFolderSel" style="flex:1;min-width:0;padding:10px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:12.5px;font-weight:600;box-sizing:border-box;cursor:pointer;">
                                ${folderOptsHtml}
                            </select>
                            <button type="button" id="tsPushToggleNewFolderBtn" style="flex-shrink:0;padding:9px 11px;border-radius:10px;border:1px solid rgba(56,189,248,0.5);background:rgba(14,165,233,0.16);color:#7dd3fc;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;" title="Tạo nhanh thư mục mới ngay trong Kho đề">+ Thư mục mới</button>
                        </div>

                        <div id="tsPushNewFolderBox" style="display:none;margin-top:9px;padding:11px 12px;border-radius:12px;background:#0b1324;border:1px dashed rgba(56,189,248,0.45);">
                            <div style="font-size:11px;font-weight:800;color:#7dd3fc;margin-bottom:8px;text-transform:uppercase;letter-spacing:0.03em;">📁 Tạo thư mục mới trong Kho đề thi</div>
                            <div style="display:flex;flex-direction:column;gap:8px;">
                                <input id="tsPushNewFolderName" type="text" placeholder="Nhập tên thư mục (VD: Ôn tập Chương I - Vật lý 10)..." style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:12px;box-sizing:border-box;">
                                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                    <select id="tsPushNewFolderParent" style="flex:1;min-width:180px;padding:8px 10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#cbd5e1;font-size:11.5px;box-sizing:border-box;">
                                        ${parentOptsHtml}
                                    </select>
                                    <button type="button" id="tsPushCreateFolderBtn" style="padding:8px 12px;border-radius:8px;border:0;background:#059669;color:#ffffff;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;">✓ Tạo &amp; Chọn</button>
                                    <button type="button" id="tsPushCancelFolderBtn" style="padding:8px 10px;border-radius:8px;border:1px solid #334155;background:transparent;color:#94a3b8;font-size:11.5px;font-weight:700;cursor:pointer;">Hủy</button>
                                </div>
                                <div id="tsPushNewFolderMsg" style="font-size:11px;display:none;"></div>
                            </div>
                        </div>
                    </div>

                    <div>
                        <label for="tsPushExamDurInp" style="display:block;font-size:12px;font-weight:700;color:#cbd5e1;margin-bottom:5px;">Thời gian làm bài (phút):</label>
                        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                            <input id="tsPushExamDurInp" type="number" min="5" max="180" step="5" value="${defaultDuration}" style="width:120px;padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:13px;font-weight:700;font-family:monospace;">
                            <span style="font-size:11px;color:#94a3b8;">Sao chép trọn bộ câu hỏi, hình ảnh, công thức &amp; đáp án.</span>
                        </div>
                    </div>
                </div>`,
                showCancelButton: true,
                confirmButtonText: '📥 Chuyển vào Kho đề',
                cancelButtonText: 'Hủy',
                confirmButtonColor: '#059669',
                background: '#0f172a',
                color: '#fff',
                focusConfirm: false,
                didOpen: () => {
                    const selEl = document.getElementById('tsPushExamFolderSel');
                    const toggleBtn = document.getElementById('tsPushToggleNewFolderBtn');
                    const boxEl = document.getElementById('tsPushNewFolderBox');
                    const nameInp = document.getElementById('tsPushNewFolderName');
                    const parentSel = document.getElementById('tsPushNewFolderParent');
                    const createBtn = document.getElementById('tsPushCreateFolderBtn');
                    const cancelBtn = document.getElementById('tsPushCancelFolderBtn');
                    const msgEl = document.getElementById('tsPushNewFolderMsg');
                    const autoTag = document.getElementById('tsPushFolderAutoTag');

                    if (selEl && autoTag) {
                        selEl.addEventListener('change', () => {
                            autoTag.style.display = 'none';
                        });
                    }
                    if (toggleBtn && boxEl) {
                        toggleBtn.addEventListener('click', () => {
                            const isOpen = boxEl.style.display !== 'none';
                            boxEl.style.display = isOpen ? 'none' : 'block';
                            if (!isOpen) {
                                if (parentSel && selEl) parentSel.value = selEl.value;
                                if (msgEl) msgEl.style.display = 'none';
                                if (nameInp) { nameInp.value = ''; nameInp.focus(); }
                            }
                        });
                    }
                    if (cancelBtn && boxEl) {
                        cancelBtn.addEventListener('click', () => {
                            boxEl.style.display = 'none';
                        });
                    }
                    const doCreateFolder = async () => {
                        const fName = String(nameInp ? nameInp.value : '').trim();
                        const pId = parentSel ? parentSel.value : '';
                        if (!fName) {
                            if (msgEl) {
                                msgEl.style.display = 'block';
                                msgEl.style.color = '#fb7185';
                                msgEl.textContent = 'Vui lòng nhập tên thư mục mới!';
                            }
                            if (nameInp) nameInp.focus();
                            return;
                        }
                        if (createBtn) {
                            createBtn.disabled = true;
                            createBtn.textContent = 'Đang tạo...';
                        }
                        try {
                            const fdNew = new FormData();
                            fdNew.append('action', 'create_folder');
                            fdNew.append('name', fName);
                            if (pId) fdNew.append('parent_id', pId);
                            const rNew = await fetch(`${baseUrl}/teacher/exam_folders_api.php`, {
                                method: 'POST',
                                body: fdNew,
                                credentials: 'same-origin'
                            });
                            const dNew = await rNew.json();
                            if (dNew && dNew.success && dNew.folder) {
                                foldersList = Array.isArray(dNew.folders) ? dNew.folders : foldersList;
                                const newFid = dNew.folder.id;
                                if (selEl) selEl.innerHTML = buildFolderOptionsHtml(foldersList, newFid, '📁 Thư mục gốc (Chưa phân loại)');
                                if (parentSel) parentSel.innerHTML = buildFolderOptionsHtml(foldersList, newFid, '📁 Thư mục gốc (Tạo ở cấp cao nhất)');
                                if (autoTag) {
                                    autoTag.style.display = 'inline-block';
                                    autoTag.textContent = '✓ Đã tạo & chọn';
                                }
                                if (boxEl) boxEl.style.display = 'none';
                            } else {
                                if (msgEl) {
                                    msgEl.style.display = 'block';
                                    msgEl.style.color = '#fb7185';
                                    msgEl.textContent = (dNew && dNew.message) ? dNew.message : 'Không thể tạo thư mục.';
                                }
                            }
                        } catch (err) {
                            if (msgEl) {
                                msgEl.style.display = 'block';
                                msgEl.style.color = '#fb7185';
                                msgEl.textContent = 'Lỗi kết nối khi tạo thư mục.';
                            }
                        } finally {
                            if (createBtn) {
                                createBtn.disabled = false;
                                createBtn.textContent = '✓ Tạo & Chọn';
                            }
                        }
                    };
                    if (createBtn) createBtn.addEventListener('click', doCreateFolder);
                    if (nameInp) {
                        nameInp.addEventListener('keydown', (e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                e.stopPropagation();
                                doCreateFolder();
                            }
                        });
                    }
                },
                preConfirm: () => {
                    const tEl = document.getElementById('tsPushExamTitleInp');
                    const dEl = document.getElementById('tsPushExamDurInp');
                    const fEl = document.getElementById('tsPushExamFolderSel');
                    const tVal = String(tEl ? tEl.value : '').trim();
                    const dVal = parseInt(dEl ? dEl.value : String(defaultDuration), 10);
                    const fVal = fEl ? String(fEl.value || '').trim() : '';
                    if (!tVal) {
                        global.Swal.showValidationMessage('Vui lòng nhập tên đề thi!');
                        return false;
                    }
                    if (!dVal || dVal < 5 || dVal > 180) {
                        global.Swal.showValidationMessage('Thời gian làm bài phải từ 5 đến 180 phút!');
                        return false;
                    }
                    return { title: tVal, duration: dVal, folderId: fVal };
                }
            });
            if (!ask.isConfirmed || !ask.value) return;
            customTitle = ask.value.title;
            durationVal = ask.value.duration;
            selectedFolderId = ask.value.folderId || '';
        }

        const runWithLoading = async (flags) => {
            if (typeof global.Swal !== 'undefined') {
                global.Swal.fire({
                    title: 'Đang lưu đề vào Kho đề...',
                    text: 'Đang đồng bộ câu hỏi, hình ảnh, công thức, đáp án và vị trí thư mục lưu trữ.',
                    allowOutsideClick: false,
                    allowEscapeKey: false,
                    background: '#0f172a',
                    color: '#fff',
                    didOpen: () => global.Swal.showLoading()
                });
            }
            return postPushExam(apiUrl, lid, customTitle, durationVal, examKind, selectedFolderId, flags);
        };

        try {
            let d = await runWithLoading({});
            if (d && d.duplicate && typeof global.Swal !== 'undefined') {
                const dupChoice = await global.Swal.fire({
                    icon: 'question',
                    title: 'Đề đã có trong Kho đề định kỳ',
                    text: d.message || `Đề "${d.existing_title || customTitle}" đã tồn tại. Thầy/Cô muốn xử lý thế nào?`,
                    showDenyButton: true,
                    showCancelButton: true,
                    confirmButtonText: '🔄 Cập nhật đè bản cũ',
                    denyButtonText: '➕ Lưu thành bản mới',
                    cancelButtonText: 'Hủy',
                    confirmButtonColor: '#059669',
                    denyButtonColor: '#0284c7',
                    background: '#0f172a',
                    color: '#fff'
                });
                if (dupChoice.isConfirmed) {
                    d = await runWithLoading({ overwrite: true });
                } else if (dupChoice.isDenied) {
                    d = await runWithLoading({ createNew: true });
                } else {
                    return;
                }
            }

            if (d && d.success) {
                if (typeof global.Swal !== 'undefined') {
                    const bankUrl = d.redirect_url ? (baseUrl + '/' + String(d.redirect_url).replace(/^\/+/, '')) : (baseUrl + '/teacher/manage_exams.php');
                    const listUrl = d.folder_url ? (baseUrl + '/' + String(d.folder_url).replace(/^\/+/, '')) : (baseUrl + '/teacher/manage_exams.php');
                    const folderInfoHtml = d.folder_name ? `<p style="margin-top:6px;font-size:12px;color:#7dd3fc;">📁 Thư mục lưu trữ: <strong>${defaultEsc(d.folder_name)}</strong></p>` : '';
                    const go = await global.Swal.fire({
                        icon: 'success',
                        title: d.updated ? 'Đã cập nhật đề trong Kho đề!' : 'Đã chuyển vào Kho đề thành công!',
                        html: `<div style="font-size:14px;line-height:1.6;color:#cbd5e1;">
                            <p>${defaultEsc(d.message)}</p>
                            ${folderInfoHtml}
                            <p style="margin-top:6px;font-size:12px;color:#94a3b8;">Đã lưu đủ <strong>${Number(d.questions_count || 0)} câu hỏi</strong>, bảng đáp án và <strong>${Number(d.explanations_count || 0)} lời giải chi tiết</strong>.</p>
                        </div>`,
                        showDenyButton: true,
                        showCancelButton: true,
                        confirmButtonText: '📂 Mở đề & Giao bài →',
                        denyButtonText: '📁 Mở thư mục Kho đề',
                        cancelButtonText: 'Ở lại trang học',
                        confirmButtonColor: '#0284c7',
                        denyButtonColor: '#059669',
                        background: '#0f172a',
                        color: '#fff'
                    });
                    if (go.isConfirmed) {
                        window.open(bankUrl, '_blank');
                    } else if (go.isDenied) {
                        window.open(listUrl, '_blank');
                    }
                } else {
                    showToast(d.message, 'success');
                }
            } else {
                const errMsg = (d && d.message) ? d.message : 'Không chuyển được đề vào Kho.';
                if (typeof global.Swal !== 'undefined') {
                    await global.Swal.fire({
                        icon: 'error',
                        title: 'Chưa chuyển được đề',
                        text: errMsg,
                        background: '#0f172a',
                        color: '#fff'
                    });
                } else {
                    showToast(errMsg, 'error');
                }
            }
        } catch (e) {
            const netErr = e && e.message ? e.message : 'Lỗi kết nối khi chuyển đề.';
            if (typeof global.Swal !== 'undefined') {
                await global.Swal.fire({
                    icon: 'error',
                    title: 'Lỗi kết nối',
                    text: netErr,
                    background: '#0f172a',
                    color: '#fff'
                });
            } else {
                showToast(netErr, 'error');
            }
        }
    }

    // =====================================================================
    // TẢI LỜI GIẢI (PDF/IN) ĐỂ GIÁO VIÊN PHÁT CHO HỌC SINH
    // Mở 1 cửa sổ tài liệu A4 nền trắng, render công thức bằng MathJax,
    // rồi bật hộp thoại In → chọn "Lưu dưới dạng PDF".
    // =====================================================================
    function detectGradeLabel(opts) {
        if (opts && opts.gradeLabel) return opts.gradeLabel;
        const p = String((global.location && global.location.pathname) || '');
        const m = p.match(/vatly(10|11|12)/i);
        return m ? ('Vật Lý ' + m[1]) : 'Vật Lý';
    }

    function buildSolutionDocHtml(opts) {
        const cfg = opts.cfg || {};
        const esc = typeof opts.esc === 'function' ? opts.esc : defaultEsc;
        const resolveMediaUrl = typeof opts.resolveMediaUrl === 'function' ? opts.resolveMediaUrl : (u) => u;
        const mcq = Array.isArray(cfg.mcq_questions) ? cfg.mcq_questions : [];
        const tf = Array.isArray(cfg.true_false_questions) ? cfg.true_false_questions : [];
        const sh = Array.isArray(cfg.short_answer_questions) ? cfg.short_answer_questions : [];
        const letters = ['A', 'B', 'C', 'D'];
        const tfLetters = ['a', 'b', 'c', 'd'];
        const mcqPt = Number(cfg.mcq_points_per_question ?? 0.25);
        const shPt = Number(cfg.short_points_per_question ?? (sh.length === 6 ? 0.25 : 0.5));
        const examMins = Number(cfg.time_limit_minutes || 50);
        const heading = opts.heading || cfg.title || 'Đề kiểm tra';
        const gradeLabel = detectGradeLabel(opts);
        const raw = (v) => String(v == null ? '' : v);
        const fig = (img, alt) => (img && String(img).trim())
            ? `<div class="fig"><img src="${esc(resolveMediaUrl(img))}" alt="${esc(alt)}"></div>` : '';
        const solBlock = (txt, prefixHtml) => {
            const t = raw(txt).trim();
            return `<div class="sol">${prefixHtml || ''}<b>Lời giải:</b> ${t ? `<span class="sol-body">${t}</span>` : '<i class="muted">(Đang cập nhật)</i>'}</div>`;
        };
        const optGridClass = (optsArr) => {
            const plain = (s) => raw(s).replace(/<[^>]+>/g, '').trim();
            if (optsArr.some((o) => /<img|<br/i.test(raw(o)))) return 'opts cols-2';
            const maxLen = optsArr.reduce((m, o) => Math.max(m, plain(o).length), 0);
            if (optsArr.length <= 4 && maxLen <= 18) return 'opts cols-4';
            if (maxLen > 58) return 'opts cols-1';
            return 'opts cols-2';
        };
        const shAns = (q) => {
            const acc = Array.isArray(q.accepted_answers) ? q.accepted_answers : [];
            const a = (q.answer != null && String(q.answer).trim() !== '') ? String(q.answer).trim() : (acc.length ? acc.join(' | ') : '—');
            return a + (q.unit ? ' ' + q.unit : '');
        };
        const tfItems = (q) => Array.isArray(q.items) ? q.items : (Array.isArray(q.statements) ? q.statements : []);

        // ---- Bảng đáp án nhanh ----
        const keyRows = [];
        if (mcq.length) {
            const cells = mcq.map((q, i) => `<td><div class="kn">${i + 1}</div><div class="ka">${letters[Number(q.correct ?? 0)] || '?'}</div></td>`);
            for (let i = 0; i < cells.length; i += 15) {
                keyRows.push(`<table class="key"><tr>${cells.slice(i, i + 15).join('')}</tr></table>`);
            }
        }
        const tfKey = tf.length ? `<table class="key-list"><tr>${tf.map((q, i) => `<td><b>Câu ${i + 1}:</b> ${tfItems(q).map((it, ii) => `${esc(it.id || tfLetters[ii])}) ${it.is_true ? 'Đ' : 'S'}`).join(' &nbsp; ')}</td>`).join('')}</tr></table>` : '';
        const shKey = sh.length ? `<table class="key-list"><tr>${sh.map((q, i) => `<td><b>Câu ${i + 1}:</b> ${esc(shAns(q))}</td>`).join('')}</tr></table>` : '';

        const mcqHtml = mcq.length ? `
            <h2>PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN <span class="pt">(${mcq.length} câu × ${fmtNumPoint(mcqPt)}đ)</span></h2>
            ${mcq.map((q, idx) => {
                const ci = Number(q.correct ?? 0);
                const optsArr = Array.isArray(q.options) ? q.options : [];
                return `<div class="q">
                    <div class="stem q-part"><b>Câu ${idx + 1}.</b> ${raw(q.question)}</div>
                    <div class="q-part">${fig(q.image, 'Hình câu ' + (idx + 1))}</div>
                    <div class="${optGridClass(optsArr)} q-part">${optsArr.map((o, oi) => `<div class="opt ${oi === ci ? 'right' : ''}"><b>${letters[oi] || oi}.</b> ${raw(o)}</div>`).join('')}</div>
                    ${solBlock(q.explanation || q.solution, `<span class="only-no-q"><b>Câu ${idx + 1}.</b> </span><span class="ans-tag">Đáp án: <b>${letters[ci] || '?'}</b>.</span> `)}
                </div>`;
            }).join('')}` : '';

        const tfHtml = tf.length ? `
            <h2>PHẦN II. TRẮC NGHIỆM ĐÚNG / SAI <span class="pt">(${tf.length} câu)</span></h2>
            ${tf.map((q, idx) => {
                const items = tfItems(q);
                const subNotes = items.map((it, ii) => {
                    const exp = (typeof it === 'object' && it.explanation) ? String(it.explanation).trim() : '';
                    return exp ? `<div><b>${esc(it.id || tfLetters[ii])})</b> ${raw(exp)}</div>` : '';
                }).filter(Boolean).join('');
                return `<div class="q">
                    <div class="stem q-part"><b>Câu ${idx + 1}.</b> ${raw(q.question || q.context || q.prompt)}</div>
                    <div class="stem only-no-q"><b>Câu ${idx + 1}.</b></div>
                    <div class="q-part">${fig(q.image, 'Hình Đúng/Sai ' + (idx + 1))}</div>
                    <table class="tf"><tr><th style="width:34px">Ý</th><th class="q-part">Mệnh đề</th><th style="width:54px">Đ/S</th></tr>
                    ${items.map((it, ii) => {
                        const txt = typeof it === 'string' ? it : (it.text || it.statement || '');
                        const isT = typeof it === 'object' && !!it.is_true;
                        const sub = (typeof it === 'object' && it.explanation) ? `<div class="sub">→ ${raw(it.explanation)}</div>` : '';
                        return `<tr><td class="c"><b>${esc(it.id || tfLetters[ii])})</b></td><td class="q-part">${raw(txt)}${sub}</td><td class="c"><b>${isT ? 'Đúng' : 'Sai'}</b></td></tr>`;
                    }).join('')}</table>
                    ${subNotes ? `<div class="only-no-q sub-notes">${subNotes}</div>` : ''}
                    ${solBlock(q.explanation || q.solution, '')}
                </div>`;
            }).join('')}` : '';

        const shHtml = sh.length ? `
            <h2>PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN <span class="pt">(${sh.length} câu × ${fmtNumPoint(shPt)}đ)</span></h2>
            ${sh.map((q, idx) => `<div class="q">
                <div class="stem q-part"><b>Câu ${idx + 1}.</b> ${raw(q.question)}</div>
                <div class="q-part">${fig(q.image, 'Hình trả lời ngắn ' + (idx + 1))}</div>
                ${solBlock(q.explanation || q.solution, `<span class="only-no-q"><b>Câu ${idx + 1}.</b> </span><span class="ans-tag">Đáp số: <b>${esc(shAns(q))}</b>.</span> `)}
            </div>`).join('')}` : '';

        const docTitle = 'Huong dan giai - ' + String(heading).replace(/[\\/:*?"<>|]+/g, ' ').trim();
        return `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8">
<base href="${esc(global.location.href)}">
<title>${esc(docTitle)}</title>
<style>
    @page { size: A4; margin: 10mm 11mm; }
    * { box-sizing: border-box; }
    :root { --fs: 10.8pt; --lh: 1.38; --qg: 7px; --sp: 4px; --figh: 42mm; }
    body { font-family: "Times New Roman", Times, serif; font-size: var(--fs); color: #000; background: #e5e7eb; margin: 0; line-height: var(--lh); }
    .page { background: #fff; width: 210mm; margin: 64px auto 24px; padding: 10mm 11mm; box-shadow: 0 2px 12px rgba(0,0,0,.15); }
    .bar { position: fixed; top: 0; left: 0; right: 0; z-index: 9; background: #0f172a; color: #fff; padding: 8px 14px; display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; font: 600 13px/1.3 Arial, sans-serif; }
    .bar button { background: #10b981; color: #fff; border: 0; border-radius: 8px; padding: 7px 13px; font: 700 13px Arial, sans-serif; cursor: pointer; }
    .bar button.close-btn { background: #334155; }
    .bar label { display: inline-flex; gap: 5px; align-items: center; cursor: pointer; }
    .bar select { background: #1e293b; color: #fff; border: 1px solid #475569; border-radius: 6px; padding: 4px 7px; font: 600 12.5px Arial, sans-serif; cursor: pointer; }
    .bar .st { color: #fbbf24; font-weight: 600; margin-left: auto; font-size: 12px; }
    .hdr { text-align: center; border-bottom: 1.5px solid #000; padding-bottom: 5px; margin-bottom: 8px; }
    .hdr .brand { font-size: 9.5pt; font-weight: bold; letter-spacing: .5px; text-transform: uppercase; }
    .hdr .contact { font-size: 9pt; color: #1e293b; margin: 1px 0 2px; }
    .hdr h1 { font-size: 13.5pt; margin: 2px 0 2px; text-transform: uppercase; }
    .hdr .m { font-size: 9.5pt; font-style: italic; }
    h2 { font-size: 10.8pt; margin: 9px 0 5px; padding: 2.5px 7px; background: #f1f5f9; border-left: 3px solid #000; break-after: avoid; page-break-after: avoid; }
    h2 .pt { font-weight: normal; font-style: italic; font-size: 9.5pt; }
    .k-lbl { font-size: 9.5pt; font-weight: bold; margin: 3px 0 2px; }
    .q { margin: 0 0 var(--qg); padding-bottom: calc(var(--qg) - 1px); border-bottom: 1px dashed #ccc; }
    .stem { white-space: pre-line; break-after: avoid; page-break-after: avoid; }
    .opts { display: grid; gap: 1.5px 12px; margin: 2px 0 3px 10px; }
    .opts.cols-4 { grid-template-columns: repeat(4, 1fr); }
    .opts.cols-2 { grid-template-columns: 1fr 1fr; }
    .opts.cols-1 { grid-template-columns: 1fr; }
    .opt.right { font-weight: bold; text-decoration: underline; }
    .sol { margin-top: 3px; padding: var(--sp) 8px; border-left: 2.5px solid #475569; background: #f8fafc; font-size: .96em; }
    .ans-tag { margin-right: 4px; }
    .sol-body { white-space: pre-line; }
    .sub { font-size: .92em; font-style: italic; margin-top: 1px; }
    .sub-notes { margin: 2px 0; font-size: .95em; }
    .muted { color: #666; }
    .fig { text-align: center; margin: 4px 0; break-inside: avoid; page-break-inside: avoid; }
    .fig img, .q img { max-width: 100%; max-height: var(--figh); }
    table { border-collapse: collapse; }
    table.key { width: 100%; margin-bottom: 4px; table-layout: fixed; break-inside: avoid; page-break-inside: avoid; }
    table.key td { border: 1px solid #000; text-align: center; padding: 1.5px 2px; font-size: 9.5pt; }
    table.key .kn { font-size: 8.5pt; border-bottom: 1px solid #999; background: #f8fafc; }
    table.key .ka { font-weight: bold; }
    table.key-list { width: 100%; margin-bottom: 4px; font-size: 9.5pt; }
    table.key-list tr { display: flex; flex-wrap: wrap; }
    table.key-list td { border: 1px solid #000; padding: 2px 6px; flex: 1 1 48%; }
    table.tf { width: 100%; margin: 3px 0; font-size: .96em; }
    table.tf th, table.tf td { border: 1px solid #000; padding: 2.5px 5px; vertical-align: top; }
    table.tf tr { break-inside: avoid; page-break-inside: avoid; }
    table.tf td.c { text-align: center; }
    .only-no-q { display: none; }
    body.no-q .q-part { display: none; }
    body.no-q .only-no-q { display: inline; }
    body.no-q div.only-no-q { display: block; }
    body.cols2 #contentFlow { column-count: 2; column-gap: 7mm; column-rule: 1px dotted #cbd5e1; }
    body.cols2 #contentFlow h2 { column-span: all; }
    body.cols2 .opts.cols-4 { grid-template-columns: 1fr 1fr; }
    body.cols2 .fig img, body.cols2 .q img { max-height: 28mm; }
    .ft { margin-top: 8px; text-align: center; font-size: 9.5pt; font-style: italic; }
    #a4Ruler { position: absolute; left: -9999px; top: 0; width: 1px; height: 277mm; visibility: hidden; pointer-events: none; }
    @media print {
        body { background: #fff; }
        .bar, #a4Ruler { display: none; }
        .page { width: auto; margin: 0; padding: 0; box-shadow: none; }
    }
</style>
<script>
    window.MathJax = {
        loader: { load: ['[tex]/mhchem'] },
        tex: { packages: { '[+]': ['mhchem'] }, inlineMath: [['$', '$'], ['\\\\(', '\\\\)']], displayMath: [['$$', '$$'], ['\\\\[', '\\\\]']], processEscapes: true, processEnvironments: true },
        svg: { fontCache: 'global' },
        startup: { pageReady: function () { return MathJax.startup.defaultPageReady().then(function () { window.__docReady(); }); } }
    };
    window.__applyStylePreset = function (p) {
        var r = document.documentElement.style;
        r.setProperty('--fs', p.fs + 'pt');
        r.setProperty('--lh', String(p.lh));
        r.setProperty('--qg', p.qg + 'px');
        r.setProperty('--sp', p.sp + 'px');
        r.setProperty('--figh', p.figh + 'mm');
        document.body.classList.toggle('cols2', !!p.cols2);
        var c2 = document.getElementById('chkCols2');
        if (c2) c2.checked = !!p.cols2;
        var fsSel = document.getElementById('selFs');
        if (fsSel) fsSel.value = String(p.fs);
    };
    window.__fitPages = function (target) {
        var inner = document.getElementById('docInner');
        var ruler = document.getElementById('a4Ruler');
        var st = document.getElementById('st');
        if (!inner) return;
        var onePage = (ruler && ruler.offsetHeight) ? ruler.offsetHeight : 1047;
        var n = parseInt(target, 10);
        if (!n || n <= 0) {
            var est0 = Math.max(1, Math.ceil(inner.offsetHeight / (onePage * 0.94)));
            if (st) st.textContent = '✓ Ước tính ~' + est0 + ' trang A4';
            return;
        }
        var maxSafe = (n - 0.24) * onePage;
        var presets = [
            { fs: 12.0, lh: 1.48, qg: 11, sp: 6, figh: 52, cols2: false },
            { fs: 11.6, lh: 1.45, qg: 10, sp: 5.5, figh: 48, cols2: false },
            { fs: 11.2, lh: 1.42, qg: 9, sp: 5, figh: 46, cols2: false },
            { fs: 10.8, lh: 1.40, qg: 8, sp: 4.5, figh: 44, cols2: false },
            { fs: 10.5, lh: 1.36, qg: 7, sp: 4, figh: 42, cols2: false },
            { fs: 10.2, lh: 1.33, qg: 6, sp: 3.5, figh: 38, cols2: false },
            { fs: 9.8,  lh: 1.30, qg: 5, sp: 3, figh: 35, cols2: false },
            { fs: 9.4,  lh: 1.26, qg: 4, sp: 2.5, figh: 32, cols2: false },
            { fs: 9.0,  lh: 1.22, qg: 3, sp: 2, figh: 28, cols2: false },
            { fs: 9.8,  lh: 1.28, qg: 4, sp: 2.5, figh: 28, cols2: true },
            { fs: 9.2,  lh: 1.24, qg: 3, sp: 2, figh: 24, cols2: true },
            { fs: 8.6,  lh: 1.20, qg: 2, sp: 2, figh: 22, cols2: true }
        ];
        var chosen = presets[presets.length - 1];
        for (var i = 0; i < presets.length; i++) {
            window.__applyStylePreset(presets[i]);
            if (inner.offsetHeight <= maxSafe) { chosen = presets[i]; break; }
        }
        window.__applyStylePreset(chosen);
        var actualEst = Math.max(1, Math.min(n, Math.ceil(inner.offsetHeight / (onePage * 0.94))));
        if (st) st.textContent = '✓ Đã căn đẹp ' + actualEst + ' trang A4 (' + chosen.fs + 'pt' + (chosen.cols2 ? ', 2 cột' : '') + ')';
    };
    window.__onManualStyle = function () {
        var fitSel = document.getElementById('selFit');
        if (fitSel) fitSel.value = '0';
        var fsSel = document.getElementById('selFs');
        var c2 = document.getElementById('chkCols2');
        var fs = parseFloat(fsSel ? fsSel.value : '10.8') || 10.8;
        var r = document.documentElement.style;
        r.setProperty('--fs', fs + 'pt');
        r.setProperty('--lh', fs >= 11.5 ? '1.44' : (fs >= 10.5 ? '1.38' : '1.28'));
        r.setProperty('--qg', fs >= 11 ? '8px' : '5px');
        r.setProperty('--sp', fs >= 11 ? '5px' : '3px');
        document.body.classList.toggle('cols2', !!(c2 && c2.checked));
        window.__fitPages('0');
    };
    window.__onContentToggle = function () {
        var fitSel = document.getElementById('selFit');
        window.__fitPages(fitSel ? fitSel.value : '4');
    };
    window.__docReady = function () {
        if (window.__docReadyDone) return;
        window.__docReadyDone = true;
        var imgs = Array.prototype.slice.call(document.images);
        Promise.all(imgs.map(function (im) { return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; }); })).then(function () {
            var fitSel = document.getElementById('selFit');
            window.__fitPages(fitSel ? fitSel.value : '4');
            if (!window.__printedOnce) { window.__printedOnce = true; setTimeout(function () { window.print(); }, 250); }
        });
    };
    setTimeout(function () { if (!window.__docReadyDone) window.__docReady(); }, 5000);
<\/script>
<script async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js" onerror="window.__docReady()"><\/script>
</head>
<body>
<div id="a4Ruler" aria-hidden="true"></div>
<div class="bar">
    <button type="button" onclick="window.print()">🖨️ In / Lưu PDF</button>
    <label>Căn trang:
        <select id="selFit" onchange="window.__fitPages(this.value)">
            <option value="4" selected>Đẹp trên 4 trang (2 tờ)</option>
            <option value="3">Gọn 3 trang</option>
            <option value="2">Siêu gọn 2 trang</option>
            <option value="0">Tùy chỉnh tay</option>
        </select>
    </label>
    <label><input type="checkbox" checked onchange="document.body.classList.toggle('no-q', !this.checked); window.__onContentToggle();"> Kèm đề bài</label>
    <label><input type="checkbox" checked onchange="document.getElementById('keyBox').style.display = this.checked ? '' : 'none'; window.__onContentToggle();"> Kèm bảng đáp án</label>
    <label><input type="checkbox" id="chkCols2" onchange="window.__onManualStyle()"> Chia 2 cột</label>
    <label>Cỡ chữ:
        <select id="selFs" onchange="window.__onManualStyle()">
            <option value="8.6">8.6pt</option>
            <option value="9">9pt</option>
            <option value="9.4">9.4pt</option>
            <option value="9.8">9.8pt</option>
            <option value="10.2">10.2pt</option>
            <option value="10.5">10.5pt</option>
            <option value="10.8" selected>10.8pt</option>
            <option value="11.2">11.2pt</option>
            <option value="11.6">11.6pt</option>
            <option value="12">12pt</option>
        </select>
    </label>
    <button type="button" class="close-btn" onclick="window.close()">✕ Đóng</button>
    <span class="st" id="st">⏳ Đang căn trang &amp; dựng công thức...</span>
</div>
<div class="page">
    <div id="docInner">
        <div class="hdr">
            <div class="brand">TEENSCHOOLS — ${esc(gradeLabel)}</div>
            <div class="contact">teenschools.edu.vn • 415 Nguyễn Phước Nguyên - 0905 89 39 59</div>
            <h1>Đáp án &amp; Hướng dẫn giải: ${esc(heading)}</h1>
            <div class="m">${mcq.length + tf.length + sh.length} câu • Thời gian ${examMins} phút</div>
        </div>
        <div id="keyBox">
            <h2>BẢNG ĐÁP ÁN</h2>
            ${mcq.length ? `<div class="k-lbl">Phần I</div>${keyRows.join('')}` : ''}
            ${tf.length ? `<div class="k-lbl">Phần II</div>${tfKey}` : ''}
            ${sh.length ? `<div class="k-lbl">Phần III</div>${shKey}` : ''}
        </div>
        <div id="contentFlow">${mcqHtml}${tfHtml}${shHtml}</div>
        <div class="ft">— Hết —</div>
    </div>
</div>
</body></html>`;
    }

    function downloadSolutions(opts) {
        const cfg = opts.cfg || {};
        const total = (cfg.mcq_questions || []).length + (cfg.true_false_questions || []).length + (cfg.short_answer_questions || []).length;
        const notify = typeof opts.showToast === 'function' ? opts.showToast : (m) => alert(m);
        if (!total) { notify('Bộ đề này chưa có câu hỏi để tải hướng dẫn giải.', 'warn'); return; }
        const w = global.open('', '_blank');
        if (!w) { notify('Trình duyệt đã chặn cửa sổ mới. Hãy cho phép pop-up rồi bấm lại "Tải hướng dẫn giải".', 'warn'); return; }
        w.document.open();
        w.document.write(buildSolutionDocHtml(opts));
        w.document.close();
    }

    global.TsVatlyTeacherExamTools = {
        renderExamView: renderExamView,
        pushExamToBank: pushExamToBank,
        downloadSolutions: downloadSolutions
    };
})(window);
