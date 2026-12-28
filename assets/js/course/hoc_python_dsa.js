
const DSA_CATALOG = __TSD_hoc_python_dsa[0];
const DSA_LESSON_IDS = Object.keys(DSA_CATALOG).map(Number).sort((a, b) => a - b);
const IS_TEACHER = __TSD_hoc_python_dsa[1];
const INIT_TRIAL_IDS = __TSD_hoc_python_dsa[2];
const INITIAL_LESSON_ID = __TSD_hoc_python_dsa[3];
const INITIAL_STEP = __TSD_hoc_python_dsa[4];
const API_URL = 'api_python_dsa_lesson.php';

const STEP_META = [
    { key: 'theory',   num: 1, icon: '📘', label: 'Lý thuyết & Big-O' },
    { key: 'sample',   num: 2, icon: '🧩', label: 'Mô phỏng & Code mẫu' },
    { key: 'practice', num: 3, icon: '💻', label: 'Bài thực hành' },
    { key: 'exam',     num: 4, icon: '📝', label: 'Kiểm tra' },
    { key: 'homework', num: 5, icon: '🏠', label: 'BTVN' },
];

let progressData = { completed_count: 0, total_lessons: DSA_LESSON_IDS.length, checkpoint_total: 0, checkpoint_max: DSA_LESSON_IDS.length * 10, total_ac_exercises: 0, lessons: {} };
let currentLessonId = 0;
let currentStep = 'theory';
let currentExerciseIdx = 0;
let revealedHintsCount = 0;
let lastJudgeState = { verdict: '', errorSummary: '' };
let activeExamShuffle = null;
let aceEditor = null;
let sampleAceEditor = null;
let dsaHwAceEditor = null;
function initSampleAceEditor() {
    if (sampleAceEditor || typeof ace === 'undefined') return;
    const el = document.getElementById('sampleCodeAceEditor');
    if (!el) return;
    sampleAceEditor = ace.edit('sampleCodeAceEditor');
    sampleAceEditor.setTheme('ace/theme/one_dark');
    sampleAceEditor.session.setMode(activeDsaLang === 'cpp' ? 'ace/mode/c_cpp' : 'ace/mode/python');
    sampleAceEditor.setOptions({
        fontSize: '14px',
        showLineNumbers: true,
        showGutter: true,
        enableBasicAutocompletion: true,
        enableLiveAutocompletion: true,
        showPrintMargin: false,
        tabSize: 4,
        useSoftTabs: true
    });
}
function setSampleEditorCode(code, lang = activeDsaLang) {
    initSampleAceEditor();
    if (sampleAceEditor) {
        sampleAceEditor.session.setMode(lang === 'cpp' ? 'ace/mode/c_cpp' : 'ace/mode/python');
        sampleAceEditor.setValue(code || '', -1);
    }
}
function getSampleEditorCode() {
    initSampleAceEditor();
    return sampleAceEditor ? sampleAceEditor.getValue() : '';
}
function dsaCopyPreText(elId, btn) {
    const el = document.getElementById(elId);
    if (!el) return;
    const txt = (el.textContent || '').trim();
    if (!txt || txt === '—' || txt.startsWith('(Không có')) return;
    navigator.clipboard?.writeText(txt).then(() => {
        if (!btn) return;
        const old = btn.textContent;
        btn.textContent = '✓ Đã copy';
        setTimeout(() => { btn.textContent = old; }, 1400);
    }).catch(() => {});
}
function ensureDsaHwEditor() {
    if (dsaHwAceEditor || typeof ace === 'undefined') return;
    const el = document.getElementById('dsaHwAceEditor');
    if (!el) return;
    dsaHwAceEditor = ace.edit('dsaHwAceEditor');
    dsaHwAceEditor.setTheme('ace/theme/one_dark');
    dsaHwAceEditor.session.setMode('ace/mode/python');
    dsaHwAceEditor.setOptions({ fontSize: '14px', showPrintMargin: false, tabSize: 4, useSoftTabs: true, wrap: true });
    dsaHwAceEditor.setValue('# Viết lời giải BTVN của em ở đây:\n\n', -1);
}
function resetDsaHwEditor() {
    ensureDsaHwEditor();
    if (dsaHwAceEditor) dsaHwAceEditor.setValue('# Viết lời giải BTVN của em ở đây:\n\n', -1);
}
async function runDsaHwCode() {
    ensureDsaHwEditor();
    const box = document.getElementById('dsaHwTerminalBox');
    const code = dsaHwAceEditor ? dsaHwAceEditor.getValue() : '';
    const stdin = document.getElementById('dsaHwStdin')?.value || '';
    if (!box) return;
    box.textContent = '⏳ Đang chạy mã Python trên Worker...';
    const res = await runPythonInWorker(code, stdin, 3000);
    if (res.ok) {
        box.textContent = '✅ Output:\n' + (res.stdout || '(Không có nội dung in ra)');
    } else {
        box.textContent = '❌ Lỗi thực thi:\n' + (res.stderr || res.error || 'Timeout / Runtime Error');
    }
}
let collapsedModules = {};

// =========================================================================
// 1. PYODIDE (PYTHON 3.12) & CLANG-WASM (C++17) WEB WORKER ENGINES
// =========================================================================
let activeDsaLang = 'python'; // 'python' | 'cpp'
const practiceLangDrafts = {}; // key: `${lessonId}_${exIdx}_${lang}` -> code

let judgeWorker = null;
let workerReady = false;
let workerReqSeq = 0;

let cppWorker = null;
let cppWorkerReady = false;
let cppWorkerReqSeq = 0;

function getDefaultCppStarter(ex) {
    if (ex && ex.starter_code_cpp) return ex.starter_code_cpp;
    const title = ex && ex.title ? ex.title : 'Bài thực hành DSA';
    return `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    // ${title}\n    // Viết lời giải C++17 của bạn ở đây...\n\n    return 0;\n}\n`;
}

function getSampleCodeForLang(ls, lang) {
    if (!ls) return '';
    if (lang === 'cpp') {
        if (ls.sample_code_cpp) return ls.sample_code_cpp;
        return `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // Ví dụ C++17 cho bài: ${ls.title || ''}\n    string line;\n    while (getline(cin, line)) {\n        cout << "Input: " << line << "\\n";\n    }\n    return 0;\n}\n`;
    }
    return ls.sample_code || '';
}

function createCppWorker() {
    if (cppWorker) {
        try { cppWorker.terminate(); } catch (e) {}
    }
    cppWorkerReady = false;
    if (activeDsaLang === 'cpp') {
        setWorkerStatus('loading', 'C++17: Đang tải trình biên dịch (~29MB lần đầu)...');
    }
    cppWorker = new Worker('assets/js/cpp_clang_worker.js?v=1.1');
    const initId = ++cppWorkerReqSeq;
    cppWorker.addEventListener('message', function (ev) {
        const d = ev.data || {};
        if (d.type === 'progress') {
            if (activeDsaLang === 'cpp') {
                setWorkerStatus('loading', `C++17: Đang tải ${d.percent || 0}%...`);
            }
        } else if (d.type === 'ready') {
            cppWorkerReady = true;
            if (activeDsaLang === 'cpp') {
                setWorkerStatus('ready', 'C++17: Sẵn sàng');
            }
        } else if (d.type === 'error') {
            cppWorkerReady = false;
            if (activeDsaLang === 'cpp') {
                setWorkerStatus('error', 'Lỗi nạp trình biên dịch C++17');
            }
        }
    });
    cppWorker.postMessage({ type: 'init', reqId: initId });
}

function runCppInWorker(code, stdinText, timeoutMs = 15000) {
    return new Promise((resolve) => {
        if (!cppWorker) createCppWorker();
        const reqId = ++cppWorkerReqSeq;
        let settled = false;
        // Lần đầu cần tải ~29MB WASM từ CDN nên cho phép timeout 90s; các lần sau 15s (bao gồm biên dịch + chạy)
        const effectiveTimeout = cppWorkerReady ? Math.max(timeoutMs, 12000) : 90000;

        const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            createCppWorker();
            resolve({
                ok: false,
                tle: true,
                stdout: '',
                stderr: `Time Limit Exceeded (Vượt quá giới hạn ${Math.round(effectiveTimeout / 1000)}s — kiểm tra vòng lặp vô hạn hoặc mạng khi tải trình biên dịch C++17).`,
                errorType: 'TLE',
                compileMs: 0,
                runMs: effectiveTimeout,
                elapsedMs: effectiveTimeout
            });
        }, effectiveTimeout);

        const onMsg = (ev) => {
            const d = ev.data || {};
            if (d.reqId !== reqId || d.type !== 'result') return;
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            cppWorker.removeEventListener('message', onMsg);
            resolve({
                ok: !!d.ok,
                tle: false,
                stdout: d.stdout || '',
                stderr: d.stderr || '',
                errorType: d.errorType || '',
                compileMs: d.compileMs || 0,
                runMs: d.runMs || 0,
                elapsedMs: d.runMs || d.elapsedMs || 1
            });
        };

        cppWorker.addEventListener('message', onMsg);
        cppWorker.postMessage({ type: 'run', reqId, code, stdin: stdinText || '' });
    });
}

function runActiveLangCode(code, stdinText, timeoutMs = 2500) {
    if (activeDsaLang === 'cpp') {
        return runCppInWorker(code, stdinText, Math.max(timeoutMs, 12000));
    }
    return runPythonInWorker(code, stdinText, timeoutMs);
}

function updateLangSwitcherUI() {
    document.querySelectorAll('[data-lang-btn]').forEach(btn => {
        const isSel = btn.getAttribute('data-lang-btn') === activeDsaLang;
        if (isSel) {
            btn.className = activeDsaLang === 'cpp'
                ? 'px-2 py-1 rounded-lg bg-amber-500/25 text-amber-200 border border-amber-400/60 cursor-pointer transition whitespace-nowrap'
                : 'px-2 py-1 rounded-lg bg-emerald-600/30 text-emerald-200 border border-emerald-500/50 cursor-pointer transition whitespace-nowrap';
        } else {
            btn.className = 'px-2 py-1 rounded-lg text-slate-400 hover:text-white border border-transparent cursor-pointer transition whitespace-nowrap';
        }
    });
    const smHead = document.getElementById('sampleCodeHeading');
    if (smHead) {
        smHead.textContent = activeDsaLang === 'cpp'
            ? '⚡ Code mẫu minh họa — Biên dịch & chạy trực tiếp trên C++17'
            : '🐍 Code mẫu minh họa — Chạy trực tiếp trên Python 3.12 Worker';
        smHead.className = 'text-xs font-extrabold uppercase tracking-wider ' + (activeDsaLang === 'cpp' ? 'text-amber-300' : 'text-emerald-300');
    }
    const edTitle = document.getElementById('practiceEditorTitle');
    if (edTitle) {
        edTitle.textContent = activeDsaLang === 'cpp' ? 'main.cpp' : 'main.py';
    }
    if (activeDsaLang === 'cpp') {
        if (cppWorkerReady) setWorkerStatus('ready', 'C++17: Sẵn sàng');
        else if (cppWorker) setWorkerStatus('loading', 'C++17: Đang nạp...');
        else createCppWorker();
    } else {
        if (workerReady) setWorkerStatus('ready', 'Python 3.12 Worker: Sẵn sàng');
        else setWorkerStatus('loading', 'Python Worker: Đang nạp...');
    }
    updateTeacherLoadSolutionBtn();
}

function isLikelyCppCode(code) {
    const s = String(code || '');
    return /^\s*#\s*include\b/m.test(s) || /\bint\s+main\s*\(/.test(s);
}

function getInitialPracticeCode(ex, lang, saved) {
    if (!ex) return '';
    if (IS_TEACHER) {
        const sol = lang === 'cpp' ? (ex.solution_code_cpp || '') : (ex.solution_code_python || '');
        if (sol.trim()) return sol;
    }
    const savedCode = saved && saved.code_content ? String(saved.code_content) : '';
    if (lang === 'cpp') {
        if (savedCode && isLikelyCppCode(savedCode)) return savedCode;
        return getDefaultCppStarter(ex);
    }
    if (savedCode && !isLikelyCppCode(savedCode)) return savedCode;
    return ex.starter_code || '';
}

function setActiveDsaLang(newLang) {
    if (newLang !== 'python' && newLang !== 'cpp') return;
    if (newLang === activeDsaLang) return;

    // Lưu nháp code hiện tại trước khi đổi ngôn ngữ
    if (aceEditor && currentLessonId) {
        const oldKey = `${currentLessonId}_${currentExerciseIdx}_${activeDsaLang}`;
        practiceLangDrafts[oldKey] = aceEditor.getValue();
    }

    activeDsaLang = newLang;
    updateLangSwitcherUI();

    const ls = DSA_CATALOG[currentLessonId];
    if (ls) {
        setSampleEditorCode(getSampleCodeForLang(ls, activeDsaLang), activeDsaLang);
        const ex = (ls.exercises || [])[currentExerciseIdx];
        if (aceEditor && ex) {
            aceEditor.session.setMode(activeDsaLang === 'cpp' ? 'ace/mode/c_cpp' : 'ace/mode/python');
            const draftKey = `${currentLessonId}_${currentExerciseIdx}_${activeDsaLang}`;
            if (typeof practiceLangDrafts[draftKey] === 'string') {
                aceEditor.setValue(practiceLangDrafts[draftKey], -1);
            } else {
                const subs = (progressData.lessons[currentLessonId] && progressData.lessons[currentLessonId].submissions) || {};
                const saved = subs[currentExerciseIdx];
                aceEditor.setValue(getInitialPracticeCode(ex, activeDsaLang, saved), -1);
            }
        }
    }
}

function renderLangComparisonPanel(ex) {
    const comp = (ex && ex.lang_comparison) || {
        summary: 'So sánh tổng quan giữa Python 3.12 và C++17 khi giải bài toán Cấu trúc dữ liệu & Thuật toán.',
        python_pros: [
            'Cú pháp ngắn gọn, phát triển ý tưởng thuật toán nhanh gấp 2–3 lần.',
            'Số nguyên lớn vô hạn (BigInt), không lo tràn số khi tính toán giá trị lớn.',
            'Thư viện chuẩn phong phú (dict, set, heapq, bisect, collections).'
        ],
        python_cons: [
            'Tốc độ vòng lặp chậm hơn C++ từ 20–50 lần do là ngôn ngữ thông dịch.',
            'Giới hạn độ sâu đệ quy mặc định thấp (1000) và tốn bộ nhớ hơn trên mỗi phần tử.'
        ],
        cpp_pros: [
            'Tốc độ thực thi cực nhanh (biên dịch mã máy/WASM), rất ít bị TLE với N lớn.',
            'STL mạnh mẽ chuẩn thi HSG/ICPC (vector, map, set, priority_queue, sort).',
            'Kiểm soát bộ nhớ và độ sâu đệ quy tốt hơn nhiều.'
        ],
        cpp_cons: [
            'Code dài hơn, dễ gặp lỗi tràn số nguyên (int vs long long) hoặc lỗi biên dịch (CE).',
            'Cần chú ý tắt đồng bộ nhập xuất (ios::sync_with_stdio(false); cin.tie(nullptr);).'
        ],
        verdict_tip: 'Nên hiểu thuật toán trước (dễ thử nhanh bằng Python), sau đó luyện cài đặt bằng C++17 cho các bài có giới hạn thời gian chặt hoặc để thi HSG Tin học.'
    };
    const sumEl = document.getElementById('langCompSummary');
    if (sumEl) sumEl.textContent = comp.summary || '';
    const fillUl = (id, arr) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = (Array.isArray(arr) ? arr : []).map(item => `<li>${formatSimpleMarkdown(item)}</li>`).join('');
    };
    fillUl('langCompPyPros', comp.python_pros);
    fillUl('langCompPyCons', comp.python_cons);
    fillUl('langCompCppPros', comp.cpp_pros);
    fillUl('langCompCppCons', comp.cpp_cons);

    const tipEl = document.getElementById('langCompTipBox');
    if (tipEl) tipEl.innerHTML = `<strong class="text-indigo-300">💡 Khi nào nên chọn Python hay C++?</strong> ${formatSimpleMarkdown(comp.verdict_tip || '')}`;
}

function toggleLangComparisonDrawer(forceOpen = null) {
    const drawer = document.getElementById('langComparisonDrawer');
    if (!drawer) return;
    const ex = DSA_CATALOG[currentLessonId]?.exercises?.[currentExerciseIdx];
    renderLangComparisonPanel(ex);
    if (forceOpen === true) drawer.classList.remove('hidden');
    else if (forceOpen === false) drawer.classList.add('hidden');
    else drawer.classList.toggle('hidden');
}

function createJudgeWorker() {
    if (judgeWorker) {
        try { judgeWorker.terminate(); } catch (e) {}
    }
    workerReady = false;
    setWorkerStatus('loading', 'Python Worker: Đang nạp...');
    judgeWorker = new Worker('assets/js/pyodide_judge_worker.js');
    const initId = ++workerReqSeq;
    judgeWorker.onmessage = function (ev) {
        const d = ev.data || {};
        if (d.type === 'ready') {
            workerReady = true;
            setWorkerStatus('ready', 'Python 3.12 Worker: Sẵn sàng');
        } else if (d.type === 'error') {
            setWorkerStatus('error', 'Lỗi nạp Python Worker');
        }
    };
    judgeWorker.postMessage({ type: 'init', reqId: initId });
}

