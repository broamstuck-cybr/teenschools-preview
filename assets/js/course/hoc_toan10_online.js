
(function () {
    'use strict';

    const BASE_URL = location.origin;
    const API_URL = BASE_URL + '/api_toan10_lesson.php';
    const IS_TEACHER = __TSD_hoc_toan10_online[1];
    const IS_TRIAL_ONLY = __TSD_hoc_toan10_online[2];
    const INIT_TRIAL_IDS = __TSD_hoc_toan10_online[3];
    const IS_STRICT_ADMIN = __TSD_hoc_toan10_online[4];
    const CAN_EDIT = __TSD_hoc_toan10_online[5];
    const TOTAL_LESSONS = __TSD_hoc_toan10_online[6];
    const ORDERED_LESSON_IDS = __TSD_hoc_toan10_online[7];
    const CHAPTERS = __TSD_hoc_toan10_online[8];
    const LESSON_META = __TSD_hoc_toan10_online[9];
    const INIT_VIEW = __TSD_hoc_toan10_online[10];
    const INIT_LESSON = __TSD_hoc_toan10_online[11];
    const INIT_STEP = __TSD_hoc_toan10_online[12];

    const STEP_DEFS = [
        { key: 'theory',     roman: 'I',   num: 1, icon: '📖', label: 'I. Lý thuyết',            full: 'I. Lý thuyết trọng tâm',                  est: 'Mục 1, 2, 3...' },
        { key: 'methods',    roman: 'II',  num: 2, icon: '📐', label: 'II. Phương pháp giải',    full: 'II. Phương pháp giải bài tập',            est: 'Dạng toán & Ví dụ' },
        { key: 'assessment', roman: 'III', num: 3, icon: '📝', label: 'III. Kiểm tra bài học',   full: 'III. Kiểm tra kết thúc bài học',          est: 'Tự luận + 22 câu TN', graded: true },
        { key: 'homework',   roman: 'IV',  num: 4, icon: '🏠', label: 'IV. Bài tập về nhà',      full: 'IV. Bài tập về nhà',                      est: '3 Tự luận + 22 câu TN', bonus: true }
    ];

    const state = {
        view: INIT_VIEW,
        homeFilter: 'all',
        expandedChapters: {},
        expandedHomeLessons: {},
        railExpandedChapters: {},
        activeLessonId: INIT_LESSON || (ORDERED_LESSON_IDS[0] || 1),
        activeStep: INIT_STEP || 'theory',
        activeAssessMode: 'essay',   // 'essay' | 'exam'
        activeEssayIdx: 1,
        activeHwMode: 'essay',       // 'essay' | 'exam'
        activeHwEssayIdx: 1,
        progress: {},
        unlockedLessons: IS_TEACHER ? ORDERED_LESSON_IDS.slice() : (IS_TRIAL_ONLY ? INIT_TRIAL_IDS.slice() : Array.from(new Set([1].concat(INIT_TRIAL_IDS)))),
        passScores: {},
        defaultPassScore: 7.5,
        totalCheckpoint: 0,
        resume: { lesson_id: ORDERED_LESSON_IDS[0] || 1, step: 'theory' },
        lessonCache: {},
        submissionsCache: {},
        draftImages: {},
        quizActive: false,
        quizIsHw: false,
        quizAnswers: { mcq: {}, tf: {}, short: {} },
        quizRemainSec: 45 * 60,
        quizTimerId: null,
        quizTabSwitches: 0,
        quizResult: null
    };

    if (CHAPTERS.length > 0) {
        state.expandedChapters[CHAPTERS[0].title] = true;
        state.railExpandedChapters[CHAPTERS[0].title] = true;
    }

    function esc(s) {
        return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function formatMathText(raw) {
        if (!raw) return '';
        return String(raw);
    }

    function resolveMediaUrl(src) {
        if (!src) return '';
        if (/^(https?:|data:|\/)/i.test(src)) return src;
        return BASE_URL + '/' + src.replace(/^\/+/, '');
    }

    let _toastTimer = null;
    function showToast(msg, type = 'info') {
        const el = document.getElementById('csToast');
        if (!el) return;
        const bgMap = { success: '#059669', error: '#dc2626', warn: '#d97706', info: '#0284c7' };
        el.style.background = bgMap[type] || bgMap.info;
        el.textContent = msg;
        el.classList.remove('hidden');
        clearTimeout(_toastTimer);
        _toastTimer = setTimeout(() => el.classList.add('hidden'), 3800);
    }

    function typesetElement(el) {
        if (!el) return;
        if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
            window.MathJax.typesetPromise([el]).catch(() => {});
        } else {
            setTimeout(() => {
                if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
                    window.MathJax.typesetPromise([el]).catch(() => {});
                }
            }, 350);
        }
    }

    function getPassScore(lid) {
        return state.passScores[lid] !== undefined ? Number(state.passScores[lid]) : state.defaultPassScore;
    }
    window.__tsCourseData = {
        courseTitle: 'Toán 10', CHAPTERS, LESSON_META, getLessonProgress, isUnlocked, getStepsForLesson: () => STEP_DEFS,
        get resumeId() { return state.resume.lesson_id; },
        preview: true,
        openLesson: (id, step) => isUnlocked(id) ? window.openLesson(id, step) : previewTopic(id, step)
    };

    // The offline snapshot has a syllabus and ungraded self-checks, but no
    // lesson payloads for locked topics. Never submit or mark these complete.
    function previewTopic(id, step) {
        const topic = LESSON_META[id];
        state.activeLessonId = id;
        state.railExpandedChapters[topic.category] = true;
        renderLearnerChrome();
        document.getElementById('learnerStepper').replaceChildren();
        const body = document.getElementById('learnerStepBody');
        body.innerHTML = `<article class="cs-card p-5 rounded-2xl"><h3>Ôn tập · ${esc(topic.title)}</h3>
            <p>${esc(topic.subtitle)}</p></article><div id="tsQuickCheck"></div>
            <div data-zen-done><button class="ts-zen-btn" onclick="showCourseHome()">Về lộ trình</button></div>`;
        if (step === 'check') body.querySelector('article').remove();
        document.getElementById('viewCourseHome').classList.add('hidden');
        document.getElementById('viewLearner').classList.remove('hidden');
        const url = new URL(location.href);
        url.searchParams.set('bai', id);
        history.replaceState({}, '', url);
        window.TSQuickCheck.mount(body.querySelector("#tsQuickCheck"), { course: 'toan10', lessonId: id, typeset: typesetElement });
        scrollToCourseTop();
    };

    function isUnlocked(lid) {
        return IS_TEACHER || INIT_TRIAL_IDS.includes(Number(lid)) || state.unlockedLessons.includes(Number(lid));
    }
    function getLessonProgress(lid) {
        return state.progress[lid] || { is_completed: 0, exam_score: null, exam_attempts: 0, homework_exam_score: null, steps: {}, steps_done_count: 0 };
    }
    function getPrevLessonId(lid) {
        const i = ORDERED_LESSON_IDS.indexOf(Number(lid));
        return i > 0 ? ORDERED_LESSON_IDS[i - 1] : null;
    }
    function getNextLessonId(lid) {
        const i = ORDERED_LESSON_IDS.indexOf(Number(lid));
        return (i >= 0 && i + 1 < ORDERED_LESSON_IDS.length) ? ORDERED_LESSON_IDS[i + 1] : null;
    }
    function lessonShortCode(lid) {
        const m = LESSON_META[lid];
        return m ? (m.number_label || ('Bài ' + m.number)) : ('Bài ' + lid);
    }

    function renderLevelPill(level) {
        const lv = String(level || '');
        if (lv === 'Nhận biết') {
            return `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold" style="background:var(--cs-green-soft);color:var(--cs-green);">Nhận biết</span>`;
        }
        if (lv === 'Vận dụng' || lv === 'Vận dụng cao') {
            return `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold" style="background:var(--cs-amber-soft);color:var(--cs-amber);">${esc(lv)}</span>`;
        }
        return `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold" style="background:var(--cs-accent-soft);color:var(--cs-accent);">${esc(lv || 'Thông hiểu')}</span>`;
    }

    async function loadProgress() {
        try {
            const res = await fetch(`${API_URL}?action=get_progress`);
            const d = await res.json();
            if (d.success) {
                state.progress = d.progress || {};
                state.unlockedLessons = (d.unlocked_lessons || [1]).map(Number);
                state.passScores = d.pass_scores || {};
                state.defaultPassScore = Number(d.default_pass_score || 7.5);
                state.totalCheckpoint = Number(d.total_checkpoint || 0);
                if (d.resume && d.resume.lesson_id) state.resume = d.resume;
            }
        } catch (e) {}
    }

    // =========================================================================
    // COURSE HOME RENDERING
    // =========================================================================
    function renderCourseHome() {
        let doneLessons = 0, doneSteps = 0;
        ORDERED_LESSON_IDS.forEach(lid => {
            const pr = getLessonProgress(lid);
            if (pr.is_completed) doneLessons++;
            doneSteps += Number(pr.steps_done_count || 0);
        });
        const totalStepsAll = Math.max(1, TOTAL_LESSONS * 4);
        const pct = TOTAL_LESSONS > 0 ? Math.round(doneLessons * 100 / TOTAL_LESSONS) : 0;

        const circ = 263.89;
        const circleEl = document.getElementById('heroProgressCircle');
        if (circleEl) circleEl.style.strokeDashoffset = String(circ - (circ * pct / 100));
        document.getElementById('heroPercentText').textContent = pct + '%';
        document.getElementById('heroLessonsDone').textContent = `${doneLessons}/${TOTAL_LESSONS}`;
        document.getElementById('heroStepsDone').textContent = `${doneSteps}/${totalStepsAll}`;
        document.getElementById('heroCheckpoint').textContent = `${state.totalCheckpoint}/${TOTAL_LESSONS * 10}`;

        const rLid = state.resume.lesson_id || (ORDERED_LESSON_IDS[0] || 1);
        const rStep = state.resume.step || 'theory';
        const rMeta = LESSON_META[rLid] || { number: 1, title: 'Mệnh đề' };
        const stepDef = STEP_DEFS.find(s => s.key === rStep) || STEP_DEFS[0];
        const rProg = getLessonProgress(rLid);

        document.getElementById('resumeLessonTitle').textContent = `Bài ${rMeta.number}: ${rMeta.title}`;
        document.getElementById('resumeStepText').textContent = `Phần ${stepDef.roman}/IV: ${stepDef.full}`;
        document.getElementById('btnResumeText').textContent = IS_TEACHER ? 'Vào dạy ngay' : 'Vào học ngay';
        document.getElementById('resumeMiniSteps').innerHTML = STEP_DEFS.map(s => {
            const d = !!(rProg.steps && rProg.steps[s.key]);
            return `<span class="inline-block w-6 h-1.5 rounded-full" title="${esc(s.label)}" style="background:${d ? '#16a34a' : (s.key === rStep ? 'var(--cs-accent-solid)' : 'var(--cs-border-strong)')};"></span>`;
        }).join('');

        document.getElementById('homeChapterBars').innerHTML = CHAPTERS.map(ch => {
            const doneCh = ch.lesson_ids.filter(id => getLessonProgress(id).is_completed).length;
            const totCh = ch.lesson_ids.length;
            const chPct = totCh > 0 ? Math.round(doneCh * 100 / totCh) : 0;
            return `
            <div class="space-y-1">
                <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="font-bold cs-text truncate" title="${esc(ch.title)}">${esc(ch.title)}</span>
                    <span class="font-mono font-bold cs-muted shrink-0">${doneCh}/${totCh}</span>
                </div>
                <div class="w-full h-1.5 rounded-full overflow-hidden" style="background:var(--cs-border);">
                    <div class="h-full rounded-full transition-all duration-500" style="width:${chPct}%;background:${chPct === 100 ? '#16a34a' : 'var(--cs-accent-solid)'};"></div>
                </div>
            </div>`;
        }).join('');

        renderCourseHomeModules();
    }

    window.setHomeFilter = function (f) {
        state.homeFilter = f;
        document.querySelectorAll('.home-filter-btn').forEach(btn => btn.classList.toggle('is-active', btn.dataset.filter === f));
        renderCourseHomeModules();
    };
    window.toggleHomeChapter = function (chTitle) {
        state.expandedChapters[chTitle] = !state.expandedChapters[chTitle];
        renderCourseHomeModules();
    };
    window.toggleHomeLessonDetail = function (lid) {
        state.expandedHomeLessons[lid] = !state.expandedHomeLessons[lid];
        renderCourseHomeModules();
    };

    window.renderCourseHomeModules = function () {
        const container = document.getElementById('homeModulesContainer');
        const q = (document.getElementById('courseSearchInput')?.value || '').trim().toLowerCase();
        const filter = state.homeFilter;

        let html = '';
        let visibleTotal = 0;

        CHAPTERS.forEach(ch => {
            const filteredIds = ch.lesson_ids.filter(lid => {
                const m = LESSON_META[lid];
                const pr = getLessonProgress(lid);
                const unl = isUnlocked(lid);
                if (q && !(m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q) || ('bài ' + m.number).includes(q) || m.category.toLowerCase().includes(q))) return false;
                if (filter === 'done' && !pr.is_completed) return false;
                if (filter === 'unlocked' && (!unl || pr.is_completed)) return false;
                if (filter === 'locked' && unl) return false;
                return true;
            });
            if (filteredIds.length === 0) return;
            visibleTotal += filteredIds.length;

            const doneInCh = ch.lesson_ids.filter(id => getLessonProgress(id).is_completed).length;
            const totInCh = ch.lesson_ids.length;
            const chPct = totInCh > 0 ? Math.round(doneInCh * 100 / totInCh) : 0;
            const isExpanded = q !== '' || filter !== 'all' || !!state.expandedChapters[ch.title];

            html += `
            <div class="cs-card rounded-2xl overflow-hidden">
                <button type="button" onclick="toggleHomeChapter(${esc(JSON.stringify(ch.title))})" class="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:opacity-95 transition">
                    <div class="min-w-0 flex-1 space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="px-2.5 py-0.5 rounded-md text-[11px] font-extrabold font-mono uppercase" style="background:var(--cs-accent-soft);color:var(--cs-accent);">Chương ${ch.index}</span>
                            <span class="text-xs font-mono font-bold cs-muted">${doneInCh}/${totInCh} bài hoàn thành (${chPct}%)</span>
                            ${chPct === 100 ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="background:var(--cs-green-soft);color:var(--cs-green);">✓ Xong chương</span>` : ''}
                        </div>
                        <h3 class="text-sm sm:text-base font-extrabold cs-text leading-snug">${esc(ch.title)}</h3>
                        <div class="w-full max-w-md h-1.5 rounded-full overflow-hidden" style="background:var(--cs-border);">
                            <div class="h-full rounded-full" style="width:${chPct}%;background:${chPct === 100 ? '#16a34a' : 'var(--cs-accent-solid)'};"></div>
                        </div>
                    </div>
                    <span class="cs-btn-outline w-9 h-9 rounded-xl flex items-center justify-center text-xs shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}" aria-hidden="true">▼</span>
                </button>
                ${isExpanded ? `<div class="border-t cs-divider divide-y" style="border-color:var(--cs-border);">${filteredIds.map(lid => renderHomeLessonRow(lid)).join('')}</div>` : ''}
            </div>`;
        });

        container.innerHTML = visibleTotal > 0
            ? html
            : `<div class="cs-card rounded-2xl p-8 text-center cs-muted text-sm">Không tìm thấy bài học phù hợp.</div>`;
    };

    function renderHomeLessonRow(lid) {
        const m = LESSON_META[lid];
        const pr = getLessonProgress(lid);
        const unl = isUnlocked(lid);
        const passReq = getPassScore(lid);
        const prevLid = getPrevLessonId(lid);
        const isDone = !!pr.is_completed;
        const isResume = (state.resume.lesson_id === lid && !isDone);
        const expanded = !!state.expandedHomeLessons[lid];
        const steps = pr.steps || {};
        const openStep = steps.last_step || 'theory';

        const statusIcon = isDone
            ? `<span class="cs-chk cs-chk-done" title="Đã hoàn thành">✓</span>`
            : (!unl ? `<span class="cs-chk cs-chk-locked" title="Cần đạt bài trước để mở khóa">🔒</span>`
                : (isResume ? `<span class="cs-chk cs-chk-active" title="Đang học">▶</span>` : `<span class="cs-chk cs-chk-idle">${m.number}</span>`));

        const stepChips = STEP_DEFS.map(s => {
            const d = !!steps[s.key];
            const stStyle = `background:${d ? 'var(--cs-green-soft)' : 'var(--cs-surface-2)'};color:${d ? 'var(--cs-green)' : 'var(--cs-muted)'};border:1px solid ${d ? 'rgba(22,163,74,0.3)' : 'var(--cs-border)'};`;
            return unl
                ? `<button type="button" onclick="event.stopPropagation(); openLesson(${lid}, '${s.key}')" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:brightness-110 transition" style="${stStyle}">${d ? '' : s.roman} ${esc(s.label.replace(/^[IVX]+\.\s*/, ''))}</button>`
                : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0" style="${stStyle}">${d ? '✓' : s.roman} ${esc(s.label.replace(/^[IVX]+\.\s*/, ''))}</span>`;
        }).join('');

        const scoreBadge = (pr.exam_score && parseFloat(pr.exam_score) > 0)
            ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold" style="background:${isDone ? 'var(--cs-green-soft)' : 'var(--cs-amber-soft)'};color:${isDone ? 'var(--cs-green)' : 'var(--cs-amber)'};">${parseFloat(pr.exam_score).toFixed(2)}/10</span>`
            : '';

        const isTrialBadge = INIT_TRIAL_IDS.includes(Number(lid))
            ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide shrink-0" style="background:rgba(16,185,129,0.16);color:#10b981;border:1px solid rgba(16,185,129,0.38);">🎁 HỌC THỬ MIỄN PHÍ</span>`
            : '';
        const actionBtn = !unl
            ? `<div class="flex items-center gap-1.5 shrink-0 flex-wrap justify-end"><span class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold cs-muted inline-flex items-center gap-1" style="background:var(--cs-surface-2);border:1px dashed var(--cs-border-strong);">🔒 Khóa</span><button type="button" data-enroll-course="Toán 10 Online (KNTT)" data-enroll-title="${esc(m.title || '')}" onclick="event.stopPropagation(); if(window.openCourseEnrollModal) openCourseEnrollModal(this.dataset.enrollCourse, this.dataset.enrollTitle);" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40 cursor-pointer transition">Đăng ký khóa học</button></div>`
            : `<button type="button" onclick="openLesson(${lid}, '${esc(openStep)}')" class="${isResume ? 'cs-btn-primary' : 'cs-btn-outline'} px-3.5 py-2 rounded-full text-xs font-extrabold cursor-pointer shrink-0 min-h-[36px]">${IS_TEACHER ? 'Vào dạy ngay →' : (isDone ? 'Ôn lại' : (pr.steps_done_count > 0 ? 'Tiếp tục →' : 'Vào học ngay →'))}</button>`;

        let subItemsHtml = '';
        if (expanded && unl) {
            subItemsHtml = `
            <div class="mt-3 pt-3 border-t cs-divider space-y-1.5 pl-0 sm:pl-8">
                ${STEP_DEFS.map(s => {
                    const d = !!steps[s.key];
                    const subInfo = s.key === 'theory' ? `${m.theory_count} mục lý thuyết trọng tâm SGK KNTT`
                        : s.key === 'methods' ? `${m.method_count} dạng toán & ví dụ minh họa`
                        : s.key === 'assessment' ? `${m.essay_count} bài tự luận + ${m.exam_count} câu trắc nghiệm (Đạt ≥ ${passReq}đ)`
                        : `${m.hw_essay_count} bài tự luận + ${m.hw_exam_count} câu trắc nghiệm`;
                    return `
                    <button type="button" onclick="openLesson(${lid}, '${s.key}')" class="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 cs-card-soft hover:border-sky-500/60 transition cursor-pointer">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <span class="cs-chk ${d ? 'cs-chk-done' : 'cs-chk-idle'}" style="width:22px;height:22px;font-size:10px;">${d ? '✓' : s.roman}</span>
                            <div class="min-w-0">
                                <div class="text-xs font-bold cs-text truncate">${s.icon} ${esc(s.full)}</div>
                                <div class="text-[11px] cs-muted">${esc(subInfo)}</div>
                            </div>
                        </div>
                        <span class="text-xs font-bold cs-accent shrink-0">${d ? 'Xem lại' : 'Mở →'}</span>
                    </button>`;
                }).join('')}
            </div>`;
        }

        return `
        <div class="p-4 sm:px-5 transition ${!unl ? 'opacity-75' : ''}" style="border-color:var(--cs-border);">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-start gap-3 min-w-0 flex-1">
                    <div class="pt-0.5">${statusIcon}</div>
                    <div class="min-w-0 flex-1 space-y-1.5">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="text-xs font-mono font-bold cs-muted">BÀI ${m.number}</span>
                            <span class="px-1.5 py-0.5 rounded text-[11px] font-semibold cs-muted cs-card-soft">${m.method_count} dạng toán</span>
                            ${isTrialBadge}
                            ${scoreBadge}
                            ${!unl && prevLid ? `<span class="text-[11px] cs-muted">• Đạt Bài ${prevLid} (≥ ${getPassScore(prevLid)}đ) để mở</span>` : ''}
                        </div>
                        <div class="text-sm sm:text-base font-extrabold cs-text leading-snug">
                            ${unl ? `<button type="button" onclick="openLesson(${lid}, '${esc(openStep)}')" class="text-left hover:underline cursor-pointer">${esc(m.title)}</button>` : esc(m.title)}
                        </div>
                        <div class="flex flex-nowrap items-center gap-1.5 pt-0.5 overflow-x-auto">${stepChips}</div>
                    </div>
                </div>
                <div class="flex flex-nowrap items-center gap-2 shrink-0 self-end sm:self-center justify-end">
                    ${unl ? `<button type="button" onclick="toggleHomeLessonDetail(${lid})" class="cs-btn-outline px-2.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]">${expanded ? 'Thu gọn ▲' : 'Chi tiết ▼'}</button>` : ''}
                    ${actionBtn}
                </div>
            </div>
            ${subItemsHtml}
        </div>`;
    }

    // =========================================================================
    // NAVIGATION BETWEEN COURSE HOME & FOCUS LEARNER
    // =========================================================================
    function scrollToCourseTop() {
        const htmlEl = document.documentElement;
        const prevBehavior = htmlEl.style.scrollBehavior;
        htmlEl.style.scrollBehavior = 'auto';
        window.scrollTo(0, 0);
        htmlEl.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
        requestAnimationFrame(() => {
            window.scrollTo(0, 0);
            setTimeout(() => { htmlEl.style.scrollBehavior = prevBehavior || ''; }, 100);
        });
    }

    window.showCourseHome = function () {
        stopQuizTimer();
        state.quizActive = false;
        state.view = 'home';
        document.getElementById('viewLearner').classList.add('hidden');
        document.getElementById('viewCourseHome').classList.remove('hidden');
        renderCourseHome();
        try {
            const u = new URL(window.location.href);
            u.searchParams.delete('bai');
            u.searchParams.delete('step');
            window.history.replaceState({}, '', u.toString());
        } catch (e) {}
        scrollToCourseTop();
    };

    window.resumeLearning = function () {
        openLesson(state.resume.lesson_id || 1, state.resume.step || 'theory');
    };

    window.openLesson = async function (lid, step) {
        lid = Number(lid);
        if (!LESSON_META[lid]) lid = ORDERED_LESSON_IDS[0] || 1;
        if (!isUnlocked(lid)) {
            const prev = getPrevLessonId(lid) || 1;
            showToast(`Bài ${lid} đang khóa! Em cần đạt ≥ ${getPassScore(prev)}đ ở Bài kiểm tra Bài ${prev} để mở khóa.`, 'warn');
            if (!state.lessonCache[state.activeLessonId] || document.getElementById('viewCourseHome')?.classList.contains('hidden')) {
                showCourseHome();
            }
            return;
        }
        if (window.TSGuestTrial && !window.TSGuestTrial.checkAndTrack('toan10', lid, '/teenschools-preview/hoc_toan10_online.html?bai=' + lid + (step ? '&step=' + encodeURIComponent(step) : ''))) {
            return;
        }
        stopQuizTimer();
        state.quizActive = false;
        state.quizResult = null;
        state.view = 'learn';
        state.activeLessonId = lid;
        const validSteps = STEP_DEFS.map(s => s.key);
        let reqStep = step || (getLessonProgress(lid).steps?.last_step) || 'theory';
        if (!validSteps.includes(reqStep)) reqStep = 'theory';
        state.activeStep = reqStep;
        state.activeEssayIdx = 1;
        state.activeHwEssayIdx = 1;

        const meta = LESSON_META[lid];
        state.railExpandedChapters[meta.category] = true;

        document.getElementById('viewCourseHome').classList.add('hidden');
        document.getElementById('viewLearner').classList.remove('hidden');
        closeLearnerSidebarMobile();

        try {
            const u = new URL(window.location.href);
            u.searchParams.set('bai', String(lid));
            u.searchParams.set('step', state.activeStep);
            window.history.replaceState({}, '', u.toString());
        } catch (e) {}

        renderLearnerChrome();
        scrollToCourseTop();
        await ensureLessonLoaded(lid);
        await renderActiveStep();
        scrollToCourseTop();
    };

    async function ensureLessonLoaded(lid) {
        if (state.lessonCache[lid]) return state.lessonCache[lid];
        const body = document.getElementById('learnerStepBody');
        body.innerHTML = `<div class="cs-card rounded-2xl p-10 text-center cs-muted text-sm">⏳ Đang nạp nội dung Bài ${lid}...</div>`;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        try {
            const res = await fetch(`${API_URL}?action=get_lesson_content&lesson_id=${lid}`, { signal: ctrl.signal });
            const rawText = await res.text();
            let d = null;
            try { d = JSON.parse(rawText); } catch (je) { throw new Error('Phản hồi dữ liệu không hợp lệ từ máy chủ.'); }
            if (!d || !d.success) {
                if (d && d.guest_limit_reached && window.TSGuestTrial) {
                    window.TSGuestTrial.openModal(d.redirect_url || ('/teenschools-preview/hoc_toan10_online.html?bai=' + lid));
                    showCourseHome();
                    return null;
                }
                const errMsg = (d && d.message) ? d.message : 'Không tải được nội dung bài học.';
                showToast(errMsg, 'error');
                if (d && d.locked) {
                    showCourseHome();
                    return null;
                }
                body.innerHTML = `<div class="cs-card rounded-2xl p-8 text-center space-y-3">
                    <div class="text-sm font-bold text-rose-400">⚠️ ${esc(errMsg)}</div>
                    <div class="flex flex-wrap items-center justify-center gap-2">
                        <button type="button" onclick="openLesson(${lid}, '${esc(state.activeStep)}')" class="cs-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer">Thử tải lại</button>
                        <button type="button" onclick="showCourseHome()" class="cs-btn-outline px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">← Về tổng quan khóa học</button>
                    </div>
                </div>`;
                return null;
            }
            state.lessonCache[lid] = d.lesson;
            if (d.pass_score !== undefined) state.passScores[lid] = parseFloat(d.pass_score);
            return d.lesson;
        } catch (e) {
            const msg = (e && e.name === 'AbortError')
                ? 'Kết nối tải bài học quá chậm (15s). Vui lòng thử lại.'
                : 'Lỗi kết nối máy chủ khi tải bài học. Vui lòng thử lại.';
            body.innerHTML = `<div class="cs-card rounded-2xl p-8 text-center space-y-3">
                <div class="text-sm font-bold text-rose-400">⚠️ ${esc(msg)}</div>
                <div class="flex flex-wrap items-center justify-center gap-2">
                    <button type="button" onclick="openLesson(${lid}, '${esc(state.activeStep)}')" class="cs-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer">Thử tải lại</button>
                    <button type="button" onclick="showCourseHome()" class="cs-btn-outline px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">← Về tổng quan khóa học</button>
                </div>
            </div>`;
            return null;
        } finally {
            clearTimeout(timer);
        }
    }

    async function loadMySubmissions(lid) {
        try {
            const res = await fetch(`${API_URL}?action=get_my_submissions&lesson_id=${lid}`);
            const d = await res.json();
            if (d.success) state.submissionsCache[lid] = d.submissions || {};
        } catch (e) {}
    }

    // =========================================================================
    // LEARNER CHROME: RAIL + HEADER + 4-PART STEPPER
    // =========================================================================
    function renderLearnerChrome() {
        const lid = state.activeLessonId;
        const m = LESSON_META[lid];
        const pr = getLessonProgress(lid);
        const steps = pr.steps || {};
        const stepObj = STEP_DEFS.find(s => s.key === state.activeStep) || STEP_DEFS[0];

        document.getElementById('learnerBreadcrumb').innerHTML =
            `<span class="truncate max-w-[180px]">${esc(m.category)}</span><span>›</span><strong class="cs-text shrink-0">Bài ${m.number}</strong><span>›</span><span class="cs-accent font-bold shrink-0">${stepObj.icon} ${esc(stepObj.label)}</span>`;

        document.getElementById('learnerChapterTag').textContent = m.category;
        document.getElementById('learnerLessonNumTag').textContent = `BÀI ${String(m.number).padStart(2, '0')} / ${TOTAL_LESSONS}`;
        document.getElementById('learnerLessonTitle').textContent = m.title;
        document.getElementById('learnerLessonSubtitle').textContent = m.subtitle || '';
        document.getElementById('learnerDoneBadge').classList.toggle('hidden', !pr.is_completed);

        const passInp = document.getElementById('teacherPassScoreInput');
        if (passInp) passInp.value = getPassScore(lid);

        const stepperEl = document.getElementById('learnerStepper');
        if (stepperEl) {
            stepperEl.innerHTML = STEP_DEFS.map(s => {
                const isAct = state.activeStep === s.key;
                const isDone = !!steps[s.key];
                const dispSub = s.graded ? (`Tự luận + TN ≥ ${getPassScore(lid)}đ`) : s.est;
                return `
                <button type="button" role="tab" aria-selected="${isAct ? 'true' : 'false'}" onclick="switchStep('${s.key}')" class="cs-step-btn ${isAct ? 'is-active' : ''} ${isDone ? 'is-done' : ''} px-3 py-2.5 rounded-xl flex items-center gap-2 text-left cursor-pointer min-h-[46px]">
                    <span class="cs-chk ${isDone ? 'cs-chk-done' : (isAct ? 'cs-chk-active' : 'cs-chk-idle')}" style="width:22px;height:22px;font-size:10px;">${isDone ? '✓' : s.roman}</span>
                    <div class="min-w-0 leading-tight">
                        <div class="text-xs font-bold truncate">${esc(s.label)}</div>
                        <div class="text-[11px] cs-muted truncate">${esc(dispSub)}</div>
                    </div>
                </button>`;
            }).join('');
        }

        let doneTotal = 0;
        ORDERED_LESSON_IDS.forEach(k => { if (getLessonProgress(k).is_completed) doneTotal++; });
        const pct = TOTAL_LESSONS > 0 ? Math.round(doneTotal * 100 / TOTAL_LESSONS) : 0;
        document.getElementById('railProgressBar').style.width = pct + '%';
        document.getElementById('railProgressText').textContent = `${doneTotal}/${TOTAL_LESSONS} (${pct}%)`;

        document.getElementById('railSyllabusList').innerHTML = CHAPTERS.map(ch => {
            const isOpen = !!state.railExpandedChapters[ch.title];
            const doneCh = ch.lesson_ids.filter(id => getLessonProgress(id).is_completed).length;
            return `
            <div class="rounded-xl overflow-hidden border cs-divider">
                <button type="button" onclick="toggleRailChapter(${esc(JSON.stringify(ch.title))})" class="w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 cs-card-soft cursor-pointer">
                    <div class="min-w-0">
                        <div class="text-[11px] font-extrabold font-mono cs-accent">CHƯƠNG ${ch.index} • ${doneCh}/${ch.lesson_ids.length}</div>
                        <div class="text-xs font-bold cs-text truncate">${esc(ch.title)}</div>
                    </div>
                    <span class="text-[11px] cs-muted transition-transform ${isOpen ? 'rotate-180' : ''}">▼</span>
                </button>
                ${isOpen ? `<div class="divide-y" style="border-color:var(--cs-border);">${ch.lesson_ids.map(id => renderRailLesson(id)).join('')}</div>` : ''}
            </div>`;
        }).join('');
    }

    function renderRailLesson(id) {
        const m = LESSON_META[id];
        const pr = getLessonProgress(id);
        const unl = isUnlocked(id);
        const isCurrent = (id === state.activeLessonId);
        const st = pr.steps || {};

        let subList = '';
        if (isCurrent && unl) {
            subList = `<div class="pl-6 pr-2 pb-2 space-y-1">
                ${STEP_DEFS.map(s => {
                    const act = state.activeStep === s.key;
                    const done = !!st[s.key];
                    return `
                    <button type="button" onclick="switchStep('${s.key}')" class="cs-rail-item ${act ? 'is-active' : ''} w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2 text-xs cursor-pointer">
                        <span class="cs-chk ${done ? 'cs-chk-done' : (act ? 'cs-chk-active' : 'cs-chk-idle')}" style="width:18px;height:18px;font-size:10px;">${done ? '' : s.roman}</span>
                        <span class="truncate ${act ? 'font-extrabold cs-accent' : 'cs-body font-medium'}">${s.icon} ${esc(s.label)}</span>
                    </button>`;
                }).join('')}
            </div>`;
        }

        return `
        <div style="border-color:var(--cs-border);">
            <button type="button" data-locked="${unl ? 'false' : 'true'}" onclick="window.__tsCourseData.openLesson(${id})" class="cs-rail-item ${isCurrent ? 'is-active' : ''} w-full text-left px-3 py-2.5 flex items-center gap-2.5 cursor-pointer ${!unl ? 'opacity-65' : ''}">
                <span class="cs-chk ${pr.is_completed ? 'cs-chk-done' : (!unl ? 'cs-chk-locked' : (isCurrent ? 'cs-chk-active' : 'cs-chk-idle'))}" style="width:20px;height:20px;font-size:10px;">
                    ${pr.is_completed ? '✓' : (!unl ? '🔒' : m.number)}
                </span>
                <div class="min-w-0 flex-1">
                    <div class="text-xs ${isCurrent ? 'font-extrabold cs-text' : 'font-semibold cs-body'} line-clamp-2 leading-snug">Bài ${m.number}: ${esc(m.title)}</div>
                </div>
            </button>
            ${subList}
        </div>`;
    }

    window.toggleRailChapter = function (chTitle) {
        state.railExpandedChapters[chTitle] = !state.railExpandedChapters[chTitle];
        renderLearnerChrome();
    };
    window.toggleLearnerSidebar = function () {
        const sb = document.getElementById('learnerSidebar');
        const bd = document.getElementById('learnerDrawerBackdrop');
        if (window.innerWidth < 1024) {
            const open = sb.classList.toggle('is-open');
            bd.classList.toggle('hidden', !open);
        } else {
            sb.classList.toggle('is-collapsed');
        }
    };
    window.closeLearnerSidebarMobile = function () {
        document.getElementById('learnerSidebar')?.classList.remove('is-open');
        document.getElementById('learnerDrawerBackdrop')?.classList.add('hidden');
    };

    window.switchStep = async function (stepKey) {
        stopQuizTimer();
        state.quizActive = false;
        state.quizResult = null;
        state.activeStep = stepKey;
        try {
            const u = new URL(window.location.href);
            u.searchParams.set('bai', String(state.activeLessonId));
            u.searchParams.set('step', stepKey);
            window.history.replaceState({}, '', u.toString());
        } catch (e) {}
        renderLearnerChrome();
        closeLearnerSidebarMobile();
        scrollToCourseTop();
        await renderActiveStep();
        scrollToCourseTop();
    };

    window.navigateRelativeStep = function (delta) {
        const idx = STEP_DEFS.findIndex(s => s.key === state.activeStep);
        const nextIdx = idx + delta;
        if (nextIdx >= 0 && nextIdx < STEP_DEFS.length) {
            switchStep(STEP_DEFS[nextIdx].key);
        } else if (nextIdx >= STEP_DEFS.length) {
            const nextLid = getNextLessonId(state.activeLessonId);
            if (nextLid) openLesson(nextLid, 'theory');
            else showToast('Em đang ở bài học cuối cùng của khóa Toán 10!', 'info');
        } else if (nextIdx < 0) {
            const prevLid = getPrevLessonId(state.activeLessonId);
            if (prevLid) openLesson(prevLid, 'homework');
        }
    };

    window.markStepDoneAndContinue = async function (stepKey, nextStepKey) {
        const lid = state.activeLessonId;
        const fd = new FormData();
        fd.append('lesson_id', String(lid));
        fd.append('step', stepKey);
        fd.append('completed', '1');
        fd.append('next_step', nextStepKey || stepKey);
        try {
            const res = await fetch(`${API_URL}?action=save_step_progress`, { method: 'POST', body: fd });
            const d = await res.json();
            if (d.success) {
                if (!state.progress[lid]) state.progress[lid] = getLessonProgress(lid);
                if (!state.progress[lid].steps) state.progress[lid].steps = {};
                state.progress[lid].steps[stepKey] = true;
                state.progress[lid].steps.last_step = nextStepKey || stepKey;
                const st = state.progress[lid].steps;
                state.progress[lid].steps_done_count = (st.theory ? 1 : 0) + (st.methods ? 1 : 0) + (st.assessment ? 1 : 0) + (st.homework ? 1 : 0);
                state.resume = { lesson_id: lid, step: nextStepKey || stepKey };
                showToast('✓ Đã ghi nhận hoàn thành phần học!', 'success');
                if (nextStepKey) switchStep(nextStepKey);
                else renderLearnerChrome();
            } else {
                showToast(d.message || 'Không lưu được tiến trình.', 'error');
            }
        } catch (e) { showToast('Lỗi kết nối khi lưu tiến trình.', 'error'); }
    };

    // =========================================================================
    // RENDER EACH OF THE 4 PEDAGOGICAL PARTS
    // =========================================================================
    async function renderActiveStep() {
        const lid = state.activeLessonId;
        const lesson = state.lessonCache[lid];
        const body = document.getElementById('learnerStepBody');
        if (!lesson || !body) return;

        try {
            if (state.activeStep === 'theory') {
                renderStepTheory(lesson, body);
            } else if (state.activeStep === 'methods') {
                renderStepMethods(lesson, body);
            } else if (state.activeStep === 'assessment') {
                await loadMySubmissions(lid);
                renderStepAssessment(lesson, body);
            } else if (state.activeStep === 'homework') {
                await loadMySubmissions(lid);
                renderStepHomework(lesson, body);
            }

            body.querySelectorAll('img').forEach(img => {
                img.setAttribute('loading', 'lazy');
                img.setAttribute('decoding', 'async');
                img.onclick = () => openImgLightbox(img.src, img.alt);
            });
            typesetElement(body);
        } catch (err) {
            console.error('[TeenSchools] renderActiveStep error:', err);
            body.innerHTML = `<div class="cs-card rounded-2xl p-8 text-center space-y-3">
                <div class="text-sm font-bold text-rose-400">⚠️ Có lỗi hiển thị nội dung Bài ${lid}. Vui lòng tải lại!</div>
                <div class="flex flex-wrap items-center justify-center gap-2">
                    <button type="button" onclick="delete state.lessonCache[${lid}]; openLesson(${lid}, '${esc(state.activeStep)}')" class="cs-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer">Thử tải lại</button>
                    <button type="button" onclick="showCourseHome()" class="cs-btn-outline px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">← Về tổng quan khóa học</button>
                </div>
            </div>`;
        }
    }

    // -------------------------------------------------------------------------
    // PHẦN I: LÝ THUYẾT (TRÌNH BÀY RÕ RÀNG THEO TỪNG MỤC 1, 2, 3, 4...)
    // -------------------------------------------------------------------------
    function renderStepTheory(lesson, body) {
        const lid = state.activeLessonId;
        const done = !!(getLessonProgress(lid).steps?.theory);
        const objs = lesson.objectives || [];
        const secs = lesson.theory_sections || [];

        let html = `
        <div class="cs-card rounded-2xl p-5 sm:p-6 space-y-3" style="border:1px solid var(--cs-accent-solid);">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-extrabold uppercase tracking-wider cs-accent font-mono">PHẦN I • LÝ THUYẾT TRỌNG TÂM (SGK TOÁN 10 KNTT)</div>
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono" style="background:var(--cs-surface-2);color:var(--cs-muted);border:1px solid var(--cs-border);">${secs.length} mục kiến thức</span>
            </div>
            ${objs.length ? `
            <div class="cs-card-soft rounded-xl p-3.5 space-y-1.5">
                <div class="text-xs font-extrabold cs-text">🎯 Mục tiêu cần đạt sau bài học:</div>
                <ul class="list-disc pl-5 text-xs sm:text-sm cs-body space-y-1">
                    ${objs.map(o => `<li>${formatMathText(o)}</li>`).join('')}
                </ul>
            </div>` : ''}
        </div>`;

        html += secs.map((sec, idx) => {
            const isCust = !!(lesson._overrides && lesson._overrides[`theory:${idx}`]);
            const headingClean = String(sec.heading || (`Mục ${idx + 1}`)).replace(/^\d+\.\s*/, '');
            return `
            <article id="mathSec_${idx}" class="cs-card rounded-2xl p-5 sm:p-6 space-y-4 scroll-mt-32">
                <div class="flex items-start sm:items-center justify-between gap-3 border-b cs-divider pb-3.5">
                    <div class="flex items-start sm:items-center gap-3 min-w-0">
                        <span class="w-8 h-8 rounded-xl font-mono text-sm font-black flex items-center justify-center shrink-0" style="background:var(--cs-accent-soft);color:var(--cs-accent);">${idx + 1}</span>
                        <h3 class="text-base sm:text-lg font-extrabold cs-text leading-snug">${idx + 1}. ${esc(headingClean)}</h3>
                    </div>
                    ${CAN_EDIT ? `<button type="button" onclick="openAdminContentEditor('theory', ${idx})" class="vatly-admin-edit-btn shrink-0 ${isCust ? 'is-customized' : ''}">Sửa mục ${idx + 1}</button>` : ''}
                </div>
                <div class="text-sm sm:text-[15px] leading-relaxed cs-body space-y-3">${sec.content || ''}</div>
            </article>`;
        }).join('');

        html += '<div id="tsQuickCheck"></div>';
        html += `
        <div class="cs-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="text-xs sm:text-sm cs-body">
                ${done
                    ? '<strong style="color:var(--cs-green);">✓ Em đã hoàn thành Phần I: Lý thuyết.</strong> Tiếp tục sang Phần II để luyện phương pháp giải từng dạng toán nhé!'
                    : 'Sau khi nắm vững các định nghĩa, tính chất và công thức ở các mục trên, bấm nút bên cạnh để sang Phần II.'}
            </div>
            <button type="button" onclick="markStepDoneAndContinue('theory', 'methods')" class="${done ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
                <span></span> <span>${done ? 'Sang II. Phương pháp giải bài tập →' : 'Đã học xong Lý thuyết & Tiếp tục →'}</span>
            </button>
        </div>`;

        body.innerHTML = html;
        window.TSQuickCheck.mount(document.getElementById('tsQuickCheck'), {
            course: 'toan10',
            lessonId: lid,
            section: (i) => document.getElementById('mathSec_' + i),
            typeset: typesetElement
        });
        hydrateActiveQuizSelections();
    }

    // -------------------------------------------------------------------------
    // PHẦN II: PHƯƠNG PHÁP GIẢI BÀI TẬP (TỪNG DẠNG + 1-2 VÍ DỤ SGK & CHUYÊN ĐỀ)
    // -------------------------------------------------------------------------
    function renderStepMethods(lesson, body) {
        const lid = state.activeLessonId;
        const done = !!(getLessonProgress(lid).steps?.methods);
        const methods = lesson.method_types || [];

        let html = `
        <div class="cs-card rounded-2xl p-5 sm:p-6 space-y-2.5" style="border:1px solid var(--cs-amber);">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-extrabold uppercase tracking-wider font-mono" style="color:var(--cs-amber);">PHẦN II • PHƯƠNG PHÁP GIẢI BÀI TẬP (${methods.length} DẠNG TOÁN)</div>
                <span class="text-xs cs-muted">Ưu tiên ví dụ chuẩn SGK Kết nối tri thức &amp; tài liệu chuyên đề</span>
            </div>
            <div class="flex flex-wrap gap-1.5 pt-1">
                ${methods.map((mt, idx) => `<button type="button" onclick="document.getElementById('mathDang_${idx}')?.scrollIntoView({behavior:'smooth',block:'start'})" class="cs-btn-outline px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer">${idx + 1}. Dạng ${idx + 1}</button>`).join('')}
            </div>
        </div>`;

        methods.forEach((mt, i) => {
            const exNum = i + 1;
            const titleRaw = String(mt.type_title || (`Dạng ${exNum}`)).replace(/^Dạng\s*\d+\s*[\.:–-]?\s*/i, '');
            const exList = Array.isArray(mt.examples) && mt.examples.length ? mt.examples : (mt.example ? [mt.example] : []);
            const isExCust = !!(lesson._overrides && lesson._overrides[`example:${i}`]);

            html += `
            <article id="mathDang_${i}" class="cs-card rounded-2xl p-5 sm:p-6 space-y-4 scroll-mt-32">
                <div class="flex items-start sm:items-center justify-between gap-2.5 border-b cs-divider pb-3">
                    <div class="flex items-start sm:items-center gap-2.5 min-w-0">
                        <span class="px-2.5 py-1 rounded-lg font-mono text-xs font-extrabold shrink-0" style="background:var(--cs-amber-soft);color:var(--cs-amber);">${exNum}. DẠNG ${exNum}</span>
                        <h3 class="text-base sm:text-lg font-extrabold cs-text leading-snug">${esc(titleRaw)}</h3>
                    </div>
                    ${CAN_EDIT ? `<button type="button" onclick="openAdminContentEditor('example', ${i})" class="vatly-admin-edit-btn shrink-0 ${isExCust ? 'is-customized' : ''}">Sửa dạng ${exNum}</button>` : ''}
                </div>

                ${mt.method_html ? `
                <div class="cs-card-soft rounded-xl p-4 space-y-2">
                    <div class="text-xs font-extrabold uppercase tracking-wider cs-accent font-mono">📐 Phương pháp giải</div>
                    <div class="text-sm leading-relaxed cs-body space-y-1.5">${mt.method_html}</div>
                </div>` : ''}

                ${exList.map((ex, eIdx) => `
                <div class="space-y-2.5">
                    <div class="cs-card-soft rounded-xl p-4 space-y-2.5" style="border:1px solid var(--cs-amber);">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-xs font-extrabold uppercase tracking-wider font-mono" style="color:var(--cs-amber);">📌 ${esc(ex.title || (`Ví dụ ${exNum}.${eIdx + 1}`))}</span>
                            ${ex.source ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold" style="background:var(--cs-accent-soft);color:var(--cs-accent);">${esc(ex.source)}</span>` : ''}
                        </div>
                        <div class="text-sm sm:text-[15px] leading-relaxed cs-text space-y-2">${ex.question || ''}</div>
                        ${ex.image ? `<div class="pt-1 text-center"><img src="${esc(resolveMediaUrl(ex.image))}" alt="Hình minh họa" class="mx-auto max-h-72 object-contain bg-white p-2 rounded-xl"></div>` : ''}
                    </div>
                    ${ex.solution ? `
                    <details open class="cs-card-soft rounded-xl overflow-hidden">
                        <summary class="px-4 py-3 text-xs sm:text-sm font-extrabold cursor-pointer select-none flex items-center justify-between" style="color:var(--cs-green);">
                            <span>💡 Lời giải chi tiết — ${esc(ex.title || (`Ví dụ ${exNum}.${eIdx + 1}`))} (Bấm để ẩn/hiện)</span>
                            <span class="text-xs cs-muted">▼</span>
                        </summary>
                        <div class="px-4 pb-4 pt-2 border-t cs-divider text-sm sm:text-[15px] leading-relaxed cs-body space-y-2">${ex.solution}</div>
                    </details>` : ''}
                </div>`).join('')}
            </article>`;
        });

        html += `
        <div class="cs-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="text-xs sm:text-sm cs-body">
                ${done ? '<strong style="color:var(--cs-green);">✓ Đã hoàn thành Phần II: Phương pháp giải bài tập.</strong>' : 'Khi đã nắm vững phương pháp và ví dụ các dạng trên, chuyển sang Phần III: Kiểm tra kết thúc bài học nhé!'}
            </div>
            <button type="button" onclick="markStepDoneAndContinue('methods', 'assessment')" class="${done ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
                <span></span> <span>${done ? 'Sang III. Kiểm tra kết thúc bài học →' : 'Đã hiểu các dạng toán & Sang Kiểm tra →'}</span>
            </button>
        </div>`;

        body.innerHTML = html;
        hydrateActiveQuizSelections();
    }

    // -------------------------------------------------------------------------
    // PHẦN III: KIỂM TRA KẾT THÚC BÀI HỌC (1. TỰ LUẬN THEO DẠNG | 2. TRẮC NGHIỆM 22 CÂU)
    // -------------------------------------------------------------------------
    function renderStepAssessment(lesson, body) {
        if (state.quizActive && !state.quizIsHw) {
            renderActiveQuizRunner(lesson.exam, body, false);
            return;
        }
        if (state.quizResult && !state.quizIsHw) {
            renderQuizResultScreen(state.quizResult, body, false);
            return;
        }

        const lid = state.activeLessonId;
        const essays = lesson.practice_exercises || [];
        const subs = state.submissionsCache[lid] || {};
        const pr = getLessonProgress(lid);
        const submittedEssayCnt = essays.filter((_, idx) => subs[idx + 1] && (subs[idx + 1].status === 'submitted' || subs[idx + 1].status === 'graded')).length;

        const modeBarHtml = `
        <div class="cs-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-extrabold uppercase tracking-wider cs-accent font-mono">PHẦN III • KIỂM TRA KẾT THÚC BÀI HỌC</div>
                <span class="text-xs cs-muted">Gồm 2 mục: Tự luận (1 bài/dạng) &amp; Trắc nghiệm (22 câu — 10,0 điểm)</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button type="button" onclick="switchAssessMode('essay')" class="cs-step-btn ${state.activeAssessMode === 'essay' ? 'is-active' : ''} px-4 py-3 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer">
                    <div>
                        <div class="text-xs sm:text-sm font-extrabold">1. Phần Tự luận (${essays.length} bài — mỗi dạng 1 bài)</div>
                        <div class="text-[11px] cs-muted">Ô text • Thanh công thức Toán 10 • Bảng vẽ hình / ảnh vở</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-md font-mono text-xs font-bold shrink-0" style="background:var(--cs-green-soft);color:var(--cs-green);">${submittedEssayCnt}/${essays.length}</span>
                </button>
                <button type="button" onclick="switchAssessMode('exam')" class="cs-step-btn ${state.activeAssessMode === 'exam' ? 'is-active' : ''} px-4 py-3 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer">
                    <div>
                        <div class="text-xs sm:text-sm font-extrabold">2. Bài kiểm tra Trắc nghiệm (22 câu — 10,0đ)</div>
                        <div class="text-[11px] cs-muted">12 MCQ (3đ) • 4 Đúng/Sai (4đ) • 6 Trả lời ngắn (3đ)</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-md font-mono text-xs font-bold shrink-0" style="background:${pr.is_completed ? 'var(--cs-green-soft)' : 'var(--cs-amber-soft)'};color:${pr.is_completed ? 'var(--cs-green)' : 'var(--cs-amber)'};">${pr.exam_score ? parseFloat(pr.exam_score).toFixed(2) + 'đ' : 'Chưa thi'}</span>
                </button>
            </div>
        </div>`;

        if (state.activeAssessMode === 'essay') {
            renderEssayWorkspaceHtml(lesson, body, modeBarHtml, 'assess', essays, subs);
        } else {
            renderQuizLandingHtml(lesson, body, modeBarHtml, false);
        }
    }

    window.switchAssessMode = function (m) {
        state.activeAssessMode = m;
        renderActiveStep();
    };

    // -------------------------------------------------------------------------
    // PHẦN IV: BÀI TẬP VỀ NHÀ (1. TỰ LUẬN 3 BÀI | 2. TRẮC NGHIỆM 22 CÂU)
    // -------------------------------------------------------------------------
    function renderStepHomework(lesson, body) {
        if (state.quizActive && state.quizIsHw) {
            renderActiveQuizRunner(lesson.homework?.exam || {}, body, true);
            return;
        }
        if (state.quizResult && state.quizIsHw) {
            renderQuizResultScreen(state.quizResult, body, true);
            return;
        }

        const lid = state.activeLessonId;
        const essays = lesson.homework?.essay || [];
        const subs = state.submissionsCache[lid] || {};
        const pr = getLessonProgress(lid);
        const submittedHwCnt = essays.filter((_, idx) => subs[101 + idx] && (subs[101 + idx].status === 'submitted' || subs[101 + idx].status === 'graded')).length;

        const modeBarHtml = `
        <div class="cs-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-extrabold uppercase tracking-wider font-mono" style="color:var(--cs-green);">PHẦN IV • BÀI TẬP VỀ NHÀ (CỦNG CỐ &amp; THỰC TIỄN)</div>
                <span class="text-xs cs-muted">3 bài Tự luận &amp; 22 câu Trắc nghiệm (độc lập với Phần III)</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button type="button" onclick="switchHwMode('essay')" class="cs-step-btn ${state.activeHwMode === 'essay' ? 'is-active' : ''} px-4 py-3 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer">
                    <div>
                        <div class="text-xs sm:text-sm font-extrabold">1. Bài tập Tự luận (${essays.length} bài)</div>
                        <div class="text-[11px] cs-muted">Trình bày lời giải, công thức &amp; hình vẽ</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-md font-mono text-xs font-bold shrink-0" style="background:var(--cs-green-soft);color:var(--cs-green);">${submittedHwCnt}/${essays.length}</span>
                </button>
                <button type="button" onclick="switchHwMode('exam')" class="cs-step-btn ${state.activeHwMode === 'exam' ? 'is-active' : ''} px-4 py-3 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer">
                    <div>
                        <div class="text-xs sm:text-sm font-extrabold">2. Bài tập Trắc nghiệm (22 câu — 10,0đ)</div>
                        <div class="text-[11px] cs-muted">12 MCQ (3đ) • 4 Đúng/Sai (4đ) • 6 Trả lời ngắn (3đ)</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-md font-mono text-xs font-bold shrink-0" style="background:var(--cs-accent-soft);color:var(--cs-accent);">${pr.homework_exam_score ? parseFloat(pr.homework_exam_score).toFixed(2) + 'đ' : 'Chưa làm'}</span>
                </button>
            </div>
        </div>`;

        if (state.activeHwMode === 'essay') {
            renderEssayWorkspaceHtml(lesson, body, modeBarHtml, 'hw', essays, subs);
        } else {
            renderQuizLandingHtml(lesson, body, modeBarHtml, true);
        }
    }

    window.switchHwMode = function (m) {
        state.activeHwMode = m;
        renderActiveStep();
    };

    // =========================================================================
    // ESSAY WORKSPACE: WORD-STYLE EQUATION RIBBON + VISUAL MATHLIVE COMPOSER
    // =========================================================================
    const WORD_SYMBOLS_MAIN = [
        { lbl: '±', tex: '\\pm', tip: 'Cộng trừ' },
        { lbl: '∞', tex: '\\infty', tip: 'Vô cùng' },
        { lbl: '=', tex: '=', tip: 'Bằng' },
        { lbl: '≠', tex: '\\neq', tip: 'Khác' },
        { lbl: '×', tex: '\\times', tip: 'Nhân' },
        { lbl: '÷', tex: '\\div', tip: 'Chia' },
        { lbl: '<', tex: '<', tip: 'Nhỏ hơn' },
        { lbl: '>', tex: '>', tip: 'Lớn hơn' },
        { lbl: '≤', tex: '\\le', tip: 'Nhỏ hơn hoặc bằng' },
        { lbl: '≥', tex: '\\ge', tip: 'Lớn hơn hoặc bằng' },
        { lbl: '≈', tex: '\\approx', tip: 'Xấp xỉ' },
        { lbl: '∀', tex: '\\forall', tip: 'Với mọi' },
        { lbl: '∃', tex: '\\exists', tip: 'Tồn tại' },
        { lbl: '⊂', tex: '\\subset', tip: 'Tập con' },
        { lbl: '∪', tex: '\\cup', tip: 'Hợp' },
        { lbl: '∩', tex: '\\cap', tip: 'Giao' },
        { lbl: '∅', tex: '\\emptyset', tip: 'Tập rỗng' },
        { lbl: '∈', tex: '\\in', tip: 'Thuộc' },
        { lbl: '∉', tex: '\\notin', tip: 'Không thuộc' },
        { lbl: '°', tex: '^{\\circ}', tip: 'Độ' },
        { lbl: 'Δ', tex: '\\Delta', tip: 'Delta' },
        { lbl: '⊥', tex: '\\perp', tip: 'Vuông góc' },
        { lbl: '∥', tex: '\\parallel', tip: 'Song song' },
        { lbl: '⇒', tex: '\\Rightarrow', tip: 'Suy ra' },
        { lbl: '⇔', tex: '\\Leftrightarrow', tip: 'Tương đương' }
    ];

    const WORD_SYMBOLS_MORE = [
        { lbl: 'ℝ', tex: '\\mathbb{R}', tip: 'Tập số thực R' },
        { lbl: 'ℕ', tex: '\\mathbb{N}', tip: 'Tập số tự nhiên N' },
        { lbl: 'ℤ', tex: '\\mathbb{Z}', tip: 'Tập số nguyên Z' },
        { lbl: 'ℚ', tex: '\\mathbb{Q}', tip: 'Tập số hữu tỉ Q' },
        { lbl: '∄', tex: '\\nexists', tip: 'Không tồn tại' },
        { lbl: '∖', tex: '\\setminus', tip: 'Hiệu hai tập hợp' },
        { lbl: '≡', tex: '\\equiv', tip: 'Đồng dư / Tương đương' },
        { lbl: '∓', tex: '\\mp', tip: 'Trừ cộng' },
        { lbl: '·', tex: '\\cdot', tip: 'Dấu chấm nhân' },
        { lbl: 'π', tex: '\\pi', tip: 'Số pi' },
        { lbl: 'α', tex: '\\alpha', tip: 'Alpha' },
        { lbl: 'β', tex: '\\beta', tip: 'Beta' },
        { lbl: 'φ', tex: '\\varphi', tip: 'Phi' },
        { lbl: '→', tex: '\\to', tip: 'Tiến tới' },
        { lbl: '↑', tex: '\\uparrow', tip: 'Tăng' },
        { lbl: '↓', tex: '\\downarrow', tip: 'Giảm' },
        { lbl: '!', tex: '!', tip: 'Giai thừa' },
        { lbl: '%', tex: '\\%', tip: 'Phần trăm' }
    ];

    const WORD_STRUCTURES = [
        {
            key: 'frac',
            label: 'Phân số',
            iconTex: '\\frac{x}{y}',
            items: [
                { name: 'Phân số đứng', previewTex: '\\frac{a}{b}', mf: '\\frac{#0}{#?}' },
                { name: 'Phân số ngang', previewTex: 'a/b', mf: '#0/#?' },
                { name: 'Đạo hàm / Vi phân', previewTex: '\\frac{dy}{dx}', mf: '\\frac{d#0}{d#?}' }
            ]
        },
        {
            key: 'script',
            label: 'Mũ / Chỉ số',
            iconTex: 'e^x',
            items: [
                { name: 'Số mũ', previewTex: 'x^n', mf: '#0^{#?}' },
                { name: 'Bình phương', previewTex: 'x^2', mf: '#0^{2}' },
                { name: 'Chỉ số dưới', previewTex: 'x_n', mf: '#0_{#?}' },
                { name: 'Tổ hợp C', previewTex: 'C_n^k', mf: 'C_{#?}^{#?}' },
                { name: 'Chỉnh hợp A', previewTex: 'A_n^k', mf: 'A_{#?}^{#?}' },
                { name: 'Mũ & Chỉ số', previewTex: 'x_a^b', mf: '#0_{#?}^{#?}' }
            ]
        },
        {
            key: 'radical',
            label: 'Căn thức',
            iconTex: '\\sqrt[n]{x}',
            items: [
                { name: 'Căn bậc hai', previewTex: '\\sqrt{x}', mf: '\\sqrt{#0}' },
                { name: 'Căn bậc ba', previewTex: '\\sqrt[3]{x}', mf: '\\sqrt[3]{#0}' },
                { name: 'Căn bậc n', previewTex: '\\sqrt[n]{x}', mf: '\\sqrt[#?]{#0}' }
            ]
        },
        {
            key: 'integral',
            label: 'Tích phân',
            iconTex: '\\int_{-x}^{x}',
            items: [
                { name: 'Nguyên hàm', previewTex: '\\int f(x)\\,dx', mf: '\\int #0\\,dx' },
                { name: 'Tích phân xác định', previewTex: '\\int_a^b f(x)\\,dx', mf: '\\int_{#?}^{#?} #0\\,dx' },
                { name: 'Tích phân kép', previewTex: '\\iint_D f\\,dxdy', mf: '\\iint_{#?} #0\\,dxdy' }
            ]
        },
        {
            key: 'large',
            label: 'Tổng / Tích',
            iconTex: '\\sum_{i=1}^{n}',
            items: [
                { name: 'Tổng Sigma', previewTex: '\\sum x_i', mf: '\\sum #0' },
                { name: 'Tổng có cận', previewTex: '\\sum_{i=1}^{n} a_i', mf: '\\sum_{#?}^{#?} #0' },
                { name: 'Tích Pi', previewTex: '\\prod_{i=1}^{n} a_i', mf: '\\prod_{#?}^{#?} #0' }
            ]
        },
        {
            key: 'bracket',
            label: 'Hệ / Ngoặc',
            iconTex: '\\{()\\}',
            items: [
                { name: 'Hệ 2 phương trình', previewTex: '\\begin{cases} a \\\\ b \\end{cases}', mf: '\\begin{cases} #0 \\\\ #? \\end{cases}' },
                { name: 'Hệ 3 phương trình', previewTex: '\\begin{cases} a \\\\ b \\\\ c \\end{cases}', mf: '\\begin{cases} #0 \\\\ #? \\\\ #? \\end{cases}' },
                { name: 'Giá trị tuyệt đối', previewTex: '|x|', mf: '\\left| #0 \\right|' },
                { name: 'Ngoặc tròn lớn', previewTex: '\\left( \\frac{a}{b} \\right)', mf: '\\left( #0 \\right)' },
                { name: 'Ngoặc nhọn tập hợp', previewTex: '\\{a; b\\}', mf: '\\left\\{ #0 \\right\\}' },
                { name: 'Khoảng / Đoạn', previewTex: '[a; b]', mf: '\\left[ #0 \\right]' }
            ]
        },
        {
            key: 'func',
            label: 'Lượng giác',
            iconTex: '\\sin\\theta',
            items: [
                { name: 'sin', previewTex: '\\sin(\\alpha)', mf: '\\sin(#0)' },
                { name: 'cos', previewTex: '\\cos(\\alpha)', mf: '\\cos(#0)' },
                { name: 'tan', previewTex: '\\tan(\\alpha)', mf: '\\tan(#0)' },
                { name: 'cot', previewTex: '\\cot(\\alpha)', mf: '\\cot(#0)' },
                { name: 'sin bình phương', previewTex: '\\sin^2\\alpha', mf: '\\sin^{2}(#0)' },
                { name: 'cos bình phương', previewTex: '\\cos^2\\alpha', mf: '\\cos^{2}(#0)' }
            ]
        },
        {
            key: 'accent',
            label: 'Vectơ / Mũ',
            iconTex: '\\vec{a}',
            items: [
                { name: 'Vectơ 1 chữ', previewTex: '\\vec{u}', mf: '\\vec{#0}' },
                { name: 'Vectơ 2 điểm', previewTex: '\\overrightarrow{AB}', mf: '\\overrightarrow{#0}' },
                { name: 'Góc', previewTex: '\\widehat{ABC}', mf: '\\widehat{#0}' },
                { name: 'Trung bình ngang', previewTex: '\\bar{x}', mf: '\\bar{#0}' },
                { name: 'Số gạch ngang', previewTex: '\\overline{abc}', mf: '\\overline{#0}' }
            ]
        },
        {
            key: 'limit',
            label: 'Giới hạn/Log',
            iconTex: '\\lim_{n\\to\\infty}',
            items: [
                { name: 'Giới hạn x → a', previewTex: '\\lim_{x \\to a} f(x)', mf: '\\lim_{#? \\to #?} #0' },
                { name: 'Giới hạn n → ∞', previewTex: '\\lim_{n \\to \\infty} u_n', mf: '\\lim_{n \\to \\infty} #0' },
                { name: 'Logarit cơ số a', previewTex: '\\log_a b', mf: '\\log_{#?}(#0)' },
                { name: 'Logarit tự nhiên', previewTex: '\\ln x', mf: '\\ln(#0)' }
            ]
        },
        {
            key: 'matrix',
            label: 'Ma trận',
            iconTex: '\\begin{bmatrix}1&0\\\\0&1\\end{bmatrix}',
            items: [
                { name: 'Ma trận 2×2 [ ]', previewTex: '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}', mf: '\\begin{bmatrix} #? & #? \\\\ #? & #? \\end{bmatrix}' },
                { name: 'Ma trận 2×2 ( )', previewTex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', mf: '\\begin{pmatrix} #? & #? \\\\ #? & #? \\end{pmatrix}' },
                { name: 'Ma trận 3×3 [ ]', previewTex: '\\begin{bmatrix} 1 & 0 & 0 \\\\ 0 & 1 & 0 \\\\ 0 & 0 & 1 \\end{bmatrix}', mf: '\\begin{bmatrix} #? & #? & #? \\\\ #? & #? & #? \\\\ #? & #? & #? \\end{bmatrix}' },
                { name: 'Định thức 2×2 | |', previewTex: '\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}', mf: '\\begin{vmatrix} #? & #? \\\\ #? & #? \\end{vmatrix}' },
                { name: 'Ma trận cột 2×1', previewTex: '\\begin{pmatrix} x \\\\ y \\end{pmatrix}', mf: '\\begin{pmatrix} #? \\\\ #? \\end{pmatrix}' }
            ]
        }
    ];

    const MATH10_FORMULAS = [
        { title: 'ĐL Côsin',        tex: 'a^2 = b^2 + c^2 - 2bc\\cos A' },
        { title: 'ĐL Sin',          tex: '\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R' },
        { title: 'Diện tích Δ',     tex: 'S = \\frac{1}{2}ab\\sin C = \\sqrt{p(p-a)(p-b)(p-c)}' },
        { title: 'Tích vô hướng',   tex: '\\vec{u}\\cdot\\vec{v} = x_1 x_2 + y_1 y_2 = |\\vec{u}||\\vec{v}|\\cos\\alpha' },
        { title: 'Đỉnh Parabol',    tex: 'I\\left(-\\frac{b}{2a}; -\\frac{\\Delta}{4a}\\right)' },
        { title: 'Biệt thức Δ',     tex: '\\Delta = b^2 - 4ac' },
        { title: 'Khoảng cách',     tex: 'd(M,\\Delta) = \\frac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}' },
        { title: 'Đường tròn',      tex: '(x - a)^2 + (y - b)^2 = R^2' },
        { title: 'Elip chính tắc',  tex: '\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1' },
        { title: 'Nhị thức Newton', tex: '(a+b)^n = \\sum_{k=0}^{n} C_n^k a^{n-k} b^k' },
        { title: 'Xác suất cổ điển',tex: 'P(A) = \\frac{n(A)}{n(\\Omega)}' },
        { title: 'Phương sai',      tex: 's^2 = \\frac{1}{n}\\sum_{i=1}^{n}(x_i - \\bar{x})^2' }
    ];

    function getDraftImageKey(mode, exIdx) {
        return `${state.activeLessonId}_${mode}_${exIdx}`;
    }

    function getCurrentEssayImage(mode, exIdx, sub) {
        const key = getDraftImageKey(mode, exIdx);
        if (Object.prototype.hasOwnProperty.call(state.draftImages, key)) {
            return state.draftImages[key] || '';
        }
        return (sub && sub.drawing_data && String(sub.drawing_data).startsWith('data:image/')) ? sub.drawing_data : '';
    }

    function renderEssayWorkspaceHtml(lesson, body, topHtml, mode, essays, subs) {
        const isHw = (mode === 'hw');
        if (!essays.length) {
            body.innerHTML = topHtml + `<div class="cs-card rounded-2xl p-6 text-center cs-muted text-sm">Chưa có bài tập tự luận cho mục này.</div>`;
            return;
        }
        let curIdx = isHw ? state.activeHwEssayIdx : state.activeEssayIdx;
        if (curIdx < 1 || curIdx > essays.length) {
            curIdx = 1;
            if (isHw) state.activeHwEssayIdx = 1; else state.activeEssayIdx = 1;
        }
        const ex = essays[curIdx - 1];
        const subKey = isHw ? (100 + curIdx) : curIdx;
        const sub = subs[subKey] || null;

        const tsFormatSubTime = (dtStr) => {
            try {
                const d = dtStr ? new Date(String(dtStr).replace(' ', 'T')) : new Date();
                if (isNaN(d.getTime())) return '';
                return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
            } catch (e) { return ''; }
        };
        const isSubGraded = (s) => !!(s && (s.status === 'graded' || (s.score !== null && s.score !== undefined && s.score !== '')));
        const isSubPending = (s) => !!(s && !isSubGraded(s) && s.status === 'submitted');

        const tabsHtml = essays.map((item, i) => {
            const n = i + 1;
            const act = (n === curIdx);
            const s = subs[isHw ? (100 + n) : n] || null;
            const graded = isSubGraded(s);
            const pending = isSubPending(s);
            const btnCls = graded
                ? (act ? 'bg-emerald-600 text-white border border-emerald-400 shadow-md ring-2 ring-emerald-400/50' : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/60')
                : (pending
                    ? (act ? 'bg-amber-600 text-white border border-amber-400 shadow-md ring-2 ring-amber-400/50' : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/60')
                    : (act ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border border-sky-300/80 shadow-md ring-2 ring-sky-400/40' : 'cs-btn-outline'));
            const baseLbl = isHw ? `Bài ${n}` : `Dạng ${n}`;
            const lbl = graded ? `✓ ${baseLbl} (${Number(s.score)}đ)` : (pending ? `⏳ ${baseLbl}` : baseLbl);
            return `<button type="button" onclick="selectEssayTab('${mode}', ${n})" class="${btnCls} px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition min-h-[40px]">
                <span>${lbl}</span>
            </button>`;
        }).join('');

        const curGraded = isSubGraded(sub);
        const curPending = isSubPending(sub);
        const statusBadgeHtml = curGraded
            ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/50">✓ Đã chấm: ${sub.score}đ</span>`
            : (curPending
                ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-amber-500/15 text-amber-300 border border-amber-500/50">⏳ Đã nộp cho GV (Chờ chấm điểm)${tsFormatSubTime(sub.submitted_at) ? ' • Lúc ' + tsFormatSubTime(sub.submitted_at) : ''}</span>`
                : `<span class="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-slate-800/90 text-slate-400 border border-slate-700">Chưa nộp bài</span>`);

        const taId = `csEssayTextarea_${mode}`;
        const pvId = `csEssayPreview_${mode}`;
        const fileId = `csPhotoFile_${mode}`;
        const imgWrapId = `csPhotoPreviewWrap_${mode}`;
        const canvasWrapId = `csDrawPadWrap_${mode}`;
        const imgData = getCurrentEssayImage(mode, curIdx, sub);
        const kbSize = imgData ? Math.max(1, Math.round((imgData.length * 0.75) / 1024)) : 0;

        const levelLabel = ex.level || (curIdx === 1 ? 'Nhận biết' : (curIdx === 2 ? 'Thông hiểu' : 'Vận dụng'));
        const levelBadgeCls = /nhận biết/i.test(levelLabel)
            ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
            : (/thông hiểu/i.test(levelLabel)
                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40');

        body.innerHTML = topHtml + `
        <div class="cs-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2.5 border-b cs-divider pb-3">
                <span class="text-sm sm:text-base font-extrabold cs-text tracking-tight">${isHw ? 'Phần 1: Bài tập Tự luận BTVN' : 'Hệ thống Bài tập Thực hành'}</span>
                <div class="flex flex-wrap items-center gap-2">${tabsHtml}</div>
            </div>

            <div class="space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5 flex-wrap">
                        <span class="px-2.5 py-0.5 rounded-md border font-mono text-xs font-bold ${levelBadgeCls}">${esc(levelLabel)}</span>
                        <h3 class="text-base sm:text-lg font-extrabold cs-text">${esc(ex.title || (isHw ? `Bài tập về nhà ${curIdx}` : `Bài tự luận Dạng ${curIdx}`))}</h3>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        ${CAN_EDIT ? `<button type="button" onclick="openAdminContentEditor('${isHw ? 'hw_essay' : 'practice'}', ${curIdx - 1})" class="vatly-admin-edit-btn">Sửa đề bài</button>` : ''}
                        ${sub && sub.drawing_data ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold font-mono" style="background:var(--cs-accent-soft);color:var(--cs-accent);">🎨 Có hình vẽ/ảnh</span>` : ''}
                        ${statusBadgeHtml}
                    </div>
                </div>
                <div class="cs-card-soft rounded-xl p-4 text-sm sm:text-[15px] leading-relaxed cs-text space-y-2">${ex.description || ex.question || ''}</div>
                ${ex.hint ? `
                <details class="cs-card-soft rounded-xl overflow-hidden">
                    <summary class="px-3.5 py-2.5 text-xs font-bold cs-accent cursor-pointer select-none">💡 Xem gợi ý phương pháp giải</summary>
                    <div class="px-3.5 pb-3 pt-1 border-t cs-divider text-xs sm:text-sm cs-body">${ex.hint}</div>
                </details>` : ''}
                ${(IS_TEACHER || (sub && sub.status)) && ex.solution ? `
                <details class="cs-card-soft rounded-xl overflow-hidden">
                    <summary class="px-3.5 py-2.5 text-xs font-bold cursor-pointer select-none" style="color:var(--cs-green);">📘 Xem đáp án &amp; biểu điểm tham khảo</summary>
                    <div class="px-3.5 pb-3 pt-1 border-t cs-divider text-xs sm:text-sm cs-body space-y-1.5">${ex.solution}</div>
                </details>` : ''}
            </div>

            ${sub && sub.teacher_feedback ? `<div class="rounded-xl p-3.5 text-xs sm:text-sm" style="background:var(--cs-amber-soft);color:var(--cs-amber);"><strong>👨‍🏫 Nhận xét của Giáo viên:</strong> ${esc(sub.teacher_feedback)}</div>` : ''}

            <!-- COMPOSER: WORD-STYLE EQUATION RIBBON + WYSIWYG VISUAL ESSAY EDITOR -->
            <div class="space-y-3 pt-2 border-t cs-divider">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs font-extrabold uppercase tracking-wider cs-muted font-mono">✍️ Bài làm tự luận</span>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" onclick="openEquationStudio('${mode}')" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer" style="border-color:rgba(56,189,248,0.45);color:var(--cs-accent);">
                            <span>∑</span> <span>Soạn công thức</span>
                        </button>
                        <button type="button" id="csFormBtn_${mode}" onclick="toggleMathSubdrawer('${mode}', 'form')" class="cs-math-dropdown-btn"><span></span><span>Công thức Toán 10 ▾</span></button>
                        <button type="button" id="csRawToggleBtn_${mode}" onclick="toggleRawLatexSource('${mode}')" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer">&lt;/&gt; LaTeX</button>
                    </div>
                </div>

                <!-- Unified Card: Word Equation Ribbon (Symbols | Structures) + Popovers + Equation Bar + Visual Essay Box -->
                <div class="rounded-xl overflow-hidden shadow-sm">
                    <div id="csWordRibbon_${mode}" class="cs-word-ribbon">
                        <!-- Left: Compact 2-Row Symbol Palette + Expand -->
                        <div class="cs-word-sym-box">
                            ${WORD_SYMBOLS_MAIN.map((s, i) => `<button type="button" title="${esc(s.tip)}" onclick="insertEssayMath('${mode}', ${i}, 'sym_main')" class="cs-math-btn">${esc(s.lbl)}</button>`).join('')}
                            <button type="button" id="csSymBtn_${mode}" title="Mở rộng ký hiệu" onclick="toggleMathSubdrawer('${mode}', 'sym')" class="cs-math-btn" style="color:var(--cs-accent);font-size:11px;">⌵</button>
                        </div>

                        <!-- Right: Word-Style Structure Tiles (Phân số, Mũ, Căn, Tích phân, Tổng, Hệ/Ngoặc, Lượng giác, Vectơ, Giới hạn, Ma trận) -->
                        <div class="cs-word-structs">
                            ${WORD_STRUCTURES.map((st, idx) => `
                            <button type="button" id="csStructBtn_${mode}_${st.key}" onclick="toggleStructPalette('${mode}', ${idx})" class="cs-struct-tile" title="Chèn cấu trúc ${esc(st.label)}">
                                <span class="cs-struct-icon">$${st.iconTex}$</span>
                                <span class="cs-struct-lbl">${esc(st.label)} ▾</span>
                            </button>`).join('')}
                        </div>
                    </div>

                    <!-- Popover Drawer 1: Extra Symbols (Closed by default) -->
                    <div id="csSymbolDrawer_${mode}" class="hidden p-2.5 border-x cs-card-soft" style="border-color:var(--cs-border-strong);border-bottom:1px solid var(--cs-border);">
                        <div class="flex flex-wrap gap-1">${WORD_SYMBOLS_MORE.map((s, i) => `<button type="button" title="${esc(s.tip)}" onclick="insertEssayMath('${mode}', ${i}, 'sym_more')" class="cs-math-btn">${esc(s.lbl)}</button>`).join('')}</div>
                    </div>

                    <!-- Popover Drawer 2: Structure Templates Gallery (Opens when clicking Phân số / Tích phân / Ma trận / Hệ...) -->
                    <div id="csStructPalette_${mode}" class="hidden p-3 border-x cs-card-soft space-y-2" style="border-color:var(--cs-border-strong);border-bottom:1px solid var(--cs-border);"></div>

                    <!-- Popover Drawer 3: Core Toán 10 Formulas (Closed by default, 2-col grid) -->
                    <div id="csFormulaDrawer_${mode}" class="hidden p-2.5 border-x cs-card-soft" style="border-color:var(--cs-border-strong);border-bottom:1px solid var(--cs-border);">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">${MATH10_FORMULAS.map((f, i) => `<button type="button" onclick="insertEssayMath('${mode}', ${i}, 'form')" class="cs-math-formula-btn"><span class="text-[11px] font-bold cs-muted shrink-0">${esc(f.title)}</span><span class="cs-accent truncate">$${f.tex}$</span></button>`).join('')}</div>
                    </div>

                    <!-- Slim 1-Row Inline Equation Studio (Only shown when composing/editing an equation) -->
                    <div id="csEqBar_${mode}" class="hidden px-3 py-2 border-x flex flex-col sm:flex-row items-stretch sm:items-center gap-2" style="background:rgba(56,189,248,0.07);border-color:var(--cs-border-strong);border-bottom:1px solid var(--cs-border);">
                        <math-field id="csMathField_${mode}" class="cs-mf flex-1" math-virtual-keyboard-policy="manual" placeholder="Gõ công thức hoặc điền vào các ô trống rồi nhấn Enter..."></math-field>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" id="csMathCommitBtn_${mode}" onclick="commitMathField('${mode}')" class="cs-btn-primary px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap min-h-[38px]">Chèn (Enter)</button>
                            <button type="button" onclick="cancelMathChipEdit('${mode}')" class="cs-btn-outline px-2.5 py-2 rounded-lg text-xs font-bold cursor-pointer min-h-[38px]" title="Đóng ô công thức">✕</button>
                        </div>
                    </div>

                    <!-- Main Spacious Visual Rich Text + Inline Math Box -->
                    <div id="csEssayVisual_${mode}" contenteditable="true"
                         oninput="handleVisualEditorInput('${mode}')"
                         onpaste="handleVisualEditorPaste(event, '${mode}', ${curIdx})"
                         onblur="saveVisualSelection('${mode}')"
                         onmouseup="saveVisualSelection('${mode}')"
                         onkeyup="saveVisualSelection('${mode}')"
                         data-placeholder="Nhập lời giải tiếng Việt bình thường tại đây; bấm các ký hiệu hoặc cấu trúc (Phân số, Căn thức, Hệ, Ma trận, Tích phân...) phía trên để chèn trực quan..."
                         class="cs-rich-editor"></div>
                </div>

                <!-- Hidden LaTeX Source Box -->
                <div id="csRawSourceWrap_${mode}" class="hidden">
                    <textarea id="${taId}" rows="3" oninput="syncLatexSourceToVisual('${mode}')" onpaste="handleEssayPaste(event, '${mode}', ${curIdx})" placeholder="Mã LaTeX..." class="w-full rounded-xl p-3 text-xs font-mono cs-card-soft cs-text focus:outline-none focus:ring-2 focus:ring-sky-500">${esc(sub ? sub.solution_text : '')}</textarea>
                </div>
                <div id="${pvId}" class="hidden"></div>

                <!-- INTERACTIVE MATH DRAWING CANVAS PAD -->
                <div id="${canvasWrapId}" class="${ex.requires_drawing ? '' : 'hidden'} cs-card-soft rounded-2xl p-3.5 space-y-2.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="text-xs font-extrabold cs-text flex items-center gap-1.5"><span>🎨</span> Bảng vẽ hình Toán học (Oxy • Miền nghiệm • Biểu đồ Ven • Vectơ)</div>
                        <div class="flex flex-wrap items-center gap-1.5">
                            <button type="button" onclick="setDrawBg('${mode}', 'grid')" class="cs-draw-tool-btn" data-bg="${mode}" data-val="grid">Ô li</button>
                            <button type="button" onclick="setDrawBg('${mode}', 'axes')" class="cs-draw-tool-btn is-active" data-bg="${mode}" data-val="axes">Hệ trục Oxy</button>
                            <button type="button" onclick="setDrawBg('${mode}', 'blank')" class="cs-draw-tool-btn" data-bg="${mode}" data-val="blank">Giấy trắng</button>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" onclick="setDrawTool('${mode}', 'pen')" class="cs-draw-tool-btn is-active" data-tool="${mode}" data-val="pen">Bút vẽ</button>
                        <button type="button" onclick="setDrawTool('${mode}', 'line')" class="cs-draw-tool-btn" data-tool="${mode}" data-val="line">Đoạn thẳng</button>
                        <button type="button" onclick="setDrawTool('${mode}', 'arrow')" class="cs-draw-tool-btn" data-tool="${mode}" data-val="arrow">↗️ Vectơ</button>
                        <button type="button" onclick="setDrawTool('${mode}', 'circle')" class="cs-draw-tool-btn" data-tool="${mode}" data-val="circle">⭕ Đường tròn</button>
                        <button type="button" onclick="setDrawTool('${mode}', 'eraser')" class="cs-draw-tool-btn" data-tool="${mode}" data-val="eraser">Tẩy</button>
                        <span class="mx-1 cs-muted">|</span>
                        <button type="button" onclick="setDrawColor('${mode}', '#0f172a')" class="w-6 h-6 rounded-full border-2 border-slate-400 cursor-pointer" style="background:#0f172a;" title="Đen"></button>
                        <button type="button" onclick="setDrawColor('${mode}', '#0284c7')" class="w-6 h-6 rounded-full border-2 border-sky-300 cursor-pointer" style="background:#0284c7;" title="Xanh dương"></button>
                        <button type="button" onclick="setDrawColor('${mode}', '#e11d48')" class="w-6 h-6 rounded-full border-2 border-rose-300 cursor-pointer" style="background:#e11d48;" title="Đỏ"></button>
                        <button type="button" onclick="setDrawColor('${mode}', '#059669')" class="w-6 h-6 rounded-full border-2 border-emerald-300 cursor-pointer" style="background:#059669;" title="Xanh lá"></button>
                        <span class="mx-1 cs-muted">|</span>
                        <button type="button" onclick="undoDrawPad('${mode}')" class="cs-draw-tool-btn">↩️ Hoàn tác</button>
                        <button type="button" onclick="clearDrawPad('${mode}')" class="cs-draw-tool-btn text-rose-400">Xóa bảng</button>
                    </div>
                    <canvas id="csDrawCanvas_${mode}" width="680" height="320" class="cs-draw-canvas w-full"></canvas>
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="text-[11px] cs-muted">Vẽ hình trực tiếp rồi bấm gắn vào bài nộp.</span>
                        <button type="button" onclick="saveDrawPadToEssay('${mode}', ${curIdx})" class="cs-btn-success px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer">Gắn hình vẽ vào bài nộp</button>
                    </div>
                </div>

                <!-- Attached Image / Drawing Thumbnail (Hidden until attached) -->
                <div id="${imgWrapId}" class="${imgData ? '' : 'hidden'} cs-card-soft rounded-xl p-3">
                    ${imgData ? `
                    <div class="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <img src="${imgData}" alt="Hình vẽ / ảnh bài làm" onclick="openImgLightbox(this.src, 'Hình vẽ / ảnh bài làm của em')" class="w-36 h-24 object-contain bg-white rounded-xl border cursor-zoom-in p-1" style="border-color:var(--cs-border-strong);">
                        <div class="space-y-1 flex-1 min-w-0">
                            <div class="text-xs font-extrabold" style="color:var(--cs-green);">✓ Đã đính kèm hình vẽ / ảnh bài làm (~${kbSize} KB)</div>
                            <div class="flex flex-wrap items-center gap-2 pt-0.5">
                                <button type="button" onclick="openImgLightbox(document.querySelector('#${imgWrapId} img').src, 'Hình vẽ / ảnh bài làm')" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer">Phóng to</button>
                                <button type="button" onclick="clearEssayPhoto('${mode}', ${curIdx})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer text-rose-500 border border-rose-500/40">Xóa hình</button>
                            </div>
                        </div>
                    </div>` : ''}
                </div>

                <!-- Clean Compact Footer Action Bar -->
                <div class="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="toggleDrawPad('${mode}', ${curIdx})" class="cs-btn-outline px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                            <span></span> <span>Vẽ hình minh họa</span>
                        </button>
                        <label for="${fileId}" class="cs-btn-outline px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                            <span>📷</span> <span>Đính kèm ảnh vở</span>
                        </label>
                        <input id="${fileId}" type="file" accept="image/*" class="hidden" onchange="handleEssayPhotoSelect(this, '${mode}', ${curIdx})">
                    </div>
                    <button type="button" onclick="submitEssayAnswer('${mode}', ${curIdx})" class="cs-btn-primary px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 min-h-[42px]">
                        <span></span> <span>${isHw ? `Nộp BTVN Tự luận ${curIdx}` : `Nộp bài Tự luận Dạng ${curIdx}`}</span>
                    </button>
                </div>
            </div>
        </div>
        ${!isHw ? `
        <div class="cs-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="text-xs sm:text-sm cs-body">Đã làm xong phần Tự luận? Chuyển ngay sang <strong>Mục 2: Bài kiểm tra Trắc nghiệm (22 câu — 10,0 điểm)</strong> để mở khóa bài kế tiếp!</div>
            <button type="button" onclick="switchAssessMode('exam')" class="cs-btn-success px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer shrink-0">Sang 2. Kiểm tra Trắc nghiệm →</button>
        </div>` : ''}`;

        initVisualMathEditor(mode, sub ? sub.solution_text : '');
        if (ex.requires_drawing) {
            setTimeout(() => initDrawPad(mode), 30);
        }
    }

    window.selectEssayTab = function (mode, n) {
        if (mode === 'hw') state.activeHwEssayIdx = n;
        else state.activeEssayIdx = n;
        renderActiveStep();
    };

    // =========================================================================
    // WYSIWYG MATHLIVE + VISUAL RICH ESSAY COMPOSER (CHÈN & SỬA CÔNG THỨC TRỰC QUAN)
    // =========================================================================
    const essayEditorState = {};

    function getVisualState(mode) {
        if (!essayEditorState[mode]) {
            essayEditorState[mode] = { savedRange: null, editingChip: null };
        }
        return essayEditorState[mode];
    }

    function cleanMfLatex(raw) {
        return String(raw || '')
            .replace(/\\placeholder\{\}/g, '')
            .replace(/#0|#\?|#@/g, '')
            .trim();
    }

    function createMathChipElement(mode, tex) {
        const cleanTex = cleanMfLatex(tex);
        const span = document.createElement('span');
        span.className = 'ts-math-chip';
        span.setAttribute('contenteditable', 'false');
        span.setAttribute('data-tex', cleanTex);
        span.title = 'Bấm vào để sửa công thức này';
        span.textContent = `$${cleanTex}$`;
        span.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            editExistingMathChip(mode, span);
        });
        return span;
    }

    function openEquationBar(mode, presetTex) {
        const bar = document.getElementById(`csEqBar_${mode}`);
        const mf = document.getElementById(`csMathField_${mode}`);
        if (!bar || !mf) return;
        bar.classList.remove('hidden');
        if (window.mathVirtualKeyboard) window.mathVirtualKeyboard.hide();
        try { mf.menuItems = []; } catch (e) {}
        if (presetTex !== undefined) {
            mf.value = presetTex;
        }
        mf.focus();
    }

    window.openEquationStudio = function (mode) {
        openEquationBar(mode);
    };

    function editExistingMathChip(mode, chipEl) {
        const st = getVisualState(mode);
        if (st.editingChip && st.editingChip !== chipEl) {
            st.editingChip.classList.remove('is-editing');
        }
        st.editingChip = chipEl;
        chipEl.classList.add('is-editing');
        const btn = document.getElementById(`csMathCommitBtn_${mode}`);
        if (btn) btn.textContent = '✓ Cập nhật (Enter)';
        openEquationBar(mode, chipEl.getAttribute('data-tex') || '');
    }

    window.cancelMathChipEdit = function (mode) {
        const st = getVisualState(mode);
        if (st.editingChip) {
            st.editingChip.classList.remove('is-editing');
            st.editingChip = null;
        }
        const mf = document.getElementById(`csMathField_${mode}`);
        const btn = document.getElementById(`csMathCommitBtn_${mode}`);
        const bar = document.getElementById(`csEqBar_${mode}`);
        if (mf) mf.value = '';
        if (btn) btn.textContent = '✓ Chèn (Enter)';
        if (bar) bar.classList.add('hidden');
        if (window.mathVirtualKeyboard) window.mathVirtualKeyboard.hide();
    };

    window.saveVisualSelection = function (mode) {
        const ed = document.getElementById(`csEssayVisual_${mode}`);
        const sel = window.getSelection();
        if (!ed || !sel || sel.rangeCount === 0) return;
        const range = sel.getRangeAt(0);
        if (ed.contains(range.commonAncestorContainer)) {
            getVisualState(mode).savedRange = range.cloneRange();
        }
    };

    function insertNodeIntoVisualEditor(mode, node) {
        const ed = document.getElementById(`csEssayVisual_${mode}`);
        if (!ed) return;
        const st = getVisualState(mode);
        ed.focus();
        const sel = window.getSelection();
        let range = null;
        if (st.savedRange && ed.contains(st.savedRange.commonAncestorContainer)) {
            range = st.savedRange;
        } else if (sel && sel.rangeCount > 0 && ed.contains(sel.getRangeAt(0).commonAncestorContainer)) {
            range = sel.getRangeAt(0);
        } else {
            range = document.createRange();
            range.selectNodeContents(ed);
            range.collapse(false);
        }
        range.deleteContents();
        range.insertNode(node);
        const spaceAfter = document.createTextNode(' ');
        if (node.nextSibling) node.parentNode.insertBefore(spaceAfter, node.nextSibling);
        else node.parentNode.appendChild(spaceAfter);

        const afterRange = document.createRange();
        afterRange.setStartAfter(spaceAfter);
        afterRange.collapse(true);
        if (sel) {
            sel.removeAllRanges();
            sel.addRange(afterRange);
        }
        st.savedRange = afterRange.cloneRange();
    }

    function insertChipAtVisualCursor(mode, tex) {
        const chip = createMathChipElement(mode, tex);
        insertNodeIntoVisualEditor(mode, chip);
        typesetElement(chip);
        syncVisualToLatex(mode);
    }

    function serializeVisualNode(node) {
        if (!node) return '';
        if (node.nodeType === 3) {
            return (node.nodeValue || '').replace(/\u200B/g, '');
        }
        if (node.nodeType !== 1) return '';
        if (node.classList && node.classList.contains('ts-math-chip')) {
            const tex = (node.getAttribute('data-tex') || '').trim();
            return tex ? `$${tex}$` : '';
        }
        if (node.tagName === 'BR') return '\n';
        let inner = '';
        node.childNodes.forEach(ch => { inner += serializeVisualNode(ch); });
        if (node.tagName === 'DIV' || node.tagName === 'P') {
            return inner + '\n';
        }
        return inner;
    }

    function syncVisualToLatex(mode) {
        const ed = document.getElementById(`csEssayVisual_${mode}`);
        const ta = document.getElementById(`csEssayTextarea_${mode}`);
        if (!ed || !ta) return '';
        let raw = '';
        const children = Array.from(ed.childNodes);
        children.forEach((ch, idx) => {
            const seg = serializeVisualNode(ch);
            if ((ch.tagName === 'DIV' || ch.tagName === 'P') && idx > 0 && raw && !raw.endsWith('\n')) {
                raw += '\n';
            }
            raw += seg;
        });
        raw = raw.replace(/\n+$/g, '').trim();
        ta.value = raw;
        return raw;
    }

    function hydrateVisualFromLatex(mode, rawLatex) {
        const ed = document.getElementById(`csEssayVisual_${mode}`);
        if (!ed) return;
        ed.innerHTML = '';
        const text = String(rawLatex || '');
        if (!text.trim()) return;

        // Parse $$...$$ or $...$ segments cleanly into text nodes + visual chips
        const regex = /(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\\])+\$)/g;
        let lastIdx = 0;
        let match;
        while ((match = regex.exec(text)) !== null) {
            if (match.index > lastIdx) {
                appendTextWithBreaks(ed, text.slice(lastIdx, match.index));
            }
            let tok = match[0];
            if (tok.startsWith('$$') && tok.endsWith('$$')) tok = tok.slice(2, -2);
            else if (tok.startsWith('$') && tok.endsWith('$')) tok = tok.slice(1, -1);
            ed.appendChild(createMathChipElement(mode, tok));
            lastIdx = regex.lastIndex;
        }
        if (lastIdx < text.length) {
            appendTextWithBreaks(ed, text.slice(lastIdx));
        }
        typesetElement(ed);
    }

    function appendTextWithBreaks(container, str) {
        const lines = str.split('\n');
        lines.forEach((ln, idx) => {
            if (ln) container.appendChild(document.createTextNode(ln));
            if (idx < lines.length - 1) container.appendChild(document.createElement('br'));
        });
    }

    function initVisualMathEditor(mode, initialLatex) {
        cancelMathChipEdit(mode);
        hydrateVisualFromLatex(mode, initialLatex);
        const ta = document.getElementById(`csEssayTextarea_${mode}`);
        if (ta) ta.value = initialLatex || '';

        const mf = document.getElementById(`csMathField_${mode}`);
        if (mf && !mf.dataset.tsBound) {
            mf.dataset.tsBound = '1';
            try {
                mf.menuItems = [];
                mf.mathVirtualKeyboardPolicy = 'manual';
                if (window.mathVirtualKeyboard) window.mathVirtualKeyboard.hide();
            } catch (e) {}
            mf.addEventListener('focus', () => {
                if (window.mathVirtualKeyboard) window.mathVirtualKeyboard.hide();
            });
            mf.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    e.stopPropagation();
                    window.commitMathField(mode);
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    window.cancelMathChipEdit(mode);
                }
            });
        }
    }

    window.handleVisualEditorInput = function (mode) {
        const ed = document.getElementById(`csEssayVisual_${mode}`);
        if (ed && ed.innerHTML.trim() === '<br>') ed.innerHTML = '';
        saveVisualSelection(mode);
        syncVisualToLatex(mode);
    };

    window.handleVisualEditorPaste = function (e, mode, exIdx) {
        const items = e.clipboardData?.items || [];
        for (let i = 0; i < items.length; i++) {
            if (items[i].type && items[i].type.startsWith('image/')) {
                const f = items[i].getAsFile();
                if (f) { e.preventDefault(); applyEssayPhotoFile(f, mode, exIdx); return; }
            }
        }
        const txt = e.clipboardData?.getData('text/plain');
        if (txt !== undefined && txt !== '') {
            e.preventDefault();
            if (/\$[^$]+\$/.test(txt)) {
                const regex = /(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\\])+\$)/g;
                let last = 0, m;
                const ed = document.getElementById(`csEssayVisual_${mode}`);
                while ((m = regex.exec(txt)) !== null) {
                    if (m.index > last) insertNodeIntoVisualEditor(mode, document.createTextNode(txt.slice(last, m.index)));
                    let tok = m[0];
                    tok = tok.startsWith('$$') ? tok.slice(2, -2) : tok.slice(1, -1);
                    const chip = createMathChipElement(mode, tok);
                    insertNodeIntoVisualEditor(mode, chip);
                    last = regex.lastIndex;
                }
                if (last < txt.length) insertNodeIntoVisualEditor(mode, document.createTextNode(txt.slice(last)));
                if (ed) typesetElement(ed);
            } else {
                document.execCommand('insertText', false, txt);
            }
            syncVisualToLatex(mode);
        }
    };

    window.syncLatexSourceToVisual = function (mode) {
        const ta = document.getElementById(`csEssayTextarea_${mode}`);
        if (!ta) return;
        hydrateVisualFromLatex(mode, ta.value);
    };

    window.toggleRawLatexSource = function (mode) {
        const wrap = document.getElementById(`csRawSourceWrap_${mode}`);
        const btn = document.getElementById(`csRawToggleBtn_${mode}`);
        if (!wrap) return;
        syncVisualToLatex(mode);
        const hidden = wrap.classList.toggle('hidden');
        if (btn) btn.textContent = hidden ? '</> LaTeX' : '✕ Ẩn LaTeX';
    };

    window.toggleMathSubdrawer = function (mode, which) {
        const symEl = document.getElementById(`csSymbolDrawer_${mode}`);
        const formEl = document.getElementById(`csFormulaDrawer_${mode}`);
        const structEl = document.getElementById(`csStructPalette_${mode}`);
        const symBtn = document.getElementById(`csSymBtn_${mode}`);
        const formBtn = document.getElementById(`csFormBtn_${mode}`);
        if (structEl) structEl.classList.add('hidden');
        document.querySelectorAll(`[id^="csStructBtn_${mode}_"]`).forEach(b => b.classList.remove('is-open'));

        if (which === 'sym') {
            if (formEl) formEl.classList.add('hidden');
            if (formBtn) formBtn.classList.remove('is-open');
            const opened = symEl && !symEl.classList.toggle('hidden');
            if (symBtn) symBtn.classList.toggle('is-open', !!opened);
        } else {
            if (symEl) symEl.classList.add('hidden');
            if (symBtn) symBtn.classList.remove('is-open');
            const opened = formEl && !formEl.classList.toggle('hidden');
            if (formBtn) formBtn.classList.toggle('is-open', !!opened);
            if (opened && formEl) typesetElement(formEl);
        }
    };

    window.toggleStructPalette = function (mode, structIdx) {
        const st = WORD_STRUCTURES[structIdx];
        const pal = document.getElementById(`csStructPalette_${mode}`);
        if (!st || !pal) return;
        const wasSameOpen = !pal.classList.contains('hidden') && pal.dataset.activeKey === st.key;

        document.getElementById(`csSymbolDrawer_${mode}`)?.classList.add('hidden');
        document.getElementById(`csFormulaDrawer_${mode}`)?.classList.add('hidden');
        document.getElementById(`csSymBtn_${mode}`)?.classList.remove('is-open');
        document.getElementById(`csFormBtn_${mode}`)?.classList.remove('is-open');
        document.querySelectorAll(`[id^="csStructBtn_${mode}_"]`).forEach(b => b.classList.remove('is-open'));

        if (wasSameOpen) {
            pal.classList.add('hidden');
            pal.dataset.activeKey = '';
            return;
        }

        pal.dataset.activeKey = st.key;
        document.getElementById(`csStructBtn_${mode}_${st.key}`)?.classList.add('is-open');
        pal.innerHTML = `
            <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-extrabold uppercase tracking-wider cs-accent font-mono">Chọn mẫu ${esc(st.label)}</span>
                <button type="button" onclick="document.getElementById('csStructPalette_${mode}').classList.add('hidden');document.querySelectorAll('[id^=csStructBtn_${mode}_]').forEach(b=>b.classList.remove('is-open'))" class="text-xs cs-muted hover:text-white px-2 py-0.5 cursor-pointer">✕</button>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                ${st.items.map((it, itemIdx) => `
                <button type="button" onclick="pickStructTemplate('${mode}', ${structIdx}, ${itemIdx})" class="cs-tpl-card">
                    <div class="text-sm cs-text">$${it.previewTex}$</div>
                    <div class="text-[10.5px] cs-muted font-semibold leading-tight text-center">${esc(it.name)}</div>
                </button>`).join('')}
            </div>`;
        pal.classList.remove('hidden');
        typesetElement(pal);
    };

    window.pickStructTemplate = function (mode, structIdx, itemIdx) {
        const st = WORD_STRUCTURES[structIdx];
        const it = st && st.items && st.items[itemIdx];
        if (!it) return;
        document.getElementById(`csStructPalette_${mode}`)?.classList.add('hidden');
        document.querySelectorAll(`[id^="csStructBtn_${mode}_"]`).forEach(b => b.classList.remove('is-open'));

        openEquationBar(mode);
        const mf = document.getElementById(`csMathField_${mode}`);
        if (mf) {
            if (typeof mf.executeCommand === 'function') {
                mf.executeCommand(['insert', it.mf]);
            } else {
                mf.value = (mf.value || '') + it.previewTex;
            }
            mf.focus();
        }
    };

    window.commitMathField = function (mode) {
        const mf = document.getElementById(`csMathField_${mode}`);
        if (!mf) return;
        const val = cleanMfLatex(mf.value);
        if (!val) {
            showToast('Hãy gõ công thức trước khi chèn!', 'warn');
            mf.focus();
            return;
        }
        const st = getVisualState(mode);
        if (st.editingChip && document.body.contains(st.editingChip)) {
            const freshChip = createMathChipElement(mode, val);
            st.editingChip.replaceWith(freshChip);
            typesetElement(freshChip);
            syncVisualToLatex(mode);
            cancelMathChipEdit(mode);
            document.getElementById(`csEssayVisual_${mode}`)?.focus();
            return;
        }
        insertChipAtVisualCursor(mode, val);
        cancelMathChipEdit(mode);
    };

    window.insertEssayMath = function (mode, idx, group) {
        let item = null;
        if (group === 'sym_main') item = WORD_SYMBOLS_MAIN[idx];
        else if (group === 'sym_more') item = WORD_SYMBOLS_MORE[idx];
        else if (group === 'form') item = MATH10_FORMULAS[idx];
        if (!item) return;

        if (group === 'sym_more' || group === 'form') {
            document.getElementById(`csSymbolDrawer_${mode}`)?.classList.add('hidden');
            document.getElementById(`csFormulaDrawer_${mode}`)?.classList.add('hidden');
            document.getElementById(`csSymBtn_${mode}`)?.classList.remove('is-open');
            document.getElementById(`csFormBtn_${mode}`)?.classList.remove('is-open');
        }

        const bar = document.getElementById(`csEqBar_${mode}`);
        const mf = document.getElementById(`csMathField_${mode}`);
        const eqBarOpen = bar && !bar.classList.contains('hidden');

        // Nếu đang soạn dở trong thanh công thức trực quan -> chèn ký hiệu vào ngay trong đó
        if (eqBarOpen && mf) {
            if (typeof mf.executeCommand === 'function') {
                mf.executeCommand(['insert', item.tex]);
            } else {
                mf.value = (mf.value || '') + item.tex;
            }
            mf.focus();
            return;
        }

        // Mặc định: chèn thẳng thành công thức đã định dạng vào bài làm!
        insertChipAtVisualCursor(mode, item.tex);
    };

    window.previewEssayMath = function (mode) {
        syncVisualToLatex(mode);
    };

    // =========================================================================
    // INTERACTIVE MATH CANVAS DRAWING PAD (BẢNG VẼ HÌNH TRỰC TIẾP)
    // =========================================================================
    const drawPads = {};

    function drawBackgroundLayer(ctx, w, h, bgMode) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        if (bgMode === 'grid' || bgMode === 'axes') {
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            const step = 28;
            for (let x = step; x < w; x += step) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
            }
            for (let y = step; y < h; y += step) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
            }
        }
        if (bgMode === 'axes') {
            const cx = Math.round(w / 2 / 28) * 28;
            const cy = Math.round(h / 2 / 28) * 28;
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(14, cy); ctx.lineTo(w - 14, cy); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx, h - 14); ctx.lineTo(cx, 14); ctx.stroke();
            ctx.fillStyle = '#334155';
            ctx.beginPath(); ctx.moveTo(w - 10, cy); ctx.lineTo(w - 20, cy - 5); ctx.lineTo(w - 20, cy + 5); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(cx, 10); ctx.lineTo(cx - 5, 20); ctx.lineTo(cx + 5, 20); ctx.closePath(); ctx.fill();
            ctx.font = 'bold 13px sans-serif';
            ctx.fillText('x', w - 22, cy + 16);
            ctx.fillText('y', cx + 10, 22);
            ctx.fillText('O', cx - 15, cy + 15);
        }
    }

    function redrawPad(mode) {
        const pad = drawPads[mode];
        if (!pad) return;
        const { ctx, canvas, bg, strokes } = pad;
        drawBackgroundLayer(ctx, canvas.width, canvas.height, bg);
        strokes.forEach(st => renderStroke(ctx, st));
    }

    function renderStroke(ctx, st) {
        ctx.save();
        ctx.strokeStyle = st.tool === 'eraser' ? '#ffffff' : st.color;
        ctx.fillStyle = st.color;
        ctx.lineWidth = st.tool === 'eraser' ? 14 : 2.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (st.tool === 'pen' || st.tool === 'eraser') {
            if (!st.pts || st.pts.length < 2) { ctx.restore(); return; }
            ctx.beginPath();
            ctx.moveTo(st.pts[0].x, st.pts[0].y);
            for (let i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i].x, st.pts[i].y);
            ctx.stroke();
        } else if (st.tool === 'line' || st.tool === 'arrow') {
            ctx.beginPath();
            ctx.moveTo(st.x1, st.y1);
            ctx.lineTo(st.x2, st.y2);
            ctx.stroke();
            if (st.tool === 'arrow') {
                const ang = Math.atan2(st.y2 - st.y1, st.x2 - st.x1);
                const head = 12;
                ctx.beginPath();
                ctx.moveTo(st.x2, st.y2);
                ctx.lineTo(st.x2 - head * Math.cos(ang - 0.45), st.y2 - head * Math.sin(ang - 0.45));
                ctx.lineTo(st.x2 - head * Math.cos(ang + 0.45), st.y2 - head * Math.sin(ang + 0.45));
                ctx.closePath();
                ctx.fill();
            }
        } else if (st.tool === 'circle') {
            const r = Math.hypot(st.x2 - st.x1, st.y2 - st.y1);
            ctx.beginPath();
            ctx.arc(st.x1, st.y1, r, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    function initDrawPad(mode) {
        const canvas = document.getElementById(`csDrawCanvas_${mode}`);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!drawPads[mode] || drawPads[mode].canvas !== canvas) {
            drawPads[mode] = {
                canvas, ctx,
                bg: 'axes',
                tool: 'pen',
                color: '#0284c7',
                strokes: [],
                drawing: false,
                current: null
            };
            const getPos = (e) => {
                const rect = canvas.getBoundingClientRect();
                const sx = canvas.width / rect.width;
                const sy = canvas.height / rect.height;
                return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
            };
            canvas.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                canvas.setPointerCapture(e.pointerId);
                const p = getPos(e);
                const pad = drawPads[mode];
                pad.drawing = true;
                if (pad.tool === 'pen' || pad.tool === 'eraser') {
                    pad.current = { tool: pad.tool, color: pad.color, pts: [p] };
                } else {
                    pad.current = { tool: pad.tool, color: pad.color, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
                }
            });
            canvas.addEventListener('pointermove', (e) => {
                const pad = drawPads[mode];
                if (!pad || !pad.drawing || !pad.current) return;
                const p = getPos(e);
                if (pad.current.pts) pad.current.pts.push(p);
                else { pad.current.x2 = p.x; pad.current.y2 = p.y; }
                redrawPad(mode);
                renderStroke(pad.ctx, pad.current);
            });
            const finishStroke = () => {
                const pad = drawPads[mode];
                if (!pad || !pad.drawing) return;
                pad.drawing = false;
                if (pad.current) {
                    pad.strokes.push(pad.current);
                    pad.current = null;
                    redrawPad(mode);
                }
            };
            canvas.addEventListener('pointerup', finishStroke);
            canvas.addEventListener('pointercancel', finishStroke);
        }
        redrawPad(mode);
    }

    window.toggleDrawPad = function (mode) {
        const wrap = document.getElementById(`csDrawPadWrap_${mode}`);
        if (!wrap) return;
        wrap.classList.toggle('hidden');
        if (!wrap.classList.contains('hidden')) initDrawPad(mode);
    };
    window.setDrawBg = function (mode, bg) {
        if (!drawPads[mode]) initDrawPad(mode);
        drawPads[mode].bg = bg;
        document.querySelectorAll(`[data-bg="${mode}"]`).forEach(b => b.classList.toggle('is-active', b.dataset.val === bg));
        redrawPad(mode);
    };
    window.setDrawTool = function (mode, tool) {
        if (!drawPads[mode]) initDrawPad(mode);
        drawPads[mode].tool = tool;
        document.querySelectorAll(`[data-tool="${mode}"]`).forEach(b => b.classList.toggle('is-active', b.dataset.val === tool));
    };
    window.setDrawColor = function (mode, color) {
        if (!drawPads[mode]) initDrawPad(mode);
        drawPads[mode].color = color;
    };
    window.undoDrawPad = function (mode) {
        if (!drawPads[mode] || !drawPads[mode].strokes.length) return;
        drawPads[mode].strokes.pop();
        redrawPad(mode);
    };
    window.clearDrawPad = function (mode) {
        if (!drawPads[mode]) return;
        drawPads[mode].strokes = [];
        redrawPad(mode);
    };
    window.saveDrawPadToEssay = function (mode, exIdx) {
        const pad = drawPads[mode];
        if (!pad) return;
        const dataUrl = pad.canvas.toDataURL('image/png');
        state.draftImages[getDraftImageKey(mode, exIdx)] = dataUrl;
        const kbSize = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
        const wrap = document.getElementById(`csPhotoPreviewWrap_${mode}`);
        if (wrap) {
            wrap.classList.remove('hidden');
            wrap.innerHTML = `
            <div class="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <img src="${dataUrl}" alt="Hình vẽ học sinh" onclick="openImgLightbox(this.src, 'Hình vẽ bài làm của em')" class="w-40 h-28 object-contain bg-white rounded-xl border cursor-zoom-in p-1" style="border-color:var(--cs-border-strong);">
                <div class="space-y-1.5 flex-1 min-w-0">
                    <div class="text-xs font-extrabold" style="color:var(--cs-green);">✓ Đã gắn hình vẽ từ bảng (~${kbSize} KB)</div>
                    <p class="text-[11px] cs-muted">Bấm nút <strong>Nộp bài</strong> bên dưới để gửi cả lời giải &amp; hình vẽ cho Giáo viên.</p>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="openImgLightbox(document.querySelector('#csPhotoPreviewWrap_${mode} img').src, 'Hình vẽ bài làm')" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer">Phóng to</button>
                        <button type="button" onclick="clearEssayPhoto('${mode}', ${exIdx})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer text-rose-500 border border-rose-500/40">Xóa hình</button>
                    </div>
                </div>
            </div>`;
        }
        showToast('✓ Đã gắn hình vẽ vào bài! Hãy bấm Nộp bài để lưu.', 'success');
    };

    function compressPhotoToDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
            reader.onload = () => {
                const img = new Image();
                img.onerror = () => reject(new Error('File không phải ảnh hợp lệ.'));
                img.onload = () => {
                    const maxSide = 1600;
                    let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
                    if (Math.max(w, h) > maxSide) {
                        const r = maxSide / Math.max(w, h);
                        w = Math.round(w * r); h = Math.round(h * r);
                    }
                    const cvs = document.createElement('canvas');
                    cvs.width = w; cvs.height = h;
                    const ctx = cvs.getContext('2d');
                    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(img, 0, 0, w, h);
                    let out = cvs.toDataURL('image/jpeg', 0.82);
                    if (out.length > 1800000) out = cvs.toDataURL('image/jpeg', 0.65);
                    resolve(out);
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    async function applyEssayPhotoFile(file, mode, exIdx) {
        if (!file || !file.type || !file.type.startsWith('image/')) {
            showToast('Vui lòng chọn file hình ảnh (JPG, PNG, WEBP).', 'warn');
            return;
        }
        try {
            const dataUrl = await compressPhotoToDataUrl(file);
            state.draftImages[getDraftImageKey(mode, exIdx)] = dataUrl;
            const kbSize = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
            const wrap = document.getElementById(`csPhotoPreviewWrap_${mode}`);
            if (wrap) {
                wrap.classList.remove('hidden');
                wrap.innerHTML = `
                <div class="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <img src="${dataUrl}" alt="Ảnh bài làm" onclick="openImgLightbox(this.src, 'Ảnh bài làm')" class="w-40 h-28 object-cover rounded-xl border cursor-zoom-in" style="border-color:var(--cs-border-strong);">
                    <div class="space-y-1.5 flex-1 min-w-0">
                        <div class="text-xs font-extrabold" style="color:var(--cs-green);">✓ Đã đính kèm ảnh bài làm (~${kbSize} KB)</div>
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="openImgLightbox(document.querySelector('#csPhotoPreviewWrap_${mode} img').src, 'Ảnh bài làm')" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer">Phóng to</button>
                            <button type="button" onclick="clearEssayPhoto('${mode}', ${exIdx})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer text-rose-500 border border-rose-500/40">Xóa ảnh</button>
                        </div>
                    </div>
                </div>`;
            }
            showToast(`Đã gắn ảnh vở (~${kbSize} KB). Bấm Nộp bài để lưu!`, 'success');
        } catch (err) {
            showToast(err.message || 'Lỗi xử lý ảnh.', 'error');
        }
    }
    window.handleEssayPhotoSelect = function (inp, mode, exIdx) {
        const f = inp && inp.files && inp.files[0];
        if (f) applyEssayPhotoFile(f, mode, exIdx);
        if (inp) inp.value = '';
    };
    window.handleEssayPaste = function (e, mode, exIdx) {
        const items = e.clipboardData?.items || [];
        for (let i = 0; i < items.length; i++) {
            if (items[i].type && items[i].type.startsWith('image/')) {
                const f = items[i].getAsFile();
                if (f) { e.preventDefault(); applyEssayPhotoFile(f, mode, exIdx); return; }
            }
        }
    };
    window.clearEssayPhoto = function (mode, exIdx) {
        state.draftImages[getDraftImageKey(mode, exIdx)] = '';
        const wrap = document.getElementById(`csPhotoPreviewWrap_${mode}`);
        if (wrap) { wrap.classList.add('hidden'); wrap.innerHTML = ''; }
    };

    window.submitEssayAnswer = async function (mode, exIdx) {
        const isHw = (mode === 'hw');
        // Đồng bộ công thức đang soạn dở trong MathLive (nếu người dùng quên bấm Chèn vào bài)
        const mf = document.getElementById(`csMathField_${mode}`);
        if (mf && cleanMfLatex(mf.value) !== '') {
            window.commitMathField(mode);
        }
        syncVisualToLatex(mode);
        const ta = document.getElementById(`csEssayTextarea_${mode}`);
        if (!ta) return;
        const txt = ta.value.trim();
        const lid = state.activeLessonId;
        const subKey = isHw ? (100 + exIdx) : exIdx;
        const existingSub = (state.submissionsCache[lid] || {})[subKey] || null;
        const imgData = getCurrentEssayImage(mode, exIdx, existingSub);

        if (!txt && !imgData) {
            showToast('Vui lòng nhập lời giải, vẽ hình hoặc đính kèm ảnh bài làm trước khi nộp!', 'warn');
            return;
        }
        const fd = new FormData();
        fd.append('lesson_id', String(lid));
        fd.append('exercise_idx', String(subKey));
        fd.append('solution_text', txt);
        fd.append('drawing_data', imgData || '');
        fd.append('is_submit', '1');
        try {
            const res = await fetch(`${API_URL}?action=save_submission`, { method: 'POST', body: fd });
            const d = await res.json();
            if (d.success) {
                delete state.draftImages[getDraftImageKey(mode, exIdx)];
                if (!state.submissionsCache[lid]) state.submissionsCache[lid] = {};
                state.submissionsCache[lid][subKey] = {
                    ...(state.submissionsCache[lid][subKey] || {}),
                    status: 'submitted',
                    score: null,
                    solution_text: txt,
                    drawing_data: imgData || '',
                    submitted_at: new Date().toISOString()
                };
                renderActiveStep();
                showToast(d.message || 'Đã nộp bài cho GV (Chờ chấm điểm)!', 'success');
                await loadProgress();
                await loadMySubmissions(lid);
                renderLearnerChrome();
                renderActiveStep();
            } else {
                showToast(d.message || 'Không nộp được bài.', 'error');
            }
        } catch (e) { showToast('Lỗi mạng khi nộp bài.', 'error'); }
    };

    // =========================================================================
    // QUIZ LANDING + FULLSCREEN OMR RUNNER (12 MCQ=3đ + 4 Đ/S=4đ + 6 TLN=3đ = 10đ)
    // =========================================================================
    function renderQuizLandingHtml(lesson, body, topHtml, isHw) {
        const lid = state.activeLessonId;
        const pr = getLessonProgress(lid);
        const passReq = getPassScore(lid);
        const cfg = isHw ? lesson.homework?.exam : lesson.exam;
        if (!cfg) {
            body.innerHTML = topHtml + `<div class="cs-card rounded-2xl p-8 text-center cs-muted text-sm">Chưa có bộ đề trắc nghiệm.</div>`;
            return;
        }
        const mcqN = (cfg.mcq_questions || []).length;
        const tfN = (cfg.true_false_questions || []).length;
        const shN = (cfg.short_answer_questions || []).length;
        const totalN = mcqN + tfN + shN;
        const mins = cfg.time_limit_minutes || 45;

        const isPassed = isHw ? (parseFloat(pr.homework_exam_score || 0) > 0) : !!pr.is_completed;
        const bestScore = isHw ? (pr.homework_exam_score ? parseFloat(pr.homework_exam_score) : null) : (pr.exam_score ? parseFloat(pr.exam_score) : null);
        const attempts = parseInt(pr.exam_attempts || 0, 10);
        const nextLid = getNextLessonId(lid);

        body.innerHTML = topHtml + `
        <div class="cs-card rounded-2xl p-6 sm:p-7 space-y-6">
            <div class="flex flex-wrap items-start justify-between gap-4 border-b cs-divider pb-5">
                <div class="space-y-1.5">
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase font-mono" style="background:var(--cs-amber-soft);color:var(--cs-amber);">
                        ${isHw ? '🏠 Bài tập về nhà Trắc nghiệm — 22 câu • 10,0 điểm' : '📝 Kiểm tra kết thúc bài học — 22 câu • 10,0 điểm'}
                    </span>
                    <div class="flex flex-wrap items-center gap-2.5">
                        <h3 class="text-xl sm:text-2xl font-black cs-text font-heading">
                            ${isHw ? `Trắc nghiệm BTVN — Bài ${LESSON_META[lid].number}` : `Bài kiểm tra Trắc nghiệm — Bài ${LESSON_META[lid].number}`}
                        </h3>
                        ${CAN_EDIT ? `<button type="button" onclick="openAdminExamEditor('${isHw ? 'hw_exam' : 'exam'}')" class="vatly-admin-edit-btn">Sửa đề ${totalN} câu</button>` : ''}
                        ${IS_TEACHER ? `<button type="button" onclick="pushLessonExamToBank(${lid}, ${isHw ? 'true' : 'false'})" class="cs-btn-outline px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer" style="border-color:rgba(16,185,129,0.55);color:var(--cs-green);" title="Lưu trọn bộ câu hỏi, hình ảnh, công thức và đáp án vào Kho đề thi"><span>Lưu vào kho đề</span></button>` : ''}
                    </div>
                    <p class="text-sm cs-muted">
                        ${isHw
                            ? 'Bộ đề 22 câu độc lập với Phần III, bám sát Toán 10 KNTT &amp; bài toán thực tiễn (40% Nhận biết – 30% Thông hiểu – 30% Vận dụng/VDC).'
                            : (nextLid
                                ? `Đạt từ <strong>${passReq} / 10 điểm</strong> để nhận +10 Điểm Checkpoint và tự động mở khóa <strong>Bài ${nextLid}</strong>.`
                                : `Đạt từ <strong>${passReq} / 10 điểm</strong> để hoàn tất xuất sắc khóa học Toán 10 KNTT!`)}
                    </p>
                </div>
                <div class="cs-card-soft rounded-2xl px-5 py-3.5 text-center min-w-[140px]">
                    <div class="text-[11px] font-bold uppercase cs-muted font-mono">Điểm cao nhất</div>
                    <div class="text-2xl font-black font-mono mt-0.5" style="color:${isPassed ? 'var(--cs-green)' : (bestScore ? 'var(--cs-amber)' : 'var(--cs-muted)')};">
                        ${bestScore !== null && bestScore > 0 ? bestScore.toFixed(2) + ' / 10' : '—'}
                    </div>
                    <div class="text-[11px] cs-muted mt-0.5">${isPassed ? (isHw ? '✓ Đã nộp BTVN' : '✓ Đã đạt chuẩn') : (attempts > 0 && !isHw ? attempts + ' lần làm' : 'Chưa làm')}</div>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
                <div class="cs-card-soft rounded-xl p-4 space-y-1">
                    <div class="font-mono text-xs cs-accent font-bold">PHẦN I • 3,0 ĐIỂM</div>
                    <div class="font-extrabold cs-text">${mcqN} câu Trắc nghiệm nhiều lựa chọn</div>
                    <div class="text-xs cs-muted">4 phương án A, B, C, D • 0,25 điểm/câu</div>
                </div>
                <div class="cs-card-soft rounded-xl p-4 space-y-1">
                    <div class="font-mono text-xs font-bold" style="color:var(--cs-green);">PHẦN II • 4,0 ĐIỂM</div>
                    <div class="font-extrabold cs-text">${tfN} câu Trắc nghiệm Đúng / Sai</div>
                    <div class="text-xs cs-muted">4 ý a, b, c, d • 1,0đ/câu (0,1 / 0,25 / 0,5 / 1,0)</div>
                </div>
                <div class="cs-card-soft rounded-xl p-4 space-y-1">
                    <div class="font-mono text-xs font-bold" style="color:var(--cs-amber);">PHẦN III • 3,0 ĐIỂM</div>
                    <div class="font-extrabold cs-text">${shN} câu Trả lời ngắn</div>
                    <div class="text-xs cs-muted">Tự tính &amp; điền đáp án số • 0,5 điểm/câu</div>
                </div>
            </div>

            <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button type="button" onclick="startQuiz(${isHw ? 'true' : 'false'})" class="cs-btn-primary px-7 py-3.5 rounded-full text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer min-h-[46px]">
                    <span></span> <span>${isHw ? `Bắt đầu làm BTVN Trắc nghiệm (${mins} phút)` : `Bắt đầu làm bài kiểm tra (${mins} phút)`}</span>
                </button>
                ${(IS_TEACHER || (!isHw && isPassed && attempts >= 3)) ? `
                <button type="button" onclick="openQuizReview(${isHw ? 'true' : 'false'})" class="cs-btn-outline px-5 py-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
                    <span></span> <span>Hướng dẫn giải chi tiết</span>
                </button>` : ((isHw ? (bestScore > 0) : (attempts > 0)) ? `<button type="button" onclick="openQuizReview(${isHw ? 'true' : 'false'})" class="px-4 py-2.5 rounded-full text-xs font-mono font-bold cs-card-soft cs-muted cursor-pointer">Cần ≥ 3 lần &amp; ≥ ${passReq}đ để mở Hướng dẫn giải</button>` : '')}
                ${!isHw && isPassed && nextLid ? `
                <button type="button" onclick="openLesson(${nextLid}, 'theory')" class="cs-btn-success px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
                    <span>Sang Bài ${nextLid} ngay →</span>
                </button>` : ''}
            </div>

            <div id="quizReviewContainer" class="space-y-4"></div>
        </div>`;
    }

    function enterQuizFullscreenSafe() {
        try {
            const el = document.documentElement;
            const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen;
            if (rfs && !document.fullscreenElement) {
                const p = rfs.call(el);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            }
        } catch (e) {}
    }
    function exitQuizFullscreenSafe() {
        try {
            document.body.style.overflow = '';
            const efs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen;
            if (efs && (document.fullscreenElement || document.webkitFullscreenElement)) {
                const p = efs.call(document);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            }
        } catch (e) {}
    }
    function stopQuizTimer() {
        if (state.quizTimerId) { clearInterval(state.quizTimerId); state.quizTimerId = null; }
    }
    function formatClock(sec) {
        const m = Math.floor(sec / 60), s = sec % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function getQuizDraftId(isHw) {
        return `toan10_${state.activeLessonId}_${isHw ? 'hw' : 'exam'}`;
    }

    function buildToan10QuizOrder(cfg) {
        if (window.TSCourseQuizShuffle && typeof window.TSCourseQuizShuffle.buildToan10ShuffleMap === 'function') {
            return window.TSCourseQuizShuffle.buildToan10ShuffleMap(cfg);
        }
        return {
            version: 1,
            mcq_order: (cfg.mcq_questions || []).map(q => q.id),
            mcq_opt_order: {},
            tf_order: (cfg.true_false_questions || []).map(q => q.id),
            short_order: (cfg.short_answer_questions || []).map(q => q.id)
        };
    }

    function isValidToan10QuizOrder(order, cfg) {
        if (window.TSCourseQuizShuffle && typeof window.TSCourseQuizShuffle.isValidToan10ShuffleMap === 'function') {
            return window.TSCourseQuizShuffle.isValidToan10ShuffleMap(order, cfg);
        }
        return false;
    }

    function applyToan10OrderList(list, orderedIds) {
        if (!Array.isArray(orderedIds) || orderedIds.length !== list.length) return list;
        const byId = {};
        list.forEach(q => { byId[String(q.id)] = q; });
        const ordered = orderedIds.map(id => byId[String(id)]).filter(Boolean);
        return ordered.length === list.length ? ordered : list;
    }

    function saveActiveQuizDraft() {
        if (!state.quizActive || !window.TSQuizStability) return;
        window.TSQuizStability.saveDraft(__TSD_hoc_toan10_online[13], getQuizDraftId(state.quizIsHw), {
            active: true,
            answers: state.quizAnswers,
            remainSec: state.quizRemainSec,
            quizOrder: state.quizOrder || null
        });
    }

    function hydrateActiveQuizSelections() {
        if (!state.quizAnswers) return;
        Object.entries(state.quizAnswers.mcq || {}).forEach(([qid, oi]) => {
            window.recordQuizMcq(Number(qid), Number(oi), false, true);
        });
        Object.entries(state.quizAnswers.tf || {}).forEach(([qid, subMap]) => {
            Object.entries(subMap || {}).forEach(([sid, val]) => {
                window.recordQuizTf(Number(qid), sid, !!val, false, true);
            });
        });
        Object.entries(state.quizAnswers.short || {}).forEach(([qid, val]) => {
            if (String(val || '').trim() !== '') {
                window.recordQuizShort(Number(qid), String(val), null, true);
            }
        });
        updateQuizAnsweredCount();
    }

    window.startQuiz = function (isHw) {
        if (isHw) { beginQuiz(true); return; }
        const lid = state.activeLessonId;
        window.TSExamGate.start({
            course: 'toan10',
            lessonId: lid,
            draftUser: __TSD_hoc_toan10_online[14],
            draftId: getQuizDraftId(false)
        }, (exam) => {
            if (lid !== state.activeLessonId) return;
            if (exam && state.lessonCache[lid]) state.lessonCache[lid].exam = exam;
            beginQuiz(false);
        });
    };

    function beginQuiz(isHw) {
        const lesson = state.lessonCache[state.activeLessonId];
        const cfg = isHw ? lesson?.homework?.exam : lesson?.exam;
        if (!cfg) { showToast('Bài học này chưa có đề trắc nghiệm.', 'warn'); return; }

        if (!isHw) enterQuizFullscreenSafe();
        document.body.style.overflow = 'hidden';

        const draft = window.TSQuizStability
            ? window.TSQuizStability.loadDraft(__TSD_hoc_toan10_online[14], getQuizDraftId(!!isHw))
            : null;

        state.quizActive = true;
        state.quizIsHw = !!isHw;
        state.quizAnswers = (draft && draft.answers)
            ? {
                mcq: Object.assign({}, draft.answers.mcq || {}),
                tf: Object.assign({}, draft.answers.tf || {}),
                short: Object.assign({}, draft.answers.short || {})
            }
            : { mcq: {}, tf: {}, short: {} };
        state.quizOrder = (draft && draft.answers && isValidToan10QuizOrder(draft.quizOrder, cfg))
            ? draft.quizOrder
            : buildToan10QuizOrder(cfg);
        state.quizResult = null;
        state.quizTabSwitches = 0;
        const defaultSec = (cfg.time_limit_minutes || 45) * 60;
        state.quizRemainSec = (draft && Number(draft.remainSec) > 10 && Number(draft.remainSec) <= defaultSec)
            ? Number(draft.remainSec)
            : defaultSec;

        if (window.TSQuizStability) window.TSQuizStability.setExamActive(true);
        saveActiveQuizDraft();

        if (!isHw && window.TeenSchoolsExamLock) {
            window.TeenSchoolsExamLock.activateForCourse({
                courseKey: 'toan10',
                lessonId: state.activeLessonId,
                onViolation: (cnt) => {
                    state.quizTabSwitches = cnt;
                    const el = document.getElementById('tabSwitchCount');
                    if (el) el.textContent = String(cnt);
                },
                onRequestSubmit: () => submitActiveQuiz(false)
            });
        }

        stopQuizTimer();
        state.quizTimerId = setInterval(() => {
            state.quizRemainSec--;
            const el = document.getElementById('csQuizTimer');
            if (el) el.textContent = formatClock(Math.max(0, state.quizRemainSec));
            if (state.quizRemainSec > 0 && state.quizRemainSec % 10 === 0) saveActiveQuizDraft();
            if (state.quizRemainSec <= 0) {
                stopQuizTimer();
                submitActiveQuiz(true);
            }
        }, 1000);

        renderActiveStep();
        if (draft && draft.answers) {
            showToast('🔄 Đã tự động khôi phục các đáp án bạn đã chọn trước đó.', 'info');
        }
    };

    window.toggleQuizOmrSidebar = function (force = null) {
        const sb = document.getElementById('csQuizOmrSidebar');
        if (!sb) return;
        if (force === true) sb.classList.remove('hidden');
        else if (force === false) sb.classList.add('hidden');
        else sb.classList.toggle('hidden');
    };

    function sanitizeShortVal(rawVal) {
        if (typeof window.sanitizeShortAnswerInput === 'function') {
            return window.sanitizeShortAnswerInput(rawVal, 32);
        }
        return String(rawVal || '').replace(/[\u2212\u2013\u2014]/g, '-').slice(0, 32);
    }

    function renderSaCharBoxes(val) {
        const chars = String(val || '').trim().split('');
        const boxCount = Math.max(6, Math.min(12, chars.length));
        let h = '';
        for (let i = 0; i < boxCount; i++) {
            const c = chars[i] || '';
            h += `<span class="sa-char-box ${c ? 'is-filled' : ''}">${esc(c || '·')}</span>`;
        }
        return h;
    }

    function scrollToQuizCard(domId) {
        const el = document.getElementById(domId);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-2', 'ring-sky-400');
        setTimeout(() => el.classList.remove('ring-2', 'ring-sky-400'), 1200);
    }
    window.scrollToQuizCard = scrollToQuizCard;

    function renderActiveQuizRunner(cfg, body, isHw) {
        const order = isValidToan10QuizOrder(state.quizOrder, cfg) ? state.quizOrder : buildToan10QuizOrder(cfg);
        state.quizOrder = order;
        const mcq = applyToan10OrderList(cfg.mcq_questions || [], order.mcq_order);
        const tf = applyToan10OrderList(cfg.true_false_questions || [], order.tf_order);
        const sh = applyToan10OrderList(cfg.short_answer_questions || [], order.short_order);
        const mcqOptsMap = order.mcq_opt_order || {};
        const totalQ = mcq.length + tf.length + sh.length;
        const letters = ['A', 'B', 'C', 'D'];
        const curLessonObj = state.lessonCache[state.activeLessonId] || {};
        const headerTitle = isHw
            ? `BTVN Trắc nghiệm — Bài ${curLessonObj.number || state.activeLessonId}: ${curLessonObj.title || ''}`
            : `Kiểm tra kết thúc — Bài ${curLessonObj.number || state.activeLessonId}: ${curLessonObj.title || ''}`;

        const omrMcq = `
            <div class="px-2 py-1 rounded bg-slate-900/60 border text-[11px] font-bold cs-accent uppercase">Phần I: Nhiều lựa chọn (1–${mcq.length})</div>
            ${mcq.map((q, idx) => {
                const opts = q.options || [];
                const optOrder = (Array.isArray(mcqOptsMap[String(q.id)]) && mcqOptsMap[String(q.id)].length === opts.length)
                    ? mcqOptsMap[String(q.id)]
                    : opts.map((_, i) => i);
                return `
            <div onclick="scrollToQuizCard('qcard-mcq-${q.id}')" class="cs-card-soft rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1.5 cursor-pointer">
                <div class="flex items-center gap-1.5 shrink-0">
                    <span id="omr-dot-mcq-${q.id}" class="w-4 h-4 rounded-full bg-slate-800 text-slate-500 text-[10px] font-black inline-flex items-center justify-center shrink-0">•</span>
                    <span class="text-xs font-mono font-bold cs-text">Câu ${idx + 1}</span>
                </div>
                <div class="flex items-center gap-1" onclick="event.stopPropagation()">
                    ${optOrder.map((origOi, dispOi) => `<button type="button" data-omr-mcq="${q.id}" data-oi="${origOi}" onclick="recordQuizMcq(${q.id}, ${origOi}, true)" class="w-7 h-7 rounded-lg cs-card text-xs font-mono font-bold cs-text cursor-pointer transition">${letters[dispOi] || dispOi}</button>`).join('')}
                </div>
            </div>`;
            }).join('')}`;

        const omrTf = `
            <div class="px-2 py-1 mt-2 rounded bg-slate-900/60 border text-[11px] font-bold uppercase" style="color:var(--cs-green);">Phần II: Đúng / Sai (${tf.length} câu)</div>
            ${tf.map((q, idx) => `
            <div onclick="scrollToQuizCard('qcard-tf-${q.id}')" class="cs-card-soft rounded-xl px-2.5 py-2 space-y-1.5 cursor-pointer">
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-1.5"><span id="omr-dot-tf-${q.id}" class="w-4 h-4 rounded-full bg-slate-800 text-slate-500 text-[10px] font-black inline-flex items-center justify-center shrink-0">•</span><span class="text-xs font-mono font-bold cs-text">Câu ${idx + 1}</span></div>
                    <span class="text-[10px] font-mono cs-muted">Đ / S</span>
                </div>
                <div class="grid grid-cols-2 gap-1.5" onclick="event.stopPropagation()">
                    ${(q.items || []).map((it, ii) => {
                        const sid = it.id || ['a', 'b', 'c', 'd'][ii];
                        return `<div class="flex items-center justify-between cs-card px-2 py-1 rounded-lg">
                            <span class="text-xs font-mono font-bold" style="color:var(--cs-green);">${esc(sid)}</span>
                            <div class="flex items-center gap-1">
                                <button type="button" id="omr-tf-${q.id}-${esc(sid)}-true" onclick="recordQuizTf(${q.id}, '${esc(sid)}', true, true)" class="w-7 h-7 rounded-md cs-card-soft text-xs font-mono font-bold cs-text cursor-pointer">Đ</button>
                                <button type="button" id="omr-tf-${q.id}-${esc(sid)}-false" onclick="recordQuizTf(${q.id}, '${esc(sid)}', false, true)" class="w-7 h-7 rounded-md cs-card-soft text-xs font-mono font-bold cs-text cursor-pointer">S</button>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            </div>`).join('')}`;

        const omrSh = `
            <div class="px-2 py-1 mt-2 rounded bg-slate-900/60 border text-[11px] font-bold uppercase" style="color:var(--cs-amber);">Phần III: Trả lời ngắn (${sh.length} câu)</div>
            ${sh.map((q, idx) => `
            <div onclick="scrollToQuizCard('qcard-sh-${q.id}')" class="cs-card-soft rounded-xl px-2.5 py-2 space-y-1 cursor-pointer">
                <div class="flex items-center gap-1.5"><span id="omr-dot-sh-${q.id}" class="w-4 h-4 rounded-full bg-slate-800 text-slate-500 text-[10px] font-black inline-flex items-center justify-center shrink-0">•</span><span class="text-xs font-mono font-bold cs-text">Câu ${idx + 1}</span></div>
                <input type="text" inputmode="decimal" maxlength="32" data-short-q="${q.id}" onclick="event.stopPropagation()" oninput="recordQuizShort(${q.id}, this.value, this)" placeholder="Tô đáp án..." class="w-full px-2.5 py-1.5 rounded-lg cs-card cs-text font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-amber-500">
            </div>`).join('')}`;

        body.innerHTML = `
        <div id="csQuizFullscreenOverlay" class="fixed inset-0 z-[1200] bg-[#070b13] text-slate-100 flex flex-col overflow-hidden select-none">
            <header class="h-16 px-4 sm:px-6 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                <div class="min-w-0 flex-1">
                    <h3 class="text-sm sm:text-base font-extrabold text-white truncate">${esc(headerTitle)}</h3>
                    <div class="text-xs text-slate-400 font-mono">Đã làm: <strong id="csQuizAnsweredCnt" class="text-sky-300">0</strong>/${totalQ} câu • 10,0 điểm</div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <button type="button" onclick="toggleQuizOmrSidebar()" class="lg:hidden px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs cursor-pointer">Phiếu tô</button>
                    <span class="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm sm:text-base font-black text-sky-300">⏱ <span id="csQuizTimer">${formatClock(state.quizRemainSec)}</span></span>
                    ${!isHw ? `<span class="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs font-bold text-slate-300">Rời tab: <span id="tabSwitchCount" class="text-rose-400 font-black">${state.quizTabSwitches}</span></span>` : ''}
                    <button type="button" onclick="cancelActiveQuiz()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold cursor-pointer">Thoát</button>
                    <button type="button" id="btnSubmitQuizNow" onclick="submitActiveQuiz(false)" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold cursor-pointer shadow-md">Nộp bài</button>
                </div>
            </header>

            <div class="flex-1 flex min-h-0 overflow-hidden relative">
                <div class="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                    <div class="max-w-4xl mx-auto space-y-4 pb-16">
                        <div class="text-xs font-extrabold uppercase tracking-wider cs-accent font-mono px-1">Phần I — Trắc nghiệm nhiều lựa chọn (${mcq.length} câu × 0,25đ = 3,0đ)</div>
                        ${mcq.map((q, idx) => `
                        <div class="cs-card rounded-2xl p-4 sm:p-5 space-y-3" id="qcard-mcq-${q.id}">
                            <div class="flex items-start gap-2.5 flex-wrap">
                                <span class="px-2.5 py-1 rounded-lg font-mono text-xs font-bold shrink-0" style="background:var(--cs-accent-soft);color:var(--cs-accent);">Câu ${idx + 1}</span>
                                ${q.level ? renderLevelPill(q.level) : ''}
                                <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed flex-1 min-w-[200px]">${formatMathText(q.question)}</div>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                ${(Array.isArray(mcqOptsMap[String(q.id)]) && mcqOptsMap[String(q.id)].length === (q.options || []).length ? mcqOptsMap[String(q.id)] : (q.options || []).map((_, i) => i)).map((origOi, dispOi) => {
                                    const opt = (q.options || [])[origOi];
                                    return `
                                <label class="cs-card-soft rounded-xl p-3 flex items-start gap-2.5 cursor-pointer hover:border-sky-500 transition text-sm cs-body">
                                    <input type="radio" name="mcq_${q.id}" value="${origOi}" onchange="recordQuizMcq(${q.id}, ${origOi}, false)" class="mt-1 shrink-0">
                                    <span class="flex-1"><strong class="cs-accent font-mono mr-1.5">${letters[dispOi] || dispOi}.</strong>${formatMathText(opt)}</span>
                                </label>`;
                                }).join('')}
                            </div>
                        </div>`).join('')}

                        <div class="text-xs font-extrabold uppercase tracking-wider font-mono px-1 pt-3" style="color:var(--cs-green);">Phần II — Trắc nghiệm Đúng / Sai (${tf.length} câu × 1,0đ = 4,0đ)</div>
                        ${tf.map((q, idx) => `
                        <div class="cs-card rounded-2xl p-4 sm:p-5 space-y-3" id="qcard-tf-${q.id}">
                            <div class="flex items-start gap-2.5 flex-wrap">
                                <span class="px-2.5 py-1 rounded-lg font-mono text-xs font-bold shrink-0" style="background:var(--cs-green-soft);color:var(--cs-green);">Câu ${idx + 1}</span>
                                ${q.level ? renderLevelPill(q.level) : ''}
                                <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed flex-1 min-w-[200px]">${formatMathText(q.question || '')}</div>
                            </div>
                            <div class="space-y-2">
                                ${(q.items || []).map((it, ii) => {
                                    const sid = it.id || ['a', 'b', 'c', 'd'][ii];
                                    return `
                                    <div class="cs-card-soft rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                        <div class="text-sm cs-body flex-1"><strong class="font-mono mr-1.5" style="color:var(--cs-green);">${esc(sid)})</strong>${formatMathText(it.text || '')}</div>
                                        <div class="flex items-center gap-2 shrink-0">
                                            <label class="cs-card px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 min-h-[36px]" style="color:var(--cs-green);"><input type="radio" name="tf_${q.id}_${esc(sid)}" value="true" onchange="recordQuizTf(${q.id}, '${esc(sid)}', true, false)"> Đúng</label>
                                            <label class="cs-card px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 min-h-[36px] text-rose-500"><input type="radio" name="tf_${q.id}_${esc(sid)}" value="false" onchange="recordQuizTf(${q.id}, '${esc(sid)}', false, false)"> Sai</label>
                                        </div>
                                    </div>`;
                                }).join('')}
                            </div>
                        </div>`).join('')}

                        <div class="text-xs font-extrabold uppercase tracking-wider font-mono px-1 pt-3" style="color:var(--cs-amber);">Phần III — Trắc nghiệm trả lời ngắn (${sh.length} câu × 0,5đ = 3,0đ)</div>
                        ${sh.map((q, idx) => `
                        <div class="cs-card rounded-2xl p-4 sm:p-5 space-y-3" id="qcard-sh-${q.id}">
                            <div class="flex items-start gap-2.5 flex-wrap">
                                <span class="px-2.5 py-1 rounded-lg font-mono text-xs font-bold shrink-0" style="background:var(--cs-amber-soft);color:var(--cs-amber);">Câu ${idx + 1}</span>
                                ${q.level ? renderLevelPill(q.level) : ''}
                                <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed flex-1 min-w-[200px]">${formatMathText(q.question)}</div>
                            </div>
                            <div class="flex flex-wrap items-center gap-3">
                                <input type="text" inputmode="decimal" maxlength="32" data-short-q="${q.id}" placeholder="Nhập kết quả (VD: -3,5 hoặc -3.5)..." oninput="recordQuizShort(${q.id}, this.value, this)" class="w-full sm:w-60 px-4 py-2.5 rounded-xl cs-card-soft cs-text font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-amber-500">
                                <div id="sa-boxes-${q.id}" class="sa-char-boxes" title="Ô hiển thị đáp án chuẩn phiếu tô">${renderSaCharBoxes('')}</div>
                            </div>
                        </div>`).join('')}
                    </div>
                </div>

                <aside id="csQuizOmrSidebar" class="w-80 shrink-0 bg-slate-900/98 border-l border-slate-800 hidden lg:flex flex-col z-20 fixed lg:static inset-y-0 right-0 top-16 lg:top-0">
                    <div class="px-4 py-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between shrink-0">
                        <span class="text-xs font-extrabold uppercase tracking-wider text-white">📋 Phiếu trả lời</span>
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-mono font-bold text-sky-300 bg-slate-900 border border-slate-700 px-2 py-0.5 rounded-lg"><span id="csOmrAnsweredCnt">0</span>/${totalQ}</span>
                            <button type="button" onclick="toggleQuizOmrSidebar(false)" class="lg:hidden text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800 cursor-pointer">✕</button>
                        </div>
                    </div>
                    <div class="flex-1 overflow-y-auto p-2.5 space-y-1.5 bg-slate-950/40">${omrMcq}${omrTf}${omrSh}</div>
                </aside>
            </div>
        </div>`;
    }

    function updateQuizAnsweredCount() {
        const m = Object.keys(state.quizAnswers.mcq).length;
        const t = Object.keys(state.quizAnswers.tf).filter(k => Object.keys(state.quizAnswers.tf[k] || {}).length > 0).length;
        const s = Object.keys(state.quizAnswers.short).filter(k => String(state.quizAnswers.short[k] || '').trim() !== '').length;
        const total = m + t + s;
        const el = document.getElementById('csQuizAnsweredCnt');
        if (el) el.textContent = String(total);
        const omrEl = document.getElementById('csOmrAnsweredCnt');
        if (omrEl) omrEl.textContent = String(total);
    }

    window.recordQuizMcq = function (qid, optIdx, fromSheet, skipSave = false) {
        state.quizAnswers.mcq[qid] = optIdx;
        const r = document.querySelector(`input[name="mcq_${qid}"][value="${optIdx}"]`);
        if (r) {
            r.checked = true;
            document.querySelectorAll(`input[name="mcq_${qid}"]`).forEach(inp => {
                const lbl = inp.closest('label');
                if (lbl) lbl.classList.toggle('ts-opt-selected', inp === r);
            });
        }
        document.querySelectorAll(`[data-omr-mcq="${qid}"]`).forEach(btn => {
            const act = parseInt(btn.getAttribute('data-oi'), 10) === optIdx;
            btn.className = act
                ? 'w-7 h-7 rounded-lg bg-sky-500 text-slate-950 font-mono text-xs font-black cursor-pointer'
                : 'w-7 h-7 rounded-lg cs-card text-xs font-mono font-bold cs-text cursor-pointer';
        });
        const dot = document.getElementById(`omr-dot-mcq-${qid}`);
        if (dot) {
            dot.textContent = '✓';
            dot.className = 'w-4 h-4 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center justify-center shrink-0';
        }
        if (fromSheet) scrollToQuizCard(`qcard-mcq-${qid}`);
        updateQuizAnsweredCount();
        if (!skipSave) saveActiveQuizDraft();
    };

    window.recordQuizTf = function (qid, sid, val, fromSheet, skipSave = false) {
        if (!state.quizAnswers.tf[qid]) state.quizAnswers.tf[qid] = {};
        state.quizAnswers.tf[qid][sid] = val;
        const r = document.querySelector(`input[name="tf_${qid}_${sid}"][value="${val ? 'true' : 'false'}"]`);
        if (r) {
            r.checked = true;
            document.querySelectorAll(`input[name="tf_${qid}_${sid}"]`).forEach(inp => {
                const lbl = inp.closest('label');
                if (!lbl) return;
                lbl.classList.toggle('ts-tf-selected-true', inp.value === 'true' && !!val);
                lbl.classList.toggle('ts-tf-selected-false', inp.value === 'false' && !val);
            });
        }
        const btnT = document.getElementById(`omr-tf-${qid}-${sid}-true`);
        const btnF = document.getElementById(`omr-tf-${qid}-${sid}-false`);
        if (btnT) btnT.className = val ? 'w-7 h-7 rounded-md bg-emerald-500 text-slate-950 font-mono text-xs font-black cursor-pointer' : 'w-7 h-7 rounded-md cs-card-soft text-xs font-mono font-bold cs-text cursor-pointer';
        if (btnF) btnF.className = !val ? 'w-7 h-7 rounded-md bg-rose-500 text-white font-mono text-xs font-black cursor-pointer' : 'w-7 h-7 rounded-md cs-card-soft text-xs font-mono font-bold cs-text cursor-pointer';
        const dot = document.getElementById(`omr-dot-tf-${qid}`);
        const subCnt = Object.keys(state.quizAnswers.tf[qid]).length;
        if (dot) {
            dot.textContent = subCnt >= 4 ? '✓' : String(subCnt);
            dot.className = subCnt >= 4
                ? 'w-4 h-4 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center justify-center shrink-0'
                : 'w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black inline-flex items-center justify-center shrink-0';
        }
        if (fromSheet) scrollToQuizCard(`qcard-tf-${qid}`);
        updateQuizAnsweredCount();
        if (!skipSave) saveActiveQuizDraft();
    };

    window.recordQuizShort = function (qid, val, srcEl, skipSave = false) {
        const clean = sanitizeShortVal(val);
        state.quizAnswers.short[qid] = clean;
        document.querySelectorAll(`[data-short-q="${qid}"]`).forEach(inp => { if (inp !== srcEl) inp.value = clean; });
        if (srcEl && srcEl.value !== clean) srcEl.value = clean;
        const box = document.getElementById(`sa-boxes-${qid}`);
        if (box) box.innerHTML = renderSaCharBoxes(clean);
        const dot = document.getElementById(`omr-dot-sh-${qid}`);
        if (dot) {
            if (clean !== '') {
                dot.textContent = '✓';
                dot.className = 'w-4 h-4 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center justify-center shrink-0';
            } else {
                dot.textContent = '•';
                dot.className = 'w-4 h-4 rounded-full bg-slate-800 text-slate-500 text-[10px] font-black inline-flex items-center justify-center shrink-0';
            }
        }
        updateQuizAnsweredCount();
        if (!skipSave) saveActiveQuizDraft();
    };

    window.cancelActiveQuiz = function () {
        if (!confirm('Thoát khỏi bài kiểm tra? Các đáp án chưa nộp sẽ không được lưu.')) return;
        stopQuizTimer();
        if (window.TSQuizStability) {
            window.TSQuizStability.setExamActive(false);
            window.TSQuizStability.clearDraft(__TSD_hoc_toan10_online[15], getQuizDraftId(state.quizIsHw));
        }
        if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') window.TeenSchoolsExamLock.deactivate();
        exitQuizFullscreenSafe();
        state.quizActive = false;
        renderActiveStep();
    };

    window.submitActiveQuiz = async function (auto) {
        if (!auto && !confirm('Xác nhận nộp bài trắc nghiệm và chấm điểm ngay?')) return;
        stopQuizTimer();
        if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') window.TeenSchoolsExamLock.deactivate();
        exitQuizFullscreenSafe();

        const btn = document.getElementById('btnSubmitQuizNow');
        if (btn) { btn.disabled = true; btn.textContent = 'Đang chấm điểm...'; }

        const fd = new FormData();
        fd.append('lesson_id', String(state.activeLessonId));
        fd.append('is_homework', state.quizIsHw ? '1' : '0');
        fd.append('answers_json', JSON.stringify(state.quizAnswers));
        fd.append('shuffle_map_json', JSON.stringify(state.quizOrder || null));
        if (!state.quizIsHw) fd.append('exam_attempt', window.TSExamGate.attempt('toan10', state.activeLessonId));
        fd.append('tab_switches', String(state.quizTabSwitches || 0));

        try {
            const res = await fetch(`${API_URL}?action=submit_lesson_exam`, { method: 'POST', body: fd });
            const d = await res.json();
            state.quizActive = false;
            state.quizOrder = null;
            if (window.TSQuizStability) {
                window.TSQuizStability.setExamActive(false);
                window.TSQuizStability.clearDraft(__TSD_hoc_toan10_online[16], getQuizDraftId(state.quizIsHw));
            }
            if (!d.success) {
                showToast(d.message || 'Lỗi chấm bài.', 'error');
                renderActiveStep();
                return;
            }
            state.quizResult = d;
            await loadProgress();
            renderLearnerChrome();
            renderActiveStep();
            scrollToCourseTop();
        } catch (e) {
            state.quizActive = false;
            showToast('Lỗi kết nối khi nộp bài.', 'error');
            renderActiveStep();
        }
    };

    function buildRewardBannerHtml(rw) {
        return (typeof window.tsBuildRewardBannerHtml === 'function') ? window.tsBuildRewardBannerHtml(rw, { theme: 'cs' }) : '';
    }

    function renderQuizResultScreen(res, body, isHw) {
        const bd = res.breakdown || {};
        const ok = isHw ? (Number(res.score) >= 5) : !!res.is_passed;
        const nextLid = res.next_lesson_unlocked || null;
        body.innerHTML = `
        <div class="cs-card rounded-2xl p-6 sm:p-8 space-y-5 text-center">
            <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl text-3xl mx-auto" style="background:${ok ? 'var(--cs-green-soft)' : 'var(--cs-amber-soft)'};">
                ${ok ? '🏆' : '📝'}
            </div>
            <div class="space-y-1">
                <div class="text-xs font-extrabold uppercase font-mono" style="color:${ok ? 'var(--cs-green)' : 'var(--cs-amber)'};">
                    ${isHw ? 'KẾT QUẢ BÀI TẬP VỀ NHÀ TRẮC NGHIỆM' : (res.is_passed ? 'ĐẠT CHUẨN — ĐÃ MỞ KHÓA BÀI KẾ TIẾP' : 'CHƯA ĐẠT ĐIỂM CHUẨN')}
                </div>
                <div class="text-4xl font-black font-mono cs-text">${parseFloat(res.score).toFixed(2)}<span class="text-lg cs-muted"> / 10</span></div>
                <p class="text-sm cs-body max-w-xl mx-auto">${esc(res.message || '')}</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-xs sm:text-sm">
                <div class="cs-card-soft rounded-xl p-3.5">
                    <div class="font-mono text-xs cs-accent font-bold">Phần I (12 MCQ)</div>
                    <div class="text-lg font-black font-mono cs-text">${Number(bd.mcq || 0).toFixed(2)} / 3,0đ</div>
                    <div class="text-[11px] cs-muted">Đúng ${bd.mcq_correct || 0}/${bd.mcq_total || 12} câu</div>
                </div>
                <div class="cs-card-soft rounded-xl p-3.5">
                    <div class="font-mono text-xs font-bold" style="color:var(--cs-green);">Phần II (4 Đúng/Sai)</div>
                    <div class="text-lg font-black font-mono cs-text">${Number(bd.true_false || 0).toFixed(2)} / 4,0đ</div>
                    <div class="text-[11px] cs-muted">Trọn 4 ý: ${bd.tf_full || 0}/${bd.tf_total || 4} câu</div>
                </div>
                <div class="cs-card-soft rounded-xl p-3.5">
                    <div class="font-mono text-xs font-bold" style="color:var(--cs-amber);">Phần III (6 TLN)</div>
                    <div class="text-lg font-black font-mono cs-text">${Number(bd.short || 0).toFixed(2)} / 3,0đ</div>
                    <div class="text-[11px] cs-muted">Đúng ${bd.short_correct || 0}/${bd.short_total || 6} câu</div>
                </div>
            </div>
            ${buildRewardBannerHtml(res.reward_info)}
            <div class="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button type="button" onclick="startQuiz(${isHw ? 'true' : 'false'})" class="cs-btn-outline px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer">Làm lại bài</button>
                ${(IS_TEACHER || !!res.answer_key_unlocked) ? `<button type="button" onclick="openQuizReview(${isHw ? 'true' : 'false'})" class="cs-btn-primary px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer">Xem Hướng dẫn giải</button>` : `<span class="px-4 py-2 rounded-full text-xs font-mono font-bold cs-card-soft cs-muted">${esc(res.answer_key_unlock?.reason || `🔒 Cần làm ≥ 3 lần VÀ đạt ≥ ${res.pass_score_required || 7.5}đ để mở Hướng dẫn giải`)}</span>`}
                ${!isHw && nextLid ? `<button type="button" onclick="openLesson(${nextLid}, 'theory')" class="cs-btn-success px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer">Sang Bài ${nextLid} ngay →</button>` : ''}
                ${!isHw ? `<button type="button" onclick="switchStep('homework')" class="cs-btn-outline px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer">Sang IV. Bài tập về nhà</button>` : ''}
            </div>
            <div id="quizReviewContainer" class="text-left space-y-4"></div>
        </div>`;
    }

    window.openQuizReview = async function (isHw) {
        const box = document.getElementById('quizReviewContainer');
        if (!box) return;
        box.innerHTML = `<div class="p-4 text-xs cs-muted text-center">⏳ Đang tải hướng dẫn giải chi tiết...</div>`;
        try {
            const res = await fetch(`${API_URL}?action=get_exam_submission&lesson_id=${state.activeLessonId}&is_homework=${isHw ? 1 : 0}`);
            const d = await res.json();
            if (!d.success) { box.innerHTML = `<div class="p-4 text-xs text-rose-400">${esc(d.message)}</div>`; return; }
            const cfg = d.exam_config || {};
            const details = d.answers?.details || {};
            const sm = d.shuffle_map || d.answers?.shuffle_map || null;
            const revMcq = applyToan10OrderList(cfg.mcq_questions || [], sm?.mcq_order);
            const revTf = applyToan10OrderList(cfg.true_false_questions || [], sm?.tf_order);
            const revSh = applyToan10OrderList(cfg.short_answer_questions || [], sm?.short_order);
            const revMcqOpts = sm?.mcq_opt_order || {};
            const letters = ['A', 'B', 'C', 'D'];
            let html = `<div class="pt-4 border-t cs-divider space-y-3"><h4 class="text-sm sm:text-base font-extrabold cs-text">Hướng dẫn giải chi tiết (${parseFloat(d.score).toFixed(2)}/10đ)</h4>`;

            revMcq.forEach((q, idx) => {
                const det = details.mcq?.[q.id] || {};
                const ok = !!det.is_correct;
                const opts = Array.isArray(q.options) ? q.options : [];
                const optOrder = (Array.isArray(revMcqOpts[String(q.id)]) && revMcqOpts[String(q.id)].length === opts.length)
                    ? revMcqOpts[String(q.id)]
                    : opts.map((_, i) => i);
                const uOrig = (det.user_ans !== undefined && det.user_ans !== null && Number(det.user_ans) >= 0) ? Number(det.user_ans) : -1;
                const dispU = uOrig >= 0 ? optOrder.indexOf(uOrig) : -1;
                const dispC = optOrder.indexOf(Number(q.correct));
                html += `<div class="cs-card-soft rounded-xl p-3.5 text-xs sm:text-sm space-y-1.5" style="border:1px solid ${ok ? '#16a34a' : '#e11d48'};">
                    <div class="font-bold cs-text flex flex-wrap items-center gap-1.5"><span>Phần I • Câu ${idx + 1}:</span>${renderLevelPill(q.level)}<span>${formatMathText(q.question)}</span></div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs pt-1">
                        ${optOrder.map((origOi, dispOi) => {
                            const isC = (origOi === Number(q.correct));
                            const isU = (uOrig >= 0 && origOi === uOrig);
                            const st = isC
                                ? 'border:1px solid #16a34a;background:var(--cs-green-soft);color:var(--cs-green);font-weight:700;'
                                : (isU ? 'border:1px solid #e11d48;background:rgba(225,29,72,0.12);color:#f43f5e;font-weight:700;' : 'opacity:0.85;');
                            return `<div class="p-2 rounded-lg cs-card flex items-start gap-1.5" style="${st}"><strong class="font-mono">${letters[dispOi] || dispOi}.</strong><span class="flex-1">${formatMathText(opts[origOi] || '')}</span>${isC ? '<span>✔</span>' : (isU ? '<span>✘</span>' : '')}</div>`;
                        }).join('')}
                    </div>
                    <div class="flex flex-wrap gap-3 text-xs pt-0.5">
                        <span>Bạn chọn: <strong style="color:${ok ? 'var(--cs-green)' : '#e11d48'};">${dispU >= 0 ? (letters[dispU] || dispU) : 'Bỏ trống'}</strong></span>
                        <span>Đáp án đúng: <strong style="color:var(--cs-green);">${dispC >= 0 ? (letters[dispC] || dispC) : (letters[q.correct] || q.correct)}</strong></span>
                    </div>
                    ${q.explanation ? `<div class="text-xs cs-muted">💡 <strong>Lời giải:</strong> ${formatMathText(q.explanation)}</div>` : ''}
                </div>`;
            });

            revTf.forEach((q, idx) => {
                const det = details.tf?.[q.id] || {};
                const pts = det.points !== undefined ? Number(det.points) : 0;
                html += `<div class="cs-card-soft rounded-xl p-3.5 text-xs sm:text-sm space-y-2" style="border:1px solid ${pts >= 1 ? '#16a34a' : (pts > 0 ? '#d97706' : '#e11d48')};">
                    <div class="font-bold cs-text flex flex-wrap items-center gap-1.5"><span>Phần II • Câu ${idx + 1}:</span>${renderLevelPill(q.level)}<span class="font-mono text-xs cs-accent">(${pts.toFixed(2).replace(/0$/, '')}/1,0đ)</span></div>
                    <div class="cs-body">${formatMathText(q.question || '')}</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                        ${(q.items || []).map((it, ii) => {
                            const sid = it.id || ['a', 'b', 'c', 'd'][ii];
                            const idet = det.items?.[sid] || {};
                            const uVal = idet.user_ans === true ? 'Đ' : (idet.user_ans === false ? 'S' : '—');
                            const cVal = it.is_true ? 'Đúng' : 'Sai';
                            return `<div class="p-2 rounded-lg cs-card flex items-center justify-between gap-2"><span class="flex-1"><strong>${esc(sid)})</strong> ${formatMathText(it.text || '')}</span><span class="font-mono shrink-0" style="color:${idet.is_correct ? 'var(--cs-green)' : '#e11d48'};">${uVal} / ${cVal}</span></div>`;
                        }).join('')}
                    </div>
                    ${q.explanation ? `<div class="text-xs cs-muted">💡 <strong>Lời giải:</strong> ${formatMathText(q.explanation)}</div>` : ''}
                </div>`;
            });

            revSh.forEach((q, idx) => {
                const det = details.short?.[q.id] || {};
                const uAnsRaw = det.user_ans !== undefined ? String(det.user_ans) : String(d.answers?.user_answers?.short?.[q.id] ?? '');
                const accList = Array.isArray(q.accepted_answers) && q.accepted_answers.length ? q.accepted_answers : [q.answer || q.correct || ''].filter(Boolean);
                const ok = (typeof det.is_correct === 'boolean')
                    ? det.is_correct
                    : (uAnsRaw.trim() !== '' && typeof window.compareShortAnswers === 'function' ? window.compareShortAnswers(accList, uAnsRaw) : false);
                const accStr = accList[0] || '';
                html += `<div class="cs-card-soft rounded-xl p-3.5 text-xs sm:text-sm space-y-1.5" style="border:1px solid ${ok ? '#16a34a' : '#e11d48'};">
                    <div class="font-bold cs-text flex flex-wrap items-center gap-1.5"><span>Phần III • Câu ${idx + 1}:</span>${renderLevelPill(q.level)}<span>${formatMathText(q.question)}</span></div>
                    <div class="flex flex-wrap gap-3 text-xs">
                        <span>Bạn điền: <strong style="color:${ok ? 'var(--cs-green)' : '#e11d48'};">${det.user_ans ? esc(det.user_ans) : 'Bỏ trống'}</strong></span>
                        <span>Đáp án đúng: <strong style="color:var(--cs-green);">${esc(accStr)}</strong></span>
                    </div>
                    ${q.explanation ? `<div class="text-xs cs-muted">💡 <strong>Lời giải:</strong> ${formatMathText(q.explanation)}</div>` : ''}
                </div>`;
            });

            html += `</div>`;
            box.innerHTML = html;
            typesetElement(box);
        } catch (e) {
            box.innerHTML = `<div class="p-4 text-xs text-rose-400">Không tải được hướng dẫn giải.</div>`;
        }
    };

    // =========================================================================
    // TEACHER TOOLS: PASS SCORE, PUSH TO BANK, CLASS PROGRESS MATRIX
    // =========================================================================
    window.saveCurrentPassScore = async function () {
        const inp = document.getElementById('teacherPassScoreInput');
        if (!inp) return;
        const fd = new FormData();
        fd.append('lesson_id', String(state.activeLessonId));
        fd.append('pass_score', inp.value);
        try {
            const res = await fetch(`${API_URL}?action=save_pass_score`, { method: 'POST', body: fd });
            const d = await res.json();
            if (d.success) {
                state.passScores = Object.assign({}, state.passScores, d.pass_scores || {});
                showToast(d.message, 'success');
                renderLearnerChrome();
                if (state.activeStep === 'assessment') renderActiveStep();
            } else showToast(d.message || 'Lỗi lưu điểm chuẩn.', 'error');
        } catch (e) { showToast('Lỗi kết nối.', 'error'); }
    };

    window.pushLessonExamToBank = async function (lid, isHw) {
        const m = LESSON_META[lid] || {};
        if (window.TsVatlyTeacherExamTools) {
            const lessonObj = state.lessonCache[lid] || {};
            const cfgObj = isHw ? (lessonObj.homework?.exam || {}) : (lessonObj.exam || {});
            return window.TsVatlyTeacherExamTools.pushExamToBank({
                lid: lid,
                isHw: !!isHw,
                defaultDuration: Number(cfgObj.time_limit_minutes || (isHw ? 30 : 45)),
                apiUrl: API_URL,
                baseUrl: BASE_URL,
                meta: m,
                gradeLabel: 'Toán 10 KNTT',
                showToast: showToast
            });
        }
        const defTitle = `${isHw ? 'BTVN Trắc nghiệm' : 'Đề kiểm tra'} — Bài ${m.number || lid}: ${m.title || ''} (Toán 10 KNTT)`.trim();
        const customTitle = prompt('Tên đề thi lưu vào Kho đề:', defTitle);
        if (!customTitle) return;
        const fd = new FormData();
        fd.append('action', 'push_exam_to_bank');
        fd.append('lesson_id', String(lid));
        fd.append('custom_title', customTitle);
        fd.append('exam_kind', isHw ? 'homework' : 'quiz');
        try {
            const res = await fetch(API_URL, { method: 'POST', body: fd });
            const d = await res.json();
            showToast(d.message || (d.success ? 'Đã lưu vào Kho đề!' : 'Không lưu được đề.'), d.success ? 'success' : 'error');
        } catch (e) { showToast('Lỗi kết nối.', 'error'); }
    };

    window.openClassMatrixModal = function () {
        const m = document.getElementById('classMatrixModal');
        if (!m) return;
        m.classList.remove('hidden');
        loadClassMatrix();
    };
    window.closeClassMatrixModal = function () {
        document.getElementById('classMatrixModal')?.classList.add('hidden');
    };
    window.loadClassMatrix = async function () {
        const body = document.getElementById('classMatrixBody');
        const cid = document.getElementById('matrixClassSelect')?.value || '0';
        body.innerHTML = `<div class="text-center py-8 cs-muted">Đang tải ma trận tiến độ...</div>`;
        try {
            const res = await fetch(`${API_URL}?action=get_class_course_matrix&class_id=${cid}`);
            const d = await res.json();
            if (!d.success) { body.innerHTML = `<div class="text-rose-400 p-4">${esc(d.message)}</div>`; return; }
            const list = d.students || [];
            if (!list.length) { body.innerHTML = `<div class="text-center py-10 cs-muted">Chưa có học sinh nào ghi nhận tiến độ ở lớp này.</div>`; return; }
            const cols = d.ordered_lesson_ids || ORDERED_LESSON_IDS;
            let h = `<div class="overflow-x-auto"><table class="w-full text-left border-collapse">
                <thead><tr class="border-b cs-divider cs-muted font-mono">
                    <th class="py-2 pr-3 sticky left-0" style="background:var(--cs-surface);">Học sinh</th>
                    <th class="py-2 px-2 text-center">Tiến độ</th>
                    <th class="py-2 px-2 text-center">ĐTB</th>
                    ${cols.map(lid => `<th class="py-2 px-1 text-center font-mono" title="${esc(LESSON_META[lid]?.title || '')}">B${lid}</th>`).join('')}
                </tr></thead><tbody class="divide-y" style="border-color:var(--cs-border);">`;
            list.forEach(st => {
                h += `<tr style="border-color:var(--cs-border);">
                    <td class="py-2 pr-3 font-bold cs-text whitespace-nowrap sticky left-0" style="background:var(--cs-surface);">${esc(st.name)} <span class="cs-muted font-mono font-normal">${esc(st.users_id || '')}</span></td>
                    <td class="py-2 px-2 text-center font-mono font-bold cs-accent whitespace-nowrap">${st.completed}/${st.total} (${st.percent}%)</td>
                    <td class="py-2 px-2 text-center font-mono">${st.avg_score !== null ? st.avg_score : '—'}</td>
                    ${cols.map(lid => {
                        const s = st.lessons[lid] || 'none';
                        const bg = s === 'done' ? '#16a34a' : (s === 'doing' ? '#f59e0b' : 'var(--cs-border)');
                        return `<td class="py-2 px-1 text-center"><span class="inline-block w-4 h-4 rounded" style="background:${bg};" title="Bài ${lid}: ${s === 'done' ? 'Đã đạt' : (s === 'doing' ? 'Đang học' : 'Chưa học')}"></span></td>`;
                    }).join('')}
                </tr>`;
            });
            h += `</tbody></table></div>`;
            body.innerHTML = h;
        } catch (e) { body.innerHTML = `<div class="text-rose-400 p-4">Lỗi tải dữ liệu.</div>`; }
    };

    window.openImgLightbox = function (src, alt) {
        const lb = document.getElementById('csImgLightbox');
        const im = document.getElementById('csImgLightboxImg');
        if (!lb || !im) return;
        im.src = src; im.alt = alt || 'Hình phóng to';
        lb.classList.remove('hidden');
    };
    window.closeImgLightbox = function () { document.getElementById('csImgLightbox')?.classList.add('hidden'); };
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') { closeImgLightbox(); closeClassMatrixModal(); }
    });

    if (CAN_EDIT) {
        window.IS_ADMIN = true;
        window.BASE_API_URL = API_URL;
        window.ALL_LESSONS = state.lessonCache;
        try {
            Object.defineProperty(window, 'activeLessonId', { configurable: true, get: () => state.activeLessonId, set: v => { state.activeLessonId = Number(v) || 1; } });
            Object.defineProperty(window, 'activeExerciseIdx', { configurable: true, get: () => state.activeEssayIdx });
            Object.defineProperty(window, 'activeHwTab', { configurable: true, get: () => state.activeHwEssayIdx });
        } catch (e) {}
        window.switchLesson = async function (lid) {
            lid = Number(lid) || state.activeLessonId;
            const fresh = state.lessonCache[lid];
            if (fresh && LESSON_META[lid]) {
                LESSON_META[lid].title = fresh.title || LESSON_META[lid].title;
                LESSON_META[lid].subtitle = fresh.subtitle || LESSON_META[lid].subtitle;
            }
            renderLearnerChrome();
            await renderActiveStep();
        };
    }

    (async function boot() {
        await loadProgress();
        if (window.TeenSchoolsExamLock) {
            window.TeenSchoolsExamLock.mountTeacherToggle('toan10', { isTeacher: IS_TEACHER });
        }
        if (state.view === 'learn') {
            await openLesson(state.activeLessonId, state.activeStep);
        } else {
            renderCourseHome();
        }
    })();
})();
