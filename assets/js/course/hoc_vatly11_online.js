
(function () {
    'use strict';

    const BASE_URL = location.origin;
    const API_URL = BASE_URL + '/api_vatly11_lesson.php';
    const IS_TEACHER = __TSD_hoc_vatly11_online[1];
    const IS_TRIAL_ONLY = __TSD_hoc_vatly11_online[2];
    const INIT_TRIAL_IDS = __TSD_hoc_vatly11_online[3];
    const IS_STRICT_ADMIN = __TSD_hoc_vatly11_online[4];
    const CAN_EDIT = __TSD_hoc_vatly11_online[5];
    const TOTAL_LESSONS = __TSD_hoc_vatly11_online[6];
    const ORDERED_LESSON_IDS = __TSD_hoc_vatly11_online[7];
    const CHAPTERS = __TSD_hoc_vatly11_online[8];
    const LESSON_META = __TSD_hoc_vatly11_online[9];
    const INIT_VIEW = __TSD_hoc_vatly11_online[10];
    const INIT_LESSON = __TSD_hoc_vatly11_online[11];
    const INIT_STEP = __TSD_hoc_vatly11_online[12];

    const STEP_DEFS = [
        { key: 'theory',   num: 1, icon: '📖', label: 'Lý thuyết',   full: 'Video & Lý thuyết trọng tâm', est: '15 phút' },
        { key: 'examples', num: 2, icon: '🧩', label: 'Ví dụ mẫu',   full: 'Phân dạng & Ví dụ mẫu',      est: '15 phút' },
        { key: 'practice', num: 3, icon: '✍️', label: 'Tự luyện',    full: 'Bài tập tự luyện',            est: '15 phút' },
        { key: 'quiz',     num: 4, icon: '📝', label: 'Kiểm tra',    full: 'Kiểm tra đạt chuẩn',         est: '50 phút', graded: true },
        { key: 'homework', num: 5, icon: '🏠', label: 'BTVN',        full: 'Bài tập về nhà (Mở rộng)',   est: '30 phút', bonus: true }
    ];

    const REVIEW_STEP_DEFS = [
        { key: 'theory',       num: 1, icon: '🎬', label: 'Video & Lý thuyết', full: 'Video & Tổng kết chương (Công thức • Chú ý • Bẫy)', est: 'Tổng kết' },
        { key: 'review_mcq',   num: 2, icon: '🔘', label: 'TN 1 lựa chọn',     full: 'Trắc nghiệm 1 lựa chọn (50 câu — 10đ)',             est: '50 câu • 0,2đ' },
        { key: 'review_tf',    num: 3, icon: '✅', label: 'Đúng / Sai',        full: 'Trắc nghiệm Đúng / Sai (10 câu — 10đ)',             est: '10 câu • 1,0đ' },
        { key: 'review_short', num: 4, icon: '🔢', label: 'Trả lời ngắn',      full: 'Bài tập Trả lời ngắn (20 câu — 10đ)',               est: '20 câu • 0,5đ' },
        { key: 'quiz',         num: 5, icon: '🏆', label: 'KT Cuối chương',    full: 'Bài kiểm tra kết thúc chương (28 câu — 10đ)',       est: '28 câu • 50p', graded: true }
    ];

    const SEMESTER_REVIEW_STEP_DEFS = [
        { key: 'theory',         num: 1, icon: '📘', label: 'Sổ tay HK1',        full: 'Tổng kết Học kỳ 1: Chương I & II (Công thức • Chiến thuật • 6 Bẫy)', est: 'Tổng kết HK1' },
        { key: 'review_mcq',     num: 2, icon: '🔘', label: 'TN 1 lựa chọn',     full: 'Trắc nghiệm 1 lựa chọn HK1 (50 câu — 10đ)',                           est: '50 câu • 0,2đ' },
        { key: 'review_tf',      num: 3, icon: '✅', label: 'Đúng / Sai',        full: 'Trắc nghiệm Đúng / Sai HK1 (10 câu — 10đ)',                           est: '10 câu • 1,0đ' },
        { key: 'review_short',   num: 4, icon: '🔢', label: 'Trả lời ngắn',      full: 'Bài tập Trả lời ngắn HK1 (20 câu — 10đ)',                             est: '20 câu • 0,5đ' },
        { key: 'quiz',           num: 5, icon: '🏆', label: 'KT Tổng hợp HK1',   full: 'Bài kiểm tra tổng hợp Học kỳ 1 (28 câu — 10đ)',                       est: '28 câu • 50p', graded: true },
        { key: 'semester_exams', num: 6, icon: '🎯', label: '20 Đề Cuối kỳ 1',   full: 'Bộ 20 Đề ôn tập Cuối học kỳ 1 (40% Biết • 30% Hiểu • 30% Vận dụng)', est: '20 đề chuẩn' }
    ];

    const MOCK_EXAM_STEP_DEFS = [
        { key: 'quiz', num: 1, icon: '🎯', label: 'Đề Cuối kỳ 1', full: 'Đề ôn tập Cuối học kỳ 1 (28 câu — 50 phút)', est: '28 câu • 50p', graded: true }
    ];

    function isReviewLesson(lid) {
        return !!(LESSON_META[lid] && LESSON_META[lid].lesson_type === 'chapter_review');
    }
    function isSemesterReview(lid) {
        return !!(LESSON_META[lid] && LESSON_META[lid].is_semester_review);
    }
    function isMockExam(lid) {
        return !!(LESSON_META[lid] && LESSON_META[lid].lesson_type === 'mock_exam');
    }
    function getStepsForLesson(lid) {
        if (isMockExam(lid)) return MOCK_EXAM_STEP_DEFS;
        if (isSemesterReview(lid)) return SEMESTER_REVIEW_STEP_DEFS;
        return isReviewLesson(lid) ? REVIEW_STEP_DEFS : STEP_DEFS;
    }
    function lessonShortCode(lid) {
        const m = LESSON_META[lid];
        if (!m) return 'Bài ' + lid;
        if (m.lesson_type === 'mock_exam') return m.number_label || ('Đề HK1 - ' + String(m.number).padStart(2, '0'));
        return m.lesson_type === 'chapter_review' ? (m.number_label || 'Ôn tập chương') : ('Bài ' + m.number);
    }
    function getPrevLessonId(lid) {
        const idx = ORDERED_LESSON_IDS.indexOf(Number(lid));
        return idx > 0 ? ORDERED_LESSON_IDS[idx - 1] : null;
    }
    function getNextLessonId(lid) {
        const idx = ORDERED_LESSON_IDS.indexOf(Number(lid));
        return (idx >= 0 && idx + 1 < ORDERED_LESSON_IDS.length) ? ORDERED_LESSON_IDS[idx + 1] : null;
    }

    let state = {
        view: INIT_VIEW,
        progress: {},
        unlocked: IS_TEACHER ? ORDERED_LESSON_IDS.slice() : (IS_TRIAL_ONLY ? INIT_TRIAL_IDS.slice() : Array.from(new Set([1].concat(INIT_TRIAL_IDS)))),
        passScores: {},
        defaultPassScore: 7.5,
        mediaMap: {},
        totalCheckpoint: 0,
        resume: { lesson_id: 1, step: 'theory' },
        homeFilter: 'all',
        expandedChapters: {},
        expandedHomeLessons: {},
        railExpandedChapters: {},
        activeLessonId: INIT_LESSON > 0 ? INIT_LESSON : 1,
        activeStep: INIT_STEP || 'theory',
        lessonCache: {},
        submissionsCache: {},
        activePracticeIdx: 1,
        activeHwMode: 'essay', // essay | exam
        activeHwEssayIdx: 1,
        // Review drill state (50 MCQ / 10 TF / 20 Short per chapter)
        reviewDrillAnswers: {}, // key `${lid}_${type}` -> { qid: val }
        reviewDrillResults: {}, // key `${lid}_${type}` -> server result payload
        reviewLevelFilter: 'all', // all | Nhận biết | Hiểu | Vận dụng | unanswered
        // Active Quiz runner state
        quizActive: false,
        quizIsHw: false,
        quizTimerId: null,
        quizRemainSec: 3000,
        quizAnswers: { mcq: {}, tf: {}, short: {} },
        quizOrder: null,
        quizResult: null,
        quizReviewData: null,
        teacherExamViewMode: null,
        teacherExamViewIsHw: false
    };

    function isVideoVisibleForStudents(media) {
        if (!media) return true;
        if (media.video_visible === undefined || media.video_visible === null) return true;
        return media.video_visible === true || media.video_visible === 1 || media.video_visible === '1' || media.video_visible === 'true';
    }
    function hasEffectiveVideo(media) {
        return !!(media && media.video_url && isVideoVisibleForStudents(media));
    }

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function showToast(msg, type) {
        const el = document.getElementById('csToast');
        if (!el) return;
        el.textContent = msg;
        el.style.background = type === 'error' ? '#dc2626' : (type === 'warn' ? '#d97706' : '#059669');
        el.classList.remove('hidden');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.add('hidden'), 3600);
    }

    window.__tsCourseData = {
        courseTitle: 'Vật lý 11', CHAPTERS, LESSON_META, getLessonProgress, isUnlocked, getStepsForLesson,
        get resumeId() { return state.resume.lesson_id; }
    };

    function isUnlocked(lid) {
        return IS_TEACHER || INIT_TRIAL_IDS.includes(Number(lid)) || state.unlocked.includes(Number(lid));
    }

    function getPassScore(lid) {
        const v = state.passScores[lid];
        return (v !== undefined && v !== null) ? parseFloat(v) : state.defaultPassScore;
    }

    function getLessonProgress(lid) {
        return state.progress[lid] || {
            is_completed: 0, exam_score: 0, exam_attempts: 0, homework_exam_score: 0,
            steps: { theory: false, examples: false, practice: false, quiz: false, homework: false, last_step: 'theory' },
            steps_done_count: 0, steps_total_count: 4
        };
    }

    function formatMathText(raw) {
        return String(raw == null ? '' : raw);
    }

    function typesetElement(el) {
        if (!el) return;
        const run = () => {
            if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
                const p = (window.MathJax.startup && window.MathJax.startup.promise) ? window.MathJax.startup.promise : Promise.resolve();
                p.then(() => {
                    if (window.MathJax.typesetClear) window.MathJax.typesetClear([el]);
                    return window.MathJax.typesetPromise([el]);
                }).catch(() => {});
            } else {
                setTimeout(run, 250);
            }
        };
        run();
    }

    function resolveMediaUrl(u) {
        if (!u) return '';
        if (/^https?:\/\//i.test(u)) return u;
        return BASE_URL + '/' + u.replace(/^\/+/, '');
    }

    function fmtSecMin(sec) {
        const s = Math.max(0, Math.floor(sec || 0));
        return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }

    let _ytPollTimer = null;
    function stopYtWatchPoll() {
        if (_ytPollTimer) { clearInterval(_ytPollTimer); _ytPollTimer = null; }
    }

    function extractYouTubeId(rawUrl) {
        if (!rawUrl) return '';
        let u = String(rawUrl).trim();
        const ifr = u.match(/src\s*=\s*["']([^"']+)["']/i);
        if (ifr) u = ifr[1];
        const m = u.match(/(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
        return m ? m[1] : '';
    }

    function renderVideoEmbed(url, title, lid, isAiVideo, mediaCfg) {
        if (!url) return '';
        const cfg = mediaCfg || (state.mediaMap && state.mediaMap[lid]) || {};
        const vtt = cfg.vtt_url || cfg.vtt || cfg.subtitle_url || '';
        const fullUrl = resolveMediaUrl(url);
        let embedHtml = '';
        let isHtml5 = false;
        let isYouTube = false;
        const ytId = extractYouTubeId(url);
        if (ytId) {
            isYouTube = true;
            const ytStart = Math.max(0, parseInt(cfg.yt_start || 0, 10) || 0);
            const ytCc = cfg.yt_cc === undefined ? true : !!Number(cfg.yt_cc);
            const ytRelSame = cfg.yt_rel_same_channel === undefined ? true : !!Number(cfg.yt_rel_same_channel);
            const q = new URLSearchParams({
                rel: ytRelSame ? '0' : '1',
                hl: 'vi',
                modestbranding: '1',
                playsinline: '1'
            });
            if (/^https?:\/\//i.test(window.location.origin)) {
                q.set('enablejsapi', '1');
                q.set('origin', window.location.origin);
            }
            if (ytCc) {
                q.set('cc_load_policy', '1');
                q.set('cc_lang_pref', 'vi');
            }
            if (ytStart > 0) q.set('start', String(ytStart));
            embedHtml = `<iframe id="csLessonYtIframe" src="https://www.youtube.com/embed/${esc(ytId)}?${q.toString()}" title="${esc(title || 'Video bài giảng')}" class="w-full h-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe>`;
        } else if (/facebook\.com\/(reel|watch|.*\/videos)/i.test(url)) {
            embedHtml = `<iframe src="https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false" title="${esc(title || 'Video bài giảng')}" class="w-full h-full border-0" allowfullscreen loading="lazy"></iframe>`;
        } else if (/\.(mp4|webm)(\?|$)/i.test(url)) {
            isHtml5 = true;
            const sepFull = fullUrl.includes('?') ? '&' : '?';
            const noDlAttrs = IS_STRICT_ADMIN ? '' : ' controlsList="nodownload noremoteplayback" disablePictureInPicture draggable="false"';
            // KHÔNG gắn <track default> để phụ đề trình duyệt không bao giờ đè che nội dung slide; phụ đề hiển thị ở thanh riêng bên dưới video
            embedHtml = `<video id="csLessonVideo" data-vtt="${esc(vtt)}" controls${noDlAttrs} preload="metadata" playsinline class="w-full h-full bg-black">
                <source src="${esc(fullUrl)}${sepFull}v=20261128" type="video/mp4">
            </video>`;
        } else {
            const vidVisNow = isVideoVisibleForStudents(cfg);
            return `<div class="cs-card-soft rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div class="text-sm font-bold cs-text">🎬 ${esc(title || 'Video bài giảng đính kèm')}</div>
                <div class="flex flex-wrap items-center gap-2">
                    ${IS_TEACHER ? `<button type="button" id="csVideoVisibilityBtn" onclick="toggleLessonVideoVisibility(${lid})" class="px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer border transition" style="${vidVisNow ? 'background:var(--cs-green-soft);color:var(--cs-green);border-color:rgba(22,163,74,0.45);' : 'background:var(--cs-amber-soft);color:var(--cs-amber);border-color:rgba(245,158,11,0.55);'}" title="Bật hoặc Tắt hiển thị Video ở giao diện học sinh">${vidVisNow ? 'Bật Video (HS): Đang hiện' : 'Bật Video (HS): Đang ẩn'}</button>` : ''}
                    <a href="${esc(fullUrl)}" target="_blank" rel="noopener" class="cs-btn-primary px-4 py-2 rounded-full text-xs font-bold">Mở Video ↗</a>
                </div>
            </div>`;
        }

        const savedPct = parseInt(localStorage.getItem('ts_vl11_vpct_' + lid) || '0', 10) || 0;
        const subOn = localStorage.getItem('ts_vl11_sub_on') !== '0';
        const watchHref = isYouTube ? `https://www.youtube.com/watch?v=${encodeURIComponent(ytId)}` : fullUrl;
        const vidVisNow = isVideoVisibleForStudents(cfg);
        return `
            <div class="cs-card rounded-2xl overflow-hidden" id="csVideoPlayerCard">
                <div class="px-4 py-3 border-b cs-divider flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2 min-w-0">
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold font-mono" style="background:var(--cs-accent-soft);color:var(--cs-accent);">
                            ${isYouTube ? '▶ YouTube HD' : (isAiVideo ? '🎬 Video Bài Giảng • 1080p' : '🎬 Video Bài Giảng')}
                        </span>
                        <span class="text-xs sm:text-sm font-extrabold cs-text truncate">${esc(title || 'Video bài giảng trực quan')}</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-2 shrink-0">
                        ${isHtml5 && vtt ? `
                        <button type="button" id="csVideoSubToggleBtn" onclick="toggleCsSubtitles()" class="cs-step-btn ${subOn ? 'is-active' : ''} px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer min-h-[30px]" aria-pressed="${subOn ? 'true' : 'false'}" title="Bật hoặc tắt thanh phụ đề bên dưới video">
                            <span></span> <span id="csVideoSubToggleLbl">${subOn ? 'Phụ đề: Bật' : 'Phụ đề: Tắt'}</span>
                        </button>` : ''}
                        ${(isHtml5 || isYouTube) ? `
                        <span id="csVideoWatchBadge" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold" style="background:${savedPct >= 80 ? 'var(--cs-green-soft)' : 'var(--cs-surface-2)'};color:${savedPct >= 80 ? 'var(--cs-green)' : 'var(--cs-muted)'};">
                            ${savedPct >= 80 ? '✓ Đã xem ' + savedPct + '%' : 'Đã xem ' + savedPct + '%'}
                        </span>` : ''}
                        ${isHtml5 ? `
                        <select id="csVideoSpeedSel" onchange="setCsVideoSpeed(this.value)" aria-label="Tốc độ phát video" class="px-2 py-1 rounded-lg text-[11px] font-mono font-bold cs-card-soft cs-text cursor-pointer">
                            <option value="0.85">0.85x</option>
                            <option value="1" selected>1.0x</option>
                            <option value="1.25">1.25x</option>
                            <option value="1.5">1.5x</option>
                        </select>` : ''}
                        ${IS_TEACHER ? `
                        <button type="button" id="csVideoVisibilityBtn" onclick="toggleLessonVideoVisibility(${lid})" class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer min-h-[30px] border transition" style="${vidVisNow ? 'background:var(--cs-green-soft);color:var(--cs-green);border-color:rgba(22,163,74,0.45);' : 'background:var(--cs-amber-soft);color:var(--cs-amber);border-color:rgba(245,158,11,0.55);'}" title="Bật hoặc Tắt hiển thị Video ở giao diện học sinh">
                            <span>${vidVisNow ? '' : ''}</span> <span>${vidVisNow ? 'Hiện Video (HS)' : 'Đang ẩn (HS)'}</span>
                        </button>` : ''}
                        ${isYouTube && IS_TEACHER ? `<a href="${esc(watchHref)}" target="_blank" rel="noopener" class="text-xs cs-muted hover:underline">Mở trên YouTube ↗</a>` : (!isYouTube && IS_STRICT_ADMIN ? `<a href="${esc(watchHref)}" target="_blank" rel="noopener" class="text-xs cs-muted hover:underline">Mở tab mới ↗</a>` : '')}
                    </div>
                </div>
                <div class="aspect-video w-full bg-black"${IS_STRICT_ADMIN ? '' : ''}>${embedHtml}</div>
                ${(isHtml5 || isYouTube) ? `
                <div class="w-full h-1.5" style="background:var(--cs-border);">
                    <div id="csVideoWatchBar" class="h-full transition-all duration-300" style="width:${Math.min(100, savedPct)}%;background:${savedPct >= 80 ? '#16a34a' : 'var(--cs-accent-solid)'};"></div>
                </div>` : ''}
                ${isHtml5 && vtt ? `
                <div id="csVideoSubtitleBar" class="${subOn ? '' : 'hidden'} px-4 py-2.5 border-t cs-divider text-center text-xs sm:text-sm font-medium cs-text min-h-[44px] flex items-center justify-center leading-relaxed" style="background:var(--cs-surface-2);">
                    <span id="csVideoSubtitleText" class="cs-muted">Bấm phát video để xem phụ đề đồng bộ (hiển thị bên dưới, không che hình)</span>
                </div>` : ''}
                ${isHtml5 && IS_TEACHER ? `<div id="csVideoChaptersWrap" class="hidden p-4 border-t cs-divider space-y-3"></div>` : ''}
            </div>`;
    }

    function hydrateYouTubeVideo(lid) {
        stopYtWatchPoll();
        const ifr = document.getElementById('csLessonYtIframe');
        if (!ifr) return;
        const pctKey = 'ts_vl11_vpct_' + lid;
        let maxPct = parseInt(localStorage.getItem(pctKey) || '0', 10) || 0;
        let autoNotified = maxPct >= 85;

        const attach = () => {
            if (!window.YT || !window.YT.Player || !document.getElementById('csLessonYtIframe')) return;
            try {
                const player = new YT.Player('csLessonYtIframe', {
                    events: {
                        onStateChange: (ev) => {
                            if (ev.data === YT.PlayerState.PLAYING) {
                                stopYtWatchPoll();
                                _ytPollTimer = setInterval(() => {
                                    if (!document.getElementById('csLessonYtIframe')) { stopYtWatchPoll(); return; }
                                    try {
                                        const dur = player.getDuration ? player.getDuration() : 0;
                                        const cur = player.getCurrentTime ? player.getCurrentTime() : 0;
                                        if (dur > 0) {
                                            const pct = Math.min(100, Math.round((cur / dur) * 100));
                                            if (pct > maxPct) {
                                                maxPct = pct;
                                                try { localStorage.setItem(pctKey, String(maxPct)); } catch (e) {}
                                                const bar = document.getElementById('csVideoWatchBar');
                                                const badge = document.getElementById('csVideoWatchBadge');
                                                if (bar) {
                                                    bar.style.width = maxPct + '%';
                                                    if (maxPct >= 80) bar.style.background = '#16a34a';
                                                }
                                                if (badge) {
                                                    badge.textContent = maxPct >= 80 ? `✓ Đã xem ${maxPct}%` : `Đã xem ${maxPct}%`;
                                                    if (maxPct >= 80) {
                                                        badge.style.background = 'var(--cs-green-soft)';
                                                        badge.style.color = 'var(--cs-green)';
                                                    }
                                                }
                                                if (maxPct >= 85 && !autoNotified) {
                                                    autoNotified = true;
                                                    showToast('🎉 Em đã xem xong Video bài giảng YouTube! Bấm nút bên dưới để sang Ví dụ mẫu nhé.', 'success');
                                                }
                                            }
                                        }
                                    } catch (e) {}
                                }, 1500);
                            } else if (ev.data === YT.PlayerState.PAUSED || ev.data === YT.PlayerState.ENDED) {
                                if (ev.data === YT.PlayerState.ENDED) {
                                    maxPct = 100;
                                    try { localStorage.setItem(pctKey, '100'); } catch (e) {}
                                    const bar = document.getElementById('csVideoWatchBar');
                                    const badge = document.getElementById('csVideoWatchBadge');
                                    if (bar) { bar.style.width = '100%'; bar.style.background = '#16a34a'; }
                                    if (badge) { badge.textContent = '✓ Đã xem 100%'; badge.style.background = 'var(--cs-green-soft)'; badge.style.color = 'var(--cs-green)'; }
                                }
                                stopYtWatchPoll();
                            }
                        }
                    }
                });
            } catch (e) {}
        };

        if (window.YT && window.YT.Player) {
            attach();
        } else {
            const prevCb = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
                if (typeof prevCb === 'function') try { prevCb(); } catch (e) {}
                attach();
            };
            if (!document.getElementById('tsYtIframeApiScript')) {
                const sc = document.createElement('script');
                sc.id = 'tsYtIframeApiScript';
                sc.src = 'https://www.youtube.com/iframe_api';
                sc.async = true;
                document.head.appendChild(sc);
            }
        }
    }

    window.toggleCsSubtitles = function () {
        const cur = localStorage.getItem('ts_vl11_sub_on') !== '0';
        const next = !cur;
        try { localStorage.setItem('ts_vl11_sub_on', next ? '1' : '0'); } catch (e) {}
        const bar = document.getElementById('csVideoSubtitleBar');
        const btn = document.getElementById('csVideoSubToggleBtn');
        const lbl = document.getElementById('csVideoSubToggleLbl');
        if (bar) bar.classList.toggle('hidden', !next);
        if (btn) {
            btn.classList.toggle('is-active', next);
            btn.setAttribute('aria-pressed', next ? 'true' : 'false');
        }
        if (lbl) lbl.textContent = next ? 'Phụ đề: Bật' : 'Phụ đề: Tắt';
    };

    function parseVttCues(vttText) {
        const cues = [];
        const blocks = String(vttText || '').replace(/\r/g, '').split(/\n\n+/);
        const toSec = (t) => {
            const p = t.trim().split(':').map(Number);
            return p.length === 3 ? (p[0] * 3600 + p[1] * 60 + p[2]) : (p[0] * 60 + p[1]);
        };
        for (const b of blocks) {
            const lines = b.split('\n').map(l => l.trim()).filter(Boolean);
            const ti = lines.findIndex(l => l.includes('-->'));
            if (ti === -1) continue;
            const [sStr, eStr] = lines[ti].split('-->');
            const text = lines.slice(ti + 1).join(' ').trim();
            if (text) cues.push({ start: toSec(sStr), end: toSec(eStr), text });
        }
        return cues;
    }

    window.setCsVideoSpeed = function (val) {
        const v = document.getElementById('csLessonVideo');
        if (v) v.playbackRate = parseFloat(val) || 1.0;
    };

    window.seekCsVideo = function (sec) {
        const v = document.getElementById('csLessonVideo');
        if (!v) return;
        v.currentTime = Math.max(0, parseFloat(sec) || 0);
        v.play().catch(() => {});
    };

    async function hydrateHtml5Video(lid, url) {
        const v = document.getElementById('csLessonVideo');
        if (!v || !url) return;
        const posKey = 'ts_vl11_vpos_' + lid;
        const pctKey = 'ts_vl11_vpct_' + lid;
        let maxPct = parseInt(localStorage.getItem(pctKey) || '0', 10) || 0;
        let autoNotified = maxPct >= 85;
        let chaptersData = [];
        let vttCues = [];

        // Only request tracks explicitly supplied with the lesson.
        if (v.dataset.vtt) {
            fetch(resolveMediaUrl(v.dataset.vtt)).then(r => r.ok ? r.text() : '').then(txt => {
                if (txt) vttCues = parseVttCues(txt);
            }).catch(() => {});
        }

        // Khôi phục đúng giây đang xem dở
        v.addEventListener('loadedmetadata', () => {
            const savedPos = parseFloat(localStorage.getItem(posKey) || '0') || 0;
            if (savedPos > 3 && v.duration && savedPos < v.duration - 4) {
                v.currentTime = savedPos;
            }
        });

        let lastSaveTs = 0;
        v.addEventListener('timeupdate', () => {
            if (!v.duration || !isFinite(v.duration)) return;
            const now = Date.now();
            const curPct = Math.min(100, Math.round((v.currentTime / v.duration) * 100));
            if (curPct > maxPct) {
                maxPct = curPct;
                try { localStorage.setItem(pctKey, String(maxPct)); } catch (e) {}
                const badge = document.getElementById('csVideoWatchBadge');
                const bar = document.getElementById('csVideoWatchBar');
                if (badge) {
                    badge.textContent = (maxPct >= 80 ? '✓ Đã xem ' : 'Đã xem ') + maxPct + '%';
                    if (maxPct >= 80) { badge.style.background = 'var(--cs-green-soft)'; badge.style.color = 'var(--cs-green)'; }
                }
                if (bar) {
                    bar.style.width = maxPct + '%';
                    if (maxPct >= 80) bar.style.background = '#16a34a';
                }
                if (maxPct >= 85 && !autoNotified) {
                    autoNotified = true;
                    showToast('✓ Bạn đã xem xong video bài giảng! Bấm "Đánh dấu hoàn thành" để sang Ví dụ mẫu.', 'success');
                }
            }
            if (now - lastSaveTs > 2000) {
                lastSaveTs = now;
                try { localStorage.setItem(posKey, String(Math.floor(v.currentTime))); } catch (e) {}
            }
            // Highlight chương hiện tại trong video
            if (chaptersData.length) {
                let activeIdx = 0;
                for (let i = 0; i < chaptersData.length; i++) {
                    if (v.currentTime >= chaptersData[i].start - 0.3) activeIdx = i;
                }
                document.querySelectorAll('.cs-vchap-btn').forEach((btn, i) => {
                    btn.classList.toggle('is-active', i === activeIdx);
                });
            }
            // Cập nhật thanh phụ đề đồng bộ bên dưới video (không che slide)
            if (vttCues.length) {
                const t = v.currentTime;
                const cue = vttCues.find(c => t >= c.start - 0.15 && t <= c.end + 0.15);
                const subEl = document.getElementById('csVideoSubtitleText');
                if (subEl) {
                    if (cue) { subEl.textContent = cue.text; subEl.classList.remove('cs-muted'); }
                    else if (!v.paused) { subEl.textContent = ''; }
                }
            }
        });

        // Tải mốc chương & transcript tương tác (_chapters.json) — chỉ hiển thị cho Giáo viên/Admin
        if (!IS_TEACHER) return;
        const chapBase = resolveMediaUrl(url).replace(/\.(mp4|webm)(\?.*)?$/i, '_chapters.json');
        const chapUrl = chapBase + (chapBase.includes('?') ? '&' : '?') + 'v=20261128';
        try {
            const r = await fetch(chapUrl);
            if (!r.ok) return;
            const d = await r.json();
            chaptersData = d.chapters || [];
            if (!chaptersData.length) return;
            const wrap = document.getElementById('csVideoChaptersWrap');
            if (!wrap) return;
            wrap.classList.remove('hidden');
            wrap.innerHTML = `
                <div class="space-y-2">
                    <div class="text-[11px] font-extrabold uppercase tracking-wider cs-muted font-mono">⏱ Mục lục phân đoạn trong Video (Bấm để tua nhanh)</div>
                    <div class="flex flex-wrap gap-1.5">
                        ${chaptersData.map((ch, i) => `
                            <button type="button" onclick="seekCsVideo(${ch.start})" class="cs-vchap-btn cs-step-btn ${i === 0 ? 'is-active' : ''} px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                                <span class="font-mono text-[11px] cs-accent">${fmtSecMin(ch.start)}</span>
                                <span>${esc(ch.label)}</span>
                            </button>`).join('')}
                    </div>
                </div>
                <details class="cs-card-soft rounded-xl overflow-hidden">
                    <summary class="px-3.5 py-2.5 text-xs font-extrabold cs-text cursor-pointer select-none flex items-center justify-between">
                        <span>🗣️ Lời thuyết minh đồng bộ (Transcript — bấm vào đoạn bất kỳ để nghe)</span>
                        <span class="cs-muted">▼</span>
                    </summary>
                    <div class="px-3.5 pb-3.5 pt-2 border-t cs-divider space-y-2 max-h-60 overflow-y-auto cs-scroll">
                        ${chaptersData.map(ch => `
                            <button type="button" onclick="seekCsVideo(${ch.start})" class="w-full text-left p-2 rounded-lg hover:bg-sky-500/10 transition flex items-start gap-2.5 cursor-pointer text-xs cs-body">
                                <span class="font-mono font-bold cs-accent shrink-0 pt-0.5">${fmtSecMin(ch.start)}</span>
                                <span class="leading-relaxed">${esc(ch.narration)}</span>
                            </button>`).join('')}
                    </div>
                </details>`;
        } catch (e) {}
    }

    // =========================================================================
    // LOAD PROGRESS FROM EXISTING API
    // =========================================================================
    async function loadProgress() {
        const prevBanner = document.getElementById('tsProgressLoadErrBanner');
        if (prevBanner) prevBanner.remove();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        try {
            const res = await fetch(`${API_URL}?action=get_student_progress`, { signal: controller.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (!data.success) throw new Error(data.message || 'Không tải được dữ liệu tiến trình.');
            state.progress = data.progress || {};
            state.unlocked = (data.unlocked_lessons || [1]).map(Number);
            state.passScores = data.pass_scores || {};
            state.defaultPassScore = parseFloat(data.default_pass_score || 7.5);
            state.mediaMap = data.lesson_media || {};
            state.totalCheckpoint = parseInt(data.total_checkpoint || 0, 10);
            if (data.resume && data.resume.lesson_id) {
                state.resume = {
                    lesson_id: Number(data.resume.lesson_id),
                    step: data.resume.step || 'theory'
                };
            }
            // Mặc định khi mới vào trang tổng quan khóa học, tất cả các chương đều thu gọn (học sinh tự bấm mũi tên để xổ xuống)
        } catch (e) {
            console.error('Lỗi tải tiến trình khóa học:', e);
            const banner = document.createElement('div');
            banner.id = 'tsProgressLoadErrBanner';
            banner.className = 'fixed bottom-4 right-4 z-50 max-w-sm bg-rose-950/95 border border-rose-500/50 text-rose-100 px-4 py-3 rounded-2xl shadow-2xl text-xs flex items-center gap-3 backdrop-blur-md';
            const msgText = (e && e.name === 'AbortError') ? 'Kết nối tải tiến trình quá chậm (12s).' : (e?.message || 'Không thể tải tiến trình học.');
            banner.innerHTML = `<span class="flex-1">⚠️ ${msgText}</span><button type="button" onclick="loadProgress().then(()=>renderCourseHome())" class="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold shrink-0 cursor-pointer">Thử tải lại</button>`;
            document.body?.appendChild(banner);
        } finally {
            clearTimeout(timer);
        }
    }

    // =========================================================================
    // RENDER COURSE HOME (COURSERA COURSE OVERVIEW)
    // =========================================================================
    function renderCourseHome() {
        let completedLessons = 0;
        let completedSteps = 0;
        let totalSteps = 0;

        ORDERED_LESSON_IDS.forEach(lid => {
            const pr = getLessonProgress(lid);
            if (pr.is_completed) completedLessons++;
            completedSteps += (pr.steps_done_count || 0);
            totalSteps += isMockExam(lid) ? 1 : (isReviewLesson(lid) ? 5 : 4);
        });

        const pct = TOTAL_LESSONS > 0 ? Math.round((completedLessons / TOTAL_LESSONS) * 100) : 0;
        const circle = document.getElementById('heroProgressCircle');
        if (circle) {
            const circ = 263.89;
            circle.style.strokeDashoffset = String(circ - (circ * pct / 100));
        }
        const pctEl = document.getElementById('heroPercentText');
        if (pctEl) pctEl.textContent = pct + '%';
        document.getElementById('heroLessonsDone').textContent = `${completedLessons}/${TOTAL_LESSONS}`;
        document.getElementById('heroStepsDone').textContent = `${completedSteps}/${totalSteps}`;
        document.getElementById('heroCheckpoint').textContent = `${state.totalCheckpoint}/${TOTAL_LESSONS * 10}`;

        // Resume Card
        const rLid = state.resume.lesson_id || 1;
        const rStep = state.resume.step || (isMockExam(rLid) ? 'quiz' : 'theory');
        const rMeta = LESSON_META[rLid] || LESSON_META[1];
        const rProg = getLessonProgress(rLid);
        const rStepList = getStepsForLesson(rLid);
        const stepDef = rStepList.find(s => s.key === rStep) || rStepList[0];
        const rStepsForBar = (isReviewLesson(rLid) || isMockExam(rLid)) ? rStepList.slice(0, 5) : rStepList.slice(0, 4);

        document.getElementById('resumeLabel').textContent = completedLessons >= TOTAL_LESSONS
            ? '🎉 Bạn đã hoàn thành toàn bộ khóa học!'
            : (IS_TEACHER ? (completedSteps > 0 ? 'Tiếp tục lộ trình giảng dạy' : 'Bắt đầu lộ trình giảng dạy') : (completedSteps > 0 ? 'Tiếp tục từ nơi bạn dừng lại' : 'Bắt đầu lộ trình học'));
        document.getElementById('resumeLessonTitle').textContent = (isReviewLesson(rLid) || isMockExam(rLid))
            ? rMeta.title
            : `Bài ${rMeta.number}: ${rMeta.title}`;
        document.getElementById('resumeStepText').textContent = `Chặng ${stepDef.num}/${rStepsForBar.length}: ${stepDef.full}`;
        document.getElementById('btnResumeText').textContent = IS_TEACHER ? 'Vào dạy ngay' : 'Vào học ngay';
        document.getElementById('resumeMiniSteps').innerHTML = rStepsForBar.map(s => {
            const done = !!(rProg.steps && rProg.steps[s.key]);
            return `<span class="inline-block w-5 h-1.5 rounded-full" title="${esc(s.label)}" style="background:${done ? '#16a34a' : (s.key === rStep ? 'var(--cs-accent-solid)' : 'var(--cs-border-strong)')};"></span>`;
        }).join('');

        // Chapter Progress Bars (Right Rail)
        document.getElementById('homeChapterBars').innerHTML = CHAPTERS.map((ch, chIdx) => {
            const doneInCh = ch.lesson_ids.filter(id => getLessonProgress(id).is_completed).length;
            const totInCh = ch.lesson_ids.length;
            const chPct = totInCh > 0 ? Math.round(doneInCh * 100 / totInCh) : 0;
            const isGoldGrp = !!(ch.is_mock_exam_group || ch.is_semester_group);
            const barBg = chPct === 100 ? '#16a34a' : (isGoldGrp ? 'var(--cs-amber)' : 'var(--cs-accent-solid)');
            return `
                <button type="button" onclick="jumpToHomeModule(${esc(JSON.stringify(ch.title))}, ${chIdx})" class="w-full text-left space-y-1 rounded-lg px-1.5 py-1 -mx-1.5 hover:bg-white/5 transition cursor-pointer">
                    <div class="flex items-center justify-between gap-2 text-xs">
                        <span class="font-bold cs-text truncate" title="${esc(ch.title)}">${isGoldGrp ? '🎯 ' : ''}${esc(ch.title)}</span>
                        <span class="font-mono font-bold cs-muted shrink-0">${doneInCh}/${totInCh}</span>
                    </div>
                    <div class="w-full h-1.5 rounded-full overflow-hidden" style="background:var(--cs-border);">
                        <div class="h-full rounded-full transition-all duration-500" style="width:${chPct}%;background:${barBg};"></div>
                    </div>
                </button>`;
        }).join('');

        renderCourseHomeModules();
    }

    window.setHomeFilter = function (f) {
        state.homeFilter = f;
        document.querySelectorAll('.home-filter-btn').forEach(btn => {
            btn.classList.toggle('is-active', btn.dataset.filter === f);
        });
        renderCourseHomeModules();
    };

    window.toggleHomeChapter = function (chTitle) {
        state.expandedChapters[chTitle] = !state.expandedChapters[chTitle];
        renderCourseHomeModules();
    };

    window.jumpToHomeModule = function (chTitle, chIdx) {
        state.expandedChapters[chTitle] = true;
        renderCourseHomeModules();
        requestAnimationFrame(() => {
            const el = document.getElementById(`home-mod-${chIdx}`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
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

        CHAPTERS.forEach((ch, chIdx) => {
            const filteredIds = ch.lesson_ids.filter(lid => {
                const m = LESSON_META[lid];
                const pr = getLessonProgress(lid);
                const unl = isUnlocked(lid);
                if (q && !(m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q) || ('bài ' + m.number).includes(q) || ('đề ' + m.number).includes(q) || (m.number_label || '').toLowerCase().includes(q) || (m.category || '').toLowerCase().includes(q))) return false;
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
            const isMockGrp = !!ch.is_mock_exam_group;
            const isSemGrp = !!ch.is_semester_group;
            const isGoldGrp = isMockGrp || isSemGrp;
            const grpBadge = isMockGrp
                ? `<span class="px-2.5 py-0.5 rounded-md text-[11px] font-extrabold font-mono uppercase" style="background:var(--cs-amber-soft);color:var(--cs-amber);">🎯 Bộ đề luyện thi</span>`
                : (isSemGrp
                    ? `<span class="px-2.5 py-0.5 rounded-md text-[11px] font-extrabold font-mono uppercase" style="background:var(--cs-amber-soft);color:var(--cs-amber);">🎯 ÔN TẬP HỌC KỲ 1 • CHƯƠNG I &amp; II</span>`
                    : `<span class="px-2.5 py-0.5 rounded-md text-[11px] font-extrabold font-mono uppercase" style="background:var(--cs-accent-soft);color:var(--cs-accent);">Module ${ch.index}</span>`);
            const grpUnit = isMockGrp ? 'đề' : (isSemGrp ? 'mục' : 'bài');
            const grpDoneTag = isMockGrp ? '✓ Xong bộ đề' : (isSemGrp ? '✓ Xong Học kỳ 1' : '✓ Xong chương');

            html += `
            <div id="home-mod-${chIdx}" class="cs-card rounded-2xl overflow-hidden scroll-mt-20" style="${isGoldGrp ? 'border-color:rgba(245,158,11,0.45);' : ''}">
                <button type="button" onclick="toggleHomeChapter(${esc(JSON.stringify(ch.title))})" class="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:opacity-95 transition" style="${isGoldGrp ? 'background:linear-gradient(90deg, rgba(245,158,11,0.09) 0%, transparent 75%);' : ''}">
                    <div class="min-w-0 flex-1 space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2">
                            ${grpBadge}
                            <span class="text-xs font-mono font-bold cs-muted">${doneInCh}/${totInCh} ${grpUnit} hoàn thành (${chPct}%)</span>
                            ${chPct === 100 ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="background:var(--cs-green-soft);color:var(--cs-green);">${grpDoneTag}</span>` : ''}
                        </div>
                        <h3 class="text-sm sm:text-base font-extrabold cs-text leading-snug">${esc(ch.title)}${isSemGrp ? ' — TỔNG HỢP CHƯƠNG I &amp; II' : ''}</h3>
                        ${isSemGrp ? '<p class="text-xs cs-muted">Ôn tập tổng hợp Chương I &amp; II • 3 Đề minh họa THPT Thái Phiên 2027 • 4 Đề minh họa THCS &amp; THPT Nguyễn Khuyến 2027 • 20 Đề ôn tập Cuối kỳ 1</p>' : ''}
                        <div class="w-full max-w-md h-1.5 rounded-full overflow-hidden" style="background:var(--cs-border);">
                            <div class="h-full rounded-full" style="width:${chPct}%;background:${chPct === 100 ? '#16a34a' : (isGoldGrp ? 'var(--cs-amber)' : 'var(--cs-accent-solid)')};"></div>
                        </div>
                    </div>
                    <span class="cs-btn-outline w-9 h-9 rounded-xl flex items-center justify-center text-xs shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}" aria-hidden="true">▼</span>
                </button>
                ${isExpanded ? `<div class="border-t cs-divider divide-y" style="border-color:var(--cs-border);">${filteredIds.map(lid => renderHomeLessonRow(lid)).join('')}</div>` : ''}
            </div>`;
        });

        container.innerHTML = visibleTotal > 0
            ? html
            : `<div class="cs-card rounded-2xl p-8 text-center cs-muted text-sm">Không tìm thấy bài học phù hợp với bộ lọc hiện tại.</div>`;
    };

    function renderHomeLessonRow(lid) {
        const m = LESSON_META[lid];
        const isRev = isReviewLesson(lid);
        const isSemRev = isSemesterReview(lid);
        const isMock = isMockExam(lid);
        const stepList = getStepsForLesson(lid);
        const pr = getLessonProgress(lid);
        const unl = isUnlocked(lid);
        const passReq = getPassScore(lid);
        const prevLid = getPrevLessonId(lid);
        const media = state.mediaMap[lid] || {};
        const isDone = !!pr.is_completed;
        const isResume = (state.resume.lesson_id === lid && !isDone);
        const expanded = !isMock && !!state.expandedHomeLessons[lid];
        const steps = pr.steps || {};
        const revScores = pr.review_scores || {};
        const openStep = isMock ? 'quiz' : (steps.last_step || 'theory');

        const statusIcon = isDone
            ? `<span class="cs-chk cs-chk-done" title="Đã hoàn thành">✓</span>`
            : (!unl
                ? `<span class="cs-chk cs-chk-locked" title="Cần đạt ${isMock ? 'đề' : 'bài'} trước để mở khóa">🔒</span>`
                : (isResume
                    ? `<span class="cs-chk cs-chk-active" title="Đang học">▶</span>`
                    : (isRev
                        ? `<span class="cs-chk" style="background:var(--cs-amber-soft);color:var(--cs-amber);border:1.5px solid var(--cs-amber);" title="${isSemRev ? 'Ôn tập Học kỳ 1' : 'Ôn tập kết thúc chương'}">🏆</span>`
                        : (isMock
                            ? `<span class="cs-chk" style="background:var(--cs-amber-soft);color:var(--cs-amber);border:1.5px solid var(--cs-amber);font-size:10px;" title="Đề ôn tập Cuối kỳ 1">${m.number >= 59 && m.number <= 62 ? ('TK' + (m.number - 58)) : (m.number >= 55 && m.number <= 58 ? ('NK' + (m.number - 54)) : (m.number >= 52 && m.number <= 54 ? ('TP' + (m.number - 51)) : String(m.number).padStart(2, '0')))}</span>`
                            : `<span class="cs-chk cs-chk-idle">${m.number}</span>`))));

        const chipSteps = stepList;
        const isSchoolMock = isMock && (Number(m.number) >= 52 && Number(m.number) <= 62);
        const stepChips = isMock
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold" style="background:var(--cs-surface-2);color:var(--cs-muted);border:1px solid var(--cs-border);">📝 ${m.exam_mcq_count || 18} TN • ${m.exam_tf_count || 4} Đ/S • ${m.exam_short_count || 6} TLN</span>
               <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold" style="background:var(--cs-accent-soft);color:var(--cs-accent);border:1px solid rgba(56,189,248,0.28);">${isSchoolMock ? '⚖️ Thang 6,0 – 2,0 – 2,0' : '⚖️ 40% Biết • 30% Hiểu • 30% VD'}</span>
               <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold" style="background:var(--cs-surface-2);color:var(--cs-muted);border:1px solid var(--cs-border);">⏱ ${m.exam_minutes || 50} phút</span>
               <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold" style="background:${isDone ? 'var(--cs-green-soft)' : 'var(--cs-amber-soft)'};color:${isDone ? 'var(--cs-green)' : 'var(--cs-amber)'};border:1px solid ${isDone ? 'rgba(22,163,74,0.3)' : 'rgba(245,158,11,0.35)'};">${isDone ? '✓ Đạt chuẩn' : `Đạt ≥ ${passReq}đ`}</span>`
            : chipSteps.map(s => {
                const d = !!steps[s.key];
                const isSemExamChip = s.key === 'semester_exams';
                const stStyle = `background:${isSemExamChip ? 'var(--cs-amber-soft)' : (d ? 'var(--cs-green-soft)' : 'var(--cs-surface-2)')};color:${isSemExamChip ? 'var(--cs-amber)' : (d ? 'var(--cs-green)' : 'var(--cs-muted)')};border:1px solid ${isSemExamChip ? 'rgba(245,158,11,0.4)' : (d ? 'rgba(22,163,74,0.3)' : 'var(--cs-border)')};`;
                return unl
                    ? `<button type="button" onclick="event.stopPropagation(); openLesson(${lid}, '${s.key}')" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:brightness-110 hover:border-sky-400/70 transition" style="${stStyle}" title="Mở ngay phần ${esc(s.label)}">${d ? '' : (isSemExamChip ? '' : s.num)} ${esc(s.label)}</button>`
                    : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0" style="${stStyle}">${d ? '✓' : (isSemExamChip ? '🎯' : s.num)} ${esc(s.label)}</span>`;
            }).join('');

        const scoreBadge = (pr.exam_score && parseFloat(pr.exam_score) > 0)
            ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold" style="background:${isDone ? 'var(--cs-green-soft)' : 'var(--cs-amber-soft)'};color:${isDone ? 'var(--cs-green)' : 'var(--cs-amber)'};">${parseFloat(pr.exam_score).toFixed(2)}/10</span>`
            : '';

        const isTrialBadge = INIT_TRIAL_IDS.includes(Number(lid))
            ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide shrink-0" style="background:rgba(16,185,129,0.16);color:#10b981;border:1px solid rgba(16,185,129,0.38);">🎁 HỌC THỬ MIỄN PHÍ</span>`
            : '';
        const prevLabel = prevLid ? lessonShortCode(prevLid) : 'Bài trước';
        const actionBtn = !unl
            ? `<div class="flex items-center gap-1.5 shrink-0 flex-wrap justify-end"><span class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold cs-muted inline-flex items-center gap-1" style="background:var(--cs-surface-2);border:1px dashed var(--cs-border-strong);" title="Đạt Bài kiểm tra ${esc(prevLabel)} để mở khóa">🔒 Khóa</span><button type="button" data-enroll-course="Vật lý 11 Online (KNTT)" data-enroll-title="${esc(m.title || '')}" onclick="event.stopPropagation(); if(window.openCourseEnrollModal) openCourseEnrollModal(this.dataset.enrollCourse, this.dataset.enrollTitle);" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40 cursor-pointer transition">Đăng ký khóa học</button></div>`
            : `<button type="button" onclick="openLesson(${lid}, '${esc(openStep)}')" class="${isResume ? 'cs-btn-primary' : 'cs-btn-outline'} px-3.5 py-2 rounded-full text-xs font-extrabold cursor-pointer shrink-0 min-h-[36px]">${IS_TEACHER ? 'Vào dạy ngay →' : (isMock ? (isDone ? 'Làm lại →' : 'Vào học ngay →') : (isDone ? 'Ôn lại' : (pr.steps_done_count > 0 ? 'Tiếp tục →' : 'Vào học ngay →')))}</button>`;

        let subItemsHtml = '';
        const vidUrlExists = !isMock && !!(media && media.video_url);
        const vidVis = isVideoVisibleForStudents(media);
        const effHasVid = vidUrlExists && vidVis;
        if (expanded && unl) {
            subItemsHtml = `
            <div class="mt-3 pt-3 border-t cs-divider space-y-1.5 pl-0 sm:pl-8">
                ${stepList.map(s => {
                    const d = !!steps[s.key];
                    let subInfo = '';
                    if (isRev) {
                        subInfo = s.key === 'theory' ? `${m.theory_count} mục tổng kết (Công thức • Chiến thuật • Bẫy)${effHasVid ? ' • Có Video' : (IS_TEACHER && vidUrlExists ? ' • Video đang ẩn với HS' : '')}`
                            : s.key === 'review_mcq' ? `${m.review_mcq_count} câu • 0,2đ/câu (40% NB • 30% H • 30% VD)${revScores.mcq !== undefined ? ' • Cao nhất: ' + Number(revScores.mcq).toFixed(2) + 'đ' : ''}`
                            : s.key === 'review_tf' ? `${m.review_tf_count} câu • 1,0đ/câu (40% NB • 30% H • 30% VD)${revScores.tf !== undefined ? ' • Cao nhất: ' + Number(revScores.tf).toFixed(2) + 'đ' : ''}`
                            : s.key === 'review_short' ? `${m.review_short_count} câu • 0,5đ/câu (40% NB • 30% H • 30% VD)${revScores.short !== undefined ? ' • Cao nhất: ' + Number(revScores.short).toFixed(2) + 'đ' : ''}`
                            : s.key === 'semester_exams' ? `20 Đề ôn tập Cuối kỳ 1 độc lập • 28 câu/đề • 40% Biết • 30% Hiểu • 30% Vận dụng`
                            : `${m.exam_count} câu • Bắt buộc đạt ≥ ${passReq}đ`;
                    } else {
                        subInfo = s.key === 'theory' ? `${m.theory_count} mục lý thuyết${effHasVid ? ' • Có Video' : (IS_TEACHER && vidUrlExists ? ' • Video đang ẩn với HS' : '')}`
                            : s.key === 'examples' ? `${m.method_count} dạng bài & ví dụ`
                            : s.key === 'practice' ? `${m.practice_count} bài tự luận`
                            : s.key === 'quiz' ? `${m.exam_count} câu • Bắt buộc đạt ≥ ${passReq}đ`
                            : `${m.hw_essay_count} tự luận + ${m.hw_exam_count} câu trắc nghiệm`;
                    }
                    return `
                    <button type="button" onclick="openLesson(${lid}, '${s.key}')" class="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 cs-card-soft hover:border-sky-500/60 transition cursor-pointer">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <span class="cs-chk ${d ? 'cs-chk-done' : 'cs-chk-idle'}" style="width:20px;height:20px;font-size:10px;">${d ? '✓' : s.num}</span>
                            <div class="min-w-0">
                                <div class="text-xs font-bold cs-text truncate">${s.icon} ${esc(s.full)}</div>
                                <div class="text-[11px] cs-muted">${esc(subInfo)} • ${esc(s.est)}</div>
                            </div>
                        </div>
                        <span class="text-xs font-bold cs-accent shrink-0">${d ? 'Xem lại' : 'Mở →'}</span>
                    </button>`;
                }).join('')}
            </div>`;
        }

        const revBgStyle = isRev
            ? 'background:linear-gradient(90deg, rgba(245,158,11,0.08) 0%, transparent 70%);border:1px solid var(--cs-amber);'
            : (isMock ? 'background:linear-gradient(90deg, rgba(14,165,233,0.05) 0%, transparent 65%);' : '');
        return `
        <div class="p-4 sm:px-5 transition ${!unl ? 'opacity-75' : ''}" style="border-color:var(--cs-border);${revBgStyle}">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-start gap-3 min-w-0 flex-1">
                    <div class="pt-0.5">${statusIcon}</div>
                    <div class="min-w-0 flex-1 space-y-1.5">
                        <div class="flex flex-wrap items-center gap-1.5">
                            ${isRev
                                ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold font-mono uppercase" style="background:var(--cs-amber-soft);color:var(--cs-amber);">🏆 ${esc(m.number_label)}</span>`
                                : (isMock
                                    ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold font-mono uppercase" style="background:var(--cs-accent-soft);color:var(--cs-accent);">🎯 ${esc(m.number_label)}</span>`
                                    : `<span class="text-xs font-mono font-bold cs-muted">BÀI ${m.number}</span>`)}
                            ${IS_TEACHER && vidUrlExists
                                ? `<button type="button" onclick="event.stopPropagation(); toggleLessonVideoVisibility(${lid})" class="px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition border" style="${vidVis ? 'background:var(--cs-green-soft);color:var(--cs-green);border-color:rgba(22,163,74,0.35);' : 'background:var(--cs-amber-soft);color:var(--cs-amber);border-color:rgba(245,158,11,0.45);'}" title="Bấm để Bật / Tắt hiển thị Video cho học sinh">${vidVis ? 'Video: Đang hiện' : 'Video: Đang ẩn (HS)'}</button>`
                                : (effHasVid ? '<span class="px-1.5 py-0.5 rounded text-[11px] font-bold" style="background:var(--cs-accent-soft);color:var(--cs-accent);">🎬 Video</span>' : '')}
                            ${!isMock && media.pdf_url ? '<span class="px-1.5 py-0.5 rounded text-[11px] font-bold" style="background:var(--cs-amber-soft);color:var(--cs-amber);">📄 PDF</span>' : ''}
                            ${isTrialBadge}
                            ${scoreBadge}
                            ${!unl && prevLid ? `<span class="text-[11px] cs-muted">• Đạt ${esc(prevLabel)} (≥ ${getPassScore(prevLid)}đ) để mở</span>` : ''}
                        </div>
                        <div class="text-sm sm:text-base font-extrabold cs-text leading-snug">
                            ${unl ? `<button type="button" onclick="openLesson(${lid}, '${esc(openStep)}')" class="text-left hover:underline cursor-pointer">${esc(m.title)}</button>` : esc(m.title)}
                        </div>
                        <div class="flex flex-nowrap items-center gap-1.5 pt-0.5 overflow-x-auto">${stepChips}</div>
                    </div>
                </div>
                <div class="flex flex-nowrap items-center gap-2 shrink-0 self-end sm:self-center justify-end">
                    ${unl && !isMock ? `<button type="button" onclick="toggleHomeLessonDetail(${lid})" class="cs-btn-outline px-2.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]" title="Xem danh sách chặng">${expanded ? 'Thu gọn ▲' : 'Chi tiết ▼'}</button>` : ''}
                    ${actionBtn}
                </div>
            </div>
            ${subItemsHtml}
        </div>`;
    }

    // =========================================================================
    // NAVIGATION BETWEEN COURSE HOME & FOCUS LEARNER
    // =========================================================================
    function scrollToCourseTop(forceInstant = true) {
        const htmlEl = document.documentElement;
        const prevBehavior = htmlEl.style.scrollBehavior;
        const hadSmooth = htmlEl.classList.contains('scroll-smooth');
        const applyZero = () => {
            try { window.scrollTo({ top: 0, left: 0, behavior: forceInstant ? 'auto' : 'smooth' }); }
            catch (e) { window.scrollTo(0, 0); }
            htmlEl.scrollTop = 0;
            if (document.body) document.body.scrollTop = 0;
        };
        if (forceInstant) {
            if (hadSmooth) htmlEl.classList.remove('scroll-smooth');
            htmlEl.style.scrollBehavior = 'auto';
        }
        applyZero();
        requestAnimationFrame(() => {
            applyZero();
            if (forceInstant) {
                setTimeout(() => {
                    if (hadSmooth) htmlEl.classList.add('scroll-smooth');
                    htmlEl.style.scrollBehavior = prevBehavior || '';
                }, 120);
            }
        });
    }

    window.showCourseHome = function () {
        stopQuizTimer();
        stopYtWatchPoll();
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
        scrollToCourseTop(true);
    };

    window.resumeLearning = function () {
        openLesson(state.resume.lesson_id || 1, state.resume.step || 'theory');
    };

    window.openLesson = async function (lid, step) {
        lid = Number(lid);
        if (!LESSON_META[lid]) lid = 1;
        if (!isUnlocked(lid)) {
            const prev = getPrevLessonId(lid) || 1;
            showToast(`${lessonShortCode(lid)} đang khóa! Em cần đạt ≥ ${getPassScore(prev)}đ ở Bài kiểm tra ${lessonShortCode(prev)} để mở khóa.`, 'warn');
            if (!state.lessonCache[state.activeLessonId] || document.getElementById('viewCourseHome')?.classList.contains('hidden')) {
                showCourseHome();
            }
            return;
        }
        if (window.TSGuestTrial && !window.TSGuestTrial.checkAndTrack('vatly11', lid, '/teenschools-preview/hoc_vatly11_online.html?bai=' + lid + (step ? '&step=' + encodeURIComponent(step) : ''))) {
            return;
        }
        stopQuizTimer();
        stopYtWatchPoll();
        state.quizActive = false;
        state.quizResult = null;
        state.quizReviewData = null;
        state.teacherExamViewMode = null;
        state.teacherExamViewIsHw = false;
        state.reviewLevelFilter = 'all';
        const prevActiveLid = state.activeLessonId;
        state.view = 'learn';
        state.activeLessonId = lid;
        const validStepKeys = getStepsForLesson(lid).map(s => s.key);
        const defaultStep = isMockExam(lid) ? 'quiz' : 'theory';
        let reqStep = step || (prevActiveLid === lid && state.activeStep && validStepKeys.includes(state.activeStep) ? state.activeStep : (getLessonProgress(lid).steps?.last_step)) || defaultStep;
        if (!validStepKeys.includes(reqStep)) reqStep = defaultStep;
        state.activeStep = reqStep;
        state.activePracticeIdx = 1;
        state.activeHwEssayIdx = 1;
        const seq = (state.renderSeq = (state.renderSeq || 0) + 1);

        // Mở chương chứa bài này trên rail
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
        scrollToCourseTop(true);
        await ensureLessonLoaded(lid);
        if (state.renderSeq !== seq) return;
        await renderActiveStep();
        if (state.renderSeq !== seq) return;
        scrollToCourseTop(true);
    };

    async function ensureLessonLoaded(lid) {
        if (state.lessonCache[lid]) return state.lessonCache[lid];
        const body = document.getElementById('learnerStepBody');
        body.innerHTML = `<div class="cs-card rounded-2xl p-10 text-center cs-muted text-sm">⏳ Đang nạp nội dung ${esc(lessonShortCode(lid))}...</div>`;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        try {
            const res = await fetch(`${API_URL}?action=get_lesson_content&lesson_id=${lid}`, { signal: ctrl.signal });
            const rawText = await res.text();
            let data = null;
            try { data = JSON.parse(rawText); } catch (je) { throw new Error('Phản hồi dữ liệu không hợp lệ từ máy chủ.'); }
            if (!data || !data.success) {
                if (data && data.guest_limit_reached && window.TSGuestTrial) {
                    window.TSGuestTrial.openModal(data.redirect_url || ('/teenschools-preview/hoc_vatly11_online.html?bai=' + lid));
                    showCourseHome();
                    return null;
                }
                const errMsg = (data && data.message) ? data.message : 'Không tải được nội dung bài học.';
                showToast(errMsg, 'error');
                if (data && data.locked) {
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
            state.lessonCache[lid] = data.lesson;
            if (data.media) state.mediaMap[lid] = data.media;
            if (data.pass_score !== undefined) state.passScores[lid] = parseFloat(data.pass_score);
            return data.lesson;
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
            const data = await res.json();
            if (data.success) state.submissionsCache[lid] = data.submissions || {};
        } catch (e) {}
    }

    // =========================================================================
    // LEARNER CHROME: RAIL + HEADER + STEPPER
    // =========================================================================
    function renderLearnerChrome() {
        const lid = state.activeLessonId;
        const m = LESSON_META[lid];
        const isRev = isReviewLesson(lid);
        const isSemRev = isSemesterReview(lid);
        const isMock = isMockExam(lid);
        const stepList = getStepsForLesson(lid);
        const pr = getLessonProgress(lid);
        const steps = pr.steps || {};
        const revScores = pr.review_scores || {};
        const stepObj = stepList.find(s => s.key === state.activeStep) || stepList[0];
        const codeLbl = lessonShortCode(lid);

        // Breadcrumb
        document.getElementById('learnerBreadcrumb').innerHTML =
            `<span class="truncate max-w-[180px]">${esc(m.category)}</span><span>›</span><strong class="cs-text shrink-0">${esc(codeLbl)}</strong><span>›</span><span class="cs-accent font-bold shrink-0">${stepObj.icon} ${esc(stepObj.label)}</span>`;

        // Header card
        document.getElementById('learnerChapterTag').textContent = m.category;
        document.getElementById('learnerLessonNumTag').textContent = isMock
            ? `🎯 ${m.number_label.toUpperCase()} • 28 CÂU / 50 PHÚT`
            : (isSemRev
                ? `🏆 ${m.number_label.toUpperCase()} • 6 MỤC (CÓ 20 ĐỀ CUỐI KỲ 1)`
                : (isRev
                    ? `🏆 ${m.number_label.toUpperCase()} • 5 CHẶNG`
                    : `BÀI ${String(m.number).padStart(2, '0')} / 26`));
        document.getElementById('learnerLessonTitle').textContent = m.title;
        document.getElementById('learnerLessonSubtitle').textContent = m.subtitle || '';
        document.getElementById('learnerDoneBadge').classList.toggle('hidden', !pr.is_completed);

        const passInp = document.getElementById('teacherPassScoreInput');
        if (passInp) passInp.value = getPassScore(lid);
        const hdmiLink = document.getElementById('btnOpenHdmiMode');
        if (hdmiLink) {
            hdmiLink.href = `${BASE_URL}/hoc_vatly11?bai=${lid}`;
            hdmiLink.classList.toggle('hidden', isMock || isSemRev);
        }

        // Stepper buttons + Teacher Video Visibility Button
        const curMedia = state.mediaMap[lid] || {};
        const curVidVis = isVideoVisibleForStudents(curMedia);
        const hasVid = !isMock && hasEffectiveVideo(curMedia);
        const btnOpenMedia = document.getElementById('btnOpenMediaModal');
        if (btnOpenMedia) btnOpenMedia.classList.toggle('hidden', isMock);
        const btnToggleVid = document.getElementById('btnToggleLessonVideoVisibility');
        if (btnToggleVid) {
            btnToggleVid.classList.toggle('hidden', isMock);
            const ic = document.getElementById('btnToggleVideoIcon');
            const lb = document.getElementById('btnToggleVideoLabel');
            if (curVidVis) {
                btnToggleVid.style.borderColor = 'rgba(22,163,74,0.45)';
                btnToggleVid.style.background = 'var(--cs-green-soft)';
                btnToggleVid.style.color = 'var(--cs-green)';
                if (ic) ic.textContent = '👁️';
                if (lb) lb.textContent = 'Video: Đang hiện (HS)';
            } else {
                btnToggleVid.style.borderColor = 'rgba(245,158,11,0.55)';
                btnToggleVid.style.background = 'var(--cs-amber-soft)';
                btnToggleVid.style.color = 'var(--cs-amber)';
                if (ic) ic.textContent = '🙈';
                if (lb) lb.textContent = 'Video: Đang ẩn (HS)';
            }
        }
        const stepperEl = document.getElementById('learnerStepper');
        if (stepperEl) {
            stepperEl.classList.toggle('hidden', isMock);
            stepperEl.classList.toggle('lg:grid-cols-6', isSemRev);
            stepperEl.classList.toggle('lg:grid-cols-5', !isSemRev);
            stepperEl.innerHTML = isMock ? '' : stepList.map(s => {
                const isAct = state.activeStep === s.key;
                const isDone = !!steps[s.key];
                const dispLabel = (s.key === 'theory' && hasVid) ? 'Video & Lý thuyết' : s.label;
                let dispSub = s.est;
                if (s.key === 'semester_exams') {
                    const exIds = m.semester_exam_ids || [];
                    const exDone = exIds.filter(eid => getLessonProgress(eid).is_completed).length;
                    dispSub = `✓ ${exDone}/${exIds.length || 10} đề đạt`;
                } else if (s.graded) {
                    dispSub = 'Đạt ≥ ' + getPassScore(lid) + 'đ';
                } else if (s.bonus) {
                    dispSub = 'Mở rộng';
                } else if (s.key === 'theory' && hasVid) {
                    dispSub = curMedia.duration_min > 0 ? ('🎬 Video • ' + curMedia.duration_min + ' phút') : '🎬 Video bài giảng';
                } else if (s.key === 'review_mcq' && revScores.mcq !== undefined) {
                    dispSub = '⭐ ' + Number(revScores.mcq).toFixed(2) + '/10đ';
                } else if (s.key === 'review_tf' && revScores.tf !== undefined) {
                    dispSub = '⭐ ' + Number(revScores.tf).toFixed(2) + '/10đ';
                } else if (s.key === 'review_short' && revScores.short !== undefined) {
                    dispSub = '⭐ ' + Number(revScores.short).toFixed(2) + '/10đ';
                }
                const spanLastMobile = (!isSemRev && s.num === 5) ? 'col-span-2 sm:col-span-1' : '';
                return `
                <button type="button" role="tab" aria-selected="${isAct ? 'true' : 'false'}" onclick="switchStep('${s.key}')" class="cs-step-btn ${isAct ? 'is-active' : ''} ${isDone ? 'is-done' : ''} ${spanLastMobile} px-3 py-2.5 rounded-xl flex items-center gap-2 text-left cursor-pointer min-h-[44px]">
                    <span class="cs-chk ${isDone ? 'cs-chk-done' : (isAct ? 'cs-chk-active' : 'cs-chk-idle')}" style="width:20px;height:20px;font-size:10px;">${isDone ? '✓' : (s.key === 'semester_exams' ? '🎯' : s.num)}</span>
                    <div class="min-w-0 leading-tight">
                        <div class="text-xs font-bold truncate">${esc(dispLabel)}</div>
                        <div class="text-[11px] cs-muted truncate">${esc(dispSub)}</div>
                    </div>
                </button>`;
            }).join('');
        }

        // Left Curriculum Rail
        let doneTotal = 0;
        ORDERED_LESSON_IDS.forEach(k => { if (getLessonProgress(k).is_completed) doneTotal++; });
        const pct = TOTAL_LESSONS > 0 ? Math.round(doneTotal * 100 / TOTAL_LESSONS) : 0;
        document.getElementById('railProgressBar').style.width = pct + '%';
        document.getElementById('railProgressText').textContent = `${doneTotal}/${TOTAL_LESSONS} (${pct}%)`;

        document.getElementById('railSyllabusList').innerHTML = CHAPTERS.map(ch => {
            const isOpen = !!state.railExpandedChapters[ch.title];
            const doneCh = ch.lesson_ids.filter(id => getLessonProgress(id).is_completed).length;
            const isMockGrp = !!ch.is_mock_exam_group;
            const isSemGrp = !!ch.is_semester_group;
            const isGoldGrp = isMockGrp || isSemGrp;
            const railGrpTag = isMockGrp ? '🎯 BỘ ĐỀ LUYỆN THI' : (isSemGrp ? '🎯 ÔN TẬP HK1' : ('MODULE ' + ch.index));
            return `
            <div class="rounded-xl overflow-hidden border cs-divider" style="${isGoldGrp ? 'border-color:rgba(245,158,11,0.45);' : ''}">
                <button type="button" onclick="toggleRailChapter(${esc(JSON.stringify(ch.title))})" class="w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 cs-card-soft cursor-pointer">
                    <div class="min-w-0">
                        <div class="text-[11px] font-extrabold font-mono" style="color:${isGoldGrp ? 'var(--cs-amber)' : 'var(--cs-accent)'};">${railGrpTag} • ${doneCh}/${ch.lesson_ids.length}</div>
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
        const isRev = isReviewLesson(id);
        const isMock = isMockExam(id);
        const stepList = getStepsForLesson(id);
        const pr = getLessonProgress(id);
        const unl = isUnlocked(id);
        const isCurrent = (id === state.activeLessonId);
        const st = pr.steps || {};

        let subList = '';
        const lMedia = state.mediaMap[id] || {};
        const lHasVid = !isMock && hasEffectiveVideo(lMedia);
        if (isCurrent && unl && !isMock) {
            subList = `<div class="pl-6 pr-2 pb-2 space-y-1">
                ${stepList.map(s => {
                    const act = state.activeStep === s.key;
                    const done = !!st[s.key];
                    const icon = (s.key === 'theory' && lHasVid) ? '🎬' : s.icon;
                    const label = (s.key === 'theory' && lHasVid) ? 'Video & Lý thuyết' : s.label;
                    return `
                    <button type="button" onclick="switchStep('${s.key}')" class="cs-rail-item ${act ? 'is-active' : ''} w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-xs cursor-pointer">
                        <span class="flex items-center gap-2 min-w-0">
                            <span class="cs-chk ${done ? 'cs-chk-done' : (act ? 'cs-chk-active' : 'cs-chk-idle')}" style="width:18px;height:18px;font-size:10px;">${done ? '' : (s.key === 'semester_exams' ? '' : s.num)}</span>
                            <span class="truncate ${act ? 'font-extrabold cs-accent' : 'cs-body font-medium'}">${icon} ${esc(label)}</span>
                        </span>
                        ${(s.key === 'theory' && lHasVid) ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono shrink-0" style="background:var(--cs-accent-soft);color:var(--cs-accent);">Video</span>' : ''}
                    </button>`;
                }).join('')}
            </div>`;
        }

        const railTitle = (isRev || isMock) ? m.title : `Bài ${m.number}: ${m.title}`;
        return `
        <div style="border-color:var(--cs-border);${isRev ? 'background:rgba(245,158,11,0.06);' : ''}">
            <button type="button" data-locked="${unl ? 'false' : 'true'}" onclick="openLesson(${id}, '${isMock ? 'quiz' : ''}')" class="cs-rail-item ${isCurrent ? 'is-active' : ''} w-full text-left px-3 py-2.5 flex items-center gap-2.5 cursor-pointer ${!unl ? 'opacity-65' : ''}">
                <span class="cs-chk ${pr.is_completed ? 'cs-chk-done' : (!unl ? 'cs-chk-locked' : (isCurrent ? 'cs-chk-active' : 'cs-chk-idle'))}" style="width:20px;height:20px;font-size:10px;${(!pr.is_completed && unl && !isCurrent && (isRev || isMock)) ? 'background:var(--cs-amber-soft);color:var(--cs-amber);border:1px solid var(--cs-amber);' : ''}">
                    ${pr.is_completed ? '✓' : (!unl ? '🔒' : (isRev ? '🏆' : (isMock ? (m.number >= 59 && m.number <= 62 ? ('TK' + (m.number - 58)) : (m.number >= 55 && m.number <= 58 ? ('NK' + (m.number - 54)) : (m.number >= 52 && m.number <= 54 ? ('TP' + (m.number - 51)) : String(m.number).padStart(2, '0')))) : m.number)))}
                </span>
                <div class="min-w-0 flex-1">
                    <div class="text-xs ${isCurrent ? 'font-extrabold cs-text' : (isRev ? 'font-bold' : 'font-semibold cs-body')} line-clamp-2 leading-snug" style="${(!isCurrent && isRev) ? 'color:var(--cs-amber);' : ''}">${esc(railTitle)}</div>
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
        const lid = state.activeLessonId;
        const validStepKeys = getStepsForLesson(lid).map(s => s.key);
        if (!validStepKeys.includes(stepKey)) stepKey = validStepKeys[0] || 'theory';
        stopQuizTimer();
        stopYtWatchPoll();
        state.quizActive = false;
        state.quizResult = null;
        state.teacherExamViewMode = null;
        state.teacherExamViewIsHw = false;
        state.activeStep = stepKey;
        const seq = (state.renderSeq = (state.renderSeq || 0) + 1);
        try {
            const u = new URL(window.location.href);
            u.searchParams.set('bai', String(lid));
            u.searchParams.set('step', stepKey);
            window.history.replaceState({}, '', u.toString());
        } catch (e) {}
        renderLearnerChrome();
        closeLearnerSidebarMobile();
        scrollToCourseTop(true);
        if (!state.lessonCache[lid]) {
            await ensureLessonLoaded(lid);
            if (state.renderSeq !== seq) return;
        }
        await renderActiveStep();
        if (state.renderSeq !== seq) return;
        scrollToCourseTop(true);
    };

    window.navigateRelativeStep = function (delta) {
        const stepList = getStepsForLesson(state.activeLessonId);
        const idx = stepList.findIndex(s => s.key === state.activeStep);
        const nextIdx = idx + delta;
        if (nextIdx >= 0 && nextIdx < stepList.length) {
            switchStep(stepList[nextIdx].key);
        } else if (nextIdx >= stepList.length) {
            const nextLid = getNextLessonId(state.activeLessonId);
            if (nextLid) openLesson(nextLid, isMockExam(nextLid) ? 'quiz' : 'theory');
            else showToast('Bạn đang ở bài cuối cùng của khóa học!', 'info');
        } else if (nextIdx < 0) {
            const prevLid = getPrevLessonId(state.activeLessonId);
            if (prevLid) openLesson(prevLid, isSemesterReview(prevLid) ? 'semester_exams' : 'quiz');
        }
    };

    // =========================================================================
    // SAVE MICRO-STEP COMPLETION (COURSERA "MARK AS COMPLETE & CONTINUE")
    // =========================================================================
    window.pushLessonExamToBank = async function (lid, isHw) {
        if (window.TsVatlyTeacherExamTools) {
            const lessonObj = state.lessonCache[lid] || {};
            const cfgObj = isHw ? (lessonObj.homework?.exam || {}) : (lessonObj.exam || {});
            return window.TsVatlyTeacherExamTools.pushExamToBank({
                lid: lid,
                isHw: !!isHw,
                defaultDuration: Number(cfgObj.time_limit_minutes || LESSON_META[lid]?.exam_minutes || (isHw ? 30 : 50)),
                apiUrl: API_URL,
                baseUrl: BASE_URL,
                meta: LESSON_META[lid] || {},
                gradeLabel: 'Vật Lý 11',
                showToast: showToast
            });
        }
    };

    window.openTeacherExamView = function (mode, isHw) {
        if (!IS_TEACHER) return;
        state.teacherExamViewMode = (mode === 'solutions') ? 'solutions' : 'preview';
        state.teacherExamViewIsHw = !!isHw;
        renderActiveStep();
        scrollToCourseTop(true);
    };

    window.closeTeacherExamView = function () {
        state.teacherExamViewMode = null;
        state.teacherExamViewIsHw = false;
        renderActiveStep();
        scrollToCourseTop(true);
    };

    window.downloadLessonExamSolutions = function (isHw) {
        if (!IS_TEACHER || !window.TsVatlyTeacherExamTools) return;
        const lid = state.activeLessonId;
        const lesson = state.lessonCache[lid] || {};
        const m = LESSON_META[lid] || {};
        const cfg = isHw ? (lesson.homework?.exam || {}) : (lesson.exam || {});
        const heading = isHw
            ? `BTVN Trắc nghiệm — Bài ${m.number || lid}: ${m.title || ''}`
            : (isMockExam(lid)
                ? m.title
                : (isSemesterReview(lid)
                    ? 'Bài kiểm tra tổng hợp Học kỳ 1 (Chương I & Chương II)'
                    : (isReviewLesson(lid) ? `Bài kiểm tra kết thúc ${m.category}` : `Đề kiểm tra — Bài ${m.number}: ${m.title || ''}`)));
        window.TsVatlyTeacherExamTools.downloadSolutions({
            cfg: cfg,
            heading: heading,
            gradeLabel: 'Vật Lý 11',
            esc: esc,
            resolveMediaUrl: resolveMediaUrl,
            showToast: showToast
        });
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
                if (isReviewLesson(lid)) {
                    state.progress[lid].steps_done_count = (st.theory ? 1 : 0) + (st.review_mcq ? 1 : 0) + (st.review_tf ? 1 : 0) + (st.review_short ? 1 : 0) + (st.quiz ? 1 : 0);
                } else {
                    state.progress[lid].steps_done_count = (st.theory ? 1 : 0) + (st.examples ? 1 : 0) + (st.practice ? 1 : 0) + (st.quiz ? 1 : 0);
                }
                state.resume = { lesson_id: lid, step: nextStepKey || stepKey };
                showToast('✓ Đã ghi nhận hoàn thành chặng học!', 'success');
                if (nextStepKey) switchStep(nextStepKey);
                else renderLearnerChrome();
            } else {
                showToast(d.message || 'Không lưu được tiến trình.', 'error');
            }
        } catch (e) {
            showToast('Lỗi kết nối khi lưu tiến trình.', 'error');
        }
    };

    // =========================================================================
    // RENDER EACH OF THE 5 STEPS
    // =========================================================================
    async function renderActiveStep() {
        const lid = state.activeLessonId;
        const lesson = state.lessonCache[lid];
        const body = document.getElementById('learnerStepBody');
        if (!lesson || !body) return;

        try {
            if (state.activeStep === 'theory') {
                renderStepTheory(lesson, body);
            } else if (state.activeStep === 'review_mcq') {
                renderStepReviewDrill(lesson, body, 'mcq');
            } else if (state.activeStep === 'review_tf') {
                renderStepReviewDrill(lesson, body, 'tf');
            } else if (state.activeStep === 'review_short') {
                renderStepReviewDrill(lesson, body, 'short');
            } else if (state.activeStep === 'semester_exams') {
                renderStepSemesterExams(lesson, body);
            } else if (state.activeStep === 'examples') {
                renderStepExamples(lesson, body);
            } else if (state.activeStep === 'practice') {
                await loadMySubmissions(lid);
                renderStepPractice(lesson, body);
            } else if (state.activeStep === 'quiz') {
                renderStepQuiz(lesson, body);
            } else if (state.activeStep === 'homework') {
                await loadMySubmissions(lid);
                renderStepHomework(lesson, body);
            }

            // Gắn phóng to ảnh & chạy MathJax chỉ cho khung nội dung hiện tại (cực nhanh!)
            body.querySelectorAll('img').forEach(img => {
                img.setAttribute('loading', 'lazy');
                img.setAttribute('decoding', 'async');
                img.onclick = () => openImgLightbox(img.src, img.alt);
            });
            typesetElement(body);
        } catch (err) {
            console.error('[TeenSchools] renderActiveStep error:', err);
            body.innerHTML = `<div class="cs-card rounded-2xl p-8 text-center space-y-3">
                <div class="text-sm font-bold text-rose-400">⚠️ Có lỗi hiển thị nội dung ${esc(lessonShortCode(lid))}. Vui lòng tải lại!</div>
                <div class="flex flex-wrap items-center justify-center gap-2">
                    <button type="button" onclick="delete state.lessonCache[${lid}]; openLesson(${lid}, '${esc(state.activeStep)}')" class="cs-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer">Thử tải lại</button>
                    <button type="button" onclick="showCourseHome()" class="cs-btn-outline px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">← Về tổng quan khóa học</button>
                </div>
            </div>`;
        }
    }

    function renderStepTheory(lesson, body) {
        const lid = state.activeLessonId;
        const isRev = isReviewLesson(lid);
        const nextStepKey = isRev ? 'review_mcq' : 'examples';
        const nextStepLabel = isRev ? 'Sang Trắc nghiệm 1 lựa chọn (50 câu) →' : 'Sang Phân dạng & Ví dụ →';
        const media = state.mediaMap[lid] || {};
        const vidVis = isVideoVisibleForStudents(media);
        const done = !!(getLessonProgress(lid).steps?.theory);

        let html = '';
        if (media.video_url && vidVis) {
            html += renderVideoEmbed(media.video_url, media.video_title, lid, !!media.is_ai_video, media);
        } else if (IS_TEACHER && media.video_url && !vidVis) {
            html += `
            <div class="cs-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style="border:1.5px dashed rgba(245,158,11,0.6);background:var(--cs-amber-soft);">
                <div class="space-y-0.5">
                    <div class="text-xs sm:text-sm font-extrabold" style="color:var(--cs-amber);">🙈 Video bài giảng bài này đang ẨN ở giao diện học sinh</div>
                    <div class="text-xs cs-muted">Học sinh sẽ không thấy video và chỉ tập trung vào phần Lý thuyết bên dưới. Link video gốc của Thầy vẫn được giữ nguyên.</div>
                </div>
                <div class="flex flex-wrap items-center gap-2 shrink-0">
                    <button type="button" onclick="toggleLessonVideoVisibility(${lid}, true)" class="cs-btn-primary px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer min-h-[36px]">Bật lại cho HS</button>
                    <button type="button" onclick="previewHiddenVideoAsTeacher(${lid})" class="cs-btn-outline px-3 py-2 rounded-xl text-xs font-bold cursor-pointer min-h-[36px]">Xem trước (GV)</button>
                </div>
            </div>
            <div id="teacherHiddenVideoPreviewBox_${lid}" class="hidden"></div>`;
        }
        if (media.simulation_url || media.pdf_url) {
            html += `<div class="cs-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
                ${media.simulation_url ? `<a href="${esc(media.simulation_url)}" target="_blank" rel="noopener" class="cs-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"><span></span> Mở mô phỏng trực quan ↗</a>` : ''}
                ${media.pdf_url ? `<a href="${esc(media.pdf_url)}" target="_blank" rel="noopener" class="cs-btn-outline px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"><span></span> Tải tài liệu tóm tắt PDF ↗</a>` : ''}
            </div>`;
        }

        const secs = lesson.theory_sections || [];
        if (isRev && secs.length >= 3) {
            html += `
            <div class="cs-card rounded-2xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-2.5">
                <span class="text-[11px] font-extrabold font-mono uppercase tracking-wider cs-muted">📑 Mục lục sổ tay ôn tập:</span>
                <div class="rv-jump-bar">
                    <button type="button" onclick="document.getElementById('rvSec_0')?.scrollIntoView({behavior:'smooth',block:'start'})" class="rv-jump-pill"><span></span> 1. Công thức trọng tâm</button>
                    <button type="button" onclick="document.getElementById('rvSec_1')?.scrollIntoView({behavior:'smooth',block:'start'})" class="rv-jump-pill"><span></span> 2. Chiến thuật giải nhanh</button>
                    <button type="button" onclick="document.getElementById('rvSec_2')?.scrollIntoView({behavior:'smooth',block:'start'})" class="rv-jump-pill"><span></span> 3. 5 bẫy mất điểm</button>
                </div>
            </div>`;
        }
        const revSecMeta = [
            { icon: '📘', kicker: 'PHẦN 1 • SỔ TAY CÔNG THỨC', bg: 'var(--cs-accent-soft)', color: 'var(--cs-accent)' },
            { icon: '🎯', kicker: 'PHẦN 2 • CHIẾN THUẬT GIẢI BÀI TẬP', bg: 'var(--cs-green-soft)', color: 'var(--cs-green)' },
            { icon: '🛡️', kicker: 'PHẦN 3 • CẢNH BÁO BẪY THƯỜNG GẶP', bg: 'var(--cs-amber-soft)', color: 'var(--cs-amber)' }
        ];
        html += secs.map((sec, idx) => {
            const isCust = !!(lesson._overrides && lesson._overrides[`theory:${idx}`]);
            const rm = isRev ? (revSecMeta[idx] || revSecMeta[0]) : null;
            return `
            <article id="rvSec_${idx}" class="cs-card rounded-2xl p-5 sm:p-6 space-y-4 scroll-mt-32">
                <div class="flex items-start sm:items-center justify-between gap-3 border-b cs-divider pb-3.5">
                    <div class="flex items-start sm:items-center gap-3 min-w-0">
                        ${isRev
                            ? `<span class="w-10 h-10 rounded-xl text-lg flex items-center justify-center shrink-0" style="background:${rm.bg};color:${rm.color};">${rm.icon}</span>`
                            : `<span class="w-7 h-7 rounded-lg font-mono text-xs font-black flex items-center justify-center shrink-0" style="background:var(--cs-accent-soft);color:var(--cs-accent);">${idx + 1}</span>`}
                        <div class="min-w-0">
                            ${isRev ? `<div class="text-[10.5px] font-extrabold font-mono uppercase tracking-wider mb-0.5" style="color:${rm.color};">${rm.kicker}</div>` : ''}
                            <h3 class="text-base sm:text-lg font-extrabold cs-text leading-snug">${esc(sec.heading || ('Mục ' + (idx + 1)))}</h3>
                        </div>
                    </div>
                    ${CAN_EDIT ? `<button type="button" onclick="openAdminContentEditor('theory', ${idx})" class="vatly-admin-edit-btn shrink-0 ${isCust ? 'is-customized' : ''}" title="Chỉnh sửa mục lý thuyết này">Sửa mục ${idx + 1}</button>` : ''}
                </div>
                <div class="text-sm sm:text-[15px] leading-relaxed cs-body space-y-3">${sec.content || ''}</div>
            </article>`;
        }).join('');

        html += '<div id="tsQuickCheck"></div>';
        html += `
        <div class="cs-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="text-xs sm:text-sm cs-body">
                ${done
                    ? `<strong style="color:var(--cs-green);">✓ Bạn đã hoàn thành chặng Video &amp; Lý thuyết.</strong> Tiếp tục sang chặng kế tiếp nhé!`
                    : 'Sau khi xem xong video &amp; tóm tắt công thức, lưu ý giải bài và bẫy thường gặp, bấm nút bên cạnh để sang chặng tiếp theo.'}
            </div>
            <button type="button" onclick="markStepDoneAndContinue('theory', '${nextStepKey}')" class="${done ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
                <span></span> <span>${done ? nextStepLabel : 'Đánh dấu đã học xong & Tiếp tục →'}</span>
            </button>
        </div>`;
        body.innerHTML = html;
        window.TSQuickCheck.mount(document.getElementById('tsQuickCheck'), {
            course: 'vatly11',
            lessonId: lid,
            section: (i) => document.getElementById('rvSec_' + i),
            typeset: typesetElement
        });
        if (media.video_url && vidVis) {
            hydrateHtml5Video(lid, media.video_url);
            hydrateYouTubeVideo(lid);
        }
    }

    window.previewHiddenVideoAsTeacher = function (lid) {
        const box = document.getElementById('teacherHiddenVideoPreviewBox_' + lid);
        const media = state.mediaMap[lid] || {};
        if (!box || !media.video_url) return;
        if (!box.classList.contains('hidden')) {
            box.classList.add('hidden');
            box.innerHTML = '';
            return;
        }
        box.innerHTML = renderVideoEmbed(media.video_url, media.video_title, lid, !!media.is_ai_video, media);
        box.classList.remove('hidden');
        hydrateHtml5Video(lid, media.video_url);
        hydrateYouTubeVideo(lid);
    };

    // =========================================================================
    // CHAPTER REVIEW DRILLS: STEP 2 (50 MCQ x 0.2đ) | STEP 3 (10 TF x 1đ) | STEP 4 (20 SHORT x 0.5đ)
    // =========================================================================
    function renderLevelPill(level) {
        if (level === 'Nhận biết') {
            return `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold" style="background:var(--cs-green-soft);color:var(--cs-green);">Nhận biết</span>`;
        }
        if (level === 'Vận dụng') {
            return `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold" style="background:var(--cs-amber-soft);color:var(--cs-amber);">Vận dụng</span>`;
        }
        return `<span class="px-2 py-0.5 rounded-md text-[11px] font-bold" style="background:var(--cs-accent-soft);color:var(--cs-accent);">Hiểu</span>`;
    }

    function getDrillStateKey(lid, drillType) {
        return `${lid}_${drillType}`;
    }

    function countDrillAnswered(drillType, ansMap, questions) {
        if (!ansMap) return 0;
        let cnt = 0;
        questions.forEach(q => {
            const v = ansMap[q.id];
            if (drillType === 'mcq') {
                if (v !== undefined && v !== null && v !== '') cnt++;
            } else if (drillType === 'tf') {
                if (v && Object.keys(v).length > 0) cnt++;
            } else {
                if (String(v || '').trim() !== '') cnt++;
            }
        });
        return cnt;
    }

    function renderStepReviewDrill(lesson, body, drillType) {
        const lid = state.activeLessonId;
        const drillCfg = lesson.review_drills && lesson.review_drills[drillType];
        if (!drillCfg || !drillCfg.questions || !drillCfg.questions.length) {
            body.innerHTML = `<div class="cs-card rounded-2xl p-8 text-center cs-muted text-sm">Chưa có bộ bài tập cho chặng này.</div>`;
            return;
        }

        const questions = drillCfg.questions;
        const dKey = getDrillStateKey(lid, drillType);
        if (!state.reviewDrillAnswers[dKey]) state.reviewDrillAnswers[dKey] = {};
        if (!state.reviewDrillOrder) state.reviewDrillOrder = {};
        if (!state.reviewDrillOrder[dKey] || !Array.isArray(state.reviewDrillOrder[dKey].qIds) || state.reviewDrillOrder[dKey].qIds.length !== questions.length) {
            const qIds = shuffleQuizArray(questions.map(q => q.id));
            const opts = {};
            if (drillType === 'mcq') {
                questions.forEach(q => {
                    const baseIdx = (q.options || []).map((_, i) => i);
                    opts[q.id] = (baseIdx.length === 4 && !hasSelfRefMcqOptions(q.options)) ? shuffleQuizArray(baseIdx) : baseIdx;
                });
            }
            state.reviewDrillOrder[dKey] = { qIds, opts };
        }
        const drillOrder = state.reviewDrillOrder[dKey];
        const orderedQuestions = applyQuizOrderList(questions, drillOrder.qIds);
        const drillDispNumById = {};
        orderedQuestions.forEach((q, qi) => { drillDispNumById[q.id] = qi + 1; });
        const ansMap = state.reviewDrillAnswers[dKey];
        const resData = state.reviewDrillResults[dKey] || null;
        const pr = getLessonProgress(lid);
        const savedBest = pr.review_scores && pr.review_scores[drillType] !== undefined ? parseFloat(pr.review_scores[drillType]) : null;
        const answeredCnt = countDrillAnswered(drillType, ansMap, questions);

        const nbCnt = questions.filter(q => q.level === 'Nhận biết').length;
        const hCnt  = questions.filter(q => q.level === 'Hiểu').length;
        const vdCnt = questions.filter(q => q.level === 'Vận dụng').length;

        const metaMap = {
            mcq:   { icon: '🔘', badge: 'CHẶNG 2 • 50 CÂU × 0,2 ĐIỂM = 10 ĐIỂM', desc: 'Chọn 1 phương án đúng nhất cho mỗi câu hỏi. Phủ đều toàn bộ kiến thức chương gồm cả đồ thị, thí nghiệm, bảng số liệu & bài toán thực tế.', nextStep: 'review_tf', nextLbl: 'Sang Trắc nghiệm Đúng / Sai (10 câu) →' },
            tf:    { icon: '✅', badge: 'CHẶNG 3 • 10 CÂU × 1,0 ĐIỂM = 10 ĐIỂM', desc: 'Mỗi câu gồm 4 ý a, b, c, d — chấm theo barem chuẩn Bộ GD&ĐT (đúng 1 ý: 0,1đ • 2 ý: 0,25đ • 3 ý: 0,5đ • 4 ý: 1,0đ).', nextStep: 'review_short', nextLbl: 'Sang Bài tập Trả lời ngắn (20 câu) →' },
            short: { icon: '🔢', badge: 'CHẶNG 4 • 20 CÂU × 0,5 ĐIỂM = 10 ĐIỂM', desc: 'Điền kết quả số (hỗ trợ cả dấu phẩy hoặc dấu chấm thập phân, VD: 2,5 hoặc 2.5).', nextStep: 'quiz', nextLbl: 'Sang Bài kiểm tra kết thúc chương (28 câu • 50p) →' }
        };
        const dm = metaMap[drillType];
        const filterVal = state.reviewLevelFilter || 'all';
        const letters = ['A', 'B', 'C', 'D'];

        // Result Banner (if submitted)
        let resultHtml = '';
        if (resData) {
            const ls = resData.level_stats || {};
            const nbS = ls['Nhận biết'] || { correct: 0, total: nbCnt };
            const hS  = ls['Hiểu'] || { correct: 0, total: hCnt };
            const vdS = ls['Vận dụng'] || { correct: 0, total: vdCnt };
            const passedDrill = parseFloat(resData.score) >= 7.0;
            const drillUnlocked = !(resData.details && resData.details.answer_locked) && (resData.can_view_solution !== false);
            const rwHtml = buildRewardBannerHtml(resData.reward_info);
            const lockDrillHtml = (!drillUnlocked && resData.answer_key_unlock?.reason)
                ? `<div class="rounded-xl p-3 text-xs font-semibold" style="background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);color:var(--cs-amber);">${esc(resData.answer_key_unlock.reason)}</div>`
                : '';
            resultHtml = `
            <div class="cs-card rounded-2xl p-5 sm:p-6 space-y-4" style="border:1.5px solid ${passedDrill ? 'rgba(22,163,74,0.45)' : 'rgba(245,158,11,0.45)'};">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div class="space-y-1">
                        <div class="text-xs font-extrabold uppercase font-mono" style="color:${passedDrill ? 'var(--cs-green)' : 'var(--cs-amber)'};">
                            ${drillUnlocked ? (passedDrill ? '🎉 KẾT QUẢ LUYỆN TẬP RẤT TỐT!' : '📌 ĐÃ MỞ HƯỚNG DẪN GIẢI CHI TIẾT') : '📌 ĐÃ CHẤM ĐIỂM — LÀM ĐỦ ≥ 3 LẦN &amp; ĐẠT CHUẨN ĐỂ MỞ ĐÁP ÁN'}
                        </div>
                        <h4 class="text-lg sm:text-xl font-black cs-text">${esc(resData.message)}</h4>
                    </div>
                    <div class="px-5 py-3 rounded-2xl cs-card-soft text-center shrink-0">
                        <div class="text-[11px] font-bold uppercase cs-muted font-mono">Điểm đạt được</div>
                        <div class="text-3xl font-black font-mono" style="color:${passedDrill ? 'var(--cs-green)' : 'var(--cs-amber)'};">${parseFloat(resData.score).toFixed(2)}<span class="text-sm cs-muted">/10</span></div>
                    </div>
                </div>
                ${rwHtml}
                ${lockDrillHtml}
                <div class="grid grid-cols-3 gap-2.5 text-center text-xs sm:text-sm">
                    <div class="cs-card-soft rounded-xl p-3">
                        <div class="font-bold" style="color:var(--cs-green);">Nhận biết (40%)</div>
                        <div class="text-base sm:text-lg font-black font-mono cs-text mt-0.5">${nbS.correct}/${nbS.total}</div>
                    </div>
                    <div class="cs-card-soft rounded-xl p-3">
                        <div class="font-bold cs-accent">Hiểu (30%)</div>
                        <div class="text-base sm:text-lg font-black font-mono cs-text mt-0.5">${hS.correct}/${hS.total}</div>
                    </div>
                    <div class="cs-card-soft rounded-xl p-3">
                        <div class="font-bold" style="color:var(--cs-amber);">Vận dụng (30%)</div>
                        <div class="text-base sm:text-lg font-black font-mono cs-text mt-0.5">${vdS.correct}/${vdS.total}</div>
                    </div>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <button type="button" onclick="resetReviewDrill('${drillType}')" class="cs-btn-outline px-4 py-2.5 rounded-full text-xs font-bold cursor-pointer min-h-[40px]">Làm lại từ đầu</button>
                    <button type="button" onclick="switchStep('${dm.nextStep}')" class="cs-btn-primary px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer min-h-[40px]">${dm.nextLbl}</button>
                </div>
            </div>`;
        }

        // Filter questions cleanly
        const visibleQs = orderedQuestions.filter(q => {
            if (filterVal === 'all') return true;
            if (filterVal === 'unanswered') {
                const v = ansMap[q.id];
                if (drillType === 'mcq') return v === undefined || v === null || v === '';
                if (drillType === 'tf') return !v || Object.keys(v).length < 4;
                return String(v || '').trim() === '';
            }
            if (filterVal === 'wrong' && resData && resData.details) {
                const det = resData.details[q.id];
                if (!det) return false;
                return drillType === 'tf' ? (det.correct_count < 4) : !det.is_correct;
            }
            return q.level === filterVal;
        });

        const drillUnlocked = !(resData && resData.details && resData.details.answer_locked) && (!resData || resData.can_view_solution !== false);
        const cardsHtml = visibleQs.map(q => {
            const det = (resData && resData.details && drillUnlocked) ? resData.details[q.id] : null;
            const imgHtml = q.image
                ? `<div class="pt-1 text-center"><div class="inline-block bg-white rounded-xl p-2 border border-slate-300/60 shadow-sm max-w-full"><img src="${esc(resolveMediaUrl(q.image))}" alt="Hình minh họa Câu ${q.id}" class="mx-auto max-h-64 object-contain cursor-zoom-in"></div></div>`
                : '';
            const topicPill = q.topic ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-medium cs-muted cs-card-soft">${esc(q.topic)}</span>` : '';

            let innerBody = '';
            let cardBorder = '';
            if (drillType === 'mcq') {
                const uSel = ansMap[q.id];
                const optOrder = (drillOrder.opts && Array.isArray(drillOrder.opts[q.id]) && drillOrder.opts[q.id].length === (q.options || []).length)
                    ? drillOrder.opts[q.id]
                    : (q.options || []).map((_, i) => i);
                if (det) cardBorder = det.is_correct ? 'border:1px solid #16a34a;' : 'border:1px solid #e11d48;';
                innerBody = `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    ${optOrder.map((origOi, dispOi) => {
                        const opt = (q.options || [])[origOi];
                        const checked = (uSel !== undefined && Number(uSel) === origOi);
                        let optStyle = '';
                        if (det) {
                            if (origOi === Number(det.correct_ans)) optStyle = 'border-color:#16a34a !important;background:var(--cs-green-soft) !important;';
                            else if (checked && !det.is_correct) optStyle = 'border-color:#e11d48 !important;background:rgba(225,29,72,0.12) !important;';
                        }
                        return `
                        <label class="cs-card-soft rounded-xl p-3 flex items-start gap-2.5 cursor-pointer hover:border-sky-500 transition text-sm cs-body" style="${optStyle}">
                            <input type="radio" name="rev_mcq_${lid}_${q.id}" value="${origOi}" ${checked ? 'checked' : ''} ${resData ? 'disabled' : ''} onchange="recordReviewMcq(${q.id}, ${origOi})" class="mt-1 shrink-0">
                            <span class="flex-1"><strong class="cs-accent font-mono mr-1.5">${letters[dispOi] || dispOi}.</strong>${formatMathText(opt)}</span>
                        </label>`;
                    }).join('')}
                </div>`;
            } else if (drillType === 'tf') {
                const uTf = ansMap[q.id] || {};
                if (det) cardBorder = det.correct_count === 4 ? 'border:1px solid #16a34a;' : (det.correct_count >= 2 ? 'border:1px solid #f59e0b;' : 'border:1px solid #e11d48;');
                innerBody = `
                <div class="space-y-2">
                    ${(q.items || []).map((it, ii) => {
                        const subId = it.id || ['a','b','c','d'][ii] || 'a';
                        const uVal = uTf[subId];
                        const itDet = det && det.items ? det.items[subId] : null;
                        const rowStyle = itDet ? (itDet.is_correct ? 'border-color:#16a34a;' : 'border-color:#e11d48;') : '';
                        return `
                        <div class="cs-card-soft rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5" style="${rowStyle}">
                            <div class="text-sm cs-body flex-1"><strong class="font-mono mr-1.5" style="color:var(--cs-green);">${esc(subId)})</strong>${formatMathText(it.text || '')}</div>
                            <div class="flex items-center gap-2 shrink-0">
                                <label class="cs-card px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 min-h-[36px]" style="color:var(--cs-green);"><input type="radio" name="rev_tf_${lid}_${q.id}_${esc(subId)}" value="true" ${uVal === true ? 'checked' : ''} ${resData ? 'disabled' : ''} onchange="recordReviewTf(${q.id}, '${esc(subId)}', true)"> Đúng</label>
                                <label class="cs-card px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 min-h-[36px] text-rose-500"><input type="radio" name="rev_tf_${lid}_${q.id}_${esc(subId)}" value="false" ${uVal === false ? 'checked' : ''} ${resData ? 'disabled' : ''} onchange="recordReviewTf(${q.id}, '${esc(subId)}', false)"> Sai</label>
                                ${itDet ? `<span class="text-[11px] font-mono font-bold px-2 py-0.5 rounded" style="background:${itDet.is_correct ? 'var(--cs-green-soft)' : 'rgba(225,29,72,0.14)'};color:${itDet.is_correct ? 'var(--cs-green)' : '#f43f5e'};">${itDet.is_correct ? '✓' : '✗ Đ/A: ' + (itDet.correct_ans ? 'Đúng' : 'Sai')}</span>` : ''}
                            </div>
                        </div>`;
                    }).join('')}
                </div>`;
            } else {
                const uStr = ansMap[q.id] || '';
                if (det) cardBorder = det.is_correct ? 'border:1px solid #16a34a;' : 'border:1px solid #e11d48;';
                innerBody = `
                <div class="flex flex-wrap items-center gap-3">
                    <input type="text" inputmode="decimal" maxlength="48" value="${esc(uStr)}" ${resData ? 'disabled' : ''} placeholder="Nhập đáp án (VD: 1.5 hoặc 1,5)..." oninput="recordReviewShort(${q.id}, this.value, this)" aria-label="Đáp án Câu ${q.id}" class="w-full sm:w-72 px-4 py-2.5 rounded-xl cs-card-soft cs-text font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-amber-500">
                    ${det ? `<span class="px-3 py-1.5 rounded-xl text-xs font-bold font-mono" style="background:${det.is_correct ? 'var(--cs-green-soft)' : 'rgba(225,29,72,0.14)'};color:${det.is_correct ? 'var(--cs-green)' : '#f43f5e'};">${det.is_correct ? '✓ Chính xác (+0,5đ)' : '✗ Đáp án đúng: ' + esc((det.accepted_answers || [])[0] || '')}</span>` : ''}
                </div>`;
            }

            const expHtml = det ? `
                <div class="cs-card-soft rounded-xl p-3 text-xs sm:text-sm cs-body space-y-1">
                    <div class="flex flex-wrap items-center gap-2 text-xs font-extrabold" style="color:${(drillType === 'tf' ? det.correct_count === 4 : det.is_correct) ? 'var(--cs-green)' : 'var(--cs-amber)'};">
                        <span>💡 Hướng dẫn giải</span>
                        ${drillType === 'tf' ? `<span class="font-mono">(${det.correct_count}/4 ý đúng → +${det.points}đ)</span>` : ''}
                    </div>
                    <div class="leading-relaxed whitespace-pre-line">${formatMathText(det.explanation || q.explanation || '')}</div>
                </div>` : '';

            return `
            <div class="cs-card rounded-2xl p-4 sm:p-5 space-y-3" style="${cardBorder}">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="px-2.5 py-1 rounded-lg font-mono text-xs font-extrabold" style="background:var(--cs-accent-soft);color:var(--cs-accent);">Câu ${drillDispNumById[q.id] || q.id}</span>
                        ${renderLevelPill(q.level)}
                        ${topicPill}
                    </div>
                </div>
                <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed">${formatMathText(q.question)}</div>
                ${imgHtml}
                ${innerBody}
                ${expHtml}
            </div>`;
        }).join('');

        body.innerHTML = `
        <div class="cs-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="space-y-1.5 min-w-0 flex-1">
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold font-mono" style="background:var(--cs-accent-soft);color:var(--cs-accent);">
                        ${dm.icon} ${dm.badge}
                    </span>
                    <h3 class="text-lg sm:text-xl font-black cs-text font-heading">${esc(drillCfg.title)}</h3>
                    <p class="text-xs sm:text-sm cs-muted leading-relaxed">${dm.desc}</p>
                </div>
                <div class="cs-card-soft rounded-2xl px-4 py-2.5 text-center shrink-0 min-w-[130px]">
                    <div class="text-[11px] font-bold uppercase cs-muted font-mono">Điểm cao nhất</div>
                    <div class="text-xl font-black font-mono mt-0.5" style="color:${savedBest !== null && savedBest >= 7 ? 'var(--cs-green)' : 'var(--cs-accent)'};">
                        ${savedBest !== null ? savedBest.toFixed(2) + '/10' : '—'}
                    </div>
                </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t cs-divider">
                <span class="text-[11px] font-bold cs-muted uppercase font-mono mr-1">Lọc mức độ:</span>
                <button type="button" onclick="setReviewLevelFilter('all')" class="cs-step-btn ${filterVal === 'all' ? 'is-active' : ''} px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Tất cả (${questions.length})</button>
                <button type="button" onclick="setReviewLevelFilter('Nhận biết')" class="cs-step-btn ${filterVal === 'Nhận biết' ? 'is-active' : ''} px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Nhận biết (${nbCnt} • 40%)</button>
                <button type="button" onclick="setReviewLevelFilter('Hiểu')" class="cs-step-btn ${filterVal === 'Hiểu' ? 'is-active' : ''} px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Hiểu (${hCnt} • 30%)</button>
                <button type="button" onclick="setReviewLevelFilter('Vận dụng')" class="cs-step-btn ${filterVal === 'Vận dụng' ? 'is-active' : ''} px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Vận dụng (${vdCnt} • 30%)</button>
                ${!resData ? `<button type="button" onclick="setReviewLevelFilter('unanswered')" class="cs-step-btn ${filterVal === 'unanswered' ? 'is-active' : ''} px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Chưa làm</button>` : `<button type="button" onclick="setReviewLevelFilter('wrong')" class="cs-step-btn ${filterVal === 'wrong' ? 'is-active' : ''} px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Chỉ câu sai</button>`}
            </div>
        </div>

        ${resultHtml}

        <div class="cs-card rounded-2xl p-3.5 sticky top-[112px] sm:top-[120px] xl:top-[124px] 2xl:top-[136px] z-20 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 text-xs sm:text-sm font-bold cs-text">
                <span>${dm.icon}</span>
                <span>Đã làm: <strong id="csReviewDrillCount" class="cs-accent font-mono">${answeredCnt}</strong> / ${questions.length} câu</span>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                ${resData
                    ? `<button type="button" onclick="resetReviewDrill('${drillType}')" class="cs-btn-outline px-4 py-2 rounded-full text-xs font-bold cursor-pointer min-h-[38px]">Làm lại</button>
                       <button type="button" onclick="switchStep('${dm.nextStep}')" class="cs-btn-primary px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer min-h-[38px]">${dm.nextLbl}</button>`
                    : `<button type="button" id="btnSubmitReviewDrill" onclick="submitReviewDrill('${drillType}')" class="cs-btn-success px-5 py-2 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer min-h-[38px]">Nộp bài &amp; Chấm điểm (10đ)</button>`}
            </div>
        </div>

        <div class="space-y-4">
            ${cardsHtml || '<div class="cs-card rounded-2xl p-8 text-center cs-muted text-sm">Không có câu hỏi nào trong bộ lọc này.</div>'}
        </div>`;
    }

    function updateReviewDrillCounter(drillType) {
        const lid = state.activeLessonId;
        const lesson = state.lessonCache[lid];
        const qs = lesson?.review_drills?.[drillType]?.questions || [];
        const dKey = getDrillStateKey(lid, drillType);
        const el = document.getElementById('csReviewDrillCount');
        if (el) el.textContent = String(countDrillAnswered(drillType, state.reviewDrillAnswers[dKey], qs));
    }

    window.setReviewLevelFilter = function (lvl) {
        state.reviewLevelFilter = lvl;
        renderActiveStep();
    };
    window.recordReviewMcq = function (qid, optIdx) {
        const dKey = getDrillStateKey(state.activeLessonId, 'mcq');
        if (!state.reviewDrillAnswers[dKey]) state.reviewDrillAnswers[dKey] = {};
        state.reviewDrillAnswers[dKey][qid] = optIdx;
        updateReviewDrillCounter('mcq');
    };
    window.recordReviewTf = function (qid, subId, val) {
        const dKey = getDrillStateKey(state.activeLessonId, 'tf');
        if (!state.reviewDrillAnswers[dKey]) state.reviewDrillAnswers[dKey] = {};
        if (!state.reviewDrillAnswers[dKey][qid]) state.reviewDrillAnswers[dKey][qid] = {};
        state.reviewDrillAnswers[dKey][qid][subId] = val;
        updateReviewDrillCounter('tf');
    };
    window.recordReviewShort = function (qid, val, srcEl = null) {
        const cleaned = sanitizeQuizShortValue(val, 48);
        const dKey = getDrillStateKey(state.activeLessonId, 'short');
        if (!state.reviewDrillAnswers[dKey]) state.reviewDrillAnswers[dKey] = {};
        state.reviewDrillAnswers[dKey][qid] = cleaned;
        if (srcEl && srcEl.value !== cleaned) srcEl.value = cleaned;
        updateReviewDrillCounter('short');
    };
    window.resetReviewDrill = function (drillType) {
        const dKey = getDrillStateKey(state.activeLessonId, drillType);
        state.reviewDrillAnswers[dKey] = {};
        if (state.reviewDrillOrder) delete state.reviewDrillOrder[dKey];
        delete state.reviewDrillResults[dKey];
        state.reviewLevelFilter = 'all';
        renderActiveStep();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.submitReviewDrill = async function (drillType) {
        const lid = state.activeLessonId;
        const dKey = getDrillStateKey(lid, drillType);
        const ans = state.reviewDrillAnswers[dKey] || {};
        const lesson = state.lessonCache[lid];
        const qs = lesson?.review_drills?.[drillType]?.questions || [];
        const doneCnt = countDrillAnswered(drillType, ans, qs);
        if (doneCnt === 0) {
            showToast('Em hãy chọn hoặc điền ít nhất 1 câu trước khi nộp chấm điểm nhé!', 'warn');
            return;
        }
        if (doneCnt < qs.length && !confirm(`Em mới làm ${doneCnt}/${qs.length} câu. Xác nhận nộp bài và chấm điểm ngay?`)) {
            return;
        }
        const btn = document.getElementById('btnSubmitReviewDrill');
        if (btn) { btn.disabled = true; btn.textContent = 'Đang chấm điểm...'; }
        const fd = new FormData();
        fd.append('lesson_id', String(lid));
        fd.append('drill_type', drillType);
        fd.append('answers_json', JSON.stringify(ans));
        try {
            const res = await fetch(`${API_URL}?action=submit_review_drill`, { method: 'POST', body: fd });
            const d = await res.json();
            if (!d.success) {
                showToast(d.message || 'Lỗi chấm bài.', 'error');
                if (btn) { btn.disabled = false; btn.textContent = '✓ Nộp bài & Chấm điểm (10đ)'; }
                return;
            }
            state.reviewDrillResults[dKey] = d;
            state.reviewLevelFilter = 'all';
            await loadProgress();
            renderLearnerChrome();
            renderActiveStep();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            showToast(d.message, 'success');
        } catch (e) {
            showToast('Lỗi kết nối khi chấm bài.', 'error');
            if (btn) { btn.disabled = false; btn.textContent = '✓ Nộp bài & Chấm điểm (10đ)'; }
        }
    };

    function renderStepExamples(lesson, body) {
        const lid = state.activeLessonId;
        const done = !!(getLessonProgress(lid).steps?.examples);
        const methods = lesson.method_types || [];
        const samples = lesson.sample_exercises || [];
        const count = Math.max(methods.length, samples.length);

        let html = '';
        for (let i = 0; i < count; i++) {
            const mt = methods[i] || {};
            const se = samples[i] || mt.example || {};
            const exNum = i + 1;
            const title = mt.type_title || se.title || `Dạng ${exNum}`;
            const methodHtml = mt.method_html || '';
            const prob = se.question || se.problem || se.description || '';
            const sol = se.solution || '';

            const isExCust = !!(lesson._overrides && lesson._overrides[`example:${i}`]);
            html += `
            <article class="cs-card rounded-2xl p-5 sm:p-6 space-y-4">
                <div class="flex items-center justify-between gap-2.5 border-b cs-divider pb-3">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <span class="px-2.5 py-1 rounded-lg font-mono text-xs font-extrabold shrink-0" style="background:var(--cs-amber-soft);color:var(--cs-amber);">DẠNG ${exNum}</span>
                        <h3 class="text-base sm:text-lg font-extrabold cs-text leading-snug">${esc(title)}</h3>
                    </div>
                    ${CAN_EDIT ? `<button type="button" onclick="openAdminContentEditor('example', ${i})" class="vatly-admin-edit-btn ${isExCust ? 'is-customized' : ''}" title="Chỉnh sửa phương pháp &amp; ví dụ này">Sửa dạng ${exNum}</button>` : ''}
                </div>
                ${methodHtml ? `
                <div class="cs-card-soft rounded-xl p-4 space-y-2">
                    <div class="text-xs font-extrabold uppercase tracking-wider cs-accent font-mono">📐 Phương pháp giải nhanh</div>
                    <div class="text-sm leading-relaxed cs-body space-y-1.5">${methodHtml}</div>
                </div>` : ''}
                ${prob ? `
                <div class="cs-card-soft rounded-xl p-4 space-y-3" style="border:1px solid var(--cs-amber);">
                    <div class="text-xs font-extrabold uppercase tracking-wider font-mono" style="color:var(--cs-amber);">📌 Ví dụ minh họa ${exNum}</div>
                    <div class="text-sm sm:text-[15px] leading-relaxed cs-text space-y-2">${prob}</div>
                    ${se.image ? `<div class="pt-2 text-center"><img src="${esc(se.image)}" alt="${esc(se.image_caption || 'Hình minh họa')}" class="mx-auto max-h-72 object-contain">${se.image_caption ? `<p class="text-xs cs-muted italic mt-1.5">${esc(se.image_caption)}</p>` : ''}</div>` : ''}
                </div>` : ''}
                ${sol ? `
                <details open class="cs-card-soft rounded-xl overflow-hidden">
                    <summary class="px-4 py-3 text-xs sm:text-sm font-extrabold cursor-pointer select-none flex items-center justify-between" style="color:var(--cs-green);">
                        <span>💡 Hướng dẫn giải Ví dụ ${exNum} (Bấm để ẩn/hiện)</span>
                        <span class="text-xs cs-muted">▼</span>
                    </summary>
                    <div class="px-4 pb-4 pt-1 border-t cs-divider text-sm sm:text-[15px] leading-relaxed cs-body space-y-2">${sol}</div>
                </details>` : ''}
            </article>`;
        }

        html += `
        <div class="cs-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="text-xs sm:text-sm cs-body">
                ${done ? '<strong style="color:var(--cs-green);">✓ Đã hoàn thành chặng Ví dụ mẫu.</strong>' : 'Khi đã nắm chắc phương pháp giải các dạng bài trên, chuyển sang Tự luyện nhé!'}
            </div>
            <button type="button" onclick="markStepDoneAndContinue('examples', 'practice')" class="${done ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
                <span></span> <span>${done ? 'Sang Bài tập tự luyện →' : 'Đã hiểu ví dụ & Sang Bài tập tự luyện →'}</span>
            </button>
        </div>`;
        body.innerHTML = html;
        hydrateActiveQuizSelections();
    }

    function renderStepPractice(lesson, body) {
        const lid = state.activeLessonId;
        const exList = lesson.practice_exercises || [];
        const subs = state.submissionsCache[lid] || {};
        const done = !!(getLessonProgress(lid).steps?.practice);

        if (exList.length === 0) {
            body.innerHTML = `<div class="cs-card rounded-2xl p-6 text-center space-y-4">
                <p class="text-sm cs-muted">Bài học này không có bài tự luận riêng.</p>
                <button type="button" onclick="markStepDoneAndContinue('practice', 'quiz')" class="cs-btn-primary px-5 py-2.5 rounded-full text-xs font-extrabold cursor-pointer">Sang Bài kiểm tra →</button>
            </div>`;
            return;
        }

        if (state.activePracticeIdx < 1 || state.activePracticeIdx > exList.length) state.activePracticeIdx = 1;
        const ex = exList[state.activePracticeIdx - 1];
        const sub = subs[state.activePracticeIdx] || null;

        const tsFormatSubTime = (dtStr) => {
            try {
                const d = dtStr ? new Date(String(dtStr).replace(' ', 'T')) : new Date();
                if (isNaN(d.getTime())) return '';
                return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
            } catch (e) { return ''; }
        };
        const isSubGraded = (s) => !!(s && (s.status === 'graded' || (s.score !== null && s.score !== undefined && s.score !== '')));
        const isSubPending = (s) => !!(s && !isSubGraded(s) && s.status === 'submitted');

        const tabsHtml = exList.map((item, idx) => {
            const n = idx + 1;
            const act = n === state.activePracticeIdx;
            const s = subs[n] || null;
            const graded = isSubGraded(s);
            const pending = isSubPending(s);
            const btnCls = graded
                ? (act ? 'bg-emerald-600 text-white border border-emerald-400 shadow-lg ring-2 ring-emerald-400/50' : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/60 shadow-sm')
                : (pending
                    ? (act ? 'bg-amber-600 text-white border border-amber-400 shadow-lg ring-2 ring-amber-400/50' : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/60 shadow-sm')
                    : (act ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border border-sky-300/80 shadow-lg shadow-sky-900/50 ring-2 ring-sky-400/40' : 'bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 hover:text-white border border-slate-700 hover:border-sky-400/60 shadow-sm'));
            const lbl = graded
                ? `✓ Bài ${n} (${Number(s.score)}đ)`
                : (pending ? `⏳ Bài ${n}` : `Bài ${n}`);
            return `<button type="button" onclick="selectPracticeTab(${n})" class="${btnCls} px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold tracking-wide inline-flex items-center gap-1.5 cursor-pointer transition-all min-h-[42px]">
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

        const prLevelLabel = ex.level || (state.activePracticeIdx === 1 ? 'Nhận biết' : (state.activePracticeIdx === 2 ? 'Thông hiểu' : 'Vận dụng'));
        const prLevelCls = /nhận biết/i.test(prLevelLabel)
            ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
            : (/thông hiểu/i.test(prLevelLabel)
                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40');

        body.innerHTML = `
        <div class="cs-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2.5 border-b cs-divider pb-3">
                <span class="text-sm sm:text-base font-extrabold cs-text tracking-tight">Hệ thống Bài tập Thực hành</span>
                <div class="flex flex-wrap items-center gap-2">${tabsHtml}</div>
            </div>

            <div class="space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5 flex-wrap">
                        <span class="px-2.5 py-0.5 rounded-md border font-mono text-xs font-bold ${prLevelCls}">${esc(prLevelLabel)}</span>
                        <h3 class="text-base sm:text-lg font-extrabold cs-text">${esc(ex.title || ('Bài tập tự luyện ' + state.activePracticeIdx))}</h3>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        ${CAN_EDIT ? `<button type="button" id="btnAdminEditPractice" onclick="openAdminContentEditor('practice', ${state.activePracticeIdx - 1})" class="vatly-admin-edit-btn ${lesson._overrides && lesson._overrides['practice:' + (state.activePracticeIdx - 1)] ? 'is-customized' : ''}" title="Chỉnh sửa bài tự luyện này">Sửa bài tự luyện</button>` : ''}
                        ${sub && sub.drawing_data ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold font-mono" style="background:var(--cs-accent-soft);color:var(--cs-accent);">📷 Có ảnh vở</span>` : ''}
                        ${statusBadgeHtml}
                    </div>
                </div>
                <div class="cs-card-soft rounded-xl p-4 text-sm sm:text-[15px] leading-relaxed cs-text space-y-2">${ex.description || ex.question || ''}</div>
            </div>

            ${window.tsVatlyRenderHintMentorBlock ? window.tsVatlyRenderHintMentorBlock(lid, 'practice', state.activePracticeIdx, ex) : ''}

            ${sub && sub.teacher_feedback ? `<div class="rounded-xl p-3.5 text-xs sm:text-sm" style="background:var(--cs-amber-soft);color:var(--cs-amber);"><strong>👨‍🏫 Nhận xét của Giáo viên:</strong> ${esc(sub.teacher_feedback)}</div>` : ''}

            ${renderEssayComposer('practice', state.activePracticeIdx, sub)}
        </div>

        <div class="cs-card rounded-2xl p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="text-xs sm:text-sm cs-body">
                ${done ? '<strong style="color:var(--cs-green);">✓ Đã ghi nhận hoàn thành chặng Bài tập tự luyện.</strong>' : 'Sẵn sàng kiểm tra kiến thức để mở khóa bài tiếp theo chưa?'}
            </div>
            <button type="button" onclick="markStepDoneAndContinue('practice', 'quiz')" class="${done ? 'cs-btn-primary' : 'cs-btn-success'} cs-action-col-btn px-4 py-2.5 rounded-full text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer shrink-0">
                <span></span> <span>Hoàn thành Tự luyện &amp; Sang Kiểm tra →</span>
            </button>
        </div>`;
        previewEssayMath('practice');
    }

    // =========================================================================
    // REUSABLE COMPACT MATH TOOLBAR + NOTEBOOK PHOTO UPLOADER (PRACTICE & HW)
    // =========================================================================
    const CS_MATH_QUICK = [
        { lbl: 'a/b', tex: '\\frac{}{}', tip: 'Phân số' },
        { lbl: '√x',  tex: '\\sqrt{}',   tip: 'Căn bậc hai' },
        { lbl: 'x²',  tex: '^{2}',       tip: 'Bình phương' },
        { lbl: 'xₙ',  tex: '_{}',        tip: 'Chỉ số dưới' },
        { lbl: 'ω',   tex: '\\omega',    tip: 'Tần số góc ω' },
        { lbl: 'φ',   tex: '\\varphi',   tip: 'Pha ban đầu φ' },
        { lbl: 'λ',   tex: '\\lambda',   tip: 'Bước sóng λ' },
        { lbl: 'π',   tex: '\\pi',       tip: 'Số π' },
        { lbl: 'Δ',   tex: '\\Delta',    tip: 'Delta Δ' },
        { lbl: 'v⃗',   tex: '\\vec{}',    tip: 'Vectơ' },
        { lbl: 'Ω',   tex: '\\Omega',    tip: 'Đơn vị Ôm Ω' },
        { lbl: '±',   tex: '\\pm',       tip: 'Cộng trừ ±' },
        { lbl: '≈',   tex: '\\approx',   tip: 'Xấp xỉ ≈' },
        { lbl: '°',   tex: '^{\\circ}',  tip: 'Độ góc °' },
        { lbl: '⇒',   tex: '\\Rightarrow', tip: 'Suy ra ⇒' },
    ];

    const CS_MATH_EXTRA_SYMBOLS = [
        { lbl: '·10ⁿ', tex: '\\cdot 10^{}' },
        { lbl: '·',    tex: '\\cdot' },
        { lbl: '×',    tex: '\\times' },
        { lbl: '≤',    tex: '\\le' },
        { lbl: '≥',    tex: '\\ge' },
        { lbl: '≠',    tex: '\\neq' },
        { lbl: 'cos',  tex: '\\cos()' },
        { lbl: 'sin',  tex: '\\sin()' },
        { lbl: 'tan',  tex: '\\tan()' },
        { lbl: 'μ',    tex: '\\mu' },
        { lbl: 'ε',    tex: '\\varepsilon' },
        { lbl: 'ρ',    tex: '\\rho' },
        { lbl: 'E⃗',   tex: '\\vec{E}' },
        { lbl: 'F⃗',   tex: '\\vec{F}' },
        { lbl: 'ℰ',    tex: '\\mathscr{E}' },
        { lbl: 'Wđ',   tex: 'W_{\\text{đ}}' },
        { lbl: 'Wt',   tex: 'W_{\\text{t}}' },
        { lbl: '⇔',   tex: '\\Leftrightarrow' },
    ];

    const CS_MATH_PHYSICS11 = [
        { title: 'Li độ DĐĐH',   tex: 'x = A\\cos(\\omega t + \\varphi)' },
        { title: 'Vận tốc',      tex: 'v = -\\omega A\\sin(\\omega t + \\varphi)' },
        { title: 'Gia tốc',      tex: 'a = -\\omega^2 x' },
        { title: 'Độc lập x-v',  tex: 'A^2 = x^2 + \\frac{v^2}{\\omega^2}' },
        { title: 'CLLX',         tex: 'T = 2\\pi\\sqrt{\\frac{m}{k}}' },
        { title: 'Con lắc đơn',  tex: 'T = 2\\pi\\sqrt{\\frac{l}{g}}' },
        { title: 'Cơ năng',      tex: 'W = \\frac{1}{2}m\\omega^2 A^2' },
        { title: 'Bước sóng',    tex: '\\lambda = vT = \\frac{v}{f}' },
        { title: 'Khoảng vân',   tex: 'i = \\frac{\\lambda D}{a}' },
        { title: 'Coulomb',      tex: 'F = k\\frac{|q_1 q_2|}{\\varepsilon r^2}' },
        { title: 'Điện trường',  tex: 'E = \\frac{U}{d}' },
        { title: 'Ohm toàn mạch',tex: 'I = \\frac{\\mathscr{E}}{R_N + r}' },
    ];

    function getDraftImageKey(mode, exIdx) {
        return `${state.activeLessonId}_${mode}_${exIdx}`;
    }

    function getCurrentEssayImage(mode, exIdx, sub) {
        const key = getDraftImageKey(mode, exIdx);
        if (!state.draftImages) state.draftImages = {};
        if (Object.prototype.hasOwnProperty.call(state.draftImages, key)) {
            return state.draftImages[key] || '';
        }
        return (sub && sub.drawing_data && String(sub.drawing_data).startsWith('data:image/')) ? sub.drawing_data : '';
    }

    function renderEssayComposer(mode, exIdx, sub) {
        const isHw = mode === 'hw';
        const taId = isHw ? 'csHwEssayTextarea' : 'csPracticeTextarea';
        const pvId = isHw ? 'csHwEssayPreview' : 'csPracticePreview';
        const drawerId = `csMathDrawer_${mode}`;
        const fileId = `csPhotoFile_${mode}`;
        const imgWrapId = `csPhotoPreviewWrap_${mode}`;
        const imgData = getCurrentEssayImage(mode, exIdx, sub);
        const kbSize = imgData ? Math.max(1, Math.round((imgData.length * 0.75) / 1024)) : 0;

        const quickHtml = CS_MATH_QUICK.map((b, i) =>
            `<button type="button" title="${esc(b.tip)}" onclick="insertEssayMath('${mode}', ${i}, 'quick')" class="cs-math-btn">${esc(b.lbl)}</button>`
        ).join('');

        const extraSymHtml = CS_MATH_EXTRA_SYMBOLS.map((b, i) =>
            `<button type="button" onclick="insertEssayMath('${mode}', ${i}, 'sym')" class="cs-math-btn">${esc(b.lbl)}</button>`
        ).join('');

        const physHtml = CS_MATH_PHYSICS11.map((f, i) =>
            `<button type="button" onclick="insertEssayMath('${mode}', ${i}, 'phys')" class="cs-math-formula-btn" title="Chèn công thức ${esc(f.title)}"><span class="text-[11px] font-bold cs-muted">${esc(f.title)}:</span> <span class="cs-accent">$${f.tex}$</span></button>`
        ).join('');

        const submitLabel = isHw ? `💾 Nộp BTVN Tự luận ${exIdx}` : '💾 Nộp bài tự luyện này';
        const placeholderTxt = isHw
            ? 'Nhập lời giải bài tập về nhà hoặc chụp ảnh ngoài vở bên dưới (VD: $x = 8\\cos(5\\pi t - \\frac{\\pi}{4})\\text{ cm}$)...'
            : 'Trình bày tóm tắt &amp; các bước giải hoặc chụp ảnh ngoài vở bên dưới (VD: $T = \\frac{2\\pi}{\\omega} = 0,5\\text{ s}$)...';

        return `
        <div class="space-y-3 pt-2 border-t cs-divider">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <label for="${taId}" class="text-xs font-extrabold uppercase tracking-wider cs-muted font-mono">
                    ✍️ Bài làm của bạn (gõ công thức hoặc chụp ảnh vở)
                </label>
                <button type="button" onclick="toggleMathDrawer('${mode}')" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                    <span>∑</span> <span>Công thức Lí 11 ▾</span>
                </button>
            </div>

            <!-- Thanh chèn nhanh công thức Toán–Lý gọn gàng -->
            <div class="cs-math-bar">
                <span class="text-[11px] font-bold cs-muted font-mono mr-0.5 select-none">∑</span>
                ${quickHtml}
            </div>

            <!-- Ngăn mở rộng công thức Toán & Vật lý 11 (ẩn gọn mặc định) -->
            <div id="${drawerId}" class="hidden cs-card-soft rounded-xl p-3 space-y-2.5">
                <div>
                    <div class="text-[11px] font-bold uppercase cs-muted font-mono mb-1.5">Ký hiệu Toán &amp; Vật lý bổ sung</div>
                    <div class="flex flex-wrap gap-1.5">${extraSymHtml}</div>
                </div>
                <div class="pt-2 border-t cs-divider">
                    <div class="text-[11px] font-bold uppercase cs-muted font-mono mb-1.5">Công thức Vật lý 11 hay dùng (bấm để chèn nhanh)</div>
                    <div class="flex flex-wrap gap-1.5">${physHtml}</div>
                </div>
            </div>

            <textarea id="${taId}" rows="5" oninput="previewEssayMath('${mode}')" onpaste="handleEssayPaste(event, '${mode}', ${exIdx})" placeholder="${placeholderTxt}" class="w-full rounded-xl p-3.5 text-sm cs-card-soft cs-text focus:outline-none focus:ring-2 focus:ring-sky-500">${esc(sub ? sub.solution_text : '')}</textarea>
            <div id="${pvId}" class="hidden cs-card-soft rounded-xl p-3 text-sm cs-body"></div>

            <!-- Nộp bài bằng ảnh chụp ngoài vở / tải ảnh từ máy -->
            <div class="cs-photo-zone space-y-2.5">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <span class="text-xs cs-muted">📎 Đính kèm ảnh chụp vở làm bài (JPG/PNG hoặc dán <kbd class="px-1.5 py-0.5 rounded text-[11px] font-mono cs-card">Ctrl+V</kbd>)</span>
                    <div class="shrink-0 w-full sm:w-auto">
                        <label for="${fileId}" class="cs-btn-outline cs-action-col-btn px-4 py-2.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
                            <span>📷</span> <span>Chụp / Chọn ảnh bài làm</span>
                        </label>
                        <input id="${fileId}" type="file" accept="image/*" class="hidden" onchange="handleEssayPhotoSelect(this, '${mode}', ${exIdx})">
                    </div>
                </div>

                <div id="${imgWrapId}" class="${imgData ? '' : 'hidden'} pt-2 border-t cs-divider">
                    ${imgData ? `
                    <div class="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <img src="${imgData}" alt="Ảnh bài làm học sinh" onclick="openImgLightbox(this.src, 'Ảnh bài làm của bạn')" class="w-36 h-28 object-cover rounded-xl border cursor-zoom-in shadow-sm" style="border-color:var(--cs-border-strong);">
                        <div class="space-y-1.5 flex-1 min-w-0">
                            <div class="text-xs font-extrabold" style="color:var(--cs-green);">✓ Đã đính kèm ảnh bài làm (~${kbSize} KB)</div>
                            <p class="text-[11px] cs-muted">Bấm vào ảnh để phóng to kiểm tra chữ rõ nét trước khi nộp. Giáo viên sẽ xem trực tiếp ảnh này trong Sổ chấm.</p>
                            <div class="flex flex-wrap items-center gap-2 pt-0.5">
                                <button type="button" onclick="openImgLightbox(document.querySelector('#${imgWrapId} img').src, 'Ảnh bài làm của bạn')" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer">Phóng to</button>
                                <button type="button" onclick="clearEssayPhoto('${mode}', ${exIdx})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer text-rose-500 border border-rose-500/40 hover:bg-rose-500/10">Xóa ảnh</button>
                            </div>
                        </div>
                    </div>` : ''}
                </div>
            </div>

            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                <span class="text-xs cs-muted">Có thể nộp bằng chữ, ảnh chụp vở hoặc cả hai — tự động đồng bộ sang Sổ chấm của Giáo viên.</span>
                <button type="button" onclick="submitPracticeEssay(${exIdx}, ${isHw ? 'true' : 'false'})" class="cs-btn-primary cs-action-col-btn px-4 py-2.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0">${submitLabel}</button>
            </div>
        </div>`;
    }

    window.toggleMathDrawer = function (mode) {
        const el = document.getElementById(`csMathDrawer_${mode}`);
        if (!el) return;
        el.classList.toggle('hidden');
        if (!el.classList.contains('hidden')) typesetElement(el);
    };

    window.insertEssayMath = function (mode, idx, group) {
        const ta = document.getElementById(mode === 'hw' ? 'csHwEssayTextarea' : 'csPracticeTextarea');
        if (!ta) return;
        let tex = '';
        if (group === 'quick' && CS_MATH_QUICK[idx]) tex = CS_MATH_QUICK[idx].tex;
        else if (group === 'sym' && CS_MATH_EXTRA_SYMBOLS[idx]) tex = CS_MATH_EXTRA_SYMBOLS[idx].tex;
        else if (group === 'phys' && CS_MATH_PHYSICS11[idx]) tex = CS_MATH_PHYSICS11[idx].tex;
        if (!tex) return;

        const start = ta.selectionStart ?? ta.value.length;
        const end = ta.selectionEnd ?? ta.value.length;
        const before = ta.value.slice(0, start);
        const selected = ta.value.slice(start, end);
        const after = ta.value.slice(end);

        // Kiểm tra con trỏ có đang nằm bên trong cặp $...$ trên dòng hiện tại hay không
        const lineStart = before.lastIndexOf('\n') + 1;
        const beforeLine = before.slice(lineStart);
        const dollarCount = (beforeLine.match(/(?<!\\)\$/g) || []).length;
        const inMath = (dollarCount % 2 === 1);

        let inserted = tex;
        if (selected && inserted.includes('{}')) {
            inserted = inserted.replace('{}', `{${selected}}`);
        }
        const wrapped = inMath ? inserted : `$${inserted}$`;
        ta.value = before + wrapped + after;

        // Đặt con trỏ vào trong dấu ngoặc nhọn trống đầu tiên (nếu có) để gõ tiếp ngay
        const emptyBracePos = wrapped.indexOf('{}');
        const emptyParenPos = wrapped.indexOf('()');
        let caret = start + wrapped.length;
        if (emptyBracePos !== -1) caret = start + emptyBracePos + 1;
        else if (emptyParenPos !== -1) caret = start + emptyParenPos + 1;

        ta.focus();
        ta.setSelectionRange(caret, caret);
        previewEssayMath(mode);
    };

    let _mathPreviewTimer = null;
    window.previewEssayMath = function (mode) {
        const isHw = mode === 'hw';
        const ta = document.getElementById(isHw ? 'csHwEssayTextarea' : 'csPracticeTextarea');
        const pv = document.getElementById(isHw ? 'csHwEssayPreview' : 'csPracticePreview');
        if (!ta || !pv) return;
        const val = ta.value.trim();
        if (!val) { pv.classList.add('hidden'); return; }
        pv.classList.remove('hidden');
        pv.innerHTML = `<div class="text-[11px] font-bold cs-muted mb-1 font-mono">XEM TRƯỚC CÔNG THỨC:</div><div>${esc(val).replace(/\n/g, '<br>')}</div>`;
        clearTimeout(_mathPreviewTimer);
        _mathPreviewTimer = setTimeout(() => typesetElement(pv), 120);
    };
    window.previewPracticeMath = function () { window.previewEssayMath('practice'); };

    function compressPhotoToDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
            reader.onload = () => {
                const img = new Image();
                img.onerror = () => reject(new Error('File không phải hình ảnh hợp lệ.'));
                img.onload = () => {
                    const maxSide = 1600;
                    let w = img.naturalWidth || img.width;
                    let h = img.naturalHeight || img.height;
                    if (Math.max(w, h) > maxSide) {
                        const ratio = maxSide / Math.max(w, h);
                        w = Math.round(w * ratio);
                        h = Math.round(h * ratio);
                    }
                    const cvs = document.createElement('canvas');
                    cvs.width = w;
                    cvs.height = h;
                    const ctx = cvs.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(img, 0, 0, w, h);
                    let out = cvs.toDataURL('image/jpeg', 0.82);
                    if (out.length > 1800000) out = cvs.toDataURL('image/jpeg', 0.68);
                    if (out.length > 2300000) out = cvs.toDataURL('image/jpeg', 0.55);
                    resolve(out);
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    async function applyEssayPhotoFile(file, mode, exIdx) {
        if (!file || !file.type || !file.type.startsWith('image/')) {
            showToast('Vui lòng chọn file hình ảnh (JPG, PNG, WEBP...).', 'warn');
            return;
        }
        try {
            showToast('Đang nén tối ưu ảnh bài làm...', 'info');
            const dataUrl = await compressPhotoToDataUrl(file);
            if (!state.draftImages) state.draftImages = {};
            state.draftImages[getDraftImageKey(mode, exIdx)] = dataUrl;
            const kbSize = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
            const wrap = document.getElementById(`csPhotoPreviewWrap_${mode}`);
            if (wrap) {
                wrap.classList.remove('hidden');
                wrap.innerHTML = `
                <div class="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <img src="${dataUrl}" alt="Ảnh bài làm học sinh" onclick="openImgLightbox(this.src, 'Ảnh bài làm của bạn')" class="w-36 h-28 object-cover rounded-xl border cursor-zoom-in shadow-sm" style="border-color:var(--cs-border-strong);">
                    <div class="space-y-1.5 flex-1 min-w-0">
                        <div class="text-xs font-extrabold" style="color:var(--cs-green);">✓ Đã đính kèm ảnh bài làm (~${kbSize} KB)</div>
                        <p class="text-[11px] cs-muted">Bấm vào ảnh để phóng to kiểm tra chữ rõ nét trước khi nộp. Giáo viên sẽ xem trực tiếp ảnh này trong Sổ chấm.</p>
                        <div class="flex flex-wrap items-center gap-2 pt-0.5">
                            <button type="button" onclick="openImgLightbox(document.querySelector('#csPhotoPreviewWrap_${mode} img').src, 'Ảnh bài làm của bạn')" class="cs-btn-outline px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer">Phóng to</button>
                            <button type="button" onclick="clearEssayPhoto('${mode}', ${exIdx})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer text-rose-500 border border-rose-500/40 hover:bg-rose-500/10">Xóa ảnh</button>
                        </div>
                    </div>
                </div>`;
            }
            showToast(`Đã gắn ảnh chụp vở (~${kbSize} KB). Bấm nút Nộp bài để lưu!`, 'success');
        } catch (err) {
            showToast(err.message || 'Không xử lý được ảnh.', 'error');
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
                if (f) {
                    e.preventDefault();
                    applyEssayPhotoFile(f, mode, exIdx);
                    return;
                }
            }
        }
    };

    window.clearEssayPhoto = function (mode, exIdx) {
        if (!state.draftImages) state.draftImages = {};
        state.draftImages[getDraftImageKey(mode, exIdx)] = '';
        const wrap = document.getElementById(`csPhotoPreviewWrap_${mode}`);
        if (wrap) {
            wrap.classList.add('hidden');
            wrap.innerHTML = '';
        }
        showToast('Đã gỡ ảnh đính kèm.', 'info');
    };

    window.selectPracticeTab = function (n) {
        state.activePracticeIdx = n;
        renderActiveStep();
    };

    window.submitPracticeEssay = async function (exIdx, isHw) {
        const mode = isHw ? 'hw' : 'practice';
        const ta = document.getElementById(isHw ? 'csHwEssayTextarea' : 'csPracticeTextarea');
        if (!ta) return;
        const txt = ta.value.trim();
        const lid = state.activeLessonId;
        const subKey = isHw ? (100 + exIdx) : exIdx;
        const existingSub = (state.submissionsCache[lid] || {})[subKey] || null;
        const imgData = getCurrentEssayImage(mode, exIdx, existingSub);

        if (!txt && !imgData) {
            showToast('Vui lòng nhập lời giải hoặc chụp/chọn ảnh bài làm ngoài vở trước khi nộp.', 'warn');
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
                if (state.draftImages) delete state.draftImages[getDraftImageKey(mode, exIdx)];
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
        } catch (e) {
            showToast('Lỗi mạng khi nộp bài.', 'error');
        }
    };

    // =========================================================================
    // SEMESTER 1 — BỘ 20 ĐỀ ÔN TẬP CUỐI KỲ 1 (MỤC 6 CỦA ÔN TẬP HỌC KỲ 1)
    // =========================================================================
    function renderStepSemesterExams(lesson, body) {
        const examIds = (LESSON_META[state.activeLessonId]?.semester_exam_ids || []).filter(id => !!LESSON_META[id]);
        const totalExams = examIds.length;
        const passedExams = examIds.filter(id => getLessonProgress(id).is_completed).length;
        const scoredList = examIds
            .map(id => parseFloat(getLessonProgress(id).exam_score || 0))
            .filter(v => v > 0);
        const avgScore = scoredList.length ? (scoredList.reduce((a, b) => a + b, 0) / scoredList.length).toFixed(2) : '—';

        const cardsHtml = examIds.map((eid, idx) => {
            const em = LESSON_META[eid];
            const pr = getLessonProgress(eid);
            const isDone = !!pr.is_completed;
            const best = (pr.exam_score && parseFloat(pr.exam_score) > 0) ? parseFloat(pr.exam_score) : null;
            const attempts = pr.exam_attempts || 0;
            const passReq = getPassScore(eid);
            return `
            <div class="cs-card-soft rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition hover:border-sky-500/60" style="${isDone ? 'border-color:rgba(22,163,74,0.45);' : ''}">
                <div class="space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="px-2.5 py-0.5 rounded-md text-[11px] font-extrabold font-mono uppercase" style="background:${isDone ? 'var(--cs-green-soft)' : 'var(--cs-amber-soft)'};color:${isDone ? 'var(--cs-green)' : 'var(--cs-amber)'};">
                            ${isDone ? '✓ ĐẠT CHUẨN' : ('ĐỀ SỐ ' + String(idx + 1).padStart(2, '0'))}
                        </span>
                        <span class="text-xs font-mono font-bold ${best !== null ? (isDone ? '' : 'cs-accent') : 'cs-muted'}" style="${best !== null && isDone ? 'color:var(--cs-green);' : ''}">
                            ${best !== null ? best.toFixed(2) + ' / 10đ' : (attempts > 0 ? attempts + ' lần làm' : 'Chưa làm')}
                        </span>
                    </div>
                    <h4 class="text-sm sm:text-base font-extrabold cs-text leading-snug">${esc(em.title)}</h4>
                    <div class="flex flex-wrap gap-1.5 text-[11px]">
                        <span class="px-2 py-0.5 rounded-md font-semibold cs-card cs-muted">📝 28 câu • 50p</span>
                        <span class="px-2 py-0.5 rounded-md font-semibold" style="background:var(--cs-green-soft);color:var(--cs-green);">40% Biết</span>
                        <span class="px-2 py-0.5 rounded-md font-semibold" style="background:var(--cs-accent-soft);color:var(--cs-accent);">30% Hiểu</span>
                        <span class="px-2 py-0.5 rounded-md font-semibold" style="background:var(--cs-amber-soft);color:var(--cs-amber);">30% VD</span>
                    </div>
                    <div class="text-[11px] cs-muted">Phạm vi: 50% Chương I (Dao động) • 50% Chương II (Sóng) • Đạt ≥ ${passReq}đ</div>
                </div>
                <button type="button" onclick="openLesson(${eid}, 'quiz')" class="${isDone ? 'cs-btn-outline' : 'cs-btn-primary'} w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]">
                    <span>${IS_TEACHER ? '' : ''}</span> <span>${IS_TEACHER ? `Mở Đề ${String(idx + 1).padStart(2, '0')} (Xem đề &amp; Giải) →` : (best !== null ? `Làm lại Đề ${String(idx + 1).padStart(2, '0')} →` : `Bắt đầu làm Đề ${String(idx + 1).padStart(2, '0')} →`)}</span>
                </button>
            </div>`;
        }).join('');

        body.innerHTML = `
        <div class="cs-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b cs-divider pb-4">
                <div class="space-y-1.5">
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase font-mono" style="background:var(--cs-amber-soft);color:var(--cs-amber);">
                        🎯 MỤC 6 • BỘ 20 ĐỀ ÔN TẬP CUỐI HỌC KỲ 1 (CHƯƠNG I &amp; II)
                    </span>
                    <h3 class="text-xl sm:text-2xl font-black cs-text font-heading">20 Đề ôn tập Cuối học kỳ 1 — Vật lý 11</h3>
                    <p class="text-xs sm:text-sm cs-muted leading-relaxed">
                        Trích chọn từ Ngân hàng câu hỏi Vật lý 11 chuẩn GDPT 2018 (không trùng lặp giữa các đề). Mỗi đề gồm <strong>28 câu / 50 phút / 10,0 điểm</strong> cân đối <strong>50% Chương I (Dao động) + 50% Chương II (Sóng)</strong> và phân bổ đều 3 mức độ tư duy.
                    </p>
                </div>
                <div class="grid grid-cols-2 gap-2.5 shrink-0 min-w-[210px]">
                    <div class="cs-card-soft rounded-xl p-3 text-center">
                        <div class="text-[11px] font-bold cs-muted uppercase font-mono">Đề đạt chuẩn</div>
                        <div class="text-xl font-black font-mono cs-text mt-0.5">${passedExams}/${totalExams}</div>
                    </div>
                    <div class="cs-card-soft rounded-xl p-3 text-center">
                        <div class="text-[11px] font-bold cs-muted uppercase font-mono">Điểm TB</div>
                        <div class="text-xl font-black font-mono cs-accent mt-0.5">${avgScore}</div>
                    </div>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center text-xs sm:text-sm">
                <div class="cs-card-soft rounded-xl p-3.5" style="border-color:rgba(22,163,74,0.35);">
                    <div class="font-extrabold" style="color:var(--cs-green);">NHẬN BIẾT • ~40% (11 câu / 3,50đ)</div>
                    <div class="text-[11px] cs-muted mt-1">8 câu TN (2,00đ) • 1 Đúng/Sai (1,0đ) • 2 TLN (0,50đ)</div>
                </div>
                <div class="cs-card-soft rounded-xl p-3.5" style="border-color:rgba(56,189,248,0.35);">
                    <div class="font-extrabold cs-accent">HIỂU • ~32% (9 câu / 3,75đ)</div>
                    <div class="text-[11px] cs-muted mt-1">5 câu TN (1,25đ) • 2 Đúng/Sai (2,0đ) • 2 TLN (0,50đ)</div>
                </div>
                <div class="cs-card-soft rounded-xl p-3.5" style="border-color:rgba(245,158,11,0.35);">
                    <div class="font-extrabold" style="color:var(--cs-amber);">VẬN DỤNG • ~28% (8 câu / 2,75đ)</div>
                    <div class="text-[11px] cs-muted mt-1">5 câu TN (1,25đ) • 1 Đúng/Sai (1,0đ) • 2 TLN (0,50đ)</div>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                ${cardsHtml}
            </div>
        </div>`;
    }

    // =========================================================================
    // STEP 4: GRADED QUIZ (COURSERA ASSESSMENT GATE — KIỂU 1 UNLOCK)
    // =========================================================================
    function renderStepQuiz(lesson, body) {
        if (state.quizActive && !state.quizIsHw) {
            renderActiveQuizRunner(lesson.exam, body, false);
            return;
        }
        if (state.quizResult && !state.quizIsHw) {
            renderQuizResultScreen(state.quizResult, body, false);
            return;
        }
        if (IS_TEACHER && state.teacherExamViewMode && !state.teacherExamViewIsHw && window.TsVatlyTeacherExamTools) {
            const lidTv = state.activeLessonId;
            const mTv = LESSON_META[lidTv] || {};
            const tvHeading = isMockExam(lidTv)
                ? mTv.title
                : (isSemesterReview(lidTv)
                    ? 'Bài kiểm tra tổng hợp Học kỳ 1 (Chương I & Chương II)'
                    : (isReviewLesson(lidTv) ? `Bài kiểm tra kết thúc ${mTv.category}` : `Đề kiểm tra — Bài ${mTv.number}: ${mTv.title || ''}`));
            window.TsVatlyTeacherExamTools.renderExamView({
                body: body,
                lesson: lesson,
                lid: lidTv,
                cfg: lesson.exam || {},
                isHw: false,
                mode: state.teacherExamViewMode,
                heading: tvHeading,
                esc: esc,
                formatMathText: formatMathText,
                resolveMediaUrl: resolveMediaUrl,
                renderLevelPill: renderLevelPill,
                typesetElement: typesetElement,
                onBack: () => closeTeacherExamView(),
                onSwitchMode: (m) => openTeacherExamView(m, false)
            });
            return;
        }

        const lid = state.activeLessonId;
        const pr = getLessonProgress(lid);
        const passReq = getPassScore(lid);
        const isPassed = !!pr.is_completed;
        const bestScore = pr.exam_score ? parseFloat(pr.exam_score) : null;
        const attempts = parseInt(pr.exam_attempts || 0, 10);
        const mcqN = (lesson.exam?.mcq_questions || []).length;
        const tfN = (lesson.exam?.true_false_questions || []).length;
        const shN = (lesson.exam?.short_answer_questions || []).length;
        const totalN = mcqN + tfN + shN;
        const examMins = lesson.exam?.time_limit_minutes || 50;
        const mcqPt = Number(lesson.exam?.mcq_points_per_question ?? 0.25);
        const shPt = Number(lesson.exam?.short_points_per_question ?? (shN === 6 ? 0.25 : 0.5));
        const fmtPt = (n) => (Math.round(n * 100) / 100).toFixed(n % 1 === 0 ? 1 : (Math.round(n * 100) % 10 === 0 ? 1 : 2)).replace('.', ',');
        const mcqMaxStr = (mcqN * mcqPt).toFixed(1).replace('.', ',');
        const tfMaxStr = (tfN * 1.0).toFixed(1).replace('.', ',');
        const shMaxStr = (shN * shPt).toFixed(1).replace('.', ',');

        const isRev = isReviewLesson(lid);
        const isSemRev = isSemesterReview(lid);
        const isMock = isMockExam(lid);
        const isThaiPhienMock = isMock && [52, 53, 54].includes(Number(lid));
        const isThamKhaoMock = isMock && [59, 60, 61, 62].includes(Number(lid));
        const isNguyenKhuyenMock = isMock && [55, 56, 57, 58].includes(Number(lid));
        const isMockInSem = isThaiPhienMock || isThamKhaoMock || isNguyenKhuyenMock;
        const mockSchoolName = isThamKhaoMock
            ? 'Đề tham khảo CKI 2026–2027'
            : (isNguyenKhuyenMock ? 'THCS &amp; THPT Nguyễn Khuyến' : 'THPT Thái Phiên');
        const mockSourceLabel = isThamKhaoMock
            ? 'Đề tham khảo ôn tập Cuối kỳ 1 năm học 2026–2027'
            : `Đề minh họa ôn tập Cuối kỳ 1 trường ${isNguyenKhuyenMock ? 'THCS &amp; THPT Nguyễn Khuyến' : 'THPT Thái Phiên'}`;
        const nextLid = getNextLessonId(lid);
        const quizHeading = isMock
            ? LESSON_META[lid].title
            : (isSemRev
                ? 'Bài kiểm tra tổng hợp Học kỳ 1 (Chương I & Chương II)'
                : (isRev ? `Bài kiểm tra kết thúc ${LESSON_META[lid].category}` : `Kiểm tra đạt chuẩn — Bài ${LESSON_META[lid].number}`));
        const quizDesc = isMockInSem
            ? `${mockSourceLabel} (${mcqN} TN × ${fmtPt(mcqPt)}đ • ${tfN} Đ/S × 1,0đ • ${shN} TLN × ${fmtPt(shPt)}đ — Tổng 10,0 điểm, ${examMins} phút). Đạt từ <strong>${passReq} / 10 điểm</strong> để nhận +10 Điểm Checkpoint &amp; tích lũy TeenCoin từ 8,0đ.`
            : (isMock
                ? `Đề thi chuẩn cấu trúc Cuối kỳ 1 Vật lý 11 (<strong>50% Chương I: Dao động • 50% Chương II: Sóng</strong>) — phân bổ đều <strong>40% Biết (4,0đ) • 30% Hiểu (3,0đ) • 30% Vận dụng (3,0đ)</strong>. Đạt từ <strong>${passReq} / 10 điểm</strong> để nhận +10 Điểm Checkpoint.`
                : (nextLid
                    ? `Hoàn thành đạt từ <strong>${passReq} / 10 điểm</strong> để nhận +10 Điểm Checkpoint và tự động mở khóa <strong>${esc(lessonShortCode(nextLid))}</strong>.`
                    : `Hoàn thành đạt từ <strong>${passReq} / 10 điểm</strong> để nhận +10 Điểm Checkpoint và hoàn tất chương trình Vật Lý 11!`));

        const cogMatrixHtml = (isMock || isSemRev) ? (() => {
            const lvlBuckets = { 'Nhận biết': { tn: 0, ds: 0, tln: 0, pts: 0 }, 'Hiểu': { tn: 0, ds: 0, tln: 0, pts: 0 }, 'Vận dụng': { tn: 0, ds: 0, tln: 0, pts: 0 } };
            (lesson.exam?.mcq_questions || []).forEach(q => { const b = lvlBuckets[q.level]; if (b) { b.tn++; b.pts += mcqPt; } });
            (lesson.exam?.true_false_questions || []).forEach(q => { const b = lvlBuckets[q.level]; if (b) { b.ds++; b.pts += 1.0; } });
            (lesson.exam?.short_answer_questions || []).forEach(q => { const b = lvlBuckets[q.level]; if (b) { b.tln++; b.pts += shPt; } });
            const fmtLvlCard = (key, title, styleStr, titleStyle, titleCls) => {
                const b = lvlBuckets[key];
                const cnt = b.tn + b.ds + b.tln;
                const pct = totalN > 0 ? Math.round(cnt * 100 / totalN) : 0;
                return `<div class="cs-card-soft rounded-xl p-3" style="${styleStr}">
                    <div class="font-extrabold ${titleCls || ''}" ${titleStyle ? `style="${titleStyle}"` : ''}>${title} • ~${pct}% (${cnt} câu / ${fmtPt(b.pts)}đ)</div>
                    <div class="text-[11px] cs-muted mt-0.5">${b.tn} TN (${fmtPt(b.tn * mcqPt)}đ) • ${b.ds} Đ/S (${fmtPt(b.ds)}đ) • ${b.tln} TLN (${fmtPt(b.tln * shPt)}đ)</div>
                </div>`;
            };
            return `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center text-xs">
                ${fmtLvlCard('Nhận biết', 'MỨC BIẾT', 'border-color:rgba(22,163,74,0.35);', 'color:var(--cs-green);', '')}
                ${fmtLvlCard('Hiểu', 'MỨC HIỂU', 'border-color:rgba(56,189,248,0.35);', '', 'cs-accent')}
                ${fmtLvlCard('Vận dụng', 'MỨC VẬN DỤNG', 'border-color:rgba(245,158,11,0.35);', 'color:var(--cs-amber);', '')}
            </div>`;
        })() : '';

        body.innerHTML = `
        <div class="cs-card rounded-2xl p-6 sm:p-8 space-y-6">
            ${isMock ? `
            <div class="flex flex-wrap items-center justify-between gap-2 pb-1">
                <button type="button" onclick="openLesson(31, '${isMockInSem ? 'theory' : 'semester_exams'}')" class="cs-btn-outline px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                    <span>←</span> <span>${isMockInSem ? 'Về Ôn tập Học kỳ 1' : 'Về danh sách 20 Đề Cuối kỳ 1'}</span>
                </button>
                <span class="text-xs font-mono cs-muted">${isMockInSem ? `${mockSchoolName} • Ôn tập Cuối kỳ 1` : 'Phạm vi: Chương I (50%) &amp; Chương II (50%)'}</span>
            </div>` : ''}
            <div class="flex flex-wrap items-start justify-between gap-4 border-b cs-divider pb-5">
                <div class="space-y-1.5 flex-1 min-w-[260px]">
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase font-mono" style="background:var(--cs-amber-soft);color:var(--cs-amber);">
                        ${isMock ? '🎯 ĐỀ ÔN TẬP CUỐI KỲ 1 (40% BIẾT • 30% HIỂU • 30% VẬN DỤNG)' : (isSemRev ? '🏆 KIỂM TRA TỔNG HỢP HỌC KỲ 1 (40% BIẾT • 30% HIỂU • 30% VẬN DỤNG)' : (isRev ? '🏆 Bài kiểm tra kết thúc chương (40% Biết • 30% Hiểu • 30% Vận dụng)' : '📝 Bài kiểm tra chấm điểm (40% Biết • 30% Hiểu • 30% Vận dụng)'))}
                    </span>
                    <div class="flex flex-wrap items-center gap-2.5">
                        <h3 class="text-xl sm:text-2xl font-black cs-text font-heading">${esc(quizHeading)}</h3>
                        ${CAN_EDIT ? `<button type="button" id="btnAdminEditExam" onclick="openAdminExamEditor('exam')" class="vatly-admin-edit-btn ${lesson._overrides && lesson._overrides['exam:0'] ? 'is-customized' : ''}" title="Chỉnh sửa bộ câu hỏi kiểm tra">Sửa bộ đề ${totalN} câu</button>` : ''}
                        ${IS_TEACHER ? `<button type="button" onclick="pushLessonExamToBank(${lid}, false)" class="cs-btn-outline px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer" style="border-color:rgba(16,185,129,0.55);color:var(--cs-green);" title="Lưu trọn bộ câu hỏi, hình ảnh, công thức và đáp án vào Kho đề thi"><span>Lưu vào kho đề</span></button>` : ''}
                    </div>
                    <p class="text-sm cs-muted">${quizDesc}</p>
                </div>
                <div class="cs-card-soft rounded-2xl px-5 py-3.5 text-center min-w-[140px]">
                    <div class="text-[11px] font-bold uppercase cs-muted font-mono">Điểm cao nhất</div>
                    <div class="text-2xl font-black font-mono mt-0.5" style="color:${isPassed ? 'var(--cs-green)' : (bestScore !== null ? 'var(--cs-amber)' : 'var(--cs-muted)')};">
                        ${bestScore !== null && bestScore > 0 ? bestScore.toFixed(2) + ' / 10' : '—'}
                    </div>
                    <div class="text-[11px] cs-muted mt-0.5">${isPassed ? '✓ Đã đạt chuẩn' : (attempts > 0 ? attempts + ' lần làm' : 'Chưa thi')}</div>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
                <div class="cs-card-soft rounded-xl p-4 space-y-1">
                    <div class="font-mono text-xs cs-accent font-bold">PHẦN I • ${mcqMaxStr} ĐIỂM</div>
                    <div class="font-extrabold cs-text">${mcqN} câu Trắc nghiệm</div>
                    <div class="text-xs cs-muted">Chọn 1 đáp án đúng (${fmtPt(mcqPt)}đ/câu)</div>
                </div>
                <div class="cs-card-soft rounded-xl p-4 space-y-1">
                    <div class="font-mono text-xs font-bold" style="color:var(--cs-green);">PHẦN II • ${tfMaxStr} ĐIỂM</div>
                    <div class="font-extrabold cs-text">${tfN} câu Đúng / Sai</div>
                    <div class="text-xs cs-muted">4 ý a, b, c, d theo barem Bộ GD</div>
                </div>
                <div class="cs-card-soft rounded-xl p-4 space-y-1">
                    <div class="font-mono text-xs font-bold" style="color:var(--cs-amber);">PHẦN III • ${shMaxStr} ĐIỂM</div>
                    <div class="font-extrabold cs-text">${shN} câu Trả lời ngắn</div>
                    <div class="text-xs cs-muted">Điền kết quả số (${fmtPt(shPt)}đ/câu)</div>
                </div>
            </div>

            ${cogMatrixHtml}

            <div class="flex flex-wrap items-center justify-center gap-3 pt-3">
                ${IS_TEACHER ? `
                <button type="button" onclick="openTeacherExamView('preview', false)" class="cs-btn-primary px-7 py-3.5 rounded-full text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer min-h-[46px] shadow-md">
                    <span></span> <span>Xem đề</span>
                </button>
                <button type="button" onclick="openTeacherExamView('solutions', false)" class="cs-btn-success px-7 py-3.5 rounded-full text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer min-h-[46px] shadow-md">
                    <span></span> <span>Hướng dẫn giải</span>
                </button>
                <button type="button" onclick="downloadLessonExamSolutions(false)" class="cs-btn-outline px-6 py-3.5 rounded-full text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer min-h-[46px] shadow-sm" style="border-color:rgba(56,189,248,0.6);color:var(--cs-accent);" title="Mở bản in A4 / Lưu PDF đáp án và hướng dẫn giải chi tiết để phát cho học sinh">
                    <span></span> <span>Tải hướng dẫn giải</span>
                </button>
                <button type="button" onclick="pushLessonExamToBank(${lid}, false)" class="cs-btn-outline px-6 py-3.5 rounded-full text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer min-h-[46px] shadow-sm" style="border-color:rgba(16,185,129,0.55);color:var(--cs-green);" title="Lưu trọn bộ đề này vào Kho đề để giao bài trực tuyến">
                    <span></span> <span>Lưu vào kho đề</span>
                </button>
                ` : `
                <div class="cs-tip-wrap">
                    <button type="button" onclick="startQuiz(false)" title="${isMock ? 'Bắt đầu làm đề ôn tập Cuối kỳ 1' : 'Điều kiện mở khóa bài tiếp theo'}" aria-describedby="csQuizUnlockTip" class="cs-btn-primary px-7 py-3.5 rounded-full text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer min-h-[46px]">
                        <span></span> <span>${attempts > 0 ? (isMock ? `Làm lại đề (${examMins} phút)` : `Làm lại bài kiểm tra (${examMins} phút)`) : (isMock ? `Bắt đầu làm đề (${examMins} phút)` : `Bắt đầu làm bài kiểm tra (${examMins} phút)`)}</span>
                    </button>
                    <span id="csQuizUnlockTip" role="tooltip" class="cs-tip-bubble">${isMock ? '🎯 Đề chuẩn 40% Biết • 30% Hiểu • 30% Vận dụng' : '🔓 Điều kiện mở khóa bài tiếp theo'}</span>
                </div>
                ${(IS_TEACHER || (isPassed && attempts >= 3)) ? `
                <button type="button" onclick="openQuizReview(false)" class="cs-btn-outline px-5 py-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
                    <span></span> <span>Hướng dẫn giải</span>
                </button>` : (attempts > 0 ? `<span class="px-4 py-2.5 rounded-full text-xs font-mono font-bold cs-card-soft cs-muted">${attempts < 3 ? `🔒 Đã làm ${attempts}/3 lần • Cần ≥ 3 lần &amp; ≥ ${passReq}đ để mở Hướng dẫn giải` : `🔒 Đạt ≥ ${passReq}đ để mở khóa Hướng dẫn giải`}</span>` : '')}
                `}
                ${isSemRev ? `
                <button type="button" onclick="switchStep('semester_exams')" class="cs-btn-success px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
                    <span>Mở Bộ 20 Đề Cuối kỳ 1 →</span>
                </button>` : (isPassed && nextLid ? `
                <button type="button" onclick="openLesson(${nextLid}, '${isMockExam(nextLid) ? 'quiz' : 'theory'}')" class="cs-btn-success px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
                    <span>Sang ${esc(lessonShortCode(nextLid))} ngay →</span>
                </button>` : '')}
            </div>

            <div id="quizReviewContainer" class="space-y-4"></div>
        </div>`;
    }

    function enterQuizFullscreenSafe() {
        try {
            const el = document.documentElement;
            const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
            if (rfs && !document.fullscreenElement) {
                const p = rfs.call(el);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            }
        } catch (e) {}
    }

    function exitQuizFullscreenSafe() {
        try {
            document.body.style.overflow = '';
            const efs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
            if (efs && (document.fullscreenElement || document.webkitFullscreenElement)) {
                const p = efs.call(document);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            }
        } catch (e) {}
    }

    window.toggleQuizOmrSidebar = function (force = null) {
        const sb = document.getElementById('csQuizOmrSidebar');
        if (!sb) return;
        if (force === true) sb.classList.remove('hidden');
        else if (force === false) sb.classList.add('hidden');
        else sb.classList.toggle('hidden');
    };

    function getQuizDraftId(isHw) {
        return `vatly11_${state.activeLessonId}_${isHw ? 'hw' : 'exam'}`;
    }

    function shuffleQuizArray(arr) {
        const a = Array.isArray(arr) ? arr.slice() : [];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }

    function hasSelfRefMcqOptions(opts) {
        if (!Array.isArray(opts)) return false;
        const joined = opts.map(o => String(o || '')).join(' ').toLowerCase();
        return /\b(cả\s*(hai|ba|bốn|3|4)|tất\s*cả|[abcd]\s*và\s*[abcd]|phương\s*án\s*trên)\b/.test(joined);
    }

    function buildQuizOrder(cfg) {
        const mcqList = cfg?.mcq_questions || [];
        const tfList = cfg?.true_false_questions || [];
        const shList = cfg?.short_answer_questions || [];
        const mcqOpts = {};
        mcqList.forEach(q => {
            const base = (q.options || []).map((_, oi) => oi);
            mcqOpts[q.id] = hasSelfRefMcqOptions(q.options) ? base : shuffleQuizArray(base);
        });
        return {
            mcq: shuffleQuizArray(mcqList.map(q => q.id)),
            tf: shuffleQuizArray(tfList.map(q => q.id)),
            sh: shuffleQuizArray(shList.map(q => q.id)),
            mcqOpts
        };
    }

    function applyQuizOrderList(items, idOrder) {
        const arr = Array.isArray(items) ? items : [];
        if (!Array.isArray(idOrder) || !idOrder.length) return arr;
        const map = new Map(arr.map(q => [String(q.id), q]));
        const out = [];
        idOrder.forEach(id => {
            const k = String(id);
            if (map.has(k)) { out.push(map.get(k)); map.delete(k); }
        });
        map.forEach(q => out.push(q));
        return out;
    }

    function saveActiveQuizDraft() {
        if (!state.quizActive || !window.TSQuizStability) return;
        window.TSQuizStability.saveDraft(__TSD_hoc_vatly11_online[13], getQuizDraftId(state.quizIsHw), {
            active: true,
            answers: state.quizAnswers,
            remainSec: state.quizRemainSec,
            quizOrder: state.quizOrder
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
            course: 'vatly11',
            lessonId: lid,
            draftUser: __TSD_hoc_vatly11_online[14],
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

        // Bật toàn màn hình ĐỒNG BỘ ngay trong thao tác bấm nút của người dùng
        enterQuizFullscreenSafe();
        document.body.style.overflow = 'hidden';

        const draft = window.TSQuizStability
            ? window.TSQuizStability.loadDraft(__TSD_hoc_vatly11_online[14], getQuizDraftId(!!isHw))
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
        state.quizOrder = (draft && draft.quizOrder && Array.isArray(draft.quizOrder.mcq))
            ? draft.quizOrder
            : buildQuizOrder(cfg);
        state.quizResult = null;
        state.quizTabSwitches = 0;
        const defaultSec = (cfg.time_limit_minutes || 50) * 60;
        state.quizRemainSec = (draft && Number(draft.remainSec) > 10 && Number(draft.remainSec) <= defaultSec)
            ? Number(draft.remainSec)
            : defaultSec;

        if (window.TSQuizStability) window.TSQuizStability.setExamActive(true);
        saveActiveQuizDraft();

        if (window.TeenSchoolsExamLock) {
            window.TeenSchoolsExamLock.activateForCourse({
                courseKey: 'vatly11',
                lessonId: state.activeLessonId,
                onViolation: (cnt) => { state.quizTabSwitches = cnt; },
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
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    function stopQuizTimer() {
        if (state.quizTimerId) { clearInterval(state.quizTimerId); state.quizTimerId = null; }
    }

    function formatClock(sec) {
        const m = Math.floor(sec / 60), s = sec % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function sanitizeQuizShortValue(rawVal, customMaxLen = null) {
        const maxLen = customMaxLen || 48;
        if (typeof window.sanitizeShortAnswerInput === 'function') {
            return window.sanitizeShortAnswerInput(rawVal, maxLen);
        }
        return String(rawVal || '').replace(/[\u2212\u2013\u2014]/g, '-').slice(0, maxLen);
    }

    function scrollToQuizCard(domId) {
        const el = document.getElementById(domId);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-2', 'ring-sky-400');
        setTimeout(() => el.classList.remove('ring-2', 'ring-sky-400'), 1400);
    }

    function renderActiveQuizRunner(cfg, body, isHw) {
        const ord = state.quizOrder || buildQuizOrder(cfg);
        const mcq = applyQuizOrderList(cfg.mcq_questions || [], ord.mcq);
        const tf = applyQuizOrderList(cfg.true_false_questions || [], ord.tf);
        const sh = applyQuizOrderList(cfg.short_answer_questions || [], ord.sh);
        const isMockSa = !isHw && isMockExam(state.activeLessonId);
        const saMaxLen = 48;
        const totalQ = mcq.length + tf.length + sh.length;
        const letters = ['A', 'B', 'C', 'D'];

        const mcqPt = Number(cfg.mcq_points_per_question ?? 0.25);
        const shPt = Number(cfg.short_points_per_question ?? (sh.length === 6 ? 0.25 : 0.5));
        const fmtPt = (n) => (Math.round(n * 100) / 100).toFixed(Math.round(n * 100) % 10 === 0 ? 1 : 2).replace('.', ',');

        const omrMcqHtml = mcq.length ? `
            <div class="px-2 py-1 rounded bg-slate-900/60 border text-[11px] font-bold cs-accent uppercase">Phần I: Trắc nghiệm (1–${mcq.length})</div>
            ${mcq.map((q, idx) => {
                const optOrder = (ord.mcqOpts && Array.isArray(ord.mcqOpts[q.id])) ? ord.mcqOpts[q.id] : (q.options || []).map((_, oi) => oi);
                return `
            <div id="omr-card-mcq-${q.id}" onclick="scrollToQuizCard('qcard-mcq-${q.id}')" class="cs-card-soft rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1.5 cursor-pointer">
                <div class="flex items-center gap-1.5 shrink-0">
                    <span id="omr-dot-mcq-${q.id}" class="w-4 h-4 rounded-full bg-slate-800 text-slate-500 text-[10px] font-black inline-flex items-center justify-center shrink-0">•</span>
                    <span class="text-xs font-mono font-bold cs-text">Câu ${idx + 1}</span>
                </div>
                <div class="flex items-center gap-1" onclick="event.stopPropagation()">
                    ${optOrder.map((origOi, dispIdx) => `<button type="button" data-omr-mcq="${q.id}" data-oi="${origOi}" onclick="recordQuizMcq(${q.id}, ${origOi}, true)" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg cs-card text-xs font-mono font-bold cs-text cursor-pointer transition">${letters[dispIdx] || dispIdx}</button>`).join('')}
                </div>
            </div>`; }).join('')}` : '';

        const omrTfHtml = tf.length ? `
            <div class="px-2 py-1 mt-2 rounded bg-slate-900/60 border text-[11px] font-bold uppercase" style="color:var(--cs-green);">Phần II: Đúng / Sai (${tf.length} câu)</div>
            ${tf.map((q, idx) => `
            <div id="omr-card-tf-${q.id}" onclick="scrollToQuizCard('qcard-tf-${q.id}')" class="cs-card-soft rounded-xl px-2.5 py-2 space-y-1.5 cursor-pointer">
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-1.5"><span id="omr-dot-tf-${q.id}" class="w-4 h-4 rounded-full bg-slate-800 text-slate-500 text-[10px] font-black inline-flex items-center justify-center shrink-0">•</span><span class="text-xs font-mono font-bold cs-text">Đ/S ${idx + 1}</span></div>
                    <span class="text-[10px] font-mono cs-muted">Đ / S</span>
                </div>
                <div class="grid grid-cols-2 gap-1.5" onclick="event.stopPropagation()">
                    ${(q.items || []).map((it, ii) => {
                        const subId = it.id || ['a','b','c','d'][ii] || 'a';
                        return `<div class="flex items-center justify-between cs-card px-2 py-1 rounded-lg">
                            <span class="text-xs font-mono font-bold" style="color:var(--cs-green);">${esc(subId)}</span>
                            <div class="flex items-center gap-1">
                                <button type="button" id="omr-tf-${q.id}-${esc(subId)}-true" onclick="recordQuizTf(${q.id}, '${esc(subId)}', true, true)" class="w-7 h-7 rounded-md cs-card-soft text-xs font-mono font-bold cs-text cursor-pointer transition">Đ</button>
                                <button type="button" id="omr-tf-${q.id}-${esc(subId)}-false" onclick="recordQuizTf(${q.id}, '${esc(subId)}', false, true)" class="w-7 h-7 rounded-md cs-card-soft text-xs font-mono font-bold cs-text cursor-pointer transition">S</button>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            </div>`).join('')}` : '';

        const omrShHtml = sh.length ? `
            <div class="px-2 py-1 mt-2 rounded bg-slate-900/60 border text-[11px] font-bold uppercase" style="color:var(--cs-amber);">Phần III: Trả lời ngắn (${sh.length} câu)</div>
            ${sh.map((q, idx) => `
            <div id="omr-card-sh-${q.id}" onclick="scrollToQuizCard('qcard-sh-${q.id}')" class="cs-card-soft rounded-xl px-2.5 py-2 space-y-1 cursor-pointer">
                <div class="flex items-center gap-1.5"><span id="omr-dot-sh-${q.id}" class="w-4 h-4 rounded-full bg-slate-800 text-slate-500 text-[10px] font-black inline-flex items-center justify-center shrink-0">•</span><span class="text-xs font-mono font-bold cs-text">TLN ${idx + 1}</span></div>
                <input type="text" inputmode="decimal" maxlength="${saMaxLen}" data-short-q="${q.id}" onclick="event.stopPropagation()" oninput="recordQuizShort(${q.id}, this.value, this)" placeholder="Nhập số..." class="w-full px-2.5 py-1.5 rounded-lg cs-card cs-text font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-amber-500">
            </div>`).join('')}` : '';

        const curLessonObj = state.lessonCache[state.activeLessonId] || {};
        const examHeaderTitle = isHw
            ? `Bài tập về nhà trắc nghiệm — ${curLessonObj.title || ('Bài ' + state.activeLessonId)}`
            : `Kiểm tra kết thúc — ${curLessonObj.title || ('Bài ' + state.activeLessonId)}`;

        let html = `
        <div id="csQuizFullscreenOverlay" class="fixed inset-0 z-[1200] bg-[#070b13] text-slate-100 flex flex-col overflow-hidden select-none">
            <header class="h-16 px-4 sm:px-6 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0 relative z-30">
                <div class="min-w-0 flex-1">
                    <h3 class="text-sm sm:text-base font-extrabold text-white truncate">${esc(examHeaderTitle)}</h3>
                    <div class="text-xs text-slate-400 font-mono flex items-center gap-2 flex-wrap">
                        <span>Đã làm: <strong id="csQuizAnsweredCnt" class="text-sky-300">0</strong>/${totalQ} câu</span>
                    </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <button type="button" onclick="toggleQuizOmrSidebar()" class="lg:hidden px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs cursor-pointer transition">Phiếu trả lời</button>
                    <span class="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm sm:text-base font-black text-sky-300">⏱ <span id="csQuizTimer">${formatClock(state.quizRemainSec)}</span></span>
                    <span id="tabSwitchCounterBadge" class="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs font-bold text-slate-300">Rời tab: <span id="tabSwitchCount" class="text-rose-400 font-black">${state.quizTabSwitches || 0}</span></span>
                    <button type="button" onclick="cancelActiveQuiz()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold cursor-pointer transition">Thoát</button>
                    <button type="button" id="btnSubmitQuizNow" onclick="submitActiveQuiz(false)" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold cursor-pointer transition shadow-md">Nộp bài</button>
                </div>
            </header>

            <div class="flex-1 flex min-h-0 overflow-hidden relative">
                <div class="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                    <div class="max-w-4xl mx-auto space-y-4 pb-16">
            <div class="text-xs font-extrabold uppercase tracking-wider cs-accent font-mono px-1">Phần I — Trắc nghiệm nhiều lựa chọn (${mcq.length} câu × ${fmtPt(mcqPt)}đ)</div>
            ${mcq.map((q, idx) => {
                const optOrder = (ord.mcqOpts && Array.isArray(ord.mcqOpts[q.id])) ? ord.mcqOpts[q.id] : (q.options || []).map((_, oi) => oi);
                return `
            <div class="cs-card rounded-2xl p-4 sm:p-5 space-y-3 transition" id="qcard-mcq-${q.id}">
                <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed"><span class="inline-flex items-center gap-1.5 mr-2.5 align-middle relative -top-[1px]"><span class="px-2.5 py-0.5 rounded-lg font-mono text-xs font-bold shrink-0" style="background:var(--cs-accent-soft);color:var(--cs-accent);">Câu ${idx + 1}</span>${q.level ? renderLevelPill(q.level) : ''}</span>${formatMathText(q.question)}</div>
                ${q.image ? `<div class="text-center"><div class="inline-block bg-white rounded-xl p-2 border border-slate-300/60 shadow-sm max-w-full"><img src="${esc(resolveMediaUrl(q.image))}" alt="Hình câu ${idx + 1}" class="mx-auto max-h-64 object-contain"></div></div>` : ''}
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    ${optOrder.map((origOi, dispIdx) => `
                    <label data-q-mcq-label="${q.id}" data-oi="${origOi}" class="ts-quiz-opt-label cs-card-soft rounded-xl p-3 flex items-start gap-2.5 cursor-pointer hover:border-sky-500 transition text-sm cs-body">
                        <input type="radio" name="mcq_${q.id}" value="${origOi}" onchange="recordQuizMcq(${q.id}, ${origOi}, false)" class="mt-1 shrink-0">
                        <span class="flex-1"><strong class="cs-accent font-mono mr-1.5">${letters[dispIdx] || dispIdx}.</strong>${formatMathText((q.options || [])[origOi])}</span>
                    </label>`).join('')}
                </div>
            </div>`; }).join('')}

            ${tf.length ? `<div class="text-xs font-extrabold uppercase tracking-wider font-mono px-1 pt-2" style="color:var(--cs-green);">Phần II — Trắc nghiệm Đúng / Sai (${tf.length} câu × 1,0đ)</div>` : ''}
            ${tf.map((q, idx) => `
            <div class="cs-card rounded-2xl p-4 sm:p-5 space-y-3 transition" id="qcard-tf-${q.id}">
                <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed"><span class="inline-flex items-center gap-1.5 mr-2.5 align-middle relative -top-[1px]"><span class="px-2.5 py-0.5 rounded-lg font-mono text-xs font-bold shrink-0" style="background:var(--cs-green-soft);color:var(--cs-green);">Đúng/Sai ${idx + 1}</span>${q.level ? renderLevelPill(q.level) : ''}</span>${formatMathText(q.question || q.context || '')}</div>
                ${q.image ? `<div class="text-center"><div class="inline-block bg-white rounded-xl p-2 border border-slate-300/60 shadow-sm max-w-full"><img src="${esc(resolveMediaUrl(q.image))}" alt="Hình Đúng/Sai ${idx + 1}" class="mx-auto max-h-64 object-contain"></div></div>` : ''}
                <div class="space-y-2">
                    ${(q.items || []).map((it, ii) => {
                        const subId = it.id || ['a','b','c','d'][ii] || 'a';
                        return `
                        <div class="cs-card-soft rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div class="text-sm cs-body flex-1"><strong class="font-mono mr-1.5" style="color:var(--cs-green);">${esc(subId)})</strong>${formatMathText(it.text || it.statement || '')}</div>
                            <div class="flex items-center gap-2 shrink-0">
                                <label data-q-tf-label="${q.id}-${esc(subId)}-true" class="ts-tf-opt-label cs-card px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 min-h-[36px] border border-transparent transition" style="color:var(--cs-green);"><input type="radio" name="tf_${q.id}_${esc(subId)}" value="true" onchange="recordQuizTf(${q.id}, '${esc(subId)}', true, false)"> Đúng</label>
                                <label data-q-tf-label="${q.id}-${esc(subId)}-false" class="ts-tf-opt-label cs-card px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 min-h-[36px] border border-transparent transition text-rose-500"><input type="radio" name="tf_${q.id}_${esc(subId)}" value="false" onchange="recordQuizTf(${q.id}, '${esc(subId)}', false, false)"> Sai</label>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            </div>`).join('')}

            ${sh.length ? `<div class="text-xs font-extrabold uppercase tracking-wider font-mono px-1 pt-2" style="color:var(--cs-amber);">Phần III — Trả lời ngắn (${sh.length} câu × ${fmtPt(shPt)}đ — chỉ nhập số)</div>` : ''}
            ${sh.map((q, idx) => `
            <div class="cs-card rounded-2xl p-4 sm:p-5 space-y-3 transition" id="qcard-sh-${q.id}">
                <div class="text-sm sm:text-[15px] font-semibold cs-text leading-relaxed"><span class="inline-flex items-center gap-1.5 mr-2.5 align-middle relative -top-[1px]"><span class="px-2.5 py-0.5 rounded-lg font-mono text-xs font-bold shrink-0" style="background:var(--cs-amber-soft);color:var(--cs-amber);">Trả lời ngắn ${idx + 1}</span>${q.level ? renderLevelPill(q.level) : ''}</span>${formatMathText(q.question)}</div>
                ${q.image ? `<div class="text-center"><div class="inline-block bg-white rounded-xl p-2 border border-slate-300/60 shadow-sm max-w-full"><img src="${esc(resolveMediaUrl(q.image))}" alt="Hình Trả lời ngắn ${idx + 1}" class="mx-auto max-h-64 object-contain"></div></div>` : ''}
                <input type="text" inputmode="decimal" maxlength="${saMaxLen}" data-short-q="${q.id}" placeholder="Nhập đáp án số (VD: 25, -4, 3.5)..." oninput="recordQuizShort(${q.id}, this.value, this)" aria-label="Đáp án câu trả lời ngắn ${idx + 1}" class="w-full sm:w-72 px-4 py-2.5 rounded-xl cs-card-soft cs-text font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-amber-500">
            </div>`).join('')}
                    </div>
                </div>

                <aside id="csQuizOmrSidebar" class="w-80 shrink-0 bg-slate-900/98 border-l border-slate-800 hidden lg:flex flex-col z-20 fixed lg:static inset-y-0 right-0 top-16 lg:top-0 shadow-2xl lg:shadow-none">
                    <div class="px-4 py-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between shrink-0">
                        <span class="text-xs font-extrabold uppercase tracking-wider text-white">📋 Phiếu trả lời</span>
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-mono font-bold text-sky-300 bg-slate-900 border border-slate-700 px-2 py-0.5 rounded-lg"><span id="csOmrAnsweredCnt">0</span>/${totalQ}</span>
                            <button type="button" onclick="toggleQuizOmrSidebar(false)" class="lg:hidden text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800 cursor-pointer">✕</button>
                        </div>
                    </div>
                    <div class="flex-1 overflow-y-auto p-2.5 space-y-1.5 bg-slate-950/40">${omrMcqHtml}${omrTfHtml}${omrShHtml}</div>
                </aside>
            </div>
        </div>`;

        body.innerHTML = html;
        hydrateActiveQuizSelections();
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

    window.scrollToQuizCard = scrollToQuizCard;

    window.recordQuizMcq = function (qid, optIdx, fromSheet = false, skipSave = false) {
        state.quizAnswers.mcq[qid] = optIdx;
        const radio = document.querySelector(`input[name="mcq_${qid}"][value="${optIdx}"]`);
        if (radio) radio.checked = true;
        document.querySelectorAll(`[data-q-mcq-label="${qid}"]`).forEach(lbl => {
            const active = parseInt(lbl.getAttribute('data-oi'), 10) === optIdx;
            lbl.classList.toggle('ts-opt-selected', active);
        });
        document.querySelectorAll(`[data-omr-mcq="${qid}"]`).forEach(btn => {
            const active = parseInt(btn.getAttribute('data-oi'), 10) === optIdx;
            btn.className = active
                ? 'w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-sky-500 text-slate-950 font-mono text-xs font-black cursor-pointer transition shadow-sm'
                : 'w-8 h-8 sm:w-7 sm:h-7 rounded-lg cs-card text-xs font-mono font-bold cs-text cursor-pointer transition';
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
    window.recordQuizTf = function (qid, subId, val, fromSheet = false, skipSave = false) {
        if (!state.quizAnswers.tf[qid]) state.quizAnswers.tf[qid] = {};
        state.quizAnswers.tf[qid][subId] = val;
        const radio = document.querySelector(`input[name="tf_${qid}_${subId}"][value="${val ? 'true' : 'false'}"]`);
        if (radio) radio.checked = true;
        const lblT = document.querySelector(`[data-q-tf-label="${qid}-${subId}-true"]`);
        const lblF = document.querySelector(`[data-q-tf-label="${qid}-${subId}-false"]`);
        if (lblT) lblT.classList.toggle('ts-tf-selected-true', !!val);
        if (lblF) lblF.classList.toggle('ts-tf-selected-false', !val);
        const btnT = document.getElementById(`omr-tf-${qid}-${subId}-true`);
        const btnF = document.getElementById(`omr-tf-${qid}-${subId}-false`);
        if (btnT) btnT.className = val
            ? 'w-7 h-7 rounded-md bg-emerald-500 text-slate-950 font-mono text-xs font-black cursor-pointer transition'
            : 'w-7 h-7 rounded-md cs-card-soft text-xs font-mono font-bold cs-text cursor-pointer transition';
        if (btnF) btnF.className = !val
            ? 'w-7 h-7 rounded-md bg-rose-500 text-white font-mono text-xs font-black cursor-pointer transition'
            : 'w-7 h-7 rounded-md cs-card-soft text-xs font-mono font-bold cs-text cursor-pointer transition';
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
    window.recordQuizShort = function (qid, val, srcEl = null, skipSave = false) {
        const cleaned = sanitizeQuizShortValue(val);
        state.quizAnswers.short[qid] = cleaned;
        document.querySelectorAll(`input[data-short-q="${qid}"]`).forEach(el => {
            if (el.value !== cleaned) el.value = cleaned;
        });
        const dot = document.getElementById(`omr-dot-sh-${qid}`);
        if (dot) {
            if (cleaned.trim() !== '') {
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
        if (!confirm('Thoát khỏi bài làm hiện tại? Kết quả chưa nộp sẽ không được lưu.')) return;
        stopQuizTimer();
        stopYtWatchPoll();
        if (window.TSQuizStability) {
            window.TSQuizStability.setExamActive(false);
            window.TSQuizStability.clearDraft(__TSD_hoc_vatly11_online[15], getQuizDraftId(state.quizIsHw));
        }
        if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') window.TeenSchoolsExamLock.deactivate(true);
        exitQuizFullscreenSafe();
        state.quizActive = false;
        renderActiveStep();
    };

    window.submitActiveQuiz = async function (autoSubmit) {
        if (!autoSubmit && !confirm('Xác nhận nộp bài và chấm điểm ngay?')) return;
        stopQuizTimer();
        const viols = window.TeenSchoolsExamLock ? window.TeenSchoolsExamLock.getViolations() : (state.quizTabSwitches || 0);
        if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') window.TeenSchoolsExamLock.deactivate(true);
        exitQuizFullscreenSafe();
        const btn = document.getElementById('btnSubmitQuizNow');
        if (btn) { btn.disabled = true; btn.textContent = 'Đang chấm điểm...'; }

        const fd = new FormData();
        fd.append('lesson_id', String(state.activeLessonId));
        fd.append('answers_json', JSON.stringify(state.quizAnswers));
        fd.append('shuffle_map_json', JSON.stringify(state.quizOrder || null));
        if (!state.quizIsHw) fd.append('exam_attempt', window.TSExamGate.attempt('vatly11', state.activeLessonId));
        fd.append('tab_switches', String(viols));
        if (state.quizIsHw) fd.append('is_homework', '1');

        try {
            const res = await fetch(`${API_URL}?action=submit_exam`, { method: 'POST', body: fd });
            const d = await res.json();
            if (!d.success) {
                showToast(d.message || 'Lỗi nộp bài.', 'error');
                if (btn) { btn.disabled = false; btn.textContent = '✓ Nộp bài & Chấm điểm'; }
                return;
            }
            state.quizActive = false;
            state.quizOrder = null;
            if (window.TSQuizStability) {
                window.TSQuizStability.setExamActive(false);
                window.TSQuizStability.clearDraft(__TSD_hoc_vatly11_online[16], getQuizDraftId(state.quizIsHw));
            }
            state.quizResult = d;
            await loadProgress();
            renderLearnerChrome();
            renderActiveStep();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (e) {
            showToast('Lỗi kết nối khi chấm bài.', 'error');
            if (btn) { btn.disabled = false; btn.textContent = '✓ Nộp bài & Chấm điểm'; }
        }
    };

    function buildRewardBannerHtml(rw) {
        return (typeof window.tsBuildRewardBannerHtml === 'function') ? window.tsBuildRewardBannerHtml(rw, { theme: 'cs' }) : '';
    }

    function renderQuizResultScreen(d, body, isHw) {
        const lid = state.activeLessonId;
        const passed = isHw ? (d.score >= 7.5) : !!d.is_passed;
        const bd = d.breakdown || { mcq: 0, true_false: 0, short: 0 };

        const lesson = state.lessonCache[lid];
        const cfg = isHw ? lesson?.homework?.exam : lesson?.exam;
        const mcqN = (cfg?.mcq_questions || []).length || 18;
        const tfN = (cfg?.true_false_questions || []).length || 4;
        const shN = (cfg?.short_answer_questions || []).length || 6;
        const mcqMax = mcqN * Number(cfg?.mcq_points_per_question ?? 0.25);
        const tfMax = tfN * 1.0;
        const shMax = shN * Number(cfg?.short_points_per_question ?? (shN === 6 ? 0.25 : 0.5));

        const isMock = isMockExam(lid);
        const ls = d.level_stats || null;
        const hasLevelStats = ls && ((ls['Nhận biết']?.max || 0) + (ls['Hiểu']?.max || 0) + (ls['Vận dụng']?.max || 0) > 0);
        const levelBreakdownHtml = hasLevelStats ? `
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div class="cs-card-soft rounded-xl p-3.5" style="border-color:rgba(22,163,74,0.35);">
                    <div class="text-xs font-extrabold" style="color:var(--cs-green);">Mức Biết (40%)</div>
                    <div class="text-lg font-black font-mono cs-text mt-0.5">${Number(ls['Nhận biết'].earned).toFixed(2)} / ${Number(ls['Nhận biết'].max).toFixed(1)}đ</div>
                    <div class="text-[11px] cs-muted">${ls['Nhận biết'].correct}/${ls['Nhận biết'].total} câu đúng trọn vẹn</div>
                </div>
                <div class="cs-card-soft rounded-xl p-3.5" style="border-color:rgba(56,189,248,0.35);">
                    <div class="text-xs font-extrabold cs-accent">Mức Hiểu (30%)</div>
                    <div class="text-lg font-black font-mono cs-text mt-0.5">${Number(ls['Hiểu'].earned).toFixed(2)} / ${Number(ls['Hiểu'].max).toFixed(1)}đ</div>
                    <div class="text-[11px] cs-muted">${ls['Hiểu'].correct}/${ls['Hiểu'].total} câu đúng trọn vẹn</div>
                </div>
                <div class="cs-card-soft rounded-xl p-3.5" style="border-color:rgba(245,158,11,0.35);">
                    <div class="text-xs font-extrabold" style="color:var(--cs-amber);">Mức Vận dụng (30%)</div>
                    <div class="text-lg font-black font-mono cs-text mt-0.5">${Number(ls['Vận dụng'].earned).toFixed(2)} / ${Number(ls['Vận dụng'].max).toFixed(1)}đ</div>
                    <div class="text-[11px] cs-muted">${ls['Vận dụng'].correct}/${ls['Vận dụng'].total} câu đúng trọn vẹn</div>
                </div>
            </div>` : '';

        // Chẩn đoán thông minh phần kiến thức yếu (< 70%)
        const weakHints = [];
        if (isMock) {
            if ((bd.mcq || 0) < mcqMax * 0.7 || (bd.true_false || 0) < tfMax * 0.7 || (bd.short || 0) < shMax * 0.7) {
                weakHints.push({ title: 'Một số câu kiến thức Học kỳ 1 (Chương I & II) cần củng cố thêm', action: "openLesson(31, 'theory')", cta: '📘 Xem lại Sổ tay HK1' });
            }
        } else {
            if ((bd.mcq || 0) < mcqMax * 0.7) weakHints.push({ title: 'Phần I Trắc nghiệm kiến thức cơ bản chưa vững', action: "switchStep('theory')", cta: '📖 Ôn lại Lý thuyết' });
            if ((bd.true_false || 0) < tfMax * 0.7 || (bd.short || 0) < shMax * 0.7) weakHints.push({ title: 'Phần Đúng/Sai & Tính toán vận dụng còn sai nhiều', action: isReviewLesson(lid) ? "switchStep('review_tf')" : "switchStep('examples')", cta: isReviewLesson(lid) ? '✅ Luyện thêm Đúng/Sai' : '🧩 Xem lại Phân dạng & Ví dụ' });
        }

        body.innerHTML = `
        <div class="cs-card rounded-2xl p-6 sm:p-8 space-y-6">
            <div class="rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style="background:${passed ? 'var(--cs-green-soft)' : 'var(--cs-amber-soft)'};">
                <div class="space-y-1">
                    <div class="text-xs font-extrabold uppercase font-mono" style="color:${passed ? 'var(--cs-green)' : 'var(--cs-amber)'};">
                        ${isHw ? '🏠 KẾT QUẢ BÀI TẬP VỀ NHÀ' : (passed ? (isMock ? '🎉 CHÚC MỪNG — ĐÃ HOÀN THÀNH ĐỀ CUỐI KỲ 1!' : '🎉 CHÚC MỪNG — ĐÃ HOÀN THÀNH BÀI HỌC!') : '⚠️ CHƯA ĐẠT ĐIỂM CHUẨN')}
                    </div>
                    <h3 class="text-xl sm:text-2xl font-black cs-text">${esc(d.message || '')}</h3>
                </div>
                <div class="text-center px-5 py-3 rounded-2xl cs-card shrink-0">
                    <div class="text-[11px] font-bold cs-muted uppercase font-mono">Tổng điểm</div>
                    <div class="text-3xl font-black font-mono" style="color:${passed ? 'var(--cs-green)' : 'var(--cs-amber)'};">${parseFloat(d.score).toFixed(2)}</div>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div class="cs-card-soft rounded-xl p-4"><div class="text-xs cs-muted font-bold">Phần I (Trắc nghiệm)</div><div class="text-lg font-black cs-accent font-mono mt-1">${bd.mcq} / ${mcqMax.toFixed(1)}</div></div>
                <div class="cs-card-soft rounded-xl p-4"><div class="text-xs cs-muted font-bold">Phần II (Đúng/Sai)</div><div class="text-lg font-black font-mono mt-1" style="color:var(--cs-green);">${bd.true_false} / ${tfMax.toFixed(1)}</div></div>
                <div class="cs-card-soft rounded-xl p-4"><div class="text-xs cs-muted font-bold">Phần III (Trả lời ngắn)</div><div class="text-lg font-black font-mono mt-1" style="color:var(--cs-amber);">${bd.short} / ${shMax.toFixed(1)}</div></div>
            </div>

            ${levelBreakdownHtml}

            ${weakHints.length > 0 ? `
            <div class="cs-card-soft rounded-2xl p-4 space-y-2.5">
                <div class="text-xs font-extrabold uppercase tracking-wider cs-accent font-mono">🧭 Gợi ý ôn tập theo lỗ hổng kiến thức</div>
                ${weakHints.map(h => `
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span class="cs-body">• ${esc(h.title)}</span>
                    <button type="button" onclick="${h.action}" class="cs-btn-outline px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer">${h.cta}</button>
                </div>`).join('')}
            </div>` : ''}

            ${buildRewardBannerHtml(d.reward_info)}
            <div class="flex flex-wrap items-center gap-3 pt-2">
                <button type="button" onclick="startQuiz(${isHw ? 'true' : 'false'})" class="cs-btn-outline px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer min-h-[42px]">Làm lại</button>
                ${(IS_TEACHER || !!d.answer_key_unlocked)
                    ? `<button type="button" onclick="openQuizReview(${isHw ? 'true' : 'false'})" class="cs-btn-primary px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer min-h-[42px]">Hướng dẫn giải</button>`
                    : `<span class="px-4 py-2.5 rounded-full text-xs font-mono font-bold cs-card-soft cs-muted">${esc(d.answer_key_unlock?.reason || `🔒 Cần làm ≥ 3 lần VÀ đạt ≥ ${d.pass_score_required || 7.5}đ để mở khóa Hướng dẫn giải`)}</span>`}
                ${isMock ? `<button type="button" onclick="openLesson(31, 'semester_exams')" class="cs-btn-outline px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer min-h-[42px]">Danh sách 20 Đề HK1</button>` : ''}
                ${d.next_lesson_unlocked ? `<button type="button" onclick="openLesson(${d.next_lesson_unlocked}, '${isMockExam(d.next_lesson_unlocked) ? 'quiz' : 'theory'}')" class="cs-btn-success px-6 py-2.5 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer min-h-[42px] ml-auto">${isMockExam(d.next_lesson_unlocked) ? 'Làm tiếp' : 'Mở khóa & Học'} ${esc(lessonShortCode(d.next_lesson_unlocked))} →</button>` : ''}
            </div>
            <div id="quizReviewContainer" class="space-y-4"></div>
        </div>`;
    }

    window.openQuizReview = async function (isHw) {
        const box = document.getElementById('quizReviewContainer');
        if (!box) return;
        box.innerHTML = `<div class="p-4 text-center text-xs cs-muted">Đang tải chi tiết bài làm...</div>`;
        try {
            const res = await fetch(`${API_URL}?action=get_exam_submission&lesson_id=${state.activeLessonId}${isHw ? '&is_homework=1' : ''}`);
            const d = await res.json();
            if (!d.success) {
                if (IS_TEACHER && window.TsVatlyTeacherExamTools) {
                    openTeacherExamView('solutions', !!isHw);
                    return;
                }
                box.innerHTML = `<div class="p-4 text-xs text-rose-400">${esc(d.message)}</div>`;
                return;
            }
            const cfg = d.exam_config || {};
            const details = d.answers?.details || {};
            const sm = d.shuffle_map || d.answers?.shuffle_map || null;
            const revMcq = applyQuizOrderList(cfg.mcq_questions || [], sm?.mcqIds);
            const revTf = applyQuizOrderList(cfg.true_false_questions || [], sm?.tfIds);
            const revSh = applyQuizOrderList(cfg.short_answer_questions || [], sm?.shIds);
            const revMcqOpts = sm?.mcqOpts || {};
            const letters = ['A', 'B', 'C', 'D'];
            let html = `<div class="pt-4 border-t cs-divider space-y-3"><h4 class="text-sm font-extrabold cs-text">Hướng dẫn giải (${parseFloat(d.score).toFixed(2)}/10đ)</h4>`;
            revMcq.forEach((q, idx) => {
                const det = details.mcq?.[q.id] || {};
                const ok = !!det.is_correct;
                const opts = Array.isArray(q.options) ? q.options : [];
                const optOrder = (Array.isArray(revMcqOpts[q.id]) && revMcqOpts[q.id].length === opts.length)
                    ? revMcqOpts[q.id]
                    : opts.map((_, i) => i);
                const uOrig = (det.user_ans !== undefined && det.user_ans !== null && Number(det.user_ans) >= 0) ? Number(det.user_ans) : -1;
                const dispU = uOrig >= 0 ? optOrder.indexOf(uOrig) : -1;
                const dispC = optOrder.indexOf(Number(q.correct));
                html += `<div class="cs-card-soft rounded-xl p-3.5 text-xs sm:text-sm space-y-1.5" style="border:1px solid ${ok ? '#16a34a' : '#e11d48'};">
                    <div class="font-bold cs-text flex flex-wrap items-center gap-1.5"><span>Phần I • Câu ${idx + 1}:</span>${q.level ? renderLevelPill(q.level) : ''}<span>${formatMathText(q.question)}</span></div>
                    ${q.image ? `<div class="text-center py-1"><img src="${esc(resolveMediaUrl(q.image))}" alt="Hình câu ${idx + 1}" class="mx-auto max-h-48 object-contain rounded-lg bg-white p-1.5 border border-slate-300/60"></div>` : ''}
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
                    ${q.explanation ? `<div class="text-xs cs-muted">💡 <strong>Hướng dẫn giải:</strong> ${formatMathText(q.explanation)}</div>` : ''}
                </div>`;
            });
            revTf.forEach((q, idx) => {
                const det = details.tf?.[q.id] || {};
                const pts = det.points !== undefined ? Number(det.points) : 0;
                html += `<div class="cs-card-soft rounded-xl p-3.5 text-xs sm:text-sm space-y-2" style="border:1px solid ${pts >= 1 ? '#16a34a' : (pts > 0 ? '#d97706' : '#e11d48')};">
                    <div class="font-bold cs-text flex flex-wrap items-center gap-1.5"><span>Phần II • Đúng/Sai ${idx + 1}:</span>${q.level ? renderLevelPill(q.level) : ''}<span class="font-mono text-xs cs-accent">(${pts.toFixed(2).replace(/0$/, '')}/1,0đ)</span></div>
                    <div class="text-xs sm:text-sm cs-body">${formatMathText(q.question || '')}</div>
                    ${q.image ? `<div class="text-center py-1"><img src="${esc(resolveMediaUrl(q.image))}" alt="Hình Đúng/Sai ${idx + 1}" class="mx-auto max-h-48 object-contain rounded-lg bg-white p-1.5 border border-slate-300/60"></div>` : ''}
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                        ${(q.items || []).map((it, ii) => {
                            const sid = it.id || ['a','b','c','d'][ii] || 'a';
                            const idet = det.items?.[sid] || {};
                            const uVal = idet.user_ans === true ? 'Đ' : (idet.user_ans === false ? 'S' : '—');
                            const cVal = (it.is_true ?? it.answer) ? 'Đúng' : 'Sai';
                            return `<div class="p-2 rounded-lg cs-card flex items-center justify-between gap-2"><span class="flex-1"><strong>${esc(sid)})</strong> ${formatMathText(it.text || '')}</span><span class="font-mono shrink-0" style="color:${idet.is_correct ? 'var(--cs-green)' : '#e11d48'};">${uVal} / ${cVal}</span></div>`;
                        }).join('')}
                    </div>
                    ${q.explanation ? `<div class="text-xs cs-muted">💡 <strong>Hướng dẫn giải:</strong> ${formatMathText(q.explanation)}</div>` : ''}
                </div>`;
            });
            revSh.forEach((q, idx) => {
                const det = details.short?.[q.id] || {};
                const uAnsRaw = det.user_ans !== undefined ? String(det.user_ans) : String(d.answers?.user_answers?.short?.[q.id] ?? '');
                const accList = Array.isArray(q.accepted_answers) && q.accepted_answers.length ? q.accepted_answers : [q.answer || q.correct || ''].filter(Boolean);
                const ok = (typeof det.is_correct === 'boolean')
                    ? det.is_correct
                    : (uAnsRaw.trim() !== '' && typeof window.compareShortAnswers === 'function' ? window.compareShortAnswers(accList, uAnsRaw) : false);
                const accStr = accList.slice(0, 1).join(', ');
                html += `<div class="cs-card-soft rounded-xl p-3.5 text-xs sm:text-sm space-y-1.5" style="border:1px solid ${ok ? '#16a34a' : '#e11d48'};">
                    <div class="font-bold cs-text flex flex-wrap items-center gap-1.5"><span>Phần III • Trả lời ngắn ${idx + 1}:</span>${q.level ? renderLevelPill(q.level) : ''}<span>${formatMathText(q.question)}</span></div>
                    ${q.image ? `<div class="text-center py-1"><img src="${esc(resolveMediaUrl(q.image))}" alt="Hình Trả lời ngắn ${idx + 1}" class="mx-auto max-h-48 object-contain rounded-lg bg-white p-1.5 border border-slate-300/60"></div>` : ''}
                    <div class="flex flex-wrap gap-3 text-xs">
                        <span>Bạn nhập: <strong style="color:${ok ? 'var(--cs-green)' : '#e11d48'};">${det.user_ans ? esc(det.user_ans) : 'Bỏ trống'}</strong></span>
                        <span>Đáp án chuẩn: <strong style="color:var(--cs-green);">${esc(accStr)}</strong></span>
                    </div>
                    ${q.explanation ? `<div class="text-xs cs-muted">💡 <strong>Hướng dẫn giải:</strong> ${formatMathText(q.explanation)}</div>` : ''}
                </div>`;
            });
            html += `</div>`;
            box.innerHTML = html;
            typesetElement(box);
        } catch (e) {
            box.innerHTML = `<div class="p-4 text-xs text-rose-400">Không tải được chi tiết bài làm.</div>`;
        }
    };

    // =========================================================================
    // STEP 5: HOMEWORK (BONUS MASTERY)
    // =========================================================================
    function renderStepHomework(lesson, body) {
        if (state.quizActive && state.quizIsHw) {
            renderActiveQuizRunner(lesson.homework?.exam || {}, body, true);
            return;
        }
        if (state.quizResult && state.quizIsHw) {
            renderQuizResultScreen(state.quizResult, body, true);
            return;
        }
        if (IS_TEACHER && state.teacherExamViewMode && state.teacherExamViewIsHw && window.TsVatlyTeacherExamTools) {
            const lidTv = state.activeLessonId;
            const mTv = LESSON_META[lidTv] || {};
            window.TsVatlyTeacherExamTools.renderExamView({
                body: body,
                lesson: lesson,
                lid: lidTv,
                cfg: lesson.homework?.exam || {},
                isHw: true,
                mode: state.teacherExamViewMode,
                heading: `BTVN Trắc nghiệm — Bài ${mTv.number || lidTv}: ${mTv.title || ''}`,
                esc: esc,
                formatMathText: formatMathText,
                resolveMediaUrl: resolveMediaUrl,
                renderLevelPill: renderLevelPill,
                typesetElement: typesetElement,
                onBack: () => closeTeacherExamView(),
                onSwitchMode: (m) => openTeacherExamView(m, true)
            });
            return;
        }
        const lid = state.activeLessonId;
        const essays = lesson.homework?.essay || [];
        const hwExam = lesson.homework?.exam || null;
        const subs = state.submissionsCache[lid] || {};
        const pr = getLessonProgress(lid);
        const hwScore = pr.homework_exam_score ? parseFloat(pr.homework_exam_score) : null;

        let innerHtml = '';
        if (state.activeHwMode === 'essay') {
            if (state.activeHwEssayIdx < 1 || state.activeHwEssayIdx > Math.max(1, essays.length)) state.activeHwEssayIdx = 1;
            const curE = essays[state.activeHwEssayIdx - 1];
            const sub = subs[100 + state.activeHwEssayIdx] || null;
            const hwLevelLabel = curE?.level || (state.activeHwEssayIdx === 1 ? 'Nhận biết' : (state.activeHwEssayIdx === 2 ? 'Thông hiểu' : 'Vận dụng'));
            const hwLevelCls = /nhận biết/i.test(hwLevelLabel)
                ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                : (/thông hiểu/i.test(hwLevelLabel)
                    ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40');
            const hwStatusBadgeHtml = (() => {
                const g = !!(sub && (sub.status === 'graded' || (sub.score !== null && sub.score !== undefined && sub.score !== '')));
                const p = !!(sub && !g && sub.status === 'submitted');
                if (g) return `<span class="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/50">✓ Đã chấm: ${sub.score}đ</span>`;
                if (p) {
                    const dt = sub.submitted_at ? new Date(String(sub.submitted_at).replace(' ', 'T')) : null;
                    const ts = (dt && !isNaN(dt.getTime())) ? ` • Lúc ${String(dt.getHours()).padStart(2,'0')}:${String(dt.getMinutes()).padStart(2,'0')} ${String(dt.getDate()).padStart(2,'0')}/${String(dt.getMonth()+1).padStart(2,'0')}` : '';
                    return `<span class="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-amber-500/15 text-amber-300 border border-amber-500/50">⏳ Đã nộp cho GV (Chờ chấm điểm)${ts}</span>`;
                }
                return `<span class="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-slate-800/90 text-slate-400 border border-slate-700">Chưa nộp bài</span>`;
            })();
            innerHtml = essays.length ? `
                <div class="flex flex-wrap items-center justify-between gap-2.5">
                    <span class="text-sm sm:text-base font-extrabold cs-text tracking-tight">Phần 1: Bài tập Tự luận BTVN</span>
                    <div class="flex flex-wrap gap-2">
                        ${essays.map((_, i) => {
                            const n = i + 1;
                            const act = state.activeHwEssayIdx === n;
                            const s = subs[101 + i] || null;
                            const graded = !!(s && (s.status === 'graded' || (s.score !== null && s.score !== undefined && s.score !== '')));
                            const pending = !!(s && !graded && s.status === 'submitted');
                            const btnCls = graded
                                ? (act ? 'bg-emerald-600 text-white border border-emerald-400 shadow-lg ring-2 ring-emerald-400/50' : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/60 shadow-sm')
                                : (pending
                                    ? (act ? 'bg-amber-600 text-white border border-amber-400 shadow-lg ring-2 ring-amber-400/50' : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/60 shadow-sm')
                                    : (act ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border border-sky-300/80 shadow-lg shadow-sky-900/50 ring-2 ring-sky-400/40' : 'bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 hover:text-white border border-slate-700 hover:border-sky-400/60 shadow-sm'));
                            const lbl = graded ? `✓ Bài ${n} (${Number(s.score)}đ)` : (pending ? `⏳ Bài ${n}` : `Bài ${n}`);
                            return `<button type="button" onclick="selectHwEssay(${n})" class="${btnCls} px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold tracking-wide inline-flex items-center gap-1.5 cursor-pointer transition-all min-h-[40px]"><span>${lbl}</span></button>`;
                        }).join('')}
                    </div>
                </div>
                <div class="cs-card-soft rounded-xl p-4 text-sm sm:text-[15px] cs-text leading-relaxed space-y-2.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5 flex-wrap">
                            <span class="px-2.5 py-0.5 rounded-md border font-mono text-xs font-bold ${hwLevelCls}">${esc(hwLevelLabel)}</span>
                            <h3 class="text-base sm:text-lg font-extrabold cs-text">${esc(curE.title || ('Bài tập về nhà ' + state.activeHwEssayIdx))}</h3>
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5">
                            ${CAN_EDIT ? `<button type="button" id="btnAdminEditHwEssay" onclick="openAdminContentEditor('hw_essay', ${state.activeHwEssayIdx - 1})" class="vatly-admin-edit-btn ${lesson._overrides && lesson._overrides['hw_essay:' + (state.activeHwEssayIdx - 1)] ? 'is-customized' : ''}" title="Chỉnh sửa bài tự luận về nhà này">Sửa BTVN tự luận</button>` : ''}
                            ${sub && sub.drawing_data ? `<span class="px-2.5 py-1 rounded-full text-xs font-bold font-mono" style="background:var(--cs-accent-soft);color:var(--cs-accent);">📷 Có ảnh vở</span>` : ''}
                            ${hwStatusBadgeHtml}
                        </div>
                    </div>
                    <div>${curE.description || curE.question || ''}</div>
                </div>
                ${window.tsVatlyRenderHintMentorBlock ? window.tsVatlyRenderHintMentorBlock(lid, 'homework', state.activeHwEssayIdx, curE) : ''}
                ${sub && sub.teacher_feedback ? `<div class="rounded-xl p-3.5 text-xs sm:text-sm" style="background:var(--cs-amber-soft);color:var(--cs-amber);"><strong>👨‍🏫 Nhận xét của Giáo viên:</strong> ${esc(sub.teacher_feedback)}</div>` : ''}
                ${renderEssayComposer('hw', state.activeHwEssayIdx, sub)}` : '<p class="text-sm cs-muted">Bài học này chưa có bài tự luận về nhà.</p>';
        } else {
            innerHtml = hwExam ? `
                <div class="flex flex-wrap items-center justify-between gap-4 cs-card-soft rounded-xl p-5">
                    <div class="space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                            <div class="text-sm font-extrabold cs-text">Bộ đề trắc nghiệm rèn luyện về nhà (${(hwExam.mcq_questions||[]).length + (hwExam.true_false_questions||[]).length + (hwExam.short_answer_questions||[]).length} câu • ${hwExam.time_limit_minutes || 50} phút)</div>
                            ${CAN_EDIT ? `<button type="button" id="btnAdminEditHwExam" onclick="openAdminExamEditor('hw_exam')" class="vatly-admin-edit-btn ${lesson._overrides && lesson._overrides['hw_exam:0'] ? 'is-customized' : ''}" title="Chỉnh sửa bộ đề BTVN trắc nghiệm">Sửa đề BTVN</button>` : ''}
                        </div>
                        <div class="text-xs cs-muted">Điểm cao nhất hiện tại: <strong class="cs-accent font-mono">${hwScore !== null && hwScore > 0 ? hwScore.toFixed(2) + '/10' : 'Chưa làm'}</strong></div>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        ${IS_TEACHER ? `
                        <button type="button" onclick="openTeacherExamView('preview', true)" class="cs-btn-primary px-5 py-2.5 rounded-full text-xs font-extrabold cursor-pointer min-h-[40px]">Xem đề</button>
                        <button type="button" onclick="openTeacherExamView('solutions', true)" class="cs-btn-success px-5 py-2.5 rounded-full text-xs font-extrabold cursor-pointer min-h-[40px]">Hướng dẫn giải</button>
                        <button type="button" onclick="downloadLessonExamSolutions(true)" class="cs-btn-outline px-4 py-2.5 rounded-full text-xs font-extrabold cursor-pointer min-h-[40px]" style="border-color:rgba(56,189,248,0.6);color:var(--cs-accent);" title="Mở bản in A4 / Lưu PDF đáp án và hướng dẫn giải chi tiết để phát cho học sinh">Tải hướng dẫn giải</button>
                        <button type="button" onclick="pushLessonExamToBank(${lid}, true)" class="cs-btn-outline px-4 py-2.5 rounded-full text-xs font-extrabold cursor-pointer min-h-[40px]" style="border-color:rgba(16,185,129,0.55);color:var(--cs-green);" title="Lưu bộ đề BTVN này vào Kho đề thi">Lưu vào kho đề</button>
                        ` : `
                        <button type="button" onclick="startQuiz(true)" class="cs-btn-primary px-5 py-2.5 rounded-full text-xs font-extrabold cursor-pointer min-h-[40px]">Làm BTVN Trắc nghiệm</button>
                        ${hwScore > 0 ? `<button type="button" onclick="openQuizReview(true)" class="cs-btn-outline px-4 py-2.5 rounded-full text-xs font-bold cursor-pointer min-h-[40px]">Hướng dẫn giải</button>` : ''}
                        `}
                    </div>
                </div>
                <div id="quizReviewContainer" class="space-y-4"></div>` : '<p class="text-sm cs-muted">Chưa có bộ đề trắc nghiệm về nhà.</p>';
        }

        body.innerHTML = `
        <div class="cs-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b cs-divider pb-3">
                <div class="flex items-center gap-2">
                    <button type="button" onclick="switchHwMode('essay')" class="cs-step-btn ${state.activeHwMode === 'essay' ? 'is-active' : ''} px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer">Tự luận BTVN (${essays.length})</button>
                    <button type="button" onclick="switchHwMode('exam')" class="cs-step-btn ${state.activeHwMode === 'exam' ? 'is-active' : ''} px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer">Trắc nghiệm BTVN</button>
                </div>
                <span class="text-xs cs-muted">Phần củng cố mở rộng (không khóa tiến độ)</span>
            </div>
            ${innerHtml}
        </div>`;
        if (state.activeHwMode === 'essay') previewEssayMath('hw');
    }

    window.switchHwMode = function (m) { state.activeHwMode = m; renderActiveStep(); };
    window.selectHwEssay = function (i) { state.activeHwEssayIdx = i; renderActiveStep(); };

    // =========================================================================
    // TEACHER TOOLS: PASS SCORE, MEDIA ATTACH, CLASS PROGRESS MATRIX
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
                if (state.activeStep === 'quiz') renderActiveStep();
            } else {
                showToast(d.message || 'Lỗi lưu điểm đạt.', 'error');
            }
        } catch (e) { showToast('Lỗi kết nối.', 'error'); }
    };

    window.openMediaModal = function () {
        const modal = document.getElementById('mediaConfigModal');
        if (!modal) return;
        const lid = state.activeLessonId;
        const m = state.mediaMap[lid] || {};
        document.getElementById('mediaModalLessonLabel').textContent = lessonShortCode(lid);
        document.getElementById('inpMediaVideoUrl').value = m.video_url || '';
        document.getElementById('inpMediaVideoTitle').value = m.video_title || '';
        document.getElementById('inpMediaSimUrl').value = m.simulation_url || '';
        document.getElementById('inpMediaPdfUrl').value = m.pdf_url || '';
        document.getElementById('inpMediaDuration').value = (m.duration_min && Number(m.duration_min) > 0) ? m.duration_min : '';
        const ytStartEl = document.getElementById('inpMediaYtStart');
        const ytCcEl = document.getElementById('inpMediaYtCc');
        const ytRelEl = document.getElementById('inpMediaYtRel');
        if (ytStartEl) ytStartEl.value = m.yt_start || 0;
        if (ytCcEl) ytCcEl.checked = m.yt_cc === undefined ? true : !!Number(m.yt_cc);
        if (ytRelEl) ytRelEl.checked = m.yt_rel_same_channel === undefined ? true : !!Number(m.yt_rel_same_channel);
        const visEl = document.getElementById('inpMediaVideoVisible');
        if (visEl) visEl.checked = isVideoVisibleForStudents(m);
        modal.classList.remove('hidden');
    };

    window.closeMediaModal = function () {
        document.getElementById('mediaConfigModal')?.classList.add('hidden');
    };

    window.submitLessonMedia = async function (e) {
        e.preventDefault();
        const fd = new FormData();
        fd.append('lesson_id', String(state.activeLessonId));
        fd.append('video_url', document.getElementById('inpMediaVideoUrl').value.trim());
        fd.append('video_title', document.getElementById('inpMediaVideoTitle').value.trim());
        fd.append('simulation_url', document.getElementById('inpMediaSimUrl').value.trim());
        fd.append('pdf_url', document.getElementById('inpMediaPdfUrl').value.trim());
        fd.append('duration_min', document.getElementById('inpMediaDuration').value.trim());
        fd.append('yt_start', document.getElementById('inpMediaYtStart')?.value || '0');
        fd.append('yt_cc', document.getElementById('inpMediaYtCc')?.checked ? '1' : '0');
        fd.append('yt_rel_same_channel', document.getElementById('inpMediaYtRel')?.checked ? '1' : '0');
        fd.append('video_visible', document.getElementById('inpMediaVideoVisible')?.checked ? '1' : '0');
        try {
            const res = await fetch(`${API_URL}?action=save_lesson_media`, { method: 'POST', body: fd });
            const d = await res.json();
            if (d.success) {
                state.mediaMap[state.activeLessonId] = d.media;
                closeMediaModal();
                showToast(d.message, 'success');
                renderLearnerChrome();
                if (state.view === 'home') renderCourseHome();
                else if (state.activeStep === 'theory') renderActiveStep();
            } else {
                showToast(d.message || 'Không lưu được học liệu.', 'error');
            }
        } catch (err) { showToast('Lỗi kết nối.', 'error'); }
    };

    window.toggleLessonVideoVisibility = async function (targetLid, forceVisible) {
        const lid = Number(targetLid || state.activeLessonId || 0);
        if (!lid) return;
        const curM = state.mediaMap[lid] || {};
        const nextVis = (forceVisible !== undefined) ? !!forceVisible : !isVideoVisibleForStudents(curM);
        const fd = new FormData();
        fd.append('lesson_id', String(lid));
        fd.append('video_visible', nextVis ? '1' : '0');
        try {
            const res = await fetch(`${API_URL}?action=toggle_lesson_video`, { method: 'POST', body: fd });
            const d = await res.json();
            if (d.success) {
                state.mediaMap[lid] = d.media || Object.assign({}, curM, { video_visible: nextVis });
                showToast(d.message || (nextVis ? 'Đã bật hiển thị Video!' : 'Đã ẩn Video ở giao diện học sinh!'), nextVis ? 'success' : 'info');
                if (state.view === 'home') renderCourseHome();
                if (state.activeLessonId === lid) {
                    renderLearnerChrome();
                    if (state.activeStep === 'theory') renderActiveStep();
                }
            } else {
                showToast(d.message || 'Không đổi được trạng thái Video.', 'error');
            }
        } catch (err) {
            showToast('Lỗi kết nối khi cập nhật trạng thái Video.', 'error');
        }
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
            if (list.length === 0) {
                body.innerHTML = `<div class="text-center py-10 cs-muted">Chưa có học sinh nào ghi nhận tiến độ ở nhóm/lớp này.</div>`;
                return;
            }
            const cols = (Array.isArray(d.ordered_lesson_ids) && d.ordered_lesson_ids.length) ? d.ordered_lesson_ids : ORDERED_LESSON_IDS;
            let h = `<div class="overflow-x-auto"><table class="w-full text-left border-collapse">
                <thead><tr class="border-b cs-divider cs-muted font-mono">
                    <th class="py-2 pr-3 sticky left-0" style="background:var(--cs-surface);">Học sinh</th>
                    <th class="py-2 px-2 text-center">Tiến độ</th>
                    <th class="py-2 px-2 text-center">ĐTB</th>
                    ${cols.map(lid => `<th class="py-2 px-1 text-center font-mono" title="${esc(LESSON_META[lid]?.title || '')}">${isMockExam(lid) ? ('Đ' + (LESSON_META[lid]?.number || '')) : (isSemesterReview(lid) ? 'HK1' : (isReviewLesson(lid) ? ('ÔT' + (LESSON_META[lid]?.chapter_index || '')) : lid))}</th>`).join('')}
                </tr></thead><tbody class="divide-y" style="border-color:var(--cs-border);">`;
            list.forEach(st => {
                h += `<tr style="border-color:var(--cs-border);">
                    <td class="py-2 pr-3 font-bold cs-text whitespace-nowrap sticky left-0" style="background:var(--cs-surface);">${esc(st.name)} <span class="cs-muted font-mono font-normal">${esc(st.users_id || '')}</span></td>
                    <td class="py-2 px-2 text-center font-mono font-bold cs-accent whitespace-nowrap">${st.completed}/${st.total} (${st.percent}%)</td>
                    <td class="py-2 px-2 text-center font-mono">${st.avg_score !== null ? st.avg_score : '—'}</td>
                    ${cols.map(lid => {
                        const s = st.lessons[lid] || 'none';
                        const bg = s === 'done' ? '#16a34a' : (s === 'doing' ? '#f59e0b' : 'var(--cs-border)');
                        return `<td class="py-2 px-1 text-center"><span class="inline-block w-4 h-4 rounded" style="background:${bg};" title="${esc(lessonShortCode(lid))}: ${s === 'done' ? 'Đã đạt' : (s === 'doing' ? 'Đang học' : 'Chưa học')}"></span></td>`;
                    }).join('')}
                </tr>`;
            });
            h += `</tbody></table></div>`;
            body.innerHTML = h;
        } catch (e) {
            body.innerHTML = `<div class="text-rose-400 p-4">Lỗi tải dữ liệu.</div>`;
        }
    };

    // Lightbox
    window.openImgLightbox = function (src, alt) {
        const lb = document.getElementById('csImgLightbox');
        const im = document.getElementById('csImgLightboxImg');
        if (!lb || !im) return;
        im.src = src; im.alt = alt || 'Hình phóng to';
        lb.classList.remove('hidden');
    };
    window.closeImgLightbox = function () {
        document.getElementById('csImgLightbox')?.classList.add('hidden');
    };
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') { closeImgLightbox(); closeMediaModal(); closeClassMatrixModal(); }
    });

    // =========================================================================
    // CẦU NỐI TRÌNH BIÊN TẬP NỘI DUNG (vatly_admin_editor.php) CHO GIÁO VIÊN / ADMIN
    // =========================================================================
    if (CAN_EDIT) {
        window.IS_ADMIN = true;
        window.BASE_API_URL = API_URL;
        window.ALL_LESSONS = state.lessonCache;
        try {
            Object.defineProperty(window, 'activeLessonId', {
                configurable: true,
                get: () => state.activeLessonId,
                set: v => { state.activeLessonId = Number(v) || 1; }
            });
            Object.defineProperty(window, 'activeExerciseIdx', {
                configurable: true,
                get: () => state.activePracticeIdx
            });
            Object.defineProperty(window, 'activeHwTab', {
                configurable: true,
                get: () => state.activeHwEssayIdx
            });
        } catch (e) {}

        window.switchLesson = async function (lid) {
            lid = Number(lid) || state.activeLessonId;
            const fresh = state.lessonCache[lid];
            if (fresh && LESSON_META[lid]) {
                LESSON_META[lid].title = fresh.title || LESSON_META[lid].title;
                LESSON_META[lid].subtitle = fresh.subtitle || LESSON_META[lid].subtitle;
                LESSON_META[lid].theory_count = (fresh.theory_sections || []).length;
                LESSON_META[lid].method_count = (fresh.method_types || []).length;
                LESSON_META[lid].practice_count = (fresh.practice_exercises || []).length;
                LESSON_META[lid].exam_count = ((fresh.exam?.mcq_questions || []).length + (fresh.exam?.true_false_questions || []).length + (fresh.exam?.short_answer_questions || []).length);
                if (fresh.exam?.time_limit_minutes) LESSON_META[lid].exam_minutes = Number(fresh.exam.time_limit_minutes);
                LESSON_META[lid].hw_essay_count = (fresh.homework?.essay || []).length;
            }
            renderLearnerChrome();
            await renderActiveStep();
        };
    }

    window.__tsOnlineCourseCtx = {
        grade: '11',
        getActiveLessonId: () => state.activeLessonId,
        getActiveStep: () => state.activeStep,
        getLesson: (lid) => state.lessonCache[lid || state.activeLessonId] || null,
        getMeta: (lid) => LESSON_META[lid || state.activeLessonId] || null,
        getMedia: (lid) => state.mediaMap[lid || state.activeLessonId] || null,
        getSteps: (lid) => getStepsForLesson(lid || state.activeLessonId),
        ensureLessonLoaded: (lid) => ensureLessonLoaded(lid || state.activeLessonId),
        switchStep: (stepKey) => window.switchStep(stepKey),
        openLesson: (lid, step) => window.openLesson(lid, step),
        formatMathText: formatMathText,
        resolveMediaUrl: resolveMediaUrl,
        typesetElement: typesetElement
    };

    // =========================================================================
    // INIT
    // =========================================================================
    (async function boot() {
        await loadProgress();
        if (window.TeenSchoolsExamLock) {
            window.TeenSchoolsExamLock.mountTeacherToggle('vatly11', { isTeacher: IS_TEACHER });
        }
        if (state.view === 'learn') {
            await openLesson(state.activeLessonId, state.activeStep);
        } else {
            renderCourseHome();
        }
    })();
})();