function setWorkerStatus(state, text) {
    const dot = document.getElementById('workerStatusDot');
    const lbl = document.getElementById('workerStatusText');
    if (lbl) lbl.textContent = text;
    if (dot) {
        dot.className = 'w-2 h-2 rounded-full ' + (
            state === 'ready' ? 'bg-emerald-400'
            : (state === 'error' ? 'bg-rose-500' : 'bg-amber-400 animate-pulse')
        );
    }
}

function runPythonInWorker(code, stdinText, timeoutMs = 2500) {
    return new Promise((resolve) => {
        if (!judgeWorker) createJudgeWorker();
        const reqId = ++workerReqSeq;
        let settled = false;

        const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            createJudgeWorker();
            resolve({
                ok: false,
                tle: true,
                stdout: '',
                stderr: `Time Limit Exceeded (Vượt quá giới hạn ${timeoutMs}ms — kiểm tra vòng lặp vô hạn hoặc tối ưu độ phức tạp Big-O).`,
                errorType: 'TLE',
                elapsedMs: timeoutMs
            });
        }, workerReady ? timeoutMs : Math.max(timeoutMs, 15000));

        const onMsg = (ev) => {
            const d = ev.data || {};
            if (d.type === 'ready') {
                workerReady = true;
                setWorkerStatus('ready', 'Python 3.12 Worker: Sẵn sàng');
                return;
            }
            if (d.reqId !== reqId || d.type !== 'result') return;
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            judgeWorker.removeEventListener('message', onMsg);
            resolve({
                ok: !!d.ok,
                tle: false,
                stdout: d.stdout || '',
                stderr: d.stderr || '',
                errorType: d.errorType || '',
                elapsedMs: d.elapsedMs || 1
            });
        };

        judgeWorker.addEventListener('message', onMsg);
        judgeWorker.postMessage({ type: 'run', reqId, code, stdin: stdinText || '' });
    });
}

// =========================================================================
// 2. SIDEBAR CÂY 5 CHẶNG & OVERVIEW
// =========================================================================
function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatSimpleMarkdown(txt) {
    let h = escapeHtml(txt);
    h = h.replace(/```python([\s\S]*?)```/g, '<pre class="my-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-sky-200 overflow-x-auto">$1</pre>');
    h = h.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
    h = h.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 text-xs">$1</code>');
    return h;
}

async function loadProgress() {
    try {
        const res = await fetch(`${API_URL}?action=get_student_progress`);
        const json = await res.json();
        if (json?.success && json.lessons && typeof json.lessons === 'object') progressData = json;
    } catch (e) {}
    renderSidebarTreeAndOverview();
    if (currentLessonId > 0) {
        renderExamLobby();
    }
}

function toggleModuleCollapse(modIdx) {
    collapsedModules[modIdx] = !collapsedModules[modIdx];
    renderSidebarTreeAndOverview();
}

let ovFilter = 'all';
let ovExpandedModules = {}; // Mặc định thu gọn tinh tế như hoc_python.php, bấm vào Module là xổ bài ra

function setOvFilter(f) {
    ovFilter = f;
    document.querySelectorAll('[data-ov-filter]').forEach(btn => {
        const active = (btn.dataset.ovFilter === f);
        btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer border transition ' + (
            active ? 'step-tree-active' : 'border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
        );
    });
    renderOverviewContent();
}

function toggleOvModule(modIdx) {
    ovExpandedModules[modIdx] = !ovExpandedModules[modIdx];
    renderOverviewContent();
}

function getRecommendedLessonAndStep() {
    for (const id of DSA_LESSON_IDS) {
        const st = progressData.lessons[id];
        if (!st || (st.unlocked && !st.is_passed)) {
            const sd = (st && st.steps_done) ? st.steps_done : {};
            const hasAc = st && st.submissions ? Object.values(st.submissions).some(s => s && s.verdict === 'AC') : false;
            let nextStep = 'theory';
            if (sd.theory && !sd.sample) nextStep = 'sample';
            else if (sd.theory && sd.sample && !(sd.practice || hasAc)) nextStep = 'practice';
            else if (sd.theory && sd.sample && (sd.practice || hasAc) && !(st && st.is_passed)) nextStep = 'exam';
            return { id, step: nextStep };
        }
    }
    return { id: 1, step: 'theory' };
}

function renderSidebarTreeAndOverview() {
    const done = progressData.completed_count || 0;
    const total = DSA_LESSON_IDS.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const cp = progressData.checkpoint_total || (done * 10);
    const cpMax = progressData.checkpoint_max || (total * 10);
    const ac = progressData.total_ac_exercises || 0;

    // Tính ĐTB Kiểm tra
    let sumSc = 0, cntSc = 0;
    Object.values(progressData.lessons || {}).forEach(st => {
        if (st && st.exam_score !== null && st.exam_score !== undefined) {
            sumSc += Number(st.exam_score);
            cntSc++;
        }
    });
    const avgSc = cntSc > 0 ? (sumSc / cntSc) : 0;

    document.getElementById('sidebarDoneText').textContent = `${done}/${total} bài`;
    document.getElementById('sidebarProgressBar').style.width = pct + '%';
    document.getElementById('sidebarCpText').textContent = `${cp}/${cpMax}`;

    // Cập nhật Hero Overview giống hoc_python.php
    document.getElementById('ovRingPct').textContent = pct + '%';
    const ring = document.getElementById('ovRingCircle');
    if (ring) ring.setAttribute('stroke-dashoffset', String(251.2 * (1 - pct / 100)));
    document.getElementById('ovDone').textContent = `${done}/${total}`;
    document.getElementById('ovAvgScore').textContent = `${avgSc.toFixed(2)}đ`;
    document.getElementById('ovAc').textContent = `${ac} bài`;
    document.getElementById('ovCp').textContent = `${cp}/${cpMax}`;

    // Hộp "TIẾP TỤC LỘ TRÌNH HỌC"
    const rec = getRecommendedLessonAndStep();
    const recLs = DSA_CATALOG[rec.id] || DSA_CATALOG[1];
    const recSt = progressData.lessons[rec.id] || { pass_score: 7.5, steps_done: {}, submissions: {}, is_passed: false };
    const recStepMeta = STEP_META.find(s => s.key === rec.step) || STEP_META[0];
    if (recLs) {
        document.getElementById('homeResumeTitle').textContent = `Bài ${String(rec.id).padStart(2,'0')}: ${recLs.title}`;
        document.getElementById('homeResumeMeta').textContent = `Chặng ${recStepMeta.num}/5: ${recStepMeta.icon} ${recStepMeta.label} • ${recLs.category} • Đạt ≥ ${recSt.pass_score ?? 7.5}đ`;
        const sd = recSt.steps_done || {};
        const hasAc = Object.values(recSt.submissions || {}).some(s => s && s.verdict === 'AC');
        document.getElementById('homeResumeStepBars').innerHTML = STEP_META.map(sm => {
            const ok = !!sd[sm.key] || (sm.key === 'practice' && hasAc) || (sm.key === 'exam' && recSt.is_passed);
            const cur = (sm.key === rec.step);
            return `<span class="h-1.5 w-6 rounded-full ${ok ? 'bg-emerald-400' : (cur ? 'bg-sky-500' : 'bg-slate-700')}"></span>`;
        }).join('');
    }

    // Render Sidebar cây 5 chặng (khi đang vào học 1 bài)
    const chapters = {};
    DSA_LESSON_IDS.forEach(id => {
        const ls = DSA_CATALOG[id];
        const cat = ls.category || 'Khác';
        if (!chapters[cat]) chapters[cat] = [];
        chapters[cat].push(ls);
    });

    let treeHtml = '';
    let chProgHtml = '';

    Object.entries(chapters).forEach(([catName, items], modIdx) => {
        let chDone = 0;
        items.forEach(ls => {
            const st = progressData.lessons[ls.id];
            if (st && st.is_passed) chDone++;
        });
        const chPct = items.length > 0 ? Math.round((chDone / items.length) * 100) : 0;
        const isCollapsed = !!collapsedModules[modIdx];

        chProgHtml += `<div class="space-y-1.5">
            <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-slate-200 truncate">Chương ${modIdx + 1} (${items.length} bài)</span>
                <span class="font-mono text-slate-400 shrink-0">${chDone}/${items.length}</span>
            </div>
            <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400" style="width:${chPct}%"></div>
            </div>
        </div>`;

        treeHtml += `<div class="rounded-2xl bg-[#070e1e] border border-slate-800/80 overflow-hidden">
            <button type="button" onclick="toggleModuleCollapse(${modIdx})" class="w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-slate-900/60 cursor-pointer">
                <div class="min-w-0">
                    <div class="text-[10px] font-mono font-bold text-sky-400">MODULE ${modIdx + 1} • ${chDone}/${items.length}</div>
                    <div class="text-[11px] font-extrabold text-slate-200 uppercase truncate">${escapeHtml(catName)}</div>
                </div>
                <span class="text-xs text-slate-400">${isCollapsed ? '▾' : '▴'}</span>
            </button>`;

        if (!isCollapsed) {
            treeHtml += `<div class="px-2 pb-2 space-y-1.5">`;
            items.forEach(ls => {
                const st = progressData.lessons[ls.id] || { unlocked: IS_TEACHER || ls.id === 1 || INIT_TRIAL_IDS.includes(Number(ls.id)), is_passed: false, steps_done: {}, submissions: {} };
                const isActiveLesson = (currentLessonId === ls.id);
                const numBadge = st.is_passed
                    ? `<span class="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">✓</span>`
                    : (st.unlocked
                        ? `<span class="w-6 h-6 rounded-full ${isActiveLesson ? 'bg-sky-500/30 border-sky-400 text-white' : 'bg-slate-900 border-slate-700 text-sky-300'} border font-mono text-[10px] font-bold flex items-center justify-center shrink-0">${String(ls.id).padStart(2,'0')}</span>`
                        : `<span class="w-6 h-6 rounded-full bg-slate-950 border border-slate-800 text-slate-500 text-[10px] flex items-center justify-center shrink-0">🔒</span>`);

                treeHtml += `<div class="rounded-xl border ${isActiveLesson ? 'border-sky-500/50 bg-slate-900/75' : 'border-slate-800/70 bg-slate-950/50'} overflow-hidden">
                    <button type="button" onclick="openLesson(${ls.id}, 'theory')" class="w-full px-2.5 py-2 text-left flex items-center gap-2 cursor-pointer hover:bg-slate-900/70">
                        ${numBadge}
                        <span class="text-xs font-bold truncate ${isActiveLesson ? 'text-white' : (st.unlocked ? 'text-slate-200' : 'text-slate-500')}">Bài ${String(ls.id).padStart(2,'0')}: ${escapeHtml(ls.title)}</span>
                    </button>`;

                if (isActiveLesson) {
                    const sd = st.steps_done || {};
                    const hasAc = Object.values(st.submissions || {}).some(s => s && s.verdict === 'AC');
                    treeHtml += `<div class="px-2 pb-2 pt-1 space-y-1 border-t border-slate-800/80">`;
                    STEP_META.forEach(sm => {
                        const isStepDone = !!sd[sm.key] || (sm.key === 'practice' && hasAc) || (sm.key === 'exam' && st.is_passed);
                        const isCurStep = (currentStep === sm.key);
                        const stepDot = isStepDone
                            ? `<span class="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0">✓</span>`
                            : `<span class="w-5 h-5 rounded-full ${isCurStep ? 'border-sky-400 text-sky-300' : 'border-slate-700 text-slate-400'} border font-mono text-[10px] font-bold flex items-center justify-center shrink-0">${sm.num}</span>`;
                        treeHtml += `<button type="button" onclick="switchStep('${sm.key}')" class="w-full px-2.5 py-1.5 rounded-xl border border-transparent text-left text-xs flex items-center gap-2 cursor-pointer transition ${isCurStep ? 'step-tree-active font-bold' : 'text-slate-300 hover:bg-slate-800/60'}">
                            ${stepDot}
                            <span>${sm.icon}</span>
                            <span class="truncate">${sm.label}</span>
                        </button>`;
                    });
                    treeHtml += `</div>`;
                }
                treeHtml += `</div>`;
            });
            treeHtml += `</div>`;
        }
        treeHtml += `</div>`;
    });

    document.getElementById('sidebarTreeWrap').innerHTML = treeHtml;
    document.getElementById('ovChapterProgressList').innerHTML = chProgHtml;
    renderOverviewContent();
}

function renderOverviewContent() {
    const q = (document.getElementById('ovSearchInput')?.value || '').trim().toLowerCase();
    const chapters = {};
    DSA_LESSON_IDS.forEach(id => {
        const ls = DSA_CATALOG[id];
        const cat = ls.category || 'Khác';
        if (!chapters[cat]) chapters[cat] = [];
        chapters[cat].push(ls);
    });

    let accHtml = '';
    Object.entries(chapters).forEach(([catName, items], modIdx) => {
        let chDone = 0;
        const filtered = [];
        items.forEach(ls => {
            const st = progressData.lessons[ls.id] || { unlocked: IS_TEACHER || ls.id === 1 || INIT_TRIAL_IDS.includes(Number(ls.id)), is_passed: false, exam_score: null };
            if (st.is_passed) chDone++;

            if (ovFilter === 'open' && (!st.unlocked || st.is_passed)) return;
            if (ovFilter === 'passed' && !st.is_passed) return;
            if (ovFilter === 'locked' && st.unlocked) return;

            if (q) {
                const hay = `${ls.id} ${ls.code} ${ls.title} ${ls.subtitle || ''} ${catName}`.toLowerCase();
                if (!hay.includes(q)) return;
            }
            filtered.push({ ls, st });
        });

        if ((q || ovFilter !== 'all') && filtered.length === 0) return;

        const chPct = items.length > 0 ? Math.round((chDone / items.length) * 100) : 0;
        const isOpen = !!ovExpandedModules[modIdx] || q.length > 0 || ovFilter !== 'all';

        accHtml += `<div class="dsa-panel rounded-2xl overflow-hidden transition">
            <button type="button" onclick="toggleOvModule(${modIdx})" class="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 hover:bg-slate-900/50 cursor-pointer transition">
                <div class="flex-1 min-w-0 space-y-1.5">
                    <div class="flex items-center gap-2 text-[11px] font-mono">
                        <span class="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/35 text-sky-300 font-bold">MODULE ${modIdx + 1}</span>
                        <span class="text-slate-400">${chDone}/${items.length} bài hoàn thành (${chPct}%)</span>
                    </div>
                    <div class="text-sm sm:text-base font-black text-white uppercase tracking-wide truncate">${escapeHtml(catName)}</div>
                    <div class="w-full max-w-md h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div class="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400" style="width:${chPct}%"></div>
                    </div>
                </div>
                <span class="w-9 h-9 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-center text-slate-300 shrink-0">${isOpen ? '▴' : '▾'}</span>
            </button>`;

        if (isOpen) {
            accHtml += `<div class="px-4 pb-4 pt-1 space-y-2 border-t border-slate-800/80">`;
            filtered.forEach(({ ls, st }) => {
                const icon = st.is_passed ? '✅' : (st.unlocked ? '📘' : '🔒');
                const sc = st.exam_score !== null && st.exam_score !== undefined ? `${Number(st.exam_score).toFixed(1)}đ` : ls.difficulty;
                const isTrialBadge = INIT_TRIAL_IDS.includes(Number(ls.id))
                    ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-emerald-500/15 text-emerald-300 border border-emerald-400/40 shrink-0">🎁 HỌC THỬ MIỄN PHÍ</span>`
                    : '';
                const enrollBtn = !st.unlocked
                    ? `<button type="button" data-enroll-course="CTDL & Thuật toán Python" data-enroll-title="${escapeHtml(ls.title || '')}" onclick="event.stopPropagation(); if(window.openCourseEnrollModal) openCourseEnrollModal(this.dataset.enrollCourse, this.dataset.enrollTitle);" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 cursor-pointer transition shrink-0">Đăng ký khóa học</button>`
                    : '';
                accHtml += `<div onclick="openLesson(${ls.id}, 'theory')" class="w-full text-left p-3 rounded-xl dsa-subpanel hover:border-sky-500/50 transition flex items-center justify-between gap-3 cursor-pointer">
                    <div class="flex items-center gap-3 min-w-0">
                        <span class="text-base">${icon}</span>
                        <div class="min-w-0">
                            <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
                                <span class="text-[11px] font-mono font-bold text-sky-400">BÀI ${String(ls.id).padStart(2,'0')}</span>
                                ${isTrialBadge}
                                <span class="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-sky-300 font-mono font-bold shrink-0">${sc}</span>
                            </div>
                            <div class="text-xs sm:text-sm font-bold text-slate-100 truncate">${escapeHtml(ls.title)}</div>
                            <div class="text-[11px] text-slate-400 truncate">${escapeHtml(ls.subtitle || '')}</div>
                        </div>
                    </div>
                    <div class="flex flex-nowrap items-center gap-2 shrink-0 justify-end">
                        ${enrollBtn}
                        ${st.unlocked ? `<span class="hidden sm:inline-flex px-3 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-300 text-xs font-extrabold whitespace-nowrap shrink-0">${IS_TEACHER ? 'Vào dạy ngay →' : 'Vào học ngay →'}</span>` : ''}
                    </div>
                </div>`;
            });
            accHtml += `</div>`;
        }
        accHtml += `</div>`;
    });

    document.getElementById('overviewModulesAccordion').innerHTML = accHtml || `<div class="dsa-panel rounded-2xl p-6 text-center text-xs text-slate-400">Không tìm thấy bài học phù hợp với bộ lọc hiện tại.</div>`;
}

