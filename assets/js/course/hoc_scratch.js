
                const LESSONS_DATA = __TSD_hoc_scratch[1];
        const CURRENT_USER_ID = __TSD_hoc_scratch[2];
        const IS_TEACHER = __TSD_hoc_scratch[3];
        const IS_TRIAL_ONLY = __TSD_hoc_scratch[4];
        const INIT_TRIAL_IDS = __TSD_hoc_scratch[5];
        const CURRENT_CLASS_ID = __TSD_hoc_scratch[6];
        let VIEWING_STUDENT_ID = __TSD_hoc_scratch[7];

        const THEORY_SVGS = __TSD_hoc_scratch[8];

        const SAMPLE_SVGS = __TSD_hoc_scratch[9];

        function formatScratchBlocksText(code) {
            if (!code) return '';
            return String(code).trim();
        }

        function triggerScratchBlocksRender() {
            try {
                if (typeof scratchblocks === 'undefined') return;
                document.querySelectorAll('pre.scratchblocks').forEach(el => {
                    if (el.dataset.sbRendered === '1') return;
                    const code = (el.textContent || '').trim();
                    if (!code) return;
                    try {
                        const doc = scratchblocks.parse(code, { languages: ['en', 'vi'] });
                        if (scratchblocks.allLanguages && scratchblocks.allLanguages.vi && typeof doc.translate === 'function') {
                            try { doc.translate(scratchblocks.allLanguages.vi); } catch (eTr) {}
                        }
                        const svg = scratchblocks.render(doc, { style: 'scratch3', scale: 0.9 });
                        el.innerHTML = '';
                        el.appendChild(svg);
                        el.dataset.sbRendered = '1';
                        el.style.background = 'transparent';
                        el.style.border = 'none';
                        el.style.padding = '0';
                        el.style.margin = '0';
                    } catch (eItem) {
                        if (scratchblocks.renderMatching) {
                            scratchblocks.renderMatching('pre.scratchblocks', {
                                style: 'scratch3',
                                languages: ['vi', 'en']
                            });
                        }
                    }
                });
            } catch (err) {
                console.warn('Scratchblocks render matching fallback:', err);
            }
        }

        function renderQuestionBlockSvgClient(blockCode) {
            if (!blockCode) return '';
            const clean = String(blockCode).trim();
            return `<pre class="scratchblocks">${escapeHtmlScratch(clean)}</pre>`;
        }

        const CHAPTERS_META = __TSD_hoc_scratch[10];
        const TOTAL_LESSONS = __TSD_hoc_scratch[11];
        const INIT_VIEW = __TSD_hoc_scratch[12];
        const INIT_STEP = __TSD_hoc_scratch[13];
        const HAS_EXPLICIT_STEP = __TSD_hoc_scratch[14];
        const TARGET_STUDENT_ID = __TSD_hoc_scratch[15];
        let recommendedLessonId = __TSD_hoc_scratch[16];
        let currentView = INIT_VIEW;
        let currentStep = INIT_STEP;
        let homeFilter = 'all';
        let expandedHomeChapters = {};
        let expandedSidebarChapters = {};
        let passScoresMap = __TSD_hoc_scratch[17];

        let currentLessonId = __TSD_hoc_scratch[18];
        let currentExerciseTab = 1;
        let studentProgress = __TSD_hoc_scratch[19];
        let unlockedLessons = __TSD_hoc_scratch[20];
        let currentPassScore = __TSD_hoc_scratch[21];
        let teacherCustomExercises = __TSD_hoc_scratch[22];
        let teacherCustomTheory = __TSD_hoc_scratch[23];
        const ORIGINAL_LESSONS_DATA = (typeof LESSONS_DATA !== 'undefined') ? JSON.parse(JSON.stringify(LESSONS_DATA)) : {};

        let examTimerInterval = null;
        let examSecondsRemaining = 15 * 60;
        let examViolationsCount = 0;
        let isExamActive = false;
        let isSubmittingExam = false;
        let examUserAnswers = {};

        function escapeHtmlScratch(str) {
            return String(str ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        document.addEventListener('DOMContentLoaded', () => {
            CHAPTERS_META.forEach(ch => {
                expandedHomeChapters[ch.index] = true;
                if (ch.lesson_ids.includes(currentLessonId)) expandedSidebarChapters[ch.index] = true;
            });
            initLessonView(currentLessonId);
            if (currentView === 'learn') {
                switchLearnerStep(currentStep, false);
            } else {
                updateHomeHeroSummary();
                renderCourseHomeModules();
                renderHomeChapterBars();
            }
            loadStudentProgress();
            loadLessonSettings();
            loadExerciseSubmissions();
            setupAntiCheatListeners();
        });

        // Tải thiết lập điểm chuẩn của bài học
        function loadLessonSettings() {
            fetch(`api_scratch_lesson.php?action=get_lesson_settings&lesson_id=${currentLessonId}&class_id=${CURRENT_CLASS_ID}`)
                .then(r => r.json())
                .then(res => {
                    if (res.success) {
                        currentPassScore = parseFloat(res.pass_score) || 7.5;
                        updatePassScoreUI(currentPassScore);
                        if (res.teacher_custom_theory && res.teacher_custom_theory.trim() !== '') {
                            teacherCustomTheory = res.teacher_custom_theory;
                            try {
                                const parsed = JSON.parse(teacherCustomTheory);
                                if (Array.isArray(parsed) && parsed.length > 0) {
                                    if (LESSONS_DATA[currentLessonId]) {
                                        LESSONS_DATA[currentLessonId].theory_sections = parsed;
                                    }
                                    renderTheorySections(parsed);
                                } else {
                                    renderTeacherCustomTheory(res.teacher_custom_theory);
                                }
                            } catch(e) {
                                renderTeacherCustomTheory(res.teacher_custom_theory);
                            }
                        }
                        teacherCustomExercises = res.teacher_custom_exercises || {};
                        selectExerciseTab(currentExerciseTab);
                        const curLesson = LESSONS_DATA[currentLessonId];
                        if (curLesson) renderPracticeSamples(curLesson.practice?.code_samples || []);
                    }
                }).catch(()=>{});
        }

        function updatePassScoreUI(score) {
            currentPassScore = score;
            passScoresMap[currentLessonId] = score;
            const disp = document.getElementById('displayPassScoreText');
            if (disp) disp.innerText = score.toFixed(1);

            document.querySelectorAll('.rulePassScoreLabel').forEach(el => {
                el.innerText = score.toFixed(1);
            });

            const sel = document.getElementById('teacherPassScoreSelect');
            if (sel) sel.value = score.toFixed(1);
            const inp = document.getElementById('teacherPassScoreInput');
            if (inp) inp.value = score.toFixed(1);
            const sub = document.getElementById('stepExamSubLabel');
            if (sub) sub.textContent = `Đạt ≥ ${score.toFixed(1)}đ`;

            const revNotice = document.getElementById('reviewExamLockNotice');
            if (revNotice) {
                revNotice.innerHTML = `<span>🔒</span> <span>Nút "Hướng dẫn giải" chỉ mở khi đạt từ ${score.toFixed(1)} điểm trở lên</span>`;
            }
        }

        // Giáo viên đổi điểm chuẩn qua bài
        function handleTeacherUpdatePassScore(newScore) {
            if (!IS_TEACHER) return;
            const formData = new FormData();
            formData.append('lesson_id', currentLessonId);
            formData.append('class_id', CURRENT_CLASS_ID);
            formData.append('pass_score', newScore);

            fetch('api_scratch_lesson.php?action=update_lesson_settings', {
                method: 'POST',
                body: formData
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Đã cập nhật điểm chuẩn!',
                        text: `Học sinh cần đạt từ ${newScore} điểm trở lên để qua bài.`,
                        timer: 2000,
                        showConfirmButton: false
                    });
                    updatePassScoreUI(parseFloat(newScore));
                    loadStudentProgress();
                }
            });
        }

        // Hiển thị nội dung bài học
        function initLessonView(lessonId) {
            lessonId = parseInt(lessonId);
            const isUnlocked = (!IS_TRIAL_ONLY && lessonId === 1) || unlockedLessons.includes(lessonId) || IS_TEACHER;
            if (!isUnlocked) {
                const validList = (unlockedLessons && unlockedLessons.length > 0) ? unlockedLessons : [1];
                const fallbackId = Math.max(...validList.filter(n => n >= 1 && n <= Object.keys(LESSONS_DATA).length)) || 1;
                if (lessonId !== fallbackId) {
                    return initLessonView(fallbackId);
                }
            }
            const lesson = LESSONS_DATA[lessonId];
            if (!lesson) return;
            currentLessonId = lessonId;

            // Cập nhật tiêu đề & phân loại (đồng bộ hoc_python.php)
            const catEl = document.getElementById('lessonCategoryBadge');
            if (catEl) catEl.innerText = lesson.category || `SCRATCH 3.0 • BÀI ${lessonId}`;
            const numTag = document.getElementById('lessonNumTag');
            if (numTag) numTag.innerText = `BÀI ${String(lessonId).padStart(2, '0')} / ${TOTAL_LESSONS}`;
            const sgkTag = document.getElementById('lessonSgkRefBadge');
            if (sgkTag) sgkTag.innerText = lesson.source || 'SGK Tin học KNTT';
            const titleEl = document.getElementById('lessonMainTitle');
            if (titleEl) titleEl.innerText = `Bài ${String(lessonId).padStart(2, '0')}: ${lesson.title}`;
            const subEl = document.getElementById('lessonSubtitle');
            if (subEl) subEl.innerText = lesson.subtitle || '';

            const reqPass = getLessonPassScore(lessonId);
            updatePassScoreUI(reqPass);

            // Cập nhật Mục tiêu bài học (trong <details> thu gọn)
            renderObjectives(lesson.objectives);

            // Cập nhật I. Nội dung kiến thức
            renderTheorySections(lesson.theory_sections);

            // Cập nhật II. Hai bài mẫu minh họa
            renderPracticeSamples(lesson.practice?.code_samples || []);

            // Cập nhật III. Bài tập thực hành (Mức 1, 2, 3)
            selectExerciseTab(1);

            // Cập nhật V. Bài tập về nhà
            selectHwExerciseTab(1);
            updateHomeworkQuizUI();

            // Cập nhật trạng thái thi
            updateExamButtonState();

            // Tự động mở chương chứa bài học hiện tại trên sidebar
            CHAPTERS_META.forEach(ch => {
                if (ch.lesson_ids.includes(lessonId)) expandedSidebarChapters[ch.index] = true;
            });
            updateLearnerBreadcrumb();
            renderStepCompletionBars();
            renderSidebarLessons();

            // Cập nhật nút trước / sau
            const btnPrev = document.getElementById('btnPrevLesson');
            const btnNext = document.getElementById('btnNextLesson');
            const prevL = LESSONS_DATA[lessonId - 1];
            const nextL = LESSONS_DATA[lessonId + 1];
            if (btnPrev) {
                btnPrev.disabled = !prevL;
                btnPrev.classList.toggle('opacity-40', !prevL);
                const pt = document.getElementById('btnPrevLessonTitle');
                if (pt) pt.textContent = prevL ? `Bài ${String(lessonId - 1).padStart(2, '0')}: ${prevL.title}` : 'Bài đầu tiên';
            }
            if (btnNext) {
                btnNext.disabled = !nextL;
                btnNext.classList.toggle('opacity-40', !nextL);
                const nt = document.getElementById('btnNextLessonTitle');
                if (nt) nt.textContent = nextL ? `Bài ${String(lessonId + 1).padStart(2, '0')}: ${nextL.title}` : 'Bài cuối khóa';
            }
        }

        function renderObjectives(obj) {
            const kList = document.getElementById('objKnowledgeList');
            const sList = document.getElementById('objSkillsList');
            const aList = document.getElementById('objAttitudeList');

            if (kList) kList.innerHTML = (obj?.knowledge || []).map(i => `<li>${escapeHtmlScratch(i)}</li>`).join('');
            if (sList) sList.innerHTML = (obj?.skills || []).map(i => `<li>${escapeHtmlScratch(i)}</li>`).join('');
            if (aList) aList.innerHTML = (obj?.attitude || []).map(i => `<li>${escapeHtmlScratch(i)}</li>`).join('');
        }

        function renderTheorySections(sections) {
            const container = document.getElementById('theorySectionsContainer');
            if (!container) return;

            let html = '';
            (sections || []).forEach((sec, idx) => {
                const svgCode = (THEORY_SVGS[currentLessonId] && THEORY_SVGS[currentLessonId][idx]) ? THEORY_SVGS[currentLessonId][idx] : '';
                html += `
                    <div class="space-y-3.5 theory-section-card transition-all duration-200" data-sec-idx="${idx}">
                        <h3 class="text-lg sm:text-xl font-extrabold text-white border-l-[3px] border-sky-400 pl-3 leading-snug">
                            <span class="theory-sec-title-text">${escapeHtmlScratch(sec.title || '')}</span>
                        </h3>
                        <div class="text-slate-200 leading-relaxed theory-sec-content-text font-sans">${escapeHtmlScratch(sec.content || '').replace(/\n/g, '<br>')}</div>
                        <div class="mt-3 pt-3 border-t border-slate-800/70">
                            <span class="text-xs text-slate-400 font-mono uppercase block mb-2 font-semibold">Mô hình khối lệnh Scratch 3.0 minh họa:</span>
                            <div class="scratch-block-display p-3 rounded-xl bg-slate-900/70 border border-slate-800/80 inline-block">
                                ${svgCode || `<pre class="scratchblocks">${formatScratchBlocksText(sec.code_sample)}</pre>`}
                            </div>
                        </div>
                    </div>
                `;
            });
            container.innerHTML = html;
            triggerScratchBlocksRender();
        }

        // Chế độ Giáo viên: Sửa trực tiếp nội dung bài học ngay trên giao diện
        function enableDirectTheoryEditing() {
            const normalGroup = document.getElementById('teacherTheoryActionGroupNormal');
            const editingGroup = document.getElementById('teacherTheoryActionGroupEditing');
            if (normalGroup) normalGroup.classList.add('hidden');
            if (editingGroup) {
                editingGroup.classList.remove('hidden');
                editingGroup.classList.add('flex');
            }

            const cards = document.querySelectorAll('.theory-section-card');
            cards.forEach(card => {
                card.classList.add('ring-2', 'ring-amber-500/50', 'border-amber-500/60', 'bg-slate-900/95');
                const titleEl = card.querySelector('.theory-sec-title-text');
                if (titleEl) {
                    titleEl.contentEditable = "true";
                    titleEl.spellcheck = false;
                    titleEl.classList.add('outline-none', 'border-b-2', 'border-dashed', 'border-amber-400', 'bg-amber-500/20', 'px-2', 'py-0.5', 'rounded', 'cursor-text');
                }
                const contentEl = card.querySelector('.theory-sec-content-text');
                if (contentEl) {
                    contentEl.contentEditable = "true";
                    contentEl.spellcheck = false;
                    contentEl.classList.add('outline-none', 'border-2', 'border-dashed', 'border-amber-400/80', 'bg-slate-950', 'p-3', 'rounded-xl', 'cursor-text', 'focus:ring-2', 'focus:ring-amber-400');
                }
            });

            // Focus vào khối nội dung đầu tiên để người dùng gõ ngay
            const firstContent = document.querySelector('.theory-sec-content-text');
            if (firstContent) {
                firstContent.focus();
            }

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'info',
                title: 'Đã bật chế độ sửa trực tiếp! Nhấp chuột vào bất kỳ đoạn chữ nào để sửa, sau đó bấm "Lưu nội dung".',
                showConfirmButton: false,
                timer: 3500
            });
        }

        function cancelDirectTheoryEditing() {
            const normalGroup = document.getElementById('teacherTheoryActionGroupNormal');
            const editingGroup = document.getElementById('teacherTheoryActionGroupEditing');
            if (normalGroup) normalGroup.classList.remove('hidden');
            if (editingGroup) {
                editingGroup.classList.add('hidden');
                editingGroup.classList.remove('flex');
            }

            const curLesson = LESSONS_DATA[currentLessonId];
            if (curLesson && curLesson.theory_sections) {
                renderTheorySections(curLesson.theory_sections);
            }
        }

        function saveDirectTheoryEditing() {
            const cards = document.querySelectorAll('.theory-section-card');
            const newSections = [];
            cards.forEach((card, idx) => {
                const titleEl = card.querySelector('.theory-sec-title-text');
                const contentEl = card.querySelector('.theory-sec-content-text');
                const t = titleEl ? (titleEl.innerText || titleEl.textContent || '').trim() : `Mục ${idx + 1}`;
                const c = contentEl ? (contentEl.innerText || contentEl.textContent || '').trim() : '';
                if (t || c) {
                    newSections.push({ title: t, content: c });
                }
            });

            if (!newSections.length) {
                Swal.fire('Cảnh báo', 'Vui lòng không để trống toàn bộ nội dung bài học!', 'warning');
                return;
            }

            const jsonTheory = JSON.stringify(newSections);
            const fd = new FormData();
            fd.append('lesson_id', currentLessonId);
            fd.append('class_id', CURRENT_CLASS_ID);
            fd.append('teacher_custom_theory', jsonTheory);

            fetch('api_scratch_lesson.php?action=update_lesson_settings', {
                method: 'POST',
                body: fd
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Đã lưu nội dung!',
                        text: 'Nội dung bài học đã được cập nhật trực tiếp thành công.',
                        timer: 1600,
                        showConfirmButton: false
                    });
                    teacherCustomTheory = jsonTheory;
                    if (LESSONS_DATA[currentLessonId]) {
                        LESSONS_DATA[currentLessonId].theory_sections = newSections;
                    }
                    cancelDirectTheoryEditing();
                } else {
                    Swal.fire('Lỗi', res.message || 'Không thể lưu nội dung', 'error');
                }
            }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
        }

        function renderTeacherCustomTheory(customText) {
            const container = document.getElementById('theorySectionsContainer');
            if (!container) return;
            const extraBox = document.createElement('div');
            extraBox.className = "p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 text-xs space-y-2";
            extraBox.innerHTML = `
                <div class="flex items-center gap-1.5 font-bold text-amber-300 font-mono">
                    <span>✏️</span> <span>HƯỚNG DẪN BỔ SUNG CỦA GIÁO VIÊN:</span>
                </div>
                <div class="text-slate-200 whitespace-pre-wrap leading-relaxed">${customText}</div>
            `;
            container.prepend(extraBox);
        }

        function renderPracticeSamples(samples) {
            const container = document.getElementById('practiceSamplesContainer');
            if (!container) return;

            let html = '';
            samples.slice(0, 2).forEach((s, idx) => {
                const sampleKey = 201 + idx;
                const custom = teacherCustomExercises[sampleKey] || teacherCustomExercises[String(sampleKey)] || null;
                const sTitle = (custom && custom.title) ? custom.title : s.title;
                const sDesc = (custom && custom.task) ? custom.task : (s.description || '');
                const sOutput = (custom && custom.hint) ? custom.hint : (s.output || '');

                const svgCode = (SAMPLE_SVGS[currentLessonId] && SAMPLE_SVGS[currentLessonId][idx + 1]) ? SAMPLE_SVGS[currentLessonId][idx + 1] : '';
                html += `
                    <div class="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3 flex flex-col justify-between shadow-lg">
                        <div>
                            <div class="flex items-center justify-between">
                                <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                                    ⭐ Bài mẫu ${idx + 1}
                                </span>
                                <span class="text-[10px] text-orange-400 font-mono font-semibold">Khối lệnh Scratch 3.0</span>
                            </div>
                            <h5 class="text-xs font-bold text-white mt-2">${sTitle}</h5>
                            <p class="text-[11px] text-slate-400 mt-1 leading-relaxed text-justify">${sDesc}</p>
                            
                            <!-- Hiển thị khối lệnh Scratch 3.0 SVG -->
                            <div class="mt-3 scratch-block-display w-full overflow-x-auto p-2.5 bg-slate-900/60 rounded-xl border border-slate-800/80">
                                ${svgCode || `<pre class="scratchblocks">${formatScratchBlocksText(s.code)}</pre>`}
                            </div>
                        </div>
                        <div class="pt-2.5 border-t border-slate-800/80 text-[11px] text-slate-300 font-mono flex items-center gap-1.5 bg-slate-900/60 p-2 rounded-lg">
                            <span class="text-emerald-400 font-bold">▶ Kết quả:</span> <span>${sOutput}</span>
                        </div>
                    </div>
                `;
            });
            container.innerHTML = html;
            triggerScratchBlocksRender();
        }

        let scratchSubsCache = {};

        function tsScratchFormatSubTime(dtStr) {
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

        function tsScratchRenderTabButtonStates() {
            for (let i = 1; i <= 3; i++) {
                const btn = document.getElementById(`exTabBtn_${i}`);
                if (!btn) continue;
                const s = scratchSubsCache[i] || scratchSubsCache[String(i)];
                const isActive = (i === currentExerciseTab);
                const isGraded = !!(s && (s.status === 'graded' || (s.score !== null && s.score !== undefined && s.score !== '')));
                const isPending = !!(s && !isGraded && s.status === 'submitted');
                if (isGraded) {
                    const scTxt = (s.score !== null && s.score !== undefined && s.score !== '') ? ` (${Number(s.score)}đ)` : '';
                    btn.textContent = `✓ Bài ${i}${scTxt}`;
                    btn.className = `px-3.5 py-1.5 rounded-lg text-sm font-bold font-mono cursor-pointer transition border ${isActive ? 'bg-emerald-600 text-white border-emerald-400 ring-2 ring-emerald-400/50' : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/50'}`;
                } else if (isPending) {
                    btn.textContent = `⏳ Bài ${i}`;
                    btn.className = `px-3.5 py-1.5 rounded-lg text-sm font-bold font-mono cursor-pointer transition border ${isActive ? 'bg-amber-600 text-white border-amber-400 ring-2 ring-amber-400/50' : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/50'}`;
                } else {
                    btn.textContent = `Bài ${i}`;
                    btn.className = isActive
                        ? "px-3.5 py-1.5 rounded-lg text-sm font-bold font-mono cursor-pointer bg-sky-600 text-white border border-sky-500"
                        : "px-3.5 py-1.5 rounded-lg text-sm font-semibold font-mono cursor-pointer bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800";
                }
            }
            for (let i = 1; i <= 2; i++) {
                const btn = document.getElementById(`hwExTabBtn_${i}`);
                if (!btn) continue;
                const s = scratchSubsCache[100 + i] || scratchSubsCache[String(100 + i)];
                const isActive = (i === currentHwExerciseTab);
                const isGraded = !!(s && (s.status === 'graded' || (s.score !== null && s.score !== undefined && s.score !== '')));
                const isPending = !!(s && !isGraded && s.status === 'submitted');
                if (isGraded) {
                    const scTxt = (s.score !== null && s.score !== undefined && s.score !== '') ? ` (${Number(s.score)}đ)` : '';
                    btn.textContent = `✓ Bài ${i}${scTxt}`;
                    btn.className = `px-3 py-1 rounded-lg text-xs font-bold transition border ${isActive ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/50'}`;
                } else if (isPending) {
                    btn.textContent = `⏳ Bài ${i}`;
                    btn.className = `px-3 py-1 rounded-lg text-xs font-bold transition border ${isActive ? 'bg-amber-600 text-white border-amber-400 shadow-sm' : 'bg-amber-500/15 text-amber-300 border-amber-500/50'}`;
                } else {
                    btn.textContent = `Bài ${i}`;
                    btn.className = isActive
                        ? "px-3 py-1 rounded-lg text-xs font-bold transition bg-sky-600 text-white shadow-sm"
                        : "px-3 py-1 rounded-lg text-xs font-bold transition text-slate-400 hover:text-white";
                }
            }
        }

        // Chọn tab bài tập 1, 2, 3
        function selectExerciseTab(tabIdx) {
            currentExerciseTab = tabIdx;
            const lesson = LESSONS_DATA[currentLessonId];
            const exercises = lesson?.practice?.exercises || [];
            const defaultEx = exercises[tabIdx - 1] || {
                level: `Mức ${tabIdx}`,
                title: `Bài tập ${tabIdx}`,
                task: `Yêu cầu bài tập ${tabIdx}...`,
                hint: `Gợi ý giải bài tập...`
            };

            const customEx = teacherCustomExercises[tabIdx] || teacherCustomExercises[String(tabIdx)] || null;
            const currentTitle = (customEx && customEx.title) ? customEx.title : defaultEx.title;
            const currentTask = (customEx && customEx.task) ? customEx.task : defaultEx.task;
            const currentHint = (customEx && customEx.hint) ? customEx.hint : (defaultEx.hint || 'Không có gợi ý');

            // Cập nhật tab buttons (3 trạng thái: Chưa nộp / ⏳ Chờ chấm / ✓ Đã chấm)
            tsScratchRenderTabButtonStates();

            document.getElementById('currentExBadge').innerText = defaultEx.level || `Mức ${tabIdx}`;
            document.getElementById('currentExTitle').innerText = currentTitle;
            document.getElementById('currentExTask').innerText = currentTask;
            document.getElementById('currentExHint').innerText = currentHint;

            const ideBtn = document.getElementById('btnOpenScratchIDE');
            if (ideBtn) {
                ideBtn.href = `scratch.php?lesson=${currentLessonId}&ex=${tabIdx}`;
            }

            // Nạp bài đã lưu của học sinh cho bài tập này
            loadExerciseSubmissions();
            if (IS_TEACHER) {
                document.getElementById('teacherViewingExIdx').innerText = tabIdx;
                loadTeacherSubmissions();
            }
        }

        // Lưu / Nộp bài tập thực hành
        function saveExerciseSubmission(isSubmit) {
            const codeContent = document.getElementById('studentExerciseCodeInput').value;
            const formData = new FormData();
            formData.append('lesson_id', currentLessonId);
            formData.append('exercise_idx', currentExerciseTab);
            formData.append('code_content', codeContent);
            formData.append('is_submit', isSubmit ? '1' : '0');

            fetch('api_scratch_lesson.php?action=save_submission', {
                method: 'POST',
                body: formData
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    Swal.fire({
                        icon: 'success',
                        title: isSubmit ? 'Đã nộp bài thành công!' : 'Đã lưu bản nháp!',
                        text: res.message,
                        timer: 1800,
                        showConfirmButton: false
                    });
                    document.getElementById('exerciseSaveTimestamp').innerText = `Đã lưu: ${res.saved_at}`;
                    const stEl = document.getElementById('currentExStatusText');
                    if (isSubmit) {
                        const nowIso = new Date().toISOString();
                        scratchSubsCache[currentExerciseTab] = {
                            ...(scratchSubsCache[currentExerciseTab] || {}),
                            status: 'submitted',
                            score: null,
                            submitted_at: nowIso
                        };
                        const tStr = tsScratchFormatSubTime(nowIso);
                        if (stEl) stEl.innerHTML = `<span class="text-amber-300 font-bold">⏳ Đã nộp cho GV (Chờ chấm điểm)${tStr ? ' • Lúc ' + tStr : ''}</span>`;
                        tsScratchRenderTabButtonStates();
                    } else {
                        if (stEl) stEl.innerText = 'Chưa nộp bài';
                    }
                } else {
                    Swal.fire('Lỗi', res.message || 'Không thể lưu bài', 'error');
                }
            }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
        }

        // ========================================================
        // TẢI LÊN HOẶC CHỌN DỰ ÁN SCRATCH .SB3 ĐỂ NỘP
        // ========================================================
        function triggerUploadSb3FileInput() {
            const input = document.getElementById('uploadSb3FileInput');
            if (input) input.click();
        }

        function handleUploadSb3File(input) {
            if (!input.files || !input.files[0]) return;
            const file = input.files[0];
            if (!file.name.toLowerCase().endsWith('.sb3')) {
                Swal.fire('Lỗi định dạng', 'Vui lòng chọn tệp tin .sb3 của Scratch 3.0.', 'warning');
                input.value = '';
                return;
            }

            const formData = new FormData();
            formData.append('lesson_id', currentLessonId);
            formData.append('exercise_idx', currentExerciseTab);
            formData.append('project_title', file.name.replace(/\.sb3$/i, ''));
            formData.append('sb3_file', file);

            Swal.fire({
                title: 'Đang tải lên tệp .sb3...',
                html: '<p class="text-xs text-slate-400">Hệ thống đang lưu trữ bài làm và nộp cho Thầy/Cô...</p>',
                allowOutsideClick: false,
                didOpen: () => Swal.showLoading()
            });

            fetch('api_scratch_lesson.php?action=upload_submission_sb3', {
                method: 'POST',
                body: formData
            }).then(r => r.json()).then(res => {
                input.value = '';
                if (res.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Nộp bài thành công!',
                        text: res.message,
                        timer: 2000,
                        showConfirmButton: false
                    });
                    loadExerciseSubmissions();
                } else {
                    Swal.fire('Lỗi', res.message || 'Không thể tải lên bài làm', 'error');
                }
            }).catch(() => {
                input.value = '';
                Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error');
            });
        }

        function openChooseSavedProjectModal() {
            const modal = document.getElementById('chooseSavedProjectModal');
            const container = document.getElementById('savedProjectsListContainer');
            if (modal) modal.classList.remove('hidden');
            if (container) container.innerHTML = `<div class="p-6 text-center text-slate-400 text-xs">Đang tải danh sách dự án...</div>`;

            fetch('api_scratch_lesson.php?action=get_student_saved_projects')
                .then(r => r.json())
                .then(res => {
                    if (res.success && res.projects && res.projects.length > 0) {
                        container.innerHTML = res.projects.map(p => `
                            <div class="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-cyan-500/50 flex items-center justify-between gap-3 transition">
                                <div class="flex items-center gap-2.5 min-w-0">
                                    <span class="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center font-bold text-sm shrink-0">🐱</span>
                                    <div class="min-w-0">
                                        <h5 class="text-xs font-bold text-white truncate font-mono">${p.title}</h5>
                                        <span class="text-[10px] text-slate-400 block">${p.file_size || ''} • Lưu: ${p.created_at || ''}</span>
                                    </div>
                                </div>
                                <button type="button" onclick="handleAttachCloudProject(${p.id})" class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shrink-0 transition shadow-sm">
                                    Nộp bài này
                                </button>
                            </div>
                        `).join('');
                    } else {
                        container.innerHTML = `
                            <div class="p-8 text-center text-slate-400 text-xs space-y-2">
                                <p>Em chưa có dự án Scratch nào được lưu trên đám mây.</p>
                                <a href="/teenschools-preview/scratch.html" target="_blank" class="inline-block px-3 py-1.5 rounded-lg bg-orange-600 text-white font-bold text-xs mt-2">
                                    Mở Scratch IDE để làm bài ngay
                                </a>
                            </div>
                        `;
                    }
                }).catch(() => {
                    container.innerHTML = `<div class="p-6 text-center text-rose-400 text-xs">Lỗi kết nối máy chủ.</div>`;
                });
        }

        function closeChooseSavedProjectModal() {
            const modal = document.getElementById('chooseSavedProjectModal');
            if (modal) modal.classList.add('hidden');
        }

        let isHwProjectTarget = false;
        function openChooseSavedProjectModalForHw() {
            isHwProjectTarget = true;
            openChooseSavedProjectModal();
        }

        function handleAttachCloudProject(projectId) {
            const formData = new FormData();
            formData.append('project_id', projectId);
            formData.append('lesson_id', currentLessonId);
            const targetExIdx = isHwProjectTarget ? (100 + currentHwExerciseTab) : currentExerciseTab;
            formData.append('exercise_idx', targetExIdx);

            fetch('api_scratch_lesson.php?action=attach_cloud_project', {
                method: 'POST',
                body: formData
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    closeChooseSavedProjectModal();
                    Swal.fire({
                        icon: 'success',
                        title: 'Nộp bài thành công!',
                        text: res.message,
                        timer: 1800,
                        showConfirmButton: false
                    });
                    if (isHwProjectTarget) {
                        document.getElementById('studentHwExerciseCodeInput').value = `[Tệp dự án: ${res.title} - ${res.file_path}]`;
                        document.getElementById('currentHwExStatusText').innerText = '✓ Đã nộp bài cho GV';
                        document.getElementById('hwExerciseSaveTimestamp').innerText = `Đã lưu: ${res.saved_at}`;
                    } else {
                        loadExerciseSubmissions();
                    }
                    isHwProjectTarget = false;
                } else {
                    Swal.fire('Lỗi', res.message || 'Không thể nộp dự án này', 'error');
                }
            }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
        }

        // Nạp bài tập đã lưu của học sinh
        function loadExerciseSubmissions() {
            let url = `api_scratch_lesson.php?action=get_my_submissions&lesson_id=${currentLessonId}`;
            if (IS_TEACHER && VIEWING_STUDENT_ID > 0) {
                url += `&student_id=${VIEWING_STUDENT_ID}`;
            }

            fetch(url).then(r => r.json()).then(res => {
                if (res.success && res.submissions) {
                    const sub = res.submissions[currentExerciseTab];
                    const txtArea = document.getElementById('studentExerciseCodeInput');
                    const statusText = document.getElementById('currentExStatusText');
                    const feedbackBox = document.getElementById('teacherFeedbackBox');
                    const sb3Card = document.getElementById('submittedSb3Card');
                    const sb3Title = document.getElementById('submittedSb3Title');
                    const sb3Time = document.getElementById('submittedSb3Time');
                    const btnOpenSb3 = document.getElementById('btnOpenSubmittedSb3InEditor');
                    const btnDlSb3 = document.getElementById('btnDownloadSubmittedSb3');

                    if (sub) {
                        const isSb3File = sub.code_content && (sub.code_content.toLowerCase().endsWith('.sb3') || sub.code_content.includes('.sb3'));
                        if (isSb3File && sb3Card) {
                            sb3Card.classList.remove('hidden');
                            if (sb3Title) sb3Title.innerText = sub.project_title || 'Dự án Scratch .sb3 đã nộp';
                            if (sb3Time) sb3Time.innerText = `Thời gian nộp: ${sub.submitted_at || ''}`;
                            if (btnOpenSb3) {
                                const targetStudent = (IS_TEACHER && VIEWING_STUDENT_ID > 0) ? VIEWING_STUDENT_ID : CURRENT_USER_ID;
                                btnOpenSb3.href = `scratch.php?load_submission=1&lesson=${currentLessonId}&ex=${currentExerciseTab}&student_id=${targetStudent}`;
                            }
                            if (btnDlSb3) {
                                btnDlSb3.href = sub.code_content;
                                btnDlSb3.download = `${sub.project_title || 'scratch_project'}.sb3`;
                            }
                        } else if (sb3Card) {
                            sb3Card.classList.add('hidden');
                        }

                        if (txtArea) {
                            txtArea.value = (!isSb3File ? (sub.code_content || '') : '');
                        }
                        if (statusText) {
                            const isGraded = (sub.status === 'graded' || (sub.score !== null && sub.score !== undefined && sub.score !== ''));
                            if (isGraded) {
                                statusText.innerHTML = `<span class="text-emerald-400 font-bold">✓ Đã chấm: ${sub.score}đ</span>`;
                            } else if (sub.status === 'submitted') {
                                const tStr = tsScratchFormatSubTime(sub.submitted_at);
                                statusText.innerHTML = `<span class="text-amber-300 font-bold">⏳ Đã nộp cho GV (Chờ chấm điểm)${tStr ? ' • Lúc ' + tStr : ''}</span>`;
                            } else {
                                statusText.innerText = 'Chưa nộp bài';
                            }
                        }
                        if (sub.status === 'graded' && feedbackBox) {
                            feedbackBox.classList.remove('hidden');
                            document.getElementById('teacherGradedScoreBadge').innerText = `✓ Đã chấm: ${sub.score}đ`;
                            document.getElementById('teacherFeedbackContent').innerText = sub.teacher_feedback || 'Giáo viên không có nhận xét thêm.';
                        } else if (feedbackBox) {
                            feedbackBox.classList.add('hidden');
                        }
                    } else {
                        if (sb3Card) sb3Card.classList.add('hidden');
                        if (txtArea) txtArea.value = '';
                        if (statusText) statusText.innerText = 'Chưa nộp bài';
                        if (feedbackBox) feedbackBox.classList.add('hidden');
                    }
                    scratchSubsCache = res.submissions || {};
                    tsScratchRenderTabButtonStates();
                }
            }).catch(()=>{});
        }

        // ============================================================
        // HỆ THỐNG COURSERA 2-CHẾ ĐỘ (HOME <-> LEARNER) & 5 CHẶNG (ĐỒNG BỘ HOC_PYTHON.PHP)
        // ============================================================
        const SCRATCH_STEP_BREADCRUMBS = {
            1: '📘 Lý thuyết & Khối lệnh',
            2: '🧩 Code mẫu',
            3: '💻 Bài thực hành',
            4: '📝 Kiểm tra',
            5: '🏠 BTVN'
        };

        function getLessonPassScore(lid) {
            const sc = parseFloat(passScoresMap?.[lid]);
            return (!isNaN(sc) && sc > 0) ? sc : 7.5;
        }

        function getLessonStepMap(lid) {
            const p = studentProgress?.[lid] || {};
            const st = (p.steps && typeof p.steps === 'object') ? p.steps : {};
            const req = getLessonPassScore(lid);
            const sc = Math.max(parseFloat(p.exam_score) || 0, parseFloat(p.homework_exam_score) || 0);
            const isPassed = Boolean(p.is_completed || sc >= req);
            return {
                theory: Boolean(st.theory),
                examples: Boolean(st.examples),
                practice: Boolean(st.practice),
                quiz: Boolean(st.quiz || isPassed),
                homework: Boolean(st.homework || p.homework_submitted_at || (p.homework_exam_score !== null && p.homework_exam_score !== undefined))
            };
        }

        function isScratchStepDone(lid, stepNum) {
            const m = getLessonStepMap(lid);
            if (stepNum === 1) return m.theory;
            if (stepNum === 2) return m.examples;
            if (stepNum === 3) return m.practice;
            if (stepNum === 4) return m.quiz;
            if (stepNum === 5) return m.homework;
            return false;
        }

        function getRecommendedStepForLesson(lid) {
            const m = getLessonStepMap(lid);
            if (!m.theory) return 1;
            if (!m.examples) return 2;
            if (!m.practice) return 3;
            if (!m.quiz) return 4;
            if (!m.homework) return 5;
            const last = parseInt(studentProgress?.[lid]?.steps?.last_step || 0, 10);
            return (last >= 1 && last <= 5) ? last : 4;
        }

        function getLessonProgressInfo(lid) {
            const p = studentProgress?.[lid] || null;
            const req = getLessonPassScore(lid);
            const examSc = (p && p.exam_score !== null && p.exam_score !== undefined) ? parseFloat(p.exam_score) : null;
            const hwSc = (p && p.homework_exam_score !== null && p.homework_exam_score !== undefined) ? parseFloat(p.homework_exam_score) : null;
            const bestSc = Math.max(examSc !== null && !isNaN(examSc) ? examSc : -1, hwSc !== null && !isNaN(hwSc) ? hwSc : -1);
            const isPassed = Boolean(p && (p.is_completed || (bestSc >= 0 && bestSc >= req)));
            const isUnlocked = Boolean(IS_TEACHER || unlockedLessons.includes(lid) || (!IS_TRIAL_ONLY && lid === 1));
            return {
                isUnlocked,
                isPassed,
                bestScore: bestSc >= 0 ? bestSc : null,
                reqPass: req
            };
        }

        function updateLearnerBreadcrumb() {
            const l = LESSONS_DATA[currentLessonId];
            const bcEl = document.getElementById('learnerBreadcrumb');
            if (bcEl && l) {
                bcEl.textContent = `${l.category || 'SCRATCH 3.0'} › Bài ${String(currentLessonId).padStart(2, '0')} › ${SCRATCH_STEP_BREADCRUMBS[currentStep] || ''}`;
            }
        }

        function renderStepCompletionBars() {
            const m = getLessonStepMap(currentLessonId);
            [1, 2, 3, 4, 5].forEach(idx => {
                const btn = document.getElementById(`stepBtn_${idx}`);
                if (!btn) return;
                const chk = btn.querySelector('.cs-chk');
                if (!chk) return;
                const done = isScratchStepDone(currentLessonId, idx);
                chk.className = `cs-chk ${done ? 'cs-chk-done' : 'cs-chk-active'}`;
                chk.textContent = done ? '✓' : String(idx);
            });

            const bar1 = document.getElementById('step1CompleteBar');
            if (bar1) {
                bar1.innerHTML = `
                    <div class="text-xs sm:text-sm cs-body">
                        ${m.theory
                            ? '<strong style="color:var(--cs-green);">✓ Bạn đã hoàn thành chặng Lý thuyết &amp; Khối lệnh.</strong> Tiếp tục sang Chặng 2 nhé!'
                            : 'Sau khi đọc xong lý thuyết trọng tâm &amp; mô hình khối lệnh, bấm nút bên cạnh để sang Chặng 2: Code mẫu.'}
                    </div>
                    <button type="button" onclick="markScratchStepDoneAndContinue('theory', 2)" class="${m.theory ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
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
                            : 'Đã xem kỹ các kịch bản Code mẫu? Bấm nút bên cạnh để sang Chặng 3: Bài thực hành.'}
                    </div>
                    <button type="button" onclick="markScratchStepDoneAndContinue('examples', 3)" class="${m.examples ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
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
                            : 'Hoàn thành các bài tập thực hành 3 mức độ? Đánh dấu xong để chuyển sang Chặng 4: Kiểm tra.'}
                    </div>
                    <button type="button" onclick="markScratchStepDoneAndContinue('practice', 4)" class="${m.practice ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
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
                    <button type="button" onclick="markScratchStepDoneAndContinue('homework', 0)" class="${m.homework ? 'cs-btn-primary' : 'cs-btn-success'} px-5 py-3 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]">
                        <span></span> <span>${m.homework ? 'Đã hoàn thành BTVN ' : 'Đánh dấu hoàn thành BTVN'}</span>
                    </button>
                `;
            }
        }

        async function markScratchStepDoneAndContinue(stepKey, nextStepNum) {
            const fd = new FormData();
            fd.append('action', 'save_step_progress');
            fd.append('lesson_id', String(currentLessonId));
            fd.append('step', stepKey);
            fd.append('completed', '1');
            fd.append('next_step', String(nextStepNum || 0));
            try {
                const res = await fetch('api_scratch_lesson.php', { method: 'POST', body: fd });
                const data = await res.json();
                if (data && data.success) {
                    if (!studentProgress) studentProgress = {};
                    if (!studentProgress[currentLessonId]) studentProgress[currentLessonId] = {};
                    studentProgress[currentLessonId].steps = data.steps || { [stepKey]: true };
                    renderStepCompletionBars();
                    renderSidebarLessons();
                    updateHomeHeroSummary();
                    if (nextStepNum >= 1 && nextStepNum <= 5) {
                        switchLearnerStep(nextStepNum, true);
                    }
                } else {
                    Swal.fire({ icon: 'error', title: 'Không lưu được tiến độ', text: data?.message || 'Vui lòng thử lại.', background: '#0f172a', color: '#fff' });
                }
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi kết nối', text: 'Không thể lưu tiến trình chặng học.', background: '#0f172a', color: '#fff' });
            }
        }

        function switchLearnerStep(step, updateUrl = true) {
            const s = Math.max(1, Math.min(5, parseInt(step, 10) || 1));
            currentStep = s;
            if (!isPresentationActive) {
                [1, 2, 3, 4, 5].forEach(idx => {
                    const sec = document.getElementById(`scratch-section-${idx}`);
                    const btn = document.getElementById(`stepBtn_${idx}`);
                    if (sec) sec.classList.toggle('hidden', idx !== s);
                    if (btn) btn.classList.toggle('is-active', idx === s);
                });
                closeLearnerSidebarMobile();
                scrollToLessonTop(true);
            }
            updateLearnerBreadcrumb();
            renderStepCompletionBars();
            renderSidebarLessons();
            triggerScratchBlocksRender();
            if (updateUrl && currentView === 'learn') {
                try { history.replaceState(null, '', `hoc_scratch?bai=${currentLessonId}&step=${currentStep}`); } catch (e) {}
            }
        }

        function navigateRelativeStep(delta) {
            const nextStep = currentStep + delta;
            if (nextStep >= 1 && nextStep <= 5) {
                switchLearnerStep(nextStep, true);
            } else if (delta > 0 && LESSONS_DATA[currentLessonId + 1]) {
                openLearnerLesson(currentLessonId + 1, 1);
            } else if (delta < 0 && LESSONS_DATA[currentLessonId - 1]) {
                openLearnerLesson(currentLessonId - 1, 5);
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

        function showCourseHome() {
            currentView = 'home';
            document.getElementById('viewLearner')?.classList.add('hidden');
            document.getElementById('viewCourseHome')?.classList.remove('hidden');
            closeLearnerSidebarMobile();
            updateHomeHeroSummary();
            renderCourseHomeModules();
            renderHomeChapterBars();
            try { history.replaceState(null, '', 'hoc_scratch'); } catch (e) {}
            scrollToLessonTop(true);
        }

        function resumeScratchCourse() {
            const targetLid = recommendedLessonId || 1;
            openLearnerLesson(targetLid, getRecommendedStepForLesson(targetLid));
        }

        function openLearnerLesson(lessonId, step = null, pushUrl = true) {
            const lid = parseInt(lessonId, 10) || 1;
            const info = getLessonProgressInfo(lid);
            if (!info.isUnlocked) {
                handleSelectLesson(lid);
                return;
            }
            currentView = 'learn';
            document.getElementById('viewCourseHome')?.classList.add('hidden');
            document.getElementById('viewLearner')?.classList.remove('hidden');
            closeLearnerSidebarMobile();

            initLessonView(lid);
            loadLessonSettings();
            loadExerciseSubmissions();
            const targetStep = (step !== null && step !== undefined) ? step : getRecommendedStepForLesson(lid);
            switchLearnerStep(targetStep, pushUrl);
        }

        function toggleSidebarChapter(chIdx) {
            expandedSidebarChapters[chIdx] = !expandedSidebarChapters[chIdx];
            renderSidebarLessons();
        }

        function renderSidebarLessons() {
            const container = document.getElementById('sidebarLessonsList');
            if (!container) return;
            const stepDefs = [
                { step: 1, icon: '📘', label: 'Lý thuyết & Khối lệnh' },
                { step: 2, icon: '🧩', label: 'Code mẫu' },
                { step: 3, icon: '💻', label: 'Bài thực hành' },
                { step: 4, icon: '📝', label: 'Kiểm tra' },
                { step: 5, icon: '🏠', label: 'BTVN' }
            ];
            let html = '';
            CHAPTERS_META.forEach(ch => {
                const isOpen = !!expandedSidebarChapters[ch.index];
                const doneInCh = ch.lesson_ids.filter(id => getLessonProgressInfo(id).isPassed).length;
                html += `
                    <div class="rounded-xl overflow-hidden border cs-divider">
                        <button type="button" onclick="toggleSidebarChapter(${ch.index})" class="w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 cs-card-soft cursor-pointer">
                            <div class="min-w-0">
                                <div class="text-[11px] font-extrabold font-mono cs-accent">MODULE ${ch.index} • ${doneInCh}/${ch.lesson_ids.length}</div>
                                <div class="text-xs font-bold cs-text truncate">${escapeHtmlScratch(ch.title)}</div>
                            </div>
                            <span class="text-[11px] cs-muted transition-transform ${isOpen ? 'rotate-180' : ''}">▼</span>
                        </button>
                        ${isOpen ? `<div class="divide-y" style="border-color:var(--cs-border);">${ch.lesson_ids.map(lid => {
                            const l = LESSONS_DATA[lid];
                            if (!l) return '';
                            const info = getLessonProgressInfo(lid);
                            const isCur = (lid === currentLessonId);
                            let subHtml = '';
                            if (isCur && info.isUnlocked) {
                                subHtml = `<div class="pl-6 pr-2 pb-2 space-y-1">
                                    ${stepDefs.map(st => {
                                        const act = currentStep === st.step;
                                        const done = isScratchStepDone(lid, st.step);
                                        return `
                                            <button type="button" onclick="switchLearnerStep(${st.step})" class="cs-rail-item ${act ? 'is-active' : ''} w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2 text-xs cursor-pointer">
                                                <span class="cs-chk ${done ? 'cs-chk-done' : (act ? 'cs-chk-active' : 'cs-chk-locked')}" style="width:18px;height:18px;font-size:10px;">${done ? '' : st.step}</span>
                                                <span class="truncate ${act ? 'font-extrabold cs-accent' : 'cs-body font-medium'}">${st.icon} ${st.label}</span>
                                            </button>
                                        `;
                                    }).join('')}
                                </div>`;
                            }
                            return `
                                <div style="border-color:var(--cs-border);">
                                    <button type="button" id="lessonNav_${lid}" onclick="handleSelectLesson(${lid})" data-locked="${info.isUnlocked ? 'false' : 'true'}"
                                        class="lesson-nav-btn cs-rail-item ${isCur ? 'is-active' : ''} w-full text-left px-3 py-2.5 flex items-center gap-2.5 cursor-pointer ${!info.isUnlocked ? 'opacity-65' : ''}">
                                        <span class="cs-chk ${info.isPassed ? 'cs-chk-done' : (!info.isUnlocked ? 'cs-chk-locked' : (isCur ? 'cs-chk-active' : ''))}" style="width:20px;height:20px;font-size:10px;">
                                            ${info.isPassed ? '✓' : (!info.isUnlocked ? '🔒' : String(lid).padStart(2, '0'))}
                                        </span>
                                        <div class="min-w-0 flex-1">
                                            <div class="text-xs ${isCur ? 'font-extrabold cs-text' : 'font-semibold cs-body'} truncate">Bài ${String(lid).padStart(2, '0')}: ${escapeHtmlScratch(l.title)}</div>
                                        </div>
                                    </button>
                                    ${subHtml}
                                </div>
                            `;
                        }).join('')}</div>` : ''}
                    </div>
                `;
            });
            container.innerHTML = html;
        }

        function setHomeFilter(f) {
            homeFilter = f;
            document.querySelectorAll('.home-filter-btn').forEach(b => {
                b.classList.toggle('is-active', b.getAttribute('data-filter') === f);
            });
            renderCourseHomeModules();
        }

        function toggleHomeChapter(chIdx) {
            expandedHomeChapters[chIdx] = !expandedHomeChapters[chIdx];
            renderCourseHomeModules();
        }

        function updateHomeHeroSummary() {
            let doneCount = 0;
            let scoreSum = 0;
            let scoreCount = 0;
            let cpTotal = 0;
            let recLid = 1;
            let foundRec = false;

            Object.keys(LESSONS_DATA).map(Number).sort((a, b) => a - b).forEach(lid => {
                const info = getLessonProgressInfo(lid);
                if (info.isPassed) {
                    doneCount++;
                    cpTotal += 10;
                }
                if (info.bestScore !== null) {
                    scoreSum += info.bestScore;
                    scoreCount++;
                }
                if (!foundRec && info.isUnlocked && !info.isPassed) {
                    recLid = lid;
                    foundRec = true;
                }
                if (info.isUnlocked && !foundRec) recLid = lid;
            });
            recommendedLessonId = recLid;

            const pct = TOTAL_LESSONS > 0 ? Math.round((doneCount / TOTAL_LESSONS) * 100) : 0;
            const ring = document.getElementById('heroProgressCircle');
            if (ring) {
                const circ = 263.89;
                ring.style.strokeDashoffset = String(circ - (circ * pct / 100));
            }
            const pctEl = document.getElementById('heroPercentText');
            if (pctEl) pctEl.textContent = `${pct}%`;
            const doneEl = document.getElementById('heroLessonsDone');
            if (doneEl) doneEl.textContent = `${doneCount}/${TOTAL_LESSONS}`;
            const avgEl = document.getElementById('heroAvgExam');
            if (avgEl) avgEl.textContent = scoreCount > 0 ? `${(scoreSum / scoreCount).toFixed(1)}đ` : '--';
            const cpEl = document.getElementById('heroCheckpoint');
            if (cpEl) cpEl.textContent = `${cpTotal}/${TOTAL_LESSONS * 10}`;

            const recL = LESSONS_DATA[recLid];
            const recStep = getRecommendedStepForLesson(recLid);
            const tEl = document.getElementById('homeResumeLessonTitle');
            if (tEl && recL) tEl.textContent = `Bài ${String(recLid).padStart(2, '0')}: ${recL.title}`;
            const stEl = document.getElementById('homeResumeStepText');
            if (stEl) stEl.textContent = `Chặng ${recStep}/5: ${SCRATCH_STEP_BREADCRUMBS[recStep] || ''}`;
        }

        function renderHomeChapterBars() {
            const box = document.getElementById('homeChapterBars');
            if (!box) return;
            box.innerHTML = CHAPTERS_META.map(ch => {
                const total = ch.lesson_ids.length;
                const done = ch.lesson_ids.filter(id => getLessonProgressInfo(id).isPassed).length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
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

        function renderCourseHomeModules() {
            const box = document.getElementById('homeModulesContainer');
            if (!box) return;
            const q = (document.getElementById('courseSearchInput')?.value || '').trim().toLowerCase();
            let html = '';

            CHAPTERS_META.forEach(ch => {
                const filteredIds = ch.lesson_ids.filter(lid => {
                    const l = LESSONS_DATA[lid];
                    if (!l) return false;
                    const info = getLessonProgressInfo(lid);
                    if (homeFilter === 'unlocked' && !info.isUnlocked) return false;
                    if (homeFilter === 'done' && !info.isPassed) return false;
                    if (homeFilter === 'locked' && info.isUnlocked) return false;
                    if (q) {
                        const hay = `bài ${lid} ${l.title || ''} ${l.subtitle || ''} ${l.category || ''}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                    }
                    return true;
                });
                if (!filteredIds.length) return;

                const isOpen = !!expandedHomeChapters[ch.index] || q !== '';
                const doneInCh = ch.lesson_ids.filter(id => getLessonProgressInfo(id).isPassed).length;
                html += `
                    <section class="cs-card rounded-2xl overflow-hidden">
                        <button type="button" onclick="toggleHomeChapter(${ch.index})" class="w-full px-5 py-4 flex items-center justify-between gap-3 cs-card-soft cursor-pointer text-left">
                            <div class="min-w-0">
                                <div class="text-[11px] font-extrabold font-mono uppercase tracking-wider cs-accent">MODULE ${ch.index} • ${doneInCh}/${ch.lesson_ids.length} BÀI ĐẠT CHUẨN</div>
                                <h3 class="text-sm sm:text-base font-extrabold cs-text mt-0.5 truncate">${escapeHtmlScratch(ch.title)}</h3>
                            </div>
                            <span class="text-xs cs-muted transition-transform ${isOpen ? 'rotate-180' : ''}">▼</span>
                        </button>
                        ${isOpen ? `<div class="divide-y" style="border-color:var(--cs-border);">${filteredIds.map(lid => {
                            const l = LESSONS_DATA[lid];
                            const st = getLessonProgressInfo(lid);
                            const m = getLessonStepMap(lid);
                            const stepChips = [
                                { k: 1, lbl: 'Lý thuyết', ok: m.theory },
                                { k: 2, lbl: 'Code mẫu', ok: m.examples },
                                { k: 3, lbl: 'Thực hành', ok: m.practice },
                                { k: 4, lbl: 'Kiểm tra', ok: m.quiz },
                                { k: 5, lbl: 'BTVN', ok: m.homework }
                            ].map(c => `<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0" style="background:${c.ok ? 'var(--cs-green-soft)' : 'var(--cs-surface-2)'};color:${c.ok ? 'var(--cs-green)' : 'var(--cs-muted)'};border:1px solid var(--cs-border);">${c.ok ? '✓ ' : ''}${c.lbl}</span>`).join('');
                            return `
                                <div onclick="openLearnerLesson(${lid})" class="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${st.isUnlocked ? 'hover:bg-sky-500/5 cursor-pointer' : 'opacity-65 cursor-not-allowed'}">
                                    <div class="flex items-start gap-3 min-w-0 flex-1">
                                        <span class="cs-chk mt-0.5 ${st.isPassed ? 'cs-chk-done' : (st.isUnlocked ? 'cs-chk-active' : 'cs-chk-locked')}">${st.isPassed ? '✓' : (st.isUnlocked ? String(lid).padStart(2, '0') : '🔒')}</span>
                                        <div class="min-w-0 flex-1 space-y-1.5">
                                            <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                                                <span class="font-extrabold cs-accent">BÀI ${String(lid).padStart(2, '0')}</span>
                                                <span class="cs-muted">•</span>
                                                <span class="cs-muted">${escapeHtmlScratch(l.source || 'Scratch 3.0')}</span>
                                                ${INIT_TRIAL_IDS.includes(Number(lid)) ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide shrink-0" style="background:rgba(16,185,129,0.16);color:#10b981;border:1px solid rgba(16,185,129,0.38);">🎁 HỌC THỬ MIỄN PHÍ</span>` : ''}
                                                ${st.bestScore !== null ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="background:${st.isPassed ? 'var(--cs-green-soft)' : 'var(--cs-amber-soft)'};color:${st.isPassed ? 'var(--cs-green)' : 'var(--cs-amber)'};">${st.bestScore}/10đ</span>` : ''}
                                            </div>
                                            <div class="text-sm sm:text-base font-extrabold cs-text leading-snug">${escapeHtmlScratch(l.title)}</div>
                                            <div class="flex flex-nowrap items-center gap-1.5 overflow-x-auto">${stepChips}</div>
                                        </div>
                                    </div>
                                    <div class="flex flex-nowrap items-center gap-2 shrink-0 self-end sm:self-center justify-end">
                                        ${st.isUnlocked
                                            ? `<button type="button" onclick="event.stopPropagation(); openLearnerLesson(${lid})" class="${st.isPassed ? 'cs-btn-outline' : 'cs-btn-primary'} px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer">${IS_TEACHER ? 'Vào dạy ngay →' : (st.isPassed ? 'Ôn lại →' : 'Vào học ngay →')}</button>`
                                            : `<span class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold cs-muted whitespace-nowrap shrink-0" style="background:var(--cs-surface-2);border:1px dashed var(--cs-border-strong);">🔒 Khóa</span><button type="button" data-enroll-course="Lập trình Scratch 3.0" data-enroll-title="${escapeHtmlScratch(l.title || '')}" onclick="event.stopPropagation(); if(window.openCourseEnrollModal) openCourseEnrollModal(this.dataset.enrollCourse, this.dataset.enrollTitle);" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40 cursor-pointer whitespace-nowrap shrink-0 transition">Đăng ký khóa học</button>`}
                                    </div>
                                </div>
                            `;
                        }).join('')}</div>` : ''}
                    </section>
                `;
            });

            if (!html) {
                html = `<div class="cs-card rounded-2xl p-8 text-center cs-muted text-sm">Không tìm thấy bài học Scratch nào phù hợp với bộ lọc hiện tại.</div>`;
            }
            box.innerHTML = html;
        }

        // Tải tiến trình & điểm Checkpoint
        function loadStudentProgress() {
            let url = `api_scratch_lesson.php?action=get_student_progress&class_id=${CURRENT_CLASS_ID}`;
            if (IS_TEACHER && VIEWING_STUDENT_ID > 0) {
                url += `&student_id=${VIEWING_STUDENT_ID}`;
            }

            fetch(url).then(r => r.json()).then(res => {
                if (res.success) {
                    studentProgress = res.progress || {};
                    unlockedLessons = res.unlocked_lessons || __TSD_hoc_scratch[24];
                    if (res.pass_scores && typeof res.pass_scores === 'object') {
                        passScoresMap = Object.assign({}, passScoresMap, res.pass_scores);
                    }

                    // Cập nhật điểm Checkpoint
                    const cp = res.total_checkpoint || 0;
                    const cpEl = document.getElementById('userTotalCheckpoint');
                    if (cpEl) cpEl.innerText = cp;
                    const mobCp = document.getElementById('mobileCheckpoint');
                    if (mobCp) mobCp.innerText = cp;

                    // Cập nhật tiến trình %
                    const totalL = Object.keys(LESSONS_DATA).length;
                    let completedCount = 0;
                    Object.keys(LESSONS_DATA).map(Number).forEach(lid => {
                        if (getLessonProgressInfo(lid).isPassed) completedCount++;
                    });
                    const pct = totalL > 0 ? Math.round((completedCount / totalL) * 100) : 0;
                    const pBar = document.getElementById('courseProgressBar');
                    const pTxt = document.getElementById('courseProgressText');
                    if (pBar) pBar.style.width = `${pct}%`;
                    if (pTxt) pTxt.innerText = `${completedCount}/${totalL} bài`;

                    // Cập nhật sidebar, stepper & Home summary
                    renderSidebarLessons();
                    renderStepCompletionBars();
                    updateExamButtonState();
                    updateHomeworkQuizUI();
                    updateHomeHeroSummary();
                    renderCourseHomeModules();
                    renderHomeChapterBars();
                }
            }).catch(()=>{});
        }

        function updateSidebarLocks() {
            renderSidebarLessons();
        }

        function updateExamButtonState() {
            const prog = studentProgress[currentLessonId];
            const examScore = prog ? parseFloat(prog.exam_score) : null;
            const hwScore = (prog && prog.homework_exam_score !== null && prog.homework_exam_score !== undefined) ? parseFloat(prog.homework_exam_score) : null;
            const effectiveScore = (examScore !== null && !isNaN(examScore)) ? examScore : (hwScore !== null && !isNaN(hwScore) ? hwScore : null);
            const isPassed = prog && (prog.is_completed || (effectiveScore !== null && effectiveScore >= currentPassScore));

            const statusDisp = document.getElementById('examStatusDisplay');
            const passBadge = document.getElementById('lessonPassStatusBadge');
            const btnReview = document.getElementById('btnReviewExam');
            const txtReview = document.getElementById('reviewExamBtnText');
            const btnStep4 = document.getElementById('btnConfirmCompleteStep4');
            const txtStep4 = document.getElementById('confirmStep4Text');
            const btnStart = document.getElementById('btnStartExam');
            const txtStart = document.getElementById('startExamBtnText');
            const iconStart = document.getElementById('startExamBtnIcon');

            if (passBadge) {
                if (isPassed) passBadge.classList.remove('hidden');
                else passBadge.classList.add('hidden');
            }

            // 1. Trạng thái & Điểm số (Chip Dashboard bo tròn, đẹp mắt)
            if (statusDisp) {
                if (effectiveScore !== null) {
                    statusDisp.innerHTML = `
                        <div class="flex items-center gap-2.5">
                            <div class="w-8 h-8 rounded-lg ${isPassed ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/15 border-rose-500/30 text-rose-400'} border flex items-center justify-center text-sm shadow-sm shrink-0">
                                ${isPassed ? '🏆' : '📝'}
                            </div>
                            <div>
                                <div class="flex items-center gap-2">
                                    <span class="text-[11px] text-slate-400 font-mono">Điểm bài thi:</span>
                                    <span class="${isPassed ? 'text-emerald-400' : 'text-rose-400'} font-black font-mono text-sm">${effectiveScore}/10đ</span>
                                    <span class="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${isPassed ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35' : 'bg-rose-500/20 text-rose-300 border border-rose-500/35'}">
                                        ${isPassed ? '✓ Đạt yêu cầu' : `Chưa đạt (Cần ≥ ${currentPassScore.toFixed(1)}đ)`}
                                    </span>
                                </div>
                            </div>
                        </div>
                    `;
                } else {
                    statusDisp.innerHTML = `
                        <div class="flex items-center gap-2.5">
                            <div class="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 text-sm shadow-sm shrink-0">
                                📝
                            </div>
                            <div>
                                <span class="text-[11px] text-slate-400 font-mono block">Trạng thái:</span>
                                <span class="text-xs font-bold text-slate-300">Chưa làm bài kiểm tra</span>
                            </div>
                        </div>
                    `;
                }
            }

            // 2. NÚT 1: XEM LẠI BÀI THI (Điều kiện kép: >= 3 lần làm VÀ đạt điểm chuẩn)
            if (btnReview) {
                const examAtt = prog ? (parseInt(prog.exam_attempts || 0, 10) || (effectiveScore !== null ? 1 : 0)) : 0;
                if (IS_TEACHER || (isPassed && examAtt >= 3)) {
                    btnReview.className = "px-3 py-2 rounded-xl backdrop-blur-md bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 hover:text-white font-bold text-xs border border-sky-500/35 shadow-md shadow-sky-950/30 transition-all duration-200 flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0";
                    if (txtReview) txtReview.innerText = IS_TEACHER ? "Xem đề & Đáp án" : "Xem bài thi";
                    btnReview.removeAttribute('disabled');
                } else {
                    btnReview.className = "px-3 py-2 rounded-xl backdrop-blur-md bg-slate-900/40 text-slate-500 font-bold text-xs border border-slate-800/80 opacity-60 cursor-not-allowed transition flex items-center gap-1.5 shrink-0";
                    if (txtReview) txtReview.innerText = isPassed ? `Xem bài thi (${examAtt}/3 lần)` : "Xem bài thi (Khóa)";
                    btnReview.setAttribute('disabled', 'true');
                }
            }

            // 3. NÚT 2: HOÀN THÀNH BÀI HỌC (Glassmorphism Xanh Ngọc - Chỉ 1 dấu checkmark duy nhất)
            if (btnStep4) {
                if (isPassed) {
                    btnStep4.className = "px-3 py-2 rounded-xl backdrop-blur-md bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 hover:text-emerald-200 font-bold text-xs border border-emerald-500/40 shadow-md shadow-emerald-950/30 transition-all duration-200 flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0";
                    if (txtStep4) txtStep4.innerText = "Đã hoàn thành bài";
                } else {
                    btnStep4.className = "px-3 py-2 rounded-xl backdrop-blur-md bg-slate-900/60 hover:bg-emerald-500/15 text-slate-300 hover:text-emerald-300 font-bold text-xs border border-slate-700/60 hover:border-emerald-500/35 shadow-sm transition-all duration-200 flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0";
                    if (txtStep4) txtStep4.innerText = "Hoàn thành bài học";
                }
            }

            // 4. NÚT 3: VÀO LÀM / LÀM LẠI BÀI KIỂM TRA (Glassmorphism Đỏ - Hồng Xuyên thấu hài hòa)
            if (btnStart) {
                if (isPassed) {
                    btnStart.className = "px-3 py-2 rounded-xl backdrop-blur-md bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 hover:text-white font-bold text-xs border border-rose-500/35 shadow-md shadow-rose-950/20 transition-all duration-200 flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0";
                    if (iconStart) iconStart.innerText = "🔄";
                    if (txtStart) txtStart.innerText = "Làm lại bài thi";
                } else {
                    btnStart.className = "px-3 py-2 rounded-xl backdrop-blur-md bg-gradient-to-r from-rose-600/85 via-red-600/85 to-rose-700/85 hover:from-rose-500 hover:to-red-500 text-white font-extrabold text-xs shadow-md shadow-rose-950/40 border border-rose-400/40 active:scale-95 transition-all duration-200 flex items-center gap-1.5 cursor-pointer shrink-0";
                    if (iconStart) iconStart.innerText = "📝";
                    if (txtStart) txtStart.innerText = "Làm bài kiểm tra";
                }
            }
        }

        // Xác nhận hoàn thành 4 phần trên lớp để mở khóa bài tiếp theo
        function confirmCompleteLessonStep4() {
            Swal.fire({
                title: 'Hoàn thành bài học trên lớp?',
                html: `
                    <div class="text-left text-xs text-slate-300 space-y-2">
                        <p class="font-bold text-emerald-400">Các phần nội dung đã hoàn thành:</p>
                        <p>✓ 1. Nội dung kiến thức & Khối lệnh mẫu</p>
                        <p>✓ 2. Bài tập thực hành trên lớp (Mức 1, 2, 3)</p>
                        <p>✓ 3. Kiểm tra trắc nghiệm củng cố kết thúc bài</p>
                        <div class="p-2.5 rounded-lg bg-sky-950/40 border border-sky-500/30 text-sky-200 mt-2">
                            💡 <strong>Lưu ý:</strong> Em chỉ cần hoàn thành các phần trên lớp để mở khóa bài học kế tiếp. <em>Phần 4. Bài tập về nhà</em> là phần tự luyện nâng cao không bắt buộc.
                        </div>
                    </div>
                `,
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: '✓ Xác nhận & Mở khóa bài tiếp theo',
                cancelButtonText: 'Để sau'
            }).then((res) => {
                if (res.isConfirmed) {
                    const fd = new FormData();
                    fd.append('lesson_id', currentLessonId);
                    fd.append('class_id', CURRENT_CLASS_ID);
                    fetch('api_scratch_lesson.php?action=complete_lesson_step4', {
                        method: 'POST',
                        body: fd
                    }).then(r => r.json()).then(resp => {
                        if (resp.success) {
                            Swal.fire({
                                icon: 'success',
                                title: 'ĐÃ MỞ KHÓA THÀNH CÔNG!',
                                text: resp.message,
                                timer: 2000,
                                showConfirmButton: false
                            });
                            loadStudentProgress();
                        } else {
                            Swal.fire('Lỗi', resp.message || 'Không thể mở khóa', 'error');
                        }
                    }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
                }
            });
        }

        function scrollToLessonTop(forceInstant = true) {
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

        // Chọn bài học
        function handleSelectLesson(lessonId) {
            const isUnlocked = lessonId === 1 || unlockedLessons.includes(lessonId) || IS_TEACHER;
            if (!isUnlocked) {
                Swal.fire({
                    icon: 'warning',
                    title: 'BÀI HỌC ĐANG BỊ KHÓA',
                    html: `
                        <div class="text-left text-xs space-y-2">
                            <p class="text-sm">Em cần hoàn thành và đạt bài kiểm tra ở <strong>Bài ${lessonId - 1}</strong> để mở khóa bài học này nhé!</p>
                            <div class="p-2.5 rounded-lg bg-sky-950/40 border border-sky-500/30 text-sky-200">
                                💡 <strong>Quy định:</strong> Bài học được mở tuần tự theo lộ trình học tập khi em đạt điểm bài trước.
                            </div>
                            ${IS_TEACHER ? '<div class="mt-2 text-sky-400 font-bold">👨‍🏫 Thầy/Cô có quyền mở khóa bài học này ngay cho học sinh.</div>' : ''}
                        </div>
                    `,
                    showCancelButton: IS_TEACHER,
                    confirmButtonText: IS_TEACHER ? `🔓 Mở khóa Bài ${lessonId} ngay` : 'Đã hiểu',
                    cancelButtonText: 'Đóng',
                    confirmButtonColor: '#0284c7',
                    background: '#0f172a',
                    color: '#f8fafc'
                }).then((r) => {
                    if (r.isConfirmed && IS_TEACHER) {
                        const fd = new FormData();
                        fd.append('lesson_id', lessonId);
                        fd.append('class_id', CURRENT_CLASS_ID);
                        if (TARGET_STUDENT_ID > 0) fd.append('student_id', TARGET_STUDENT_ID);
                        fetch('api_scratch_lesson.php?action=unlock_lesson', {
                            method: 'POST',
                            body: fd
                        }).then(res => res.json()).then(resp => {
                            if (resp.success) {
                                Swal.fire({
                                    icon: 'success',
                                    title: 'ĐÃ MỞ KHÓA THÀNH CÔNG!',
                                    text: `Bài ${lessonId} đã sẵn sàng để học tập!`,
                                    timer: 1600,
                                    showConfirmButton: false
                                });
                                loadStudentProgress();
                                setTimeout(() => {
                                    handleSelectLesson(lessonId);
                                }, 600);
                            } else {
                                Swal.fire('Lỗi', resp.message || 'Không thể mở khóa', 'error');
                            }
                        }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
                    }
                });
                return;
            }
            if (window.TSGuestTrial && !window.TSGuestTrial.checkAndTrack('scratch', lessonId, '/teenschools-preview/hoc_scratch.html?bai=' + lessonId)) {
                return;
            }
            currentView = 'learn';
            document.getElementById('viewCourseHome')?.classList.add('hidden');
            document.getElementById('viewLearner')?.classList.remove('hidden');
            initLessonView(lessonId);
            loadLessonSettings();
            loadExerciseSubmissions();
            switchLearnerStep(currentStep, true);
        }

        function goToPrevLesson() {
            if (currentLessonId > 1) handleSelectLesson(currentLessonId - 1);
        }

        function goToNextLesson() {
            const maxL = Object.keys(LESSONS_DATA).length;
            if (currentLessonId < maxL) handleSelectLesson(currentLessonId + 1);
        }

        // Biến lưu danh sách câu hỏi phiên làm bài đã xáo trộn phương án
        let currentSessionExamQuestions = [];
        let currentSessionHwQuestions = [];

        // Hàm xáo trộn CẢ thứ tự câu hỏi VÀ thứ tự phương án A/B/C/D cho mỗi lượt làm bài (Fisher-Yates)
        function prepareShuffledExamQuestions(rawQuestions) {
            const list = [...(rawQuestions || [])];
            for (let i = list.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [list[i], list[j]] = [list[j], list[i]];
            }
            return list.map(q => {
                const origOptions = q.options || [];
                const indices = origOptions.map((_, i) => i);
                for (let i = indices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [indices[i], indices[j]] = [indices[j], indices[i]];
                }
                return {
                    ...q,
                    question: String(q.question || '').replace(/^\s*C[aâ]u\s+\d+\s*[:\.\-]\s*/i, ''),
                    shuffledIndices: indices, // Mảng ánh xạ: vị trí hiển thị -> vị trí trong phiên
                    shuffledOptions: indices.map(i => origOptions[i])
                };
            });
        }

        // ========================================================
        // LOGIC LÀM BÀI THI 20 CÂU & CHỐNG GIAN LẬN TOÀN MÀN HÌNH
        // ========================================================
        function startExamSuite() {
            const lid = currentLessonId;
            window.TSExamGate.start({
                course: 'scratch',
                lessonId: lid,
                draftUser: SCRATCH_DRAFT_USER_ID,
                draftId: `scratch_l${lid}`
            }, () => { if (lid === currentLessonId) confirmStartExam(); });
        }

        function confirmStartExam() {
            const lesson = LESSONS_DATA[currentLessonId];
            if (!lesson || !lesson.exam || !lesson.exam.questions) {
                Swal.fire('Thông báo', 'Đề thi của bài học đang được cập nhật!', 'info');
                return;
            }

            Swal.fire({
                title: 'Bắt đầu bài kiểm tra 20 câu?',
                html: `
                    <div class="text-left text-xs space-y-2">
                        <p>• <strong>Số lượng câu hỏi:</strong> 20 câu trắc nghiệm (0.5đ/câu = 10đ).</p>
                        <p>• <strong>Thời gian làm bài:</strong> 15 phút.</p>
                        <p>• <strong>Điều kiện qua bài:</strong> Đạt từ <strong>${currentPassScore.toFixed(1)}/10 điểm</strong> trở lên.</p>
                        <p class="text-amber-300">⚠️ Khi bắt đầu, hệ thống sẽ bật toàn màn hình và khóa phím tắt sao chép. Không được chuyển tab!</p>
                    </div>
                `,
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Bắt đầu làm bài',
                cancelButtonText: 'Hủy bỏ',
                confirmButtonColor: '#ea580c',
                preConfirm: () => {
                    launchExamFullscreen();
                    return true;
                }
            });
        }

        const SCRATCH_DRAFT_USER_ID = __TSD_hoc_scratch[25];
        const SCRATCH_PERM_TOKEN = __TSD_hoc_scratch[26];
        const SCRATCH_CATALOG_REV = '20261206_v2';
        function saveScratchExamDraft() {
            if (!isExamActive || !window.TSQuizStability) return;
            window.TSQuizStability.saveDraft(SCRATCH_DRAFT_USER_ID, `scratch_l${currentLessonId}`, {
                lessonId: currentLessonId,
                permToken: SCRATCH_PERM_TOKEN,
                catalogRev: SCRATCH_CATALOG_REV,
                questions: currentSessionExamQuestions,
                answers: examUserAnswers,
                secondsLeft: examSecondsRemaining
            });
        }

        function launchExamFullscreen() {
            // Tự động bật toàn màn hình ĐỒNG BỘ ngay khi bấm vào làm bài
            try {
                const el = document.documentElement;
                const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
                if (rfs && !document.fullscreenElement) {
                    const p = rfs.call(el);
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                }
            } catch (e) {}
            isExamActive = true;
            isSubmittingExam = false;
            examViolationsCount = 0;

            const lesson = LESSONS_DATA[currentLessonId];
            const savedDraft = window.TSQuizStability ? window.TSQuizStability.loadDraft(SCRATCH_DRAFT_USER_ID, `scratch_l${currentLessonId}`) : null;
            if (savedDraft && savedDraft.lessonId === currentLessonId && savedDraft.permToken === SCRATCH_PERM_TOKEN && savedDraft.catalogRev === SCRATCH_CATALOG_REV && Array.isArray(savedDraft.questions) && savedDraft.questions.length > 0) {
                currentSessionExamQuestions = savedDraft.questions;
                examUserAnswers = savedDraft.answers || {};
                examSecondsRemaining = (typeof savedDraft.secondsLeft === 'number' && savedDraft.secondsLeft > 10) ? savedDraft.secondsLeft : (15 * 60);
            } else {
                if (savedDraft && window.TSQuizStability) {
                    window.TSQuizStability.clearDraft(SCRATCH_DRAFT_USER_ID, `scratch_l${currentLessonId}`);
                }
                examUserAnswers = {};
                examSecondsRemaining = 15 * 60;
                // XÁO TRỘN CẢ CÂU HỎI & ĐÁP ÁN ĐỘNG CHO LƯỢT THI NÀY
                currentSessionExamQuestions = prepareShuffledExamQuestions(lesson?.exam?.questions || []);
            }
            if (window.TSQuizStability) window.TSQuizStability.setExamActive(true);
            saveScratchExamDraft();

            const modal = document.getElementById('antiCheatExamModal');
            modal.classList.remove('hidden'); triggerScratchBlocksRender();

            // Bật Toàn màn hình & Khóa phím hệ thống thống nhất (Tôn trọng công tắc Bật/Tắt của Giáo viên)
            if (window.TeenSchoolsExamLock) {
                window.TeenSchoolsExamLock.activateForCourse({
                    courseKey: 'scratch',
                    lessonId: currentLessonId,
                    classId: CURRENT_CLASS_ID,
                    onViolation: (cnt) => {
                        examViolationsCount = cnt;
                        if (typeof tabSwitchCount !== 'undefined') tabSwitchCount = cnt;
                        const countBadge = document.getElementById('tabViolationWarningBadge');
                        const countSpan = document.getElementById('tabViolationCount');
                        if (countBadge && countSpan) {
                            countBadge.classList.remove('hidden');
                            countSpan.innerText = cnt;
                        }
                    },
                    onRequestSubmit: () => confirmSubmitExam()
                });
            } else {
                try {
                    if (document.documentElement.requestFullscreen) {
                        document.documentElement.requestFullscreen().catch(()=>{});
                    }
                } catch(e) {}
            }

            renderExamQuestions();

            // Khởi động đồng hồ đếm ngược
            startExamTimer();
        }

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

        function scrollCardInBox(container, card) {
            if (!card) return;
            if (container) {
                const cRect = container.getBoundingClientRect();
                const eRect = card.getBoundingClientRect();
                const top = container.scrollTop + (eRect.top - cRect.top) - Math.max(24, (cRect.height - eRect.height) / 3);
                container.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
            } else {
                card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }

        function scrollToExamQuestion(type, id) {
            const card = document.getElementById(`exam-card-${type}-${id}`);
            if (card) {
                scrollCardInBox(document.getElementById('examQuestionsScrollContainer'), card);
                card.classList.remove('ring-2', 'ring-orange-400');
                card.classList.add('ring-2', 'ring-orange-400');
                setTimeout(() => card.classList.remove('ring-2', 'ring-orange-400'), 1600);
            }
            if (window.innerWidth < 1024) {
                toggleExamSheetSidebar(false);
            }
        }

        function scrollToReviewQuestion(type, id) {
            const card = document.getElementById(`review-card-${type}-${id}`);
            if (card) {
                scrollCardInBox(card.closest('.overflow-y-auto'), card);
                card.classList.remove('ring-2', 'ring-orange-400');
                card.classList.add('ring-2', 'ring-orange-400');
                setTimeout(() => card.classList.remove('ring-2', 'ring-orange-400'), 2000);
            }
            if (window.innerWidth < 1024) {
                toggleReviewSheetSidebar(false);
            }
        }

        function updateExamPaletteStatus() {
            const lesson = LESSONS_DATA[currentLessonId];
            if (!lesson || !lesson.exam) return;
            const questions = (currentSessionExamQuestions && currentSessionExamQuestions.length)
                ? currentSessionExamQuestions
                : (lesson.exam.questions || []);
            let answeredCount = 0;

            questions.forEach(q => {
                const chosenOrigIdx = examUserAnswers[q.id];
                const isAnswered = (chosenOrigIdx !== undefined && chosenOrigIdx !== null);
                if (isAnswered) answeredCount++;

                const card = document.getElementById(`sheet-card-mcq-${q.id}`);
                const dot = document.getElementById(`sheet-dot-mcq-${q.id}`);
                const chk = document.getElementById(`sheet-check-mcq-${q.id}`);
                if (dot) {
                    dot.className = isAnswered
                        ? 'w-2 h-2 rounded-full bg-emerald-400 shrink-0'
                        : 'w-2 h-2 rounded-full bg-slate-600 shrink-0';
                }
                if (chk) chk.classList.toggle('hidden', !isAnswered);
                if (card) {
                    card.classList.toggle('border-emerald-500/40', isAnswered);
                    card.classList.toggle('border-slate-800', !isAnswered);
                }

                // Sync OMR A/B/C/D buttons
                document.querySelectorAll(`[data-sheet-mcq-q="${q.id}"]`).forEach(b => {
                    const bOrig = parseInt(b.getAttribute('data-orig-idx'), 10);
                    const active = isAnswered && bOrig === parseInt(chosenOrigIdx, 10);
                    b.className = active
                        ? 'w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-emerald-500 text-slate-950 border border-emerald-400 font-mono text-xs font-black transition cursor-pointer shadow-sm shadow-emerald-500/30'
                        : 'w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 hover:border-orange-400 font-mono text-xs font-bold transition cursor-pointer';
                });

                // Sync inline question radios + highlight left option card
                document.querySelectorAll(`input[name="exam_q_${q.id}"]`).forEach(inp => {
                    const shouldCheck = isAnswered && parseInt(inp.value, 10) === parseInt(chosenOrigIdx, 10);
                    if (inp.checked !== shouldCheck) inp.checked = shouldCheck;
                    const lbl = inp.closest('label');
                    if (lbl) lbl.classList.toggle('ts-opt-selected', shouldCheck);
                });
            });

            const cntEl = document.getElementById('sheetAnsweredCount');
            if (cntEl) cntEl.textContent = answeredCount;
        }

        function renderExamQuestions() {
            const container = document.getElementById('examQuestionsListContainer');
            const lesson = LESSONS_DATA[currentLessonId];
            if (!currentSessionExamQuestions || currentSessionExamQuestions.length === 0) {
                currentSessionExamQuestions = prepareShuffledExamQuestions(lesson?.exam?.questions || []);
            }
            const questions = currentSessionExamQuestions;

            let html = '';
            questions.forEach((q, idx) => {
                const blockCode = q.block_code || '';
                const formattedBlock = blockCode ? formatScratchBlocksText(blockCode) : '';
                const displayOptions = q.shuffledOptions || q.options || [];

                html += `
                    <div id="exam-card-mcq-${q.id}" class="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3.5 shadow-lg exam-q-card transition duration-200">
                        <div class="flex items-start justify-between gap-3">
                            <span class="px-2.5 py-1 rounded-lg bg-orange-500/20 text-orange-300 font-mono text-xs font-bold border border-orange-500/30">
                                Câu ${idx + 1} / 20
                            </span>
                            <span class="text-xs text-orange-400 font-mono font-bold">0,5 điểm</span>
                        </div>

                        <p class="text-sm font-semibold text-white leading-relaxed">
                            ${q.question}
                        </p>

                        ${q.block_svg ? `
                            <div class="my-2.5 overflow-x-auto w-full">
                                ${q.block_svg}
                            </div>
                        ` : (formattedBlock ? `
                            <div class="my-2.5 overflow-x-auto">
                                <div class="scratch-block-display p-2 bg-slate-950/80 rounded-xl inline-block border border-slate-800">
                                    ${renderQuestionBlockSvgClient(formattedBlock)}
                                </div>
                            </div>
                        ` : (q.block_html ? `
                            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-start my-2">
                                ${q.block_html}
                            </div>
                        ` : ''))}

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                            ${displayOptions.map((opt, optDisplayIdx) => {
                                const origIdx = q.shuffledIndices ? q.shuffledIndices[optDisplayIdx] : optDisplayIdx;
                                return `
                                    <label class="flex items-center gap-3 p-3 rounded-xl bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 cursor-pointer transition select-none group">
                                        <input type="radio" 
                                               name="exam_q_${q.id}" 
                                               value="${origIdx}" 
                                               onchange="handleSelectExamAnswer(${q.id}, ${origIdx})"
                                               class="w-4 h-4 text-orange-500 bg-slate-900 border-slate-700 focus:ring-orange-500">
                                        <span class="text-xs text-slate-200 group-hover:text-white leading-normal">
                                            <strong class="text-orange-400 mr-1 font-mono">${String.fromCharCode(65 + optDisplayIdx)}.</strong> ${opt}
                                        </span>
                                    </label>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            });
            container.innerHTML = html;

            // Render Phiếu trả lời trắc nghiệm 2 chiều (OMR) chuẩn Module Exams
            const pal = document.getElementById('sheetPaletteContainer') || document.getElementById('sheetPaletteMcq');
            if (pal) {
                pal.innerHTML = `<div class="px-2.5 py-1 mt-0.5 mb-1.5 bg-slate-900 border rounded text-[11px] font-bold text-orange-300 uppercase tracking-wide">Trắc nghiệm (1 – ${questions.length})</div>` +
                questions.map((q, idx) => {
                    const displayOptions = q.shuffledOptions || q.options || [];
                    const btns = displayOptions.map((_, optDisplayIdx) => {
                        const origIdx = q.shuffledIndices ? q.shuffledIndices[optDisplayIdx] : optDisplayIdx;
                        const letter = String.fromCharCode(65 + optDisplayIdx);
                        return `<button type="button" data-sheet-mcq-q="${q.id}" data-orig-idx="${origIdx}" onclick="handleSelectExamAnswer(${q.id}, ${origIdx}, true); event.stopPropagation();" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 hover:border-orange-400 font-mono text-xs font-bold transition cursor-pointer">${letter}</button>`;
                    }).join('');
                    return `
                        <div id="sheet-card-mcq-${q.id}" onclick="scrollToExamQuestion('mcq', ${q.id})"
                            class="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-600 transition cursor-pointer flex items-center justify-between gap-1.5">
                            <div class="flex items-center gap-1.5 shrink-0">
                                <span id="sheet-dot-mcq-${q.id}" class="w-2 h-2 rounded-full bg-slate-600 shrink-0"></span>
                                <span class="text-xs font-bold text-slate-200 font-mono">Câu ${idx + 1}</span>
                                <span id="sheet-check-mcq-${q.id}" class="hidden text-emerald-400 text-xs font-bold">✓</span>
                            </div>
                            <div class="flex items-center gap-1 shrink-0" onclick="event.stopPropagation()">
                                ${btns}
                            </div>
                        </div>`;
                }).join('');
            }
            updateExamPaletteStatus();
            triggerScratchBlocksRender();
        }

        function handleSelectExamAnswer(questionId, optionIdx, isFromSheet = false) {
            examUserAnswers[questionId] = optionIdx;
            updateExamPaletteStatus();
            saveScratchExamDraft();
            if (isFromSheet) {
                scrollToExamQuestion('mcq', questionId);
            } else {
                const sheetCard = document.getElementById(`sheet-card-mcq-${questionId}`);
                if (sheetCard) sheetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }

        function startExamTimer() {
            clearInterval(examTimerInterval);
            updateTimerDisplay();

            examTimerInterval = setInterval(() => {
                examSecondsRemaining--;
                updateTimerDisplay();

                if (examSecondsRemaining <= 0) {
                    clearInterval(examTimerInterval);
                    Swal.fire({
                        icon: 'info',
                        title: 'Hết giờ làm bài!',
                        text: 'Hệ thống đang tiến hành thu bài và chấm điểm tự động.',
                        timer: 2000,
                        showConfirmButton: false
                    }).then(() => executeSubmitExam());
                }
            }, 1000);
        }

        function updateTimerDisplay() {
            const m = Math.floor(examSecondsRemaining / 60);
            const s = examSecondsRemaining % 60;
            const disp = document.getElementById('examTimerDisplay');
            if (disp) {
                disp.innerText = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                if (examSecondsRemaining <= 120) {
                    disp.classList.add('text-rose-400', 'animate-pulse');
                }
            }
        }

        function syncCheckedExamAnswersFromDom() {
            const container = document.getElementById('examQuestionsListContainer');
            if (!container) return;
            container.querySelectorAll('input[type="radio"][name^="exam_q_"]:checked').forEach(inp => {
                const qidMatch = String(inp.name || '').match(/^exam_q_(\d+)$/);
                if (qidMatch) {
                    const qid = parseInt(qidMatch[1], 10);
                    const val = parseInt(inp.value, 10);
                    if (!Number.isNaN(qid) && !Number.isNaN(val) && (examUserAnswers[qid] === undefined || examUserAnswers[qid] === null)) {
                        examUserAnswers[qid] = val;
                    }
                }
            });
        }

        function setExamSubmitButtonsBusy(busy) {
            ['btnSubmitExamTop', 'btnSubmitExamBottom'].forEach(id => {
                const b = document.getElementById(id);
                if (!b) return;
                b.disabled = !!busy;
                b.classList.toggle('opacity-60', !!busy);
                b.classList.toggle('pointer-events-none', !!busy);
            });
        }

        function confirmSubmitExam() {
            if (isSubmittingExam) return;
            syncCheckedExamAnswersFromDom();
            const lesson = LESSONS_DATA[currentLessonId];
            const totalQ = (currentSessionExamQuestions && currentSessionExamQuestions.length)
                ? currentSessionExamQuestions.length
                : (lesson?.exam?.questions || []).length;
            const answeredCount = Object.values(examUserAnswers).filter(v => v !== undefined && v !== null && v !== '').length;

            Swal.fire({
                title: 'Xác nhận nộp bài thi?',
                text: `Em đã trả lời ${answeredCount}/${totalQ} câu hỏi. Em có chắc chắn muốn nộp bài?`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Nộp bài ngay',
                cancelButtonText: 'Tiếp tục làm bài',
                confirmButtonColor: '#10b981'
            }).then(r => {
                if (r.isConfirmed) executeSubmitExam();
            });
        }

        // Gửi bài lên máy chủ để chấm điểm chuẩn xác 100% ở phía server
        function executeSubmitExam() {
            if (isSubmittingExam) return;
            isSubmittingExam = true;
            setExamSubmitButtonsBusy(true);
            clearInterval(examTimerInterval);
            isExamActive = false;

            syncCheckedExamAnswersFromDom();
            const submittedAnswersSnapshot = { ...examUserAnswers };
            const tabSwitchesVal = (typeof examViolationsCount !== 'undefined' && !Number.isNaN(Number(examViolationsCount)))
                ? Number(examViolationsCount)
                : 0;

            const examSm = {
                qOrder: (currentSessionExamQuestions || []).map(q => q.id),
                optOrder: Object.fromEntries((currentSessionExamQuestions || []).map(q => [String(q.id), q.shuffledIndices || (q.options || []).map((_, i) => i)]))
            };
            const formData = new FormData();
            formData.append('lesson_id', currentLessonId);
            formData.append('class_id', CURRENT_CLASS_ID);
            formData.append('answers_json', JSON.stringify(submittedAnswersSnapshot));
            formData.append('shuffle_map_json', JSON.stringify(examSm));
            formData.append('exam_attempt', window.TSExamGate.attempt('scratch', currentLessonId));
            formData.append('time_spent', Math.max(0, 15 * 60 - examSecondsRemaining));
            formData.append('tab_switches', tabSwitchesVal);

            Swal.fire({
                title: 'Đang nộp bài & chấm điểm...',
                text: 'Vui lòng chờ trong giây lát.',
                allowOutsideClick: false,
                allowEscapeKey: false,
                showConfirmButton: false,
                didOpen: () => {
                    try { Swal.showLoading(); } catch (e) {}
                }
            });

            fetch('api_scratch_lesson.php?action=submit_exam', {
                method: 'POST',
                body: formData
            }).then(async (r) => {
                const rawText = await r.text();
                let res = null;
                try {
                    res = JSON.parse(rawText);
                } catch (eJson) {
                    const firstBrace = rawText.indexOf('{');
                    const lastBrace = rawText.lastIndexOf('}');
                    if (firstBrace !== -1 && lastBrace > firstBrace) {
                        res = JSON.parse(rawText.slice(firstBrace, lastBrace + 1));
                    } else {
                        throw new Error('Máy chủ phản hồi dữ liệu không hợp lệ (HTTP ' + r.status + ')');
                    }
                }
                if (!r.ok && (!res || !res.message)) {
                    throw new Error('Lỗi máy chủ HTTP ' + r.status);
                }
                return res;
            }).then(res => {
                isSubmittingExam = false;
                setExamSubmitButtonsBusy(false);

                if (res && res.success) {
                    // Chỉ xóa bản nháp & đáp án phiên sau khi máy chủ xác nhận lưu bài thành công
                    if (window.TSQuizStability) {
                        window.TSQuizStability.clearDraft(SCRATCH_DRAFT_USER_ID, `scratch_l${currentLessonId}`);
                        window.TSQuizStability.setExamActive(false);
                    }
                    currentSessionExamQuestions = [];
                    examUserAnswers = {};

                    // Mở khóa phím & thoát toàn màn hình
                    if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') {
                        window.TeenSchoolsExamLock.deactivate(true);
                    } else {
                        try {
                            if (document.exitFullscreen) document.exitFullscreen().catch(()=>{});
                        } catch(e) {}
                    }

                    document.getElementById('antiCheatExamModal').classList.add('hidden');

                    const totalScore = parseFloat(res.score || 0);
                    const passReq = parseFloat(res.pass_score || currentPassScore || 7.5);
                    const isPassed = !!res.is_passed;
                    const correctCount = parseInt(res.correct_count ?? 0, 10);
                    const totalQs = parseInt(res.total_questions ?? 20, 10);

                    if (isPassed) {
                        const nextId = currentLessonId + 1;
                        if (!unlockedLessons.includes(nextId)) {
                            unlockedLessons.push(nextId);
                        }
                        updateSidebarLocks();
                    }
                    const rwHtml = (typeof window.tsBuildRewardBannerHtml === 'function')
                        ? window.tsBuildRewardBannerHtml(res.reward_info, { theme: 'dark' })
                        : '';
                    const unlockMsg = res.answer_key_unlocked
                        ? '<p class="text-emerald-400 font-bold">🔓 Hướng dẫn giải đã được mở khóa!</p>'
                        : `<p class="text-amber-400 text-xs">${res.answer_key_unlock?.reason || ('🔒 Cần làm ≥ 3 lần VÀ đạt từ ' + passReq.toFixed(1) + ' điểm trở lên để mở khóa Hướng dẫn giải!')}</p>`;
                    Swal.fire({
                        icon: isPassed ? 'success' : 'warning',
                        title: isPassed ? 'CHÚC MỪNG BẠN ĐÃ QUA BÀI!' : 'CHƯA ĐẠT ĐIỂM MỤC TIÊU',
                        html: `
                            <div class="space-y-2 text-sm">
                                <p>Số câu đúng: <strong>${correctCount} / ${totalQs} câu</strong></p>
                                <p>Điểm thi: <span class="text-xl font-black ${isPassed ? 'text-emerald-500' : 'text-rose-500'}">${totalScore} / 10 Điểm</span></p>
                                <p class="text-xs text-slate-400">Điểm mục tiêu qua bài: <strong>${passReq.toFixed(1)} điểm</strong></p>
                                ${res.saved_to_gradebook ? '<p class="text-xs text-emerald-400 font-bold">✓ Đã đồng bộ điểm vào Sổ điểm lớp học</p>' : ''}
                                ${isPassed ? '<p class="text-amber-400 font-bold">🚩 +10 Điểm Checkpoint &amp; Mở bài tiếp theo!</p>' : '<p class="text-rose-400">🔒 Cần đạt từ ' + passReq.toFixed(1) + ' điểm trở lên để qua bài tiếp theo!</p>'}
                                ${rwHtml}
                                ${unlockMsg}
                            </div>
                        `,
                        confirmButtonText: 'Đóng'
                    });

                    loadStudentProgress();
                } else {
                    isExamActive = true;
                    if (examSecondsRemaining > 0) startExamTimer();
                    Swal.fire('Lỗi', (res && res.message) ? res.message : 'Không thể lưu bài thi. Đáp án của em vẫn được giữ nguyên, hãy thử nộp lại!', 'error');
                }
            }).catch((err) => {
                isSubmittingExam = false;
                setExamSubmitButtonsBusy(false);
                isExamActive = true;
                if (examSecondsRemaining > 0) startExamTimer();
                Swal.fire('Lỗi kết nối', (err && err.message) ? err.message : 'Không thể kết nối máy chủ. Đáp án của em vẫn được giữ nguyên, hãy bấm Nộp bài lại!', 'error');
            });
        }

        // ========================================================
        // XEM LẠI BÀI THI & ĐÁP ÁN CHUẨN
        // ========================================================
        function reviewLastExam() {
            let url = `api_scratch_lesson.php?action=get_exam_submission&lesson_id=${currentLessonId}&class_id=${CURRENT_CLASS_ID}`;
            if (IS_TEACHER && VIEWING_STUDENT_ID > 0) {
                url += `&student_id=${VIEWING_STUDENT_ID}`;
            }

            fetch(url).then(r => r.json()).then(res => {
                if (res.success) {
                    displayReviewModal(res.submission);
                } else {
                    // Nếu là GV và chưa có bài nộp, cho phép xem đề chuẩn
                    if (IS_TEACHER) {
                        displayReviewModal({
                            student_name: 'Đề thi & Đáp án chuẩn (Giáo viên)',
                            score: 10,
                            answers: {}
                        });
                    } else {
                        Swal.fire('Thông báo', res.message || 'Chưa mở khóa xem lại bài thi.', 'info');
                    }
                }
            }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
        }

        function displayReviewModal(sub) {
            const modal = document.getElementById('reviewExamModal');
            const container = document.getElementById('reviewExamQuestionsContainer');
            const studentInfo = document.getElementById('reviewExamStudentInfo');
            const scoreBadge = document.getElementById('reviewModalScoreBadge');
            const counterEl = document.getElementById('reviewSheetCounter');
            const pal = document.getElementById('reviewSheetPaletteMcq');
            const lesson = LESSONS_DATA[currentLessonId];
            const rawQuestions = (Array.isArray(sub.questions) && sub.questions.length) ? sub.questions : (lesson?.exam?.questions || []);
            const sm = sub.shuffle_map || null;
            const orderScratchByIds = (arr, ids) => {
                if (!Array.isArray(ids) || ids.length !== (arr || []).length) return arr || [];
                const mp = {};
                (arr || []).forEach(x => { mp[String(x.id)] = x; });
                const ord = ids.map(id => mp[String(id)]).filter(Boolean);
                return ord.length === arr.length ? ord : arr;
            };
            const questions = orderScratchByIds(rawQuestions, sm?.qOrder);

            const isTeacherView = (sub.student_name && sub.student_name.includes('Giáo viên'));
            if (studentInfo) {
                studentInfo.innerText = `${sub.student_name || 'Học sinh'} • Điểm số: ${sub.score || 0}/10đ`;
            }

            if (scoreBadge) {
                if (isTeacherView) {
                    scoreBadge.className = 'px-3 py-1.5 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-300 font-mono text-xs font-bold flex items-center gap-1.5';
                    scoreBadge.innerHTML = '<span>📖</span> <span>HƯỚNG DẪN GIẢI (GIÁO VIÊN)</span>';
                } else {
                    const reqPass = parseFloat(sub.pass_score || currentPassScore || 7.5);
                    const isPass = (parseFloat(sub.score || 0) >= reqPass);
                    scoreBadge.className = `px-3 py-1.5 rounded-xl ${isPass ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400' : 'bg-rose-500/15 border border-rose-500/30 text-rose-400'} font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5`;
                    scoreBadge.innerHTML = `<span>${isPass ? '🎉' : '⚠️'}</span> <span>${sub.score || 0}/10 Điểm • ${isPass ? 'ĐẠT' : 'CHƯA ĐẠT'}</span>`;
                }
            }

            const userAnswers = sub.answers || {};
            let html = '';
            let correctCount = 0;
            const palBtns = [];

            questions.forEach((q, idx) => {
                const userAns = userAnswers[q.id];
                const isSelected = (userAns !== undefined && userAns !== null);
                const isCorrect = isSelected && parseInt(userAns) === parseInt(q.correct);
                if (isCorrect) correctCount++;

                let btnClass = 'bg-slate-900 border-slate-700/80 text-slate-400';
                if (isTeacherView) {
                    btnClass = 'bg-orange-500/20 border-orange-500/40 text-orange-200 font-bold';
                } else if (isSelected) {
                    btnClass = isCorrect 
                        ? 'bg-emerald-500 text-white font-bold border-emerald-400 shadow-sm shadow-emerald-500/30' 
                        : 'bg-rose-500 text-white font-bold border-rose-400 shadow-sm shadow-rose-500/30';
                }

                palBtns.push(`
                    <button type="button" onclick="scrollToReviewQuestion('mcq', ${q.id})" class="h-9 rounded-lg ${btnClass} border text-xs font-mono transition flex items-center justify-center cursor-pointer">
                        ${idx + 1}
                    </button>
                `);

                html += `
                    <div id="review-card-mcq-${q.id}" class="p-4 sm:p-5 rounded-2xl ${isCorrect ? 'bg-emerald-950/20 border border-emerald-500/40' : (isSelected ? 'bg-rose-950/20 border border-rose-500/40' : 'bg-slate-900/90 border border-slate-800')} space-y-3.5 review-q-card transition duration-200">
                        <div class="flex items-start justify-between gap-3">
                            <span class="px-2.5 py-1 rounded-lg ${isCorrect ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : (isSelected ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700')} font-mono text-xs font-bold border shrink-0">
                                Câu ${idx + 1} / 20
                            </span>
                            <span class="px-2.5 py-1 rounded-lg font-mono font-bold text-xs ${isCorrect ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'} shrink-0">
                                ${isCorrect ? '+0.5đ ✔' : '0đ ✖'}
                            </span>
                        </div>
                        <p class="text-sm font-semibold text-white leading-relaxed">${q.question}</p>
                        ${q.block_svg ? `
                            <div class="my-2 overflow-x-auto w-full">
                                ${q.block_svg}
                            </div>
                        ` : (q.block_code ? `
                            <div class="my-2 overflow-x-auto">
                                <div class="scratch-block-display p-2 bg-slate-950/80 rounded-xl inline-block border border-slate-800">
                                    ${renderQuestionBlockSvgClient(q.block_code)}
                                </div>
                            </div>
                        ` : (q.block_html ? `<div class="p-2 rounded-lg bg-slate-950">${q.block_html}</div>` : ''))}

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm pt-1">
                            ${(() => {
                                const rawOpts = q.options || [];
                                const optOrder = (sm?.optOrder && Array.isArray(sm.optOrder[String(q.id)]) && sm.optOrder[String(q.id)].length === rawOpts.length)
                                    ? sm.optOrder[String(q.id)]
                                    : rawOpts.map((_, oi) => oi);
                                return optOrder.map((origOi, dispOi) => {
                                    const opt = rawOpts[origOi];
                                    const isKey = (origOi === q.correct);
                                    const isChosen = (userAns !== undefined && parseInt(userAns) === origOi);
                                    let cls = 'bg-slate-950/60 border-slate-800 text-slate-400';
                                    if (isKey) cls = 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-bold';
                                    else if (isChosen && !isCorrect) cls = 'bg-rose-500/20 border-rose-500/50 text-rose-200 font-bold';

                                    return `
                                        <div class="p-3 rounded-xl border ${cls} flex items-center gap-2.5">
                                            <span class="w-6 h-6 rounded-lg ${isKey ? 'bg-emerald-500 text-white' : (isChosen ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-400')} font-mono font-bold flex items-center justify-center text-xs shrink-0">${String.fromCharCode(65 + dispOi)}</span>
                                            <span class="flex-1 leading-normal">${opt}</span>
                                            ${isKey ? '<span class="text-xs text-emerald-400 font-bold ml-auto shrink-0">✔ Đáp án đúng</span>' : ''}
                                            ${isChosen && !isKey ? '<span class="text-xs text-rose-400 font-bold ml-auto shrink-0">✖ Đã chọn</span>' : ''}
                                        </div>
                                    `;
                                }).join('');
                            })()}
                        </div>

                        ${q.explanation ? `
                            <div class="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs sm:text-sm text-slate-300 space-y-1">
                                <span class="text-amber-400 font-bold font-mono flex items-center gap-1.5">
                                    <span>💡</span> <span>Lời giải thích:</span>
                                </span>
                                <div class="text-slate-200 leading-relaxed">${q.explanation}</div>
                            </div>
                        ` : ''}
                    </div>
                `;
            });

            if (counterEl) {
                counterEl.textContent = isTeacherView ? '20/20 câu chuẩn' : `${correctCount}/20 câu đúng`;
            }
            if (pal) pal.innerHTML = palBtns.join('');

            container.innerHTML = html;
            modal.classList.remove('hidden');
            triggerScratchBlocksRender();
        }

        function closeReviewExamModal() {
            document.getElementById('reviewExamModal').classList.add('hidden');
        }

        // ========================================================
        // BẢO VỆ CHỐNG GIAN LẬN ĐÃ ĐỒNG BỘ TẬP TRUNG QUA TeenSchoolsExamLock
        // ========================================================
        function teacherUnlockCurrentScratchLesson() {
            if (!IS_TEACHER) return;
            const lid = currentLessonId || 1;
            const fd = new FormData();
            fd.append('lesson_id', lid);
            if (CURRENT_CLASS_ID > 0) fd.append('class_id', CURRENT_CLASS_ID);
            if (typeof TARGET_STUDENT_ID !== 'undefined' && TARGET_STUDENT_ID > 0) fd.append('student_id', TARGET_STUDENT_ID);
            fetch('api_scratch_lesson.php?action=unlock_lesson', { method: 'POST', body: fd })
                .then(r => r.json())
                .then(d => {
                    Swal.fire(d.success ? 'Thành công' : 'Thông báo', d.message || (d.success ? `Đã mở khóa Bài ${lid}!` : 'Vui lòng chọn lớp từ Classroom để mở khóa cho cả lớp.'), d.success ? 'success' : 'info');
                }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ.', 'error'));
        }

        function setupAntiCheatListeners() {
            if (window.TeenSchoolsExamLock) {
                window.TeenSchoolsExamLock.mountTeacherToggle('scratch', { isTeacher: IS_TEACHER, classId: CURRENT_CLASS_ID });
            }
        }

        // ========================================================
        // GIÁO VIÊN: XEM & CHẤM BÀI HỌC SINH
        // ========================================================
        function toggleTeacherSubmissionsPanel() {
            const panel = document.getElementById('teacherSubmissionsPanel');
            if (panel) panel.classList.toggle('hidden');
        }

        function loadTeacherSubmissions() {
            const body = document.getElementById('teacherSubmissionsTableBody');
            if (!body) return;
            body.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">Đang tải danh sách...</td></tr>`;

            fetch(`api_scratch_lesson.php?action=get_teacher_submissions&lesson_id=${currentLessonId}&exercise_idx=${currentExerciseTab}&class_id=${CURRENT_CLASS_ID}`)
                .then(r => r.json())
                .then(res => {
                    if (res.success && res.submissions && res.submissions.length > 0) {
                        body.innerHTML = res.submissions.map(s => `
                            <tr class="hover:bg-slate-900/60">
                                <td class="p-2.5 font-semibold text-white">${s.name || s.username}</td>
                                <td class="p-2.5">
                                    <span class="px-2 py-0.5 rounded text-[10px] font-mono ${s.status === 'graded' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}">
                                        ${s.status === 'graded' ? 'Đã chấm' : 'Chưa chấm'}
                                    </span>
                                </td>
                                <td class="p-2.5 text-slate-400 font-mono text-[11px]">${s.submitted_at || ''}</td>
                                <td class="p-2.5 font-bold font-mono text-amber-300">${s.score !== null ? `${s.score}đ` : '--'}</td>
                                <td class="p-2.5">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <button onclick='openTeacherGradeModal(${JSON.stringify(s)})' class="px-2.5 py-1 rounded bg-orange-600 hover:bg-orange-500 text-white font-bold text-[11px] transition">
                                            Chấm bài
                                        </button>
                                        ${(s.code_content && s.code_content.includes('.sb3')) ? `
                                            <a href="/teenschools-preview/scratch.html?load_submission=1&lesson=${s.lesson_id}&ex=${s.exercise_idx}&student_id=${s.user_id}" target="_blank" class="px-2 py-1 rounded bg-cyan-700 hover:bg-cyan-600 text-white font-bold text-[11px] transition flex items-center gap-1" title="Mở trực tiếp bài làm của học sinh trong Scratch IDE để xem khối lệnh và chạy thử">
                                                <span>Mở IDE</span>
                                            </a>
                                        ` : ''}
                                    </div>
                                </td>
                            </tr>
                        `).join('');
                    } else {
                        body.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">Chưa có bài nộp nào cho bài tập này.</td></tr>`;
                    }
                }).catch(() => {
                    body.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-rose-500">Lỗi nạp dữ liệu bài nộp.</td></tr>`;
                });
        }

        function openTeacherGradeModal(sub) {
            Swal.fire({
                title: `Chấm bài: ${sub.name || 'Học sinh'}`,
                html: `
                    <div class="text-left text-xs space-y-2">
                        <label class="block text-slate-400">Nội dung bài làm của học sinh:</label>
                        <div class="p-2.5 rounded bg-slate-900 border border-slate-800 font-mono text-[11px] text-orange-200 whitespace-pre-wrap max-h-40 overflow-y-auto">
                            ${sub.code_content || '(Trống)'}
                        </div>
                        ${(sub.code_content && sub.code_content.includes('.sb3')) ? `
                            <div class="pt-1">
                                <a href="/teenschools-preview/scratch.html?load_submission=1&lesson=${sub.lesson_id}&ex=${sub.exercise_idx}&student_id=${sub.user_id}" target="_blank" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow">
                                    <span>Mở xem trực tiếp bài làm trên Scratch IDE</span>
                                </a>
                            </div>
                        ` : ''}
                        <div class="pt-2">
                            <label class="block text-slate-300 font-bold mb-1">Điểm số (Thang 10):</label>
                            <input id="swalGradeScore" type="number" min="0" max="10" step="0.5" value="${sub.score || 10}" class="w-full bg-slate-900 border border-slate-700 text-white p-2 rounded text-xs">
                        </div>
                        <div class="pt-1">
                            <label class="block text-slate-300 font-bold mb-1">Nhận xét của Thầy/Cô:</label>
                            <textarea id="swalGradeFeedback" rows="3" class="w-full bg-slate-900 border border-slate-700 text-white p-2 rounded text-xs" placeholder="Ghi nhận xét...">${sub.teacher_feedback || ''}</textarea>
                        </div>
                    </div>
                `,
                showCancelButton: true,
                confirmButtonText: 'Lưu điểm & Nhận xét',
                cancelButtonText: 'Đóng',
                preConfirm: () => {
                    const score = document.getElementById('swalGradeScore').value;
                    const feedback = document.getElementById('swalGradeFeedback').value;
                    return { score, feedback };
                }
            }).then(r => {
                if (r.isConfirmed && r.value) {
                    const fd = new FormData();
                    fd.append('submission_id', sub.id);
                    fd.append('score', r.value.score);
                    fd.append('feedback', r.value.feedback);

                    fetch('api_scratch_lesson.php?action=grade_submission', {
                        method: 'POST',
                        body: fd
                    }).then(res => res.json()).then(resp => {
                        if (resp.success) {
                            Swal.fire('Thành công', 'Đã lưu điểm và nhận xét thành công!', 'success');
                            loadTeacherSubmissions();
                        }
                    });
                }
            });
        }

        // Giáo viên chọn xem bài của học sinh cụ thể
        function handleChangeViewingStudent(studentId) {
            VIEWING_STUDENT_ID = parseInt(studentId) || 0;
            loadStudentProgress();
            loadExerciseSubmissions();
            updateExamButtonState();
        }

        // ========================================================
        // GIÁO VIÊN SỬA NỘI DUNG MÃ NGUỒN MINH HỌA (MỤC 2.1)
        // ========================================================
        let currentTeacherSampleTab = 1; // 1: Bài mẫu 1 (key 201), 2: Bài mẫu 2 (key 202)

        function openTeacherEditSamplesModal(sampleIdx = 1) {
            currentTeacherSampleTab = sampleIdx;
            selectTeacherSampleTab(sampleIdx);
            const modal = document.getElementById('teacherEditSamplesModal');
            if (modal) modal.classList.remove('hidden');
        }

        function closeTeacherEditSamplesModal() {
            const modal = document.getElementById('teacherEditSamplesModal');
            if (modal) modal.classList.add('hidden');
        }

        function selectTeacherSampleTab(tabIdx) {
            currentTeacherSampleTab = tabIdx;
            const lesson = LESSONS_DATA[currentLessonId];
            const defaultSample = lesson?.practice?.code_samples?.[tabIdx - 1] || {};
            const sampleKey = 200 + tabIdx;
            const custom = teacherCustomExercises[sampleKey] || teacherCustomExercises[String(sampleKey)] || null;

            // Cập nhật tab active
            const btn1 = document.getElementById('btnTeacherSampleTab_1');
            const btn2 = document.getElementById('btnTeacherSampleTab_2');
            if (btn1 && btn2) {
                if (tabIdx === 1) {
                    btn1.className = "px-3 py-1 rounded-lg text-xs font-bold transition bg-amber-600 text-white shadow-sm";
                    btn2.className = "px-3 py-1 rounded-lg text-xs font-bold transition text-slate-400 hover:text-white hover:bg-slate-800";
                } else {
                    btn2.className = "px-3 py-1 rounded-lg text-xs font-bold transition bg-amber-600 text-white shadow-sm";
                    btn1.className = "px-3 py-1 rounded-lg text-xs font-bold transition text-slate-400 hover:text-white hover:bg-slate-800";
                }
            }

            const badge = document.getElementById('teacherEditSampleTabBadge');
            if (badge) badge.innerText = `Bài mẫu ${tabIdx}`;

            const titleInput = document.getElementById('teacherEditSampleTitleInput');
            const descInput = document.getElementById('teacherEditSampleDescInput');
            const outputInput = document.getElementById('teacherEditSampleOutputInput');

            if (titleInput) titleInput.value = (custom && custom.title) ? custom.title : (defaultSample.title || '');
            if (descInput) descInput.value = (custom && custom.task) ? custom.task : (defaultSample.description || '');
            if (outputInput) outputInput.value = (custom && custom.hint) ? custom.hint : (defaultSample.output || '');
        }

        function handleSaveTeacherSample() {
            const title = document.getElementById('teacherEditSampleTitleInput').value.trim();
            const desc = document.getElementById('teacherEditSampleDescInput').value.trim();
            const output = document.getElementById('teacherEditSampleOutputInput').value.trim();

            if (!title) {
                Swal.fire('Cảnh báo', 'Vui lòng nhập tiêu đề bài mẫu!', 'warning');
                return;
            }

            const sampleKey = 200 + currentTeacherSampleTab;
            const fd = new FormData();
            fd.append('lesson_id', currentLessonId);
            fd.append('class_id', CURRENT_CLASS_ID);
            fd.append('exercise_idx', sampleKey);
            fd.append('title', title);
            fd.append('task', desc);
            fd.append('hint', output);

            fetch('api_scratch_lesson.php?action=update_exercise_custom', {
                method: 'POST',
                body: fd
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    Swal.fire('Thành công', `Đã lưu nội dung Bài mẫu ${currentTeacherSampleTab}!`, 'success');
                    teacherCustomExercises = res.all_exercises || {};
                    const lesson = LESSONS_DATA[currentLessonId];
                    renderPracticeSamples(lesson?.practice?.code_samples || []);
                    closeTeacherEditSamplesModal();
                } else {
                    Swal.fire('Lỗi', res.message || 'Không thể lưu nội dung', 'error');
                }
            }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
        }

        function handleResetTeacherSample() {
            Swal.fire({
                title: `Khôi phục Bài mẫu ${currentTeacherSampleTab} mặc định?`,
                text: 'Nội dung sẽ trở về mặc định theo sách giáo khoa.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Khôi phục',
                cancelButtonText: 'Hủy'
            }).then(res => {
                if (res.isConfirmed) {
                    const sampleKey = 200 + currentTeacherSampleTab;
                    const fd = new FormData();
                    fd.append('lesson_id', currentLessonId);
                    fd.append('class_id', CURRENT_CLASS_ID);
                    fd.append('exercise_idx', sampleKey);

                    fetch('api_scratch_lesson.php?action=reset_exercise_custom', {
                        method: 'POST',
                        body: fd
                    }).then(r => r.json()).then(rData => {
                        if (rData.success) {
                            Swal.fire('Đã khôi phục', 'Bài mẫu đã trở về nội dung mặc định.', 'success');
                            teacherCustomExercises = rData.all_exercises || {};
                            const lesson = LESSONS_DATA[currentLessonId];
                            renderPracticeSamples(lesson?.practice?.code_samples || []);
                            closeTeacherEditSamplesModal();
                        } else {
                            Swal.fire('Lỗi', rData.message || 'Không thể khôi phục', 'error');
                        }
                    });
                }
            });
        }

        // ========================================================
        // GIÁO VIÊN SỬA TRỰC TIẾP NỘI DUNG BÀI HỌC (PHẦN 1 LÝ THUYẾT)
        // ========================================================
        function escapeHtmlTheory(str) {
            return (str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }

        function openTeacherEditTheoryModal() {
            const modal = document.getElementById('teacherEditTheoryModal');
            if (!modal) return;

            const badge = document.getElementById('teacherEditTheoryLessonBadge');
            if (badge) badge.innerText = `Bài ${currentLessonId}`;

            // Lấy danh sách mục lý thuyết hiện tại của bài học
            const lesson = LESSONS_DATA[currentLessonId];
            let currentSections = [];

            if (teacherCustomTheory) {
                try {
                    const parsed = JSON.parse(teacherCustomTheory);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        currentSections = parsed;
                    }
                } catch(e) {}
            }

            if (!currentSections.length) {
                currentSections = (lesson && lesson.theory_sections && lesson.theory_sections.length)
                    ? JSON.parse(JSON.stringify(lesson.theory_sections))
                    : [{ title: '1. Nội dung kiến thức', content: '' }];
            }

            renderTeacherTheoryFormRows(currentSections);
            modal.classList.remove('hidden');
        }

        function closeTeacherEditTheoryModal() {
            const modal = document.getElementById('teacherEditTheoryModal');
            if (modal) modal.classList.add('hidden');
        }

        function renderTeacherTheoryFormRows(sections) {
            const container = document.getElementById('teacherTheorySectionsFormList');
            if (!container) return;

            let html = '';
            sections.forEach((sec, idx) => {
                html += `
                    <div class="theory-section-row p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3 relative group">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-bold text-amber-300 font-mono">Mục ${idx + 1}</span>
                            ${sections.length > 1 ? `
                                <button type="button" onclick="removeTeacherTheorySectionRow(${idx})" class="text-rose-400 hover:text-rose-300 text-xs font-mono font-bold transition flex items-center gap-1 cursor-pointer">
                                    <span></span> <span>Xóa mục</span>
                                </button>
                            ` : ''}
                        </div>
                        <div>
                            <label class="block text-slate-300 font-bold mb-1 text-[11px]">
                                📌 Tiêu đề mục ${idx + 1}:
                            </label>
                            <input type="text" class="theory-sec-title-input w-full bg-slate-900 text-slate-100 p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-amber-500 font-semibold text-xs transition" value="${escapeHtmlTheory(sec.title || '')}" placeholder="Ví dụ: 1. Giao diện phần mềm Scratch 3.0...">
                        </div>
                        <div>
                            <label class="block text-slate-300 font-bold mb-1 text-[11px]">
                                📋 Nội dung kiến thức (sửa trực tiếp trên đây):
                            </label>
                            <textarea rows="6" class="theory-sec-content-input w-full bg-slate-900 text-slate-100 p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-amber-500 text-xs leading-relaxed transition font-sans" placeholder="Nhập nội dung kiến thức bài học...">${escapeHtmlTheory(sec.content || '')}</textarea>
                        </div>
                    </div>
                `;
            });
            container.innerHTML = html;
        }

        function collectTeacherTheoryFormValues() {
            const titleInputs = document.querySelectorAll('.theory-sec-title-input');
            const contentInputs = document.querySelectorAll('.theory-sec-content-input');
            const sections = [];
            titleInputs.forEach((tInput, i) => {
                const titleVal = tInput.value.trim();
                const contentVal = contentInputs[i] ? contentInputs[i].value.trim() : '';
                sections.push({
                    title: titleVal || `Mục ${i + 1}`,
                    content: contentVal
                });
            });
            return sections;
        }

        function addTeacherTheorySectionRow() {
            const sections = collectTeacherTheoryFormValues();
            sections.push({
                title: `${sections.length + 1}. Tiêu đề mục mới`,
                content: ''
            });
            renderTeacherTheoryFormRows(sections);
        }

        function removeTeacherTheorySectionRow(idx) {
            const sections = collectTeacherTheoryFormValues();
            if (sections.length > 1) {
                sections.splice(idx, 1);
                renderTeacherTheoryFormRows(sections);
            }
        }

        function saveTeacherCustomTheory() {
            const sections = collectTeacherTheoryFormValues();
            const validSections = sections.filter(s => s.title.trim() !== '' || s.content.trim() !== '');

            if (!validSections.length) {
                Swal.fire('Cảnh báo', 'Vui lòng nhập ít nhất một mục nội dung bài học!', 'warning');
                return;
            }

            const jsonTheory = JSON.stringify(validSections);
            const fd = new FormData();
            fd.append('lesson_id', currentLessonId);
            fd.append('class_id', CURRENT_CLASS_ID);
            fd.append('teacher_custom_theory', jsonTheory);

            fetch('api_scratch_lesson.php?action=update_lesson_settings', {
                method: 'POST',
                body: fd
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Đã lưu nội dung!',
                        text: 'Nội dung kiến thức bài học đã được cập nhật thành công.',
                        timer: 1600,
                        showConfirmButton: false
                    });
                    teacherCustomTheory = jsonTheory;
                    if (LESSONS_DATA[currentLessonId]) {
                        LESSONS_DATA[currentLessonId].theory_sections = validSections;
                    }
                    renderTheorySections(validSections);
                    closeTeacherEditTheoryModal();
                } else {
                    Swal.fire('Lỗi', res.message || 'Không thể lưu nội dung', 'error');
                }
            }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
        }

        function resetTeacherCustomTheory() {
            Swal.fire({
                title: 'Khôi phục nội dung mặc định?',
                text: 'Bài học sẽ trở về nội dung chuẩn theo Sách Giáo Khoa ban đầu.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#e11d48',
                cancelButtonColor: '#334155',
                confirmButtonText: 'Đồng ý khôi phục',
                cancelButtonText: 'Hủy'
            }).then((result) => {
                if (result.isConfirmed) {
                    const fd = new FormData();
                    fd.append('lesson_id', currentLessonId);
                    fd.append('class_id', CURRENT_CLASS_ID);
                    fd.append('teacher_custom_theory', '');

                    fetch('api_scratch_lesson.php?action=update_lesson_settings', {
                        method: 'POST',
                        body: fd
                    }).then(r => r.json()).then(res => {
                        if (res.success) {
                            Swal.fire({
                                icon: 'success',
                                title: 'Đã khôi phục!',
                                text: 'Bài học đã trở về nội dung mặc định SGK.',
                                timer: 1600,
                                showConfirmButton: false
                            });
                            teacherCustomTheory = null;
                            const defaultSections = (ORIGINAL_LESSONS_DATA[currentLessonId] && ORIGINAL_LESSONS_DATA[currentLessonId].theory_sections)
                                ? JSON.parse(JSON.stringify(ORIGINAL_LESSONS_DATA[currentLessonId].theory_sections))
                                : [];
                            if (LESSONS_DATA[currentLessonId]) {
                                LESSONS_DATA[currentLessonId].theory_sections = defaultSections;
                            }
                            renderTheorySections(defaultSections);
                            cancelDirectTheoryEditing();
                            closeTeacherEditTheoryModal();
                        } else {
                            Swal.fire('Lỗi', res.message || 'Không thể khôi phục', 'error');
                        }
                    }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
                }
            });
        }

        // Giáo viên sửa mô tả & yêu cầu đề bài tập (Mục 3.2)
        function openTeacherEditExerciseModal() {
            const modal = document.getElementById('teacherEditExerciseModal');
            if (!modal) return;
            const lesson = LESSONS_DATA[currentLessonId];
            const defaultEx = lesson?.practice?.exercises?.[currentExerciseTab - 1] || {};
            const customEx = teacherCustomExercises[currentExerciseTab] || teacherCustomExercises[String(currentExerciseTab)] || null;

            const badgeEl = document.getElementById('teacherEditExLevelBadge');
            if (badgeEl) badgeEl.innerText = defaultEx.level || `Mức ${currentExerciseTab}`;

            document.getElementById('teacherEditExTitleInput').value = (customEx && customEx.title) ? customEx.title : (defaultEx.title || '');
            document.getElementById('teacherEditExTaskInput').value = (customEx && customEx.task) ? customEx.task : (defaultEx.task || '');
            document.getElementById('teacherEditExHintInput').value = (customEx && customEx.hint) ? customEx.hint : (defaultEx.hint || '');

            modal.classList.remove('hidden');
        }

        function closeTeacherEditExerciseModal() {
            const modal = document.getElementById('teacherEditExerciseModal');
            if (modal) modal.classList.add('hidden');
        }

        function handleSaveTeacherExercise() {
            const title = document.getElementById('teacherEditExTitleInput').value.trim();
            const task = document.getElementById('teacherEditExTaskInput').value.trim();
            const hint = document.getElementById('teacherEditExHintInput').value.trim();

            if (!title || !task) {
                Swal.fire('Cảnh báo', 'Vui lòng nhập đầy đủ tiêu đề và nội dung yêu cầu đề bài.', 'warning');
                return;
            }

            const fd = new FormData();
            fd.append('lesson_id', currentLessonId);
            fd.append('class_id', CURRENT_CLASS_ID);
            fd.append('exercise_idx', currentExerciseTab);
            fd.append('title', title);
            fd.append('task', task);
            fd.append('hint', hint);

            fetch('api_scratch_lesson.php?action=update_exercise_custom', {
                method: 'POST',
                body: fd
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Đã lưu đề bài!',
                        text: res.message || 'Nội dung đề bài đã được cập nhật thành công.',
                        timer: 1600,
                        showConfirmButton: false
                    });
                    teacherCustomExercises = res.all_exercises || {};
                    selectExerciseTab(currentExerciseTab);
                    closeTeacherEditExerciseModal();
                } else {
                    Swal.fire('Lỗi', res.message || 'Không thể lưu đề bài', 'error');
                }
            }).catch(e => {
                Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error');
            });
        }

        function handleResetTeacherExercise() {
            Swal.fire({
                title: 'Khôi phục đề mặc định?',
                text: `Bạn có chắc muốn khôi phục đề bài SGK ban đầu cho Bài ${currentExerciseTab}?`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#e11d48',
                cancelButtonColor: '#334155',
                confirmButtonText: 'Đồng ý khôi phục',
                cancelButtonText: 'Hủy'
            }).then((result) => {
                if (result.isConfirmed) {
                    const fd = new FormData();
                    fd.append('lesson_id', currentLessonId);
                    fd.append('class_id', CURRENT_CLASS_ID);
                    fd.append('exercise_idx', currentExerciseTab);

                    fetch('api_scratch_lesson.php?action=reset_exercise_custom', {
                        method: 'POST',
                        body: fd
                    }).then(r => r.json()).then(res => {
                        if (res.success) {
                            Swal.fire('Thành công', res.message || 'Đã khôi phục đề mặc định!', 'success');
                            teacherCustomExercises = res.all_exercises || {};
                            selectExerciseTab(currentExerciseTab);
                            closeTeacherEditExerciseModal();
                        } else {
                            Swal.fire('Lỗi', res.message || 'Không thể khôi phục', 'error');
                        }
                    });
                }
            });
        }

        // ========================================================
        // PHẦN 5: BÀI TẬP VỀ NHÀ (5.1 TRẮC NGHIỆM & 5.2 THỰC HÀNH)
        // ========================================================
        let currentHwExerciseTab = 1;
        let hwUserAnswers = {};

        function updateHomeworkQuizUI() {
            const prog = studentProgress[currentLessonId];
            const hwScore = (prog && prog.homework_exam_score !== null && prog.homework_exam_score !== undefined) ? parseFloat(prog.homework_exam_score) : null;
            const scoreDisp = document.getElementById('hwQuizScoreDisplay');
            const statusBadge = document.getElementById('hwQuizStatusBadge');
            const timeDisp = document.getElementById('hwQuizSubmittedTime');
            const btnReview = document.getElementById('btnReviewHwQuiz');
            const btnStartText = document.getElementById('btnStartHwQuizText');
            const btnStartIcon = document.getElementById('btnStartHwQuizIcon');

            if (hwScore !== null) {
                if (scoreDisp) scoreDisp.innerText = `${hwScore.toFixed(1)} / 10 Điểm`;
                if (statusBadge) {
                    statusBadge.innerHTML = `<span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[11px] border border-emerald-500/40 font-bold">✓ Đã làm bài (${hwScore.toFixed(1)}đ)</span>`;
                }
                if (timeDisp && prog.homework_submitted_at) {
                    timeDisp.innerText = `(${prog.homework_submitted_at})`;
                }
                if (btnReview) btnReview.classList.remove('hidden');
                if (btnStartText) btnStartText.innerText = "LÀM LẠI TRẮC NGHIỆM";
                if (btnStartIcon) btnStartIcon.innerText = "🔄";
            } else {
                if (scoreDisp) scoreDisp.innerText = `-- / 10 Điểm`;
                if (statusBadge) {
                    statusBadge.innerHTML = `<span class="text-slate-400 font-mono text-[11px]">Chưa làm bài</span>`;
                }
                if (timeDisp) timeDisp.innerText = '';
                if (btnReview) btnReview.classList.add('hidden');
                if (btnStartText) btnStartText.innerText = "VÀO LÀM TRẮC NGHIỆM";
                if (btnStartIcon) btnStartIcon.innerText = "📝";
            }
        }

        // Chọn tab bài tập về nhà 1 (Cơ bản) hoặc 2 (Nâng cao)
        function selectHwExerciseTab(tabIdx) {
            currentHwExerciseTab = tabIdx;
            const lesson = LESSONS_DATA[currentLessonId];
            const hwExercises = lesson?.homework?.practice_homework || [];
            const defaultEx = hwExercises[tabIdx - 1] || {
                level: (tabIdx === 1 ? 'Cơ bản tại nhà' : 'Nâng cao tại nhà'),
                title: `Bài tập về nhà ${tabIdx}`,
                task: `Yêu cầu bài tập về nhà ${tabIdx}...`,
                hint: `Gợi ý thực hiện...`
            };

            const hwKey = 100 + tabIdx;
            const customEx = teacherCustomExercises[hwKey] || teacherCustomExercises[String(hwKey)] || null;
            const currentTitle = (customEx && customEx.title) ? customEx.title : defaultEx.title;
            const currentTask = (customEx && customEx.task) ? customEx.task : defaultEx.task;
            const currentHint = (customEx && customEx.hint) ? customEx.hint : (defaultEx.hint || 'Không có gợi ý');

            // Cập nhật tab buttons (3 trạng thái)
            tsScratchRenderTabButtonStates();

            document.getElementById('currentHwExBadge').innerText = defaultEx.level || (tabIdx === 1 ? 'Cơ bản tại nhà' : 'Nâng cao tại nhà');
            document.getElementById('currentHwExTitle').innerText = currentTitle;
            document.getElementById('currentHwExTask').innerText = currentTask;
            document.getElementById('currentHwExHint').innerText = currentHint;

            const ideBtn = document.getElementById('btnOpenScratchIDEHw');
            if (ideBtn) {
                ideBtn.href = `scratch.php?lesson=${currentLessonId}&hw=${tabIdx}`;
            }

            loadHwExerciseSubmission();
        }

        // Tải bài nộp thực hành về nhà
        function loadHwExerciseSubmission() {
            let url = `api_scratch_lesson.php?action=get_my_submissions&lesson_id=${currentLessonId}`;
            if (IS_TEACHER && VIEWING_STUDENT_ID > 0) {
                url += `&student_id=${VIEWING_STUDENT_ID}`;
            }

            fetch(url).then(r => r.json()).then(res => {
                if (res.success) {
                    const hwIdx = 100 + currentHwExerciseTab;
                    const sub = res.submissions?.[hwIdx];
                    const txtArea = document.getElementById('studentHwExerciseCodeInput');
                    const statusText = document.getElementById('currentHwExStatusText');
                    const feedbackBox = document.getElementById('teacherHwFeedbackBox');

                    if (sub) {
                        if (txtArea) txtArea.value = sub.code_content || '';
                        if (statusText) {
                            const isGraded = (sub.status === 'graded' || (sub.score !== null && sub.score !== undefined && sub.score !== ''));
                            if (isGraded) {
                                statusText.innerHTML = `<span class="text-emerald-400 font-bold">✓ Đã chấm: ${sub.score}đ</span>`;
                            } else if (sub.status === 'submitted') {
                                const tStr = tsScratchFormatSubTime(sub.submitted_at);
                                statusText.innerHTML = `<span class="text-amber-300 font-bold">⏳ Đã nộp cho GV (Chờ chấm điểm)${tStr ? ' • Lúc ' + tStr : ''}</span>`;
                            } else {
                                statusText.innerText = 'Chưa nộp bài';
                            }
                        }
                        if (sub.status === 'graded' && feedbackBox) {
                            feedbackBox.classList.remove('hidden');
                            document.getElementById('teacherGradedHwScoreBadge').innerText = `✓ Đã chấm: ${sub.score}đ`;
                            document.getElementById('teacherHwFeedbackContent').innerText = sub.teacher_feedback || 'Giáo viên không có nhận xét thêm.';
                        } else if (feedbackBox) {
                            feedbackBox.classList.add('hidden');
                        }
                    } else {
                        if (txtArea) txtArea.value = '';
                        if (statusText) statusText.innerText = 'Chưa nộp bài';
                        if (feedbackBox) feedbackBox.classList.add('hidden');
                    }
                    scratchSubsCache = res.submissions || {};
                    tsScratchRenderTabButtonStates();
                }
            }).catch(()=>{});
        }

        // Lưu / Nộp bài tập thực hành về nhà
        function saveHwExerciseSubmission(isSubmit) {
            const codeContent = document.getElementById('studentHwExerciseCodeInput').value;
            const formData = new FormData();
            formData.append('lesson_id', currentLessonId);
            formData.append('exercise_idx', 100 + currentHwExerciseTab);
            formData.append('code_content', codeContent);
            formData.append('is_submit', isSubmit ? '1' : '0');
            formData.append('project_title', `Bài tập về nhà Bài ${currentLessonId} (Bài ${currentHwExerciseTab})`);

            fetch('api_scratch_lesson.php?action=save_submission', {
                method: 'POST',
                body: formData
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    Swal.fire({
                        icon: 'success',
                        title: isSubmit ? 'Đã nộp bài về nhà thành công!' : 'Đã lưu bản nháp!',
                        text: res.message,
                        timer: 1800,
                        showConfirmButton: false
                    });
                    document.getElementById('hwExerciseSaveTimestamp').innerText = `Đã lưu: ${res.saved_at}`;
                    const hwStEl = document.getElementById('currentHwExStatusText');
                    if (isSubmit) {
                        const hwKey = 100 + currentHwExerciseTab;
                        const nowIso = new Date().toISOString();
                        scratchSubsCache[hwKey] = {
                            ...(scratchSubsCache[hwKey] || {}),
                            status: 'submitted',
                            score: null,
                            submitted_at: nowIso
                        };
                        const tStr = tsScratchFormatSubTime(nowIso);
                        if (hwStEl) hwStEl.innerHTML = `<span class="text-amber-300 font-bold">⏳ Đã nộp cho GV (Chờ chấm điểm)${tStr ? ' • Lúc ' + tStr : ''}</span>`;
                        tsScratchRenderTabButtonStates();
                    } else {
                        if (hwStEl) hwStEl.innerText = 'Chưa nộp bài';
                    }
                } else {
                    Swal.fire('Lỗi', res.message || 'Không thể lưu bài', 'error');
                }
            }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
        }

        // Tải lên tệp .sb3 cho bài tập về nhà
        function handleUploadSb3ForHw(input) {
            if (!input.files || input.files.length === 0) return;
            const file = input.files[0];
            const formData = new FormData();
            formData.append('lesson_id', currentLessonId);
            formData.append('exercise_idx', 100 + currentHwExerciseTab);
            formData.append('project_title', `Bài tập về nhà Bài ${currentLessonId} (Bài ${currentHwExerciseTab})`);
            formData.append('sb3_file', file);

            Swal.fire({
                title: 'Đang tải lên...',
                text: 'Vui lòng chờ trong giây lát',
                allowOutsideClick: false,
                didOpen: () => Swal.showLoading()
            });

            fetch('api_scratch_lesson.php?action=upload_submission_sb3', {
                method: 'POST',
                body: formData
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    Swal.fire('Thành công', res.message, 'success');
                    document.getElementById('studentHwExerciseCodeInput').value = `[Tệp dự án: ${res.title} - ${res.file_path}]`;
                    document.getElementById('currentHwExStatusText').innerText = '✓ Đã nộp bài cho GV';
                    document.getElementById('hwExerciseSaveTimestamp').innerText = `Đã lưu: ${res.saved_at}`;
                } else {
                    Swal.fire('Lỗi tải tệp', res.message || 'Không thể tải lên', 'error');
                }
                input.value = '';
            }).catch(() => {
                Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error');
                input.value = '';
            });
        }

        // Giáo viên sửa đề bài tập về nhà
        function openTeacherEditHwExerciseModal() {
            const modal = document.getElementById('teacherEditHwExerciseModal');
            if (!modal) return;
            const lesson = LESSONS_DATA[currentLessonId];
            const defaultEx = lesson?.homework?.practice_homework?.[currentHwExerciseTab - 1] || {};
            const hwKey = 100 + currentHwExerciseTab;
            const customEx = teacherCustomExercises[hwKey] || teacherCustomExercises[String(hwKey)] || null;

            const badgeEl = document.getElementById('teacherEditHwLevelBadge');
            if (badgeEl) badgeEl.innerText = defaultEx.level || `Bài ${currentHwExerciseTab}`;

            document.getElementById('teacherEditHwTitleInput').value = (customEx && customEx.title) ? customEx.title : (defaultEx.title || '');
            document.getElementById('teacherEditHwTaskInput').value = (customEx && customEx.task) ? customEx.task : (defaultEx.task || '');
            document.getElementById('teacherEditHwHintInput').value = (customEx && customEx.hint) ? customEx.hint : (defaultEx.hint || '');

            modal.classList.remove('hidden');
        }

        function closeTeacherEditHwExerciseModal() {
            const modal = document.getElementById('teacherEditHwExerciseModal');
            if (modal) modal.classList.add('hidden');
        }

        function handleSaveTeacherHwExercise() {
            const title = document.getElementById('teacherEditHwTitleInput').value.trim();
            const task = document.getElementById('teacherEditHwTaskInput').value.trim();
            const hint = document.getElementById('teacherEditHwHintInput').value.trim();

            if (!title || !task) {
                Swal.fire('Cảnh báo', 'Vui lòng nhập đầy đủ tiêu đề và nội dung bài tập về nhà.', 'warning');
                return;
            }

            const fd = new FormData();
            fd.append('lesson_id', currentLessonId);
            fd.append('class_id', CURRENT_CLASS_ID);
            fd.append('exercise_idx', 100 + currentHwExerciseTab);
            fd.append('title', title);
            fd.append('task', task);
            fd.append('hint', hint);

            fetch('api_scratch_lesson.php?action=update_exercise_custom', {
                method: 'POST',
                body: fd
            }).then(r => r.json()).then(res => {
                if (res.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Đã lưu đề bài về nhà!',
                        text: res.message || 'Cập nhật thành công.',
                        timer: 1600,
                        showConfirmButton: false
                    });
                    teacherCustomExercises = res.all_exercises || {};
                    selectHwExerciseTab(currentHwExerciseTab);
                    closeTeacherEditHwExerciseModal();
                } else {
                    Swal.fire('Lỗi', res.message || 'Không thể lưu đề bài', 'error');
                }
            }).catch(() => Swal.fire('Lỗi', 'Không thể kết nối máy chủ', 'error'));
        }

        function handleResetTeacherHwExercise() {
            Swal.fire({
                title: 'Khôi phục đề mặc định?',
                text: `Bạn có chắc muốn khôi phục đề bài về nhà mặc định cho Bài ${currentHwExerciseTab}?`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#e11d48',
                cancelButtonColor: '#334155',
                confirmButtonText: 'Đồng ý khôi phục',
                cancelButtonText: 'Hủy'
            }).then((result) => {
                if (result.isConfirmed) {
                    const fd = new FormData();
                    fd.append('lesson_id', currentLessonId);
                    fd.append('class_id', CURRENT_CLASS_ID);
                    fd.append('exercise_idx', 100 + currentHwExerciseTab);

                    fetch('api_scratch_lesson.php?action=reset_exercise_custom', {
                        method: 'POST',
                        body: fd
                    }).then(r => r.json()).then(res => {
                        if (res.success) {
                            Swal.fire('Thành công', res.message || 'Đã khôi phục đề mặc định!', 'success');
                            teacherCustomExercises = res.all_exercises || {};
                            selectHwExerciseTab(currentHwExerciseTab);
                            closeTeacherEditHwExerciseModal();
                        } else {
                            Swal.fire('Lỗi', res.message || 'Không thể khôi phục', 'error');
                        }
                    });
                }
            });
        }

        // ========================================================
        // 5.1 LÀM BÀI TRẮC NGHIỆM VỀ NHÀ (20 CÂU - ĐỒNG BỘ 2 CỘT VỚI PHẦN 4)
        // ========================================================
        let isSubmittingHwQuiz = false;

        function toggleHwSheetSidebar(force = null) {
            const sb = document.getElementById('hwSheetSidebar');
            if (!sb) return;
            if (force === true) sb.classList.remove('hidden');
            else if (force === false) sb.classList.add('hidden');
            else sb.classList.toggle('hidden');
        }

        function scrollToHwQuestion(id) {
            const card = document.getElementById(`hw-card-mcq-${id}`);
            if (card) {
                scrollCardInBox(document.getElementById('hwQuizScrollContainer'), card);
                card.classList.remove('ring-2', 'ring-amber-400');
                card.classList.add('ring-2', 'ring-amber-400');
                setTimeout(() => card.classList.remove('ring-2', 'ring-amber-400'), 1600);
            }
            if (window.innerWidth < 1024) {
                toggleHwSheetSidebar(false);
            }
        }

        function syncCheckedHwAnswersFromDom() {
            const container = document.getElementById('hwQuizQuestionsContainer');
            if (!container) return;
            container.querySelectorAll('input[type="radio"][name^="hw_q_"]:checked').forEach(inp => {
                const qidMatch = String(inp.name || '').match(/^hw_q_(\d+)$/);
                if (qidMatch) {
                    const qid = parseInt(qidMatch[1], 10);
                    const val = parseInt(inp.value, 10);
                    if (!Number.isNaN(qid) && !Number.isNaN(val) && (hwUserAnswers[qid] === undefined || hwUserAnswers[qid] === null)) {
                        hwUserAnswers[qid] = val;
                    }
                }
            });
        }

        function updateHwPaletteStatus() {
            const lesson = LESSONS_DATA[currentLessonId];
            const questions = (currentSessionHwQuestions && currentSessionHwQuestions.length)
                ? currentSessionHwQuestions
                : (lesson?.homework?.quiz_homework || []);
            let answeredCount = 0;

            questions.forEach(q => {
                const chosenOrigIdx = hwUserAnswers[q.id];
                const isAnswered = (chosenOrigIdx !== undefined && chosenOrigIdx !== null && chosenOrigIdx !== '');
                if (isAnswered) answeredCount++;

                const card = document.getElementById(`hw-sheet-card-mcq-${q.id}`);
                const dot = document.getElementById(`hw-sheet-dot-mcq-${q.id}`);
                const chk = document.getElementById(`hw-sheet-check-mcq-${q.id}`);
                if (dot) {
                    dot.className = isAnswered
                        ? 'w-2 h-2 rounded-full bg-emerald-400 shrink-0'
                        : 'w-2 h-2 rounded-full bg-slate-600 shrink-0';
                }
                if (chk) chk.classList.toggle('hidden', !isAnswered);
                if (card) {
                    card.classList.toggle('border-emerald-500/40', isAnswered);
                    card.classList.toggle('border-slate-800', !isAnswered);
                }

                document.querySelectorAll(`[data-hw-sheet-mcq-q="${q.id}"]`).forEach(b => {
                    const bOrig = parseInt(b.getAttribute('data-orig-idx'), 10);
                    const active = isAnswered && bOrig === parseInt(chosenOrigIdx, 10);
                    b.className = active
                        ? 'w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-emerald-500 text-slate-950 border border-emerald-400 font-mono text-xs font-black transition cursor-pointer shadow-sm shadow-emerald-500/30'
                        : 'w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-400 font-mono text-xs font-bold transition cursor-pointer';
                });

                document.querySelectorAll(`input[name="hw_q_${q.id}"]`).forEach(inp => {
                    const shouldCheck = isAnswered && parseInt(inp.value, 10) === parseInt(chosenOrigIdx, 10);
                    if (inp.checked !== shouldCheck) inp.checked = shouldCheck;
                    const lbl = inp.closest('label');
                    if (lbl) lbl.classList.toggle('ts-opt-selected', shouldCheck);
                });
            });

            const cntEl = document.getElementById('hwSheetAnsweredCount');
            if (cntEl) cntEl.textContent = answeredCount;
        }

        function saveScratchHwDraft() {
            if (!window.TSQuizStability || !currentSessionHwQuestions || !currentSessionHwQuestions.length) return;
            window.TSQuizStability.saveDraft(SCRATCH_DRAFT_USER_ID, `scratch_hw_l${currentLessonId}`, {
                lessonId: currentLessonId,
                permToken: SCRATCH_PERM_TOKEN,
                catalogRev: SCRATCH_CATALOG_REV,
                questions: currentSessionHwQuestions,
                answers: hwUserAnswers
            });
        }

        function handleSelectHwAnswer(questionId, optionIdx, isFromSheet = false) {
            hwUserAnswers[questionId] = optionIdx;
            updateHwPaletteStatus();
            saveScratchHwDraft();
            if (isFromSheet) {
                scrollToHwQuestion(questionId);
            } else {
                const sheetCard = document.getElementById(`hw-sheet-card-mcq-${questionId}`);
                if (sheetCard) sheetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }

        function setHwSubmitButtonsBusy(busy) {
            ['btnSubmitHwQuizModal', 'btnSubmitHwQuizBottom', 'btnSubmitHwQuizSidebar'].forEach(id => {
                const b = document.getElementById(id);
                if (!b) return;
                b.disabled = !!busy;
                b.classList.toggle('opacity-60', !!busy);
                b.classList.toggle('pointer-events-none', !!busy);
            });
        }

        function startHomeworkQuizSuite() {
            const lesson = LESSONS_DATA[currentLessonId];
            const rawQuestions = lesson?.homework?.quiz_homework || [];

            if (!rawQuestions || rawQuestions.length === 0) {
                Swal.fire('Thông báo', 'Chưa có bộ câu hỏi trắc nghiệm về nhà cho bài học này.', 'info');
                return;
            }

            // XÁO TRỘN ĐÁP ÁN ĐỘNG CHO PHIÊN LÀM BÀI VỀ NHÀ (hỗ trợ giữ nguyên thứ tự khi F5 / tải lại trang)
            const hwDraft = window.TSQuizStability ? window.TSQuizStability.loadDraft(SCRATCH_DRAFT_USER_ID, `scratch_hw_l${currentLessonId}`) : null;
            if (hwDraft && hwDraft.lessonId === currentLessonId && hwDraft.permToken === SCRATCH_PERM_TOKEN && hwDraft.catalogRev === SCRATCH_CATALOG_REV && Array.isArray(hwDraft.questions) && hwDraft.questions.length === rawQuestions.length) {
                currentSessionHwQuestions = hwDraft.questions;
                hwUserAnswers = hwDraft.answers || {};
            } else {
                currentSessionHwQuestions = prepareShuffledExamQuestions(rawQuestions);
                hwUserAnswers = {};
                saveScratchHwDraft();
            }
            if (window.TSQuizStability) window.TSQuizStability.setExamActive(true);
            isSubmittingHwQuiz = false;
            setHwSubmitButtonsBusy(false);

            const totalQ = currentSessionHwQuestions.length;
            const titleEl = document.getElementById('hwQuizModalTitle');
            if (titleEl) titleEl.innerText = `Bài tập trắc nghiệm về nhà - Bài ${currentLessonId}: ${lesson.title}`;
            const metaCountEl = document.getElementById('hwQuizMetaCount');
            if (metaCountEl) metaCountEl.textContent = `${totalQ} câu củng cố`;
            const totalSheetEl = document.getElementById('hwSheetTotalCount');
            if (totalSheetEl) totalSheetEl.textContent = totalQ;
            const bottomTextEl = document.getElementById('btnSubmitHwQuizBottomText');
            if (bottomTextEl) bottomTextEl.textContent = `HOÀN THÀNH & NỘP BÀI VỀ NHÀ (${totalQ} CÂU)`;

            const container = document.getElementById('hwQuizQuestionsContainer');
            let html = '';

            currentSessionHwQuestions.forEach((q, idx) => {
                const blockCode = q.block_code || '';
                const formattedBlock = blockCode ? formatScratchBlocksText(blockCode) : '';
                const displayOptions = q.shuffledOptions || q.options || [];

                html += `
                    <div id="hw-card-mcq-${q.id}" class="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3.5 shadow-lg transition duration-200">
                        <div class="flex items-start justify-between gap-3">
                            <span class="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-mono text-xs font-bold border border-amber-500/30">
                                Câu ${idx + 1} / ${totalQ}
                            </span>
                            <span class="text-xs text-amber-400 font-mono font-bold">0,5 điểm</span>
                        </div>
                        <p class="text-sm font-semibold text-white leading-relaxed">
                            ${q.question}
                        </p>
                        ${q.block_svg ? `
                            <div class="my-2.5 overflow-x-auto w-full">
                                ${q.block_svg}
                            </div>
                        ` : (formattedBlock ? `
                            <div class="my-2.5 overflow-x-auto">
                                <div class="scratch-block-display p-2 bg-slate-950/80 rounded-xl inline-block border border-slate-800">
                                    ${renderQuestionBlockSvgClient(formattedBlock)}
                                </div>
                            </div>
                        ` : (q.block_html ? `
                            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-start my-2">
                                ${q.block_html}
                            </div>
                        ` : ''))}
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                            ${displayOptions.map((opt, optDisplayIdx) => {
                                const origIdx = q.shuffledIndices ? q.shuffledIndices[optDisplayIdx] : optDisplayIdx;
                                return `
                                    <label class="flex items-center gap-3 p-3 rounded-xl bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 cursor-pointer transition select-none group">
                                        <input type="radio" name="hw_q_${q.id}" value="${origIdx}" onchange="handleSelectHwAnswer(${q.id}, ${origIdx})" class="w-4 h-4 text-amber-500 focus:ring-amber-500 bg-slate-900 border-slate-700">
                                        <span class="text-xs text-slate-200 group-hover:text-white leading-normal">
                                            <strong class="text-amber-400 mr-1 font-mono">${String.fromCharCode(65 + optDisplayIdx)}.</strong> ${opt}
                                        </span>
                                    </label>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            });

            container.innerHTML = html;

            const pal = document.getElementById('hwSheetPaletteContainer');
            if (pal) {
                pal.innerHTML = `<div class="px-2.5 py-1 mt-0.5 mb-1.5 bg-slate-900 border rounded text-[11px] font-bold text-amber-300 uppercase tracking-wide">Về nhà (1 – ${totalQ})</div>` +
                currentSessionHwQuestions.map((q, idx) => {
                    const displayOptions = q.shuffledOptions || q.options || [];
                    const btns = displayOptions.map((_, optDisplayIdx) => {
                        const origIdx = q.shuffledIndices ? q.shuffledIndices[optDisplayIdx] : optDisplayIdx;
                        const letter = String.fromCharCode(65 + optDisplayIdx);
                        return `<button type="button" data-hw-sheet-mcq-q="${q.id}" data-orig-idx="${origIdx}" onclick="handleSelectHwAnswer(${q.id}, ${origIdx}, true); event.stopPropagation();" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-400 font-mono text-xs font-bold transition cursor-pointer">${letter}</button>`;
                    }).join('');
                    return `
                        <div id="hw-sheet-card-mcq-${q.id}" onclick="scrollToHwQuestion(${q.id})"
                            class="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-600 transition cursor-pointer flex items-center justify-between gap-1.5">
                            <div class="flex items-center gap-1.5 shrink-0">
                                <span id="hw-sheet-dot-mcq-${q.id}" class="w-2 h-2 rounded-full bg-slate-600 shrink-0"></span>
                                <span class="text-xs font-bold text-slate-200 font-mono">Câu ${idx + 1}</span>
                                <span id="hw-sheet-check-mcq-${q.id}" class="hidden text-emerald-400 text-xs font-bold">✓</span>
                            </div>
                            <div class="flex items-center gap-1 shrink-0" onclick="event.stopPropagation()">
                                ${btns}
                            </div>
                        </div>`;
                }).join('');
            }
            updateHwPaletteStatus();

            const scrollBox = document.getElementById('hwQuizScrollContainer');
            if (scrollBox) scrollBox.scrollTop = 0;
            toggleHwSheetSidebar(false);
            document.getElementById('homeworkQuizModal').classList.remove('hidden');
            triggerScratchBlocksRender();

            // Tự động bật toàn màn hình & kích hoạt chống gian lận chuyển tab / phím tắt cho cả BTVN Trắc nghiệm
            if (window.TeenSchoolsExamLock) {
                window.TeenSchoolsExamLock.activateForCourse({
                    courseKey: 'scratch',
                    lessonId: currentLessonId,
                    classId: CURRENT_CLASS_ID,
                    onRequestSubmit: () => submitHomeworkQuizSuite()
                });
            } else {
                try {
                    const el = document.documentElement;
                    const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
                    if (rfs && !document.fullscreenElement) Promise.resolve(rfs.call(el)).catch(() => {});
                } catch (e) {}
            }
        }

        function closeHomeworkQuizModal() {
            isSubmittingHwQuiz = false;
            setHwSubmitButtonsBusy(false);
            toggleHwSheetSidebar(false);
            if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') window.TeenSchoolsExamLock.deactivate(true);
            document.getElementById('homeworkQuizModal').classList.add('hidden');
        }

        function submitHomeworkQuizSuite() {
            if (isSubmittingHwQuiz) return;
            syncCheckedHwAnswersFromDom();
            const lesson = LESSONS_DATA[currentLessonId];
            const totalQ = (currentSessionHwQuestions && currentSessionHwQuestions.length)
                ? currentSessionHwQuestions.length
                : (lesson?.homework?.quiz_homework || []).length;
            const answeredCount = Object.values(hwUserAnswers).filter(v => v !== undefined && v !== null && v !== '').length;

            if (answeredCount < totalQ) {
                Swal.fire({
                    title: 'Chưa làm hết câu hỏi',
                    text: `Em mới làm ${answeredCount}/${totalQ} câu. Em có chắc muốn nộp bài về nhà ngay không?`,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Đồng ý nộp bài',
                    cancelButtonText: 'Làm tiếp',
                    confirmButtonColor: '#10b981'
                }).then((r) => {
                    if (r.isConfirmed) executeSubmitHwQuiz();
                });
            } else {
                Swal.fire({
                    title: 'Xác nhận nộp bài về nhà?',
                    text: `Em đã trả lời ${answeredCount}/${totalQ} câu hỏi. Em có chắc chắn muốn nộp bài?`,
                    icon: 'question',
                    showCancelButton: true,
                    confirmButtonText: 'Nộp bài ngay',
                    cancelButtonText: 'Xem lại bài',
                    confirmButtonColor: '#10b981'
                }).then((r) => {
                    if (r.isConfirmed) executeSubmitHwQuiz();
                });
            }
        }

        function executeSubmitHwQuiz() {
            if (isSubmittingHwQuiz) return;
            isSubmittingHwQuiz = true;
            setHwSubmitButtonsBusy(true);
            syncCheckedHwAnswersFromDom();

            const hwSm = {
                qOrder: (currentSessionHwQuestions || []).map(q => q.id),
                optOrder: Object.fromEntries((currentSessionHwQuestions || []).map(q => [String(q.id), q.shuffledIndices || (q.options || []).map((_, i) => i)]))
            };
            const fd = new FormData();
            fd.append('lesson_id', currentLessonId);
            fd.append('class_id', CURRENT_CLASS_ID);
            fd.append('answers_json', JSON.stringify({ ...hwUserAnswers }));
            fd.append('shuffle_map_json', JSON.stringify(hwSm));

            Swal.fire({
                title: 'Đang nộp bài về nhà & chấm điểm...',
                text: 'Vui lòng chờ trong giây lát.',
                allowOutsideClick: false,
                allowEscapeKey: false,
                showConfirmButton: false,
                didOpen: () => {
                    try { Swal.showLoading(); } catch (e) {}
                }
            });

            fetch('api_scratch_lesson.php?action=submit_homework_exam', {
                method: 'POST',
                body: fd
            }).then(async (r) => {
                const rawText = await r.text();
                let res = null;
                try {
                    res = JSON.parse(rawText);
                } catch (eJson) {
                    const firstBrace = rawText.indexOf('{');
                    const lastBrace = rawText.lastIndexOf('}');
                    if (firstBrace !== -1 && lastBrace > firstBrace) {
                        res = JSON.parse(rawText.slice(firstBrace, lastBrace + 1));
                    } else {
                        throw new Error('Máy chủ phản hồi dữ liệu không hợp lệ (HTTP ' + r.status + ')');
                    }
                }
                if (!r.ok && (!res || !res.message)) {
                    throw new Error('Lỗi máy chủ HTTP ' + r.status);
                }
                return res;
            }).then(res => {
                isSubmittingHwQuiz = false;
                setHwSubmitButtonsBusy(false);

                if (res && res.success) {
                    if (window.TSQuizStability) {
                        window.TSQuizStability.clearDraft(SCRATCH_DRAFT_USER_ID, `scratch_hw_l${currentLessonId}`);
                        window.TSQuizStability.setExamActive(false);
                    }
                    closeHomeworkQuizModal();
                    const totalScore = parseFloat(res.score || 0);
                    const correctCount = parseInt(res.correct_count ?? 0, 10);
                    const totalQs = parseInt(res.total_questions ?? 20, 10);
                    const passReq = parseFloat(res.pass_score || currentPassScore || 7.5);
                    const canViewSol = !!res.is_passed || IS_TEACHER;
                    Swal.fire({
                        icon: canViewSol ? 'success' : 'warning',
                        title: 'Nộp bài về nhà thành công!',
                        html: `
                            <div class="space-y-2 text-center">
                                <p class="text-sm">Kết quả làm bài trắc nghiệm về nhà:</p>
                                <p class="text-2xl font-black ${canViewSol ? 'text-emerald-400' : 'text-amber-400'}">${totalScore} / 10 Điểm</p>
                                <p class="text-xs text-slate-400">Đúng ${correctCount}/${totalQs} câu</p>
                                ${canViewSol
                                    ? '<p class="text-xs text-emerald-400 font-medium">🔓 Đã đạt mục tiêu — Hướng dẫn giải đã được mở khóa!</p>'
                                    : '<p class="text-xs text-rose-400 font-medium">🔒 Đạt từ ' + passReq.toFixed(1) + ' điểm trở lên để mở khóa Hướng dẫn giải.</p>'}
                            </div>
                        `,
                        showCancelButton: canViewSol,
                        confirmButtonText: canViewSol ? 'Hướng dẫn giải' : 'Đóng',
                        cancelButtonText: 'Hoàn tất'
                    }).then((r) => {
                        loadStudentProgress();
                        if (canViewSol && r.isConfirmed) {
                            reviewHomeworkQuiz();
                        }
                    });
                } else {
                    Swal.fire('Lỗi', (res && res.message) ? res.message : 'Không thể nộp bài. Đáp án của em vẫn được giữ nguyên, hãy thử lại!', 'error');
                }
            }).catch((err) => {
                isSubmittingHwQuiz = false;
                setHwSubmitButtonsBusy(false);
                Swal.fire('Lỗi kết nối', (err && err.message) ? err.message : 'Không thể kết nối máy chủ. Đáp án của em vẫn được giữ nguyên, hãy thử nộp lại!', 'error');
            });
        }

        function reviewHomeworkQuiz() {
            let url = `api_scratch_lesson.php?action=get_homework_exam_submission&lesson_id=${currentLessonId}&class_id=${CURRENT_CLASS_ID}`;
            if (IS_TEACHER && VIEWING_STUDENT_ID > 0) {
                url += `&student_id=${VIEWING_STUDENT_ID}`;
            }

            fetch(url).then(r => r.json()).then(res => {
                if (res.success && res.submission) {
                    renderHwQuizReviewContent(res.submission);
                } else {
                    Swal.fire('Thông báo', res.message || 'Chưa mở khóa Hướng dẫn giải.', 'info');
                }
            }).catch(() => Swal.fire('Lỗi', 'Không thể tải Hướng dẫn giải', 'error'));
        }

        function renderHwQuizReviewContent(sub) {
            const lesson = LESSONS_DATA[currentLessonId];
            const rawQuestions = (Array.isArray(sub.questions) && sub.questions.length) ? sub.questions : (lesson?.homework?.quiz_homework || []);
            const sm = sub.shuffle_map || null;
            const orderHwByIds = (arr, ids) => {
                if (!Array.isArray(ids) || ids.length !== (arr || []).length) return arr || [];
                const mp = {};
                (arr || []).forEach(x => { mp[String(x.id)] = x; });
                const ord = ids.map(id => mp[String(id)]).filter(Boolean);
                return ord.length === arr.length ? ord : arr;
            };
            const questions = orderHwByIds(rawQuestions, sm?.qOrder);
            const modal = document.getElementById('reviewExamModal');
            const container = document.getElementById('reviewExamQuestionsContainer');
            const title = document.getElementById('reviewExamModalTitle');
            const studentInfo = document.getElementById('reviewExamStudentInfo');
            const counterEl = document.getElementById('reviewSheetCounter');
            const pal = document.getElementById('reviewSheetPaletteMcq');
            const scoreBadge = document.getElementById('reviewModalScoreBadge');

            if (title) {
                title.innerText = `Hướng dẫn giải bài tập về nhà - Bài ${currentLessonId}`;
            }
            if (studentInfo) {
                studentInfo.innerText = `Học sinh: ${sub.student_name || 'Học sinh'} • Điểm số về nhà: ${sub.score || 0}/10đ • Ngày nộp: ${sub.submitted_at || ''}`;
            }
            if (scoreBadge) {
                const reqPass = parseFloat(sub.pass_score || currentPassScore || 7.5);
                const isPass = (parseFloat(sub.score || 0) >= reqPass);
                scoreBadge.className = `px-3 py-1.5 rounded-xl ${isPass ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400' : 'bg-rose-500/15 border border-rose-500/30 text-rose-400'} font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5`;
                scoreBadge.innerHTML = `<span>${isPass ? '🎉' : '⚠️'}</span> <span>${sub.score || 0}/10 Điểm • ${isPass ? 'ĐẠT' : 'CHƯA ĐẠT'}</span>`;
            }

            const userAnswers = sub.answers || {};
            let html = '';
            let correctCount = 0;
            const palBtns = [];

            questions.forEach((q, idx) => {
                const userAns = userAnswers[q.id];
                const expectedAns = (q.answer !== undefined && q.answer !== null) ? q.answer : q.correct;
                const isSelected = (userAns !== undefined && userAns !== null && userAns !== '');
                const isCorrect = isSelected && parseInt(userAns, 10) === parseInt(expectedAns, 10);
                if (isCorrect) correctCount++;

                const btnClass = isSelected
                    ? (isCorrect ? 'bg-emerald-500 text-white font-bold border-emerald-400' : 'bg-rose-500 text-white font-bold border-rose-400')
                    : 'bg-slate-900 border-slate-700/80 text-slate-400';
                palBtns.push(`<button type="button" onclick="scrollToReviewQuestion('mcq', ${q.id})" class="h-9 rounded-lg ${btnClass} border text-xs font-mono transition flex items-center justify-center cursor-pointer">${idx + 1}</button>`);

                const formattedBlock = q.block_code ? formatScratchBlocksText(q.block_code) : '';
                html += `
                    <div id="review-card-mcq-${q.id}" class="p-4 rounded-xl ${isCorrect ? 'bg-emerald-950/20 border border-emerald-500/30' : 'bg-rose-950/20 border border-rose-500/30'} space-y-2.5 review-q-card">
                        <div class="flex items-center justify-between text-xs font-bold">
                            <span class="font-mono text-white">Câu ${idx + 1} / ${questions.length}:</span>
                            <span class="${isCorrect ? 'text-emerald-400' : 'text-rose-400'} font-mono">
                                ${isCorrect ? '✓ Đúng (+0.5đ)' : '✗ Sai (0đ)'}
                            </span>
                        </div>
                        <p class="text-xs sm:text-sm text-white font-semibold leading-relaxed">${q.question}</p>
                        ${q.block_svg ? `
                            <div class="my-2 overflow-x-auto w-full">
                                ${q.block_svg}
                            </div>
                        ` : (formattedBlock ? `
                            <div class="my-2 overflow-x-auto">
                                <div class="scratch-block-display p-2 bg-slate-950/80 rounded-xl inline-block border border-slate-800">
                                    ${renderQuestionBlockSvgClient(formattedBlock)}
                                </div>
                            </div>
                        ` : (q.block_html ? `<div class="p-2 rounded-lg bg-slate-950">${q.block_html}</div>` : ''))}

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            ${(() => {
                                const rawOpts = q.options || [];
                                const optOrder = (sm?.optOrder && Array.isArray(sm.optOrder[String(q.id)]) && sm.optOrder[String(q.id)].length === rawOpts.length)
                                    ? sm.optOrder[String(q.id)]
                                    : rawOpts.map((_, oi) => oi);
                                return optOrder.map((origOi, dispOi) => {
                                    const opt = rawOpts[origOi];
                                    const isKey = (origOi === parseInt(expectedAns, 10));
                                    const isChosen = (isSelected && parseInt(userAns, 10) === origOi);
                                    let cls = 'bg-slate-950/60 border-slate-800 text-slate-300';
                                    if (isKey) cls = 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold';
                                    else if (isChosen && !isCorrect) cls = 'bg-rose-500/20 border-rose-400 text-rose-200';

                                    return `
                                        <div class="p-2.5 rounded-lg border ${cls} flex items-center justify-between gap-2">
                                            <span><strong>${String.fromCharCode(65 + dispOi)}.</strong> ${opt}</span>
                                            ${isKey ? '<span class="text-[10px] text-emerald-300 font-mono shrink-0">✔ Đáp án đúng</span>' : ''}
                                            ${isChosen && !isCorrect ? '<span class="text-[10px] text-rose-300 font-mono shrink-0">✖ Đã chọn</span>' : ''}
                                        </div>
                                    `;
                                }).join('');
                            })()}
                        </div>

                        ${q.explanation ? `
                            <div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
                                <strong>💡 Hướng dẫn giải:</strong> ${q.explanation}
                            </div>
                        ` : ''}
                    </div>
                `;
            });

            if (counterEl) counterEl.textContent = `${correctCount}/${questions.length} câu đúng`;
            if (pal) pal.innerHTML = palBtns.join('');
            container.innerHTML = html;
            modal.classList.remove('hidden');
            triggerScratchBlocksRender();
        }

        function toggleSidebarMobile() {
            const sb = document.getElementById('courseSidebar');
            if (sb) sb.classList.toggle('hidden');
        }

        // ==============================================================
        // TOÀN MÀN HÌNH (FULLSCREEN)
        // ==============================================================
        function toggleFullscreen() {
            const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
            if (!isFs) {
                const docEl = document.documentElement;
                if (docEl.requestFullscreen) docEl.requestFullscreen().catch(() => {});
                else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
                else if (docEl.mozRequestFullScreen) docEl.mozRequestFullScreen();
                else if (docEl.msRequestFullscreen) docEl.msRequestFullscreen();
            } else {
                if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
                else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
                else if (document.mozCancelFullScreen) document.mozCancelFullScreen();
                else if (document.msExitFullscreen) document.msExitFullscreen();
            }
        }

        function updateFullscreenIcons() {
            const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
            document.querySelectorAll('.fs-toggle-icon').forEach(svg => {
                if (isFs) {
                    svg.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 9L4 4m0 5h5M4 4v5m11 11l5 5m0-5h-5m5 5v-5M9 15l-5 5m0-5h5m-5 5v-5m11-11l5-5m0 5h-5m5-5v5"/>';
                } else {
                    svg.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/>';
                }
            });
        }

        ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
            document.addEventListener(evt, updateFullscreenIcons);
        });
    
        // ========================================================
        // HỆ THỐNG TRÌNH CHIẾU GIẢNG BÀI CHUYÊN NGHIỆP (ĐỒNG BỘ VATLY11)
        // ========================================================
        let isPresentationActive = false;
        let presRemoteMode = 'scroll'; // 'scroll' (từng bước) hoặc 'lesson' (chuyển bài)
        let isBlackoutActive = false;
        let currentPresZoom = 1.15;

        function enterPresentationMode() {
            isPresentationActive = true;
            currentView = 'learn';
            document.getElementById('viewCourseHome')?.classList.add('hidden');
            document.getElementById('viewLearner')?.classList.remove('hidden');
            [1, 2, 3, 4, 5].forEach(idx => {
                const sec = document.getElementById(`scratch-section-${idx}`);
                if (sec) sec.classList.remove('hidden');
            });
            document.body.classList.add('is-presentation-mode');
            const controlBar = document.getElementById('presentationControlBar');
            if (controlBar) controlBar.classList.remove('hidden');

            const docEl = document.documentElement;
            if (docEl.requestFullscreen) {
                docEl.requestFullscreen().catch(() => {});
            } else if (docEl.webkitRequestFullscreen) {
                docEl.webkitRequestFullscreen();
            } else if (docEl.msRequestFullscreen) {
                docEl.msRequestFullscreen();
            }

            updatePresentationHeader();
            updatePresStepCounter();
            scrollToLessonTop(true);
        }

        function exitPresentationMode(triggerFullscreenExit = true) {
            isPresentationActive = false;
            document.body.classList.remove('is-presentation-mode');
            const controlBar = document.getElementById('presentationControlBar');
            if (controlBar) controlBar.classList.add('hidden');

            toggleBlackoutScreen(false);
            togglePresentationLessonDrawer(false);
            switchLearnerStep(currentStep, false);

            if (triggerFullscreenExit && document.fullscreenElement) {
                if (document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                } else if (document.webkitExitFullscreen) {
                    document.webkitExitFullscreen();
                } else if (document.msExitFullscreen) {
                    document.msExitFullscreen();
                }
            }
        }

        function toggleBlackoutScreen(force = null) {
            const overlay = document.getElementById('presBlackoutOverlay');
            if (!overlay) return;
            if (force === true) isBlackoutActive = true;
            else if (force === false) isBlackoutActive = false;
            else isBlackoutActive = !isBlackoutActive;

            if (isBlackoutActive) {
                overlay.classList.remove('hidden');
            } else {
                overlay.classList.add('hidden');
            }
        }

        function updatePresentationHeader() {
            const titleDisplay = document.getElementById('presLessonTitleDisplay');
            if (titleDisplay && LESSONS_DATA[currentLessonId]) {
                const l = LESSONS_DATA[currentLessonId];
                const cat = (l.category || 'LẬP TRÌNH SCRATCH 3.0').toUpperCase().trim();
                const lessonTitle = `BÀI ${l.id || currentLessonId}: ${(l.title || '').toUpperCase().trim()}`;
                titleDisplay.innerText = `${cat} - ${lessonTitle}`;
            }
        }

        function togglePresRemoteMode() {
            presRemoteMode = (presRemoteMode === 'scroll') ? 'lesson' : 'scroll';
            const icon = document.getElementById('presRemoteModeIcon');
            const text = document.getElementById('presRemoteModeText');
            if (presRemoteMode === 'scroll') {
                if (icon) icon.textContent = '🎯';
                if (text) text.textContent = 'Từng bước nội dung';
            } else {
                if (icon) icon.textContent = '⏩';
                if (text) text.textContent = 'Chuyển bài trước/sau';
            }
        }

        function getPresentationStepOffsets() {
            const slides = document.querySelectorAll('.pres-slide-card');
            const offsets = [0];
            const controlBar = document.getElementById('presentationControlBar');
            const headerOffset = controlBar ? Math.max(90, controlBar.offsetHeight + 18) : 110;

            slides.forEach(el => {
                if (el.offsetHeight > 0) {
                    const top = el.getBoundingClientRect().top + window.pageYOffset - headerOffset;
                    if (top > 20) offsets.push(Math.round(top));
                }
            });
            return offsets.sort((a, b) => a - b);
        }

        function presScrollNext() {
            const offsets = getPresentationStepOffsets();
            const currentScroll = window.pageYOffset + 40;
            const nextTarget = offsets.find(pos => pos > currentScroll);

            if (nextTarget !== undefined) {
                window.scrollTo({ top: nextTarget, behavior: 'smooth' });
            } else {
                // Đã tới cuối bài, nếu bấm tiếp sẽ qua bài mới
                goToNextLesson();
                updatePresentationHeader();
            }
            setTimeout(updatePresStepCounter, 350);
        }

        function presScrollPrev() {
            const offsets = getPresentationStepOffsets();
            const currentScroll = window.pageYOffset - 40;
            const prevTargets = offsets.filter(pos => pos < currentScroll);

            if (prevTargets.length > 0) {
                const prevTarget = prevTargets[prevTargets.length - 1];
                window.scrollTo({ top: prevTarget, behavior: 'smooth' });
            } else {
                // Đang ở đầu bài, nếu bấm lùi sẽ về bài trước
                goToPrevLesson();
                updatePresentationHeader();
            }
            setTimeout(updatePresStepCounter, 350);
        }

        function updatePresStepCounter() {
            const badge = document.getElementById('presStepBadge');
            if (!badge) return;
            const offsets = getPresentationStepOffsets();
            const total = Math.max(1, offsets.length);
            const currentScroll = window.pageYOffset + 60;
            let currentStep = 1;
            offsets.forEach((pos, idx) => {
                if (currentScroll >= pos) currentStep = idx + 1;
            });
            badge.textContent = `Slide ${currentStep}/${total}`;
        }

        function adjustPresentationZoom(delta) {
            currentPresZoom = Math.max(0.9, Math.min(1.6, Math.round((currentPresZoom + delta) * 10) / 10));
            document.body.style.setProperty('--pres-zoom', currentPresZoom);
            const zoomText = document.getElementById('presZoomLevelText');
            if (zoomText) zoomText.textContent = `${Math.round(currentPresZoom * 100)}%`;
        }

        function jumpToPresentationSection(sectionId) {
            const el = document.getElementById(sectionId);
            if (el) {
                const controlBar = document.getElementById('presentationControlBar');
                const headerOffset = controlBar ? Math.max(90, controlBar.offsetHeight + 18) : 110;
                const elementPosition = el.getBoundingClientRect().top + window.pageYOffset;
                const offsetPosition = Math.max(0, elementPosition - headerOffset);
                window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
            }
        }

        function togglePresentationLessonDrawer(force = null) {
            const drawer = document.getElementById('presentationLessonDrawer');
            if (!drawer) return;
            if (force === true) {
                drawer.classList.remove('hidden');
                renderPresentationLessonDrawer();
            } else if (force === false) {
                drawer.classList.add('hidden');
            } else {
                drawer.classList.toggle('hidden');
                if (!drawer.classList.contains('hidden')) renderPresentationLessonDrawer();
            }
        }

        function renderPresentationLessonDrawer() {
            const container = document.getElementById('presLessonListContainer');
            if (!container) return;

            container.innerHTML = Object.keys(LESSONS_DATA).map(id => {
                const lId = parseInt(id);
                const l = LESSONS_DATA[lId];
                const isActive = (lId === currentLessonId);
                return `
                    <button type="button" 
                            onclick="handleSelectLesson(${lId}); togglePresentationLessonDrawer(false); updatePresentationHeader();"
                            class="w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between cursor-pointer ${isActive ? 'bg-orange-500/20 border-orange-500 text-orange-200 font-bold' : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-white'}">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <span class="w-6 h-6 rounded font-mono text-xs font-bold flex items-center justify-center shrink-0 border ${isActive ? 'bg-orange-500 text-slate-950 border-orange-400' : 'bg-slate-800 text-slate-400 border-slate-700'}">${l.id}</span>
                            <span class="text-xs truncate">${l.title}</span>
                        </div>
                        ${isActive ? '<span class="text-xs text-orange-400 font-bold shrink-0 ml-1">Đang chọn</span>' : ''}
                    </button>
                `;
            }).join('');
        }

        // Tự động thoát khi người dùng bấm Esc trên bàn phím (trình duyệt kích hoạt fullscreenchange)
        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement && isPresentationActive) {
                exitPresentationMode(false);
            }
        });

        // Phím tắt bàn phím & Bút trình chiếu tiện lợi cho Giáo viên khi giảng dạy
        document.addEventListener('keydown', (e) => {
            if (!isPresentationActive) return;
            if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

            // Xử lý màn hình đen (Phím 'b' hoặc '.') khi dùng bút trình chiếu
            if (e.key === 'b' || e.key === 'B' || e.key === '.') {
                e.preventDefault();
                toggleBlackoutScreen();
                return;
            }

            // Nếu đang bật màn hình đen, nhấn phím bất kỳ sẽ tắt màn hình đen
            if (isBlackoutActive && e.key !== 'Escape') {
                toggleBlackoutScreen(false);
                return;
            }

            // Phím tắt chuyển bài chuyên dụng: [ (Bài trước), ] (Bài sau) hoặc Shift + Tới/Lùi
            if (e.key === ']' || ((e.shiftKey || e.ctrlKey) && (e.key === 'ArrowRight' || e.key === 'PageDown'))) {
                e.preventDefault();
                goToNextLesson();
                updatePresentationHeader();
                return;
            }
            if (e.key === '[' || ((e.shiftKey || e.ctrlKey) && (e.key === 'ArrowLeft' || e.key === 'PageUp'))) {
                e.preventDefault();
                goToPrevLesson();
                updatePresentationHeader();
                return;
            }

            // NÚT TỚI TRÊN BÚT TRÌNH CHIẾU (PageDown, ArrowRight, ArrowDown, Phím cách)
            if (e.key === 'PageDown' || e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') {
                e.preventDefault();
                if (presRemoteMode === 'scroll') {
                    presScrollNext();
                } else {
                    goToNextLesson();
                    updatePresentationHeader();
                }
                return;
            }

            // NÚT LÙI TRÊN BÚT TRÌNH CHIẾU (PageUp, ArrowUp, ArrowLeft)
            if (e.key === 'PageUp' || e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                e.preventDefault();
                if (presRemoteMode === 'scroll') {
                    presScrollPrev();
                } else {
                    goToPrevLesson();
                    updatePresentationHeader();
                }
                return;
            }
        });

        window.addEventListener('scroll', () => {
            if (isPresentationActive) {
                updatePresStepCounter();
            }
        }, { passive: true });
    