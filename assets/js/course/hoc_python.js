
        // ============================================================
        // CẤU HÌNH TOÀN CỤC & DỮ LIỆU KHÓA HỌC PYTHON CƠ BẢN (17 BÀI)
        // ============================================================
        const ALL_LESSONS = __TSD_hoc_python[0];
        const CHAPTERS_META = __TSD_hoc_python[1];
        const TOTAL_LESSONS = Object.keys(ALL_LESSONS).length;
        const CHAPTER_START_LESSONS = __TSD_hoc_python[2];
        const IS_TEACHER_AUTH = __TSD_hoc_python[3];
        const INIT_TRIAL_IDS = __TSD_hoc_python[4];
        const IS_ADMIN = __TSD_hoc_python[5];
        const CURRENT_USER_ID = __TSD_hoc_python[6];
        const CLASS_ID = __TSD_hoc_python[7];
        const BASE_API_URL = '/api_python_lesson.php';
        const IDE_BASE_URL = __TSD_hoc_python[9];

        const INIT_VIEW = __TSD_hoc_python[10];
        const HAS_EXPLICIT_STEP = __TSD_hoc_python[11];
        let currentView = INIT_VIEW;
        let activeLessonId = __TSD_hoc_python[12];
        let recommendedLessonId = __TSD_hoc_python[13];
        let currentStep = __TSD_hoc_python[14];
        let homeFilter = 'all';
        let expandedHomeModules = {};
        let activeExerciseIdx = 1;
        let activeHwTab = 1;
        let viewingStudentId = __TSD_hoc_python[15];
        let studentProgressCache = { progress: {}, unlocked_lessons: __TSD_hoc_python[16], pass_scores: __TSD_hoc_python[17], default_pass_score: 7.5, hw_pass_scores: __TSD_hoc_python[18], default_hw_pass_score: 7.5, hw_sample_allowed: __TSD_hoc_python[19] };
        let mySubmissionsCache = {};

        let practiceAceEditor = null;
        let hwAceEditor = null;
        let inlineAceInstances = {};
        let pyodideInstance = null;
        let pyodideLoadingPromise = null;

        // Trạng thái phòng thi & đảo đề
        let examSession = null;
        let examTimerInterval = null;
        let examTabSwitches = 0;

        // Trạng thái trình chiếu Slide
        let isPresentationActive = false;
        let currentPresZoom = 1.18;
        let presSlides = [];
        let currentPresSlideIdx = 0;
        let isBlackoutActive = false;
        let isEndOfLessonNoticeOpen = false;
        let presRenderToken = 0;
        let presLastNavTime = 0;

        function escapeHtml(str) {
            return String(str === undefined || str === null ? '' : str)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
        }

        // Helper gọi MathJax typeset an toàn (chờ MathJax.startup.promise xong hẳn để không xung đột defaultPageReady)
        let pyMathJaxQueue = Promise.resolve();
        let pyMathJaxTimer = null;
        let pyMathJaxPendingAll = false;
        const pyMathJaxPendingSet = new Set();

        function flushPendingMathJax() {
            if (!window.__tsMathJaxBooted || !window.MathJax || !window.MathJax.typesetPromise) return Promise.resolve();
            pyMathJaxQueue = pyMathJaxQueue.then(() => {
                const doAll = pyMathJaxPendingAll;
                const targets = doAll ? null : Array.from(pyMathJaxPendingSet).filter(el => el && el.isConnected);
                pyMathJaxPendingAll = false;
                pyMathJaxPendingSet.clear();
                if (!doAll && (!targets || !targets.length)) return;
                if (targets && window.MathJax.typesetClear) {
                    try { window.MathJax.typesetClear(targets); } catch (e) {}
                }
                return targets ? window.MathJax.typesetPromise(targets) : window.MathJax.typesetPromise();
            }).catch((err) => {
                console.warn('MathJax typeset notice:', err);
            });
            return pyMathJaxQueue;
        }
        window.flushPendingMathJax = flushPendingMathJax;

        function retypeMathJax(container = null) {
            if (!container) {
                pyMathJaxPendingAll = true;
            } else if (Array.isArray(container)) {
                container.forEach(el => { if (el) pyMathJaxPendingSet.add(el); });
            } else {
                pyMathJaxPendingSet.add(container);
            }
            if (!window.__tsMathJaxBooted || !window.MathJax || !window.MathJax.typesetPromise) return;
            if (pyMathJaxTimer) clearTimeout(pyMathJaxTimer);
            pyMathJaxTimer = setTimeout(() => { flushPendingMathJax(); }, 30);
        }

        function formatQuestionText(raw) {
            if (!raw) return '';
            // Biến ```python ... ``` thành khối <pre> đẹp mắt
            const parts = String(raw).split(/```python\s*([\s\S]*?)```/g);
            let out = '';
            for (let i = 0; i < parts.length; i++) {
                if (i % 2 === 1) {
                    out += `<pre class="my-2 p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-mono text-sm overflow-x-auto whitespace-pre">${escapeHtml(parts[i].trim())}</pre>`;
                } else {
                    let seg = escapeHtml(parts[i]);
                    seg = seg.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-800 text-slate-100 border border-slate-700 font-mono text-[0.9em]">$1</code>');
                    seg = seg.replace(/\n/g, '<br>');
                    out += seg;
                }
            }
            return out;
        }

        function getLessonPassScore(lessonId) {
            const map = studentProgressCache?.pass_scores || {};
            const val = parseFloat(map[lessonId] ?? map[String(lessonId)] ?? studentProgressCache?.default_pass_score ?? 7.5);
            return isNaN(val) ? 7.5 : val;
        }

        function getLessonHwPassScore(lessonId) {
            const map = studentProgressCache?.hw_pass_scores || {};
            const val = parseFloat(map[lessonId] ?? map[String(lessonId)] ?? studentProgressCache?.default_hw_pass_score ?? 7.5);
            return isNaN(val) ? 7.5 : val;
        }

        function isHwSampleAllowedForStudent(lessonId) {
            const map = studentProgressCache?.hw_sample_allowed || {};
            return Boolean(map[lessonId] ?? map[String(lessonId)] ?? false);
        }

        function getEffectiveUnlockedLessons() {
            if (IS_TEACHER_AUTH) return Object.keys(ALL_LESSONS).map(Number);
            const set = new Set([...CHAPTER_START_LESSONS, ...(studentProgressCache?.unlocked_lessons || [1])]);
            return Array.from(set).sort((a, b) => a - b);
        }

        // ============================================================
        // PYODIDE ENGINE (WEB WORKER CHỐNG TREO + GIỚI HẠN VÒNG LẶP VÔ HẠN)
        // ============================================================
        const PYODIDE_CDN_BASE = 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/';
        const PY_EXEC_TIMEOUT_MS = 4500;
        const PY_BOOT_TIMEOUT_MS = 35000;
        let pyWorker = null;
        let pyWorkerBlobUrl = null;
        let pyWorkerUnavailable = (typeof Worker === 'undefined' || typeof Blob === 'undefined');
        let pyWorkerSeq = 0;
        let pyExecQueue = Promise.resolve();

        function setPyStatus(ready, text) {
            const dot = document.getElementById('pyodideStatusDot');
            const txt = document.getElementById('pyodideStatusText');
            if (dot) {
                dot.className = ready
                    ? 'w-2 h-2 rounded-full bg-emerald-400'
                    : 'w-2 h-2 rounded-full bg-amber-400 animate-pulse';
            }
            if (txt && text) txt.textContent = text;
        }

        function buildPythonRunnerWrapper() {
            return `
import sys, io, time, traceback

class _TsExecutionLimit(BaseException):
    pass

_buf_out = io.StringIO()
_buf_err = io.StringIO()
_lines = _ts_user_stdin.splitlines()
_idx = [0]
def _ts_input(prompt=""):
    if prompt:
        _buf_out.write(str(prompt))
    if _idx[0] < len(_lines):
        val = _lines[_idx[0]]
        _idx[0] += 1
        return val
    return ""

_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _buf_out, _buf_err
_ns = {"__name__": "__main__", "input": _ts_input}
_ok = True
_steps = [0]
_t0 = time.monotonic()
_MAX_STEPS = 250000
_MAX_SEC = 2.5
_MAX_OUT = 65536

def _ts_trace(frame, event, arg):
    if frame.f_code.co_filename != "<bai_lam>":
        return None
    if event == "line" or event == "call":
        _steps[0] += 1
        if _steps[0] > _MAX_STEPS:
            raise _TsExecutionLimit(
                f"⏱️ Quá giới hạn thực thi (dừng ở dòng {frame.f_lineno}): Vòng lặp chạy vượt quá {_MAX_STEPS:,} bước. "
                "Hãy kiểm tra lại điều kiện dừng của vòng lặp while/for (ví dụ: quên cập nhật biến n/i bên trong vòng lặp)!"
            )
        if (_steps[0] & 255) == 0:
            if (time.monotonic() - _t0) > _MAX_SEC:
                raise _TsExecutionLimit(
                    f"⏱️ Quá thời gian thực thi (dừng ở dòng {frame.f_lineno}): Chương trình chạy quá {_MAX_SEC} giây (Time Limit Exceeded). "
                    "Hãy kiểm tra lại vòng lặp while/for có bị lặp vô hạn không!"
                )
            if _buf_out.tell() > _MAX_OUT:
                raise _TsExecutionLimit(
                    f"📤 Dữ liệu in ra vượt quá 64KB (dừng ở dòng {frame.f_lineno}): Có thể vòng lặp đang gọi print() vô hạn!"
                )
    return _ts_trace

try:
    _compiled = compile(_ts_user_code, "<bai_lam>", "exec")
    sys.settrace(_ts_trace)
    exec(_compiled, _ns)
except _TsExecutionLimit as _tle:
    _ok = False
    _buf_err.write(str(_tle) + "\\n")
except Exception:
    _ok = False
    traceback.print_exc(file=_buf_err)
finally:
    sys.settrace(None)
    sys.stdout, sys.stderr = _old_out, _old_err

(_ok, _buf_out.getvalue()[:_MAX_OUT], _buf_err.getvalue())
`;
        }

        function terminatePyWorker() {
            if (pyWorker) {
                try { pyWorker.terminate(); } catch (e) {}
                pyWorker = null;
            }
        }

        function getPyWorker() {
            if (pyWorker) return pyWorker;
            if (!pyWorkerBlobUrl) {
                const workerSrc = `
importScripts(${JSON.stringify(PYODIDE_CDN_BASE + 'pyodide.js')});
let py = null;
let initPromise = null;
async function ensurePy() {
    if (py) return py;
    if (!initPromise) {
        initPromise = loadPyodide({ indexURL: ${JSON.stringify(PYODIDE_CDN_BASE)} }).then(inst => {
            py = inst;
            return inst;
        });
    }
    return initPromise;
}
self.onmessage = async (ev) => {
    const msg = ev.data || {};
    const id = msg.id;
    let inst;
    try {
        inst = await ensurePy();
    } catch (bootErr) {
        self.postMessage({ type: 'boot_error', id, message: String(bootErr && bootErr.message ? bootErr.message : bootErr) });
        return;
    }
    self.postMessage({ type: 'started', id });
    try {
        inst.globals.set('_ts_user_code', String(msg.code || ''));
        inst.globals.set('_ts_user_stdin', String(msg.stdin || ''));
        const res = await inst.runPythonAsync(String(msg.wrapper || ''));
        const arr = res.toJs();
        if (res && typeof res.destroy === 'function') res.destroy();
        self.postMessage({ type: 'done', id, ok: Boolean(arr[0]), stdout: String(arr[1] || ''), stderr: String(arr[2] || '') });
    } catch (runErr) {
        self.postMessage({ type: 'error', id, message: String(runErr && runErr.message ? runErr.message : runErr) });
    }
};
`;
                pyWorkerBlobUrl = URL.createObjectURL(new Blob([workerSrc], { type: 'application/javascript' }));
            }
            pyWorker = new Worker(pyWorkerBlobUrl);
            return pyWorker;
        }

        function executeInPyWorker(code, stdinText) {
            return new Promise((resolve, reject) => {
                let w;
                try {
                    w = getPyWorker();
                } catch (err) {
                    reject(Object.assign(new Error('worker_unavailable'), { isBootFailure: true }));
                    return;
                }
                const runId = ++pyWorkerSeq;
                let settled = false;
                let timer = null;

                const cleanup = () => {
                    if (timer) { clearTimeout(timer); timer = null; }
                    w.removeEventListener('message', onMsg);
                    w.removeEventListener('error', onErr);
                };

                const startExecTimer = () => {
                    if (timer) clearTimeout(timer);
                    timer = setTimeout(() => {
                        if (settled) return;
                        settled = true;
                        cleanup();
                        terminatePyWorker();
                        setPyStatus(true, 'Python 3.11 (Pyodide) Sẵn sàng');
                        resolve({
                            ok: false,
                            stdout: '',
                            stderr: '⏱️ Quá thời gian thực thi (Time Limit Exceeded > 4,5 giây)! Chương trình đã được tự động dừng để tránh treo trình duyệt.\nHãy kiểm tra lại vòng lặp while/for (ví dụ: quên cập nhật biến đếm) hoặc phép tính quá lớn.',
                            timedOut: true,
                            hardTimedOut: true
                        });
                    }, PY_EXEC_TIMEOUT_MS);
                };

                const onMsg = (ev) => {
                    const d = ev.data || {};
                    if (d.id !== runId || settled) return;
                    if (d.type === 'started') {
                        setPyStatus(true, 'Python 3.11 (Pyodide) Sẵn sàng');
                        startExecTimer();
                        return;
                    }
                    settled = true;
                    cleanup();
                    if (d.type === 'boot_error') {
                        terminatePyWorker();
                        reject(Object.assign(new Error(d.message || 'boot_error'), { isBootFailure: true }));
                    } else if (d.type === 'done') {
                        resolve({ ok: Boolean(d.ok), stdout: String(d.stdout || ''), stderr: String(d.stderr || '') });
                    } else {
                        resolve({ ok: false, stdout: '', stderr: String(d.message || 'Lỗi thực thi Python trong trình duyệt.') });
                    }
                };

                const onErr = (ev) => {
                    if (settled) return;
                    settled = true;
                    cleanup();
                    terminatePyWorker();
                    reject(Object.assign(new Error(ev?.message || 'worker_error'), { isBootFailure: true }));
                };

                setPyStatus(false, 'Đang nạp / chạy Python Web...');
                w.addEventListener('message', onMsg);
                w.addEventListener('error', onErr);

                timer = setTimeout(() => {
                    if (settled) return;
                    settled = true;
                    cleanup();
                    terminatePyWorker();
                    reject(Object.assign(new Error('Pyodide worker boot timeout'), { isBootFailure: true }));
                }, PY_BOOT_TIMEOUT_MS);

                w.postMessage({
                    id: runId,
                    code: String(code || ''),
                    stdin: String(stdinText || ''),
                    wrapper: buildPythonRunnerWrapper()
                });
            });
        }

        async function ensurePyodideReady() {
            if (pyodideInstance) return pyodideInstance;
            if (pyodideLoadingPromise) return pyodideLoadingPromise;
            setPyStatus(false, 'Đang nạp Python Web (Pyodide)...');
            pyodideLoadingPromise = (async () => {
                // The worker loads its own runtime. Only the fallback needs a main-thread copy.
                if (typeof loadPyodide === 'undefined') {
                    await new Promise((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = PYODIDE_CDN_BASE + 'pyodide.js';
                        script.onload = resolve;
                        script.onerror = () => reject(new Error('Không tải được Pyodide. Kiểm tra kết nối mạng.'));
                        document.head.append(script);
                    });
                }
                pyodideInstance = await loadPyodide();
                setPyStatus(true, 'Python 3.11 (Pyodide) Sẵn sàng');
                return pyodideInstance;
            })();
            try { return await pyodideLoadingPromise; } finally { pyodideLoadingPromise = null; }
        }

        async function executePythonMainFallback(code, stdinText = '') {
            const py = await ensurePyodideReady();
            py.globals.set('_ts_user_code', String(code || ''));
            py.globals.set('_ts_user_stdin', String(stdinText || ''));
            const res = await py.runPythonAsync(buildPythonRunnerWrapper());
            const arr = res.toJs();
            if (res && typeof res.destroy === 'function') res.destroy();
            return { ok: Boolean(arr[0]), stdout: String(arr[1] || ''), stderr: String(arr[2] || '') };
        }

        function executePythonWithStdin(code, stdinText = '') {
            const task = async () => {
                if (!pyWorkerUnavailable) {
                    try {
                        return await executeInPyWorker(code, stdinText);
                    } catch (err) {
                        if (!err || !err.isBootFailure) throw err;
                        pyWorkerUnavailable = true;
                    }
                }
                return await executePythonMainFallback(code, stdinText);
            };
            const run = pyExecQueue.then(task, task);
            pyExecQueue = run.catch(() => {});
            return run;
        }

        // ============================================================
        // SIDEBAR 5 CHƯƠNG & TIẾN ĐỘ
        // ============================================================
        function filterLessonsByChapter(chapterVal) {
            renderSidebarLessons(chapterVal || 'all');
        }

        let expandedRailModules = {};
        function toggleRailModule(chIdx) {
            const ch = CHAPTERS_META.find(c => c.index === chIdx);
            const cur = (expandedRailModules[chIdx] !== undefined)
                ? Boolean(expandedRailModules[chIdx])
                : Boolean(ch && ch.lesson_ids.includes(Number(activeLessonId)));
            expandedRailModules[chIdx] = !cur;
            renderSidebarLessons();
        }

        function renderSidebarLessons(filterCat = null) {
            const container = document.getElementById('sidebarLessonsList');
            if (!container) return;
            const selectedCat = filterCat || 'all';
            const unlocked = getEffectiveUnlockedLessons();
            const progMap = studentProgressCache?.progress || {};

            let completedCount = 0;
            Object.keys(ALL_LESSONS).forEach(k => {
                if (progMap[k]?.is_completed || progMap[k]?.is_passed) completedCount++;
            });
            const pct = TOTAL_LESSONS > 0 ? Math.round((completedCount / TOTAL_LESSONS) * 100) : 0;
            const pcEl = document.getElementById('sidebarProgressCount');
            const pbEl = document.getElementById('sidebarProgressBar');
            const hcEl = document.getElementById('headerCheckpointVal');
            if (pcEl) pcEl.textContent = `${completedCount}/${TOTAL_LESSONS} bài`;
            if (pbEl) pbEl.style.width = `${pct}%`;
            if (hcEl) hcEl.textContent = studentProgressCache?.total_checkpoint || 0;

            const stepItems = [
                { step: 1, icon: '📘', label: 'Lý thuyết & Pyodide' },
                { step: 2, icon: '🧩', label: 'Code mẫu' },
                { step: 3, icon: '💻', label: 'Bài thực hành' },
                { step: 4, icon: '📝', label: 'Kiểm tra' },
                { step: 5, icon: '🏠', label: 'BTVN' }
            ];

            let html = '';
            CHAPTERS_META.forEach(ch => {
                if (selectedCat !== 'all' && ch.title !== selectedCat) return;
                let chDone = 0;
                ch.lesson_ids.forEach(lid => {
                    if (progMap[lid]?.is_completed || progMap[lid]?.is_passed) chDone++;
                });
                const hasActiveInCh = ch.lesson_ids.includes(Number(activeLessonId));
                const isModExpanded = (expandedRailModules[ch.index] !== undefined)
                    ? Boolean(expandedRailModules[ch.index])
                    : (hasActiveInCh || selectedCat !== 'all');

                html += `
                    <div class="rounded-xl overflow-hidden border cs-divider">
                        <button type="button" onclick="toggleRailModule(${ch.index})" class="w-full px-3 py-2.5 cs-card-soft flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-sky-500/5 transition">
                            <div class="min-w-0">
                                <div class="text-[10px] font-mono font-extrabold uppercase tracking-wider cs-accent">MODULE ${ch.index} • ${chDone}/${ch.lesson_ids.length}</div>
                                <div class="text-xs font-bold cs-text truncate mt-0.5">${escapeHtml(ch.title)}</div>
                            </div>
                            <span class="text-xs cs-muted shrink-0">${isModExpanded ? '▴' : '▾'}</span>
                        </button>
                        <div class="${isModExpanded ? '' : 'hidden'} divide-y cs-divider">
                `;

                ch.lesson_ids.forEach(lid => {
                    const l = ALL_LESSONS[lid];
                    if (!l) return;
                    const isAct = (lid === activeLessonId);
                    const isUnl = IS_TEACHER_AUTH || unlocked.includes(lid);
                    const isDone = Boolean(progMap[lid]?.is_completed || progMap[lid]?.is_passed);
                    let chkHtml = `<span class="cs-chk cs-chk-locked">🔒</span>`;
                    if (isDone) chkHtml = `<span class="cs-chk cs-chk-done">✓</span>`;
                    else if (isUnl) chkHtml = `<span class="cs-chk cs-chk-active">${escapeHtml(l.number)}</span>`;

                    html += `
                        <div>
                            <button type="button" onclick="handleSelectLesson(${lid})" data-locked="${isUnl ? 'false' : 'true'}"
                                class="cs-rail-item ${isAct ? 'is-active' : ''} w-full text-left px-3 py-2.5 flex items-center gap-2.5 ${isUnl ? 'cursor-pointer' : 'opacity-55 cursor-not-allowed'}">
                                ${chkHtml}
                                <span class="text-xs font-bold cs-text truncate flex-1">Bài ${escapeHtml(l.number)}: ${escapeHtml(l.title)}</span>
                            </button>
                            ${isAct ? `
                                <div class="pl-6 pr-2 py-1.5 space-y-1 border-t cs-divider" style="background:var(--cs-surface-2);">
                                    ${stepItems.map(st => {
                                        const isStAct = (st.step === currentStep);
                                        const stDone = isPythonStepDone(lid, st.step);
                                        const chkCls = stDone ? 'cs-chk-done' : (isStAct ? 'cs-chk-active' : 'cs-chk-idle');
                                        const chkLbl = stDone ? '✓' : st.step;
                                        return `
                                            <button type="button" onclick="switchLearnerStep(${st.step})"
                                                class="cs-rail-item ${isStAct ? 'is-active' : ''} w-full px-2.5 py-2 rounded-lg text-left flex items-center gap-2 cursor-pointer">
                                                <span class="cs-chk ${chkCls}" style="${!isStAct && !stDone ? 'border:1.5px solid var(--cs-border-strong);color:var(--cs-muted);' : ''}">${chkLbl}</span>
                                                <span class="text-xs font-bold ${isStAct ? 'cs-accent' : 'cs-body'} truncate">${st.icon} ${st.label}</span>
                                            </button>
                                        `;
                                    }).join('')}
                                </div>
                            ` : ''}
                        </div>
                    `;
                });

                html += `</div></div>`;
            });
            container.innerHTML = html;
        }

        function handleSelectLesson(lid) {
            const unlocked = getEffectiveUnlockedLessons();
            if (!IS_TEACHER_AUTH && !unlocked.includes(lid)) {
                const prevReq = getLessonPassScore(lid - 1);
                Swal.fire({
                    icon: 'info',
                    title: `Bài ${String(lid).padStart(2, '0')} đang khóa`,
                    text: `Em cần đạt từ ${prevReq}/10 điểm ở Bài kiểm tra kết thúc Bài ${String(lid - 1).padStart(2, '0')} để mở khóa bài học này!`,
                    background: '#0f172a',
                    color: '#fff'
                });
                return;
            }
            scrollToCourseTop(true);
            switchLesson(lid);
        }

        // ============================================================
        // TẢI TIẾN ĐỘ & CHUYỂN BÀI HỌC
        // ============================================================
        async function loadStudentProgress() {
            try {
                const res = await fetch(`${BASE_API_URL}?action=get_progress`);
                const data = await res.json();
                if (data && data.success) {
                    studentProgressCache = data;
                }
            } catch (e) {}
            renderSidebarLessons();
            updateExamStatusUI();
            if (currentView === 'learn' && !HAS_EXPLICIT_STEP) {
                const autoStep = getRecommendedStepForLesson(activeLessonId);
                if (autoStep !== currentStep) {
                    switchLearnerStep(autoStep, false);
                }
            }
            renderStepCompletionBars();
            renderCourseHomeModules();
            renderHomeChapterBars();
            updateHomeHeroSummary();
        }

        // ============================================================
        // COURSERA 2-CHẾ ĐỘ (HOME <-> LEARNER) & STEPPER 4 CHẶNG
        // ============================================================
        function getLessonProgressInfo(lid) {
            const progMap = studentProgressCache?.progress || {};
            const unlocked = getEffectiveUnlockedLessons();
            const p = progMap[lid] || {};
            const reqPass = getLessonPassScore(lid);
            const examSc = (p.exam_score !== null && typeof p.exam_score !== 'undefined' && p.exam_score !== '') ? parseFloat(p.exam_score) : null;
            const isDone = Boolean(p.is_completed || p.is_passed || (examSc !== null && examSc >= reqPass));
            const isUnlocked = IS_TEACHER_AUTH || unlocked.includes(Number(lid)) || Boolean(p.is_unlocked);
            return { isDone, isUnlocked, examSc, reqPass };
        }

        function setHomeFilter(f) {
            homeFilter = f;
            document.querySelectorAll('.home-filter-btn').forEach(btn => {
                btn.classList.toggle('is-active', btn.dataset.filter === f);
            });
            renderCourseHomeModules();
        }

        function toggleChapterAccordion(chIdx) {
            expandedHomeModules[chIdx] = !expandedHomeModules[chIdx];
            renderCourseHomeModules();
        }

        function updateHomeHeroSummary() {
            const ids = Object.keys(ALL_LESSONS).map(Number).sort((a, b) => a - b);
            let doneCount = 0;
            let examSum = 0;
            let examCnt = 0;
            let rec = ids[0] || 1;
            let foundRec = false;

            ids.forEach(lid => {
                const info = getLessonProgressInfo(lid);
                if (info.isDone) doneCount++;
                if (info.examSc !== null) { examSum += info.examSc; examCnt++; }
                if (!foundRec && info.isUnlocked && !info.isDone) {
                    rec = lid;
                    foundRec = true;
                }
                if (!foundRec && info.isUnlocked) rec = lid;
            });
            recommendedLessonId = rec;

            const pct = TOTAL_LESSONS > 0 ? Math.round((doneCount / TOTAL_LESSONS) * 100) : 0;
            const ring = document.getElementById('heroProgressCircle');
            const pctTxt = document.getElementById('heroPercentText');
            const doneEl = document.getElementById('heroLessonsDone');
            const avgEl = document.getElementById('heroAvgExam');
            const cpEl = document.getElementById('heroCheckpoint');

            if (ring) ring.style.strokeDashoffset = (263.89 - (pct / 100) * 263.89).toFixed(2);
            if (pctTxt) pctTxt.textContent = `${pct}%`;
            if (doneEl) doneEl.textContent = `${doneCount}/${TOTAL_LESSONS}`;
            if (avgEl) avgEl.textContent = examCnt > 0 ? `${(examSum / examCnt).toFixed(2)}đ` : '--';
            if (cpEl) cpEl.textContent = `${studentProgressCache?.total_checkpoint || (doneCount * 10)}/${TOTAL_LESSONS * 10}`;

            const recL = ALL_LESSONS[rec];
            if (recL) {
                const recStep = getRecommendedStepForLesson(rec);
                const tEl = document.getElementById('homeResumeLessonTitle');
                const lEl = document.getElementById('homeResumeLabel');
                const sEl = document.getElementById('homeResumeStepText');
                const bEl = document.getElementById('btnResumeCourseText');
                if (tEl) tEl.textContent = `Bài ${recL.number}: ${recL.title}`;
                if (lEl) lEl.textContent = IS_TEACHER_AUTH
                    ? ((doneCount > 0 || recStep > 1) ? 'Tiếp tục lộ trình giảng dạy' : 'Bắt đầu lộ trình giảng dạy')
                    : ((doneCount > 0 || recStep > 1) ? 'Tiếp tục lộ trình học' : 'Bắt đầu lộ trình học');
                if (bEl) bEl.textContent = IS_TEACHER_AUTH ? 'Vào dạy ngay' : 'Vào học ngay';
                if (sEl) {
                    const mRec = getLessonStepMap(rec);
                    const stepDoneArr = [mRec.theory, mRec.examples, mRec.practice, mRec.quiz, mRec.homework];
                    const dashes = stepDoneArr.map((done, idx) => {
                        const isCur = (idx + 1) === recStep && !done;
                        const bg = done ? 'var(--cs-green)' : (isCur ? 'var(--cs-accent-solid)' : 'var(--cs-border-strong)');
                        return `<span class="inline-block w-4 h-1 rounded-full" style="background:${bg};"></span>`;
                    }).join('');
                    const stepLbl = PYTHON_STEP_BREADCRUMBS[recStep] || '📘 Lý thuyết & Pyodide';
                    sEl.innerHTML = `<span class="inline-flex flex-wrap items-center gap-2"><span>Chặng ${recStep}/5: ${escapeHtml(stepLbl)} • ${escapeHtml(recL.category)} • Đạt ≥ ${getLessonPassScore(rec)}đ</span><span class="inline-flex items-center gap-1">${dashes}</span></span>`;
                }
            }
        }

        function renderCourseHomeModules() {
            const container = document.getElementById('homeModulesContainer');
            if (!container) return;
            const query = (document.getElementById('courseSearchInput')?.value || '').trim().toLowerCase();

            let html = '';
            CHAPTERS_META.forEach(ch => {
                let doneCount = 0;
                const matching = [];
                ch.lesson_ids.forEach(lid => {
                    const l = ALL_LESSONS[lid];
                    if (!l) return;
                    const st = getLessonProgressInfo(lid);
                    if (st.isDone) doneCount++;
                    if (homeFilter === 'done' && !st.isDone) return;
                    if (homeFilter === 'unlocked' && (!st.isUnlocked || st.isDone)) return;
                    if (homeFilter === 'locked' && st.isUnlocked) return;
                    if (query) {
                        const hay = `${lid} ${l.number} ${l.title} ${l.subtitle || ''} ${l.category || ''}`.toLowerCase();
                        if (!hay.includes(query)) return;
                    }
                    matching.push({ l, st });
                });

                if ((query || homeFilter !== 'all') && matching.length === 0) return;

                const pct = Math.round((doneCount / ch.lesson_ids.length) * 100);
                const isExpanded = !!expandedHomeModules[ch.index] || !!query || homeFilter !== 'all';

                html += `
                    <div class="cs-card rounded-2xl overflow-hidden">
                        <button type="button" onclick="toggleChapterAccordion(${ch.index})" class="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-sky-500/5 transition cursor-pointer">
                            <div class="min-w-0 flex-1 space-y-2">
                                <div class="flex items-center gap-2 flex-wrap">
                                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold uppercase" style="background:var(--cs-accent-soft);color:var(--cs-accent);">
                                        MODULE ${ch.index}
                                    </span>
                                    <span class="text-xs font-mono cs-muted">${doneCount}/${ch.lesson_ids.length} bài hoàn thành (${pct}%)</span>
                                </div>
                                <h3 class="text-sm sm:text-base font-extrabold cs-text leading-snug uppercase">${escapeHtml(ch.title)}</h3>
                                <div class="w-full max-w-md h-1.5 rounded-full overflow-hidden" style="background:var(--cs-border);">
                                    <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%;background:${pct === 100 ? 'var(--cs-green)' : 'var(--cs-accent-solid)'};"></div>
                                </div>
                            </div>
                            <span class="cs-btn-outline w-8 h-8 rounded-xl flex items-center justify-center text-xs shrink-0">${isExpanded ? '▴' : '▾'}</span>
                        </button>
                        <div class="${isExpanded ? '' : 'hidden'} border-t cs-divider divide-y cs-divider">
                            ${matching.map(({ l, st }) => {
                                let chkClass = 'cs-chk cs-chk-locked';
                                let chkText = '🔒';
                                let pill = `<span class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold cs-card-soft cs-muted">🔒 Khóa</span>`;
                                if (st.isDone) {
                                    chkClass = 'cs-chk cs-chk-done';
                                    chkText = '✓';
                                    pill = `<span class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold" style="background:var(--cs-green-soft);color:var(--cs-green);">✓ Đạt ${st.examSc !== null ? st.examSc.toFixed(1) + 'đ' : ''}</span>`;
                                } else if (st.isUnlocked) {
                                    chkClass = 'cs-chk cs-chk-active';
                                    chkText = l.number;
                                    pill = `<span class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold" style="background:var(--cs-accent-soft);color:var(--cs-accent);">● Đang mở</span>`;
                                }
                                return `
                                    <div onclick="openLearnerLesson(${l.id})" class="p-3.5 sm:px-5 flex items-center justify-between gap-3 transition ${st.isUnlocked ? 'hover:bg-sky-500/5 cursor-pointer' : 'opacity-65 cursor-not-allowed'}">
                                        <div class="flex items-start gap-3 min-w-0 flex-1">
                                            <span class="${chkClass} mt-0.5">${chkText}</span>
                                            <div class="min-w-0 flex-1">
                                                <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
                                                    <span class="text-xs font-mono font-bold cs-muted">BÀI ${escapeHtml(l.number)}</span>
                                                    ${INIT_TRIAL_IDS.includes(Number(l.id)) ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide shrink-0" style="background:rgba(16,185,129,0.16);color:#10b981;border:1px solid rgba(16,185,129,0.38);">🎁 HỌC THỬ MIỄN PHÍ</span>` : ''}
                                                    ${pill}
                                                </div>
                                                <div class="text-sm font-bold cs-text truncate">${escapeHtml(l.title)}</div>
                                                <div class="text-xs cs-muted line-clamp-1 mt-0.5">${escapeHtml(l.subtitle || '')}</div>
                                                <div class="flex flex-nowrap items-center gap-2 mt-1.5 text-[11px] font-mono cs-muted overflow-x-auto">
                                                    <span class="whitespace-nowrap shrink-0">💻 5 bài thực hành</span>
                                                    <span class="shrink-0">•</span>
                                                    <span class="whitespace-nowrap shrink-0">📝 Kiểm tra (≥ ${st.reqPass}đ)</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="flex flex-nowrap items-center gap-2 shrink-0 justify-end">
                                            ${st.isUnlocked
                                                ? `<span class="hidden sm:inline-flex cs-btn-outline px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0">${IS_TEACHER_AUTH ? 'Vào dạy ngay →' : 'Vào học ngay →'}</span>`
                                                : `<button type="button" data-enroll-course="Lập trình Python Cơ bản" data-enroll-title="${escapeHtml(l.title || '')}" onclick="event.stopPropagation(); if(window.openCourseEnrollModal) openCourseEnrollModal(this.dataset.enrollCourse, this.dataset.enrollTitle);" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40 cursor-pointer whitespace-nowrap shrink-0 transition">Đăng ký khóa học</button>`}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            });

            if (!html) {
                html = `<div class="cs-card rounded-2xl p-8 text-center cs-muted text-sm">Không tìm thấy bài học phù hợp bộ lọc hiện tại.</div>`;
            }
            container.innerHTML = html;
        }

        function renderHomeChapterBars() {
            const el = document.getElementById('homeChapterBars');
            if (!el) return;
            el.innerHTML = CHAPTERS_META.map(ch => {
                let done = 0;
                ch.lesson_ids.forEach(id => { if (getLessonProgressInfo(id).isDone) done++; });
                const total = ch.lesson_ids.length;
                const pct = Math.round((done / total) * 100);
                return `
                    <div class="space-y-1">
                        <div class="flex items-center justify-between text-xs gap-2">
                            <span class="font-bold cs-text truncate">Chương ${ch.index} (${total} bài)</span>
                            <span class="font-mono font-bold cs-muted shrink-0">${done}/${total}</span>
                        </div>
                        <div class="h-2 rounded-full overflow-hidden" style="background:var(--cs-border);">
                            <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%;background:${pct === 100 ? 'var(--cs-green)' : 'var(--cs-accent-solid)'};"></div>
                        </div>
                    </div>
                `;
            }).join('');
        }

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

        function showCourseHome() {
            currentView = 'home';
            document.getElementById('viewLearner')?.classList.add('hidden');
            document.getElementById('viewCourseHome')?.classList.remove('hidden');
            closeLearnerSidebarMobile();
            updateHomeHeroSummary();
            renderCourseHomeModules();
            renderHomeChapterBars();
            try { history.replaceState(null, '', 'hoc_python'); } catch (e) {}
            scrollToCourseTop(true);
        }

        function getRecommendedStepForLesson(lid) {
            const m = getLessonStepMap(lid);
            if (!m.theory) return 1;
            if (!m.examples) return 2;
            if (!m.practice) return 3;
            if (!m.quiz) return 4;
            if (!m.homework) return 5;
            const last = parseInt(studentProgressCache?.progress?.[lid]?.steps?.last_step || 0, 10);
            return (last >= 1 && last <= 5) ? last : 4;
        }

        function resumePythonCourse() {
            const targetLid = recommendedLessonId || 1;
            openLearnerLesson(targetLid, getRecommendedStepForLesson(targetLid));
        }

        async function openLearnerLesson(lessonId, step = null, pushUrl = true) {
            const lid = parseInt(lessonId, 10) || 1;
            const info = getLessonProgressInfo(lid);
            if (!IS_TEACHER_AUTH && !info.isUnlocked) {
                const prevReq = getLessonPassScore(lid - 1);
                Swal.fire({
                    icon: 'info',
                    title: `Bài ${String(lid).padStart(2, '0')} đang khóa`,
                    text: `Em cần đạt từ ${prevReq}/10 điểm ở Bài kiểm tra kết thúc Bài ${String(lid - 1).padStart(2, '0')} để mở khóa bài học này!`,
                    background: '#0f172a',
                    color: '#fff'
                });
                return;
            }
            currentView = 'learn';
            document.getElementById('viewCourseHome')?.classList.add('hidden');
            document.getElementById('viewLearner')?.classList.remove('hidden');
            closeLearnerSidebarMobile();

            await switchLesson(lid);
            const targetStep = (step !== null && step !== undefined) ? step : getRecommendedStepForLesson(lid);
            switchLearnerStep(targetStep, false);

            if (pushUrl) {
                try { history.replaceState(null, '', `hoc_python?bai=${lid}&step=${currentStep}`); } catch (e) {}
            }
            scrollToCourseTop(true);
        }

        const PYTHON_STEP_BREADCRUMBS = {
            1: '📘 Lý thuyết & Pyodide',
            2: '🧩 Code mẫu',
            3: '💻 Bài thực hành',
            4: '📝 Kiểm tra',
            5: '🏠 BTVN'
        };

        function updateLearnerBreadcrumb() {
            const l = ALL_LESSONS[activeLessonId];
            const bcEl = document.getElementById('learnerBreadcrumb');
            if (bcEl && l) {
                bcEl.textContent = `${l.category || 'CHƯƠNG 1'} › Bài ${l.number} › ${PYTHON_STEP_BREADCRUMBS[currentStep] || ''}`;
            }
        }

        async function pushPythonExamToBank(isHw) {
            const l = ALL_LESSONS[activeLessonId] || {};
            if (window.TsVatlyTeacherExamTools) {
                return window.TsVatlyTeacherExamTools.pushExamToBank({
                    lid: activeLessonId,
                    isHw: !!isHw,
                    defaultDuration: isHw ? 30 : 45,
                    apiUrl: BASE_API_URL,
                    baseUrl: __TSD_hoc_python[20],
                    meta: { number: l.number || activeLessonId, title: l.title || '' },
                    gradeLabel: 'Python Cơ bản'
                });
            }
            const defTitle = `${isHw ? 'BTVN Trắc nghiệm' : 'Đề kiểm tra'} — Bài ${l.number || activeLessonId}: ${l.title || ''} (Python)`.trim();
            const ask = await Swal.fire({
                title: '📥 Lưu vào Kho đề thi',
                input: 'text',
                inputLabel: 'Tên đề thi trong Kho đề:',
                inputValue: defTitle,
                showCancelButton: true,
                confirmButtonText: '📥 Lưu vào kho đề',
                cancelButtonText: 'Hủy',
                confirmButtonColor: '#059669',
                background: '#0f172a',
                color: '#fff'
            });
            if (!ask.isConfirmed) return;
            const fd = new FormData();
            fd.append('action', 'push_exam_to_bank');
            fd.append('lesson_id', String(activeLessonId));
            fd.append('exam_kind', isHw ? 'homework' : 'quiz');
            fd.append('custom_title', (ask.value || defTitle).trim());
            try {
                const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
                const d = await res.json();
                if (d.success) {
                    const go = await Swal.fire({
                        icon: 'success',
                        title: 'Đã lưu vào Kho đề!',
                        text: d.message,
                        showCancelButton: true,
                        confirmButtonText: 'Mở Kho đề & Giao bài →',
                        cancelButtonText: 'Ở lại trang học',
                        confirmButtonColor: '#0284c7',
                        background: '#0f172a',
                        color: '#fff'
                    });
                    if (go.isConfirmed && d.redirect_url) window.open(d.redirect_url, '_blank');
                } else {
                    Swal.fire({ icon: 'error', title: 'Lỗi', text: d.message || 'Không lưu được đề vào Kho.', background: '#0f172a', color: '#fff' });
                }
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi kết nối', background: '#0f172a', color: '#fff' });
            }
        }

        async function saveCurrentPassScore() {
            const inp = document.getElementById('teacherPassScoreInput');
            if (!inp) return;
            const fd = new FormData();
            fd.append('action', 'save_pass_score');
            fd.append('lesson_id', activeLessonId);
            fd.append('pass_score', inp.value);
            try {
                const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
                const data = await res.json();
                if (data.success) {
                    if (data.pass_scores) studentProgressCache.pass_scores = data.pass_scores;
                    const reqP = getLessonPassScore(activeLessonId);
                    const sub = document.getElementById('stepExamSubLabel');
                    if (sub) sub.textContent = `Đạt ≥ ${reqP}đ`;
                    updateExamStatusUI();
                    Swal.fire({ icon: 'success', title: 'Đã lưu điểm chuẩn', text: data.message, timer: 1800, showConfirmButton: false, background: '#0f172a', color: '#fff' });
                } else {
                    Swal.fire({ icon: 'error', title: 'Lỗi', text: data.message || 'Không lưu được điểm chuẩn', background: '#0f172a', color: '#fff' });
                }
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi kết nối', background: '#0f172a', color: '#fff' });
            }
        }

        function getLessonStepMap(lid) {
            const p = studentProgressCache?.progress?.[lid] || {};
            const st = (p.steps && typeof p.steps === 'object') ? p.steps : {};
            return {
                theory: Boolean(st.theory),
                examples: Boolean(st.examples),
                practice: Boolean(st.practice),
                quiz: Boolean(st.quiz || p.is_passed || p.is_completed),
                homework: Boolean(st.homework || p.homework_submitted_at)
            };
        }

        function isPythonStepDone(lid, stepNum) {
            const m = getLessonStepMap(lid);
            if (stepNum === 1) return m.theory;
            if (stepNum === 2) return m.examples;
            if (stepNum === 3) return m.practice;
            if (stepNum === 4) return m.quiz;
            if (stepNum === 5) return m.homework;
            return false;
        }

        function renderStepCompletionBars() {
            const m = getLessonStepMap(activeLessonId);
            [1, 2, 3, 4, 5].forEach(idx => {
                const btn = document.getElementById(`stepBtn_${idx}`);
                if (!btn) return;
                const chk = btn.querySelector('.cs-chk');
                if (!chk) return;
                const done = isPythonStepDone(activeLessonId, idx);
                chk.className = `cs-chk ${done ? 'cs-chk-done' : 'cs-chk-active'}`;
                chk.textContent = done ? '✓' : String(idx);
            });

            const bar1 = document.getElementById('step1CompleteBar');
            if (bar1) {
                bar1.innerHTML = `
                    <div class="text-xs sm:text-sm cs-body">
                        ${m.theory
                            ? '<strong style="color:var(--cs-green);">✓ Bạn đã hoàn thành chặng Lý thuyết &amp; Pyodide.</strong> Tiếp tục sang Chặng 2 nhé!'
                            : 'Sau khi đọc xong lý thuyết trọng tâm &amp; chạy thử ví dụ Pyodide, bấm nút bên cạnh để sang chặng tiếp theo.'}
                    </div>
                    <button type="button" onclick="markPythonStepDoneAndContinue('theory', 2)" class="${m.theory ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
                        <span></span> <span>${m.theory ? 'Sang Chặng 2: Code mẫu →' : 'Đánh dấu đã học xong & Tiếp tục →'}</span>
                    </button>
                `;
            }

            const bar2 = document.getElementById('step2CompleteBar');
            if (bar2) {
                bar2.innerHTML = `
                    <div class="text-xs sm:text-sm cs-body">
                        ${m.examples
                            ? '<strong style="color:var(--cs-green);">✓ Bạn đã hoàn thành chặng Code mẫu.</strong> Tiếp tục sang Chặng 3: Bài thực hành nhé!'
                            : 'Đã xem và chạy thử các ví dụ Code mẫu? Bấm nút bên cạnh để sang Chặng 3: Bài thực hành.'}
                    </div>
                    <button type="button" onclick="markPythonStepDoneAndContinue('examples', 3)" class="${m.examples ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
                        <span></span> <span>${m.examples ? 'Sang Chặng 3: Bài thực hành →' : 'Đánh dấu đã học xong & Tiếp tục →'}</span>
                    </button>
                `;
            }

            const bar3 = document.getElementById('step3CompleteBar');
            if (bar3) {
                bar3.innerHTML = `
                    <div class="text-xs sm:text-sm cs-body">
                        ${m.practice
                            ? '<strong style="color:var(--cs-green);">✓ Bạn đã hoàn thành chặng Bài thực hành.</strong> Sẵn sàng vào Chặng 4: Kiểm tra!'
                            : 'Hoàn thành các bài tập thực hành 5 mức độ? Đánh dấu xong để chuyển sang Chặng 4: Kiểm tra.'}
                    </div>
                    <button type="button" onclick="markPythonStepDoneAndContinue('practice', 4)" class="${m.practice ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
                        <span></span> <span>${m.practice ? 'Sang Chặng 4: Kiểm tra →' : 'Đánh dấu đã học xong & Tiếp tục →'}</span>
                    </button>
                `;
            }

            const bar5 = document.getElementById('step5CompleteBar');
            if (bar5) {
                bar5.innerHTML = `
                    <div class="text-xs sm:text-sm cs-body">
                        ${m.homework
                            ? '<strong style="color:var(--cs-green);">✓ Bạn đã hoàn thành BTVN mở rộng của bài học này.</strong>'
                            : 'Hoàn thành bài tập về nhà mở rộng? Đánh dấu hoàn thành chặng để lưu tiến độ bài học.'}
                    </div>
                    <button type="button" onclick="markPythonStepDoneAndContinue('homework', 0)" class="${m.homework ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
                        <span></span> <span>${m.homework ? 'Đã hoàn thành BTVN ' : 'Đánh dấu hoàn thành BTVN'}</span>
                    </button>
                `;
            }
        }

        async function markPythonStepDoneAndContinue(stepKey, nextStepNum) {
            const fd = new FormData();
            fd.append('action', 'save_step_progress');
            fd.append('lesson_id', String(activeLessonId));
            fd.append('step', stepKey);
            fd.append('completed', '1');
            fd.append('next_step', String(nextStepNum || 0));
            let data = null;
            try {
                const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
                data = await res.json();
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi kết nối', text: 'Không thể lưu tiến trình chặng học.', background: '#0f172a', color: '#fff' });
                return;
            }
            if (data && data.success) {
                if (!studentProgressCache) studentProgressCache = {};
                if (!studentProgressCache.progress) studentProgressCache.progress = {};
                if (!studentProgressCache.progress[activeLessonId]) studentProgressCache.progress[activeLessonId] = {};
                studentProgressCache.progress[activeLessonId].steps = data.steps || { [stepKey]: true };
                renderStepCompletionBars();
                renderSidebarLessons();
                updateHomeHeroSummary();
                if (nextStepNum >= 1 && nextStepNum <= 5) {
                    switchLearnerStep(nextStepNum);
                    scrollToCourseTop(true);
                }
            } else {
                Swal.fire({ icon: 'error', title: 'Không lưu được tiến độ', text: data?.message || 'Vui lòng thử lại.', background: '#0f172a', color: '#fff' });
            }
        }

        function switchLearnerStep(step, updateUrl = true) {
            const s = Math.max(1, Math.min(5, parseInt(step, 10) || 1));
            currentStep = s;
            if (!isPresentationActive) {
                [1, 2, 3, 4, 5].forEach(idx => {
                    const sec = document.getElementById(`python-section-${idx}`);
                    const btn = document.getElementById(`stepBtn_${idx}`);
                    if (sec) sec.classList.toggle('hidden', idx !== s);
                    if (btn) btn.classList.toggle('is-active', idx === s);
                });
                closeLearnerSidebarMobile();
                scrollToCourseTop(true);
            }
            updateLearnerBreadcrumb();
            renderStepCompletionBars();
            renderSidebarLessons();
            if (s === 1 || s === 2) {
                setTimeout(() => {
                    Object.values(inlineAceInstances).forEach(ed => { try { ed.resize(); } catch (e) {} });
                    if (!isPresentationActive) scrollToCourseTop(true);
                }, 60);
            } else if (s === 3) {
                setTimeout(() => {
                    if (practiceAceEditor) try { practiceAceEditor.resize(); } catch (e) {}
                    if (!isPresentationActive) scrollToCourseTop(true);
                }, 60);
            } else if (s === 5) {
                setTimeout(() => {
                    initHwEditorSafely();
                    if (hwAceEditor) try { hwAceEditor.resize(); } catch (e) {}
                    if (!isPresentationActive) scrollToCourseTop(true);
                }, 60);
            }
            retypeMathJax(document.getElementById(`python-section-${s}`));
            if (updateUrl && currentView === 'learn') {
                try { history.replaceState(null, '', `hoc_python?bai=${activeLessonId}&step=${currentStep}`); } catch (e) {}
            }
        }

        function navigateRelativeStep(delta) {
            const nextStep = currentStep + delta;
            if (nextStep >= 1 && nextStep <= 5) {
                switchLearnerStep(nextStep);
            } else if (delta > 0 && ALL_LESSONS[activeLessonId + 1]) {
                openLearnerLesson(activeLessonId + 1, 1);
            } else if (delta < 0 && ALL_LESSONS[activeLessonId - 1]) {
                openLearnerLesson(activeLessonId - 1, 5);
            }
        }

        function toggleLearnerSidebar() {
            const sb = document.getElementById('courseSidebar');
            const bd = document.getElementById('learnerDrawerBackdrop');
            if (!sb) return;
            if (window.innerWidth < 1024) {
                const open = sb.classList.toggle('is-open');
                if (bd) bd.classList.toggle('hidden', !open);
            } else {
                sb.classList.toggle('is-collapsed');
            }
        }

        function closeLearnerSidebarMobile() {
            const sb = document.getElementById('courseSidebar');
            const bd = document.getElementById('learnerDrawerBackdrop');
            if (sb) sb.classList.remove('is-open');
            if (bd) bd.classList.add('hidden');
        }

        async function switchLesson(lessonId) {
            const lid = parseInt(lessonId, 10);
            if (!ALL_LESSONS[lid]) return;
            if (window.TSGuestTrial && !window.TSGuestTrial.checkAndTrack('python', lid, '/teenschools-preview/hoc_python.html?bai=' + lid)) {
                return;
            }
            activeLessonId = lid;
            activeExerciseIdx = 1;
            activeHwTab = 1;
            localStorage.setItem('ts_python_current_lesson', String(lid));

            const l = ALL_LESSONS[lid];
            document.getElementById('lessonCategoryBadge').textContent = l.category || 'PYTHON CƠ BẢN';
            const numTag = document.getElementById('lessonNumTag');
            if (numTag) numTag.textContent = `BÀI ${l.number} / ${TOTAL_LESSONS}`;
            document.getElementById('lessonSgkRefBadge').textContent = l.sgk_ref || 'Khóa Python Cơ bản';
            document.getElementById('lessonXpBadge').textContent = `+${l.xp || 60} XP`;
            document.getElementById('lessonMainTitle').textContent = `Bài ${l.number}: ${l.title}`;
            document.getElementById('lessonSubTitle').textContent = l.subtitle || l.summary || '';
            const reqPass = getLessonPassScore(lid);
            const passInp = document.getElementById('teacherPassScoreInput');
            const examSub = document.getElementById('stepExamSubLabel');
            if (passInp) passInp.value = reqPass;
            if (examSub) examSub.textContent = `Đạt ≥ ${reqPass}đ`;
            updateLearnerBreadcrumb();

            // Mục tiêu bài học
            const obj = l.objectives || {};
            document.getElementById('lessonObjectivesBody').innerHTML = `
                <div><strong class="text-white block mb-1.5">Kiến thức</strong><ul class="list-disc pl-4 space-y-1">${(obj.knowledge || []).map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul></div>
                <div><strong class="text-white block mb-1.5">Kĩ năng</strong><ul class="list-disc pl-4 space-y-1">${(obj.skills || []).map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul></div>
                <div><strong class="text-white block mb-1.5">Phẩm chất &amp; Tư duy</strong><ul class="list-disc pl-4 space-y-1">${(obj.attitude || []).map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul></div>
            `;

            // Đồng bộ dropdown chương & sidebar
            renderSidebarLessons();
            renderTheorySections(l);
            renderCodeSamples(l);
            renderPracticeTabs(l);
            retypeMathJax([document.getElementById('lessonObjectivesBody'), document.getElementById('theorySectionsContainer'), document.getElementById('codeSamplesContainer')]);
            await loadMySubmissions(lid);
            switchPracticeExercise(1);
            switchHwEssayTab(1);
            updateExamStatusUI();
            updatePrevNextButtons();
            if (typeof window.paUpdateStaticAdminBadges === 'function') window.paUpdateStaticAdminBadges();
            updatePresentationHeader();
            retypeMathJax(document.getElementById('lessonMainContainer'));
            window.__tsLessonRenderedId = lid;

            const sb = document.getElementById('courseSidebar');
            if (sb && window.innerWidth < 1024) closeLearnerSidebarMobile();
            if (currentView === 'learn' && !isPresentationActive) {
                switchLearnerStep(currentStep, false);
            }
        }

        function updatePrevNextButtons() {
            const prevBtn = document.getElementById('btnPrevLesson');
            const nextBtn = document.getElementById('btnNextLesson');
            const prevL = ALL_LESSONS[activeLessonId - 1];
            const nextL = ALL_LESSONS[activeLessonId + 1];
            if (prevBtn) {
                prevBtn.disabled = !prevL;
                prevBtn.classList.toggle('opacity-40', !prevL);
                document.getElementById('btnPrevLessonTitle').textContent = prevL ? `Bài ${prevL.number}: ${prevL.title}` : 'Bài đầu tiên';
            }
            if (nextBtn) {
                nextBtn.disabled = !nextL;
                nextBtn.classList.toggle('opacity-40', !nextL);
                document.getElementById('btnNextLessonTitle').textContent = nextL ? `Bài ${nextL.number}: ${nextL.title}` : 'Bài cuối khóa';
            }
        }
        function goToPrevLesson() { if (ALL_LESSONS[activeLessonId - 1]) handleSelectLesson(activeLessonId - 1); }
        function goToNextLesson() { if (ALL_LESSONS[activeLessonId + 1]) handleSelectLesson(activeLessonId + 1); }

        // ============================================================
        // PHẦN I: RENDER LÝ THUYẾT + PYODIDE INLINE CÓ STDIN
        // ============================================================
        function renderTheorySections(l) {
            Object.values(inlineAceInstances).forEach(ed => { try { ed.destroy(); } catch (e) {} });
            inlineAceInstances = {};
            const container = document.getElementById('theorySectionsContainer');
            const secs = l.theory_sections || [];

            container.innerHTML = secs.map((sec, sIdx) => {
                const hasCode = Boolean(sec.code_sample && String(sec.code_sample).trim() !== '');
                const usesInput = hasCode && (String(sec.code_sample).includes('input(') || Boolean(sec.sample_stdin));
                const adminBtn = IS_ADMIN
                    ? `<button type="button" onclick="openPythonAdminEditor('theory', ${sIdx})" class="py-admin-edit-btn ${window.paIsCustomized && window.paIsCustomized('theory', sIdx) ? 'is-customized' : ''}">Sửa mục ${sIdx + 1}</button>`
                    : '';

                return `
                    <section class="space-y-3.5" data-theory-idx="${sIdx}">
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                            <h3 class="text-lg sm:text-xl font-extrabold text-white border-l-[3px] border-sky-400 pl-3 leading-snug">${escapeHtml(sec.heading || '')}</h3>
                            ${adminBtn}
                        </div>
                        <div class="space-y-3 text-slate-200">${String(sec.content || '').replace(/(assets\/images\/python\/hinh_py_b\d+\.svg)(?!\?)/g, '$1?v=3')}</div>
                        ${hasCode ? `
                            <div class="mt-4 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                                <div class="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-sm">
                                    <span class="font-mono font-semibold text-slate-300">Ví dụ minh họa chạy trực tiếp</span>
                                    <div class="flex items-center gap-2 pres-hide-in-presentation">
                                        <button type="button" onclick="runInlineCode('theory', ${sIdx})" class="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs sm:text-sm cursor-pointer">Chạy thử</button>
                                        <button type="button" onclick="openInlineCodeInIde('theoryAce_${sIdx}')" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs sm:text-sm cursor-pointer">Mở IDE →</button>
                                    </div>
                                </div>
                                <div id="theoryAce_${sIdx}" class="w-full" style="height: 195px;"></div>
                                ${usesInput ? `
                                    <div class="px-4 py-2.5 bg-slate-900/60 border-t border-slate-800 pres-hide-in-presentation">
                                        <label class="text-xs font-mono text-slate-400 font-semibold block mb-1">Dữ liệu vào mẫu (stdin):</label>
                                        <textarea id="theoryStdin_${sIdx}" rows="2" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-sm font-mono text-slate-100">${escapeHtml(sec.sample_stdin || '')}</textarea>
                                    </div>
                                ` : ''}
                                <div id="theoryOut_${sIdx}" class="px-4 py-3 bg-[#040710] border-t border-slate-800 text-sm font-mono text-slate-300 whitespace-pre-wrap">${sec.sample_output ? 'Output mẫu:\n' + escapeHtml(sec.sample_output) : 'Nhấn "▶ Chạy thử" để xem kết quả.'}</div>
                            </div>
                        ` : ''}
                    </section>`;
            }).join('') + '<div id="tsQuickCheck" class="pres-hide-in-presentation"></div>';
            window.TSQuickCheck.mount(document.getElementById('tsQuickCheck'), {
                course: 'python',
                lessonId: l.id,
                section: (i) => container.querySelector(`[data-theory-idx="${i}"]`),
                typeset: retypeMathJax
            });

            secs.forEach((sec, sIdx) => {
                if (sec.code_sample && String(sec.code_sample).trim() !== '') {
                    initAceViewer(`theoryAce_${sIdx}`, sec.code_sample, false);
                }
            });
        }

        function initAceViewer(domId, code, readOnly = false) {
            const el = document.getElementById(domId);
            if (!el || typeof ace === 'undefined') return;
            const ed = ace.edit(domId);
            ed.setTheme('ace/theme/one_dark');
            ed.session.setMode('ace/mode/python');
            ed.setOptions({ fontSize: '15px', showPrintMargin: false, readOnly: readOnly, wrap: true });
            ed.setValue(String(code || ''), -1);
            inlineAceInstances[domId] = ed;
        }

        async function runInlineCode(kind, idx) {
            const aceId = kind === 'theory' ? `theoryAce_${idx}` : `sampleAce_${idx}`;
            const stdinId = kind === 'theory' ? `theoryStdin_${idx}` : `sampleStdin_${idx}`;
            const outId = kind === 'theory' ? `theoryOut_${idx}` : `sampleOut_${idx}`;
            const ed = inlineAceInstances[aceId];
            const outEl = document.getElementById(outId);
            if (!ed || !outEl) return;
            const stdinVal = document.getElementById(stdinId)?.value || '';
            outEl.className = 'px-3.5 py-2.5 bg-[#040710] border-t border-slate-800 text-xs font-mono text-sky-300 whitespace-pre-wrap';
            outEl.textContent = '⏳ Đang chạy Python trên trình duyệt...';
            try {
                const res = await executePythonWithStdin(ed.getValue(), stdinVal);
                if (res.ok) {
                    outEl.className = 'px-3.5 py-2.5 bg-[#040710] border-t border-slate-800 text-xs font-mono text-emerald-300 whitespace-pre-wrap';
                    outEl.textContent = '✅ Kết quả chạy:\n' + (res.stdout || '(Không có dữ liệu in ra màn hình)');
                } else {
                    outEl.className = 'px-3.5 py-2.5 bg-[#040710] border-t border-slate-800 text-xs font-mono text-rose-400 whitespace-pre-wrap';
                    outEl.textContent = '❌ Lỗi Python:\n' + res.stderr;
                }
            } catch (e) {
                outEl.className = 'px-3.5 py-2.5 bg-[#040710] border-t border-slate-800 text-xs font-mono text-rose-400 whitespace-pre-wrap';
                outEl.textContent = '❌ ' + e.message;
            }
        }

        function openInlineCodeInIde(aceId) {
            const ed = inlineAceInstances[aceId];
            if (ed) sessionStorage.setItem('py_ide_initial_code', ed.getValue());
            window.open(IDE_BASE_URL, '_blank');
        }

        // ============================================================
        // PHẦN II: CODE MẪU & 5 BÀI TẬP THỰC HÀNH + AUTO-JUDGE
        // ============================================================
        function renderCodeSamples(l) {
            const box = document.getElementById('codeSamplesContainer');
            const samples = (l.practice && l.practice.code_samples) || [];
            box.innerHTML = samples.map((sp, idx) => {
                const usesInput = String(sp.code || '').includes('input(') || Boolean(sp.sample_stdin);
                const adminBtn = IS_ADMIN
                    ? `<button type="button" onclick="openPythonAdminEditor('code_sample', ${idx})" class="py-admin-edit-btn">Sửa mẫu</button>`
                    : '';
                return `
                    <div class="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex flex-col">
                        <div class="p-3.5 bg-slate-900/90 border-b border-slate-800 space-y-1">
                            <div class="flex items-center justify-between gap-2">
                                <h4 class="text-sm sm:text-base font-bold text-white">${escapeHtml(sp.title || '')}</h4>
                                <div class="flex items-center gap-1.5">
                                    ${adminBtn}
                                    <button type="button" onclick="runInlineCode('sample', ${idx})" class="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs sm:text-sm cursor-pointer pres-hide-in-presentation">Chạy</button>
                                </div>
                            </div>
                            <p class="text-sm text-slate-400">${escapeHtml(sp.description || '')}</p>
                        </div>
                        <div id="sampleAce_${idx}" class="w-full" style="height: 185px;"></div>
                        ${usesInput ? `
                            <div class="px-3.5 py-2 bg-slate-900/60 border-t border-slate-800 pres-hide-in-presentation">
                                <label class="text-xs font-mono text-slate-400 font-semibold block mb-1">Stdin mẫu:</label>
                                <textarea id="sampleStdin_${idx}" rows="2" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-sm font-mono text-slate-100">${escapeHtml(sp.sample_stdin || '')}</textarea>
                            </div>
                        ` : ''}
                        <div id="sampleOut_${idx}" class="px-3.5 py-2.5 bg-[#040710] border-t border-slate-800 text-sm font-mono text-slate-300 whitespace-pre-wrap">${sp.output ? 'Output mẫu:\n' + escapeHtml(sp.output) : ''}</div>
                    </div>`;
            }).join('');
            samples.forEach((sp, idx) => initAceViewer(`sampleAce_${idx}`, sp.code, false));
        }

        function renderPracticeTabs(l) {
            const bar = document.getElementById('practiceTabsBar');
            const exs = (l.practice && l.practice.exercises) || [];
            let html = exs.map((e, i) => {
                const idx = i + 1;
                return `<button type="button" id="exTabBtn_${idx}" onclick="switchPracticeExercise(${idx})" class="px-3.5 py-1.5 rounded-lg text-sm font-semibold font-mono cursor-pointer transition border">Bài ${idx}</button>`;
            }).join('');
            if (IS_TEACHER_AUTH) {
                html += `<button type="button" id="exTabBtn_teacher" onclick="toggleTeacherGradingPanel()" class="px-3.5 py-1.5 rounded-lg text-sm font-semibold cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700">Chấm bài (GV)</button>`;
            }
            bar.innerHTML = html;
        }

        function tsCopyPreText(elId, btn) {
            const el = document.getElementById(elId);
            if (!el) return;
            const txt = (el.textContent || '').trim();
            if (!txt || txt.startsWith('(Không có')) return;
            navigator.clipboard?.writeText(txt).then(() => {
                if (!btn) return;
                const old = btn.textContent;
                btn.textContent = '✓ Đã copy';
                setTimeout(() => { btn.textContent = old; }, 1400);
            }).catch(() => {});
        }

        function tsApplyLevelBadge(el, rawLevel, fallbackIdx) {
            if (!el) return;
            const s = String(rawLevel || '').trim();
            let label = s;
            let cls = 'px-2.5 py-0.5 rounded-md font-mono text-xs font-bold border ';
            if (/nhận biết|mức 1/i.test(s) || (!s && fallbackIdx === 1)) {
                label = /nhận biết/i.test(s) ? s : 'Nhận biết';
                cls += 'bg-sky-500/15 text-sky-300 border-sky-500/40';
            } else if (/thông hiểu|mức 2/i.test(s) || (!s && fallbackIdx === 2)) {
                label = /thông hiểu/i.test(s) ? s : 'Thông hiểu';
                cls += 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40';
            } else {
                label = /vận dụng/i.test(s) ? s : (fallbackIdx >= 4 ? 'Vận dụng cao' : 'Vận dụng');
                cls += 'bg-amber-500/15 text-amber-300 border-amber-500/40';
            }
            el.textContent = label;
            el.className = cls;
        }

        function initPracticeEditorSafely() {
            if (practiceAceEditor || typeof ace === 'undefined') return;
            const el = document.getElementById('practiceAceEditor');
            if (!el) return;
            practiceAceEditor = ace.edit('practiceAceEditor');
            practiceAceEditor.setTheme('ace/theme/one_dark');
            practiceAceEditor.session.setMode('ace/mode/python');
            practiceAceEditor.setOptions({ fontSize: '15px', showPrintMargin: false, tabSize: 4, useSoftTabs: true, wrap: true });
        }

        function initHwEditorSafely() {
            if (hwAceEditor || typeof ace === 'undefined') return;
            const el = document.getElementById('hwAceEditor');
            if (!el) return;
            hwAceEditor = ace.edit('hwAceEditor');
            hwAceEditor.setTheme('ace/theme/one_dark');
            hwAceEditor.session.setMode('ace/mode/python');
            hwAceEditor.setOptions({ fontSize: '15px', showPrintMargin: false, tabSize: 4, useSoftTabs: true, wrap: true });
        }

        async function loadMySubmissions(lessonId) {
            mySubmissionsCache = {};
            try {
                const res = await fetch(`${BASE_API_URL}?action=get_my_submissions&lesson_id=${lessonId}`);
                const data = await res.json();
                if (data && data.success && data.submissions) {
                    mySubmissionsCache = data.submissions;
                }
            } catch (e) {}
        }

        function tsFormatSubTime(dtStr) {
            try {
                const d = dtStr ? new Date(String(dtStr).replace(' ', 'T')) : new Date();
                if (isNaN(d.getTime())) return '';
                const hh = String(d.getHours()).padStart(2, '0');
                const mm = String(d.getMinutes()).padStart(2, '0');
                const dd = String(d.getDate()).padStart(2, '0');
                const mo = String(d.getMonth() + 1).padStart(2, '0');
                return `${hh}:${mm} ${dd}/${mo}`;
            } catch (e) { return ''; }
        }

        function switchPracticeExercise(exIdx) {
            const l = ALL_LESSONS[activeLessonId];
            const exs = (l && l.practice && l.practice.exercises) || [];
            const idx = Math.max(1, Math.min(exIdx, exs.length || 1));
            activeExerciseIdx = idx;

            const sp = document.getElementById('studentPracticePanel');
            const gp = document.getElementById('teacherGradingPanel');
            if (sp) sp.classList.remove('hidden');
            if (gp) gp.classList.add('hidden');

            exs.forEach((_, i) => {
                const num = i + 1;
                const b = document.getElementById(`exTabBtn_${num}`);
                if (!b) return;
                const s = mySubmissionsCache[num];
                const isActive = (num === idx);
                const isGraded = !!(s && (s.status === 'graded' || (s.score !== null && s.score !== undefined && s.score !== '')));
                const isPending = !!(s && !isGraded && s.status === 'submitted');
                if (isGraded) {
                    const scTxt = (s.score !== null && s.score !== undefined && s.score !== '') ? ` (${Number(s.score)}đ)` : '';
                    b.textContent = `✓ Bài ${num}${scTxt}`;
                    b.className = `px-3.5 py-1.5 rounded-lg text-sm font-bold font-mono cursor-pointer transition border ${isActive ? 'bg-emerald-600 text-white border-emerald-400 ring-2 ring-emerald-400/50' : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/50'}`;
                } else if (isPending) {
                    b.textContent = `⏳ Bài ${num}`;
                    b.className = `px-3.5 py-1.5 rounded-lg text-sm font-bold font-mono cursor-pointer transition border ${isActive ? 'bg-amber-600 text-white border-amber-400 ring-2 ring-amber-400/50' : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/50'}`;
                } else {
                    b.textContent = `Bài ${num}`;
                    b.className = isActive
                        ? 'px-3.5 py-1.5 rounded-lg text-sm font-bold font-mono cursor-pointer bg-sky-600 text-white border border-sky-500'
                        : 'px-3.5 py-1.5 rounded-lg text-sm font-semibold font-mono cursor-pointer bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800';
                }
            });

            const ex = exs[idx - 1];
            if (!ex) return;
            tsApplyLevelBadge(document.getElementById('curExLevelBadge'), ex.level, idx);
            document.getElementById('curExTitle').textContent = ex.title || `Bài ${idx}`;
            document.getElementById('curExDesc').innerHTML = formatQuestionText(ex.description || '');
            document.getElementById('curExSampleIn').textContent = ex.sample_input || '(Không có dữ liệu vào)';
            document.getElementById('curExSampleOut').textContent = ex.sample_output || '';

            // Reset/Khôi phục Gợi ý 3 tầng & AI Mentor (đồng nhất chuẩn CTDL & Thuật toán)
            lastPracticeJudgeState = { verdict: '', errorSummary: '' };
            const hintsDrawer = document.getElementById('curExHintsDrawer');
            const hintsList = document.getElementById('curExHintsList');
            const aiDrawer = document.getElementById('pyAiMentorDrawer');
            const hintBtn = document.getElementById('btnRevealPracticeHint');
            if (hintsDrawer) hintsDrawer.classList.add('hidden');
            if (hintsList) hintsList.innerHTML = '';
            if (aiDrawer) aiDrawer.classList.add('hidden');
            const exHints = buildPythonExerciseHints(ex);
            const savedPrGate = window.TeenSchoolsAiMentorGate ? window.TeenSchoolsAiMentorGate.getState(activeLessonId, 'practice', idx) : { hintsOpened: 0 };
            revealedPracticeHintsCount = Math.min(exHints.length, Number(savedPrGate.hintsOpened || 0));
            if (hintBtn) {
                hintBtn.disabled = (exHints.length === 0);
                hintBtn.textContent = exHints.length > 0 ? `💡 Xem gợi ý (${revealedPracticeHintsCount}/${exHints.length})` : '💡 Xem gợi ý';
            }
            if (revealedPracticeHintsCount > 0 && hintsList) {
                hintsList.innerHTML = exHints.slice(0, revealedPracticeHintsCount).map((h, i) => `
                    <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-100"><strong class="text-amber-300">Tầng ${i + 1}:</strong> ${formatSimpleMarkdown(h)}</div>
                `).join('');
            }
            retypeMathJax(document.getElementById('studentPracticePanel'));

            const stdinEl = document.getElementById('practiceStdinInput');
            if (stdinEl) {
                const si = (ex.sample_input || '').trim();
                stdinEl.value = si.startsWith('(') ? '' : si;
            }

            initPracticeEditorSafely();
            const sub = mySubmissionsCache[idx];
            if (practiceAceEditor) {
                practiceAceEditor.setValue(sub?.code_content || ex.starter_code || '', -1);
            }

            const statusEl = document.getElementById('curExSubmissionStatus');
            const scoreBadge = document.getElementById('curExTeacherScoreBadge');
            if (sub) {
                const isGraded = (sub.status === 'graded' || (sub.score !== null && sub.score !== undefined && sub.score !== ''));
                if (isGraded) {
                    const fbTxt = sub.teacher_feedback ? ` • <span class="text-slate-200 font-normal">${escapeHtml(sub.teacher_feedback)}</span>` : '';
                    statusEl.className = 'px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/50 text-xs font-mono text-emerald-300 font-bold';
                    statusEl.innerHTML = `✓ Đã chấm: ${sub.score}đ${fbTxt}`;
                    if (scoreBadge) { scoreBadge.textContent = `✓ Đã chấm: ${sub.score}đ` + (sub.teacher_feedback ? ` • ${sub.teacher_feedback}` : ''); scoreBadge.classList.remove('hidden'); }
                } else if (sub.status === 'submitted') {
                    const tStr = tsFormatSubTime(sub.submitted_at);
                    statusEl.className = 'px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/50 text-xs font-mono text-amber-300 font-bold';
                    statusEl.innerHTML = `⏳ Đã nộp cho GV (Chờ chấm điểm)${tStr ? ' • Lúc ' + tStr : ''}`;
                    if (scoreBadge) scoreBadge.classList.add('hidden');
                } else {
                    statusEl.className = 'px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono text-slate-400';
                    statusEl.textContent = 'Chưa nộp bài';
                    if (scoreBadge) scoreBadge.classList.add('hidden');
                }
            } else {
                statusEl.className = 'px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono text-slate-400';
                statusEl.textContent = 'Chưa nộp bài';
                if (scoreBadge) scoreBadge.classList.add('hidden');
            }

            document.getElementById('practiceOutputBox').textContent = 'Nhấn "▶ Chạy code" để thử nghiệm hoặc "Chạy & Chấm Test" để kiểm tra tự động mọi test case.';
            if (typeof window.paUpdateStaticAdminBadges === 'function') window.paUpdateStaticAdminBadges();
        }

        let revealedPracticeHintsCount = 0;
        let revealedHwHintsCount = 0;
        let lastPracticeJudgeState = { verdict: '', errorSummary: '' };

        function formatSimpleMarkdown(txt) {
            let h = escapeHtml(txt || '');
            h = h.replace(/```python([\s\S]*?)```/g, '<pre class="my-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-sky-200 overflow-x-auto">$1</pre>');
            h = h.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
            h = h.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 text-xs">$1</code>');
            return h;
        }

        function buildPythonExerciseHints(item) {
            if (!item) return [];
            if (Array.isArray(item.hints) && item.hints.length > 0) {
                return item.hints.map(h => String(h || '').trim()).filter(Boolean);
            }
            const hints = [];
            const si = String(item.sample_input || '').trim();
            const so = String(item.sample_output || '').trim();
            const hasInput = si !== '' && !si.toLowerCase().includes('không có');

            // Tầng 1: Phân tích Input / Output & yêu cầu bài toán
            if (hasInput) {
                const lines = si.split('\n').filter(l => l.trim() !== '');
                hints.push(
                    lines.length > 1
                        ? `**Phân tích dữ liệu vào/ra:** Input mẫu gồm ${lines.length} dòng — hãy đọc lần lượt từng dòng bằng \`input()\` và chuyển sang đúng kiểu dữ liệu (\`int\`, \`float\` hoặc chuỗi) trước khi xử lý.`
                        : `**Phân tích dữ liệu vào/ra:** Đọc dữ liệu đầu vào bằng \`input()\` (dùng \`.split()\` nếu nhiều giá trị trên cùng 1 dòng) và đối chiếu đúng định dạng Output mẫu: \`${so.split('\n')[0].slice(0, 60)}\`.`
                );
            } else {
                const outLines = so.split('\n').filter(l => l.trim() !== '');
                hints.push(
                    `**Phân tích yêu cầu:** Bài không cần nhập dữ liệu từ bàn phím — hãy dùng câu lệnh \`print()\` để xuất đúng ${Math.max(1, outLines.length)} dòng kết quả khớp từng ký tự, dấu cách và chữ hoa/thường như Output mẫu.`
                );
            }

            // Tầng 2: Gợi ý sư phạm trọng tâm của bài tập
            const coreHint = String(item.hint || '').trim();
            hints.push(coreHint !== '' ? coreHint : 'Chia bài toán thành 3 bước rõ ràng: Đọc dữ liệu đầu vào → Xử lý thuật toán/biểu thức → In kết quả ra màn hình.');

            // Tầng 3: Kiểm tra biên & tự rà soát trước khi chấm
            const tcCount = Array.isArray(item.test_cases) ? item.test_cases.length : 0;
            hints.push(
                tcCount > 0
                    ? `**Kiểm tra trường hợp biên:** Bài có ${tcCount} bộ Test Case chấm tự động — hãy bấm **▶ Chạy code** kiểm tra với Input mẫu, sau đó bấm **Chạy & Chấm Test** và dùng **🤖 AI Mentor** nếu gặp lỗi cụ thể.`
                    : `**Kiểm tra hoàn thiện:** Chạy thử trên **Python IDE**, kiểm tra lại dấu câu, kiểu dữ liệu số nguyên/thực và các trường hợp biên (giá trị 0, số âm, chuỗi rỗng) trước khi kết luận.`
            );
            return hints;
        }

        function fillSampleStdin() {
            const ex = ALL_LESSONS[activeLessonId]?.practice?.exercises?.[activeExerciseIdx - 1];
            const si = (ex?.sample_input || '').trim();
            document.getElementById('practiceStdinInput').value = si.startsWith('(') ? '' : si;
        }
        function revealNextPracticeHint() {
            const ex = ALL_LESSONS[activeLessonId]?.practice?.exercises?.[activeExerciseIdx - 1];
            const hints = buildPythonExerciseHints(ex);
            if (!hints.length) return;
            const drawer = document.getElementById('curExHintsDrawer');
            const list = document.getElementById('curExHintsList');
            if (drawer) drawer.classList.remove('hidden');
            if (revealedPracticeHintsCount < hints.length) revealedPracticeHintsCount++;
            if (window.TeenSchoolsAiMentorGate) {
                window.TeenSchoolsAiMentorGate.recordHint(activeLessonId, 'practice', activeExerciseIdx, revealedPracticeHintsCount, hints.length);
            }
            if (list) {
                list.innerHTML = hints.slice(0, revealedPracticeHintsCount).map((h, i) => `
                    <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-100"><strong class="text-amber-300">Tầng ${i + 1}:</strong> ${formatSimpleMarkdown(h)}</div>
                `).join('');
                retypeMathJax(list);
            }
            const btn = document.getElementById('btnRevealPracticeHint');
            if (btn) btn.textContent = `💡 Xem gợi ý (${revealedPracticeHintsCount}/${hints.length})`;
        }
        function askPythonAiMentor() {
            const ex = ALL_LESSONS[activeLessonId]?.practice?.exercises?.[activeExerciseIdx - 1];
            const totalHints = buildPythonExerciseHints(ex).length || 3;
            const runMentor = async () => {
                const btn = document.getElementById('btnPyAiMentor');
                const drawer = document.getElementById('pyAiMentorDrawer');
                const box = document.getElementById('pyAiMentorBox');
                if (drawer) drawer.classList.remove('hidden');
                if (btn) { btn.disabled = true; btn.textContent = '⏳ Đang phân tích...'; }
                if (box) box.textContent = 'AI Mentor đang đọc code và phân tích hướng giải Python cho em...';
                const fd = new FormData();
                fd.append('action', 'ai_hint');
                fd.append('mode', 'practice');
                fd.append('lesson_id', activeLessonId);
                fd.append('exercise_idx', activeExerciseIdx);
                fd.append('code_content', practiceAceEditor ? practiceAceEditor.getValue() : '');
                fd.append('verdict', lastPracticeJudgeState.verdict || '');
                fd.append('error_summary', lastPracticeJudgeState.errorSummary || '');
                try {
                    const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
                    const json = await res.json();
                    if (json.locked && window.TeenSchoolsAiMentorGate) {
                        if (drawer) drawer.classList.add('hidden');
                        window.TeenSchoolsAiMentorGate.showLockedNotice(json.message);
                        return;
                    }
                    if (box) {
                        box.innerHTML = json.success ? formatSimpleMarkdown(json.hint || '') : escapeHtml(json.message || 'Không thể kết nối AI Mentor.');
                        retypeMathJax(box);
                    }
                } catch (e) {
                    if (box) box.textContent = 'Lỗi kết nối AI Mentor.';
                } finally {
                    if (btn) { btn.disabled = false; btn.textContent = '🤖 AI Mentor'; }
                }
            };
            if (window.TeenSchoolsAiMentorGate && typeof window.TeenSchoolsAiMentorGate.guardOrRun === 'function') {
                window.TeenSchoolsAiMentorGate.guardOrRun(activeLessonId, 'practice', activeExerciseIdx, totalHints, runMentor);
            } else {
                runMentor();
            }
        }
        function resetPracticeStarter() {
            const ex = ALL_LESSONS[activeLessonId]?.practice?.exercises?.[activeExerciseIdx - 1];
            if (practiceAceEditor && ex) practiceAceEditor.setValue(ex.starter_code || '', -1);
        }
        function openPracticeInIde() {
            if (practiceAceEditor) sessionStorage.setItem('py_ide_initial_code', practiceAceEditor.getValue());
            window.open(IDE_BASE_URL, '_blank');
        }

        async function runPracticeCode() {
            const outBox = document.getElementById('practiceOutputBox');
            const code = practiceAceEditor ? practiceAceEditor.getValue() : '';
            const stdin = document.getElementById('practiceStdinInput')?.value || '';
            outBox.className = 'flex-1 min-h-[165px] max-h-72 overflow-y-auto p-3 rounded-xl bg-[#040710] border border-slate-800 text-xs font-mono text-sky-300 whitespace-pre-wrap';
            outBox.textContent = '⏳ Đang thực thi mã Python...';
            try {
                const res = await executePythonWithStdin(code, stdin);
                if (res.ok) {
                    lastPracticeJudgeState = { verdict: 'RUN_OK', errorSummary: '' };
                    outBox.className = 'flex-1 min-h-[165px] max-h-72 overflow-y-auto p-3 rounded-xl bg-[#040710] border border-emerald-500/35 text-xs font-mono text-emerald-300 whitespace-pre-wrap';
                    outBox.textContent = '✅ Output:\n' + (res.stdout || '(Không có nội dung in ra)');
                } else {
                    lastPracticeJudgeState = { verdict: 'ERR', errorSummary: String(res.stderr || '').slice(0, 400) };
                    outBox.className = 'flex-1 min-h-[165px] max-h-72 overflow-y-auto p-3 rounded-xl bg-[#040710] border border-rose-500/40 text-xs font-mono text-rose-400 whitespace-pre-wrap';
                    outBox.textContent = '❌ Lỗi thực thi:\n' + res.stderr;
                }
            } catch (e) {
                outBox.textContent = '❌ ' + e.message;
            }
        }

        async function runPracticeAutoJudge() {
            const ex = ALL_LESSONS[activeLessonId]?.practice?.exercises?.[activeExerciseIdx - 1];
            const outBox = document.getElementById('practiceOutputBox');
            const tcs = ex?.test_cases || [];
            if (!tcs.length) {
                return runPracticeCode();
            }
            const code = practiceAceEditor ? practiceAceEditor.getValue() : '';
            outBox.className = 'flex-1 min-h-[165px] max-h-72 overflow-y-auto p-3 rounded-xl bg-[#040710] border border-sky-500/35 text-xs font-mono text-slate-200';
            outBox.innerHTML = `<div class="text-sky-300">⏳ Đang chấm tự động ${tcs.length} bộ kiểm thử (Test Cases)...</div>`;

            let passed = 0;
            let firstFailSummary = '';
            const rows = [];
            for (let i = 0; i < tcs.length; i++) {
                const tc = tcs[i];
                const res = await executePythonWithStdin(code, tc.input || '');
                const got = res.stdout.replace(/\r\n/g, '\n').trim();
                const exp = String(tc.expected || '').replace(/\r\n/g, '\n').trim();
                const isPass = res.ok && (got === exp);
                if (isPass) passed++;
                else if (!firstFailSummary) {
                    firstFailSummary = res.ok
                        ? `Test #${i + 1}: WA — Kỳ vọng "${exp.slice(0, 120)}" | Nhận được "${got.slice(0, 120)}"`
                        : `Test #${i + 1}: ERR — ${String(res.stderr || '').slice(0, 200)}`;
                }
                rows.push(`
                    <div class="p-2 rounded-lg border ${isPass ? 'bg-emerald-500/10 border-emerald-500/35' : 'bg-rose-500/10 border-rose-500/35'} space-y-1">
                        <div class="flex items-center justify-between font-bold">
                            <span>Test #${i + 1}</span>
                            <span class="${isPass ? 'text-emerald-400' : 'text-rose-400'}">${isPass ? '✅ PASS' : '❌ FAIL'}</span>
                        </div>
                        ${tc.input ? `<div class="text-[11px] text-slate-400">Input: <span class="text-amber-200">${escapeHtml(tc.input.trim())}</span></div>` : ''}
                        <div class="text-[11px] text-slate-400">Mong đợi: <span class="text-emerald-300">${escapeHtml(exp)}</span></div>
                        <div class="text-[11px] text-slate-400">Thực tế: <span class="${isPass ? 'text-emerald-300' : 'text-rose-300'}">${escapeHtml(res.ok ? got : res.stderr)}</span></div>
                    </div>
                `);
            }
            const allPass = (passed === tcs.length);
            lastPracticeJudgeState = {
                verdict: allPass ? 'AC' : 'WA',
                errorSummary: firstFailSummary
            };
            outBox.innerHTML = `
                <div class="mb-2 p-2 rounded-lg text-center font-extrabold ${allPass ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'}">
                    ${allPass ? `🎉 XUẤT SẮC! Vượt qua ${passed}/${tcs.length} Test Cases (100% PASS)` : `🧪 Kết quả: Đạt ${passed}/${tcs.length} Test Cases — Hãy kiểm tra lại các test FAIL!`}
                </div>
                <div class="space-y-1.5">${rows.join('')}</div>
            `;
        }

        async function savePracticeSubmission(isSubmit) {
            const code = practiceAceEditor ? practiceAceEditor.getValue() : '';
            const fd = new FormData();
            fd.append('action', 'save_submission');
            fd.append('lesson_id', activeLessonId);
            fd.append('exercise_idx', activeExerciseIdx);
            fd.append('code_content', code);
            fd.append('is_submit', String(isSubmit));
            try {
                const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
                const data = await res.json();
                if (!data.success) throw new Error(data.message || 'Lưu thất bại');
                // Cập nhật tức thì trạng thái ⏳ Chờ chấm không cần chờ reload
                if (isSubmit) {
                    const prev = mySubmissionsCache[activeExerciseIdx] || {};
                    mySubmissionsCache[activeExerciseIdx] = {
                        ...prev,
                        status: 'submitted',
                        score: null,
                        code_content: code,
                        submitted_at: new Date().toISOString()
                    };
                    switchPracticeExercise(activeExerciseIdx);
                }
                await loadMySubmissions(activeLessonId);
                switchPracticeExercise(activeExerciseIdx);
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: data.message, timer: 2000, showConfirmButton: false, background: '#0f172a', color: '#fff' });
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi lưu bài', text: e.message, background: '#0f172a', color: '#fff' });
            }
        }

        // Giáo viên chấm bài & mở khóa & đồng bộ sổ điểm
        function toggleTeacherGradingPanel() {
            const sp = document.getElementById('studentPracticePanel');
            const gp = document.getElementById('teacherGradingPanel');
            if (!gp) return;
            const show = gp.classList.contains('hidden');
            gp.classList.toggle('hidden', !show);
            if (sp) sp.classList.toggle('hidden', show);
            if (show) {
                document.getElementById('teacherGradingExNum').textContent = activeExerciseIdx;
                loadTeacherSubmissions();
            }
        }

        async function loadTeacherSubmissions() {
            const tbody = document.getElementById('teacherSubmissionsTableBody');
            if (!tbody) return;
            tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-sky-400">⏳ Đang tải danh sách bài nộp...</td></tr>';
            try {
                const res = await fetch(`${BASE_API_URL}?action=get_teacher_submissions&lesson_id=${activeLessonId}&exercise_idx=${activeExerciseIdx}`);
                const data = await res.json();
                const list = data.submissions || [];
                if (!list.length) {
                    tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-slate-500">Chưa có học sinh nào nộp bài tập này.</td></tr>';
                    return;
                }
                tbody.innerHTML = list.map(s => `
                    <tr class="hover:bg-slate-900/60">
                        <td class="p-2.5 font-bold text-white">${escapeHtml(s.name)} <span class="text-slate-500 font-mono text-[10px]">(${escapeHtml(s.users_id || '')})</span></td>
                        <td class="p-2.5 font-mono text-slate-400">${escapeHtml(s.submitted_at || '')}</td>
                        <td class="p-2.5">${s.status === 'graded' ? '<span class="text-emerald-400 font-bold">Đã chấm</span>' : '<span class="text-sky-400 font-bold">Đã nộp</span>'}</td>
                        <td class="p-2.5 font-mono font-bold text-amber-300">${s.score !== null ? s.score + '/10' : '—'}</td>
                        <td class="p-2.5">
                            <button type="button" onclick='openGradeModal(${JSON.stringify(s)})' class="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer">Xem &amp; Chấm</button>
                        </td>
                    </tr>
                `).join('');
            } catch (e) {
                tbody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-rose-400">Lỗi tải danh sách: ${escapeHtml(e.message)}</td></tr>`;
            }
        }

        async function openGradeModal(sub) {
            const res = await Swal.fire({
                title: `Chấm bài: ${sub.name}`,
                width: 720,
                background: '#0f172a',
                color: '#f8fafc',
                html: `
                    <div class="text-left space-y-3">
                        <pre class="p-3 rounded-xl bg-slate-950 border border-slate-700 text-emerald-300 font-mono text-xs max-h-60 overflow-auto whitespace-pre">${escapeHtml(sub.code_content || '')}</pre>
                        <div class="grid grid-cols-2 gap-3">
                            <div><label class="text-xs text-slate-400 block mb-1">Điểm (0 - 10)</label><input id="swGradeScore" type="number" min="0" max="10" step="0.25" value="${sub.score ?? 10}" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"></div>
                            <div><label class="text-xs text-slate-400 block mb-1">Nhận xét</label><input id="swGradeFb" type="text" value="${escapeHtml(sub.teacher_feedback || 'Code sạch, chạy đúng!')}" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"></div>
                        </div>
                    </div>`,
                showCancelButton: true,
                confirmButtonText: '💾 Lưu điểm',
                cancelButtonText: 'Đóng',
                confirmButtonColor: '#10b981'
            });
            if (!res.isConfirmed) return;
            const fd = new FormData();
            fd.append('action', 'grade_submission');
            fd.append('submission_id', sub.id);
            fd.append('score', document.getElementById('swGradeScore').value);
            fd.append('feedback', document.getElementById('swGradeFb').value);
            const r = await fetch(BASE_API_URL, { method: 'POST', body: fd });
            const d = await r.json();
            Swal.fire({ icon: d.success ? 'success' : 'error', title: d.message, timer: 1600, showConfirmButton: false, background: '#0f172a', color: '#fff' });
            loadTeacherSubmissions();
        }

        async function unlockCurrentLessonForClass() {
            if (!CLASS_ID) return;
            const fd = new FormData();
            fd.append('action', 'unlock_lesson');
            fd.append('lesson_id', activeLessonId);
            fd.append('class_id', CLASS_ID);
            const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
            const data = await res.json();
            Swal.fire({ icon: data.success ? 'success' : 'error', title: data.message, background: '#0f172a', color: '#fff' });
        }

        async function syncGradesToClass(syncType) {
            if (!CLASS_ID) return;
            const fd = new FormData();
            fd.append('action', 'sync_grades_to_class');
            fd.append('class_id', CLASS_ID);
            fd.append('lesson_id', activeLessonId);
            fd.append('sync_type', syncType);
            fd.append('exercise_idx', activeExerciseIdx);
            const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
            const data = await res.json();
            Swal.fire({ icon: data.success ? 'success' : 'error', title: data.message, background: '#0f172a', color: '#fff' });
        }

        // ============================================================
        // PHẦN III & IV: ĐIỂM CHUẨN QUA BÀI, BTVN TỰ LUYỆN & TRẠNG THÁI
        // ============================================================
        function quickSetPassScore(val) {
            const inp = document.getElementById('teacherPassScoreInput');
            const inp2 = document.getElementById('teacherPassScoreInputSecondary');
            if (inp) inp.value = val;
            if (inp2) inp2.value = val;
            saveLessonPassScore();
        }

        async function saveLessonPassScore() {
            const inp = document.getElementById('teacherPassScoreInput');
            const inp2 = document.getElementById('teacherPassScoreInputSecondary');
            const targetInp = inp2 || inp;
            if (!targetInp) return;
            if (inp && inp2) inp.value = inp2.value;
            const fd = new FormData();
            fd.append('action', 'save_pass_score');
            fd.append('lesson_id', activeLessonId);
            fd.append('pass_score', targetInp.value);
            const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
            const data = await res.json();
            if (data.success) {
                studentProgressCache.pass_scores = data.pass_scores || {};
                updateExamStatusUI();
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: data.message, timer: 2000, showConfirmButton: false, background: '#0f172a', color: '#fff' });
            } else {
                Swal.fire({ icon: 'error', title: data.message, background: '#0f172a', color: '#fff' });
            }
        }

        function quickSetHwPassScore(val) {
            const inp = document.getElementById('teacherHwPassScoreInput');
            if (inp) inp.value = val;
            saveLessonHwPassScore();
        }

        async function saveLessonHwPassScore() {
            const inp = document.getElementById('teacherHwPassScoreInput');
            if (!inp) return;
            const fd = new FormData();
            fd.append('action', 'save_hw_pass_score');
            fd.append('lesson_id', activeLessonId);
            fd.append('hw_pass_score', inp.value);
            const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
            const data = await res.json();
            if (data.success) {
                studentProgressCache.hw_pass_scores = data.hw_pass_scores || {};
                updateExamStatusUI();
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: data.message, timer: 2000, showConfirmButton: false, background: '#0f172a', color: '#fff' });
            } else {
                Swal.fire({ icon: 'error', title: data.message, background: '#0f172a', color: '#fff' });
            }
        }

        function updateExamStatusUI() {
            const reqPass = getLessonPassScore(activeLessonId);
            const reqHwPass = getLessonHwPassScore(activeLessonId);
            document.querySelectorAll('.curLessonPassScoreText').forEach(el => { el.textContent = reqPass; });
            document.querySelectorAll('.curLessonHwPassScoreText').forEach(el => { el.textContent = reqHwPass; });
            const lbl = document.getElementById('passScoreLessonLabel');
            if (lbl) lbl.textContent = String(activeLessonId).padStart(2, '0');
            const hwLbl = document.getElementById('hwPassScoreLessonLabel');
            if (hwLbl) hwLbl.textContent = String(activeLessonId).padStart(2, '0');
            const inp = document.getElementById('teacherPassScoreInput');
            if (inp) inp.value = reqPass;
            const inp2 = document.getElementById('teacherPassScoreInputSecondary');
            if (inp2) inp2.value = reqPass;
            const hwInp = document.getElementById('teacherHwPassScoreInput');
            if (hwInp) hwInp.value = reqHwPass;
            const hint = document.getElementById('sidebarPassScoreHint');
            if (hint) hint.textContent = `Đạt ≥ ${reqPass}đ (Bài KT)`;

            const p = (studentProgressCache?.progress || {})[activeLessonId] || null;
            const best = p && p.exam_score !== null ? parseFloat(p.exam_score) : 0;
            const attempts = p ? (parseInt(p.exam_attempts, 10) || 0) : 0;
            const isPassed = Boolean(p && p.exam_score !== null && best >= reqPass);

            document.getElementById('statExamBestScore').textContent = p && p.exam_score !== null ? best : '0';
            document.getElementById('statExamAttemptsCount').textContent = attempts;
            document.getElementById('examBonusSummaryBadge').textContent = p?.bonus_summary || '+0 điểm';
            document.getElementById('examStatusDisplay').innerHTML = isPassed
                ? `<span class="text-emerald-400 font-bold">✅ Đã hoàn thành bài kiểm tra (${best}/10đ)</span>`
                : (attempts > 0 ? `<span class="text-amber-300 font-bold">⚠️ Đã thi ${attempts} lần (Cao nhất ${best}/10đ — cần ≥ ${reqPass}đ)</span>` : 'Chưa hoàn thành bài kiểm tra');

            const revBtn = document.getElementById('btnReviewExam');
            if (revBtn) {
                const canReview = IS_TEACHER_AUTH || (isPassed && attempts >= 3);
                revBtn.disabled = !canReview;
                revBtn.className = canReview
                    ? 'px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-sm cursor-pointer transition'
                    : 'px-4 py-2.5 rounded-xl bg-slate-900 text-slate-500 border border-slate-800 opacity-60 cursor-not-allowed font-semibold text-sm';
                revBtn.textContent = canReview ? 'Hướng dẫn giải' : `🔒 Hướng dẫn giải (${attempts}/3 lần & ≥ ${reqPass}đ)`;
            }

            // BTVN Trắc nghiệm (có mục tiêu riêng giống mục IV)
            const hwSc = (p && p.homework_exam_score !== null && p.homework_exam_score !== undefined) ? parseFloat(p.homework_exam_score) : null;
            const hwAttempts = p ? (parseInt(p.homework_attempts, 10) || (hwSc !== null ? 1 : 0)) : 0;
            const isHwPassed = Boolean(hwSc !== null && hwSc >= reqHwPass);

            document.getElementById('statHwBestScore').textContent = hwSc !== null ? hwSc : '0';
            const hwAttEl = document.getElementById('statHwAttemptsCount');
            if (hwAttEl) hwAttEl.textContent = hwAttempts;
            const hwBonusEl = document.getElementById('hwExamBonusSummaryBadge');
            if (hwBonusEl) hwBonusEl.textContent = p?.homework_bonus_summary || '+0 điểm';

            document.getElementById('hwExamStatusDisplay').innerHTML = isHwPassed
                ? `<span class="text-emerald-400 font-bold">✅ Đã đạt mục tiêu BTVN (${hwSc}/10đ)</span>`
                : (hwAttempts > 0
                    ? `<span class="text-amber-300 font-bold">⚠️ Đã làm ${hwAttempts} lần (Cao nhất ${hwSc}/10đ — cần ≥ ${reqHwPass}đ)</span>`
                    : `Chưa đạt mục tiêu BTVN (Mục tiêu ≥ ${reqHwPass}đ)`);

            const revHwBtn = document.getElementById('btnReviewHwExam');
            if (revHwBtn) {
                const canRevHw = IS_TEACHER_AUTH || (isHwPassed && hwAttempts >= 3);
                revHwBtn.disabled = !canRevHw;
                revHwBtn.className = canRevHw
                    ? 'px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-sm cursor-pointer transition'
                    : 'px-4 py-2.5 rounded-xl bg-slate-900 text-slate-500 border border-slate-800 opacity-60 cursor-not-allowed font-semibold text-sm';
                revHwBtn.textContent = canRevHw ? 'Hướng dẫn giải BTVN' : `🔒 Hướng dẫn giải (${hwAttempts}/3 lần & ≥ ${reqHwPass}đ)`;
            }
            updateHwSampleCodeUI();
        }

        // BTVN Tự luyện 3 bài (đồng bộ hoàn toàn với Bài thực hành + Ace Editor tại chỗ)
        function switchHwEssayTab(tabIdx) {
            const list = ALL_LESSONS[activeLessonId]?.homework?.essay || [];
            const idx = Math.max(1, Math.min(tabIdx, list.length || 1));
            activeHwTab = idx;
            [1, 2, 3].forEach(i => {
                const b = document.getElementById(`hwTabBtn_${i}`);
                if (!b) return;
                const s = mySubmissionsCache[100 + i];
                const isActive = (i === idx);
                const isGraded = !!(s && (s.status === 'graded' || (s.score !== null && s.score !== undefined && s.score !== '')));
                const isPending = !!(s && !isGraded && s.status === 'submitted');
                if (isGraded) {
                    const scTxt = (s.score !== null && s.score !== undefined && s.score !== '') ? ` (${Number(s.score)}đ)` : '';
                    b.textContent = `✓ Bài ${i}${scTxt}`;
                    b.className = `px-3.5 py-1.5 rounded-lg text-sm font-bold font-mono cursor-pointer transition border ${isActive ? 'bg-emerald-600 text-white border-emerald-400 ring-2 ring-emerald-400/50' : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/50'}`;
                } else if (isPending) {
                    b.textContent = `⏳ Bài ${i}`;
                    b.className = `px-3.5 py-1.5 rounded-lg text-sm font-bold font-mono cursor-pointer transition border ${isActive ? 'bg-amber-600 text-white border-amber-400 ring-2 ring-amber-400/50' : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/50'}`;
                } else {
                    b.textContent = `Bài ${i}`;
                    b.className = isActive
                        ? 'px-3.5 py-1.5 rounded-lg text-sm font-bold font-mono cursor-pointer bg-sky-600 text-white border border-sky-500'
                        : 'px-3.5 py-1.5 rounded-lg text-sm font-semibold font-mono cursor-pointer bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800';
                }
            });
            const hw = list[idx - 1];
            if (!hw) return;
            tsApplyLevelBadge(document.getElementById('curHwLevelBadge'), hw.level, idx);
            document.getElementById('curHwEssayTitle').textContent = hw.title || `Bài ${idx}`;
            document.getElementById('curHwEssayDesc').innerHTML = formatQuestionText(hw.description || '');
            document.getElementById('curHwEssayIn').textContent = hw.sample_input || '(Không có dữ liệu vào)';
            document.getElementById('curHwEssayOut').textContent = hw.sample_output || '';

            const hwStdinEl = document.getElementById('hwStdinInput');
            if (hwStdinEl) {
                const si = (hw.sample_input || '').trim();
                hwStdinEl.value = si.startsWith('(') ? '' : si;
            }

            initHwEditorSafely();
            const sub = mySubmissionsCache[100 + idx];
            if (hwAceEditor) {
                const starter = hw.starter_code || `# ${hw.title || ('BTVN Bài ' + idx)}\n# Viết mã nguồn Python của em ở đây:\n\n`;
                hwAceEditor.setValue(sub?.code_content || starter, -1);
            }

            const statusEl = document.getElementById('curHwSubmissionStatus');
            const scoreBadge = document.getElementById('curHwTeacherScoreBadge');
            if (statusEl) {
                if (sub) {
                    const isGraded = (sub.status === 'graded' || (sub.score !== null && sub.score !== undefined && sub.score !== ''));
                    if (isGraded) {
                        const fbTxt = sub.teacher_feedback ? ` • <span class="text-slate-200 font-normal">${escapeHtml(sub.teacher_feedback)}</span>` : '';
                        statusEl.className = 'px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/50 text-xs font-mono text-emerald-300 font-bold';
                        statusEl.innerHTML = `✓ Đã chấm: ${sub.score}đ${fbTxt}`;
                        if (scoreBadge) { scoreBadge.textContent = `✓ Đã chấm: ${sub.score}đ` + (sub.teacher_feedback ? ` • ${sub.teacher_feedback}` : ''); scoreBadge.classList.remove('hidden'); }
                    } else if (sub.status === 'submitted') {
                        const tStr = tsFormatSubTime(sub.submitted_at);
                        statusEl.className = 'px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/50 text-xs font-mono text-amber-300 font-bold';
                        statusEl.innerHTML = `⏳ Đã nộp cho GV (Chờ chấm điểm)${tStr ? ' • Lúc ' + tStr : ''}`;
                        if (scoreBadge) scoreBadge.classList.add('hidden');
                    } else {
                        statusEl.className = 'px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono text-slate-400';
                        statusEl.textContent = 'Chưa nộp bài';
                        if (scoreBadge) scoreBadge.classList.add('hidden');
                    }
                } else {
                    statusEl.className = 'px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono text-slate-400';
                    statusEl.textContent = 'Chưa nộp bài';
                    if (scoreBadge) scoreBadge.classList.add('hidden');
                }
            }

            const hwOut = document.getElementById('hwOutputBox');
            if (hwOut) hwOut.textContent = 'Nhấn "▶ Chạy code" để thử nghiệm hoặc "Chạy & Chấm Test" để kiểm tra kết quả mẫu.';

            // Reset/Khôi phục Gợi ý 3 tầng & AI Mentor BTVN
            const hwDrawer = document.getElementById('curHwHintsDrawer');
            const hwList = document.getElementById('curHwHintsList');
            const hwAiDrawer = document.getElementById('hwAiMentorDrawer');
            const hwHintBtn = document.getElementById('btnRevealHwHint');
            if (hwDrawer) hwDrawer.classList.add('hidden');
            if (hwList) hwList.innerHTML = '';
            if (hwAiDrawer) hwAiDrawer.classList.add('hidden');
            const hwSampleDrawer = document.getElementById('hwSampleCodeDrawer');
            if (hwSampleDrawer) hwSampleDrawer.classList.add('hidden');
            updateHwSampleCodeUI();
            const hwHints = buildPythonExerciseHints(hw);
            const savedHwGate = window.TeenSchoolsAiMentorGate ? window.TeenSchoolsAiMentorGate.getState(activeLessonId, 'homework', idx) : { hintsOpened: 0 };
            revealedHwHintsCount = Math.min(hwHints.length, Number(savedHwGate.hintsOpened || 0));
            if (hwHintBtn) {
                hwHintBtn.disabled = (hwHints.length === 0);
                hwHintBtn.textContent = hwHints.length > 0 ? `💡 Xem gợi ý (${revealedHwHintsCount}/${hwHints.length})` : '💡 Xem gợi ý';
            }
            if (revealedHwHintsCount > 0 && hwList) {
                hwList.innerHTML = hwHints.slice(0, revealedHwHintsCount).map((h, i) => `
                    <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-100"><strong class="text-amber-300">Tầng ${i + 1}:</strong> ${formatSimpleMarkdown(h)}</div>
                `).join('');
            }
            if (typeof window.paUpdateStaticAdminBadges === 'function') window.paUpdateStaticAdminBadges();
            retypeMathJax(document.getElementById('python-section-5'));
        }

        function resetHwStarter() {
            const hw = ALL_LESSONS[activeLessonId]?.homework?.essay?.[activeHwTab - 1];
            initHwEditorSafely();
            if (hwAceEditor && hw) {
                hwAceEditor.setValue(hw.starter_code || `# ${hw.title || ('BTVN Bài ' + activeHwTab)}\n# Viết mã nguồn Python của em ở đây:\n\n`, -1);
            }
        }
        function fillHwSampleStdin() {
            const hw = ALL_LESSONS[activeLessonId]?.homework?.essay?.[activeHwTab - 1];
            const el = document.getElementById('hwStdinInput');
            if (el && hw) {
                const si = (hw.sample_input || '').trim();
                el.value = si.startsWith('(') ? '' : si;
            }
        }
        async function runHwCode() {
            const outBox = document.getElementById('hwOutputBox');
            const code = hwAceEditor ? hwAceEditor.getValue() : '';
            const stdin = document.getElementById('hwStdinInput')?.value || '';
            if (!outBox) return;
            outBox.className = 'flex-1 min-h-[185px] max-h-80 overflow-y-auto p-3.5 rounded-xl bg-[#040710] border border-slate-800 text-xs sm:text-sm font-mono text-sky-300 whitespace-pre-wrap';
            outBox.textContent = '⏳ Đang thực thi mã Python...';
            try {
                const res = await executePythonWithStdin(code, stdin);
                if (res.ok) {
                    outBox.className = 'flex-1 min-h-[185px] max-h-80 overflow-y-auto p-3.5 rounded-xl bg-[#040710] border border-emerald-500/35 text-xs sm:text-sm font-mono text-emerald-300 whitespace-pre-wrap';
                    outBox.textContent = '✅ Output:\n' + (res.stdout || '(Không có nội dung in ra)');
                } else {
                    outBox.className = 'flex-1 min-h-[185px] max-h-80 overflow-y-auto p-3.5 rounded-xl bg-[#040710] border border-rose-500/40 text-xs sm:text-sm font-mono text-rose-400 whitespace-pre-wrap';
                    outBox.textContent = '❌ Lỗi thực thi:\n' + res.stderr;
                }
            } catch (e) {
                outBox.textContent = '❌ ' + e.message;
            }
        }
        async function runHwAutoJudge() {
            const hw = ALL_LESSONS[activeLessonId]?.homework?.essay?.[activeHwTab - 1];
            const outBox = document.getElementById('hwOutputBox');
            if (!hw || !outBox) return;
            let tcs = Array.isArray(hw.test_cases) && hw.test_cases.length ? hw.test_cases : [];
            if (!tcs.length && hw.sample_output) {
                const si = (hw.sample_input || '').trim();
                tcs = [{ input: si.startsWith('(') ? '' : si, expected: hw.sample_output }];
            }
            if (!tcs.length) return runHwCode();
            const code = hwAceEditor ? hwAceEditor.getValue() : '';
            outBox.className = 'flex-1 min-h-[185px] max-h-80 overflow-y-auto p-3.5 rounded-xl bg-[#040710] border border-sky-500/35 text-xs font-mono text-slate-200';
            outBox.innerHTML = `<div class="text-sky-300">⏳ Đang chấm tự động ${tcs.length} bộ kiểm thử (Test Cases)...</div>`;
            let passed = 0;
            const rows = [];
            for (let i = 0; i < tcs.length; i++) {
                const tc = tcs[i];
                const res = await executePythonWithStdin(code, tc.input || '');
                const got = res.stdout.replace(/\r\n/g, '\n').trim();
                const exp = String(tc.expected || '').replace(/\r\n/g, '\n').trim();
                const isPass = res.ok && (got === exp);
                if (isPass) passed++;
                rows.push(`
                    <div class="p-2 rounded-lg border ${isPass ? 'bg-emerald-500/10 border-emerald-500/35' : 'bg-rose-500/10 border-rose-500/35'} space-y-1">
                        <div class="flex items-center justify-between font-bold">
                            <span>Test #${i + 1}</span>
                            <span class="${isPass ? 'text-emerald-400' : 'text-rose-400'}">${isPass ? '✅ PASS' : '❌ FAIL'}</span>
                        </div>
                        ${tc.input ? `<div class="text-[11px] text-slate-400">Input: <span class="text-amber-200">${escapeHtml(tc.input.trim())}</span></div>` : ''}
                        <div class="text-[11px] text-slate-400">Mong đợi: <span class="text-emerald-300">${escapeHtml(exp)}</span></div>
                        <div class="text-[11px] text-slate-400">Thực tế: <span class="${isPass ? 'text-emerald-300' : 'text-rose-300'}">${escapeHtml(res.ok ? got : res.stderr)}</span></div>
                    </div>
                `);
            }
            const allPass = (passed === tcs.length);
            outBox.innerHTML = `
                <div class="mb-2 p-2 rounded-lg text-center font-extrabold ${allPass ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'}">
                    ${allPass ? `🎉 XUẤT SẮC! Vượt qua ${passed}/${tcs.length} Test Cases (100% PASS)` : `🧪 Kết quả: Đạt ${passed}/${tcs.length} Test Cases — Hãy kiểm tra lại các test FAIL!`}
                </div>
                <div class="space-y-1.5">${rows.join('')}</div>
            `;
        }
        async function saveHwSubmission(isSubmit) {
            const code = hwAceEditor ? hwAceEditor.getValue() : '';
            const hwExIdx = 100 + activeHwTab;
            const fd = new FormData();
            fd.append('action', 'save_submission');
            fd.append('lesson_id', activeLessonId);
            fd.append('exercise_idx', hwExIdx);
            fd.append('code_content', code);
            fd.append('is_submit', String(isSubmit));
            try {
                const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
                const data = await res.json();
                if (!data.success) throw new Error(data.message || 'Lưu thất bại');
                if (isSubmit) {
                    const prev = mySubmissionsCache[hwExIdx] || {};
                    mySubmissionsCache[hwExIdx] = {
                        ...prev,
                        status: 'submitted',
                        score: null,
                        code_content: code,
                        submitted_at: new Date().toISOString()
                    };
                    switchHwEssayTab(activeHwTab);
                }
                await loadMySubmissions(activeLessonId);
                switchHwEssayTab(activeHwTab);
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: data.message, timer: 2000, showConfirmButton: false, background: '#0f172a', color: '#fff' });
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi lưu bài', text: e.message, background: '#0f172a', color: '#fff' });
            }
        }
        function revealNextHwHint() {
            const hw = ALL_LESSONS[activeLessonId]?.homework?.essay?.[activeHwTab - 1];
            const hints = buildPythonExerciseHints(hw);
            if (!hints.length) return;
            const drawer = document.getElementById('curHwHintsDrawer');
            const list = document.getElementById('curHwHintsList');
            if (drawer) drawer.classList.remove('hidden');
            if (revealedHwHintsCount < hints.length) revealedHwHintsCount++;
            if (window.TeenSchoolsAiMentorGate) {
                window.TeenSchoolsAiMentorGate.recordHint(activeLessonId, 'homework', activeHwTab, revealedHwHintsCount, hints.length);
            }
            if (list) {
                list.innerHTML = hints.slice(0, revealedHwHintsCount).map((h, i) => `
                    <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-100"><strong class="text-amber-300">Tầng ${i + 1}:</strong> ${formatSimpleMarkdown(h)}</div>
                `).join('');
                retypeMathJax(list);
            }
            const btn = document.getElementById('btnRevealHwHint');
            if (btn) btn.textContent = `💡 Xem gợi ý (${revealedHwHintsCount}/${hints.length})`;
        }
        function askHwAiMentor() {
            const hw = ALL_LESSONS[activeLessonId]?.homework?.essay?.[activeHwTab - 1];
            const totalHints = buildPythonExerciseHints(hw).length || 3;
            const runMentor = async () => {
                const btn = document.getElementById('btnHwAiMentor');
                const drawer = document.getElementById('hwAiMentorDrawer');
                const box = document.getElementById('hwAiMentorBox');
                if (drawer) drawer.classList.remove('hidden');
                if (btn) { btn.disabled = true; btn.textContent = '⏳ Đang phân tích...'; }
                if (box) box.textContent = 'AI Mentor đang phân tích đề bài và gợi ý hướng lập trình Python...';
                const fd = new FormData();
                fd.append('action', 'ai_hint');
                fd.append('mode', 'homework');
                fd.append('lesson_id', activeLessonId);
                fd.append('exercise_idx', activeHwTab);
                fd.append('code_content', hwAceEditor ? hwAceEditor.getValue() : '');
                fd.append('verdict', '');
                fd.append('error_summary', '');
                try {
                    const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
                    const json = await res.json();
                    if (json.locked && window.TeenSchoolsAiMentorGate) {
                        if (drawer) drawer.classList.add('hidden');
                        window.TeenSchoolsAiMentorGate.showLockedNotice(json.message);
                        return;
                    }
                    if (box) {
                        box.innerHTML = json.success ? formatSimpleMarkdown(json.hint || '') : escapeHtml(json.message || 'Không thể kết nối AI Mentor.');
                        retypeMathJax(box);
                    }
                } catch (e) {
                    if (box) box.textContent = 'Lỗi kết nối AI Mentor.';
                } finally {
                    if (btn) { btn.disabled = false; btn.textContent = '🤖 AI Mentor'; }
                }
            };
            if (window.TeenSchoolsAiMentorGate && typeof window.TeenSchoolsAiMentorGate.guardOrRun === 'function') {
                window.TeenSchoolsAiMentorGate.guardOrRun(activeLessonId, 'homework', activeHwTab, totalHints, runMentor);
            } else {
                runMentor();
            }
        }
        function openHwInIde() {
            const hw = ALL_LESSONS[activeLessonId]?.homework?.essay?.[activeHwTab - 1];
            const curCode = hwAceEditor ? hwAceEditor.getValue() : '';
            if (curCode.trim()) sessionStorage.setItem('py_ide_initial_code', curCode);
            else if (hw) sessionStorage.setItem('py_ide_initial_code', `# ${hw.title}\n# ${hw.description}\n\n`);
            window.open(IDE_BASE_URL, '_blank');
        }

        const hwSampleCodeCache = {};
        function updateHwSampleCodeUI() {
            const allowedForStudent = isHwSampleAllowedForStudent(activeLessonId);
            const sub = mySubmissionsCache[100 + activeHwTab];
            const hasSubmittedHw = !!(sub && (sub.status === 'submitted' || sub.status === 'graded' || (sub.score !== null && sub.score !== undefined && sub.score !== '')));
            const canView = IS_TEACHER_AUTH || (allowedForStudent && hasSubmittedHw);
            const btn = document.getElementById('btnHwSampleCode');
            if (btn) {
                if (canView) {
                    btn.classList.remove('hidden');
                    btn.className = 'px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-300 text-xs sm:text-sm font-bold cursor-pointer transition';
                    btn.innerHTML = '💻 Code mẫu';
                    btn.title = 'Xem Code mẫu tham khảo cho bài tập này';
                } else {
                    btn.classList.add('hidden');
                }
            }
            const lbl = document.getElementById('hwSamplePolicyLessonLabel');
            if (lbl) lbl.textContent = String(activeLessonId).padStart(2, '0');
            const tBtn = document.getElementById('btnTeacherToggleHwSampleCode');
            if (tBtn) {
                tBtn.className = allowedForStudent
                    ? 'px-3 py-1 rounded-lg font-bold border cursor-pointer transition bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/45 text-emerald-300'
                    : 'px-3 py-1 rounded-lg font-bold border cursor-pointer transition bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300';
                tBtn.textContent = allowedForStudent
                    ? '🔓 Đang cho HS xem — Bấm để khóa'
                    : '🔒 Đang ẩn với HS — Bấm để cho phép';
            }
            if (!canView) {
                const drawer = document.getElementById('hwSampleCodeDrawer');
                if (drawer) drawer.classList.add('hidden');
            }
        }

        async function toggleHwSampleCode() {
            const allowedForStudent = isHwSampleAllowedForStudent(activeLessonId);
            if (!IS_TEACHER_AUTH && !allowedForStudent) {
                Swal.fire({
                    icon: 'info',
                    title: 'Chưa mở khóa Code mẫu',
                    text: 'Giáo viên chưa cho phép học sinh xem Code mẫu ở bài này. Em hãy dùng Gợi ý 3 tầng hoặc AI Mentor nhé!',
                    background: '#0f172a',
                    color: '#fff'
                });
                return;
            }
            const drawer = document.getElementById('hwSampleCodeDrawer');
            const pre = document.getElementById('hwSampleCodePre');
            const noteEl = document.getElementById('hwSampleCodeNote');
            const titleEl = document.getElementById('hwSampleCodeTitle');
            if (!drawer || !pre) return;

            if (!drawer.classList.contains('hidden')) {
                drawer.classList.add('hidden');
                return;
            }

            const cacheKey = `${activeLessonId}:${activeHwTab}`;
            const cached = hwSampleCodeCache[cacheKey];
            if (cached && IS_TEACHER_AUTH) {
                if (titleEl) titleEl.textContent = `💻 Code mẫu — ${cached.title || ('Bài ' + activeHwTab)}`;
                pre.textContent = cached.solution_code || '# Chưa có code mẫu cho bài tập này.';
                if (noteEl) {
                    if (cached.solution_note) { noteEl.textContent = cached.solution_note; noteEl.classList.remove('hidden'); }
                    else { noteEl.textContent = ''; noteEl.classList.add('hidden'); }
                }
                drawer.classList.remove('hidden');
                return;
            }

            if (titleEl) titleEl.textContent = `💻 Đang tải Code mẫu Bài ${activeHwTab}...`;
            pre.textContent = '# Đang tải mã nguồn mẫu...';
            if (noteEl) noteEl.classList.add('hidden');
            drawer.classList.remove('hidden');

            try {
                const res = await fetch(`${BASE_API_URL}?action=get_hw_sample_code&lesson_id=${activeLessonId}&exercise_idx=${activeHwTab}`);
                const json = await res.json();
                if (!json.success) {
                    drawer.classList.add('hidden');
                    if (json.locked && studentProgressCache?.hw_sample_allowed) {
                        studentProgressCache.hw_sample_allowed[activeLessonId] = false;
                        updateHwSampleCodeUI();
                    }
                    Swal.fire({ icon: 'info', title: 'Không thể xem Code mẫu', text: json.message || 'Giáo viên chưa mở quyền xem Code mẫu.', background: '#0f172a', color: '#fff' });
                    return;
                }
                hwSampleCodeCache[cacheKey] = json;
                if (titleEl) titleEl.textContent = `💻 Code mẫu — ${json.title || ('Bài ' + activeHwTab)}`;
                pre.textContent = json.solution_code || '# Chưa có code mẫu cho bài tập này.';
                if (noteEl) {
                    if (json.solution_note) { noteEl.textContent = json.solution_note; noteEl.classList.remove('hidden'); }
                    else { noteEl.textContent = ''; noteEl.classList.add('hidden'); }
                }
            } catch (e) {
                drawer.classList.add('hidden');
                Swal.fire({ icon: 'error', title: 'Lỗi tải Code mẫu', text: 'Không kết nối được tới máy chủ.', background: '#0f172a', color: '#fff' });
            }
        }

        async function toggleTeacherHwSampleCodeAccess() {
            if (!IS_TEACHER_AUTH) return;
            const nextVal = isHwSampleAllowedForStudent(activeLessonId) ? 0 : 1;
            const fd = new FormData();
            fd.append('action', 'save_hw_sample_code_access');
            fd.append('lesson_id', activeLessonId);
            fd.append('allowed', nextVal);
            try {
                const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
                const data = await res.json();
                if (data.success) {
                    studentProgressCache.hw_sample_allowed = data.hw_sample_allowed || {};
                    updateHwSampleCodeUI();
                    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: data.message, timer: 2200, showConfirmButton: false, background: '#0f172a', color: '#fff' });
                } else {
                    Swal.fire({ icon: 'error', title: data.message || 'Không lưu được cấu hình.', background: '#0f172a', color: '#fff' });
                }
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi kết nối máy chủ.', background: '#0f172a', color: '#fff' });
            }
        }

        async function copyHwSampleCode() {
            const pre = document.getElementById('hwSampleCodePre');
            if (!pre || !pre.textContent) return;
            try {
                await navigator.clipboard.writeText(pre.textContent);
                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Đã sao chép Code mẫu!', timer: 1600, showConfirmButton: false, background: '#0f172a', color: '#fff' });
            } catch (e) {}
        }

        function openHwSampleCodeInIde() {
            const pre = document.getElementById('hwSampleCodePre');
            const hw = ALL_LESSONS[activeLessonId]?.homework?.essay?.[activeHwTab - 1];
            const header = hw ? `# ${hw.title}\n` : '';
            sessionStorage.setItem('py_ide_initial_code', header + (pre ? pre.textContent : ''));
            window.open(IDE_BASE_URL, '_blank');
        }

        // ============================================================
        // ĐẢO ĐỀ TOÀN DIỆN + PHÒNG THI CHUẨN MODULE EXAMS + CHẤM SERVER
        // ============================================================
        function shuffleArr(arr) {
            const a = arr.slice();
            for (let i = a.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [a[i], a[j]] = [a[j], a[i]];
            }
            return a;
        }
        const LOCK_OPT_REGEX = /(cả\s+[a-d]|tất\s+cả|không\s+có\s+(phương\s+án|đáp\s+án|câu)|đều\s+(đúng|sai))/i;

        function toggleExamSheetSidebar(force = null) {
            const sb = document.getElementById('examSheetSidebar');
            if (!sb) return;
            if (force === true) sb.classList.remove('hidden');
            else if (force === false) sb.classList.add('hidden');
            else sb.classList.toggle('hidden');
        }
        function toggleReviewSheetSidebar(force = null) {
            const sb = document.getElementById('reviewSheetSidebar');
            if (!sb) return;
            if (force === true) sb.classList.remove('hidden');
            else if (force === false) sb.classList.add('hidden');
            else sb.classList.toggle('hidden');
        }
        function closeReviewModal() {
            document.getElementById('examReviewModal')?.classList.add('hidden');
            toggleReviewSheetSidebar(false);
        }

        function setActiveSheetCard(type, qid) {
            document.querySelectorAll('#examSheetPaletteContainer .sheet-card-active, #reviewSheetPaletteContainer .sheet-card-active')
                .forEach(el => el.classList.remove('sheet-card-active'));
            const card = document.getElementById(`sheet-card-${type}-${qid}`);
            if (card) card.classList.add('sheet-card-active');
            const revCard = document.getElementById(`review-sheet-card-${type}-${qid}`);
            if (revCard) revCard.classList.add('sheet-card-active');
        }

        function scrollElementInsideContainer(container, el) {
            if (!el) return;
            if (container) {
                const cRect = container.getBoundingClientRect();
                const eRect = el.getBoundingClientRect();
                const targetTop = container.scrollTop + (eRect.top - cRect.top) - Math.max(24, (cRect.height - eRect.height) / 3);
                container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
            } else {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }

        function scrollToExamQuestion(type, qid) {
            const el = document.getElementById(`exam-card-${type}-${qid}`);
            const box = document.getElementById('examQuestionsScrollContainer');
            if (el) {
                scrollElementInsideContainer(box, el);
                el.classList.add('ring-2', 'ring-sky-400');
                setTimeout(() => el.classList.remove('ring-2', 'ring-sky-400'), 1400);
            }
            setActiveSheetCard(type, qid);
            if (window.innerWidth < 1024) toggleExamSheetSidebar(false);
        }

        function scrollToReviewQuestion(type, qid) {
            const el = document.getElementById(`review-card-${type}-${qid}`);
            const box = document.getElementById('reviewExamScrollContainer');
            if (el) {
                scrollElementInsideContainer(box, el);
                el.classList.add('ring-2', 'ring-sky-400');
                setTimeout(() => el.classList.remove('ring-2', 'ring-sky-400'), 1400);
            }
            setActiveSheetCard(type, qid);
            if (window.innerWidth < 1024) toggleReviewSheetSidebar(false);
        }

        function formatShortAnswerInput(val) {
            if (typeof window.sanitizeShortAnswerInput === 'function') {
                return window.sanitizeShortAnswerInput(val, 48);
            }
            if (val === null || val === undefined) return '';
            return String(val).replace(/[\u2212\u2013\u2014]/g, '-').slice(0, 48);
        }

        function validateShortAnswerKey(e) {
            return true;
        }

        const PYTHON_DRAFT_USER_ID = __TSD_hoc_python[21];
        function getPythonExamDraftId(lessonId, isHomework) {
            return `python_l${lessonId}_${isHomework ? 'hw' : 'exam'}`;
        }
        function savePythonExamDraft() {
            if (!examSession || !window.TSQuizStability) return;
            window.TSQuizStability.saveDraft(PYTHON_DRAFT_USER_ID, getPythonExamDraftId(examSession.lessonId, examSession.isHomework), {
                lessonId: examSession.lessonId,
                isHomework: examSession.isHomework,
                mcq: examSession.mcq,
                tf: examSession.tf,
                short: examSession.short,
                answers: examSession.answers,
                secondsLeft: examSession.secondsLeft
            });
        }
        function hydratePythonExamSelections() {
            if (!examSession) return;
            Object.entries(examSession.answers.mcq || {}).forEach(([qid, origIdx]) => {
                setMcqAnswer(parseInt(qid, 10), parseInt(origIdx, 10), false);
            });
            Object.entries(examSession.answers.tf || {}).forEach(([qid, subMap]) => {
                Object.entries(subMap || {}).forEach(([subId, val]) => {
                    setTfAnswer(parseInt(qid, 10), subId, val, false);
                });
            });
            Object.entries(examSession.answers.short || {}).forEach(([qid, val]) => {
                if (val !== undefined && val !== null && String(val) !== '') {
                    setShortAnswer(parseInt(qid, 10), String(val), false);
                }
            });
            updateExamPalette();
        }

        function startExamSuite(isHomework = false) {
            if (isHomework) { beginExamSuite(true); return; }
            const lid = activeLessonId;
            window.TSExamGate.start({
                course: 'python',
                lessonId: lid,
                draftUser: PYTHON_DRAFT_USER_ID,
                draftId: getPythonExamDraftId(lid, false)
            }, (exam) => {
                if (lid !== activeLessonId) return;
                if (exam && ALL_LESSONS[lid]) ALL_LESSONS[lid].exam = exam;
                beginExamSuite(false);
            });
        }

        function beginExamSuite(isHomework) {
            const l = ALL_LESSONS[activeLessonId];
            const rawExam = isHomework ? l?.homework?.exam : l?.exam;
            if (!rawExam || !(rawExam.mcq_questions || []).length) {
                Swal.fire({ icon: 'warning', title: 'Chưa có bộ câu hỏi', background: '#0f172a', color: '#fff' });
                return;
            }
            // Tự động bật toàn màn hình ĐỒNG BỘ ngay khi bấm vào làm bài
            try {
                const el = document.documentElement;
                const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
                if (rfs && !document.fullscreenElement) {
                    const p = rfs.call(el);
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                }
            } catch (e) {}

            const draftId = getPythonExamDraftId(activeLessonId, Boolean(isHomework));
            const savedDraft = window.TSQuizStability ? window.TSQuizStability.loadDraft(PYTHON_DRAFT_USER_ID, draftId) : null;

            let shuffledMcq, shuffledTf, shuffledShort, restoredAnswers, restoredSeconds;
            if (savedDraft && Array.isArray(savedDraft.mcq) && savedDraft.mcq.length > 0 && savedDraft.lessonId === activeLessonId) {
                shuffledMcq = savedDraft.mcq;
                shuffledTf = Array.isArray(savedDraft.tf) ? savedDraft.tf : [];
                shuffledShort = Array.isArray(savedDraft.short) ? savedDraft.short : [];
                restoredAnswers = savedDraft.answers || { mcq: {}, tf: {}, short: {} };
                restoredSeconds = (typeof savedDraft.secondsLeft === 'number' && savedDraft.secondsLeft > 10) ? savedDraft.secondsLeft : (45 * 60);
            } else {
                const letters = ['A', 'B', 'C', 'D'];
                const subLetters = ['a', 'b', 'c', 'd'];

                // Đảo toàn diện 1 lần duy nhất cho phiên thi: thứ tự 24 MCQ + 4 phương án (khóa phương án tham chiếu), 2 câu TF + 4 ý a/b/c/d, 4 câu Short
                shuffledMcq = shuffleArr(rawExam.mcq_questions || []).map((q, idx) => {
                    const origOpts = (q.options || []).map((text, origIdx) => ({ text, origIdx }));
                    const hasLocked = origOpts.some(o => LOCK_OPT_REGEX.test(o.text));
                    const arranged = (hasLocked ? origOpts : shuffleArr(origOpts)).map((o, di) => ({
                        ...o,
                        displayLetter: letters[di] || String(di + 1)
                    }));
                    return {
                        id: q.id,
                        displayNum: idx + 1,
                        question: q.question,
                        displayOptions: arranged
                    };
                });
                const tfStart = shuffledMcq.length + 1;
                shuffledTf = shuffleArr(rawExam.true_false_questions || []).map((q, idx) => ({
                    id: q.id,
                    displayNum: tfStart + idx,
                    question: q.question || q.context || '',
                    displayItems: shuffleArr((q.items || []).map(it => ({ id: it.id, text: it.text || it.statement || '' })))
                        .map((it, si) => ({ ...it, displayLetter: subLetters[si] || it.id }))
                }));
                const shortStart = tfStart + shuffledTf.length;
                shuffledShort = shuffleArr(rawExam.short_answer_questions || []).map((q, idx) => ({
                    id: q.id,
                    displayNum: shortStart + idx,
                    question: q.question,
                    unit: q.unit || ''
                }));
                restoredAnswers = { mcq: {}, tf: {}, short: {} };
                restoredSeconds = 45 * 60;
            }

            examSession = {
                lessonId: activeLessonId,
                isHomework: Boolean(isHomework),
                mcq: shuffledMcq,
                tf: shuffledTf,
                short: shuffledShort,
                answers: {
                    mcq: { ...(restoredAnswers.mcq || {}) },
                    tf: { ...(restoredAnswers.tf || {}) },
                    short: { ...(restoredAnswers.short || {}) }
                },
                secondsLeft: restoredSeconds
            };
            examTabSwitches = 0;
            if (window.TSQuizStability) window.TSQuizStability.setExamActive(true);
            savePythonExamDraft();

            const reqPass = getLessonPassScore(activeLessonId);
            document.getElementById('examModalTitle').textContent = isHomework
                ? `BTVN Trắc nghiệm — Bài ${l.number}: ${l.title}`
                : `Kiểm tra kết thúc Bài ${l.number}: ${l.title}`;
            document.getElementById('examModalPassInfo').textContent = isHomework
                ? 'Tự luyện về nhà (Không tính mở khóa)'
                : `Điểm đạt qua bài: ≥ ${reqPass}/10`;
            document.getElementById('tabSwitchCounterBadge').classList.remove('hidden');
            document.getElementById('tabSwitchCount').textContent = '0';

            renderExamQuestionsDOM();
            hydratePythonExamSelections();
            document.getElementById('antiCheatExamModal').classList.remove('hidden');
            document.getElementById('examQuestionsScrollContainer').scrollTop = 0;

            if (window.TeenSchoolsExamLock) {
                window.TeenSchoolsExamLock.activateForCourse({
                    courseKey: 'python',
                    lessonId: activeLessonId,
                    onViolation: (cnt) => { examTabSwitches = cnt; },
                    onRequestSubmit: () => confirmSubmitExam()
                });
            } else if (!isHomework) {
                try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) {}
            }
            clearInterval(examTimerInterval);
            updateExamTimerText();
            examTimerInterval = setInterval(() => {
                if (!examSession) return;
                examSession.secondsLeft--;
                updateExamTimerText();
                if (examSession.secondsLeft <= 0) {
                    clearInterval(examTimerInterval);
                    Swal.fire({
                        icon: 'warning',
                        title: 'Hết giờ làm bài!',
                        text: 'Hệ thống đang tự động thu bài và chấm điểm.',
                        timer: 1800,
                        showConfirmButton: false,
                        background: '#0f172a',
                        color: '#fff'
                    }).then(() => submitExamToServer());
                }
            }, 1000);
        }

        function updateExamTimerText() {
            if (!examSession) return;
            const m = Math.floor(Math.max(0, examSession.secondsLeft) / 60);
            const s = Math.max(0, examSession.secondsLeft) % 60;
            const el = document.getElementById('examTimerDisplay');
            if (el) {
                el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
                el.classList.toggle('text-rose-400', examSession.secondsLeft <= 300);
            }
        }

        function renderExamQuestionsDOM() {
            // 1. Render 24 câu MCQ (không dùng chấm radio trắng mặc định của trình duyệt)
            document.getElementById('examMcqContainer').innerHTML = examSession.mcq.map((q) => `
                <div id="exam-card-mcq-${q.id}" class="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3.5 transition duration-200">
                    <div class="text-base font-bold text-white leading-relaxed">
                        <span class="text-sky-400 font-mono mr-1.5">Câu ${q.displayNum}.</span>${formatQuestionText(q.question)}
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        ${q.displayOptions.map((opt) => `
                            <button type="button" id="exam-mcq-lbl-${q.id}-${opt.origIdx}" data-orig-idx="${opt.origIdx}" aria-pressed="false"
                                onclick="setMcqAnswer(${q.id}, ${opt.origIdx}, false)"
                                class="mcq-option-label relative w-full text-left p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 flex items-start gap-3 cursor-pointer text-sm sm:text-[15px] text-slate-200 leading-relaxed transition">
                                <span class="mcq-letter-badge w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 text-sky-300 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">${opt.displayLetter}</span>
                                <span class="flex-1">${formatQuestionText(opt.text)}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            `).join('');

            // 2. Render 2 câu Đúng / Sai
            document.getElementById('examTfContainer').innerHTML = examSession.tf.map((q) => `
                <div id="exam-card-tf-${q.id}" class="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3.5 transition duration-200">
                    <div class="text-base font-bold text-white leading-relaxed">
                        <span class="text-sky-400 font-mono mr-1.5">Câu ${q.displayNum}.</span>${formatQuestionText(q.question)}
                    </div>
                    <div class="space-y-2.5">
                        ${q.displayItems.map((it) => `
                            <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm sm:text-[15px] leading-relaxed">
                                <span class="text-slate-200 flex-1"><strong class="text-sky-400 font-mono mr-1.5">${it.displayLetter})</strong>${formatQuestionText(it.text)}</span>
                                <div class="flex items-center gap-2 shrink-0 ml-auto">
                                    <button type="button" id="exam-tf-lbl-${q.id}-${it.id}-true"
                                        onclick="setTfAnswer(${q.id}, '${it.id}', true, false)"
                                        class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-slate-300 border border-slate-700 hover:border-emerald-500/70 font-semibold text-xs sm:text-sm cursor-pointer transition">Đúng</button>
                                    <button type="button" id="exam-tf-lbl-${q.id}-${it.id}-false"
                                        onclick="setTfAnswer(${q.id}, '${it.id}', false, false)"
                                        class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-slate-300 border border-slate-700 hover:border-rose-500/70 font-semibold text-xs sm:text-sm cursor-pointer transition">Sai</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('');

            // 3. Render 4 câu Trả lời ngắn (đồng bộ 2 chiều + chặn ký tự không phải số)
            document.getElementById('examShortContainer').innerHTML = examSession.short.map((q) => `
                <div id="exam-card-short-${q.id}" class="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3 transition duration-200">
                    <div class="text-base font-bold text-white leading-relaxed">
                        <span class="text-sky-400 font-mono mr-1.5">Câu ${q.displayNum}.</span>${formatQuestionText(q.question)}
                    </div>
                    <input type="text" id="exam-input-short-${q.id}" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="48"
                        onfocus="setActiveSheetCard('short', ${q.id})"
                        onkeydown="return validateShortAnswerKey(event)"
                        oninput="setShortAnswer(${q.id}, this.value, false)"
                        onpaste="setTimeout(() => setShortAnswer(${q.id}, this.value, false), 10)"
                        placeholder="Nhập đáp án số (ví dụ: 15, -2, 3.5)..."
                        class="w-full sm:w-80 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-base font-mono font-bold text-white focus:outline-none focus:border-sky-400">
                </div>
            `).join('');

            // 4. Render Phiếu trả lời tương tác 2 chiều chuẩn Module Exams (bên phải)
            const sheetBox = document.getElementById('examSheetPaletteContainer');
            if (sheetBox) {
                let sHtml = '';
                if (examSession.mcq.length) {
                    sHtml += `<div class="px-2.5 py-1 mt-1 mb-1.5 bg-slate-900 border rounded text-xs font-bold text-sky-300 uppercase tracking-wide">Phần I: Trắc nghiệm (1 – ${examSession.mcq.length})</div>`;
                    examSession.mcq.forEach(q => {
                        sHtml += `
                            <div id="sheet-card-mcq-${q.id}" onclick="scrollToExamQuestion('mcq', ${q.id})"
                                class="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-600 transition cursor-pointer flex items-center justify-between gap-1.5">
                                <div class="flex items-center gap-1.5 shrink-0">
                                    <span id="sheet-dot-mcq-${q.id}" class="w-2 h-2 rounded-full bg-slate-600 shrink-0"></span>
                                    <span class="text-xs font-bold text-slate-200 font-mono">Câu ${q.displayNum}</span>
                                    <span id="sheet-check-mcq-${q.id}" class="hidden text-emerald-400 text-xs font-bold">✓</span>
                                </div>
                                <div class="flex items-center gap-1 shrink-0" onclick="event.stopPropagation()">
                                    ${q.displayOptions.map(opt => `
                                        <button type="button" id="sheet-btn-mcq-${q.id}-${opt.origIdx}"
                                            onclick="setMcqAnswer(${q.id}, ${opt.origIdx}, true); event.stopPropagation();"
                                            class="sheet-opt-btn">${opt.displayLetter}</button>
                                    `).join('')}
                                </div>
                            </div>`;
                    });
                }
                if (examSession.tf.length) {
                    const tfStartNum = examSession.tf[0].displayNum;
                    const tfEndNum = examSession.tf[examSession.tf.length - 1].displayNum;
                    sHtml += `<div class="px-2.5 py-1 mt-3 mb-1.5 bg-slate-900 border rounded text-xs font-bold text-sky-300 uppercase tracking-wide">Phần II: Đúng / Sai (${tfStartNum} – ${tfEndNum})</div>`;
                    examSession.tf.forEach(q => {
                        sHtml += `
                            <div id="sheet-card-tf-${q.id}" onclick="scrollToExamQuestion('tf', ${q.id})"
                                class="px-2.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-600 transition cursor-pointer flex flex-col gap-1.5">
                                <div class="flex items-center justify-between">
                                    <div class="flex items-center gap-1.5">
                                        <span id="sheet-dot-tf-${q.id}" class="w-2 h-2 rounded-full bg-slate-600 shrink-0"></span>
                                        <span class="text-xs font-bold text-slate-200 font-mono">Câu ${q.displayNum}</span>
                                        <span id="sheet-check-tf-${q.id}" class="hidden text-emerald-400 text-xs font-bold">✓</span>
                                    </div>
                                    <span class="text-[11px] text-slate-400 font-mono">Đ / S</span>
                                </div>
                                <div class="grid grid-cols-2 gap-1.5" onclick="event.stopPropagation()">
                                    ${q.displayItems.map(it => `
                                        <div class="flex items-center justify-between bg-slate-950 px-2 py-1 rounded border border-slate-800">
                                            <span class="text-xs font-bold text-slate-300 font-mono">${it.displayLetter}</span>
                                            <div class="flex items-center gap-1">
                                                <button type="button" id="sheet-tf-btn-${q.id}-${it.id}-true" data-val="true"
                                                    onclick="setTfAnswer(${q.id}, '${it.id}', true, true); event.stopPropagation();"
                                                    class="tf-btn">Đ</button>
                                                <button type="button" id="sheet-tf-btn-${q.id}-${it.id}-false" data-val="false"
                                                    onclick="setTfAnswer(${q.id}, '${it.id}', false, true); event.stopPropagation();"
                                                    class="tf-btn">S</button>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>`;
                    });
                }
                if (examSession.short.length) {
                    const shStartNum = examSession.short[0].displayNum;
                    const shEndNum = examSession.short[examSession.short.length - 1].displayNum;
                    sHtml += `<div class="px-2.5 py-1 mt-3 mb-1.5 bg-slate-900 border rounded text-xs font-bold text-sky-300 uppercase tracking-wide">Phần III: Trả lời ngắn (${shStartNum} – ${shEndNum})</div>`;
                    examSession.short.forEach(q => {
                        sHtml += `
                            <div id="sheet-card-short-${q.id}" onclick="scrollToExamQuestion('short', ${q.id})"
                                class="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-600 transition cursor-pointer flex items-center justify-between gap-2">
                                <div class="flex items-center gap-1.5 shrink-0">
                                    <span id="sheet-dot-short-${q.id}" class="w-2 h-2 rounded-full bg-slate-600 shrink-0"></span>
                                    <span class="text-xs font-bold text-slate-200 font-mono">Câu ${q.displayNum}</span>
                                    <span id="sheet-check-short-${q.id}" class="hidden text-emerald-400 text-xs font-bold">✓</span>
                                </div>
                                <div class="shrink-0" onclick="event.stopPropagation()">
                                    <input type="text" id="sheet-input-short-${q.id}" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="48"
                                        onfocus="setActiveSheetCard('short', ${q.id})"
                                        onkeydown="return validateShortAnswerKey(event)"
                                        oninput="setShortAnswer(${q.id}, this.value, true)"
                                        onpaste="setTimeout(() => setShortAnswer(${q.id}, this.value, true), 10)"
                                        placeholder="Nhập số..."
                                        class="w-24 rounded-md border px-2 py-1 text-xs font-mono font-bold outline-none sa-student-input">
                                </div>
                            </div>`;
                    });
                }
                sheetBox.innerHTML = sHtml;
            }

            updateExamPalette();
            retypeMathJax(document.getElementById('examQuestionsScrollContainer'));
        }

        function setMcqAnswer(qid, origIdx, isFromSheet = false) {
            if (!examSession) return;
            examSession.answers.mcq[qid] = origIdx;

            [0, 1, 2, 3].forEach(idx => {
                const btn = document.getElementById(`sheet-btn-mcq-${qid}-${idx}`);
                if (btn) btn.classList.toggle('selected', idx === origIdx);
            });

            const qCard = document.getElementById(`exam-card-mcq-${qid}`);
            if (qCard) {
                qCard.querySelectorAll('.mcq-option-label').forEach(lbl => {
                    const isSel = parseInt(lbl.getAttribute('data-orig-idx'), 10) === origIdx;
                    const badge = lbl.querySelector('.mcq-letter-badge');
                    lbl.setAttribute('aria-pressed', isSel ? 'true' : 'false');
                    if (isSel) {
                        lbl.classList.add('border-sky-500', 'bg-sky-500/15', 'text-white');
                        lbl.classList.remove('border-slate-800', 'bg-slate-950', 'text-slate-200');
                        if (badge) badge.className = 'mcq-letter-badge w-7 h-7 rounded-lg bg-sky-500 border border-sky-400 text-slate-950 font-mono font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5';
                    } else {
                        lbl.classList.remove('border-sky-500', 'bg-sky-500/15', 'text-white');
                        lbl.classList.add('border-slate-800', 'bg-slate-950', 'text-slate-200');
                        if (badge) badge.className = 'mcq-letter-badge w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 text-sky-300 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5';
                    }
                });
            }

            if (isFromSheet) scrollToExamQuestion('mcq', qid);
            else setActiveSheetCard('mcq', qid);
            updateExamPalette();
            savePythonExamDraft();
        }

        function setTfAnswer(qid, subId, val, isFromSheet = false) {
            if (!examSession) return;
            const boolVal = Boolean(val === true || val === 'true');
            if (!examSession.answers.tf[qid]) examSession.answers.tf[qid] = {};
            examSession.answers.tf[qid][subId] = boolVal;

            const sTrue = document.getElementById(`sheet-tf-btn-${qid}-${subId}-true`);
            const sFalse = document.getElementById(`sheet-tf-btn-${qid}-${subId}-false`);
            if (sTrue && sFalse) {
                sTrue.classList.toggle('selected', boolVal === true);
                sFalse.classList.toggle('selected', boolVal === false);
            }

            const qTrue = document.getElementById(`exam-tf-lbl-${qid}-${subId}-true`);
            const qFalse = document.getElementById(`exam-tf-lbl-${qid}-${subId}-false`);
            if (qTrue && qFalse) {
                qTrue.className = boolVal
                    ? 'px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white border border-emerald-400 font-bold text-xs sm:text-sm cursor-pointer transition'
                    : 'px-3.5 py-1.5 rounded-lg bg-slate-900 text-slate-300 border border-slate-700 hover:border-emerald-500/70 font-semibold text-xs sm:text-sm cursor-pointer transition';
                qFalse.className = !boolVal
                    ? 'px-3.5 py-1.5 rounded-lg bg-rose-600 text-white border border-rose-400 font-bold text-xs sm:text-sm cursor-pointer transition'
                    : 'px-3.5 py-1.5 rounded-lg bg-slate-900 text-slate-300 border border-slate-700 hover:border-rose-500/70 font-semibold text-xs sm:text-sm cursor-pointer transition';
            }

            if (isFromSheet) scrollToExamQuestion('tf', qid);
            else setActiveSheetCard('tf', qid);
            updateExamPalette();
            savePythonExamDraft();
        }

        function setShortAnswer(qid, val, isFromSheet = false) {
            if (!examSession) return;
            const clean = formatShortAnswerInput(val);
            examSession.answers.short[qid] = clean;
            const inpQ = document.getElementById(`exam-input-short-${qid}`);
            const inpS = document.getElementById(`sheet-input-short-${qid}`);
            if (inpQ && inpQ.value !== clean) inpQ.value = clean;
            if (inpS && inpS.value !== clean) inpS.value = clean;
            setActiveSheetCard('short', qid);
            updateExamPalette();
            savePythonExamDraft();
        }

        function countAnsweredQuestions() {
            if (!examSession) return { answered: 0, total: 30 };
            let answered = 0;
            const total = examSession.mcq.length + examSession.tf.length + examSession.short.length;
            examSession.mcq.forEach(q => { if (examSession.answers.mcq[q.id] !== undefined) answered++; });
            examSession.tf.forEach(q => { if (Object.keys(examSession.answers.tf[q.id] || {}).length === 4) answered++; });
            examSession.short.forEach(q => {
                const v = formatShortAnswerInput(examSession.answers.short[q.id] || '');
                const nv = (typeof window.normalizeShortAnswer === 'function') ? window.normalizeShortAnswer(v) : v.replace(/,/g, '.').trim();
                if (nv !== '' && nv !== '-' && nv !== '+' && nv !== '.' && nv !== '-.' && nv !== '+.') answered++;
            });
            return { answered, total };
        }

        function updateExamPalette() {
            if (!examSession) return;
            let answered = 0;
            examSession.mcq.forEach(q => {
                const done = examSession.answers.mcq[q.id] !== undefined;
                if (done) answered++;
                const card = document.getElementById(`sheet-card-mcq-${q.id}`);
                const dot = document.getElementById(`sheet-dot-mcq-${q.id}`);
                const chk = document.getElementById(`sheet-check-mcq-${q.id}`);
                if (card) card.classList.toggle('border-emerald-500/50', done);
                if (dot) dot.className = `w-2 h-2 rounded-full shrink-0 ${done ? 'bg-emerald-400' : 'bg-slate-600'}`;
                if (chk) chk.classList.toggle('hidden', !done);
            });
            examSession.tf.forEach(q => {
                const doneCnt = Object.keys(examSession.answers.tf[q.id] || {}).length;
                const done = doneCnt === 4;
                if (done) answered++;
                const card = document.getElementById(`sheet-card-tf-${q.id}`);
                const dot = document.getElementById(`sheet-dot-tf-${q.id}`);
                const chk = document.getElementById(`sheet-check-tf-${q.id}`);
                if (card) card.classList.toggle('border-emerald-500/50', done);
                if (dot) dot.className = `w-2 h-2 rounded-full shrink-0 ${done ? 'bg-emerald-400' : (doneCnt > 0 ? 'bg-sky-400' : 'bg-slate-600')}`;
                if (chk) chk.classList.toggle('hidden', !done);
            });
            examSession.short.forEach(q => {
                const v = formatShortAnswerInput(examSession.answers.short[q.id] || '');
                const nv = (typeof window.normalizeShortAnswer === 'function') ? window.normalizeShortAnswer(v) : v.replace(/,/g, '.').trim();
                const done = nv !== '' && nv !== '-' && nv !== '+' && nv !== '.' && nv !== '-.' && nv !== '+.';
                if (done) answered++;
                const card = document.getElementById(`sheet-card-short-${q.id}`);
                const dot = document.getElementById(`sheet-dot-short-${q.id}`);
                const chk = document.getElementById(`sheet-check-short-${q.id}`);
                if (card) card.classList.toggle('border-emerald-500/50', done);
                if (dot) dot.className = `w-2 h-2 rounded-full shrink-0 ${done ? 'bg-emerald-400' : 'bg-slate-600'}`;
                if (chk) chk.classList.toggle('hidden', !done);
            });
            const cntEl = document.getElementById('examAnsweredCount');
            if (cntEl) cntEl.textContent = String(answered);
        }

        // Chống chuyển tab, khóa phím Windows/F1-F12/Tab/Esc/Alt/Ctrl & khóa chuột phải/sao chép
        // được quản lý tập trung bởi window.TeenSchoolsExamLock (includes/exam_anticheat_lock.php)

        async function confirmCancelExam() {
            if (typeof Swal !== 'undefined') {
                const cf = await Swal.fire({
                    icon: 'warning',
                    title: 'Thoát khỏi phòng thi?',
                    text: 'Các đáp án đã chọn chưa nộp sẽ không được lưu.',
                    showCancelButton: true,
                    confirmButtonText: 'Thoát ngay',
                    cancelButtonText: 'Tiếp tục làm',
                    confirmButtonColor: '#e11d48',
                    cancelButtonColor: '#334155',
                    background: '#0f172a',
                    color: '#fff'
                });
                if (cf.isConfirmed) closeExamModal();
                else window.TeenSchoolsExamLock?.relock();
            } else if (window.confirm('Thoát khỏi phòng thi? Bài làm chưa nộp sẽ không được lưu.')) {
                closeExamModal();
            }
        }

        function closeExamModal() {
            clearInterval(examTimerInterval);
            if (examSession && window.TSQuizStability) {
                window.TSQuizStability.clearDraft(PYTHON_DRAFT_USER_ID, getPythonExamDraftId(examSession.lessonId, examSession.isHomework));
                window.TSQuizStability.setExamActive(false);
            }
            examSession = null;
            document.getElementById('antiCheatExamModal')?.classList.add('hidden');
            toggleExamSheetSidebar(false);
            if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') {
                window.TeenSchoolsExamLock.deactivate(true);
            } else {
                try { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); } catch (e) {}
            }
        }

        async function confirmSubmitExam() {
            if (!examSession) return;
            const { answered, total } = countAnsweredQuestions();
            const unDone = Math.max(0, total - answered);
            const warnHtml = unDone > 0
                ? `<p class="mb-2">Đã hoàn thành <strong>${answered}/${total}</strong> câu hỏi.</p><p class="text-rose-400 font-bold text-sm">Còn ${unDone} câu chưa trả lời sẽ bị tính 0 điểm.</p>`
                : `<p class="mb-2">Đã hoàn thành đủ <strong>${answered}/${total}</strong> câu hỏi.</p><p class="text-emerald-400 font-semibold text-sm">Sẵn sàng nộp bài và chấm điểm trên máy chủ.</p>`;

            if (typeof Swal !== 'undefined') {
                const cf = await Swal.fire({
                    icon: unDone > 0 ? 'warning' : 'question',
                    title: 'Xác nhận nộp bài?',
                    html: warnHtml,
                    showCancelButton: true,
                    confirmButtonText: 'Xác nhận nộp bài',
                    cancelButtonText: 'Kiểm tra lại',
                    confirmButtonColor: '#0284c7',
                    cancelButtonColor: '#334155',
                    background: '#0f172a',
                    color: '#fff'
                });
                if (cf.isConfirmed) await submitExamToServer();
                else window.TeenSchoolsExamLock?.relock();
            } else if (window.confirm(`Xác nhận nộp bài (${answered}/${total} câu đã làm)?`)) {
                await submitExamToServer();
            }
        }

        async function submitExamToServer() {
            if (!examSession) return;
            const snap = examSession;
            clearInterval(examTimerInterval);

            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: 'Đang chấm điểm bài thi...',
                    text: 'Hệ thống đang chấm điểm trên máy chủ và đồng bộ kết quả.',
                    allowOutsideClick: false,
                    didOpen: () => Swal.showLoading(),
                    background: '#0f172a',
                    color: '#fff'
                });
            }

            const fd = new FormData();
            fd.append('action', 'submit_exam');
            fd.append('lesson_id', snap.lessonId);
            fd.append('class_id', CLASS_ID);
            fd.append('is_homework', snap.isHomework ? '1' : '0');
            fd.append('tab_switches', String(examTabSwitches));
            fd.append('answers', JSON.stringify(snap.answers));
            const sm = {
                version: 1,
                mcqIds: (snap.mcq || []).map(q => q.id),
                mcqOpts: Object.fromEntries((snap.mcq || []).map(q => [String(q.id), (q.displayOptions || []).map(o => o.origIdx)])),
                tfIds: (snap.tf || []).map(q => q.id),
                tfItems: Object.fromEntries((snap.tf || []).map(q => [String(q.id), (q.displayItems || []).map(it => it.id)])),
                shortIds: (snap.short || []).map(q => q.id)
            };
            fd.append('shuffle_map_json', JSON.stringify(sm));
            if (!snap.isHomework) fd.append('exam_attempt', window.TSExamGate.attempt('python', snap.lessonId));

            try {
                const res = await fetch(BASE_API_URL, { method: 'POST', body: fd });
                const data = await res.json();
                closeExamModal();
                if (!data.success) throw new Error(data.message || 'Nộp bài thất bại');

                await loadStudentProgress();

                const bd = data.breakdown || {};
                const extraLine = snap.isHomework
                    ? `<p class="text-xs text-sky-300 mt-1">Mục tiêu BTVN: <strong>≥ ${data.hw_pass_score_required ?? 7.5}đ</strong> • Điểm cộng: <strong>${escapeHtml(data.bonus_summary || '+0 điểm')}</strong> • Lượt làm: <strong>${data.homework_attempts || 1}</strong></p>`
                    : `<p class="text-xs text-sky-300 mt-1">Điểm cộng: <strong>${escapeHtml(data.bonus_summary || '+0 điểm')}</strong> • Lượt thi: <strong>${data.exam_attempts || 1}</strong></p>`;
                const isTargetMet = snap.isHomework ? Boolean(data.is_hw_passed) : Boolean(data.is_passed);
                const canReviewNow = IS_TEACHER_AUTH || Boolean(data.answer_key_unlocked);
                const rwHtml = (!snap.isHomework && typeof window.tsBuildRewardBannerHtml === 'function')
                    ? window.tsBuildRewardBannerHtml(data.reward_info, { theme: 'dark' })
                    : '';
                const lockNote = (!canReviewNow && data.answer_key_unlock?.reason)
                    ? `<p class="text-xs text-amber-300">${escapeHtml(data.answer_key_unlock.reason)}</p>`
                    : '';

                const rChoice = await Swal.fire({
                    icon: isTargetMet ? 'success' : 'info',
                    title: `Điểm số: ${data.score} / 10`,
                    html: `
                        <div class="text-sm text-slate-200 space-y-2.5">
                            <p>${escapeHtml(data.message)}</p>
                            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono flex justify-around">
                                <span>MCQ: <strong class="text-white">${bd.mcq ?? 0}đ</strong></span>
                                <span>Đ/S: <strong class="text-white">${bd.true_false ?? 0}đ</strong></span>
                                <span>TLN: <strong class="text-white">${bd.short ?? 0}đ</strong></span>
                            </div>
                            ${extraLine}
                            ${rwHtml}
                            ${lockNote}
                        </div>`,
                    showCancelButton: canReviewNow,
                    confirmButtonText: canReviewNow ? 'Hướng dẫn giải' : 'Đóng',
                    cancelButtonText: 'Về trang học',
                    confirmButtonColor: '#0284c7',
                    cancelButtonColor: '#334155',
                    background: '#0f172a',
                    color: '#fff'
                });
                if (canReviewNow && rChoice.isConfirmed) {
                    reviewExamResult(snap.isHomework);
                }
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi nộp bài', text: e.message, background: '#0f172a', color: '#fff' });
            }
        }

        async function reviewExamResult(isHomework = false) {
            if (!IS_TEACHER_AUTH) {
                const p = studentProgressCache?.progress?.[activeLessonId] || {};
                if (isHomework) {
                    const reqHwPass = getLessonHwPassScore(activeLessonId);
                    const hwBest = (p.homework_exam_score !== null && p.homework_exam_score !== undefined) ? parseFloat(p.homework_exam_score) : 0;
                    const hwAtt = parseInt(p.homework_attempts || 0, 10) || (hwBest > 0 ? 1 : 0);
                    const isHwPassed = Boolean((p.is_hw_passed || (p.homework_exam_score !== null && hwBest >= reqHwPass)) && hwAtt >= 3);
                    if (!isHwPassed) {
                        Swal.fire({
                            icon: 'info',
                            title: 'Chưa mở khóa hướng dẫn giải BTVN',
                            text: `Em cần làm từ 3 lần trở lên (hiện tại: ${hwAtt}/3) VÀ đạt từ ${reqHwPass}/10 điểm ở BTVN trắc nghiệm để mở khóa Hướng dẫn giải BTVN!`,
                            background: '#0f172a',
                            color: '#fff'
                        });
                        return;
                    }
                } else {
                    const reqPass = getLessonPassScore(activeLessonId);
                    const best = (p.exam_score !== null && p.exam_score !== undefined) ? parseFloat(p.exam_score) : 0;
                    const att = parseInt(p.exam_attempts || 0, 10) || (best > 0 ? 1 : 0);
                    const isPassed = Boolean((p.is_passed || p.is_completed || best >= reqPass) && att >= 3);
                    if (!isPassed) {
                        Swal.fire({
                            icon: 'info',
                            title: 'Chưa mở khóa xem lại bài thi',
                            text: `Em cần làm từ 3 lần trở lên (hiện tại: ${att}/3) VÀ đạt từ ${reqPass}/10 điểm ở Bài kiểm tra kết thúc bài học để mở khóa Hướng dẫn giải!`,
                            background: '#0f172a',
                            color: '#fff'
                        });
                        return;
                    }
                }
            }
            const url = `${BASE_API_URL}?action=get_exam_submission&lesson_id=${activeLessonId}&is_homework=${isHomework ? 1 : 0}${viewingStudentId ? `&student_id=${viewingStudentId}` : ''}`;
            try {
                const res = await fetch(url);
                const data = await res.json();
                if (!data.success) {
                    Swal.fire({ icon: 'info', title: 'Chưa thể xem lại', text: data.message, background: '#0f172a', color: '#fff' });
                    return;
                }
                const cfg = data.exam_config || {};
                const det = data.answers?.details || {};
                const sm = data.shuffle_map || data.answers?.shuffle_map || null;
                const orderByIds = (list, ids) => {
                    if (!Array.isArray(ids) || ids.length !== (list || []).length) return list || [];
                    const mp = {};
                    (list || []).forEach(x => { mp[String(x.id)] = x; });
                    const ord = ids.map(id => mp[String(id)]).filter(Boolean);
                    return ord.length === list.length ? ord : list;
                };
                const labels = ['A', 'B', 'C', 'D'];
                const subLabels = ['a', 'b', 'c', 'd'];

                document.getElementById('reviewModalTitle').textContent = (isHomework ? 'Hướng dẫn giải BTVN Trắc nghiệm' : 'Xem lại Bài kiểm tra') + ` — Bài ${String(activeLessonId).padStart(2, '0')}`;
                document.getElementById('reviewModalSub').textContent = `${data.student_name || ''} • Điểm: ${data.score}/10`;

                let html = '';
                let sheetHtml = '';

                // Phần I: MCQ
                const mcqList = orderByIds(cfg.mcq_questions || [], sm?.mcqIds);
                html += `<div class="space-y-4"><div class="px-4 py-2 rounded-xl bg-slate-900 border text-sm font-mono font-bold text-sky-300">PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN (${mcqList.length} CÂU)</div>`;
                sheetHtml += `<div class="px-2.5 py-1 mt-1 mb-1 bg-slate-900 border rounded text-xs font-bold text-sky-300 uppercase">Phần I (1 – ${mcqList.length})</div>`;
                mcqList.forEach((q, i) => {
                    const d = det.mcq?.[q.id] || {};
                    const corr = Number(q.correct);
                    const uAns = (d.user_ans !== undefined && d.user_ans !== null && d.user_ans >= 0) ? Number(d.user_ans) : null;
                    const isRight = (uAns !== null && uAns === corr);
                    const rawOpts = q.options || [];
                    const optOrder = (sm?.mcqOpts && Array.isArray(sm.mcqOpts[String(q.id)]) && sm.mcqOpts[String(q.id)].length === rawOpts.length)
                        ? sm.mcqOpts[String(q.id)]
                        : rawOpts.map((_, oi) => oi);
                    const dispU = uAns !== null ? optOrder.indexOf(uAns) : -1;
                    const dispC = optOrder.indexOf(corr);
                    sheetHtml += `
                        <div id="review-sheet-card-mcq-${q.id}" onclick="scrollToReviewQuestion('mcq', ${q.id})"
                            class="px-2.5 py-1.5 rounded-lg bg-slate-900 border ${isRight ? 'border-emerald-500/50' : (uAns !== null ? 'border-rose-500/50' : 'border-slate-800')} cursor-pointer flex items-center justify-between text-xs font-mono">
                            <span class="flex items-center gap-1.5 text-slate-200 font-bold"><span class="w-2 h-2 rounded-full ${isRight ? 'bg-emerald-400' : (uAns !== null ? 'bg-rose-400' : 'bg-slate-600')}"></span>Câu ${i + 1}</span>
                            <span class="${isRight ? 'text-emerald-400' : (uAns !== null ? 'text-rose-400' : 'text-slate-500')} font-bold">${dispU >= 0 ? labels[dispU] : '-'} / ${dispC >= 0 ? labels[dispC] : labels[corr]}</span>
                        </div>`;
                    html += `<div id="review-card-mcq-${q.id}" class="p-4 sm:p-5 rounded-2xl bg-slate-900 border ${isRight ? 'border-emerald-500/35' : (uAns !== null ? 'border-rose-500/35' : 'border-slate-800')} space-y-3 text-sm">
                        <div class="font-bold text-white text-base leading-relaxed"><span class="text-sky-400 font-mono mr-1.5">Câu ${i + 1}.</span>${formatQuestionText(q.question)}</div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            ${optOrder.map((origOi, dispOi) => {
                                const o = rawOpts[origOi];
                                const isC = origOi === corr;
                                const isU = uAns === origOi;
                                const cls = isC ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-200 font-semibold' : (isU ? 'bg-rose-500/15 border-rose-500/60 text-rose-200' : 'bg-slate-950 border-slate-800 text-slate-400');
                                return `<div class="p-3 rounded-xl border ${cls}">${labels[dispOi]}. ${formatQuestionText(o)} ${isC ? '✓' : (isU ? '✕' : '')}</div>`;
                            }).join('')}
                        </div>
                        ${q.explanation ? `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-slate-300"><strong class="text-sky-300">Hướng dẫn giải:</strong> ${formatQuestionText(q.explanation)}</div>` : ''}
                    </div>`;
                });
                html += '</div>';

                // Phần II: Đúng / Sai
                const tfList = orderByIds(cfg.true_false_questions || [], sm?.tfIds);
                const tfStart = mcqList.length + 1;
                html += `<div class="space-y-4 pt-4 border-t border-slate-800"><div class="px-4 py-2 rounded-xl bg-slate-900 border text-sm font-mono font-bold text-sky-300">PHẦN II: TRẮC NGHIỆM ĐÚNG / SAI (${tfList.length} CÂU)</div>`;
                sheetHtml += `<div class="px-2.5 py-1 mt-2.5 mb-1 bg-slate-900 border rounded text-xs font-bold text-sky-300 uppercase">Phần II (${tfStart} – ${tfStart + tfList.length - 1})</div>`;
                tfList.forEach((q, i) => {
                    const d = det.tf?.[q.id] || {};
                    const itemsDet = d.items || {};
                    const cc = d.correct_count ?? null;
                    const ordItems = orderByIds(q.items || [], sm?.tfItems?.[String(q.id)]);
                    sheetHtml += `
                        <div id="review-sheet-card-tf-${q.id}" onclick="scrollToReviewQuestion('tf', ${q.id})"
                            class="px-2.5 py-1.5 rounded-lg bg-slate-900 border ${cc === 4 ? 'border-emerald-500/50' : (cc !== null ? 'border-slate-700' : 'border-slate-800')} cursor-pointer flex items-center justify-between text-xs font-mono">
                            <span class="flex items-center gap-1.5 text-slate-200 font-bold"><span class="w-2 h-2 rounded-full ${cc === 4 ? 'bg-emerald-400' : (cc !== null ? 'bg-sky-400' : 'bg-slate-600')}"></span>Câu ${tfStart + i}</span>
                            <span class="text-slate-300 font-bold">${cc !== null ? `${cc}/4 ý` : 'Đáp án'}</span>
                        </div>`;
                    html += `<div id="review-card-tf-${q.id}" class="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-sm">
                        <div class="font-bold text-white text-base leading-relaxed"><span class="text-sky-400 font-mono mr-1.5">Câu ${tfStart + i}.</span>${formatQuestionText(q.question || q.context)}</div>
                        <div class="space-y-2">
                        ${ordItems.map((it, si) => {
                            const ud = itemsDet[it.id];
                            const dispSl = subLabels[si] || it.id;
                            return `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <span class="text-slate-200"><strong class="text-sky-400 font-mono mr-1">${escapeHtml(dispSl)})</strong> ${formatQuestionText(it.text || it.statement)}</span>
                                <span class="shrink-0 font-mono text-xs sm:text-sm font-bold ${it.is_true ? 'text-emerald-400' : 'text-rose-400'}">Đáp án: ${it.is_true ? 'ĐÚNG' : 'SAI'}${ud && ud.user_ans !== null && ud.user_ans !== undefined ? ` • Chọn: ${ud.user_ans ? 'Đ' : 'S'}` : ''}</span>
                            </div>`;
                        }).join('')}
                        </div>
                        ${q.explanation ? `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-slate-300"><strong class="text-sky-300">Hướng dẫn giải:</strong> ${formatQuestionText(q.explanation)}</div>` : ''}
                    </div>`;
                });
                html += '</div>';

                // Phần III: Trả lời ngắn
                const shList = orderByIds(cfg.short_answer_questions || [], sm?.shortIds);
                const shStart = tfStart + tfList.length;
                html += `<div class="space-y-4 pt-4 border-t border-slate-800"><div class="px-4 py-2 rounded-xl bg-slate-900 border text-sm font-mono font-bold text-sky-300">PHẦN III: TRẢ LỜI NGẮN (${shList.length} CÂU)</div>`;
                sheetHtml += `<div class="px-2.5 py-1 mt-2.5 mb-1 bg-slate-900 border rounded text-xs font-bold text-sky-300 uppercase">Phần III (${shStart} – ${shStart + shList.length - 1})</div>`;
                shList.forEach((q, i) => {
                    const d = det.short?.[q.id] || {};
                    const accList = (Array.isArray(q.accepted_answers) && q.accepted_answers.length > 0)
                        ? q.accepted_answers
                        : [q.correct_answer || q.answer].filter(Boolean);
                    const acc = accList.join(' | ');
                    const hasU = d.user_ans !== undefined && String(d.user_ans).trim() !== '';
                    const isRight = (typeof d.is_correct === 'boolean')
                        ? d.is_correct
                        : (hasU && typeof window.compareShortAnswers === 'function' ? window.compareShortAnswers(accList, d.user_ans) : false);
                    sheetHtml += `
                        <div id="review-sheet-card-short-${q.id}" onclick="scrollToReviewQuestion('short', ${q.id})"
                            class="px-2.5 py-1.5 rounded-lg bg-slate-900 border ${isRight ? 'border-emerald-500/50' : (hasU ? 'border-rose-500/50' : 'border-slate-800')} cursor-pointer flex items-center justify-between text-xs font-mono">
                            <span class="flex items-center gap-1.5 text-slate-200 font-bold"><span class="w-2 h-2 rounded-full ${isRight ? 'bg-emerald-400' : (hasU ? 'bg-rose-400' : 'bg-slate-600')}"></span>Câu ${shStart + i}</span>
                            <span class="${isRight ? 'text-emerald-400' : (hasU ? 'text-rose-400' : 'text-slate-500')} font-bold">${hasU ? escapeHtml(d.user_ans) : '-'}</span>
                        </div>`;
                    html += `<div id="review-card-short-${q.id}" class="p-4 sm:p-5 rounded-2xl bg-slate-900 border ${isRight ? 'border-emerald-500/35' : (hasU ? 'border-rose-500/35' : 'border-slate-800')} space-y-2.5 text-sm">
                        <div class="font-bold text-white text-base leading-relaxed"><span class="text-sky-400 font-mono mr-1.5">Câu ${shStart + i}.</span>${formatQuestionText(q.question)}</div>
                        <div class="font-mono text-sm"><span class="text-emerald-400 font-bold">Đáp án đúng: ${escapeHtml(acc)}</span>${d.user_ans !== undefined ? ` • <span class="${isRight ? 'text-emerald-300' : 'text-rose-300'}">Đã nhập: ${escapeHtml(d.user_ans || '(trống)')}</span>` : ''}</div>
                        ${q.explanation ? `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-slate-300"><strong class="text-sky-300">Hướng dẫn giải:</strong> ${formatQuestionText(q.explanation)}</div>` : ''}
                    </div>`;
                });
                html += '</div>';

                document.getElementById('reviewModalBody').innerHTML = html;
                const revSheet = document.getElementById('reviewSheetPaletteContainer');
                if (revSheet) revSheet.innerHTML = sheetHtml;
                document.getElementById('examReviewModal').classList.remove('hidden');
                const sc = document.getElementById('reviewExamScrollContainer');
                if (sc) sc.scrollTop = 0;
                retypeMathJax(document.getElementById('reviewModalBody'));
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi xem lại', text: e.message, background: '#0f172a', color: '#fff' });
            }
        }

        // ============================================================
        // HỆ THỐNG TRÌNH CHIẾU SLIDE CHUẨN + TƯƠNG THÍCH 100% HDMI EXTEND
        // ============================================================
        function collectPresentationSlides() {
            const slides = [];
            const sec1 = document.getElementById('python-section-1');
            const sec2 = document.getElementById('python-section-2');
            const sec3 = document.getElementById('python-section-3');
            const sec4 = document.getElementById('python-section-4');
            const sec5 = document.getElementById('python-section-5');

            if (sec1) {
                const tSecs = Array.from(sec1.querySelectorAll('#theorySectionsContainer > section'));
                tSecs.forEach((el, i) => slides.push({ parent: sec1, el, sectionKey: '1', label: `I. Lý thuyết (${i + 1}/${tSecs.length})` }));
            }
            if (sec2) slides.push({ parent: sec2, el: sec2, sectionKey: '2', label: 'II. Code mẫu minh họa' });
            if (sec3) slides.push({ parent: sec3, el: sec3, sectionKey: '3', label: 'III. Bài thực hành (5 mức)' });
            if (sec4) slides.push({ parent: sec4, el: sec4, sectionKey: '4', label: 'IV. Kiểm tra kết thúc bài' });
            if (sec5) slides.push({ parent: sec5, el: sec5, sectionKey: '5', label: 'V. Bài tập về nhà' });
            return slides;
        }

        function restoreAllSlideVisibility() {
            ['python-section-1', 'python-section-2', 'python-section-3', 'python-section-4', 'python-section-5'].forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                el.classList.remove('pres-slide-hidden', 'pres-slide-anim-next', 'pres-slide-anim-prev', 'pres-slide-anim-fade', 'pres-slide-measuring');
                el.style.removeProperty('overflow-y');
                el.style.removeProperty('--pres-img-maxh');
                el.querySelectorAll('.pres-slide-hidden').forEach(ch => ch.classList.remove('pres-slide-hidden'));
            });
        }

        function updatePresentationHeader() {
            const l = ALL_LESSONS[activeLessonId];
            if (!l) return;
            const el = document.getElementById('presLessonTitleDisplay');
            if (el) el.textContent = `${String(l.category || 'PYTHON').toUpperCase()} — BÀI ${l.number}: ${String(l.title || '').toUpperCase()}`;
            renderPresentationLessonDrawer();
        }

        function updatePresentationStepBadge(cur, total, label) {
            const b = document.getElementById('presStepBadge');
            if (b) b.textContent = label ? `Slide ${cur}/${total} • ${label}` : `Slide ${cur}/${total}`;
            const pf = document.getElementById('presProgressFill');
            if (pf) pf.style.width = `${Math.min(100, Math.max(0, (cur / total) * 100)).toFixed(1)}%`;
        }

        async function showPresentationSlide(idx, direction = 'fade') {
            if (!isPresentationActive) return;
            if (!presSlides.length) presSlides = collectPresentationSlides();
            if (!presSlides.length) return;
            const prevIdx = currentPresSlideIdx;
            idx = Math.max(0, Math.min(idx, presSlides.length - 1));
            if (direction === 'auto') direction = idx > prevIdx ? 'next' : (idx < prevIdx ? 'prev' : 'fade');
            currentPresSlideIdx = idx;
            const myToken = ++presRenderToken;

            const active = presSlides[idx];
            ['python-section-1', 'python-section-2', 'python-section-3', 'python-section-4', 'python-section-5'].forEach(id => {
                const s = document.getElementById(id);
                if (s) s.classList.add('pres-slide-hidden');
            });
            presSlides.forEach(s => { if (s.el && s.el !== s.parent) s.el.classList.add('pres-slide-hidden'); });

            active.parent.classList.add('pres-slide-measuring');
            active.parent.classList.remove('pres-slide-hidden', 'pres-slide-anim-next', 'pres-slide-anim-prev', 'pres-slide-anim-fade');
            active.el.classList.remove('pres-slide-hidden');
            active.parent.scrollTop = 0;

            updatePresentationStepBadge(idx + 1, presSlides.length, active.label);

            // Resize Ace Editors khi hiện slide & đảm bảo MathJax đã render xong trước khi đo chiều cao
            Object.values(inlineAceInstances).forEach(ed => { try { ed.resize(); } catch (e) {} });
            if (window.MathJax && window.MathJax.typesetPromise) {
                try { await window.MathJax.typesetPromise([active.parent]); } catch (e) {}
            }

            // Tự động co nhẹ hình/zoom nếu tràn chiều cao màn hình
            document.body.style.setProperty('--pres-zoom', currentPresZoom);
            active.parent.style.setProperty('--pres-img-maxh', '42vh');
            const imgSteps = ['36vh', '30vh', '24vh'];
            for (const st of imgSteps) {
                if (active.parent.scrollHeight <= active.parent.clientHeight + 4) break;
                active.parent.style.setProperty('--pres-img-maxh', st);
            }
            let z = currentPresZoom;
            let guard = 0;
            while (active.parent.scrollHeight > active.parent.clientHeight + 6 && z > 0.88 && guard < 12) {
                z = Math.round((z - 0.03) * 100) / 100;
                document.body.style.setProperty('--pres-zoom', z);
                guard++;
            }

            requestAnimationFrame(() => {
                if (myToken !== presRenderToken || !isPresentationActive) return;
                active.parent.classList.remove('pres-slide-measuring');
                const anim = direction === 'next' ? 'pres-slide-anim-next' : (direction === 'prev' ? 'pres-slide-anim-prev' : 'pres-slide-anim-fade');
                void active.parent.offsetWidth;
                active.parent.classList.add(anim);
            });
        }

        async function rebuildAndShowPresentationSlide(targetIdx = 0) {
            presSlides = collectPresentationSlides();
            await showPresentationSlide(targetIdx, 'fade');
        }

        async function enterPresentationMode() {
            if (currentView !== 'learn') {
                await openLearnerLesson(activeLessonId, 1, false);
            }
            [1, 2, 3, 4, 5].forEach(idx => document.getElementById(`python-section-${idx}`)?.classList.remove('hidden'));
            isPresentationActive = true;
            document.body.classList.add('is-presentation-mode');
            document.body.style.setProperty('--pres-zoom', currentPresZoom);
            document.getElementById('presentationControlBar')?.classList.remove('hidden');
            updatePresentationHeader();
            try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) {}
            await rebuildAndShowPresentationSlide(0);
        }

        function exitPresentationMode(exitBrowserFullscreen = true) {
            isPresentationActive = false;
            isEndOfLessonNoticeOpen = false;
            presRenderToken++;
            closePresImageLightbox();
            toggleBlackoutScreen(false);
            restoreAllSlideVisibility();
            document.body.classList.remove('is-presentation-mode');
            document.getElementById('presentationControlBar')?.classList.add('hidden');
            togglePresentationLessonDrawer(false);
            if (exitBrowserFullscreen && document.fullscreenElement) {
                try { document.exitFullscreen?.().catch(() => {}); } catch (e) {}
            }
            if (currentView === 'learn') {
                switchLearnerStep(currentStep, false);
            }
            setTimeout(() => { Object.values(inlineAceInstances).forEach(ed => { try { ed.resize(); } catch (e) {} }); }, 120);
        }

        function presSlideNext() {
            if (!isPresentationActive) return;
            const now = Date.now();
            if (now - presLastNavTime < 110) return;
            presLastNavTime = now;
            if (currentPresSlideIdx < presSlides.length - 1) {
                showPresentationSlide(currentPresSlideIdx + 1, 'next');
            } else if (!isEndOfLessonNoticeOpen) {
                isEndOfLessonNoticeOpen = true;
                Swal.fire({
                    icon: 'success',
                    title: `🎉 Đã trình chiếu hết Bài ${ALL_LESSONS[activeLessonId]?.number || activeLessonId}!`,
                    showCancelButton: true, confirmButtonText: '✕ Thoát trình chiếu', cancelButtonText: '◀ Quay lại',
                    confirmButtonColor: '#e11d48', background: '#0f172a', color: '#fff',
                    didClose: () => { isEndOfLessonNoticeOpen = false; }
                }).then(r => { if (r.isConfirmed) exitPresentationMode(); });
            } else {
                Swal.close();
                exitPresentationMode();
            }
        }
        function presSlidePrev() {
            if (!isPresentationActive) return;
            if (isEndOfLessonNoticeOpen) { isEndOfLessonNoticeOpen = false; Swal.close(); return; }
            const now = Date.now();
            if (now - presLastNavTime < 110) return;
            presLastNavTime = now;
            if (currentPresSlideIdx > 0) showPresentationSlide(currentPresSlideIdx - 1, 'prev');
        }
        function adjustPresentationZoom(delta) {
            currentPresZoom = Math.max(0.9, Math.min(1.6, Math.round((currentPresZoom + delta) * 100) / 100));
            document.body.style.setProperty('--pres-zoom', currentPresZoom);
            if (isPresentationActive) showPresentationSlide(currentPresSlideIdx, 'fade');
        }
        function jumpToPresentationSection(key) {
            if (!isPresentationActive) return;
            const k = String(key).replace('python-section-', '').charAt(0);
            const i = presSlides.findIndex(s => s.sectionKey === k);
            if (i !== -1) showPresentationSlide(i, 'fade');
        }
        function toggleBlackoutScreen(force = null) {
            isBlackoutActive = force !== null ? force : !isBlackoutActive;
            document.getElementById('presBlackoutOverlay')?.classList.toggle('hidden', !isBlackoutActive);
        }
        function openPresImageLightbox(src, cap) {
            document.getElementById('presLightboxImg').src = src;
            document.getElementById('presLightboxCaption').textContent = cap || '';
            document.getElementById('presImageLightbox').classList.remove('hidden');
        }
        function closePresImageLightbox() { document.getElementById('presImageLightbox')?.classList.add('hidden'); }
        function togglePresentationLessonDrawer(force = null) {
            const d = document.getElementById('presentationLessonDrawer');
            if (!d) return;
            if (force === true) { d.classList.remove('hidden'); renderPresentationLessonDrawer(); }
            else if (force === false) d.classList.add('hidden');
            else { d.classList.toggle('hidden'); if (!d.classList.contains('hidden')) renderPresentationLessonDrawer(); }
        }
        function renderPresentationLessonDrawer() {
            const c = document.getElementById('presLessonListContainer');
            if (!c) return;
            const f = document.getElementById('presChapterFilterSelect')?.value || 'all';
            c.innerHTML = Object.keys(ALL_LESSONS).map(Number).sort((a, b) => a - b).map(lid => {
                const l = ALL_LESSONS[lid];
                if (f !== 'all' && l.category !== f) return '';
                const act = lid === activeLessonId;
                return `<button type="button" onclick="switchLesson(${lid}).then(()=>rebuildAndShowPresentationSlide(0)); togglePresentationLessonDrawer(false);"
                    class="w-full text-left p-2 rounded-xl border text-xs flex items-center gap-2 cursor-pointer ${act ? 'bg-sky-500/20 border-sky-400 text-white font-bold' : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'}">
                    <span class="font-mono font-bold text-sky-400">${l.number}</span><span class="truncate">${escapeHtml(l.title)}</span>
                </button>`;
            }).join('');
        }

        function toggleSidebarMobile() { toggleLearnerSidebar(); }

        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement && isPresentationActive) exitPresentationMode(false);
        });
        document.addEventListener('click', (e) => {
            if (!isPresentationActive) return;
            const img = e.target.closest('#lessonMainContainer img');
            if (img && img.src) { e.preventDefault(); openPresImageLightbox(img.src, img.alt || ''); }
        });
        document.addEventListener('keydown', (e) => {
            if (!isPresentationActive) return;
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
            if (e.key === 'Escape') { e.preventDefault(); exitPresentationMode(); return; }
            if (e.key === 'b' || e.key === 'B') { e.preventDefault(); toggleBlackoutScreen(); return; }
            if (e.key === 'PageDown' || e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); presSlideNext(); return; }
            if (e.key === 'PageUp' || e.key === 'ArrowLeft') { e.preventDefault(); presSlidePrev(); return; }
            if (['1', '2', '3', '4'].includes(e.key)) { jumpToPresentationSection(e.key); }
        }, true);

        // Khởi động trang
        document.addEventListener('DOMContentLoaded', async () => {
            initPracticeEditorSafely();
            await loadStudentProgress();
            if (window.TeenSchoolsExamLock) {
                window.TeenSchoolsExamLock.mountTeacherToggle('python', { isTeacher: IS_TEACHER_AUTH });
            }
            const urlParams = new URLSearchParams(window.location.search);
            const paramBai = parseInt(urlParams.get('bai') || '0', 10);
            const paramStep = parseInt(urlParams.get('step') || '0', 10);
            const unlocked = getEffectiveUnlockedLessons();

            let target = __TSD_hoc_python[22];
            if (paramBai >= 1 && paramBai <= TOTAL_LESSONS) target = paramBai;
            if (!IS_TEACHER_AUTH && !unlocked.includes(target)) {
                target = unlocked[0] || 1;
            }
            if (currentView === 'learn' || (paramBai >= 1 && paramBai <= TOTAL_LESSONS)) {
                await openLearnerLesson(target, (paramStep >= 1 && paramStep <= 4) ? paramStep : currentStep, false);
            } else {
                updateHomeHeroSummary();
                renderCourseHomeModules();
                renderHomeChapterBars();
            }
        });
    