function toggleDsaSidebar(forceClose = false) {
    const sb = document.getElementById('dsaSidebar');
    if (!sb) return;
    let bd = document.getElementById('dsaSidebarBackdrop');
    const isDesktop = window.innerWidth >= 1024;
    if (isDesktop) {
        if (bd) bd.remove();
        sb.classList.remove('fixed', 'inset-y-0', 'left-0', 'z-[1100]', 'h-[100dvh]', 'max-h-[100dvh]', 'rounded-none');
        sb.classList.toggle('hidden');
        sb.classList.toggle('lg:flex');
        return;
    }
    const willOpen = forceClose ? false : sb.classList.contains('hidden');
    if (willOpen) {
        sb.classList.remove('hidden', 'sticky', 'top-[122px]');
        sb.classList.add('flex', 'fixed', 'inset-y-0', 'left-0', 'z-[1100]', 'h-[100dvh]', 'max-h-[100dvh]', 'w-[86vw]', 'max-w-[320px]', 'rounded-none');
        if (!bd) {
            bd = document.createElement('div');
            bd.id = 'dsaSidebarBackdrop';
            bd.className = 'fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-[1050] lg:hidden';
            bd.onclick = () => toggleDsaSidebar(true);
            document.body.appendChild(bd);
        }
    } else {
        sb.classList.add('hidden');
        sb.classList.remove('flex', 'fixed', 'inset-y-0', 'left-0', 'z-[1100]', 'h-[100dvh]', 'max-h-[100dvh]', 'w-[86vw]', 'max-w-[320px]', 'rounded-none');
        if (bd) bd.remove();
    }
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

function showOverview() {
    currentLessonId = 0;
    const sub = document.getElementById('dsaLessonSubheader');
    if (sub) sub.classList.add('hidden');
    const sb = document.getElementById('dsaSidebar');
    if (sb) {
        sb.classList.add('hidden');
        sb.classList.remove('lg:flex', 'fixed', 'inset-y-0', 'left-0', 'z-40', 'mt-16');
    }
    document.getElementById('viewOverview').classList.remove('hidden');
    document.getElementById('viewLesson').classList.add('hidden');
    document.getElementById('breadcrumbChain').textContent = 'CTDL & THUẬT TOÁN PYTHON › Tổng quan khóa học';
    renderSidebarTreeAndOverview();
    window.history.replaceState({}, '', 'hoc_python_dsa.php');
    scrollToCourseTop(true);
}

function resumeRecommendedLesson() {
    const rec = getRecommendedLessonAndStep();
    openLesson(rec.id, rec.step);
}

function openLesson(id, step = 'theory') {
    const ls = DSA_CATALOG[id];
    if (!ls) return;
    const st = progressData.lessons[id];
    const isFreeTrialLesson = INIT_TRIAL_IDS.includes(Number(id));
    if (!IS_TEACHER && !isFreeTrialLesson && st && !st.unlocked) {
        Swal.fire({ icon: 'info', title: 'Bài học đang khóa', text: `Em hãy đạt chuẩn Bài ${id - 1} để mở khóa Bài ${id} nhé!`, background: '#0f172a', color: '#f8fafc' });
        return;
    }
    if (window.TSGuestTrial && !window.TSGuestTrial.checkAndTrack('python_dsa', id, 'hoc_python_dsa.php?bai=' + id)) {
        return;
    }

    currentLessonId = id;
    currentExerciseIdx = 0;
    const sub = document.getElementById('dsaLessonSubheader');
    if (sub) sub.classList.remove('hidden');
    const sb = document.getElementById('dsaSidebar');
    if (sb) {
        sb.classList.add('lg:flex');
    }
    document.getElementById('viewOverview').classList.add('hidden');
    document.getElementById('viewLesson').classList.remove('hidden');

    // Chặng 1: Lý thuyết & Big-O
    document.getElementById('thHeaderCode').textContent = `I. LÝ THUYẾT & ĐỘ PHỨC TẠP BIG-O • ${ls.code || ('DSA' + String(id).padStart(2,'0'))}`;
    document.getElementById('thLessonTitle').textContent = `Bài ${String(id).padStart(2,'0')}: ${ls.title}`;
    document.getElementById('thLessonSubtitle').textContent = ls.subtitle || '';
    document.getElementById('thDiffBadge').textContent = ls.difficulty || 'Cơ bản';

    const bo = ls.big_o || {};
    document.getElementById('boBest').textContent = bo.best || '—';
    document.getElementById('boAvg').textContent = bo.average || '—';
    document.getElementById('boWorst').textContent = bo.worst || '—';
    document.getElementById('boSpace').textContent = bo.space || '—';
    document.getElementById('lsObjectives').innerHTML = (ls.objectives || []).map(o => `<li>${escapeHtml(o)}</li>`).join('');
    document.getElementById('lsTheorySections').innerHTML = (ls.theory_sections || []).map(sec => `
        <div class="dsa-subpanel rounded-2xl p-4 space-y-2">
            <h4 class="text-sm font-extrabold text-sky-300">${escapeHtml(sec.heading || '')}</h4>
            <div class="text-sm text-slate-200 leading-relaxed whitespace-pre-line">${formatSimpleMarkdown(sec.content || '')}</div>
        </div>
    `).join('');

    // Chặng 2: Mô phỏng & Code mẫu
    document.getElementById('smLessonTitle').textContent = `Bài ${String(id).padStart(2,'0')}: ${ls.title}`;
    setSampleEditorCode(getSampleCodeForLang(ls, activeDsaLang), activeDsaLang);
    document.getElementById('sampleStdinBox').value = ls.sample_stdin || '';
    document.getElementById('sampleStdoutBox').textContent = 'Nhấn "Chạy thử ví dụ" để xem kết quả...';
    document.getElementById('sampleRunTime').textContent = '';
    initVisualizer(ls.visualizer || 'bigo_chart');

    // Chặng 3: Bài thực hành
    renderPracticeTabs();
    loadPracticeExercise(0);

    // Chặng 4: Tiền sảnh Kiểm tra
    cancelExamToLobby();
    renderExamLobby();

    // Chặng 5: BTVN
    document.getElementById('hwLessonTitle').textContent = `Bài ${String(id).padStart(2,'0')}: ${ls.title}`;
    document.getElementById('homeworkContent').innerHTML = formatSimpleMarkdown(ls.homework || 'Ôn tập các bài thực hành của bài học.');

    switchStep(step);
}

function switchStep(step) {
    if (!currentLessonId) { openLesson(1, step); return; }
    currentStep = step;
    STEP_META.forEach(sm => {
        document.getElementById('stepPanel_' + sm.key).classList.toggle('hidden', sm.key !== step);
    });
    const ls = DSA_CATALOG[currentLessonId];
    const smObj = STEP_META.find(s => s.key === step) || STEP_META[0];
    document.getElementById('breadcrumbChain').textContent = `${(ls.category || '').toUpperCase()} › Bài ${String(currentLessonId).padStart(2,'0')} › ${smObj.icon} ${smObj.label}`;
    if (step === 'sample') {
        setTimeout(() => {
            initSampleAceEditor();
            if (sampleAceEditor) try { sampleAceEditor.resize(true); } catch (e) {}
            scrollToCourseTop(true);
        }, 60);
    }
    if (step === 'practice' && aceEditor) {
        setTimeout(() => {
            try { aceEditor.resize(); } catch (e) {}
            scrollToCourseTop(true);
        }, 60);
    }
    if (step === 'homework') {
        setTimeout(() => {
            ensureDsaHwEditor();
            if (dsaHwAceEditor) try { dsaHwAceEditor.resize(); } catch (e) {}
            scrollToCourseTop(true);
        }, 60);
    }
    if (step === 'exam') {
        renderExamLobby();
    }
    renderSidebarTreeAndOverview();
    window.history.replaceState({}, '', `hoc_python_dsa.php?bai=${currentLessonId}&step=${step}`);
    scrollToCourseTop(true);
}

function navigateStep(delta) {
    if (!currentLessonId) { openLesson(1, 'theory'); return; }
    const sIdx = STEP_META.findIndex(s => s.key === currentStep);
    const nextS = sIdx + delta;
    if (nextS >= 0 && nextS < STEP_META.length) {
        switchStep(STEP_META[nextS].key);
        return;
    }
    const lIdx = DSA_LESSON_IDS.indexOf(currentLessonId);
    const nextL = lIdx + (delta > 0 ? 1 : -1);
    if (nextL >= 0 && nextL < DSA_LESSON_IDS.length) {
        openLesson(DSA_LESSON_IDS[nextL], delta > 0 ? 'theory' : 'homework');
    }
}

async function markStepDone(stepKey) {
    const fd = new FormData();
    fd.append('action', 'save_step_done');
    fd.append('lesson_id', currentLessonId);
    fd.append('step_key', stepKey);
    try {
        const res = await fetch(API_URL, { method: 'POST', body: fd });
        const json = await res.json();
        if (json.success && progressData.lessons[currentLessonId]) {
            progressData.lessons[currentLessonId].steps_done = json.steps_done || {};
            renderSidebarTreeAndOverview();
        }
    } catch (e) {}
}

async function completeStepAndGo(doneStep, nextStep) {
    await markStepDone(doneStep);
    if (nextStep) {
        switchStep(nextStep);
    } else {
        navigateStep(1);
    }
}

async function runSampleCode() {
    const code = getSampleEditorCode();
    const stdin = document.getElementById('sampleStdinBox').value;
    const outEl = document.getElementById('sampleStdoutBox');
    const timeEl = document.getElementById('sampleRunTime');
    outEl.textContent = activeDsaLang === 'cpp'
        ? '⏳ Đang biên dịch & chạy trên C++17...'
        : '⏳ Đang chạy trên Pyodide Worker...';
    timeEl.textContent = '';
    const r = await runActiveLangCode(code, stdin, 3000);
    timeEl.textContent = (activeDsaLang === 'cpp' && r.compileMs)
        ? `Biên dịch: ${r.compileMs} ms • Chạy: ${r.runMs || r.elapsedMs} ms`
        : `${r.elapsedMs} ms`;
    outEl.className = 'flex-1 min-h-0 rounded-xl bg-slate-950 border p-2.5 text-xs font-mono overflow-auto whitespace-pre-wrap custom-scroll ' + (r.ok ? 'border-emerald-500/40 text-emerald-300' : 'border-rose-500/40 text-rose-300');
    outEl.textContent = r.ok ? (r.stdout || '(Không có đầu ra)') : (r.stderr || 'Lỗi thực thi');
}

// =========================================================================
// 3. ALGORITHM VISUALIZER TƯƠNG TÁC (CHẶNG 2)
// =========================================================================
let visState = {};
let visTimer = null;
function stopVisTimer() { if (visTimer) { clearInterval(visTimer); visTimer = null; } }

function initVisualizer(type) {
    stopVisTimer();
    const head = document.getElementById('visHeading');
    const desc = document.getElementById('visDesc');
    const ctrl = document.getElementById('visControls');
    const stage = document.getElementById('visStage');
    const log = document.getElementById('visLog');

    if (type === 'bigo_chart') {
        head.textContent = 'BIỂU ĐỒ TỐC ĐỘ TĂNG TRƯỞNG BIG-O THEO KÍCH THƯỚC N';
        desc.textContent = 'Kéo thanh trượt N để thấy sự bùng nổ số phép toán giữa O(1), O(log N), O(N), O(N log N) và O(N²).';
        ctrl.innerHTML = `<label class="text-xs font-mono text-sky-300 flex items-center gap-2">N = <strong id="bigoNVal" class="text-white">100</strong><input type="range" min="10" max="1000" step="10" value="100" oninput="renderBigOChart(this.value)" class="accent-sky-500 w-36"></label>`;
        renderBigOChart(100);
    } else if (type === 'binary_search' || type === 'bs_answer') {
        head.textContent = type === 'bs_answer' ? 'MÔ PHỎNG CHẶT NHỊ PHÂN TRÊN ĐÁP ÁN' : 'MÔ PHỎNG TÌM KIẾM NHỊ PHÂN (L / MID / R)';
        desc.textContent = 'Mỗi bước chia đôi không gian tìm kiếm → chỉ tốn O(log N).';
        const arr = type === 'bs_answer' ? [10, 12, 14, 15, 16, 18, 20, 22, 25] : [2, 5, 8, 12, 16, 23, 38, 56, 72, 91];
        const target = type === 'bs_answer' ? 15 : 38;
        visState = { type, arr, target, l: 0, r: arr.length - 1, mid: -1, done: false, steps: 0 };
        ctrl.innerHTML = `<button type="button" onclick="stepBinarySearch()" class="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer">Bước tiếp</button><button type="button" onclick="initVisualizer('${type}')" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer">↺ Đặt lại</button>`;
        renderBinarySearchStage();
        log.textContent = type === 'bs_answer' ? 'Bấm "Bước tiếp" để chặt nhị phân tìm H lớn nhất thỏa check(H)=True (đáp án mẫu: 15).' : `Mảng tăng dần 10 phần tử. Cần tìm X = ${target}.`;
    } else if (type === 'sorting_bars') {
        head.textContent = 'MÔ PHỎNG SẮP XẾP TRỰC QUAN (BUBBLE SORT)';
        desc.textContent = 'Quan sát từng phép so sánh & hoán đổi kèm bộ đếm.';
        visState = { arr: [34, 15, 48, 9, 27, 42, 18, 30], i: 0, j: 0, swaps: 0, comps: 0, done: false };
        ctrl.innerHTML = `<button type="button" onclick="stepBubbleSort()" class="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer">Bước tiếp</button><button type="button" onclick="autoRunSort()" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">Tự chạy</button><button type="button" onclick="initVisualizer('sorting_bars')" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer">↺ Đặt lại</button>`;
        renderSortBars(-1, -1);
        log.textContent = 'Bấm "Bước tiếp" hoặc "Tự chạy" để quan sát quá trình sắp xếp.';
    } else if (type === 'prefix_sum') {
        head.textContent = 'MÔ PHỎNG MẢNG CỘNG DỒN (PREFIX SUM) TÍNH TỔNG [L, R] TRONG O(1)';
        desc.textContent = 'Thay đổi L và R để xem tổng tính ngay bằng P[R] - P[L - 1].';
        visState = { a: [2, 4, 1, 7, 3, 5], p: [0, 2, 6, 7, 14, 17, 22] };
        ctrl.innerHTML = `<span class="text-xs text-slate-300">L:</span><input type="number" id="psL" min="1" max="6" value="2" onchange="renderPrefixSum()" class="w-12 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-white text-center"><span class="text-xs text-slate-300">R:</span><input type="number" id="psR" min="1" max="6" value="5" onchange="renderPrefixSum()" class="w-12 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-white text-center">`;
        renderPrefixSum();
    } else if (type === 'two_pointers') {
        head.textContent = 'MÔ PHỎNG CỬA SỔ TRƯỢT (SLIDING WINDOW) TÌM ĐOẠN DÀI NHẤT TỔNG ≤ 7';
        desc.textContent = 'Con trỏ L và R chỉ tiến sang phải → tổng độ phức tạp O(N).';
        visState = { a: [2, 1, 5, 1, 3, 2], s: 7, l: 0, r: -1, cur: 0, best: 0 };
        ctrl.innerHTML = `<button type="button" onclick="stepSlidingWindow()" class="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer">Trượt bước tiếp</button><button type="button" onclick="initVisualizer('two_pointers')" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer">↺ Đặt lại</button>`;
        renderSlidingWindow();
        log.textContent = 'Bấm "Trượt bước tiếp" để mở rộng R và tự co L khi tổng vượt 7.';
    } else if (type === 'stack_lifo' || type === 'queue_fifo') {
        const isStack = (type === 'stack_lifo');
        head.textContent = isStack ? 'MÔ PHỎNG STACK (LIFO — VÀO SAU RA TRƯỚC)' : 'MÔ PHỎNG DEQUE (FIFO — VÀO TRƯỚC RA TRƯỚC)';
        desc.textContent = isStack ? 'append() & pop() đều ở đỉnh Stack trong O(1).' : 'append() ở cuối và popleft() ở đầu Deque trong O(1).';
        visState = { isStack, items: [10, 20, 30], seq: 40 };
        ctrl.innerHTML = `<button type="button" onclick="visPushItem()" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">+ Push</button><button type="button" onclick="visPopItem()" class="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer">- ${isStack ? 'Pop đỉnh' : 'PopLeft đầu'}</button>`;
        renderStackQueue();
        log.textContent = isStack ? 'Stack hiện có [10, 20, 30].' : 'Queue hiện có [10, 20, 30].';
    } else {
        head.textContent = 'SƠ ĐỒ TRỰC QUAN CẤU TRÚC & LUỒNG DỮ LIỆU';
        desc.textContent = 'Minh họa cơ chế cốt lõi của cấu trúc dữ liệu / thuật toán trong bài.';
        ctrl.innerHTML = `<button type="button" onclick="runSampleCode()" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">Chạy code mẫu</button>`;
        const diagrams = {
            hash_table: `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono"><div class="p-3 rounded-xl bg-slate-900 border border-sky-500/40"><div class="text-sky-300 font-bold mb-1">1. Key</div><div>"An" → hash() → 2</div><div>"Binh" → hash() → 5</div></div><div class="p-3 rounded-xl bg-slate-900 border border-amber-500/40"><div class="text-amber-300 font-bold mb-1">2. Hash Table O(1)</div><div>Bucket[2]: 9.5</div><div>Bucket[5]: 8.0</div></div><div class="p-3 rounded-xl bg-slate-900 border border-emerald-500/40"><div class="text-emerald-300 font-bold mb-1">3. Tra cứu nhanh</div><div>if target - x in seen:</div><div>→ Giảm O(N²) xuống O(N)!</div></div></div>`,
            list_memory: `<div class="space-y-2 text-xs font-mono"><div class="flex gap-2 flex-wrap">${['a[0]=10','a[1]=20','a[2]=30','a[3]=40','+ append() O(1)'].map((t,i)=>`<div class="px-3 py-2 rounded-xl border ${i===4?'bg-emerald-500/20 border-emerald-400 text-emerald-200':'bg-slate-900 border-sky-500/40 text-sky-200'}">${t}</div>`).join('')}</div><div class="text-rose-300">⚠ insert(0, x) phải dịch toàn bộ mảng → O(N)!</div></div>`,
            dp_1d: `<div class="space-y-2 text-xs font-mono"><div class="text-sky-300 font-bold">Bảng DP 1D: dp[i] = dp[i-1] + dp[i-2]</div><div class="flex gap-2 flex-wrap">${[1,1,2,3,5,8,13,21].map((v,i)=>`<div class="px-3 py-2 rounded-xl bg-slate-900 border border-sky-500/40 text-center"><div class="text-[10px] text-slate-400">dp[${i}]</div><div class="text-emerald-300 font-bold">${v}</div></div>`).join('')}</div></div>`,
            dp_2d: `<div class="space-y-2 text-xs font-mono"><div class="text-sky-300 font-bold">0/1 Knapsack: dp[w] = max(dp[w], dp[w - wt] + val) — duyệt w NGƯỢC</div><div class="flex gap-2 flex-wrap">${[0,15,15,20,35].map((v,w)=>`<div class="px-3 py-2 rounded-xl bg-slate-900 border border-amber-500/40 text-center"><div class="text-[10px] text-slate-400">w=${w}</div><div class="text-amber-300 font-bold">${v}</div></div>`).join('')}</div></div>`,
            graph_bfs_dfs: `<div class="flex items-center justify-center gap-3 flex-wrap text-xs font-mono"><span class="px-3 py-2 rounded-full bg-sky-500/25 border border-sky-400 text-sky-200 font-bold">Đỉnh 1 (Lớp 0)</span><span>→</span><span class="px-3 py-2 rounded-full bg-emerald-500/25 border border-emerald-400 text-emerald-200 font-bold">Đỉnh 2, 3 (Lớp 1)</span><span>→</span><span class="px-3 py-2 rounded-full bg-amber-500/25 border border-amber-400 text-amber-200 font-bold">Đỉnh 4, 5 (Lớp 2)</span></div>`,
            dijkstra_graph: `<div class="flex items-center justify-center gap-3 flex-wrap text-xs font-mono"><span class="px-3 py-2 rounded-xl bg-sky-500/20 border border-sky-400 text-sky-200">dist[1]=0</span><span>--(w=2)--></span><span class="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-200">dist[2]=2</span><span>--(w=3)--></span><span class="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-200">dist[4]=5 (Min!)</span></div>`,
        };
        stage.innerHTML = diagrams[type] || `<div class="text-center text-xs text-slate-300 font-mono py-5">Chạy thử code mẫu bên dưới bằng Python 3.12 Worker để quan sát luồng thực thi!</div>`;
        log.textContent = 'Mẹo: Thử thay đổi dữ liệu stdin bên dưới và bấm "Chạy thử ví dụ" để kiểm chứng.';
    }
}

function renderBigOChart(nVal) {
    const n = Number(nVal);
    document.getElementById('bigoNVal').textContent = n;
    const rows = [
        { label: 'O(1)', ops: 1, color: 'bg-emerald-400' },
        { label: 'O(log N)', ops: Math.max(1, Math.round(Math.log2(n))), color: 'bg-teal-400' },
        { label: 'O(N)', ops: n, color: 'bg-sky-400' },
        { label: 'O(N log N)', ops: Math.round(n * Math.log2(n)), color: 'bg-amber-400' },
        { label: 'O(N²)', ops: n * n, color: 'bg-rose-500' },
    ];
    const maxOps = Math.max(...rows.map(r => r.ops), 1);
    document.getElementById('visStage').innerHTML = `<div class="space-y-2.5">${rows.map(r => {
        const pct = Math.max(2, Math.min(100, Math.round((Math.log10(r.ops + 1) / Math.log10(maxOps + 1)) * 100)));
        return `<div class="grid grid-cols-12 items-center gap-2 text-xs"><div class="col-span-3 sm:col-span-2 font-mono font-bold text-slate-200">${r.label}</div><div class="col-span-6 sm:col-span-7 h-5 rounded-lg bg-slate-900 overflow-hidden border border-slate-800"><div class="h-full ${r.color}" style="width:${pct}%"></div></div><div class="col-span-3 text-right font-mono text-[11px] text-slate-300">${r.ops.toLocaleString()}</div></div>`;
    }).join('')}</div>`;
    document.getElementById('visLog').textContent = `N = ${n}: O(N²) tốn ${(n*n).toLocaleString()} phép toán — gấp ${Math.round((n*n)/Math.max(1, Math.round(n*Math.log2(n))))} lần O(N log N)!`;
}

function renderBinarySearchStage() {
    const { arr, l, r, mid } = visState;
    document.getElementById('visStage').innerHTML = `<div class="flex items-end justify-center gap-2 flex-wrap py-2">${arr.map((v, idx) => {
        const inRange = (idx >= l && idx <= r);
        const isMid = (idx === mid);
        const cls = isMid ? 'bg-amber-500/30 border-amber-400 text-white scale-110' : (inRange ? 'bg-sky-500/20 border-sky-400/60 text-sky-100' : 'bg-slate-900 border-slate-800 text-slate-500 opacity-40');
        const tag = [idx === l ? 'L' : '', idx === mid ? 'M' : '', idx === r ? 'R' : ''].filter(Boolean).join('/');
        return `<div class="flex flex-col items-center gap-1"><div class="text-[10px] font-mono font-bold text-amber-300 h-4">${tag}</div><div class="w-11 h-11 rounded-xl border-2 flex items-center justify-center font-mono font-bold text-sm transition ${cls}">${v}</div><div class="text-[10px] font-mono text-slate-500">[${idx}]</div></div>`;
    }).join('')}</div>`;
}
function stepBinarySearch() {
    if (visState.done) return;
    const { arr, l, r, target, type } = visState;
    if (l > r) { visState.done = true; document.getElementById('visLog').textContent = `Kết thúc sau ${visState.steps} bước!`; return; }
    visState.steps++;
    const mid = Math.floor((l + r) / 2);
    visState.mid = mid;
    renderBinarySearchStage();
    const val = arr[mid];
    if (type === 'bs_answer') {
        const ok = val <= target;
        document.getElementById('visLog').textContent = `Bước ${visState.steps}: mid=${mid} (H=${val}) → check(${val})=${ok ? 'TRUE (L=mid+1)' : 'FALSE (R=mid-1)'}`;
        if (ok) visState.l = mid + 1; else visState.r = mid - 1;
    } else if (val === target) {
        visState.done = true;
        document.getElementById('visLog').textContent = `✅ Bước ${visState.steps}: Tìm thấy X=${target} tại chỉ số ${mid}!`;
    } else if (val < target) {
        document.getElementById('visLog').textContent = `Bước ${visState.steps}: a[${mid}]=${val} < ${target} → L = ${mid + 1}.`;
        visState.l = mid + 1;
    } else {
        document.getElementById('visLog').textContent = `Bước ${visState.steps}: a[${mid}]=${val} > ${target} → R = ${mid - 1}.`;
        visState.r = mid - 1;
    }
}

function renderSortBars(activeA, activeB) {
    const arr = visState.arr || [];
    const maxV = Math.max(...arr, 1);
    document.getElementById('visStage').innerHTML = `<div class="flex items-end justify-center gap-2.5 h-36 pt-3">${arr.map((v, idx) => {
        const h = Math.max(18, Math.round((v / maxV) * 108));
        const bg = (idx === activeA || idx === activeB) ? 'bg-amber-400' : (idx >= arr.length - visState.i ? 'bg-emerald-500' : 'bg-sky-500');
        return `<div class="flex flex-col items-center gap-1"><span class="text-[11px] font-mono font-bold text-slate-200">${v}</span><div class="vis-bar w-8 sm:w-10 rounded-t-lg ${bg}" style="height:${h}px"></div></div>`;
    }).join('')}</div>`;
}
function stepBubbleSort() {
    if (visState.done) { stopVisTimer(); return; }
    const arr = visState.arr, n = arr.length;
    if (visState.i >= n - 1) { visState.done = true; stopVisTimer(); renderSortBars(-1, -1); document.getElementById('visLog').textContent = `✅ Hoàn tất! ${visState.comps} so sánh, ${visState.swaps} hoán đổi.`; return; }
    const j = visState.j;
    visState.comps++;
    let sw = false;
    if (arr[j] > arr[j + 1]) { [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]; visState.swaps++; sw = true; }
    renderSortBars(j, j + 1);
    document.getElementById('visLog').textContent = `So sánh [${j}] và [${j+1}] → ${sw ? 'Hoán đổi!' : 'Giữ nguyên.'} (So sánh: ${visState.comps}, Hoán đổi: ${visState.swaps})`;
    visState.j++;
    if (visState.j >= n - 1 - visState.i) { visState.j = 0; visState.i++; }
}
function autoRunSort() { stopVisTimer(); visTimer = setInterval(stepBubbleSort, 240); }

function renderPrefixSum() {
    let l = Math.max(1, Math.min(6, parseInt(document.getElementById('psL')?.value || '2', 10)));
    let r = Math.max(l, Math.min(6, parseInt(document.getElementById('psR')?.value || '5', 10)));
    const { a, p } = visState;
    document.getElementById('visStage').innerHTML = `<div class="space-y-3 font-mono text-xs"><div class="flex items-center gap-2 flex-wrap"><span class="w-16 text-slate-400">Mảng a:</span>${a.map((v, i) => `<div class="w-11 py-2 rounded-xl border text-center font-bold ${(i+1>=l && i+1<=r)?'bg-sky-500/30 border-sky-400 text-white':'bg-slate-900 border-slate-800 text-slate-400'}"><div class="text-[9px] text-slate-400">a[${i+1}]</div>${v}</div>`).join('')}</div><div class="flex items-center gap-2 flex-wrap"><span class="w-16 text-amber-300">Prefix P:</span>${p.map((v, i) => `<div class="w-11 py-2 rounded-xl border text-center font-bold ${(i===r || i===l-1)?'bg-amber-500/30 border-amber-400 text-amber-100':'bg-slate-900 border-slate-800 text-slate-400'}"><div class="text-[9px] text-slate-400">P[${i}]</div>${v}</div>`).join('')}</div></div>`;
    document.getElementById('visLog').textContent = `Tổng [${l}, ${r}] = P[${r}] - P[${l-1}] = ${p[r]} - ${p[l-1]} = ${p[r] - p[l-1]} (O(1)!)`;
}

function renderSlidingWindow() {
    const { a, l, r, cur, s } = visState;
    document.getElementById('visStage').innerHTML = `<div class="flex items-end justify-center gap-2 flex-wrap py-2">${a.map((v, i) => {
        const inW = (r >= 0 && i >= l && i <= r);
        const tag = [i === l && r >= 0 ? 'L' : '', i === r ? 'R' : ''].filter(Boolean).join('/');
        return `<div class="flex flex-col items-center gap-1"><div class="text-[10px] font-mono font-bold text-emerald-300 h-4">${tag}</div><div class="w-12 h-12 rounded-xl border-2 flex items-center justify-center font-mono font-bold text-sm ${inW ? (cur > s ? 'bg-rose-500/30 border-rose-400 text-white' : 'bg-emerald-500/25 border-emerald-400 text-white') : 'bg-slate-900 border-slate-800 text-slate-500'}">${v}</div></div>`;
    }).join('')}</div>`;
}
function stepSlidingWindow() {
    const st = visState;
    if (st.cur > st.s && st.l <= st.r) { st.cur -= st.a[st.l]; st.l++; if (st.cur <= st.s) st.best = Math.max(st.best, st.r - st.l + 1); renderSlidingWindow(); document.getElementById('visLog').textContent = `Co L=${st.l}. Tổng=${st.cur}, Best=${st.best}.`; return; }
    if (st.r >= st.a.length - 1) { document.getElementById('visLog').textContent = `✅ Xong mảng! Đoạn dài nhất có tổng ≤ ${st.s} là ${st.best}.`; return; }
    st.r++; st.cur += st.a[st.r]; if (st.cur <= st.s) st.best = Math.max(st.best, st.r - st.l + 1); renderSlidingWindow();
    document.getElementById('visLog').textContent = `Mở R=${st.r} (+${st.a[st.r]}) → Cửa sổ [${st.l}..${st.r}], tổng=${st.cur}, Best=${st.best}.`;
}

function renderStackQueue() {
    const { isStack, items } = visState;
    document.getElementById('visStage').innerHTML = `<div class="flex items-center justify-center gap-2 flex-wrap py-3">${items.length === 0 ? '<span class="text-xs text-slate-500 font-mono">(Rỗng)</span>' : items.map((v, idx) => {
        const isEdge = isStack ? (idx === items.length - 1) : (idx === 0);
        return `<div class="px-4 py-2.5 rounded-xl border-2 font-mono font-bold text-sm ${isEdge ? 'bg-amber-500/25 border-amber-400 text-amber-100' : 'bg-slate-900 border-sky-500/40 text-sky-200'}">${v}${isEdge ? (isStack ? ' ← TOP' : ' ← FRONT') : ''}</div>`;
    }).join('')}</div>`;
}
function visPushItem() { const v = visState.seq; visState.seq += 10; visState.items.push(v); renderStackQueue(); document.getElementById('visLog').textContent = `Đã đẩy ${v} vào cuối trong O(1).`; }
function visPopItem() { if (!visState.items.length) return; const v = visState.isStack ? visState.items.pop() : visState.items.shift(); renderStackQueue(); document.getElementById('visLog').textContent = `Đã lấy ra ${v} trong O(1).`; }

// =========================================================================
// 4. CHẶNG 3: THỰC HÀNH AUTO-JUDGE + GỢI Ý 3 TẦNG + AI MENTOR
// =========================================================================
function initAceEditor() {
    if (aceEditor) return;
    aceEditor = ace.edit('practiceAceEditor');
    aceEditor.setTheme('ace/theme/one_dark');
    aceEditor.session.setMode('ace/mode/python');
    aceEditor.setOptions({ fontSize: '14px', enableBasicAutocompletion: true, enableLiveAutocompletion: true, showPrintMargin: false, tabSize: 4, useSoftTabs: true });
}

function renderPracticeTabs() {
    const ls = DSA_CATALOG[currentLessonId];
    const exList = ls.exercises || [];
    const subs = (progressData.lessons[currentLessonId] && progressData.lessons[currentLessonId].submissions) || {};
    document.getElementById('practiceTabsBar').innerHTML = exList.map((ex, idx) => {
        const sub = subs[idx];
        const isActive = (idx === currentExerciseIdx);
        const vBadge = sub ? (sub.verdict === 'AC' ? '✅ AC' : sub.verdict) : (ex.level || 'Bài tập');
        return `<button type="button" onclick="loadPracticeExercise(${idx})" class="px-3.5 py-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-2.5 ${
            isActive
                ? 'bg-gradient-to-r from-sky-600/90 to-indigo-600/90 border-sky-300 text-white shadow-lg shadow-sky-900/50'
                : 'bg-slate-800/80 border-slate-600/80 text-slate-100 hover:bg-slate-800 hover:border-sky-400/70'
        }">
            <div class="flex items-center gap-2 min-w-0">
                <span class="w-6 h-6 rounded-lg font-mono text-[11px] font-black flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-white/20 text-white' : 'bg-sky-500/20 text-sky-300 border border-sky-500/35'
                }">${String(idx + 1).padStart(2, '0')}</span>
                <span class="text-xs font-extrabold truncate">${escapeHtml(ex.title)}</span>
            </div>
            <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md shrink-0 ${
                sub && sub.verdict === 'AC'
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                    : (isActive ? 'bg-white/15 text-sky-100' : 'bg-slate-900/90 text-amber-300 border border-slate-700')
            }">${escapeHtml(vBadge)}</span>
        </button>`;
    }).join('');
}

function loadPracticeExercise(idx) {
    initAceEditor();
    const exList = DSA_CATALOG[currentLessonId].exercises || [];
    if (!exList[idx]) return;
    currentExerciseIdx = idx;
    revealedHintsCount = 0;
    lastJudgeState = { verdict: '', errorSummary: '' };
    const ex = exList[idx];
    const subs = (progressData.lessons[currentLessonId] && progressData.lessons[currentLessonId].submissions) || {};
    const saved = subs[idx];

    document.getElementById('exLevelBadge').textContent = ex.level || 'Cơ bản';
    document.getElementById('exTitle').textContent = ex.title || '';
    document.getElementById('exStatement').textContent = ex.statement || '';
    document.getElementById('exInputDesc').textContent = ex.input_desc || '';
    document.getElementById('exOutputDesc').textContent = ex.output_desc || '';
    document.getElementById('exConstraints').textContent = '⏱ ' + (ex.constraints || 'Giới hạn: 2.5s');

    const vEl = document.getElementById('exVerdictBadge');
    const subBtn = document.getElementById('btnSubmitPractice');
    if (saved) {
        const isAc = (saved.verdict === 'AC');
        vEl.innerHTML = `<span class="w-2 h-2 rounded-full ${isAc ? 'bg-emerald-400' : 'bg-amber-400'}"></span><span>${isAc ? `Đã nộp • ${saved.passed_tests}/${saved.total_tests} AC` : `Đã nộp • ${saved.verdict} (${saved.passed_tests}/${saved.total_tests})`}</span>`;
        vEl.className = 'inline-flex items-center gap-1.5 text-xs font-mono font-bold ' + (isAc ? 'text-emerald-300' : 'text-amber-300');
        if (subBtn) subBtn.textContent = '📤 Nộp lại';
    } else {
        vEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-slate-500"></span><span>Chưa nộp</span>`;
        vEl.className = 'inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-400';
        if (subBtn) subBtn.textContent = '📤 Nộp bài';
    }

    const sampleTcs = (ex.test_cases || []).filter(t => !t.hidden);
    const firstSample = sampleTcs[0] || (ex.test_cases || [])[0] || null;
    document.getElementById('exSampleInBox').textContent = firstSample && firstSample.input ? firstSample.input : '(Không có dữ liệu vào)';
    document.getElementById('exSampleOutBox').textContent = firstSample && firstSample.expected ? firstSample.expected : '—';

    document.getElementById('exHintsDrawer').classList.add('hidden');
    document.getElementById('aiMentorDrawer').classList.add('hidden');
    document.getElementById('exHintsList').innerHTML = '';
    const totalHints = (ex.hints || []).length;
    const savedGate = window.TeenSchoolsAiMentorGate ? window.TeenSchoolsAiMentorGate.getState(currentLessonId, 'practice', idx) : { hintsOpened: 0 };
    revealedHintsCount = Math.min(totalHints, Number(savedGate.hintsOpened || 0));
    const hintBtn = document.getElementById('btnRevealHint');
    hintBtn.disabled = (totalHints === 0);
    hintBtn.textContent = totalHints > 0 ? `💡 Xem gợi ý (${revealedHintsCount}/${totalHints})` : '💡 Xem gợi ý';
    if (revealedHintsCount > 0) {
        document.getElementById('exHintsList').innerHTML = (ex.hints || []).slice(0, revealedHintsCount).map((h, i) => `
            <div class="p-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-100"><strong class="text-amber-300">Tầng ${i+1}:</strong> ${formatSimpleMarkdown(h)}</div>
        `).join('');
    }

    aceEditor.session.setMode(activeDsaLang === 'cpp' ? 'ace/mode/c_cpp' : 'ace/mode/python');
    const draftKey = `${currentLessonId}_${idx}_${activeDsaLang}`;
    if (typeof practiceLangDrafts[draftKey] === 'string') {
        aceEditor.setValue(practiceLangDrafts[draftKey], -1);
    } else {
        aceEditor.setValue(getInitialPracticeCode(ex, activeDsaLang, saved), -1);
    }
    renderLangComparisonPanel(ex);
    const compDrawer = document.getElementById('langComparisonDrawer');
    if (compDrawer) {
        if (saved && saved.verdict === 'AC') compDrawer.classList.remove('hidden');
        else compDrawer.classList.add('hidden');
    }
    document.getElementById('practiceCustomIn').value = firstSample ? firstSample.input : '';
    document.getElementById('judgeSummaryText').textContent = 'Sẵn sàng';
    document.getElementById('practiceTerminalBox').innerHTML = 'Nhấn "▶ Chạy thử", "🚀 Chấm Test" để kiểm tra hoặc "📤 Nộp bài" để chấm và lưu kết quả.';
    updateTeacherLoadSolutionBtn();
    renderPracticeTabs();
}

function updateTeacherLoadSolutionBtn() {
    if (!IS_TEACHER) return;
    const btn = document.getElementById('btnTeacherLoadSolution');
    if (!btn) return;
    const ex = DSA_CATALOG[currentLessonId]?.exercises?.[currentExerciseIdx];
    const langLabel = activeDsaLang === 'cpp' ? 'C++17' : 'Python';
    const hasSol = !!(ex && (activeDsaLang === 'cpp' ? ex.solution_code_cpp : ex.solution_code_python));
    btn.disabled = !hasSol;
    btn.textContent = hasSol
        ? `👨‍🏫 Nạp lời giải (${langLabel})`
        : `👨‍🏫 Chưa có lời giải (${langLabel})`;
    btn.className = hasSol
        ? 'px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-300 text-xs font-extrabold cursor-pointer transition inline-flex items-center gap-1.5'
        : 'px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-500 text-xs font-bold cursor-not-allowed inline-flex items-center gap-1.5';
}

function loadTeacherExerciseSolution(forceLang = null) {
    if (!IS_TEACHER) return;
    if (forceLang && (forceLang === 'python' || forceLang === 'cpp') && forceLang !== activeDsaLang) {
        setActiveDsaLang(forceLang);
    }
    initAceEditor();
    const ex = DSA_CATALOG[currentLessonId]?.exercises?.[currentExerciseIdx];
    if (!aceEditor || !ex) return;
    const isCpp = (activeDsaLang === 'cpp');
    const sol = isCpp ? (ex.solution_code_cpp || '') : (ex.solution_code_python || '');
    if (!sol.trim()) {
        Swal.fire({
            icon: 'info',
            title: 'Chưa có code lời giải',
            text: `Bài tập này chưa có lời giải mẫu cho ${isCpp ? 'C++17' : 'Python 3.12'}.`,
            background: '#0f172a',
            color: '#f8fafc'
        });
        return;
    }
    aceEditor.session.setMode(isCpp ? 'ace/mode/c_cpp' : 'ace/mode/python');
    aceEditor.setValue(sol, -1);
    aceEditor.focus();
    practiceLangDrafts[`${currentLessonId}_${currentExerciseIdx}_${activeDsaLang}`] = sol;

    const sumEl = document.getElementById('judgeSummaryText');
    if (sumEl) {
        sumEl.textContent = `👨‍🏫 Đã nạp lời giải ${isCpp ? 'C++17' : 'Python 3.12'}`;
    }
    const termEl = document.getElementById('practiceTerminalBox');
    if (termEl) {
        termEl.innerHTML = `<div class="text-emerald-300">👨‍🏫 Đã nạp lời giải chuẩn (${isCpp ? 'C++17' : 'Python 3.12'}). Nhấn "▶ Chạy thử" hoặc "🚀 Chạy &amp; Chấm Test" để kiểm tra.</div>`;
    }
    const btn = document.getElementById('btnTeacherLoadSolution');
    if (btn) {
        btn.textContent = `✓ Đã nạp ${isCpp ? 'C++17' : 'Python'}`;
        setTimeout(() => updateTeacherLoadSolutionBtn(), 1500);
    }
}

function useSampleInput(sampleIdx) {
    const ex = DSA_CATALOG[currentLessonId].exercises[currentExerciseIdx];
    const sampleTcs = (ex.test_cases || []).filter(t => !t.hidden);
    const tc = sampleTcs[sampleIdx] || (ex.test_cases || [])[0];
    if (tc) document.getElementById('practiceCustomIn').value = tc.input || '';
}
function resetExerciseStarter() {
    const ex = DSA_CATALOG[currentLessonId].exercises[currentExerciseIdx];
    if (aceEditor && ex) {
        const starter = activeDsaLang === 'cpp' ? getDefaultCppStarter(ex) : (ex.starter_code || '');
        aceEditor.setValue(starter, -1);
        practiceLangDrafts[`${currentLessonId}_${currentExerciseIdx}_${activeDsaLang}`] = starter;
    }
}
function revealNextHint() {
    const hints = DSA_CATALOG[currentLessonId].exercises[currentExerciseIdx].hints || [];
    if (!hints.length) return;
    document.getElementById('exHintsDrawer').classList.remove('hidden');
    if (revealedHintsCount < hints.length) revealedHintsCount++;
    if (window.TeenSchoolsAiMentorGate) {
        window.TeenSchoolsAiMentorGate.recordHint(currentLessonId, 'practice', currentExerciseIdx, revealedHintsCount, hints.length);
    }
    document.getElementById('exHintsList').innerHTML = hints.slice(0, revealedHintsCount).map((h, i) => `
        <div class="p-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-100"><strong class="text-amber-300">Tầng ${i+1}:</strong> ${formatSimpleMarkdown(h)}</div>
    `).join('');
    const btn = document.getElementById('btnRevealHint');
    btn.textContent = `💡 Xem gợi ý (${revealedHintsCount}/${hints.length})`;
}

async function runCustomPracticeCode() {
    const code = aceEditor ? aceEditor.getValue() : '';
    const stdin = document.getElementById('practiceCustomIn').value;
    const term = document.getElementById('practiceTerminalBox');
    const sumEl = document.getElementById('judgeSummaryText');
    sumEl.textContent = activeDsaLang === 'cpp' ? 'Đang biên dịch C++17...' : 'Đang chạy...';
    term.innerHTML = activeDsaLang === 'cpp'
        ? '<div class="text-amber-300">⏳ Đang biên dịch &amp; chạy trên C++17...</div>'
        : '<div class="text-sky-300">⏳ Đang thực thi trên Python 3.12 Web Worker...</div>';
    const r = await runActiveLangCode(code, stdin, 2500);
    const timeLabel = (activeDsaLang === 'cpp' && r.compileMs)
        ? `Biên dịch ${r.compileMs}ms • Chạy ${r.runMs || r.elapsedMs}ms`
        : `${r.elapsedMs} ms`;
    sumEl.textContent = `${timeLabel} • ${r.ok ? 'Chạy xong' : (r.tle ? 'TLE' : (r.errorType === 'CE' ? 'Lỗi biên dịch' : 'Lỗi'))}`;
    if (r.ok) {
        term.innerHTML = `<div class="text-[11px] text-slate-400 mb-1">▶ Output (${timeLabel}):</div><pre class="text-emerald-300 whitespace-pre-wrap">${escapeHtml(r.stdout || '(Không có đầu ra)')}</pre>`;
    } else {
        term.innerHTML = `<div class="text-[11px] text-rose-400 mb-1">✕ ${r.tle ? 'Time Limit Exceeded' : (r.errorType === 'CE' ? 'Lỗi biên dịch C++ (Compile Error)' : 'Lỗi thực thi')} (${timeLabel}):</div><pre class="text-rose-300 whitespace-pre-wrap">${escapeHtml(r.stderr || 'Lỗi chạy code')}</pre>`;
    }
}

function normalizeOutput(s) {
    return String(s || '').replace(/\r\n/g, '\n').trim().split('\n').map(l => l.trimEnd()).join('\n');
}

function submitPracticeExercise() {
    runPracticeAutoJudge(true);
}

async function runPracticeAutoJudge(isExplicitSubmit = false) {
    const ex = DSA_CATALOG[currentLessonId].exercises[currentExerciseIdx];
    const tcs = ex.test_cases || [];
    const code = aceEditor ? aceEditor.getValue() : '';
    if (!code.trim()) {
        Swal.fire({ icon: 'warning', title: 'Chưa nhập mã nguồn', text: `Hãy viết code ${activeDsaLang === 'cpp' ? 'C++17' : 'Python'} trước khi ${isExplicitSubmit ? 'nộp bài' : 'chấm'} nhé!`, background: '#0f172a', color: '#f8fafc' });
        return;
    }
    const btn = document.getElementById('btnAutoJudge');
    const subBtn = document.getElementById('btnSubmitPractice');
    const listEl = document.getElementById('practiceTerminalBox');
    const sumEl = document.getElementById('judgeSummaryText');
    if (btn) {
        btn.disabled = true;
        if (!isExplicitSubmit) btn.textContent = activeDsaLang === 'cpp' ? '⏳ Đang chấm C++...' : '⏳ Đang chấm...';
    }
    if (subBtn) {
        subBtn.disabled = true;
        if (isExplicitSubmit) subBtn.textContent = '⏳ Đang nộp...';
    }
    listEl.innerHTML = '';

    let passed = 0, maxMs = 0, overallVerdict = 'AC', firstErrorDetail = '';
    for (let i = 0; i < tcs.length; i++) {
        const tc = tcs[i];
        sumEl.textContent = `${isExplicitSubmit ? 'Đang chấm & nộp' : 'Đang chấm'} Test ${i + 1}/${tcs.length} (${activeDsaLang === 'cpp' ? 'C++17' : 'Python'})...`;
        const r = await runActiveLangCode(code, tc.input, 2500);
        const runElapsed = (activeDsaLang === 'cpp' && r.runMs) ? r.runMs : (r.elapsedMs || 0);
        maxMs = Math.max(maxMs, runElapsed);
        let v = 'AC', detail = '';
        if (r.tle) { v = 'TLE'; detail = r.stderr; }
        else if (!r.ok) { v = (r.errorType === 'SyntaxError' || r.errorType === 'CE') ? 'CE' : 'RE'; detail = r.stderr; }
        else {
            const got = normalizeOutput(r.stdout), exp = normalizeOutput(tc.expected);
            if (got === exp) { v = 'AC'; passed++; }
            else {
                v = 'WA';
                detail = tc.hidden ? 'Kết quả chưa khớp với test ẩn (kiểm tra biên & logic).' : `Kỳ vọng: "${exp.slice(0,120)}" | Nhận được: "${got.slice(0,120)}"`;
            }
        }
        if (v !== 'AC' && overallVerdict === 'AC') { overallVerdict = v; firstErrorDetail = `${tc.label || ('Test ' + (i+1))}: ${v} — ${detail}`; }
        const badgeCls = v === 'AC' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : (v === 'TLE' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40');
        listEl.innerHTML += `<div class="p-2 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col gap-1"><div class="flex items-center justify-between gap-2"><span class="font-semibold text-slate-200 truncate">${escapeHtml(tc.label || ('Test #' + (i+1)))} ${tc.hidden ? '<span class="text-[10px] text-slate-500">(Ẩn)</span>' : ''}</span><div class="flex items-center gap-2 shrink-0"><span class="text-[10px] text-slate-400">${runElapsed}ms</span><span class="px-1.5 py-0.5 rounded border text-[10px] font-bold ${badgeCls}">${v}</span></div></div>${detail ? `<div class="text-[11px] text-rose-300 whitespace-pre-wrap">${escapeHtml(detail)}</div>` : ''}</div>`;
        // Nếu bị Compile Error ở test 1 thì dừng ngay, không biên dịch lặp lại các test sau
        if (v === 'CE') break;
    }

    lastJudgeState = { verdict: overallVerdict, errorSummary: firstErrorDetail };
    sumEl.innerHTML = `<span class="font-bold ${overallVerdict==='AC'?'text-emerald-400':'text-amber-300'}">${overallVerdict} (${passed}/${tcs.length}) • ${maxMs} ms • ${activeDsaLang === 'cpp' ? 'C++17' : 'Python'}</span>`;

    if (overallVerdict === 'AC') {
        toggleLangComparisonDrawer(true);
    }

    const fd = new FormData();
    fd.append('action', 'save_submission');
    fd.append('lesson_id', currentLessonId);
    fd.append('exercise_idx', currentExerciseIdx);
    fd.append('code_content', code);
    fd.append('verdict', overallVerdict);
    fd.append('passed_tests', passed);
    fd.append('total_tests', tcs.length);
    fd.append('max_time_ms', maxMs);
    fd.append('lang', activeDsaLang);
    let savedOk = false;
    let saveErrMsg = '';
    try {
        const res = await fetch(API_URL, { method: 'POST', body: fd });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json && json.success) {
            savedOk = true;
            if (overallVerdict === 'AC') await markStepDone('practice');
            await loadProgress();
            renderPracticeTabs();
            const vEl = document.getElementById('exVerdictBadge');
            const isAc = (overallVerdict === 'AC');
            vEl.innerHTML = `<span class="w-2 h-2 rounded-full ${isAc ? 'bg-emerald-400' : 'bg-amber-400'}"></span><span>${isAc ? `Đã nộp • ${passed}/${tcs.length} AC` : `Đã nộp • ${overallVerdict} (${passed}/${tcs.length})`}</span>`;
            vEl.className = 'inline-flex items-center gap-1.5 text-xs font-mono font-bold ' + (isAc ? 'text-emerald-300' : 'text-amber-300');
        } else {
            saveErrMsg = (json && json.message) ? json.message : (res.status === 401 ? 'Vui lòng đăng nhập tài khoản để nộp bài và lưu kết quả.' : 'Không thể lưu bài nộp lên máy chủ.');
        }
    } catch (e) {
        saveErrMsg = 'Lỗi kết nối máy chủ khi nộp bài.';
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = '🚀 Chấm Test';
        }
        if (subBtn) {
            subBtn.disabled = false;
            const hasPrevSub = !!(progressData.lessons[currentLessonId]?.submissions?.[currentExerciseIdx]);
            subBtn.textContent = (savedOk || hasPrevSub) ? '📤 Nộp lại' : '📤 Nộp bài';
        }
    }

    if (isExplicitSubmit) {
        const scoreTxt = tcs.length > 0 ? ((passed / tcs.length) * 10).toFixed(1) : '0.0';
        if (savedOk) {
            Swal.fire({
                icon: overallVerdict === 'AC' ? 'success' : 'info',
                title: overallVerdict === 'AC' ? '🎉 Nộp bài thành công (AC)!' : `📤 Đã ghi nhận bài nộp (${overallVerdict})`,
                text: overallVerdict === 'AC'
                    ? `Xuất sắc! Bài làm đã vượt qua toàn bộ ${passed}/${tcs.length} test (${scoreTxt}/10 điểm) và đã lưu lên hệ thống.`
                    : `Bài làm đạt ${passed}/${tcs.length} test (${scoreTxt}/10 điểm). Em có thể xem chi tiết lỗi ở Terminal, sửa code và bấm "Nộp lại" bất cứ lúc nào.`,
                background: '#0f172a',
                color: '#f8fafc'
            });
        } else {
            Swal.fire({
                icon: 'warning',
                title: 'Chưa thể lưu bài nộp',
                text: saveErrMsg || 'Vui lòng đăng nhập tài khoản để nộp bài.',
                background: '#0f172a',
                color: '#f8fafc'
            });
        }
    }
}

