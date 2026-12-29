
        const ALL_LESSONS = __TSD_hoc_gophim[0];
        const CHAPTERS = __TSD_hoc_gophim[1];
        const SCALE_PROFILES = __TSD_hoc_gophim[2];
        let activeScaleKey = __TSD_hoc_gophim[3];
        let lessonPassScores = __TSD_hoc_gophim[4];
        let activePassScore = __TSD_hoc_gophim[5];
        const ACTIVE_CLASS_ID = __TSD_hoc_gophim[6];

        function getLessonPassScore(lid = activeLessonId) {
            const v = parseFloat(lessonPassScores?.[lid] ?? lessonPassScores?.[String(lid)] ?? activePassScore ?? 7.0);
            return isNaN(v) ? 7.0 : v;
        }
        const TOTAL_LESSONS = __TSD_hoc_gophim[7];
        const CURRENT_USER_ID = __TSD_hoc_gophim[8];
        const CURRENT_USER_NAME = __TSD_hoc_gophim[9];
        const IS_TEACHER = __TSD_hoc_gophim[10];
        const INIT_TRIAL_IDS = __TSD_hoc_gophim[11];
        const API_URL = 'api_typing_lesson.php';

        const INIT_VIEW = __TSD_hoc_gophim[12];
        let currentView = INIT_VIEW;
        let activeLessonId = __TSD_hoc_gophim[13];
        let recommendedLessonId = __TSD_hoc_gophim[14];
        let currentStep = __TSD_hoc_gophim[15];
        let homeFilter = 'all';
        let collapsedChapters = {};
        let isVirtualKeyboardVisible = true;

        let selectedDuration = 0;
        let selectedPromptLang = 'vi';
        let timeLeft = 60;
        let timerInterval = null;
        let isTypingActive = false;
        let hasStartedTyping = false;

        let userProgress = __TSD_hoc_gophim[16];
        let unlockedLessons = __TSD_hoc_gophim[17];

        let currentPassage = { title: '', text: '' };
        let targetChars = [];
        let currentCharIndex = 0;
        let typedCorrectCount = 0;
        let typedErrorCount = 0;
        let totalKeystrokes = 0;
        let startTime = 0;

        // ==========================================
        // VIETNAMESE TELEX & ACCENT NORMALIZATION ENGINE
        // ==========================================
        let telexEnabled = true;
        let isComposing = false;

        function stripVietnamese(str) {
            if (!str) return '';
            return str.normalize('NFD')
                      .replace(/[\u0300-\u036f]/g, '')
                      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
                      .toLowerCase();
        }

        const VOWEL_TABLE = {
            'a': { 's': 'á', 'f': 'à', 'r': 'ả', 'x': 'ã', 'j': 'ạ' },
            'ă': { 's': 'ắ', 'f': 'ằ', 'r': 'ẳ', 'x': 'ẵ', 'j': 'ặ' },
            'â': { 's': 'ấ', 'f': 'ầ', 'r': 'ẩ', 'x': 'ẫ', 'j': 'ậ' },
            'e': { 's': 'é', 'f': 'è', 'r': 'ẻ', 'x': 'ẽ', 'j': 'ẹ' },
            'ê': { 's': 'ế', 'f': 'ề', 'r': 'ể', 'x': 'ễ', 'j': 'ệ' },
            'i': { 's': 'í', 'f': 'ì', 'r': 'ỉ', 'x': 'ĩ', 'j': 'ị' },
            'o': { 's': 'ó', 'f': 'ò', 'r': 'ỏ', 'x': 'õ', 'j': 'ọ' },
            'ô': { 's': 'ố', 'f': 'ồ', 'r': 'ổ', 'x': 'ỗ', 'j': 'ộ' },
            'ơ': { 's': 'ớ', 'f': 'ờ', 'r': 'ở', 'x': 'ỡ', 'j': 'ợ' },
            'u': { 's': 'ú', 'f': 'ù', 'r': 'ủ', 'x': 'ũ', 'j': 'ụ' },
            'ư': { 's': 'ứ', 'f': 'ừ', 'r': 'ử', 'x': 'ữ', 'j': 'ự' },
            'y': { 's': 'ý', 'f': 'ỳ', 'r': 'ỷ', 'x': 'ỹ', 'j': 'ỵ' },
            'A': { 's': 'Á', 'f': 'À', 'r': 'Ả', 'x': 'Ã', 'j': 'Ạ' },
            'Ă': { 's': 'Ắ', 'f': 'Ằ', 'r': 'Ẳ', 'x': 'Ẵ', 'j': 'Ặ' },
            'Â': { 's': 'Ấ', 'f': 'Ầ', 'r': 'Ẩ', 'x': 'Ẫ', 'j': 'Ậ' },
            'E': { 's': 'É', 'f': 'È', 'r': 'Ẻ', 'x': 'Ẽ', 'j': 'Ẹ' },
            'Ê': { 's': 'Ế', 'f': 'Ề', 'r': 'Ể', 'x': 'Ễ', 'j': 'Ệ' },
            'I': { 's': 'Í', 'f': 'Ì', 'r': 'Ỉ', 'x': 'Ĩ', 'j': 'Ị' },
            'O': { 's': 'Ó', 'f': 'Ò', 'r': 'Ỏ', 'x': 'Õ', 'j': 'Ọ' },
            'Ô': { 's': 'Ố', 'f': 'Ồ', 'r': 'Ổ', 'x': 'Ỗ', 'j': 'Ộ' },
            'Ơ': { 's': 'Ớ', 'f': 'Ờ', 'r': 'Ở', 'x': 'Ỡ', 'j': 'Ợ' },
            'U': { 's': 'Ú', 'f': 'Ù', 'r': 'Ủ', 'x': 'Ũ', 'j': 'Ụ' },
            'Ư': { 's': 'Ứ', 'f': 'Ừ', 'r': 'Ử', 'x': 'Ữ', 'j': 'Ự' },
            'Y': { 's': 'Ý', 'f': 'Ỳ', 'r': 'Ỷ', 'x': 'Ỹ', 'j': 'Ỵ' }
        };

        const VIET_BASE_MAP = {
            'a': ['á','à','ả','ã','ạ','â','ấ','ầ','ẩ','ẫ','ậ','ă','ắ','ằ','ẳ','ẵ','ặ'],
            'e': ['é','è','ẻ','ẽ','ẹ','ê','ế','ề','ể','ễ','ệ'],
            'i': ['í','ì','ỉ','ĩ','ị'],
            'o': ['ó','ò','ỏ','õ','ọ','ô','ố','ồ','ổ','ỗ','ộ','ơ','ớ','ờ','ở','ỡ','ợ'],
            'u': ['ú','ù','ủ','ũ','ụ','ư','ứ','ừ','ử','ữ','ự'],
            'y': ['ý','ỳ','ỷ','ỹ','ỵ'],
            'd': ['đ'],
            'A': ['Á','À','Ả','Ã','Ạ','Â','Ấ','Ầ','Ẩ','Ẫ','Ậ','Ă','Ắ','Ằ','Ẳ','Ẵ','Ặ'],
            'E': ['É','È','Ẻ','Ẽ','Ẹ','Ê','Ế','Ề','Ể','Ễ','Ệ'],
            'I': ['Í','Ì','Ỉ','Ĩ','Ị'],
            'O': ['Ó','Ò','Ỏ','Õ','Ọ','Ô','Ố','Ồ','Ổ','Ỗ','Ộ','Ơ','Ớ','Ờ','Ở','Ỡ','Ợ'],
            'U': ['Ú','Ù','Ủ','Ũ','Ụ','Ư','Ứ','Ừ','Ử','Ữ','Ự'],
            'Y': ['Ý','Ỳ','Ỷ','Ỹ','Ỵ'],
            'D': ['Đ']
        };

        function isVietnameseBaseVowel(typedChar, targetChar) {
            if (!typedChar || !targetChar) return false;
            const variants = VIET_BASE_MAP[typedChar];
            return variants ? variants.includes(targetChar) : false;
        }

        function transformVietnameseWord(w) {
            if (!w) return w;
            let word = w
                .replace(/aa/g, 'â').replace(/Aa/g, 'Â').replace(/AA/g, 'Â')
                .replace(/aw/g, 'ă').replace(/Aw/g, 'Ă').replace(/AW/g, 'Ă')
                .replace(/ee/g, 'ê').replace(/Ee/g, 'Ê').replace(/EE/g, 'Ê')
                .replace(/oo/g, 'ô').replace(/Oo/g, 'Ô').replace(/OO/g, 'Ô')
                .replace(/ow/g, 'ơ').replace(/Ow/g, 'Ơ').replace(/OW/g, 'Ơ')
                .replace(/uw/g, 'ư').replace(/Uw/g, 'Ư').replace(/UW/g, 'Ư')
                .replace(/dd/g, 'đ').replace(/Dd/g, 'Đ').replace(/DD/g, 'Đ')
                .replace(/uow/g, 'ươ').replace(/uwow/g, 'ươ').replace(/uơ/g, 'ươ')
                .replace(/(^|[b-df-hj-np-tv-zB-DF-HJ-NP-TV-Z])w/g, '$1ư');

            // Hỗ trợ gõ 'w' cuối từ cho u/o/a (vd: tungw -> tưng, tuwfng -> từng, truongw -> trương)
            if (/[wW]$/.test(word) && !/[uưoơaă]$/i.test(word.slice(0, -1))) {
                const stem = word.slice(0, -1);
                const replaced = stem
                    .replace(/([uU])([oO])([a-zA-Z]*)$/, (_, a, b, tail) => (a === 'U' ? 'Ư' : 'ư') + (b === 'O' ? 'Ơ' : 'ơ') + tail)
                    .replace(/([aAuUoO])([nNmMpPtTcCgGhH]+)$/, (_, v, tail) => {
                        const mapW = { a: 'ă', A: 'Ă', u: 'ư', U: 'Ư', o: 'ơ', O: 'Ơ' };
                        return (mapW[v] || v) + tail;
                    });
                if (replaced !== stem) word = replaced;
            }

            word = word.replace(/([aăâeêioôơuưyAĂÂEÊIOÔƠUƯY])([sfrxjSFRXJ])(?=[b-df-hj-np-tv-zB-DF-HJ-NP-TV-Z])/g, (m, v, t) => {
                const vLower = v.toLowerCase();
                const tLower = t.toLowerCase();
                if (VOWEL_TABLE[vLower] && VOWEL_TABLE[vLower][tLower]) {
                    const toned = VOWEL_TABLE[vLower][tLower];
                    return v === v.toUpperCase() ? toned.toUpperCase() : toned;
                }
                return m;
            });

            const toneMatch = word.match(/([sfrxj])$/i);
            if (toneMatch) {
                const toneKey = toneMatch[1].toLowerCase();
                const baseWord = word.slice(0, -1);
                const vowels = 'aăâeêioôơuưyAĂÂEÊIOÔƠUƯY';
                const markedVowels = 'ăâêôơưĂÂÊÔƠƯ';
                let vowelIndices = [];
                for (let i = 0; i < baseWord.length; i++) {
                    if (vowels.includes(baseWord[i])) vowelIndices.push(i);
                }
                if (vowelIndices.length > 0) {
                    let targetIdx = vowelIndices[vowelIndices.length - 1];
                    // Ưu tiên nguyên âm có dấu mũ/râu (ă, â, ê, ô, ơ, ư) -> giải quyết chuẩn 'luyện', 'quyền', 'trường', 'muốn'
                    const markedIdx = vowelIndices.filter(idx => markedVowels.includes(baseWord[idx]));
                    if (markedIdx.length > 0) {
                        targetIdx = markedIdx[markedIdx.length - 1];
                    } else if (vowelIndices.length >= 3) {
                        targetIdx = vowelIndices[1];
                    } else if (vowelIndices.length === 2) {
                        const v1 = baseWord[vowelIndices[0]];
                        const v2 = baseWord[vowelIndices[1]];
                        const pair = (v1 + v2).toLowerCase();
                        const hasEndingConsonant = vowelIndices[vowelIndices.length - 1] < baseWord.length - 1;
                        if (pair === 'oa' || pair === 'oe' || pair === 'uy') targetIdx = vowelIndices[1];
                        else if (pair === 'iê' || pair === 'yê' || pair === 'ươ' || pair === 'uô') targetIdx = vowelIndices[1];
                        else if (hasEndingConsonant) targetIdx = vowelIndices[1];
                        else targetIdx = vowelIndices[0];
                    }
                    const charToTone = baseWord[targetIdx];
                    const charLower = charToTone.toLowerCase();
                    if (VOWEL_TABLE[charLower] && VOWEL_TABLE[charLower][toneKey]) {
                        let tonedChar = VOWEL_TABLE[charLower][toneKey];
                        if (charToTone === charToTone.toUpperCase()) tonedChar = tonedChar.toUpperCase();
                        word = baseWord.slice(0, targetIdx) + tonedChar + baseWord.slice(targetIdx + 1);
                    }
                }
            }
            return word;
        }

        function fullTelexTransform(fullText) {
            if (!fullText) return '';
            return fullText.replace(/([a-zA-ZáàảãạâấầẩẫậăắằẳẵặéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđĐ]+)/g, (match) => {
                return transformVietnameseWord(match);
            });
        }

        const FINGER_MAP = {
            'q': 'pinky-left', 'a': 'pinky-left', 'z': 'pinky-left', '1': 'pinky-left', '`': 'pinky-left',
            'w': 'ring-left', 's': 'ring-left', 'x': 'ring-left', '2': 'ring-left',
            'e': 'middle-left', 'd': 'middle-left', 'c': 'middle-left', '3': 'middle-left',
            'r': 'index-left', 'f': 'index-left', 'v': 'index-left', '4': 'index-left',
            't': 'index-left', 'g': 'index-left', 'b': 'index-left', '5': 'index-left',
            'y': 'index-right', 'h': 'index-right', 'n': 'index-right', '6': 'index-right',
            'u': 'index-right', 'j': 'index-right', 'm': 'index-right', '7': 'index-right',
            'i': 'middle-right', 'k': 'middle-right', ',': 'middle-right', '8': 'middle-right',
            'o': 'ring-right', 'l': 'ring-right', '.': 'ring-right', '9': 'ring-right',
            'p': 'pinky-right', ';': 'pinky-right', '/': 'pinky-right', '0': 'pinky-right', '-': 'pinky-right', '=': 'pinky-right', '[': 'pinky-right', ']': 'pinky-right', "'": 'pinky-right',
            ' ': 'thumb'
        };

        const FINGER_NAME_VI = {
            'pinky-left': 'Ngón út tay trái',
            'ring-left': 'Ngón áp út tay trái',
            'middle-left': 'Ngón giữa tay trái',
            'index-left': 'Ngón trỏ tay trái',
            'index-right': 'Ngón trỏ tay phải',
            'middle-right': 'Ngón giữa tay phải',
            'ring-right': 'Ngón áp út tay phải',
            'pinky-right': 'Ngón út tay phải',
            'thumb': 'Ngón cái (tay trái hoặc phải)'
        };

        // KHỞI ĐỘNG
        document.addEventListener('DOMContentLoaded', () => {
            initEvents();
            renderCourseHomeModules();
            renderChapterBars();
            renderRailSyllabus();
            updateHomeResumeBanner();
            loadUserProgress();
            if (currentView === 'learn') {
                openLearnerLesson(activeLessonId, currentStep, false);
            }
        });

        function initEvents() {
            const hiddenInp = document.getElementById('hiddenTypingInput');
            if (hiddenInp) {
                hiddenInp.addEventListener('compositionstart', () => { isComposing = true; });
                hiddenInp.addEventListener('compositionupdate', (e) => { isComposing = true; handleTypingInput(e); });
                hiddenInp.addEventListener('compositionend', (e) => { isComposing = false; handleTypingInput(e); });
                hiddenInp.addEventListener('input', handleTypingInput);
                hiddenInp.addEventListener('keydown', handleTypingKeydown);
                // Chống dán/kéo thả văn bản gian lận tốc độ gõ khi chống gian lận đang bật
                ['paste', 'drop'].forEach(evt => {
                    hiddenInp.addEventListener(evt, (e) => {
                        if (window.tsTypingAntiCheatEnabled !== false) {
                            e.preventDefault();
                            if (typeof showToast === 'function') showToast('🛡️ Không được phép dán văn bản trong bài luyện gõ phím!', 'warning');
                        }
                    });
                });
            }

            const container = document.getElementById('typingTextContainer');
            if (container) {
                container.addEventListener('click', focusTypingInput);
            }

            window.addEventListener('keydown', (e) => {
                if (currentView !== 'learn' || currentStep !== 'practice') return;
                if (e.target.tagName === 'INPUT' && e.target !== hiddenInp) return;
                if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
                if (isTypingActive && !hasStartedTyping && e.key.length === 1) {
                    focusTypingInput();
                }
            });
        }

        function focusTypingInput() {
            if (currentView !== 'learn' || currentStep !== 'practice') return;
            const inp = document.getElementById('hiddenTypingInput');
            if (inp) {
                try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
            }
        }

        // =========================================================
        // 0. ĐIỀU HƯỚNG COURSERA 2 CHẾ ĐỘ (HOME <-> LEARN + 3 CHẶNG)
        // =========================================================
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
            clearInterval(timerInterval);
            isTypingActive = false;
            if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') window.TeenSchoolsExamLock.deactivate(false);
            currentView = 'home';
            document.getElementById('viewLearner').classList.add('hidden');
            document.getElementById('viewCourseHome').classList.remove('hidden');
            closeLearnerSidebarMobile();
            updateHomeResumeBanner();
            renderCourseHomeModules();
            renderChapterBars();
            try { history.replaceState(null, '', 'hoc_gophim'); } catch (e) {}
            scrollToCourseTop(true);
        }

        function resumeTypingCourse() {
            openLearnerLesson(recommendedLessonId || 1, 'practice');
        }

        async function openLearnerLesson(lessonId, step = 'practice', pushUrl = true) {
            lessonId = Number(lessonId) || 1;
            if (lessonId < 1 || lessonId > TOTAL_LESSONS) return;

            if (!IS_TEACHER && lessonId > 1 && !unlockedLessons.includes(lessonId)) {
                Swal.fire({
                    icon: 'warning',
                    title: 'BÀI HỌC ĐANG BỊ KHÓA 🔒',
                    html: `Bạn cần hoàn thành <b>ĐẠT (&ge; ${getLessonPassScore(lessonId - 1).toFixed(1)} điểm)</b> ở Bài ${lessonId - 1} để mở khóa bài học này!`,
                    background: '#0f172a',
                    color: '#fff',
                    confirmButtonColor: '#0284c7',
                    confirmButtonText: 'Đã hiểu'
                });
                return;
            }

            currentView = 'learn';
            document.getElementById('viewCourseHome').classList.add('hidden');
            document.getElementById('viewLearner').classList.remove('hidden');
            closeLearnerSidebarMobile();

            await switchLesson(lessonId);
            switchLearnerStep(step || 'practice', false);

            if (pushUrl) {
                try { history.replaceState(null, '', `hoc_gophim?bai=${lessonId}&step=${currentStep}`); } catch (e) {}
            }
            scrollToCourseTop(true);
        }

        function switchLearnerStep(step, updateUrl = true) {
            if (!['guide', 'practice', 'gradebook'].includes(step)) step = 'practice';
            currentStep = step;

            const panels = {
                guide: document.getElementById('stepPanelGuide'),
                practice: document.getElementById('stepPanelPractice'),
                gradebook: document.getElementById('stepPanelGradebook')
            };
            const btns = {
                guide: document.getElementById('stepBtnGuide'),
                practice: document.getElementById('stepBtnPractice'),
                gradebook: document.getElementById('stepBtnGradebook')
            };

            Object.keys(panels).forEach(k => {
                if (panels[k]) panels[k].classList.toggle('hidden', k !== step);
                if (btns[k]) btns[k].classList.toggle('is-active', k === step);
            });

            closeLearnerSidebarMobile();
            scrollToCourseTop(true);

            if (step === 'practice') {
                setTimeout(focusTypingInput, 60);
            } else if (step === 'gradebook') {
                loadUserHistory();
                loadLeaderboard();
            }

            if (updateUrl && currentView === 'learn') {
                try { history.replaceState(null, '', `hoc_gophim?bai=${activeLessonId}&step=${currentStep}`); } catch (e) {}
            }
        }

        function navigateRelativeStep(delta) {
            const order = ['guide', 'practice', 'gradebook'];
            const idx = order.indexOf(currentStep);
            const nextIdx = idx + delta;
            if (nextIdx >= 0 && nextIdx < order.length) {
                switchLearnerStep(order[nextIdx]);
            } else if (delta > 0 && activeLessonId < TOTAL_LESSONS) {
                openLearnerLesson(activeLessonId + 1, 'guide');
            } else if (delta < 0 && activeLessonId > 1) {
                openLearnerLesson(activeLessonId - 1, 'practice');
            }
        }

        function goAdjacentLesson(delta) {
            const target = activeLessonId + delta;
            if (target >= 1 && target <= TOTAL_LESSONS) {
                openLearnerLesson(target, currentStep === 'gradebook' ? 'practice' : currentStep);
            }
        }

        function toggleLearnerSidebar() {
            const sb = document.getElementById('learnerSidebar');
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
            const sb = document.getElementById('learnerSidebar');
            const bd = document.getElementById('learnerDrawerBackdrop');
            if (sb) sb.classList.remove('is-open');
            if (bd) bd.classList.add('hidden');
        }

        function switchHomeMainTab(tab) {
            const map = {
                modules: { btn: 'homeMainTabModules', panel: 'homePanelModules' },
                gradebook: { btn: 'homeMainTabGradebook', panel: 'homePanelGradebook' },
                leaderboard: { btn: 'homeMainTabLeaderboard', panel: 'homePanelLeaderboard' }
            };
            Object.keys(map).forEach(k => {
                const b = document.getElementById(map[k].btn);
                const p = document.getElementById(map[k].panel);
                if (b) b.classList.toggle('is-active', k === tab);
                if (p) p.classList.toggle('hidden', k !== tab);
            });
            if (tab === 'gradebook') loadUserHistory();
            if (tab === 'leaderboard') loadLeaderboard();
        }

        function switchHomeSubGrade(sub) {
            const btnL = document.getElementById('btnHomeSubLessons');
            const btnH = document.getElementById('btnHomeSubHistory');
            const wrapL = document.getElementById('homeSubLessonsWrap');
            const wrapH = document.getElementById('homeSubHistoryWrap');
            if (sub === 'lessons') {
                btnL.className = 'px-3 py-1.5 rounded-lg font-bold cs-btn-primary cursor-pointer';
                btnH.className = 'px-3 py-1.5 rounded-lg cs-muted hover:cs-text cursor-pointer';
                wrapL.classList.remove('hidden');
                wrapH.classList.add('hidden');
            } else {
                btnH.className = 'px-3 py-1.5 rounded-lg font-bold cs-btn-primary cursor-pointer';
                btnL.className = 'px-3 py-1.5 rounded-lg cs-muted hover:cs-text cursor-pointer';
                wrapH.classList.remove('hidden');
                wrapL.classList.add('hidden');
                loadUserHistory();
            }
        }

        function setHomeFilter(f) {
            homeFilter = f;
            document.querySelectorAll('.home-filter-btn').forEach(btn => {
                btn.classList.toggle('is-active', btn.dataset.filter === f);
            });
            renderCourseHomeModules();
        }

        function toggleChapterAccordion(chIdx) {
            collapsedChapters[chIdx] = !collapsedChapters[chIdx];
            renderCourseHomeModules();
        }

        function getActiveScaleProfile() {
            return SCALE_PROFILES[activeScaleKey] || SCALE_PROFILES.standard;
        }

        function getEffectiveTargetWpm(lesson) {
            const prof = getActiveScaleProfile();
            const base = Math.max(10, Number(lesson?.target_wpm || 20));
            return Math.max(5, Math.round(base * Number(prof.wpm_multiplier || 1)));
        }

        function computeTypingScore10(lesson, wpm, acc, totalChars, enforceFloor = true) {
            const prof = getActiveScaleProfile();
            const targetWpm = getEffectiveTargetWpm(lesson);
            const targetAcc = Math.max(50, Math.min(99, Number(lesson?.target_acc || 70)));
            const safeAcc = Math.max(0, Math.min(100, Number(acc || 0)));
            const safeWpm = Math.max(0, Number(wpm || 0));

            let sAcc = safeAcc >= targetAcc
                ? 7.0 + 3.0 * ((safeAcc - targetAcc) / Math.max(1, 100 - targetAcc))
                : 7.0 * (safeAcc / targetAcc);
            sAcc = Math.max(0, Math.min(10, sAcc));

            let sWpm = safeWpm >= targetWpm
                ? Math.min(10.0, 7.0 + 3.0 * ((safeWpm - targetWpm) / Math.max(1, targetWpm * Number(prof.wpm_max_bonus_ratio || 0.35))))
                : 7.0 * (safeWpm / targetWpm);
            sWpm = Math.max(0, Math.min(10, sWpm));

            let rawScore = Number(prof.acc_weight) * sAcc + Number(prof.wpm_weight) * sWpm;
            let floorReason = '';
            if (enforceFloor) {
                if (totalChars < Number(prof.min_chars || 15)) {
                    rawScore = Math.min(rawScore, 5.0);
                    floorReason = `Cần gõ tối thiểu ${prof.min_chars} ký tự trong lượt thi (em mới gõ ${totalChars} ký tự).`;
                } else if (safeAcc < Number(prof.min_acc_floor || 55)) {
                    rawScore = Math.min(rawScore, 5.0);
                    floorReason = `Độ chính xác dưới mức tối thiểu ${prof.min_acc_floor}%. Hãy gõ chậm và đúng ngón hơn nhé!`;
                }
            }
            const score10 = Math.round(Math.max(0, Math.min(10, rawScore)) * 10) / 10;
            const passReq = getLessonPassScore(activeLessonId);
            const isPassed = (score10 >= passReq) && (floorReason === '');
            return { score10, isPassed, floorReason, targetWpm, targetAcc, passReq };
        }

        function syncPassScoreLabels() {
            const pTxt = getLessonPassScore(activeLessonId).toFixed(1);
            const bv = document.getElementById('bannerPassScoreVal');
            const ti = document.getElementById('gophimTeacherPassInput');
            const gp = document.getElementById('guideTargetPill');
            const bp = document.getElementById('bottomLessonPosLabel');
            if (bv) bv.textContent = pTxt;
            if (ti) ti.value = pTxt;
            if (gp) gp.textContent = `Đạt ≥ ${pTxt}đ để mở khóa bài tiếp theo`;
            if (bp) bp.textContent = `Bài ${String(activeLessonId).padStart(2,'0')} / ${TOTAL_LESSONS} • Đạt ≥ ${pTxt}đ mở khóa bài sau`;
        }

        async function saveGophimPassScore() {
            const inp = document.getElementById('gophimTeacherPassInput');
            if (!inp) return;
            const fd = new FormData();
            fd.append('action', 'save_class_pass_score');
            fd.append('class_id', String(ACTIVE_CLASS_ID || 0));
            fd.append('lesson_id', String(activeLessonId || 1));
            fd.append('pass_score', inp.value);
            try {
                const res = await fetch(API_URL, { method: 'POST', body: fd });
                const data = await res.json();
                if (data.success) {
                    if (data.pass_scores) lessonPassScores = data.pass_scores;
                    lessonPassScores[activeLessonId] = Number(data.pass_score || inp.value || 7.0);
                    syncPassScoreLabels();
                    await loadUserProgress();
                    Swal.fire({ icon: 'success', title: 'Đã lưu mục tiêu', text: data.message, timer: 1600, showConfirmButton: false, background: '#0f172a', color: '#fff' });
                } else {
                    Swal.fire({ icon: 'error', title: 'Lỗi', text: data.message || 'Không lưu được mục tiêu', background: '#0f172a', color: '#fff' });
                }
            } catch (e) {
                Swal.fire({ icon: 'error', title: 'Lỗi kết nối', background: '#0f172a', color: '#fff' });
            }
        }

        function changePreviewScaleMode(mode) {
            if (!SCALE_PROFILES[mode]) return;
            activeScaleKey = mode;
            const prof = getActiveScaleProfile();
            const badgeTxt = document.getElementById('homeScaleBadgeText');
            const badge = document.getElementById('homeScaleBadge');
            if (badgeTxt) badgeTxt.textContent = prof.short_label;
            if (badge) badge.title = prof.desc;
            renderCourseHomeModules();
            renderRailSyllabus();
            updateHomeResumeBanner();
            if (activeLessonId && ALL_LESSONS[activeLessonId]) {
                const l = ALL_LESSONS[activeLessonId];
                document.getElementById('learnerTargetBadge').textContent = `⚡ ≥ ${getEffectiveTargetWpm(l)} WPM • 🎯 ≥ ${l.target_acc}% • 📐 ${prof.short_label}`;
            }
            loadUserProgress();
        }

        function getLessonStatus(lessonId) {
            const p = userProgress[lessonId] || {};
            const score = parseFloat(p.exam_score || p.score_10 || 0) || 0;
            const wpm = parseInt(p.wpm || 0, 10) || 0;
            const acc = parseFloat(p.accuracy || 0) || 0;
            const isDone = (parseInt(p.is_completed || 0, 10) === 1 || p.is_completed === true || (score + 1e-6) >= getLessonPassScore(lessonId));
            const isUnlocked = IS_TEACHER || unlockedLessons.includes(Number(lessonId)) || parseInt(p.is_unlocked || 0, 10) === 1;
            return { isDone, isUnlocked, score, wpm, acc };
        }

        function renderCourseHomeModules() {
            const container = document.getElementById('homeModulesContainer');
            if (!container) return;
            const query = (document.getElementById('courseSearchInput')?.value || '').trim().toLowerCase();

            let html = '';
            CHAPTERS.forEach(ch => {
                let doneCount = 0;
                const matchingLessons = [];
                ch.lesson_ids.forEach(lId => {
                    const l = ALL_LESSONS[lId];
                    if (!l) return;
                    const st = getLessonStatus(lId);
                    if (st.isDone) doneCount++;

                    if (homeFilter === 'done' && !st.isDone) return;
                    if (homeFilter === 'unlocked' && (!st.isUnlocked || st.isDone)) return;
                    if (homeFilter === 'locked' && st.isUnlocked) return;

                    if (query) {
                        const hay = `${lId} ${l.title} ${l.subtitle} ${l.target_wpm} wpm`.toLowerCase();
                        if (!hay.includes(query)) return;
                    }
                    matchingLessons.push({ l, st });
                });

                if ((query || homeFilter !== 'all') && matchingLessons.length === 0) return;

                const pct = Math.round((doneCount / ch.lesson_ids.length) * 100);
                const isCollapsed = !!collapsedChapters[ch.index] && !query && homeFilter === 'all';

                html += `
                    <div class="cs-card rounded-2xl overflow-hidden">
                        <button type="button" onclick="toggleChapterAccordion(${ch.index})" class="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-sky-500/5 transition cursor-pointer">
                            <div class="min-w-0 flex-1 space-y-1">
                                <div class="flex items-center gap-2 flex-wrap">
                                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold uppercase" style="background:var(--cs-accent-soft);color:var(--cs-accent);">
                                        Chương ${ch.index} • ${doneCount}/${ch.lesson_ids.length} bài đạt
                                    </span>
                                    <span class="text-[11px] font-mono cs-muted">${pct}%</span>
                                </div>
                                <h3 class="text-sm sm:text-base font-extrabold cs-text leading-snug">${escapeHtml(ch.title)}</h3>
                                <p class="text-xs cs-muted line-clamp-1">${escapeHtml(ch.subtitle)}</p>
                            </div>
                            <span class="cs-btn-outline w-8 h-8 rounded-xl flex items-center justify-center text-xs shrink-0">${isCollapsed ? '▸' : '▾'}</span>
                        </button>
                        <div class="${isCollapsed ? 'hidden' : ''} border-t cs-divider divide-y cs-divider">
                            ${matchingLessons.map(({ l, st }) => {
                                const badgeNum = String(l.id).padStart(2, '0');
                                let statusPill = `<span class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold cs-card-soft cs-muted">🔒 Khóa</span>`;
                                let chkClass = 'cs-chk cs-chk-locked';
                                let chkText = '🔒';
                                if (st.isDone) {
                                    statusPill = `<span class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold" style="background:var(--cs-green-soft);color:var(--cs-green);">✓ Đạt ${st.score.toFixed(1)}đ</span>`;
                                    chkClass = 'cs-chk cs-chk-done';
                                    chkText = '✓';
                                } else if (st.isUnlocked) {
                                    statusPill = `<span class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold" style="background:var(--cs-accent-soft);color:var(--cs-accent);">● Đang mở</span>`;
                                    chkClass = 'cs-chk cs-chk-active';
                                    chkText = badgeNum;
                                }
                                return `
                                    <div onclick="openLearnerLesson(${l.id}, 'practice')" class="p-3.5 sm:px-5 flex items-center justify-between gap-3 transition ${st.isUnlocked ? 'hover:bg-sky-500/5 cursor-pointer' : 'opacity-65 cursor-not-allowed'}">
                                        <div class="flex items-start gap-3 min-w-0 flex-1">
                                            <span class="${chkClass} mt-0.5">${chkText}</span>
                                            <div class="min-w-0 flex-1">
                                                <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
                                                    <span class="text-xs font-mono font-bold cs-muted">BÀI ${badgeNum}</span>
                                                    ${INIT_TRIAL_IDS.includes(Number(l.id)) ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide shrink-0" style="background:rgba(16,185,129,0.16);color:#10b981;border:1px solid rgba(16,185,129,0.38);">🎁 HỌC THỬ MIỄN PHÍ</span>` : ''}
                                                    ${statusPill}
                                                </div>
                                                <div class="text-sm font-bold cs-text truncate">${escapeHtml(l.title)}</div>
                                                <div class="text-xs cs-muted line-clamp-1 mt-0.5">${escapeHtml(l.subtitle)}</div>
                                                <div class="flex flex-nowrap items-center gap-2 mt-1.5 text-[11px] font-mono cs-muted overflow-x-auto">
                                                    <span class="whitespace-nowrap shrink-0">⚡ &ge; ${getEffectiveTargetWpm(l)} WPM</span>
                                                    <span class="shrink-0">•</span>
                                                    <span class="whitespace-nowrap shrink-0">🎯 &ge; ${l.target_acc}%</span>
                                                    ${st.wpm > 0 ? `<span class="shrink-0">•</span><span style="color:var(--cs-green);" class="font-bold whitespace-nowrap shrink-0">Kỷ lục: ${st.wpm} WPM</span>` : ''}
                                                </div>
                                            </div>
                                        </div>
                                        <div class="flex flex-nowrap items-center gap-2 shrink-0 justify-end">
                                            ${st.isUnlocked
                                                ? `<span class="hidden sm:inline-flex cs-btn-outline px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0">${IS_TEACHER ? 'Vào dạy ngay →' : 'Vào học ngay →'}</span>`
                                                : `<button type="button" data-enroll-course="Gõ phím nhanh 10 ngón" data-enroll-title="${escapeHtml(l.title || '')}" onclick="event.stopPropagation(); if(window.openCourseEnrollModal) openCourseEnrollModal(this.dataset.enrollCourse, this.dataset.enrollTitle);" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40 cursor-pointer whitespace-nowrap shrink-0 transition">Đăng ký khóa học</button>`}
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

        function renderChapterBars() {
            const el = document.getElementById('homeChapterBars');
            if (!el) return;
            el.innerHTML = CHAPTERS.map(ch => {
                let done = 0;
                ch.lesson_ids.forEach(id => { if (getLessonStatus(id).isDone) done++; });
                const total = ch.lesson_ids.length;
                const pct = Math.round((done / total) * 100);
                return `
                    <div class="space-y-1">
                        <div class="flex items-center justify-between text-xs gap-2">
                            <span class="font-bold cs-text truncate">Chương ${ch.index}: Bài ${String(ch.lesson_ids[0]).padStart(2,'0')}–${String(ch.lesson_ids[total-1]).padStart(2,'0')}</span>
                            <span class="font-mono font-bold cs-muted shrink-0">${done}/${total}</span>
                        </div>
                        <div class="h-2 rounded-full overflow-hidden" style="background:var(--cs-border);">
                            <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%;background:${pct === 100 ? 'var(--cs-green)' : 'var(--cs-accent-solid)'};"></div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        function renderRailSyllabus() {
            const el = document.getElementById('railSyllabusList');
            if (!el) return;
            let doneAll = 0;
            let html = '';

            CHAPTERS.forEach(ch => {
                html += `<div class="px-2 pt-2 pb-1 text-[11px] font-mono font-extrabold uppercase tracking-wider cs-accent">Chương ${ch.index}</div>`;
                ch.lesson_ids.forEach(lId => {
                    const l = ALL_LESSONS[lId];
                    if (!l) return;
                    const st = getLessonStatus(lId);
                    if (st.isDone) doneAll++;
                    const isActive = (lId === activeLessonId);
                    const badgeNum = String(lId).padStart(2, '0');
                    let chkHtml = `<span class="cs-chk cs-chk-locked">🔒</span>`;
                    if (st.isDone) chkHtml = `<span class="cs-chk cs-chk-done">✓</span>`;
                    else if (st.isUnlocked) chkHtml = `<span class="cs-chk cs-chk-active">${badgeNum}</span>`;

                    html += `
                        <button type="button" onclick="openLearnerLesson(${lId}, currentStep)" data-locked="${st.isUnlocked ? 'false' : 'true'}"
                                class="cs-rail-item ${isActive ? 'is-active' : ''} w-full px-3 py-2.5 rounded-xl flex items-start gap-2.5 text-left ${st.isUnlocked ? 'cursor-pointer' : 'opacity-55 cursor-not-allowed'}">
                            ${chkHtml}
                            <div class="min-w-0 flex-1">
                                <div class="text-xs font-bold cs-text truncate">Bài ${badgeNum}: ${escapeHtml(l.title)}</div>
                                <div class="text-[11px] font-mono cs-muted mt-0.5 flex items-center justify-between gap-1">
                                    <span>&ge; ${getEffectiveTargetWpm(l)} WPM</span>
                                    <span>${st.score > 0 ? st.score.toFixed(1) + 'đ' : '--'}</span>
                                </div>
                            </div>
                        </button>
                    `;
                });
            });

            el.innerHTML = html;
            const pct = Math.round((doneAll / TOTAL_LESSONS) * 100);
            const bar = document.getElementById('railProgressBar');
            const txt = document.getElementById('railProgressText');
            if (bar) bar.style.width = `${pct}%`;
            if (txt) txt.textContent = `${pct}%`;
        }

        function updateHomeResumeBanner() {
            let rec = 1;
            for (let i = 1; i <= TOTAL_LESSONS; i++) {
                const st = getLessonStatus(i);
                if (st.isUnlocked && !st.isDone) {
                    rec = i;
                    break;
                }
                if (st.isUnlocked) rec = i;
            }
            recommendedLessonId = rec;
            const l = ALL_LESSONS[rec];
            if (!l) return;
            const titleEl = document.getElementById('homeResumeTitle');
            const metaEl = document.getElementById('homeResumeMeta');
            const prof = getActiveScaleProfile();
            if (titleEl) titleEl.textContent = `Bài ${String(l.id).padStart(2,'0')}: ${l.title}`;
            if (metaEl) metaEl.textContent = `Chương ${l.chapter_index || 1} • Mục tiêu: ≥ ${getEffectiveTargetWpm(l)} WPM • Độ chuẩn: ≥ ${l.target_acc}% (${prof.short_label})`;
        }

        // =========================================================
        // 1. CHUYỂN BÀI HỌC & RENDER CHẶNG 1 + ĐỀ TỰ SINH CHẶNG 2
        // =========================================================
        async function switchLesson(lessonId) {
            if (lessonId < 1 || lessonId > TOTAL_LESSONS) return;
            if (!IS_TEACHER && lessonId > 1 && !unlockedLessons.includes(lessonId)) {
                Swal.fire({
                    icon: 'warning',
                    title: 'BÀI HỌC ĐANG BỊ KHÓA 🔒',
                    html: `Bạn cần hoàn thành <b>ĐẠT (&ge; ${getLessonPassScore(lessonId - 1).toFixed(1)} điểm)</b> ở Bài ${lessonId - 1} để mở khóa bài học này!`,
                    background: '#0f172a',
                    color: '#fff',
                    confirmButtonColor: '#0284c7',
                    confirmButtonText: 'Đã hiểu'
                });
                return;
            }
            if (window.TSGuestTrial && !window.TSGuestTrial.checkAndTrack('typing', lessonId, '/teenschools-preview/hoc_gophim.html?bai=' + lessonId)) {
                return;
            }

            activeLessonId = lessonId;
            const l = ALL_LESSONS[lessonId];
            if (l) {
                document.getElementById('activeLessonCategory').textContent = l.category;
                document.getElementById('activeLessonTitle').textContent = l.title;
                document.getElementById('activeLessonSubtitle').textContent = l.subtitle;
                document.getElementById('activeLessonVietnameseTips').textContent = l.vietnamese_tips || '';
                const prof = getActiveScaleProfile();
                document.getElementById('practiceQuickTip').textContent = l.vietnamese_tips || l.subtitle;
                document.getElementById('learnerTargetBadge').textContent = `⚡ ≥ ${getEffectiveTargetWpm(l)} WPM • 🎯 ≥ ${l.target_acc}% • 📐 ${prof.short_label}`;
                document.getElementById('learnerBreadcrumb').textContent = `Gõ phím nhanh › Chương ${l.chapter_index || 1} › Bài ${String(l.id).padStart(2,'0')}`;
                syncPassScoreLabels();

                const st = getLessonStatus(lessonId);
                const doneBadge = document.getElementById('learnerDoneBadge');
                if (doneBadge) {
                    if (st.isDone) {
                        doneBadge.textContent = `✓ Đã đạt ${st.score.toFixed(1)}đ`;
                        doneBadge.classList.remove('hidden');
                    } else {
                        doneBadge.classList.add('hidden');
                    }
                }

                // Đồng bộ ngôn ngữ đề & bộ gõ VN Telex (mặc định Đề Tiếng Việt -> bật Telex, Đề Tiếng Anh -> tắt Telex)
                setPromptLanguage(selectedPromptLang, false);

                renderLessonGuideTab(l);
            }

            // Cập nhật nút prev/next bài dưới đáy
            const prevBtn = document.getElementById('btnBottomPrevLesson');
            const nextBtn = document.getElementById('btnBottomNextLesson');
            if (prevBtn) prevBtn.disabled = (lessonId <= 1);
            if (nextBtn) nextBtn.disabled = (lessonId >= TOTAL_LESSONS);

            renderRailSyllabus();
            await fetchNewDynamicPassage();
        }

        function renderLessonGuideTab(l) {
            const objBox = document.getElementById('guideObjectivesContainer');
            if (objBox && l.objectives) {
                const groups = [
                    { key: 'knowledge', label: 'Kiến thức cần nhớ', icon: '📘', color: 'var(--cs-accent)' },
                    { key: 'skills', label: 'Kỹ năng thực hành', icon: '⚡', color: 'var(--cs-green)' },
                    { key: 'attitude', label: 'Thói quen & Tác phong', icon: '🧭', color: 'var(--cs-amber)' }
                ];
                objBox.innerHTML = groups.map(g => {
                    const items = Array.isArray(l.objectives[g.key]) ? l.objectives[g.key] : [];
                    return `
                        <div class="p-4 rounded-2xl cs-card-soft space-y-2">
                            <div class="text-xs font-extrabold uppercase tracking-wider font-mono flex items-center gap-1.5" style="color:${g.color};">
                                <span>${g.icon}</span> <span>${g.label}</span>
                            </div>
                            <ul class="space-y-1.5 text-xs sm:text-[13px] cs-body leading-relaxed list-disc list-inside">
                                ${items.map(it => `<li>${escapeHtml(it)}</li>`).join('')}
                            </ul>
                        </div>
                    `;
                }).join('');
            }

            const tipsBox = document.getElementById('guideHandTipsGrid');
            if (tipsBox && l.hand_tips) {
                const entries = Object.entries(l.hand_tips);
                tipsBox.innerHTML = entries.map(([k, v]) => `
                    <div class="p-3.5 rounded-2xl cs-card-soft space-y-1">
                        <div class="text-xs font-mono font-extrabold uppercase cs-accent">${escapeHtml(k.replace(/_/g, ' '))}</div>
                        <div class="text-xs sm:text-[13px] cs-body leading-relaxed">${escapeHtml(v)}</div>
                    </div>
                `).join('');
            }
        }

        function setTelexMode(enabled) {
            telexEnabled = !!enabled;
            const lbl = document.getElementById('telexModeLabel');
            const btn = document.getElementById('btnToggleTelexMode');
            if (lbl) lbl.textContent = telexEnabled ? 'Telex: BẬT' : 'Telex: TẮT';
            if (btn) btn.style.borderColor = telexEnabled ? 'var(--cs-green)' : 'var(--cs-border-strong)';
        }

        function setPromptLanguage(lang, shouldFetch = true) {
            selectedPromptLang = (lang === 'en') ? 'en' : 'vi';
            const btnVi = document.getElementById('btnLangVi');
            const btnEn = document.getElementById('btnLangEn');
            if (btnVi) {
                btnVi.className = (selectedPromptLang === 'vi')
                    ? 'px-2.5 py-1 rounded-lg font-bold cs-btn-primary transition cursor-pointer inline-flex items-center gap-1'
                    : 'px-2.5 py-1 rounded-lg cs-muted hover:cs-text transition cursor-pointer inline-flex items-center gap-1';
            }
            if (btnEn) {
                btnEn.className = (selectedPromptLang === 'en')
                    ? 'px-2.5 py-1 rounded-lg font-bold cs-btn-primary transition cursor-pointer inline-flex items-center gap-1'
                    : 'px-2.5 py-1 rounded-lg cs-muted hover:cs-text transition cursor-pointer inline-flex items-center gap-1';
            }
            // Đề Tiếng Việt -> tự động bật VN Telex; Đề Tiếng Anh -> tự động tắt VN Telex
            setTelexMode(selectedPromptLang === 'vi');
            if (shouldFetch) {
                fetchNewDynamicPassage();
            }
        }

        function toggleTelexMode() {
            setTelexMode(!telexEnabled);
            focusTypingInput();
        }

        function toggleVirtualKeyboardVisibility() {
            isVirtualKeyboardVisible = !isVirtualKeyboardVisible;
            const wrap = document.getElementById('virtualKeyboardBodyWrap');
            const btn = document.getElementById('btnToggleVkVis');
            if (wrap) wrap.classList.toggle('hidden', !isVirtualKeyboardVisible);
            if (btn) btn.textContent = isVirtualKeyboardVisible ? 'Hiện phím ảo' : 'Ẩn phím ảo';
            if (isVirtualKeyboardVisible && btn) btn.textContent = 'Ẩn phím ảo';
            focusTypingInput();
        }

        async function fetchNewDynamicPassage() {
            clearInterval(timerInterval);
            isTypingActive = false;
            hasStartedTyping = false;

            const inp = document.getElementById('hiddenTypingInput');
            if (inp) inp.value = '';

            const box = document.getElementById('typingTextContainer');
            if (box) box.innerHTML = `<span class="text-sky-400 font-mono animate-pulse">🎲 Đang tự sinh đề bài mới cho Bài ${activeLessonId}...</span>`;

            try {
                const res = await fetch(`${API_URL}?action=generate_passage&lesson_id=${activeLessonId}&lang=${encodeURIComponent(selectedPromptLang)}`);
                const data = await res.json();
                if (data.offline) {
                    const lesson = ALL_LESSONS[activeLessonId];
                    const words = lesson.sample_words;
                    data.title = lesson.title;
                    data.text = (Array.isArray(words) ? words.join(' ') : words) || lesson.base_chars || lesson.title;
                }
                if (data.success) {
                    currentPassage = { title: data.title, text: data.text };
                    renderPassageChars(data.text);
                } else if (box) {
                    box.innerHTML = `<span class="text-rose-400">Lỗi sinh đề: ${escapeHtml(data.message)}</span>`;
                }
            } catch (err) {
                console.error(err);
                const fallbackText = (selectedPromptLang === 'en')
                    ? "A journey of a thousand miles begins with a single step, and a skilled programmer begins with accurate keystrokes."
                    : "Hành trình vạn dặm bắt đầu từ một bước chân, và một lập trình viên tài năng bắt đầu từ những nhịp gõ phím chuẩn xác.";
                currentPassage = { title: "Luyện gõ", text: fallbackText };
                renderPassageChars(fallbackText);
            }

            resetStatsDisplay();
        }

        function renderPassageChars(text) {
            targetChars = Array.from(text.normalize('NFC'));
            currentCharIndex = 0;
            typedCorrectCount = 0;
            typedErrorCount = 0;
            totalKeystrokes = 0;

            const inp = document.getElementById('hiddenTypingInput');
            if (inp) inp.value = '';

            const box = document.getElementById('typingTextContainer');
            if (box) {
                box.innerHTML = targetChars.map((ch, idx) => {
                    let displayChar = ch === ' ' ? '&nbsp;' : escapeHtml(ch);
                    let cls = (idx === 0) ? 'char-current' : 'char-pending';
                    return `<span id="char-${idx}" class="${cls}">${displayChar}</span>`;
                }).join('');
            }

            updateVirtualKeyboardHighlight();
            focusTypingInput();
        }

        // =========================================================
        // 2. XỬ LÝ SỰ KIỆN GÕ PHÍM & TÍNH ĐIỂM THỜI GIAN THỰC
        // =========================================================
        function handleTypingInput(e) {
            if (!currentPassage || !currentPassage.text) return;
            if (!hasStartedTyping) startTypingSession();

            const inp = document.getElementById('hiddenTypingInput');
            let rawVal = inp.value;

            if (telexEnabled && !isComposing && rawVal) {
                const transformed = fullTelexTransform(rawVal);
                if (transformed !== rawVal) {
                    const pos = inp.selectionStart;
                    const diff = transformed.length - rawVal.length;
                    inp.value = transformed;
                    const newPos = Math.max(0, pos + diff);
                    inp.setSelectionRange(newPos, newPos);
                    rawVal = transformed;
                }
            }

            const typed = (rawVal || '').normalize('NFC');
            const original = (currentPassage.text || '').normalize('NFC');

            const lastSpaceIdx = typed.lastIndexOf(' ');
            const currentWordStart = lastSpaceIdx === -1 ? 0 : lastSpaceIdx + 1;
            let origWordEnd = original.indexOf(' ', currentWordStart);
            if (origWordEnd === -1) origWordEnd = original.length;

            const currentTypedWord = typed.slice(currentWordStart);
            const currentOrigWord = original.slice(currentWordStart, origWordEnd);
            const strippedTyped = stripVietnamese(currentTypedWord);
            const strippedOrig = stripVietnamese(currentOrigWord);
            const isCurrentWordValidPrefix = strippedTyped.length > 0 && strippedOrig.startsWith(strippedTyped);

            let correctCount = 0;
            let errorCount = 0;

            for (let i = 0; i < targetChars.length; i++) {
                const span = document.getElementById(`char-${i}`);
                if (!span) continue;

                if (i < typed.length) {
                    if (typed[i] === original[i]) {
                        span.className = 'char-correct';
                        correctCount++;
                    } else if (i >= currentWordStart && isCurrentWordValidPrefix) {
                        span.className = 'char-composing';
                        correctCount++;
                    } else if (i === typed.length - 1 && isVietnameseBaseVowel(typed[i], original[i])) {
                        span.className = 'char-composing';
                        correctCount++;
                    } else {
                        span.className = 'char-wrong';
                        errorCount++;
                    }
                } else if (i === typed.length) {
                    span.className = 'char-current';
                } else {
                    span.className = 'char-pending';
                }
            }

            typedCorrectCount = correctCount;
            typedErrorCount = errorCount;
            totalKeystrokes = Math.max(typed.length, totalKeystrokes);
            currentCharIndex = typed.length;

            if (currentCharIndex < targetChars.length) {
                updateVirtualKeyboardHighlight();
            }
            updateLiveStats();

            if (typed.length >= original.length) {
                finishTypingSession();
            }
        }

        function handleTypingKeydown(e) {}

        function updateVirtualKeyboardHighlight() {
            document.querySelectorAll('.v-key.key-active').forEach(k => k.classList.remove('key-active'));
            if (currentCharIndex >= targetChars.length) return;
            const nextChar = targetChars[currentCharIndex].toLowerCase();
            const lookupKey = (nextChar === ' ') ? ' ' : nextChar;

            const keyEl = document.querySelector(`.v-key[data-key="${lookupKey}"]`);
            if (keyEl) keyEl.classList.add('key-active');

            const fingerCode = FINGER_MAP[lookupKey] || 'thumb';
            const fingerName = FINGER_NAME_VI[fingerCode] || 'Ngón tay';
            const keyDisp = (nextChar === ' ') ? 'Phím Cách (Space)' : `Phím "${nextChar.toUpperCase()}"`;
            const ind = document.getElementById('keyboardFingerIndicator');
            if (ind) ind.innerHTML = `<span class="cs-accent">${fingerName}</span> &rarr; <strong style="color:var(--cs-amber);">${keyDisp}</strong>`;
        }

        function setTypingDuration(seconds) {
            selectedDuration = seconds;
            [30, 60, 120, 180, 0].forEach(s => {
                const btn = document.getElementById(`btnDur${s}`);
                if (btn) {
                    btn.className = (s === seconds)
                        ? 'px-2.5 py-1 rounded-lg font-bold cs-btn-primary transition cursor-pointer'
                        : 'px-2.5 py-1 rounded-lg cs-muted hover:cs-text transition cursor-pointer';
                }
            });
            restartTypingSession();
        }

        function formatElapsedClock(totalSec) {
            const s = Math.max(0, Math.floor(totalSec));
            const mm = String(Math.floor(s / 60)).padStart(2, '0');
            const ss = String(s % 60).padStart(2, '0');
            return `${mm}:${ss}`;
        }

        function startTypingSession() {
            hasStartedTyping = true;
            isTypingActive = true;
            startTime = Date.now();
            timeLeft = selectedDuration > 0 ? selectedDuration : 0;
            if (window.TeenSchoolsExamLock) {
                window.TeenSchoolsExamLock.activateForCourse({
                    courseKey: 'gophim',
                    lessonId: activeLessonId,
                    allowTyping: true
                });
            }

            clearInterval(timerInterval);
            timerInterval = setInterval(() => {
                if (selectedDuration > 0) {
                    timeLeft--;
                    document.getElementById('liveTimerDisplay').textContent = `${timeLeft}s`;
                    if (timeLeft <= 0) finishTypingSession();
                } else {
                    const elapsed = Math.floor((Date.now() - startTime) / 1000);
                    document.getElementById('liveTimerDisplay').textContent = formatElapsedClock(elapsed);
                }
                updateLiveStats();
            }, 1000);
        }

        function updateLiveStats() {
            const elapsedSeconds = Math.max(1, (Date.now() - startTime) / 1000);
            const elapsedMinutes = elapsedSeconds / 60;
            const cpm = Math.round(typedCorrectCount / elapsedMinutes);
            const wpm = Math.round(cpm / 5);

            let accuracy = 100.0;
            if (totalKeystrokes > 0) {
                accuracy = Math.round((typedCorrectCount / totalKeystrokes) * 1000) / 10;
            }
            const l = ALL_LESSONS[activeLessonId] || { target_wpm: 20, target_acc: 70 };
            const calc = computeTypingScore10(l, wpm, accuracy, totalKeystrokes, false);

            document.getElementById('liveWpmDisplay').textContent = wpm;
            document.getElementById('liveCpmDisplay').textContent = cpm;
            document.getElementById('liveAccuracyDisplay').textContent = `${accuracy.toFixed(1)}%`;
            document.getElementById('liveScore10Display').textContent = calc.score10.toFixed(1);
        }

        function resetStatsDisplay() {
            clearInterval(timerInterval);
            hasStartedTyping = false;
            isTypingActive = false;
            timeLeft = selectedDuration > 0 ? selectedDuration : 0;
            document.getElementById('liveTimerDisplay').textContent = selectedDuration > 0 ? `${selectedDuration}s` : '00:00';
            document.getElementById('liveWpmDisplay').textContent = '0';
            document.getElementById('liveCpmDisplay').textContent = '0';
            document.getElementById('liveAccuracyDisplay').textContent = '100%';
            document.getElementById('liveScore10Display').textContent = '10.0';
        }

        function restartTypingSession() {
            renderPassageChars(currentPassage.text);
            resetStatsDisplay();
        }

        // =========================================================
        // 3. HOÀN THÀNH LƯỢT GÕ & LƯU VÀO BẢNG ĐIỂM
        // =========================================================
        async function finishTypingSession() {
            clearInterval(timerInterval);
            isTypingActive = false;
            if (window.TeenSchoolsExamLock && typeof window.TeenSchoolsExamLock.deactivate === 'function') window.TeenSchoolsExamLock.deactivate(false);

            const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTime) / 1000));
            const elapsedMinutes = elapsedSeconds / 60;
            const cpm = Math.round(typedCorrectCount / elapsedMinutes);
            const wpm = Math.round(cpm / 5);

            let accuracy = 100.0;
            if (totalKeystrokes > 0) {
                accuracy = Math.round((typedCorrectCount / totalKeystrokes) * 1000) / 10;
            }
            const l = ALL_LESSONS[activeLessonId] || { target_wpm: 20, target_acc: 70 };
            const localCalc = computeTypingScore10(l, wpm, accuracy, totalKeystrokes, true);
            let finalScore10 = localCalc.score10;
            let finalPassed = localCalc.isPassed;
            let finalReason = localCalc.floorReason;

            try {
                const payload = {
                    lesson_id: activeLessonId,
                    wpm: wpm,
                    cpm: cpm,
                    accuracy: accuracy,
                    score_10: localCalc.score10,
                    scale_mode: activeScaleKey,
                    duration_seconds: elapsedSeconds,
                    total_chars: totalKeystrokes,
                    correct_chars: typedCorrectCount,
                    error_chars: typedErrorCount,
                    passage_title: currentPassage.title
                };

                const res = await fetch(`${API_URL}?action=save_result`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const result = await res.json();

                if (result.success) {
                    if (typeof result.score_10 !== 'undefined') finalScore10 = parseFloat(result.score_10);
                    if (typeof result.is_passed !== 'undefined') finalPassed = !!result.is_passed;
                    if (result.floor_reason) finalReason = result.floor_reason;
                }

                if (finalPassed && finalScore10 >= 8.5 && typeof confetti === 'function') {
                    confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
                }

                if (result.unlocked_next && result.next_lesson_id) {
                    if (!unlockedLessons.includes(result.next_lesson_id)) {
                        unlockedLessons.push(result.next_lesson_id);
                    }
                }

                showResultModal(finalScore10, wpm, accuracy, elapsedSeconds, finalPassed, finalReason);
                loadUserProgress();
            } catch (err) {
                console.error('Lỗi lưu điểm:', err);
                showResultModal(finalScore10, wpm, accuracy, elapsedSeconds, finalPassed, finalReason);
            }
        }

        function showResultModal(score10, wpm, accuracy, durationSec, isPassed, floorReason = '') {
            document.getElementById('modalLessonName').textContent = `KẾT QUẢ BÀI ${activeLessonId} • ${ALL_LESSONS[activeLessonId]?.title || ''}`;
            document.getElementById('modalScore10').innerHTML = `${score10.toFixed(1)} <span class="text-xl font-normal cs-muted">/ 10đ</span>`;
            document.getElementById('modalWpm').textContent = `${wpm} WPM`;
            document.getElementById('modalAccuracy').textContent = `${accuracy.toFixed(1)}%`;
            document.getElementById('modalDuration').textContent = `${durationSec}s`;

            let rank = 'XUẤT SẮC';
            if (!isPassed) rank = 'CHƯA ĐẠT ⚠️';
            else if (score10 >= 9.0) rank = 'XUẤT SẮC ⭐⭐⭐';
            else if (score10 >= 8.0) rank = 'GIỎI ⭐⭐';
            else rank = 'ĐẠT YÊU CẦU ⭐';

            const rankEl = document.getElementById('modalRankText');
            rankEl.textContent = `XẾP LOẠI: ${rank}`;

            const msgEl = document.getElementById('modalResultMessage');
            if (isPassed) {
                msgEl.innerHTML = `<span style="color:var(--cs-green);" class="font-bold">🎉 Chúc mừng!</span> Em đã đạt điều kiện hoàn thành bài và mở khóa bài tiếp theo! Điểm số đã lưu vào sổ điểm.`;
                document.getElementById('btnModalNextLesson').classList.remove('hidden');
            } else if (floorReason) {
                msgEl.innerHTML = `<span style="color:var(--cs-amber);" class="font-bold">${escapeHtml(floorReason)}</span>`;
                document.getElementById('btnModalNextLesson').classList.add('hidden');
            } else {
                const l = ALL_LESSONS[activeLessonId] || { target_wpm: 20, target_acc: 70 };
                msgEl.innerHTML = `<span style="color:var(--cs-amber);" class="font-bold">Em chưa đạt &ge; 7.0 điểm.</span> Hãy rèn tốc độ &ge; ${getEffectiveTargetWpm(l)} WPM và chính xác &ge; ${l.target_acc}% để mở khóa bài tiếp theo nhé!`;
                document.getElementById('btnModalNextLesson').classList.add('hidden');
            }

            document.getElementById('resultModal').classList.remove('hidden');
        }

        function closeResultModal() {
            document.getElementById('resultModal').classList.add('hidden');
        }

        function handleNextLessonAfterPass() {
            closeResultModal();
            if (activeLessonId < TOTAL_LESSONS) {
                openLearnerLesson(activeLessonId + 1, 'guide');
            }
        }

        // =========================================================
        // 4. TẢI TIẾN ĐỘ, BẢNG ĐIỂM & LỊCH SỬ HỌC SINH (15 BÀI)
        // =========================================================
        async function loadUserProgress() {
            try {
                const res = await fetch(`${API_URL}?action=get_progress`);
                const data = await res.json();
                if (!data.success) return;

                userProgress = data.lessons || {};
                if (data.pass_scores && typeof data.pass_scores === 'object') {
                    lessonPassScores = data.pass_scores;
                    syncPassScoreLabels();
                }
                unlockedLessons = __TSD_hoc_gophim[18];
                for (let i = 1; i <= TOTAL_LESSONS; i++) {
                    if (!__TSD_hoc_gophim[19] && userProgress[i] && userProgress[i].is_unlocked) {
                        if (!unlockedLessons.includes(i)) unlockedLessons.push(i);
                    }
                }
                if (IS_TEACHER) {
                    unlockedLessons = Array.from({ length: TOTAL_LESSONS }, (_, i) => i + 1);
                }

                // Cập nhật metrics Hero + SVG Progress Ring
                const completedCnt = parseInt(data.completed_count || 0, 10);
                const totalCnt = parseInt(data.total_lessons || TOTAL_LESSONS, 10) || TOTAL_LESSONS;
                const pct = Math.min(100, Math.round((completedCnt / totalCnt) * 100));

                document.getElementById('statCompletedLessons').textContent = `${completedCnt}/${totalCnt}`;
                document.getElementById('statAvgScore').textContent = `${parseFloat(data.avg_score_10 || 0).toFixed(1)} / 10`;
                document.getElementById('statMaxWpm').textContent = `${data.max_wpm || 0} WPM`;
                document.getElementById('statAvgAccuracy').textContent = `${parseFloat(data.avg_accuracy || 0).toFixed(1)}%`;

                const ring = document.getElementById('heroProgressCircle');
                const ringTxt = document.getElementById('heroPercentText');
                if (ring) {
                    const circ = 263.89;
                    ring.style.strokeDashoffset = (circ - (pct / 100) * circ).toFixed(2);
                }
                if (ringTxt) ringTxt.textContent = `${pct}%`;

                // Đồng bộ cả Trang chủ & Learner rail
                renderCourseHomeModules();
                renderChapterBars();
                renderRailSyllabus();
                updateHomeResumeBanner();

                // Tạo bảng điểm 15 bài đồng thời cho Home & Step 3
                let html = '';
                for (let i = 1; i <= TOTAL_LESSONS; i++) {
                    const l = ALL_LESSONS[i];
                    const p = userProgress[i] || {};
                    const isDone = p.is_completed;
                    const isUnlocked = p.is_unlocked || unlockedLessons.includes(i) || IS_TEACHER;
                    const score = parseFloat(p.score_10 || 0) || 0;
                    const wpm = parseInt(p.wpm || 0, 10) || 0;
                    const acc = parseFloat(p.accuracy || 0) || 0;

                    let statusBadge = `<span class="px-2 py-0.5 rounded text-xs cs-card-soft cs-muted font-bold">🔒 Khóa</span>`;
                    if (isDone) {
                        statusBadge = `<span class="px-2.5 py-1 rounded-lg font-bold text-xs" style="background:var(--cs-green-soft);color:var(--cs-green);">✓ Đã Hoàn Thành</span>`;
                    } else if (isUnlocked) {
                        statusBadge = `<span class="px-2.5 py-1 rounded-lg font-bold text-xs" style="background:var(--cs-accent-soft);color:var(--cs-accent);">● Đang Rèn Luyện</span>`;
                    }

                    html += `
                        <tr class="hover:bg-sky-500/5 transition ${isUnlocked ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}" onclick="openLearnerLesson(${i}, 'practice')">
                            <td class="p-3 font-sans">
                                <span class="font-bold cs-text block">Bài ${String(i).padStart(2,'0')}: ${escapeHtml(l.title)}</span>
                                <span class="text-xs cs-muted line-clamp-1">${escapeHtml(l.subtitle)}</span>
                            </td>
                            <td class="p-3 text-center cs-muted">&ge; ${getEffectiveTargetWpm(l)} WPM</td>
                            <td class="p-3 text-center font-bold" style="color:var(--cs-green);">${wpm > 0 ? wpm + ' WPM' : '--'}</td>
                            <td class="p-3 text-center cs-accent">${acc > 0 ? acc.toFixed(1) + '%' : '--'}</td>
                            <td class="p-3 text-center">
                                <span class="px-2.5 py-1 rounded-lg font-bold text-sm" style="${score >= 7.0 ? 'background:var(--cs-amber-soft);color:var(--cs-amber);' : 'color:var(--cs-muted);'}">
                                    ${score > 0 ? score.toFixed(1) + 'đ' : '--'}
                                </span>
                            </td>
                            <td class="p-3 text-center">${statusBadge}</td>
                        </tr>
                    `;
                }
                document.querySelectorAll('.js-lessons-grade-body').forEach(tb => { tb.innerHTML = html; });
            } catch (err) {
                console.error(err);
            }
        }

        async function loadUserHistory() {
            try {
                const res = await fetch(`${API_URL}?action=get_history`);
                const data = await res.json();
                if (!data.success) return;

                let html = '';
                if (!data.history || data.history.length === 0) {
                    html = `<tr><td colspan="7" class="p-6 text-center cs-muted">Chưa có lịch sử lượt gõ nào. Hãy bắt đầu luyện tập ngay!</td></tr>`;
                } else {
                    html = data.history.map(row => `
                        <tr class="hover:bg-sky-500/5 transition">
                            <td class="p-3 cs-muted text-xs">${escapeHtml(row.submitted_at)}</td>
                            <td class="p-3 font-sans font-semibold cs-text">Bài ${row.lesson_id}: ${escapeHtml(row.passage_title || 'Luyện gõ')}</td>
                            <td class="p-3 text-center cs-body">${row.duration_seconds}s</td>
                            <td class="p-3 text-center font-bold" style="color:var(--cs-green);">${row.wpm} WPM</td>
                            <td class="p-3 text-center cs-accent">${parseFloat(row.accuracy).toFixed(1)}%</td>
                            <td class="p-3 text-center">
                                <span class="px-2 py-0.5 rounded font-bold text-xs" style="${parseFloat(row.score_10) >= 7.0 ? 'background:var(--cs-amber-soft);color:var(--cs-amber);' : 'color:var(--cs-muted);'}">
                                    ${parseFloat(row.score_10).toFixed(1)} / 10đ
                                </span>
                            </td>
                            <td class="p-3 text-center">
                                ${row.is_passed == 1 ? '<span style="color:var(--cs-green);" class="font-bold">✓ Đạt</span>' : '<span class="cs-muted">Chưa đạt</span>'}
                            </td>
                        </tr>
                    `).join('');
                }
                document.querySelectorAll('.js-history-body').forEach(tb => { tb.innerHTML = html; });
            } catch (err) {
                console.error(err);
            }
        }

        let leaderboardScope = 'school';

        function setLeaderboardScope(scope) {
            leaderboardScope = (scope === 'class') ? 'class' : 'school';
            document.querySelectorAll('.js-lb-scope-class').forEach(b => {
                b.className = 'js-lb-scope-class px-2.5 py-1 rounded-lg cursor-pointer ' + (leaderboardScope === 'class' ? 'font-bold cs-btn-primary' : 'cs-muted');
            });
            document.querySelectorAll('.js-lb-scope-school').forEach(b => {
                b.className = 'js-lb-scope-school px-2.5 py-1 rounded-lg cursor-pointer ' + (leaderboardScope === 'school' ? 'font-bold cs-btn-primary' : 'cs-muted');
            });
            loadLeaderboard();
        }

        async function loadLeaderboard() {
            try {
                const lidVal = parseInt(document.getElementById('lbLessonFilterSelect')?.value || '0', 10) || 0;
                const res = await fetch(`${API_URL}?action=get_leaderboard&scope=${leaderboardScope}&lesson_id=${lidVal}`);
                const data = await res.json();
                if (!data.success) return;

                let html = '';
                if (!data.leaderboard || data.leaderboard.length === 0) {
                    html = `<tr><td colspan="6" class="p-6 text-center cs-muted">Chưa có học sinh nào ghi nhận thành tích ở chế độ này.</td></tr>`;
                } else {
                    html = data.leaderboard.map((row, idx) => {
                        let rankIcon = `#${idx + 1}`;
                        if (idx === 0) rankIcon = '🥇 1';
                        else if (idx === 1) rankIcon = '🥈 2';
                        else if (idx === 2) rankIcon = '🥉 3';

                        return `
                            <tr class="hover:bg-sky-500/5 transition ${row.is_me ? 'bg-sky-500/10' : ''}">
                                <td class="p-3 text-center font-bold ${idx < 3 ? 'text-base' : 'cs-muted'}" style="${idx < 3 ? 'color:var(--cs-amber);' : ''}">${rankIcon}</td>
                                <td class="p-3 font-sans font-bold cs-text flex items-center gap-2 flex-wrap">
                                    <span class="w-6 h-6 rounded-full flex items-center justify-center text-xs cs-accent shrink-0" style="background:var(--cs-accent-soft);">👤</span>
                                    <span>${escapeHtml(row.player_name)}</span>
                                    ${row.is_me ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-mono cs-btn-primary">Bạn</span>' : ''}
                                    ${row.class_label ? `<span class="text-[11px] font-mono cs-muted">(${escapeHtml(row.class_label)})</span>` : ''}
                                </td>
                                <td class="p-3 text-center font-bold" style="color:var(--cs-green);">${row.wpm} WPM</td>
                                <td class="p-3 text-center cs-accent">${parseFloat(row.accuracy).toFixed(1)}%</td>
                                <td class="p-3 text-center font-bold" style="color:var(--cs-amber);">${row.score} pts</td>
                                <td class="p-3 text-center cs-body">${lidVal > 0 ? (row.is_passed ? `<span style="color:var(--cs-green);font-weight:700;">${Number(row.lesson_score || 0).toFixed(1)}đ • Đạt</span>` : `${Number(row.lesson_score || 0).toFixed(1)}đ`) : `${row.completed_lessons || 0}/${TOTAL_LESSONS} bài`}</td>
                            </tr>
                        `;
                    }).join('');
                }
                document.querySelectorAll('.js-leaderboard-body').forEach(tb => { tb.innerHTML = html; });
            } catch (err) {
                console.error(err);
            }
        }

        function switchGradebookTab(tab) {
            const tabs = ['lessons', 'history', 'leaderboard'];
            tabs.forEach(t => {
                const btn = document.getElementById(`tabBtn${t.charAt(0).toUpperCase() + t.slice(1)}`);
                const content = document.getElementById(`tabContent${t.charAt(0).toUpperCase() + t.slice(1)}`);
                if (t === tab) {
                    if (btn) btn.className = 'px-3 py-1.5 rounded-lg font-bold cs-btn-primary transition cursor-pointer';
                    if (content) content.classList.remove('hidden');
                } else {
                    if (btn) btn.className = 'px-3 py-1.5 rounded-lg cs-muted hover:cs-text transition cursor-pointer';
                    if (content) content.classList.add('hidden');
                }
            });

            if (tab === 'history') loadUserHistory();
            if (tab === 'leaderboard') loadLeaderboard();
        }

        function switchMethodTab(method) {
            const btnT = document.getElementById('btnTabTelex');
            const btnV = document.getElementById('btnTabVni');
            const tabT = document.getElementById('tableTelexDisplay');
            const tabV = document.getElementById('tableVniDisplay');

            if (method === 'telex') {
                btnT.className = 'px-2.5 py-1 rounded-md font-bold cs-btn-primary cursor-pointer';
                btnV.className = 'px-2.5 py-1 rounded-md font-bold cs-muted cursor-pointer';
                tabT.classList.remove('hidden');
                tabV.classList.add('hidden');
            } else {
                btnV.className = 'px-2.5 py-1 rounded-md font-bold cs-btn-primary cursor-pointer';
                btnT.className = 'px-2.5 py-1 rounded-md font-bold cs-muted cursor-pointer';
                tabV.classList.remove('hidden');
                tabT.classList.add('hidden');
            }
        }

        function toggleHandPositionModal() {
            const m = document.getElementById('handPositionModal');
            m.classList.toggle('hidden');
        }

        function escapeHtml(str) {
            if (!str) return '';
            return String(str).replace(/[&<>"']/g, m => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
            }[m]));
        }
        document.addEventListener('DOMContentLoaded', async () => {
            if (window.TeenSchoolsExamLock) {
                window.tsTypingAntiCheatEnabled = await window.TeenSchoolsExamLock.fetchCourseSetting('gophim', 0, 0);
                window.TeenSchoolsExamLock.mountTeacherToggle('gophim', { isTeacher: typeof IS_TEACHER !== 'undefined' ? IS_TEACHER : __TSD_hoc_gophim[20] });
            }
        });
    