function askAiMentor() {
    const ex = DSA_CATALOG[currentLessonId]?.exercises?.[currentExerciseIdx];
    const totalHints = (ex?.hints || []).length || 3;
    const runMentor = async () => {
        const btn = document.getElementById('btnAiMentor');
        const drawer = document.getElementById('aiMentorDrawer');
        const box = document.getElementById('aiMentorBox');
        if (drawer) drawer.classList.remove('hidden');
        btn.disabled = true; btn.textContent = '⏳ Đang phân tích...';
        box.textContent = 'AI Mentor đang đọc code và đánh giá độ phức tạp Big-O...';
        const fd = new FormData();
        fd.append('action', 'ai_hint');
        fd.append('lesson_id', currentLessonId);
        fd.append('exercise_idx', currentExerciseIdx);
        fd.append('code_content', aceEditor ? aceEditor.getValue() : '');
        fd.append('verdict', lastJudgeState.verdict || '');
        fd.append('error_summary', lastJudgeState.errorSummary || '');
        try {
            const res = await fetch(API_URL, { method: 'POST', body: fd });
            const json = await res.json();
            if (json.locked && window.TeenSchoolsAiMentorGate) {
                if (drawer) drawer.classList.add('hidden');
                window.TeenSchoolsAiMentorGate.showLockedNotice(json.message);
                return;
            }
            box.innerHTML = json.success ? formatSimpleMarkdown(json.hint || '') : escapeHtml(json.message || 'Lỗi.');
        } catch (e) { box.textContent = 'Lỗi kết nối AI Mentor.'; }
        finally { btn.disabled = false; btn.textContent = '🤖 AI Mentor (Gợi ý Big-O)'; }
    };
    if (window.TeenSchoolsAiMentorGate && typeof window.TeenSchoolsAiMentorGate.guardOrRun === 'function') {
        window.TeenSchoolsAiMentorGate.guardOrRun(currentLessonId, 'practice', currentExerciseIdx, totalHints, runMentor);
    } else {
        runMentor();
    }
}

// =========================================================================
// 5. CHẶNG 4: KIỂM TRA (TIỀN SẢNH 2 CỘT + ĐẢO ĐỀ + KHÓA XEM ĐÁP ÁN)
// =========================================================================
function renderExamLobby() {
    if (!currentLessonId || !DSA_CATALOG[currentLessonId]) return;
    const ls = DSA_CATALOG[currentLessonId];
    const ex = ls.exam || {};
    const st = progressData.lessons[currentLessonId] || { pass_score: 7.5, exam_score: null, exam_attempts: 0, is_passed: false };
    const passReq = Number(st.pass_score ?? 7.5);

    const mcqN = (ex.mcq_questions || []).length;
    const tfN = (ex.true_false_questions || []).length;
    const shN = (ex.short_answer_questions || []).length;
    const totalQ = mcqN + tfN + shN;

    const mcqPt = Number(ex.mcq_points_per_question ?? 0.5);
    const tfPt = Number(ex.tf_points_per_question ?? 2.0);
    const shPt = Number(ex.short_points_per_question ?? 1.0);
    const maxRaw = Math.max(0.01, mcqN * mcqPt + tfN * tfPt + shN * shPt);
    const scale = 10.0 / maxRaw;

    document.getElementById('examLobbyHeading').textContent = `IV. KIỂM TRA KẾT THÚC BÀI HỌC (${totalQ} CÂU – ĐIỀU KIỆN QUA BÀI)`;
    document.getElementById('rulePassScore').textContent = `${passReq}/10 điểm`;
    document.getElementById('lobbyMcqSub').textContent = `${mcqN} câu × ${(mcqPt * scale).toFixed(2).replace('.', ',')} điểm`;
    document.getElementById('lobbyMcqPts').textContent = `${(mcqN * mcqPt * scale).toFixed(1).replace('.', ',')}đ`;
    document.getElementById('lobbyTfSub').textContent = `${tfN} câu × ${(tfPt * scale).toFixed(2).replace('.', ',')} điểm (4 ý a, b, c, d — barem Bộ GD&ĐT)`;
    document.getElementById('lobbyTfPts').textContent = `${(tfN * tfPt * scale).toFixed(1).replace('.', ',')}đ`;
    document.getElementById('lobbyShortSub').textContent = `${shN} câu × ${(shPt * scale).toFixed(2).replace('.', ',')} điểm (chấm tự động trên Server)`;
    document.getElementById('lobbyShortPts').textContent = `${(shN * shPt * scale).toFixed(1).replace('.', ',')}đ`;

    // Bonus pill
    const best = st.exam_score !== null && st.exam_score !== undefined ? Number(st.exam_score) : null;
    const bonus = (best !== null && best >= 9.0) ? '+2 điểm' : (st.is_passed ? '+1 điểm' : '+0 điểm');
    document.getElementById('examBonusPill').textContent = bonus;

    // Điểm chuẩn GV
    const psLbl = document.getElementById('passScoreLabel');
    const psVal = document.getElementById('passScoreValueText');
    const psInp = document.getElementById('teacherPassScoreInput');
    if (psLbl) psLbl.textContent = `Điểm chuẩn qua Bài ${String(currentLessonId).padStart(2,'0')}:`;
    if (psVal) psVal.textContent = `${passReq} / 10đ`;
    if (psInp) psInp.value = passReq;
    document.querySelectorAll('[data-pass-preset]').forEach(b => {
        const isMatch = Math.abs(Number(b.dataset.passPreset) - passReq) < 0.01;
        b.classList.toggle('border-sky-400', isMatch);
        b.classList.toggle('bg-sky-500/20', isMatch);
        b.classList.toggle('text-sky-200', isMatch);
    });

    // Trạng thái lượt thi
    const att = Number(st.exam_attempts || 0);
    const banner = document.getElementById('lobbyAttemptBanner');
    if (st.is_passed) {
        banner.className = 'text-xs font-bold text-emerald-300';
        banner.textContent = `✅ Đã đạt điểm chuẩn (${best !== null ? best.toFixed(2) : passReq}/10đ — yêu cầu ≥ ${passReq}đ)`;
    } else if (att > 0) {
        banner.className = 'text-xs font-bold text-amber-300';
        banner.textContent = `⚠ Đã thi ${att} lần (Cao nhất ${best !== null ? best.toFixed(2) : '0'}/10đ — cần ≥ ${passReq}đ)`;
    } else {
        banner.className = 'text-xs font-bold text-slate-300';
        banner.textContent = `Sẵn sàng làm bài kiểm tra (Yêu cầu đạt ≥ ${passReq}/10đ để qua bài)`;
    }
    document.getElementById('lobbyBestChip').textContent = `Cao nhất: ${best !== null ? best.toFixed(2) + '/10đ' : '—'}`;
    document.getElementById('lobbyCountChip').textContent = `Đã thi: ${att} lần`;

    const btnRev = document.getElementById('btnReviewPastExam');
    const canRev = (IS_TEACHER || (st.is_passed && att >= 3));
    if (canRev) {
        btnRev.textContent = 'Hướng dẫn giải';
        btnRev.disabled = false;
        btnRev.className = 'px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer transition';
    } else {
        btnRev.textContent = `🔒 Làm ≥ 3 lần (${att}/3) & đạt ≥ ${passReq}đ để mở Hướng dẫn giải`;
        btnRev.disabled = true;
        btnRev.className = 'px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-500 cursor-not-allowed';
    }
    document.getElementById('btnStartExamNow').textContent = 'Làm bài kiểm tra';
}

function setQuickPassScore(val) {
    const inp = document.getElementById('teacherPassScoreInput');
    if (inp) inp.value = val;
    saveLessonPassScore();
}

function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

const DSA_DRAFT_USER_ID = __TSD_hoc_python_dsa[5];
function getDsaExamDraftId() {
    return `python_dsa_l${currentLessonId}`;
}
function collectDsaCurrentAnswers() {
    const ans = { mcq: {}, tf: {}, short: {} };
    if (!activeExamShuffle) return ans;
    (activeExamShuffle.mcq || []).forEach(q => {
        const ck = document.querySelector(`input[name="mcq_${q.id}"]:checked`);
        if (ck) ans.mcq[q.id] = parseInt(ck.value, 10);
    });
    (activeExamShuffle.tf || []).forEach(q => {
        ans.tf[q.id] = {};
        (q.items || []).forEach(it => {
            const ck = document.querySelector(`input[name="tf_${q.id}_${it.id}"]:checked`);
            if (ck) ans.tf[q.id][it.id] = ck.value;
        });
    });
    (activeExamShuffle.short || []).forEach(q => {
        const inp = document.getElementById(`short_${q.id}`);
        if (inp && inp.value.trim() !== '') ans.short[q.id] = inp.value;
    });
    return ans;
}
function saveDsaExamDraft() {
    if (!activeExamShuffle || !window.TSQuizStability) return;
    window.TSQuizStability.saveDraft(DSA_DRAFT_USER_ID, getDsaExamDraftId(), {
        lessonId: currentLessonId,
        shuffle: activeExamShuffle,
        answers: collectDsaCurrentAnswers(),
        secondsLeft: window._dsaExamSecondsLeft || 1500
    });
}

function syncDsaOmrSheet() {
    if (!activeExamShuffle) return;
    let answered = 0;
    const total = (activeExamShuffle.mcq || []).length + (activeExamShuffle.tf || []).length + (activeExamShuffle.short || []).length;

    (activeExamShuffle.mcq || []).forEach(q => {
        const ck = document.querySelector(`input[name="mcq_${q.id}"]:checked`);
        const val = ck ? parseInt(ck.value, 10) : null;
        const ok = val !== null;
        if (ok) answered++;
        const dot = document.getElementById(`dsa-sheet-dot-mcq-${q.id}`);
        if (dot) dot.className = ok ? 'w-2 h-2 rounded-full bg-emerald-400 shrink-0' : 'w-2 h-2 rounded-full bg-slate-600 shrink-0';
        const chk = document.getElementById(`dsa-sheet-chk-mcq-${q.id}`);
        if (chk) chk.classList.toggle('hidden', !ok);
        document.querySelectorAll(`input[name="mcq_${q.id}"]`).forEach(inp => {
            const lbl = inp.closest('label');
            if (lbl) lbl.classList.toggle('ts-opt-selected', inp.checked);
        });
        document.querySelectorAll(`[data-dsa-sheet-mcq="${q.id}"]`).forEach(btn => {
            const active = ok && parseInt(btn.getAttribute('data-orig'), 10) === val;
            btn.className = active
                ? 'w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-sky-500 text-slate-950 border border-sky-400 font-mono text-xs font-black cursor-pointer transition'
                : 'w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 font-mono text-xs font-bold cursor-pointer transition';
        });
    });

    (activeExamShuffle.tf || []).forEach(q => {
        let subCount = 0;
        (q.items || []).forEach(it => {
            const ck = document.querySelector(`input[name="tf_${q.id}_${it.id}"]:checked`);
            const v = ck ? ck.value : null;
            if (v !== null) subCount++;
            document.querySelectorAll(`input[name="tf_${q.id}_${it.id}"]`).forEach(inp => {
                const lbl = inp.closest('label');
                if (!lbl) return;
                lbl.classList.toggle('ts-tf-selected-true', inp.checked && inp.value === '1');
                lbl.classList.toggle('ts-tf-selected-false', inp.checked && inp.value === '0');
            });
            ['1', '0'].forEach(opt => {
                const btn = document.getElementById(`dsa-sheet-tf-${q.id}-${it.id}-${opt}`);
                if (!btn) return;
                const active = (v === opt);
                btn.className = active
                    ? (opt === '1'
                        ? 'w-7 h-7 rounded-md bg-emerald-500 text-slate-950 font-mono text-xs font-black cursor-pointer transition'
                        : 'w-7 h-7 rounded-md bg-rose-500 text-white font-mono text-xs font-black cursor-pointer transition')
                    : 'w-7 h-7 rounded-md bg-slate-950 hover:bg-slate-800 text-slate-400 border border-slate-700 font-mono text-xs font-bold cursor-pointer transition';
            });
        });
        if (subCount > 0) answered++;
        const dot = document.getElementById(`dsa-sheet-dot-tf-${q.id}`);
        if (dot) dot.className = subCount >= (q.items || []).length ? 'w-2 h-2 rounded-full bg-emerald-400 shrink-0' : (subCount > 0 ? 'w-2 h-2 rounded-full bg-amber-400 shrink-0' : 'w-2 h-2 rounded-full bg-slate-600 shrink-0');
        const chk = document.getElementById(`dsa-sheet-chk-tf-${q.id}`);
        if (chk) chk.classList.toggle('hidden', subCount < (q.items || []).length);
    });

    (activeExamShuffle.short || []).forEach(q => {
        const inp = document.getElementById(`short_${q.id}`);
        const sheetInp = document.getElementById(`dsa_sheet_short_${q.id}`);
        const v = inp ? inp.value.trim() : '';
        if (sheetInp && document.activeElement !== sheetInp && sheetInp.value !== (inp ? inp.value : '')) {
            sheetInp.value = inp ? inp.value : '';
        }
        if (v !== '') answered++;
        const dot = document.getElementById(`dsa-sheet-dot-sh-${q.id}`);
        if (dot) dot.className = v !== '' ? 'w-2 h-2 rounded-full bg-emerald-400 shrink-0' : 'w-2 h-2 rounded-full bg-slate-600 shrink-0';
        const chk = document.getElementById(`dsa-sheet-chk-sh-${q.id}`);
        if (chk) chk.classList.toggle('hidden', v === '');
    });

    const cntEl = document.getElementById('dsaSheetAnsweredCnt');
    if (cntEl) cntEl.textContent = `${answered}/${total}`;
    saveDsaExamDraft();
}

function selectDsaMcqFromSheet(qid, origIdx) {
    const radio = document.querySelector(`input[name="mcq_${qid}"][value="${origIdx}"]`);
    if (radio) radio.checked = true;
    syncDsaOmrSheet();
    scrollToDsaQuestion(`dsa-qcard-mcq-${qid}`);
}

function selectDsaTfFromSheet(qid, subId, val) {
    const radio = document.querySelector(`input[name="tf_${qid}_${subId}"][value="${val}"]`);
    if (radio) radio.checked = true;
    syncDsaOmrSheet();
    scrollToDsaQuestion(`dsa-qcard-tf-${qid}`);
}

function setDsaShortVal(qid, val, fromSheet) {
    const mainInp = document.getElementById(`short_${qid}`);
    const sheetInp = document.getElementById(`dsa_sheet_short_${qid}`);
    if (fromSheet && mainInp) mainInp.value = val;
    if (!fromSheet && sheetInp) sheetInp.value = val;
    syncDsaOmrSheet();
}

function scrollToDsaQuestion(domId) {
    const el = document.getElementById(domId);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('ring-2', 'ring-sky-400');
    setTimeout(() => el.classList.remove('ring-2', 'ring-sky-400'), 1400);
}

function startExamSession() {
    const lid = currentLessonId;
    window.TSExamGate.start({
        course: 'python_dsa',
        lessonId: lid,
        draftUser: DSA_DRAFT_USER_ID,
        draftId: getDsaExamDraftId()
    }, () => { if (lid === currentLessonId) beginExamSession(); });
}

function beginExamSession() {
    // Tự động bật toàn màn hình ĐỒNG BỘ ngay khi bấm bắt đầu làm bài
    try {
        const el = document.documentElement;
        const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
        if (rfs && !document.fullscreenElement) {
            const p = rfs.call(el);
            if (p && typeof p.catch === 'function') p.catch(() => {});
        }
    } catch (e) {}
    document.body.style.overflow = 'hidden';

    const ex = DSA_CATALOG[currentLessonId].exam || {};
    document.getElementById('examLobbyView').classList.add('hidden');
    document.getElementById('examResultBox').classList.add('hidden');
    document.getElementById('examActiveView').classList.remove('hidden');

    // Kiểm tra bản nháp đã lưu để khôi phục nguyên vẹn thứ tự đề đã đảo và đáp án nếu vô tình tải lại trang
    const savedDraft = window.TSQuizStability ? window.TSQuizStability.loadDraft(DSA_DRAFT_USER_ID, getDsaExamDraftId()) : null;
    let shuffledMcq, shuffledTf, shuffledSh;
    if (savedDraft && savedDraft.shuffle && savedDraft.lessonId === currentLessonId && Array.isArray(savedDraft.shuffle.mcq)) {
        shuffledMcq = savedDraft.shuffle.mcq;
        shuffledTf = savedDraft.shuffle.tf || [];
        shuffledSh = savedDraft.shuffle.short || [];
    } else {
        // Đảo đề toàn diện 1 lần duy nhất cho phiên thi: xáo trộn thứ tự câu hỏi và xáo trộn phương án A/B/C/D (giữ nguyên đáp án tự tham chiếu nếu có)
        const dsaSelfRefRe = /(cả\s*(hai|ba|bốn|2|3|4)|tất\s*cả\s*(các\s*)?(đáp\s*án|phương\s*án|ý|câu)|phương\s*án\s*trên|đáp\s*án\s*trên|\b[a-d]\s*(?:,|và|&)\s*[a-d]\s*(?:đều\s+)?(?:đúng|sai))/i;
        shuffledMcq = shuffleArr(ex.mcq_questions || []).map(q => {
            const rawOps = (q.options || []).map((text, origIdx) => ({ text, origIdx }));
            const keepFixed = dsaSelfRefRe.test((q.options || []).join(' '));
            return {
                ...q,
                shuffledOptions: keepFixed ? rawOps : shuffleArr(rawOps)
            };
        });
        shuffledTf = shuffleArr(ex.true_false_questions || []);
        shuffledSh = shuffleArr(ex.short_answer_questions || []);
    }
    activeExamShuffle = { mcq: shuffledMcq, tf: shuffledTf, short: shuffledSh };
    if (window.TSQuizStability) window.TSQuizStability.setExamActive(true);

    const wrap = document.getElementById('examQuestionsWrap');
    const optLbl = ['A', 'B', 'C', 'D'];
    const totalQ = shuffledMcq.length + shuffledTf.length + shuffledSh.length;
    let qHtml = '';
    let sHtml = '';

    if (shuffledMcq.length) {
        qHtml += `<div class="space-y-3"><div class="text-xs font-extrabold uppercase tracking-wider text-sky-300">Phần I. Trắc nghiệm nhiều lựa chọn (${shuffledMcq.length} câu)</div>`;
        sHtml += `<div class="px-2 py-1 rounded bg-slate-900 border text-[11px] font-bold text-sky-300 uppercase">Phần I: Trắc nghiệm</div>`;
        shuffledMcq.forEach((q, idx) => {
            qHtml += `<div id="dsa-qcard-mcq-${q.id}" class="p-4 rounded-2xl dsa-subpanel space-y-2.5 transition">
                <div class="text-sm font-bold text-white">Câu ${idx + 1}: ${formatSimpleMarkdown(q.question)}</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    ${q.shuffledOptions.map((op, dispIdx) => `
                        <label class="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-sky-500/50 cursor-pointer text-xs text-slate-200">
                            <input type="radio" name="mcq_${q.id}" value="${op.origIdx}" onchange="syncDsaOmrSheet()" class="accent-sky-500">
                            <span class="font-mono font-bold text-sky-400">${optLbl[dispIdx]}.</span>
                            <span>${formatSimpleMarkdown(op.text)}</span>
                        </label>
                    `).join('')}
                </div>
            </div>`;
            sHtml += `<div onclick="scrollToDsaQuestion('dsa-qcard-mcq-${q.id}')" class="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-600 cursor-pointer flex items-center justify-between gap-1.5">
                <div class="flex items-center gap-1.5"><span id="dsa-sheet-dot-mcq-${q.id}" class="w-2 h-2 rounded-full bg-slate-600 shrink-0"></span><span class="text-xs font-bold font-mono text-slate-200">Câu ${idx + 1}</span><span id="dsa-sheet-chk-mcq-${q.id}" class="hidden text-emerald-400 text-xs font-bold">✓</span></div>
                <div class="flex items-center gap-1" onclick="event.stopPropagation()">
                    ${q.shuffledOptions.map((op, dispIdx) => `<button type="button" data-dsa-sheet-mcq="${q.id}" data-orig="${op.origIdx}" onclick="selectDsaMcqFromSheet(${q.id}, ${op.origIdx})" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 font-mono text-xs font-bold cursor-pointer transition">${optLbl[dispIdx]}</button>`).join('')}
                </div>
            </div>`;
        });
        qHtml += `</div>`;
    }

    if (shuffledTf.length) {
        qHtml += `<div class="space-y-3"><div class="text-xs font-extrabold uppercase tracking-wider text-amber-300">Phần II. Câu hỏi Đúng / Sai (${shuffledTf.length} câu)</div>`;
        sHtml += `<div class="px-2 py-1 mt-2 rounded bg-slate-900 border text-[11px] font-bold text-amber-300 uppercase">Phần II: Đúng / Sai</div>`;
        shuffledTf.forEach((q, idx) => {
            qHtml += `<div id="dsa-qcard-tf-${q.id}" class="p-4 rounded-2xl dsa-subpanel space-y-2.5 transition">
                <div class="text-sm font-bold text-white">Câu ${idx + 1}: ${formatSimpleMarkdown(q.question)}</div>
                <div class="space-y-2">
                    ${(q.items || []).map(it => `
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
                            <div class="text-slate-200"><strong class="text-amber-300 font-mono">${it.id})</strong> ${formatSimpleMarkdown(it.text)}</div>
                            <div class="flex items-center gap-3 shrink-0">
                                <label class="inline-flex items-center gap-1 cursor-pointer text-emerald-300 font-bold"><input type="radio" name="tf_${q.id}_${it.id}" value="1" onchange="syncDsaOmrSheet()" class="accent-emerald-500"> Đúng</label>
                                <label class="inline-flex items-center gap-1 cursor-pointer text-rose-300 font-bold"><input type="radio" name="tf_${q.id}_${it.id}" value="0" onchange="syncDsaOmrSheet()" class="accent-rose-500"> Sai</label>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>`;
            sHtml += `<div onclick="scrollToDsaQuestion('dsa-qcard-tf-${q.id}')" class="px-2.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-600 cursor-pointer space-y-1.5">
                <div class="flex items-center justify-between"><div class="flex items-center gap-1.5"><span id="dsa-sheet-dot-tf-${q.id}" class="w-2 h-2 rounded-full bg-slate-600 shrink-0"></span><span class="text-xs font-bold font-mono text-slate-200">Đ/S ${idx + 1}</span><span id="dsa-sheet-chk-tf-${q.id}" class="hidden text-emerald-400 text-xs font-bold">✓</span></div><span class="text-[10px] text-slate-400 font-mono">Đ / S</span></div>
                <div class="grid grid-cols-2 gap-1.5" onclick="event.stopPropagation()">
                    ${(q.items || []).map(it => `
                        <div class="flex items-center justify-between bg-slate-950 px-2 py-1 rounded border border-slate-800">
                            <span class="text-xs font-bold font-mono text-amber-300">${it.id}</span>
                            <div class="flex items-center gap-1">
                                <button type="button" id="dsa-sheet-tf-${q.id}-${it.id}-1" onclick="selectDsaTfFromSheet(${q.id}, '${it.id}', '1')" class="w-7 h-7 rounded-md bg-slate-950 hover:bg-slate-800 text-slate-400 border border-slate-700 font-mono text-xs font-bold cursor-pointer">Đ</button>
                                <button type="button" id="dsa-sheet-tf-${q.id}-${it.id}-0" onclick="selectDsaTfFromSheet(${q.id}, '${it.id}', '0')" class="w-7 h-7 rounded-md bg-slate-950 hover:bg-slate-800 text-slate-400 border border-slate-700 font-mono text-xs font-bold cursor-pointer">S</button>
                            </div>
                        </div>`).join('')}
                </div>
            </div>`;
        });
        qHtml += `</div>`;
    }

    if (shuffledSh.length) {
        qHtml += `<div class="space-y-3"><div class="text-xs font-extrabold uppercase tracking-wider text-emerald-300">Phần III. Trả lời ngắn (${shuffledSh.length} câu — chấp nhận số hoặc từ khóa thuật toán)</div>`;
        sHtml += `<div class="px-2 py-1 mt-2 rounded bg-slate-900 border text-[11px] font-bold text-emerald-300 uppercase">Phần III: Trả lời ngắn</div>`;
        shuffledSh.forEach((q, idx) => {
            qHtml += `<div id="dsa-qcard-sh-${q.id}" class="p-4 rounded-2xl dsa-subpanel space-y-2 transition">
                <div class="text-sm font-bold text-white">Câu ${idx + 1}: ${formatSimpleMarkdown(q.question)}</div>
                <div class="flex items-center gap-2">
                    <input type="text" id="short_${q.id}" oninput="setDsaShortVal(${q.id}, this.value, false)" placeholder="Nhập đáp án ngắn gọn (VD: 12, O(log N), LIFO)..." class="w-full sm:w-72 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-mono text-white outline-none focus:border-emerald-500">
                    ${q.unit ? `<span class="text-xs text-slate-400">${escapeHtml(q.unit)}</span>` : ''}
                </div>
            </div>`;
            sHtml += `<div onclick="scrollToDsaQuestion('dsa-qcard-sh-${q.id}')" class="px-2.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-600 cursor-pointer space-y-1">
                <div class="flex items-center gap-1.5"><span id="dsa-sheet-dot-sh-${q.id}" class="w-2 h-2 rounded-full bg-slate-600 shrink-0"></span><span class="text-xs font-bold font-mono text-slate-200">TLN ${idx + 1}</span><span id="dsa-sheet-chk-sh-${q.id}" class="hidden text-emerald-400 text-xs font-bold">✓</span></div>
                <input type="text" id="dsa_sheet_short_${q.id}" onclick="event.stopPropagation()" oninput="setDsaShortVal(${q.id}, this.value, true)" placeholder="Đáp án..." class="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs font-mono text-white outline-none focus:border-emerald-500">
            </div>`;
        });
        qHtml += `</div>`;
    }

    wrap.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div class="lg:col-span-8 space-y-5">${qHtml}</div>
            <aside class="lg:col-span-4 lg:sticky lg:top-[132px] rounded-2xl dsa-subpanel border border-slate-700/80 overflow-hidden">
                <div class="px-3.5 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
                    <span class="text-xs font-extrabold uppercase tracking-wider text-slate-200">📋 Phiếu trả lời</span>
                    <span id="dsaSheetAnsweredCnt" class="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-lg">0/${totalQ}</span>
                </div>
                <div class="p-2.5 space-y-1.5 max-h-[65vh] overflow-y-auto">${sHtml}</div>
            </aside>
        </div>`;
    // Khôi phục đáp án đã chọn từ bản nháp nếu có
    if (savedDraft && savedDraft.answers) {
        Object.entries(savedDraft.answers.mcq || {}).forEach(([qid, origIdx]) => {
            const r = document.querySelector(`input[name="mcq_${qid}"][value="${origIdx}"]`);
            if (r) r.checked = true;
        });
        Object.entries(savedDraft.answers.tf || {}).forEach(([qid, subMap]) => {
            Object.entries(subMap || {}).forEach(([subId, val]) => {
                const r = document.querySelector(`input[name="tf_${qid}_${subId}"][value="${val}"]`);
                if (r) r.checked = true;
            });
        });
        Object.entries(savedDraft.answers.short || {}).forEach(([qid, val]) => {
            const inp = document.getElementById(`short_${qid}`);
            const shInp = document.getElementById(`dsa_sheet_short_${qid}`);
            if (inp) inp.value = val;
            if (shInp) shInp.value = val;
        });
    }
    syncDsaOmrSheet();
    tsTypesetMathSafe(wrap);

    // Kích hoạt đồng hồ đếm ngược & chống gian lận đa tầng (toàn màn hình + khóa phím tắt)
    if (window._dsaExamTimerId) { clearInterval(window._dsaExamTimerId); window._dsaExamTimerId = null; }
    window._dsaExamSecondsLeft = (savedDraft && typeof savedDraft.secondsLeft === 'number' && savedDraft.secondsLeft > 10)
        ? savedDraft.secondsLeft
        : Math.max(5, parseInt(ex.time_limit_minutes || 25, 10)) * 60;
    const updateDsaTimer = () => {
        const m = Math.floor(Math.max(0, window._dsaExamSecondsLeft) / 60);
        const s = Math.max(0, window._dsaExamSecondsLeft) % 60;
        const el = document.getElementById('dsaExamTimerDisplay');
        if (el) {
            el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
            el.classList.toggle('text-rose-400', window._dsaExamSecondsLeft <= 180);
        }
    };
    const tsEl = document.getElementById('tabSwitchCount');
    if (tsEl) tsEl.textContent = '0';
    updateDsaTimer();
    window._dsaExamTimerId = setInterval(() => {
        window._dsaExamSecondsLeft--;
        updateDsaTimer();
        if (window._dsaExamSecondsLeft <= 0) {
            clearInterval(window._dsaExamTimerId);
            window._dsaExamTimerId = null;
            submitDsaExam();
        }
    }, 1000);

    if (window.TeenSchoolsExamLock) {
        window.TeenSchoolsExamLock.activateForCourse({
            courseKey: 'python_dsa',
            lessonId: currentLessonId,
            onRequestSubmit: () => submitDsaExam()
        });
    }
}

function cancelExamToLobby() {
    if (window._dsaExamTimerId) { clearInterval(window._dsaExamTimerId); window._dsaExamTimerId = null; }
    if (window.TSQuizStability) {
        window.TSQuizStability.clearDraft(DSA_DRAFT_USER_ID, getDsaExamDraftId());
        window.TSQuizStability.setExamActive(false);
    }
    if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') window.TeenSchoolsExamLock.deactivate(true);
    document.body.style.overflow = '';
    try { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); } catch (e) {}
    document.getElementById('examActiveView').classList.add('hidden');
    document.getElementById('examResultBox').classList.add('hidden');
    document.getElementById('examLobbyView').classList.remove('hidden');
}

async function submitDsaExam() {
    if (window._dsaExamTimerId) { clearInterval(window._dsaExamTimerId); window._dsaExamTimerId = null; }
    const viols = window.TeenSchoolsExamLock ? window.TeenSchoolsExamLock.getViolations() : 0;
    if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') window.TeenSchoolsExamLock.deactivate(true);
    document.body.style.overflow = '';
    try { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); } catch (e) {}
    const ex = DSA_CATALOG[currentLessonId].exam || {};
    const answers = { mcq: {}, tf: {}, short: {} };
    (ex.mcq_questions || []).forEach(q => {
        const ck = document.querySelector(`input[name="mcq_${q.id}"]:checked`);
        if (ck) answers.mcq[q.id] = parseInt(ck.value, 10);
    });
    (ex.true_false_questions || []).forEach(q => {
        answers.tf[q.id] = {};
        (q.items || []).forEach(it => {
            const ck = document.querySelector(`input[name="tf_${q.id}_${it.id}"]:checked`);
            if (ck) answers.tf[q.id][it.id] = (ck.value === '1');
        });
    });
    (ex.short_answer_questions || []).forEach(q => {
        const inp = document.getElementById(`short_${q.id}`);
        if (inp) answers.short[q.id] = inp.value.trim();
    });

    const btn = document.getElementById('btnSubmitExam');
    btn.disabled = true; btn.textContent = '⏳ Đang chấm điểm...';
    const dsaShuffleMap = activeExamShuffle ? {
        version: 1,
        mcqIds: (activeExamShuffle.mcq || []).map(q => q.id),
        mcqOpts: Object.fromEntries((activeExamShuffle.mcq || []).map(q => [String(q.id), (q.shuffledOptions || []).map(o => o.origIdx)])),
        tfIds: (activeExamShuffle.tf || []).map(q => q.id),
        shortIds: (activeExamShuffle.short || []).map(q => q.id)
    } : null;
    const fd = new FormData();
    fd.append('action', 'submit_exam');
    fd.append('lesson_id', currentLessonId);
    fd.append('answers_json', JSON.stringify(answers));
    fd.append('shuffle_map_json', JSON.stringify(dsaShuffleMap));
    fd.append('exam_attempt', window.TSExamGate.attempt('python_dsa', currentLessonId));
    fd.append('tab_switches', String(viols));

    try {
        const res = await fetch(API_URL, { method: 'POST', body: fd });
        const d = await res.json();
        if (!d.success) {
            Swal.fire({ icon: 'error', title: 'Lỗi chấm bài', text: d.message || 'Thử lại sau', background: '#0f172a', color: '#f8fafc' });
            return;
        }
        if (window.TSQuizStability) {
            window.TSQuizStability.clearDraft(DSA_DRAFT_USER_ID, getDsaExamDraftId());
            window.TSQuizStability.setExamActive(false);
        }
        document.getElementById('examActiveView').classList.add('hidden');
        renderExamResult(d);
        await loadProgress();
    } catch (e) {
        Swal.fire({ icon: 'error', title: 'Lỗi kết nối', text: 'Không gửi được bài lên máy chủ.', background: '#0f172a', color: '#f8fafc' });
    } finally {
        btn.disabled = false; btn.textContent = '✅ Nộp bài & Chấm điểm';
    }
}

function renderExamResult(d) {
    const box = document.getElementById('examResultBox');
    box.classList.remove('hidden');
    const passed = !!d.is_passed;
    const s = d.summary || {};

    let reviewHtml = '';
    const rwBanner = (typeof window.tsBuildRewardBannerHtml === 'function')
        ? window.tsBuildRewardBannerHtml(d.reward_info, { theme: 'dark' })
        : '';
    if (d.can_review_details && d.review) {
        const optLbl = ['A', 'B', 'C', 'D'];
        const sm = d.shuffle_map || null;
        const orderDsaByIds = (list, ids) => {
            if (!Array.isArray(ids) || ids.length !== (list || []).length) return list || [];
            const mp = {};
            (list || []).forEach(x => { mp[String(x.id)] = x; });
            const ord = ids.map(id => mp[String(id)]).filter(Boolean);
            return ord.length === list.length ? ord : list;
        };
        const revMcq = orderDsaByIds(d.review.mcq || [], sm?.mcqIds);
        const revShort = orderDsaByIds(d.review.short || [], sm?.shortIds);
        reviewHtml = `<div class="space-y-3 pt-3 border-t border-slate-800">
            <div class="text-xs font-extrabold uppercase text-sky-300">📖 Chi tiết đáp án &amp; Giải thích</div>
            ${revMcq.map((q, i) => {
                const rawOpts = q.options || [];
                const optOrder = (sm?.mcqOpts && Array.isArray(sm.mcqOpts[String(q.id)]) && sm.mcqOpts[String(q.id)].length === rawOpts.length)
                    ? sm.mcqOpts[String(q.id)]
                    : rawOpts.map((_, oi) => oi);
                const dispU = q.user_answer >= 0 ? optOrder.indexOf(Number(q.user_answer)) : -1;
                const dispC = optOrder.indexOf(Number(q.correct_answer));
                return `
                <div class="p-3 rounded-xl bg-slate-900 border ${q.is_correct ? 'border-emerald-500/40' : 'border-rose-500/40'} text-xs space-y-1.5">
                    <div class="font-bold text-white">MCQ ${i+1}: ${formatSimpleMarkdown(q.question)}</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        ${optOrder.map((origOi, dispOi) => {
                            const isC = origOi === Number(q.correct_answer);
                            const isU = q.user_answer >= 0 && origOi === Number(q.user_answer);
                            const cls = isC ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 font-bold' : (isU ? 'border-rose-500/60 bg-rose-500/15 text-rose-200' : 'border-slate-800 bg-slate-950/60 text-slate-400');
                            return `<div class="p-2 rounded-lg border ${cls}"><span class="font-mono font-bold mr-1">${optLbl[dispOi] || dispOi}.</span>${formatSimpleMarkdown(rawOpts[origOi] || '')} ${isC ? '✓' : (isU ? '✕' : '')}</div>`;
                        }).join('')}
                    </div>
                    <div class="${q.is_correct ? 'text-emerald-300' : 'text-rose-300'}">Em chọn: ${dispU >= 0 ? (optLbl[dispU] || dispU) : 'Bỏ trống'} • Đáp án đúng: <strong>${dispC >= 0 ? (optLbl[dispC] || dispC) : optLbl[q.correct_answer]}</strong></div>
                    ${q.explanation ? `<div class="text-slate-400">💡 ${formatSimpleMarkdown(q.explanation)}</div>` : ''}
                </div>`;
            }).join('')}
            ${revShort.map((q, i) => `
                <div class="p-3 rounded-xl bg-slate-900 border ${q.is_correct ? 'border-emerald-500/40' : 'border-rose-500/40'} text-xs space-y-1">
                    <div class="font-bold text-white">Trả lời ngắn ${i+1}: ${formatSimpleMarkdown(q.question)}</div>
                    <div class="${q.is_correct ? 'text-emerald-300' : 'text-rose-300'}">Em nhập: "${escapeHtml(q.user_answer || '')}" • Đáp án: <strong>${escapeHtml(q.correct_answer)}</strong></div>
                    ${q.explanation ? `<div class="text-slate-400">💡 ${formatSimpleMarkdown(q.explanation)}</div>` : ''}
                </div>
            `).join('')}
        </div>`;
    } else {
        const lockReason = d.answer_key_unlock?.reason || `🔒 Hướng dẫn giải đang khóa: Em cần làm từ 3 lần trở lên VÀ đạt từ ${d.pass_score}/10 điểm trở lên để mở khóa Hướng dẫn giải!`;
        reviewHtml = `<div class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 flex items-center gap-2">
            <span>🔒</span>
            <span>${escapeHtml(lockReason)}</span>
        </div>`;
    }

    box.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
                <div class="text-xs font-extrabold uppercase ${passed ? 'text-emerald-400' : 'text-amber-400'}">${passed ? '🎉 CHÚC MỪNG! ĐẠT ĐIỂM CHUẨN (+10 CP)' : '⚠ CHƯA ĐẠT ĐIỂM CHUẨN'}</div>
                <div class="text-lg font-black text-white mt-0.5">Điểm số: ${Number(d.score).toFixed(2)} / 10 (Chuẩn ≥ ${d.pass_score}đ)</div>
                <div class="text-xs text-slate-400 mt-1">Trắc nghiệm: ${s.mcq_correct}/${s.mcq_total} • Đúng/Sai: ${s.tf_correct_items}/${s.tf_total_items} ý • Trả lời ngắn: ${s.short_correct}/${s.short_total}</div>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
                <button type="button" onclick="cancelExamToLobby()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer">← Về tiền sảnh</button>
                <button type="button" onclick="startExamSession()" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer">↺ Làm lại</button>
                ${passed ? `<button type="button" onclick="switchStep('homework')" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">Sang Chặng 5: BTVN →</button>` : ''}
            </div>
        </div>
        ${rwBanner}
        ${reviewHtml}
    `;
}

async function openPastExamReview() {
    try {
        const res = await fetch(`${API_URL}?action=get_exam_review&lesson_id=${currentLessonId}`);
        const d = await res.json();
        if (!d.success) {
            Swal.fire({ icon: 'warning', title: 'Hướng dẫn giải đang khóa', text: d.message || 'Cần đạt điểm chuẩn để xem đáp án.', background: '#0f172a', color: '#f8fafc' });
            return;
        }
        const ex = d.exam || {};
        const sm = d.shuffle_map || null;
        const orderDsaByIds = (list, ids) => {
            if (!Array.isArray(ids) || ids.length !== (list || []).length) return list || [];
            const mp = {};
            (list || []).forEach(x => { mp[String(x.id)] = x; });
            const ord = ids.map(id => mp[String(id)]).filter(Boolean);
            return ord.length === list.length ? ord : list;
        };
        const revMcq = orderDsaByIds(ex.mcq_questions || [], sm?.mcqIds);
        const revShort = orderDsaByIds(ex.short_answer_questions || [], sm?.shortIds);
        const optLbl = ['A', 'B', 'C', 'D'];
        const box = document.getElementById('examResultBox');
        document.getElementById('examLobbyView').classList.add('hidden');
        box.classList.remove('hidden');
        box.innerHTML = `
            <div class="flex items-center justify-between pb-3 border-b border-slate-800">
                <div class="text-sm font-black text-sky-300">📖 XEM LẠI ĐÁP ÁN &amp; GIẢI THÍCH BÀI ${String(currentLessonId).padStart(2,'0')}</div>
                <button type="button" onclick="cancelExamToLobby()" class="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer">← Quay lại tiền sảnh</button>
            </div>
            <div class="space-y-2.5 text-xs">
                ${revMcq.map((q, i) => {
                    const rawOpts = q.options || [];
                    const optOrder = (sm?.mcqOpts && Array.isArray(sm.mcqOpts[String(q.id)]) && sm.mcqOpts[String(q.id)].length === rawOpts.length)
                        ? sm.mcqOpts[String(q.id)]
                        : rawOpts.map((_, oi) => oi);
                    const uRaw = d.user_answers?.mcq?.[q.id];
                    const uOrig = (uRaw !== undefined && uRaw !== null && uRaw !== '') ? Number(uRaw) : -1;
                    const cOrig = Number(q.answer);
                    const dispU = uOrig >= 0 ? optOrder.indexOf(uOrig) : -1;
                    const dispC = optOrder.indexOf(cOrig);
                    const isRight = (uOrig >= 0 && uOrig === cOrig);
                    return `
                    <div class="p-3 rounded-xl bg-slate-900 border ${uOrig >= 0 ? (isRight ? 'border-emerald-500/40' : 'border-rose-500/40') : 'border-slate-800'} space-y-1.5">
                        <div class="font-bold text-white">Câu ${i+1}: ${formatSimpleMarkdown(q.question)}</div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            ${optOrder.map((origOi, dispOi) => {
                                const isC = origOi === cOrig;
                                const isU = uOrig >= 0 && origOi === uOrig;
                                const cls = isC ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 font-bold' : (isU ? 'border-rose-500/60 bg-rose-500/15 text-rose-200' : 'border-slate-800 bg-slate-950/60 text-slate-400');
                                return `<div class="p-2 rounded-lg border ${cls}"><span class="font-mono font-bold mr-1">${optLbl[dispOi] || dispOi}.</span>${formatSimpleMarkdown(rawOpts[origOi] || '')} ${isC ? '✓' : (isU ? '✕' : '')}</div>`;
                            }).join('')}
                        </div>
                        <div class="flex flex-wrap gap-3">
                            <span class="${isRight ? 'text-emerald-300' : 'text-rose-300'}">Em chọn: ${dispU >= 0 ? (optLbl[dispU] || dispU) : 'Bỏ trống'}</span>
                            <span class="text-emerald-300 font-bold">Đáp án đúng: ${dispC >= 0 ? (optLbl[dispC] || dispC) : optLbl[cOrig]}. ${formatSimpleMarkdown(rawOpts[cOrig] || '')}</span>
                        </div>
                        ${q.explanation ? `<div class="text-slate-400">💡 ${formatSimpleMarkdown(q.explanation)}</div>` : ''}
                    </div>`;
                }).join('')}
                ${revShort.map((q, i) => {
                    const uSh = String(d.user_answers?.short?.[q.id] ?? '').trim();
                    const accList = Array.isArray(q.accepted_answers) && q.accepted_answers.length ? q.accepted_answers : [q.answer || q.correct || ''].filter(Boolean);
                    const isOk = uSh !== '' && typeof window.compareShortAnswers === 'function' ? window.compareShortAnswers(accList, uSh) : false;
                    return `
                    <div class="p-3 rounded-xl bg-slate-900 border ${uSh ? (isOk ? 'border-emerald-500/40' : 'border-rose-500/40') : 'border-slate-800'} space-y-1">
                        <div class="font-bold text-white">Trả lời ngắn ${i+1}: ${formatSimpleMarkdown(q.question)}</div>
                        <div class="flex flex-wrap gap-3 font-mono">
                            <span class="text-slate-300">Em nhập: <strong class="${isOk ? 'text-emerald-400' : 'text-rose-400'}">${escapeHtml(uSh || '(Bỏ trống)')}</strong></span>
                            <span class="text-emerald-300 font-bold">Đáp án: ${escapeHtml(accList.join(' | '))}</span>
                        </div>
                        ${q.explanation ? `<div class="text-slate-400">💡 ${formatSimpleMarkdown(q.explanation)}</div>` : ''}
                    </div>`;
                }).join('')}
            </div>
        `;
    } catch (e) {}
}

// =========================================================================
// 6. CÔNG CỤ GIÁO VIÊN
// =========================================================================
async function saveLessonPassScore() {
    const val = document.getElementById('teacherPassScoreInput').value;
    const fd = new FormData();
    fd.append('action', 'save_pass_score');
    fd.append('lesson_id', currentLessonId);
    fd.append('pass_score', val);
    const res = await fetch(API_URL, { method: 'POST', body: fd });
    const json = await res.json();
    Swal.fire({ icon: json.success ? 'success' : 'error', title: json.success ? 'Đã lưu' : 'Lỗi', text: json.message, background: '#0f172a', color: '#f8fafc', timer: 1600 });
    if (json.success) loadProgress();
}

async function pushDsaExamToBank(isHw) {
    const ls = DSA_CATALOG[currentLessonId] || {};
    if (window.TsVatlyTeacherExamTools) {
        return window.TsVatlyTeacherExamTools.pushExamToBank({
            lid: currentLessonId,
            isHw: !!isHw,
            defaultDuration: 30,
            apiUrl: API_URL,
            baseUrl: __TSD_hoc_python_dsa[6],
            meta: { number: currentLessonId, title: ls.title || '' },
            gradeLabel: 'CTDL & Thuật toán Python'
        });
    }
    const defaultTitle = `[CTDL & Thuật toán Python] Bài ${String(currentLessonId).padStart(2,'0')}: ${ls.title || ''}`;
    const { value: formVals } = await Swal.fire({
        title: '📥 Lưu vào Kho đề thi',
        background: '#0f172a',
        color: '#f8fafc',
        html: `<div class="text-left space-y-3 text-xs"><div><label class="block text-slate-300 font-bold mb-1">Tên đề thi trong Kho:</label><input id="swBankTitle" class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white" value="${escapeHtml(defaultTitle)}"></div><div><label class="block text-slate-300 font-bold mb-1">Thời lượng làm bài (phút):</label><input id="swBankDur" type="number" min="5" max="180" value="30" class="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"></div></div>`,
        showCancelButton: true,
        confirmButtonText: '📥 Lưu vào kho đề',
        cancelButtonText: 'Hủy',
        preConfirm: () => ({ title: document.getElementById('swBankTitle').value.trim(), duration: document.getElementById('swBankDur').value })
    });
    if (!formVals) return;
    const fd = new FormData();
    fd.append('action', 'push_exam_to_bank');
    fd.append('lesson_id', currentLessonId);
    fd.append('exam_kind', isHw ? 'homework' : 'quiz');
    fd.append('title', formVals.title);
    fd.append('duration', formVals.duration);
    const res = await fetch(API_URL, { method: 'POST', body: fd });
    const json = await res.json();
    Swal.fire({ icon: json.success ? 'success' : 'error', title: json.success ? 'Thành công!' : 'Thất bại', text: json.message, background: '#0f172a', color: '#f8fafc' });
}

async function loadTeacherClassProgress() {
    const cid = document.getElementById('teacherClassSelect')?.value || '';
    const wrap = document.getElementById('teacherClassTableWrap');
    if (!cid) { wrap.innerHTML = 'Chọn lớp học ở trên để xem bảng tiến độ chi tiết.'; return; }
    wrap.innerHTML = '⏳ Đang tải tiến độ lớp...';
    try {
        const res = await fetch(`${API_URL}?action=get_class_progress&class_id=${encodeURIComponent(cid)}`);
        const json = await res.json();
        if (!json.success || !json.students || !json.students.length) {
            wrap.innerHTML = '<div class="text-slate-400 py-3">Lớp chưa có học sinh nào.</div>';
            return;
        }
        wrap.innerHTML = `<table class="w-full text-left border-collapse text-xs"><thead><tr class="border-b border-slate-800 text-slate-400"><th class="py-2 px-3">Học sinh</th><th class="py-2 px-3">Mã HS</th><th class="py-2 px-3 text-center">Bài đạt chuẩn</th><th class="py-2 px-3 text-center">Bài code AC</th><th class="py-2 px-3 text-center">Điểm TB KT</th></tr></thead><tbody>${json.students.map(st => `<tr class="border-b border-slate-800/60 hover:bg-slate-900/60"><td class="py-2.5 px-3 font-bold text-slate-100">${escapeHtml(st.name)}</td><td class="py-2.5 px-3 font-mono text-slate-400">${escapeHtml(st.code)}</td><td class="py-2.5 px-3 text-center font-mono font-bold text-sky-300">${st.completed_lessons}/${st.total_lessons}</td><td class="py-2.5 px-3 text-center font-mono font-bold text-emerald-300">${st.ac_exercises}</td><td class="py-2.5 px-3 text-center font-mono font-bold text-amber-300">${st.avg_score !== null ? st.avg_score.toFixed(2) : '—'}</td></tr>`).join('')}</tbody></table>`;
    } catch (e) { wrap.innerHTML = 'Lỗi tải dữ liệu lớp.'; }
}

document.addEventListener('DOMContentLoaded', async () => {
    createJudgeWorker();
    await loadProgress();
    if (window.TeenSchoolsExamLock) {
        window.TeenSchoolsExamLock.mountTeacherToggle('python_dsa', { isTeacher: IS_TEACHER });
    }
    if (INITIAL_LESSON_ID > 0) {
        openLesson(INITIAL_LESSON_ID, INITIAL_STEP);
    }
});
