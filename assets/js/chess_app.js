/**
 * TeenSchools Chess App Controller v2.0
 * - Tháp 10 cấp TeenSchools + Đổi đối thủ trực tiếp từ thẻ đối thủ (#inMatchBotMenu)
 * - Solo 1-1 Online (Tạo phòng mã 6 ký tự, link mời bạn, ghép trận nhanh, đồng hồ 30s/nước)
 * - Solo 1-1 Tại chỗ + Luyện Tập AI (Undo, Gợi ý AI, Thanh đánh giá)
 * - Bàn cờ nền bàn học TeenSchools + Viền tọa độ bên ngoài (a-h, 1-8)
 * - Song ngữ VI/EN + Chuyển Sáng/Tối + Âm thanh Web Audio + Toast nhắc Khách
 */
(function (global) {
  'use strict';

  const {
    TSChessGame,
    TSChessAI,
    FILES,
    RANKS,
    PIECE_NAME_VI,
    PIECE_TIP_VI,
    sqToAlgebraic,
  } = global.TSChessEngine;

  const {
    getPieceSvg,
    getBotAvatar,
    TOWER_BOTS,
    RULES_CHAPTERS,
    renderMiniBoardSvg,
  } = global.TSChessAssets;

  // =========================================================================
  // 1. TỪ ĐIỂN SONG NGỮ VI / EN
  // =========================================================================
  const I18N = {
    vi: {
      gameTitle: 'Cờ Vua <span class="chess-brand">TeenSchools</span>',
      boardPill: 'Bàn 8×8 · quân cờ hiện đại · chiếu hết là thắng',
      modeTower: 'Cày top',
      modeSolo: 'Solo 1-1',
      modePractice: 'Luyện AI',
      rulesBtn: 'Luật chơi',
      soundOn: 'Tắt tiếng',
      soundOff: 'Bật tiếng',
      towerTitle: 'Tháp Danh Hiệu 10 Cấp TeenSchools',
      towerDesc: 'Thắng Cấp <em>n</em> nhận <strong>n × 100 điểm</strong> (phá đảo 10 cấp = <strong>5.500 điểm</strong>; thắng lặp Quán quân Cấp 10 cộng thêm <strong>+1.000 điểm</strong> mỗi ván). Hòa đánh lại cấp cũ, thua hoặc hết 60s/nước sẽ chốt điểm lượt!',
      onlineTitle: 'Đấu Solo 1-1 Online Với Bạn Bè',
      onlineDesc: 'Ghép trận nhanh với học sinh TeenSchools hoặc tạo phòng riêng lấy mã 6 ký tự mời bạn vào đấu ngay!',
      localTitle: 'Đấu 2 Người Tại Chỗ',
      autoQueen: 'Tự phong Hậu',
      rulesSectionTitle: 'Luật chơi Cờ Vua có hình minh họa (12 Chương)',
      rulesSectionSub: 'Bấm vào từng thẻ để mở hướng dẫn tương tác kèm bàn cờ mô phỏng chi tiết.',
      readFromStart: 'Đọc từ đầu ›',
      leaderboardTitle: 'Top leo tháp',
      periodAll: 'Tất cả',
      periodWeek: 'Tuần này',
      periodToday: 'Hôm nay',
      colPlayer: 'Người chơi',
      colScore: 'Điểm',
      profileTitle: 'Hồ sơ kỳ thủ',
      signIn: 'Đăng nhập',
      signUp: 'Đăng ký',
      guestBannerText: 'Chế độ <strong>Khách</strong> — mọi tính năng đều mở tự do nhưng điểm Leo Tháp và cấp mở khóa sẽ không lưu lên Bảng Vàng.',
      yourTurn: 'Lượt bạn',
      oppTurn: 'Lượt đối thủ',
      thinking: 'Đang nghĩ...',
      resign: 'Nhận thua',
      confirmResign: 'Chắc thua?',
    },
    en: {
      gameTitle: 'Chess Arena <span class="chess-brand">TeenSchools</span>',
      boardPill: '8×8 Board · Modern Pieces · Checkmate to Win',
      modeTower: 'Ranked',
      modeSolo: 'Solo 1-1',
      modePractice: 'AI Lab',
      rulesBtn: 'Rules',
      soundOn: 'Mute',
      soundOff: 'Unmute',
      towerTitle: 'TeenSchools 10-Level Tower',
      towerDesc: 'Win Level <em>n</em> for <strong>n × 100 pts</strong> (clear all 10 = <strong>5,500 pts</strong>; repeat Level 10 Champion for <strong>+1,000 pts</strong> each). Draw replays the level; loss or 60s timeout ends the run.',
      onlineTitle: 'Online Solo 1-1 vs Friends',
      onlineDesc: 'Quick-match another TeenSchools player or create a private 6-character room code to invite friends!',
      localTitle: 'Local 2-Player Pass & Play',
      autoQueen: 'Auto-Queen',
      rulesSectionTitle: 'Illustrated Chess Rules (12 Chapters)',
      rulesSectionSub: 'Click any card to open interactive board diagrams and step-by-step explanations.',
      readFromStart: 'Read from start ›',
      leaderboardTitle: 'Tower Leaderboard',
      periodAll: 'All time',
      periodWeek: 'This week',
      periodToday: 'Today',
      colPlayer: 'Player',
      colScore: 'Score',
      profileTitle: 'Player Profile',
      signIn: 'Sign in',
      signUp: 'Sign up',
      guestBannerText: '<strong>Guest mode</strong> — all modes are open, but Tower scores and unlocked levels will not be saved to the Leaderboard.',
      yourTurn: 'Your turn',
      oppTurn: 'Opponent',
      thinking: 'Thinking...',
      resign: 'Resign',
      confirmResign: 'Sure?',
    },
  };

  // =========================================================================
  // 2. WEB AUDIO SYNTHESIZER
  // =========================================================================
  class ChessSFX {
    constructor() {
      this.ctx = null;
      this.enabled = localStorage.getItem('ts_chess_sound') !== '0';
    }
    ensureCtx() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    tone(freq, dur, type = 'triangle', vol = 0.14, delay = 0) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    move() { this.tone(240, 0.065, 'triangle', 0.15, 0); this.tone(150, 0.05, 'sine', 0.12, 0.015); }
    capture() { this.tone(360, 0.055, 'sawtooth', 0.11, 0); this.tone(180, 0.09, 'triangle', 0.18, 0.02); }
    castle() { this.tone(260, 0.06, 'triangle', 0.14, 0); this.tone(330, 0.07, 'triangle', 0.14, 0.09); }
    check() { this.tone(660, 0.11, 'sine', 0.16, 0); this.tone(880, 0.16, 'sine', 0.14, 0.08); }
    win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => this.tone(f, 0.22, 'triangle', 0.16, idx * 0.09)); }
    lose() { [392, 349.23, 311.13, 261.63].forEach((f, idx) => this.tone(f, 0.22, 'sine', 0.13, idx * 0.1)); }
    draw() { this.tone(440, 0.15, 'sine', 0.12, 0); this.tone(440, 0.2, 'sine', 0.1, 0.16); }
    click() { this.tone(520, 0.03, 'sine', 0.06, 0); }
  }

  // =========================================================================
  // 3. STATE & BOOTSTRAP
  // =========================================================================
  const CFG = window.TS_CHESS_CONFIG || {
    isLoggedIn: false,
    userName: 'Khách',
    userRole: 'guest',
    highestUnlocked: 1,
    bestScore: 0,
    totalWins: 0,
    inviteRoomCode: '',
    initialLeaderboard: [],
  };

  const sfx = new ChessSFX();
  const game = new TSChessGame();
  const ai = new TSChessAI();

  const state = {
    lang: localStorage.getItem('ts_chess_lang') === 'en' ? 'en' : 'vi',
    mode: 'tower',          // 'tower' | 'pvp' | 'online' | 'practice'
    view: 'lobby',          // 'lobby' | 'match'
    towerLevel: 1,
    highestUnlocked: Math.max(1, Math.min(10, Number(CFG.highestUnlocked) || 1)),
    bestScore: Number(CFG.bestScore) || 0,
    totalWins: Number(CFG.totalWins) || 0,
    runScore: 0,
    runWins: 0,
    runMoves: 0,
    runMaxLevel: 0,
    runId: 0,

    // Match state
    humanColor: 1,          // 1 = White, -1 = Black
    orientation: 1,         // 1 = White bottom, -1 = Black bottom
    selectedSq: -1,
    legalTargets: [],
    lastMove: null,
    hintMove: null,
    aiThinking: false,
    matchOver: false,
    pendingPromo: null,
    autoQueen: localStorage.getItem('ts_chess_autoqueen') === '1',
    boardTheme: localStorage.getItem('ts_chess_theme') || 'cyber',
    showEvalBar: false,
    pvpAutoFlip: false,
    pvpTimeMin: 5,
    practiceLevel: 4,

    // Online Solo 1-1 room state
    onlineRoomCode: '',
    onlineWhiteName: 'Người chơi 1',
    onlineBlackName: 'Người chơi 2',
    onlineStatus: '',       // 'waiting' | 'playing' | 'finished'
    onlinePollTimer: null,
    onlineSyncedMoves: 0,

    // Timers
    moveTimeMax: 60,
    moveTimeLeft: 60,
    pvpClockW: 300,
    pvpClockB: 300,
    timerInterval: null,

    // Resign inline confirm
    resignConfirm: false,
    resignTimer: null,

    // Leaderboard & Rules
    lbPeriod: 'all',
    rulesChapterIdx: 0,

    // Drag state
    dragSq: -1,
    dragGhost: null,
  };

  const $ = (id) => document.getElementById(id);
  const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.vi[k] || k;

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('vi-VN');
  }
  function fmtClock(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showToast(msg, tone = 'info') {
    const host = $('tsChessToastHost');
    if (!host) return;
    const colors = {
      info: 'border-sky-500/45 bg-slate-900/95 text-sky-100',
      success: 'border-emerald-500/45 bg-emerald-950/95 text-emerald-100',
      warn: 'border-amber-500/45 bg-amber-950/95 text-amber-100',
      danger: 'border-rose-500/45 bg-rose-950/95 text-rose-100',
    };
    const el = document.createElement('div');
    el.className = `px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold shadow-2xl backdrop-blur-md transition-opacity duration-300 ${colors[tone] || colors.info}`;
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  function showGuestEndToast(text) {
    if (CFG.isLoggedIn) return;
    const el = $('guestEndToast');
    const txt = $('guestEndToastText');
    if (txt && text) txt.textContent = text;
    if (el) el.classList.remove('hidden');
  }

  function dismissGuestToast() {
    const el = $('guestEndToast');
    if (el) el.classList.add('hidden');
  }

  // =========================================================================
  // 4. NGÔN NGỮ VI/EN & SÁNG/TỐI
  // =========================================================================
  function applyLanguage() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (I18N[state.lang] && I18N[state.lang][key]) {
        el.innerHTML = I18N[state.lang][key];
      }
    });
    const langBtn = $('chessLangBtn');
    if (langBtn) {
      langBtn.textContent = state.lang.toUpperCase();
      langBtn.classList.toggle('bg-orange-500', state.lang === 'en');
      langBtn.classList.toggle('bg-sky-600', state.lang === 'vi');
    }
    updateSoundBtn();
    resetResignButton();
    if (state.view === 'match') renderPlayerCards();
    else if (state.mode === 'tower') renderTowerGrid();
  }

  function toggleLang() {
    state.lang = state.lang === 'vi' ? 'en' : 'vi';
    localStorage.setItem('ts_chess_lang', state.lang);
    sfx.click();
    applyLanguage();
  }

  function toggleSiteTheme() {
    const r = document.documentElement;
    const isLight = r.classList.contains('theme-light');
    if (isLight) {
      r.classList.remove('theme-light', 'light');
      r.classList.add('theme-dark', 'dark');
      r.setAttribute('data-theme', 'dark');
      localStorage.setItem('teenschools_theme', 'dark');
    } else {
      r.classList.remove('theme-dark', 'dark');
      r.classList.add('theme-light', 'light');
      r.setAttribute('data-theme', 'light');
      localStorage.setItem('teenschools_theme', 'light');
    }
    sfx.click();
  }

  // =========================================================================
  // 5. CHUYỂN CHẾ ĐỘ & LOBBY
  // =========================================================================
  function setMode(mode) {
    stopTimer();
    stopOnlinePolling();
    closeInMatchBotMenu();
    state.aiThinking = false;
    state.mode = mode;
    state.view = 'lobby';
    sfx.click();

    document.querySelectorAll('[data-chess-mode]').forEach((btn) => {
      const m = btn.getAttribute('data-chess-mode');
      const active = m === mode || (m === 'pvp' && mode === 'online');
      btn.classList.toggle('ts-mode-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    renderViewVisibility();
    if (mode === 'tower') renderTowerGrid();
    else if (mode === 'pvp' || mode === 'online') renderPvpSetup();
    else if (mode === 'practice') renderPracticeSetup();
  }

  function renderViewVisibility() {
    const isPvpTab = state.mode === 'pvp' || state.mode === 'online';
    $('towerLobbySection').classList.toggle('hidden', !(state.view === 'lobby' && state.mode === 'tower'));
    $('pvpLobbySection').classList.toggle('hidden', !(state.view === 'lobby' && isPvpTab));
    $('practiceLobbySection').classList.toggle('hidden', !(state.view === 'lobby' && state.mode === 'practice'));
    $('matchStageSection').classList.toggle('hidden', state.view !== 'match');
    if (state.view === 'match' && !document.fullscreenElement) {
      $('chessWorkspaceCard').scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function renderTowerGrid() {
    const grid = $('towerBotGrid');
    if (!grid) return;

    $('runScoreBadge').textContent = `${fmtNum(state.runScore)} ${state.lang === 'en' ? 'pts this run' : 'điểm lượt này'}`;
    $('highestUnlockLabel').textContent = `${state.lang === 'en' ? 'Unlocked: Lv.' : 'Đã mở khóa: Cấp '}${state.highestUnlocked}/10`;

    grid.innerHTML = TOWER_BOTS.map((bot) => {
      const unlocked = bot.level <= state.highestUnlocked;
      const isCurrent = bot.level === state.towerLevel;
      const isBoss = bot.level === 10;

      return `
        <button type="button"
          onclick="window.TSChessApp.startTowerLevel(${bot.level})"
          ${unlocked ? '' : 'disabled'}
          class="group relative text-left p-3 rounded-2xl border transition-transform duration-200 flex flex-col gap-2 ${
            unlocked
              ? `bg-gradient-to-br ${bot.bg} ${isCurrent ? 'border-amber-400 ring-2 ring-amber-400/35 shadow-lg shadow-amber-500/15' : 'border-slate-700/70 hover:border-sky-400/60 hover:-translate-y-0.5'} cursor-pointer`
              : 'bg-slate-900/50 border-slate-800/70 opacity-55 cursor-not-allowed grayscale'
          }">
          <div class="flex items-center justify-between gap-1.5">
            <span class="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md ${
              isBoss
                ? 'bg-amber-400/25 text-amber-200 border border-amber-400/50'
                : unlocked
                ? 'bg-slate-950/65 text-sky-300 border border-sky-400/25'
                : 'bg-slate-950/65 text-slate-500 border border-slate-800'
            }">Cấp ${bot.level}</span>
            <span class="text-[10px] font-mono font-bold text-amber-300">+${fmtNum(bot.points)}</span>
          </div>
          <div class="flex items-center gap-2.5">
            <div class="w-10 h-10 rounded-xl overflow-hidden shrink-0 ring-1 ring-white/15 shadow-md">${getBotAvatar(bot)}</div>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-extrabold text-white leading-tight">${escapeHtml(bot.name)}</div>
              <div class="text-[10px] font-mono text-slate-300/85 mt-0.5">Elo ~${bot.elo}</div>
            </div>
          </div>
          <div class="text-[10px] leading-snug pt-1 border-t border-white/10 flex items-center justify-between gap-1">
            <span class="text-slate-300/80">${escapeHtml(bot.title)}</span>
            ${!unlocked ? `<span class="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-[9px] font-bold text-slate-300 whitespace-nowrap shrink-0">Khóa</span>` : `<span class="text-[9px] font-bold text-emerald-300 whitespace-nowrap shrink-0">Sẵn sàng</span>`}
          </div>
        </button>`;
    }).join('');

    const ctaBtn = $('towerPrimaryStartBtn');
    if (ctaBtn) {
      ctaBtn.innerHTML = state.runScore > 0
        ? `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg><span>${state.lang === 'en' ? 'Continue' : 'Tiếp tục'} · ${state.towerLevel}</span>`
        : `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg><span>${state.lang === 'en' ? 'Start' : 'Bắt đầu'}</span>`;
    }
  }

  function renderPvpSetup() {
    document.querySelectorAll('[data-pvp-time]').forEach((btn) => {
      const v = Number(btn.getAttribute('data-pvp-time'));
      btn.classList.toggle('border-amber-400', v === state.pvpTimeMin);
      btn.classList.toggle('bg-amber-500/20', v === state.pvpTimeMin);
      btn.classList.toggle('text-amber-200', v === state.pvpTimeMin);
    });
    const flipCb = $('pvpAutoFlipToggle');
    if (flipCb) flipCb.checked = state.pvpAutoFlip;
    const isWaiting = state.onlineRoomCode !== '' && state.onlineStatus === 'waiting';
    $('onlineWaitingBox').classList.toggle('hidden', !isWaiting);
    $('onlineActionControls').classList.toggle('hidden', isWaiting);
  }

  function renderPracticeSetup() {
    const grid = $('practiceBotGrid');
    if (!grid) return;
    grid.innerHTML = TOWER_BOTS.map((bot) => {
      const sel = bot.level === state.practiceLevel;
      return `
        <button type="button" onclick="window.TSChessApp.selectPracticeLevel(${bot.level})"
          class="p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer ${
            sel ? 'border-sky-400 bg-sky-500/20 ring-2 ring-sky-400/30' : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
          }">
          <div class="w-9 h-9 rounded-lg overflow-hidden shrink-0">${getBotAvatar(bot)}</div>
          <div class="min-w-0">
            <div class="text-xs font-bold text-white">Cấp ${bot.level} · ${escapeHtml(bot.name)}</div>
            <div class="text-[10px] font-mono text-slate-400">Elo ~${bot.elo}</div>
          </div>
        </button>`;
    }).join('');
  }

  // =========================================================================
  // 6. ĐỔI ĐỐI THỦ TRỰC TIẾP TRONG TRẬN (#inMatchBotMenu)
  // =========================================================================
  function toggleInMatchBotMenu() {
    if (state.mode !== 'tower' && state.mode !== 'practice') return;
    const menu = $('inMatchBotMenu');
    if (!menu) return;
    const willOpen = menu.classList.contains('hidden');
    if (!willOpen) {
      menu.classList.add('hidden');
      return;
    }

    const hint = $('inMatchBotHint');
    if (hint) {
      hint.textContent = (!state.matchOver && state.mode === 'tower')
        ? 'Hoàn thành hoặc nhấn Nhận thua ván hiện tại trước khi chuyển đối thủ.'
        : 'Bấm vào một cấp độ đã mở để chuyển sang đấu ngay!';
    }

    const grid = $('inMatchBotMenuGrid');
    if (grid) {
      grid.innerHTML = TOWER_BOTS.map((bot) => {
        const unlocked = state.mode === 'practice' || bot.level <= state.highestUnlocked;
        const active = bot.level === (state.mode === 'tower' ? state.towerLevel : state.practiceLevel);
        return `
          <button type="button" onclick="window.TSChessApp.switchInMatchBot(${bot.level})"
            ${unlocked ? '' : 'disabled'}
            class="p-2 rounded-xl border text-left transition flex items-center gap-2 ${
              unlocked
                ? (active ? 'border-amber-400 bg-amber-500/15 cursor-pointer' : 'border-slate-800 bg-slate-900/80 hover:border-sky-400 cursor-pointer')
                : 'border-slate-800/60 bg-slate-950/60 opacity-45 grayscale cursor-not-allowed'
            }">
            <div class="w-8 h-8 rounded-lg overflow-hidden shrink-0">${getBotAvatar(bot)}</div>
            <div class="min-w-0">
              <div class="text-[11px] font-bold text-white truncate">Cấp ${bot.level}</div>
              <div class="text-[10px] text-slate-400 truncate">${escapeHtml(bot.name)}</div>
            </div>
          </button>`;
      }).join('');
    }
    menu.classList.remove('hidden');
    sfx.click();
  }

  function closeInMatchBotMenu() {
    const menu = $('inMatchBotMenu');
    if (menu) menu.classList.add('hidden');
  }

  function switchInMatchBot(level) {
    if (state.mode === 'tower' && !state.matchOver) {
      showToast('Hãy hoàn thành hoặc nhấn Nhận thua ván hiện tại trước khi đổi đối thủ!', 'warn');
      return;
    }
    closeInMatchBotMenu();
    if (state.mode === 'practice') {
      state.practiceLevel = level;
      startPracticeMatch(state.humanColor === 1 ? 'w' : 'b');
    } else {
      startTowerLevel(level, state.runScore > 0);
    }
  }

  // =========================================================================
  // 7. SOLO 1-1 ONLINE MULTIPLAYER (API POLLING 1.2s + 30s/NƯỚC)
  // =========================================================================
  async function createOnlineRoom() {
    try {
      const res = await fetch('api_chess_game.php?action=create_room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_room', is_public: 0, player_name: CFG.userName }),
      });
      const data = await res.json();
      if (data.status !== 'success' || !data.room) {
        showToast(data.message || 'Không thể tạo phòng Online.', 'danger');
        return;
      }
      enterOnlineRoom(data.room, data.message);
    } catch (e) {
      showToast('Không thể kết nối máy chủ phòng Online.', 'danger');
    }
  }

  async function quickMatchOnline() {
    try {
      const res = await fetch('api_chess_game.php?action=quick_match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'quick_match', player_name: CFG.userName }),
      });
      const data = await res.json();
      if (data.status !== 'success' || !data.room) {
        showToast(data.message || 'Không thể ghép trận nhanh lúc này.', 'danger');
        return;
      }
      enterOnlineRoom(data.room, data.message);
    } catch (e) {
      showToast('Không thể kết nối máy chủ ghép trận.', 'danger');
    }
  }

  async function joinOnlineRoom(overrideCode = '') {
    const input = $('joinRoomCodeInput');
    const code = (overrideCode || (input ? input.value : '')).trim().toUpperCase();
    if (code.length < 4) {
      showToast('Vui lòng nhập mã phòng 6 ký tự!', 'warn');
      return;
    }
    try {
      const res = await fetch('api_chess_game.php?action=join_room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join_room', room_code: code, player_name: CFG.userName }),
      });
      const data = await res.json();
      if (data.status !== 'success' || !data.room) {
        showToast(data.message || 'Không thể vào phòng.', 'danger');
        return;
      }
      enterOnlineRoom(data.room, data.message);
    } catch (e) {
      showToast('Lỗi kết nối khi vào phòng.', 'danger');
    }
  }

  function enterOnlineRoom(room, toastMsg) {
    state.mode = 'online';
    state.onlineRoomCode = room.room_code;
    state.onlineStatus = room.status;
    state.onlineWhiteName = room.white_name || 'Trắng';
    state.onlineBlackName = room.black_name || 'Đen';
    state.humanColor = room.my_color || 1;
    state.orientation = state.humanColor;
    state.onlineSyncedMoves = 0;

    if (toastMsg) showToast(toastMsg, 'success');

    if (room.status === 'waiting') {
      state.view = 'lobby';
      renderViewVisibility();
      $('onlineRoomCodeDisplay').textContent = room.room_code;
      $('onlineWaitingTitle').textContent = room.is_public
        ? 'Đang tìm đối thủ ghép trận nhanh (có thể gửi mã phòng cho bạn bè)...'
        : 'Đang chờ bạn bè nhập mã phòng...';
      renderPvpSetup();
      startOnlinePolling();
    } else {
      startOnlineMatchFromRoom(room);
    }
  }

  function startOnlineMatchFromRoom(room) {
    state.mode = 'online';
    state.view = 'match';
    state.onlineRoomCode = room.room_code;
    state.onlineStatus = room.status;
    state.onlineWhiteName = room.white_name || 'Người chơi Trắng';
    state.onlineBlackName = room.black_name || 'Người chơi Đen';
    state.humanColor = room.my_color || 1;
    state.orientation = state.humanColor;
    state.showEvalBar = false;
    state.moveTimeMax = 30;
    state.moveTimeLeft = room.time_left || 30;
    initMatchState();
    state.moveTimeMax = 30;
    state.moveTimeLeft = room.time_left || 30;
    syncOnlineRoomMoves(room);
    setStatusMessage(`Phòng Solo 1-1 Online #${room.room_code} (30s/nước). Bạn cầm quân ${state.humanColor === 1 ? 'Trắng (đi trước)' : 'Đen'}!`);
    startOnlinePolling();
  }

  function startOnlinePolling() {
    stopOnlinePolling();
    state.onlinePollTimer = setInterval(async () => {
      if (!state.onlineRoomCode) return;
      try {
        const res = await fetch(`api_chess_game.php?action=room_state&room_code=${encodeURIComponent(state.onlineRoomCode)}`);
        const data = await res.json();
        if (!data || data.status !== 'success' || !data.room) return;
        const room = data.room;
        state.onlineWhiteName = room.white_name || state.onlineWhiteName;
        state.onlineBlackName = room.black_name || state.onlineBlackName;

        if (state.onlineStatus === 'waiting' && room.status === 'playing') {
          sfx.win();
          showToast('Đối thủ đã vào phòng! Trận Solo 1-1 bắt đầu!', 'success');
          startOnlineMatchFromRoom(room);
          return;
        }

        if (state.view === 'match' && state.mode === 'online') {
          state.moveTimeLeft = room.time_left;
          syncOnlineRoomMoves(room);
          if (room.status === 'finished' && !state.matchOver) {
            const reasonMap = {
              resign: 'Đối thủ nhận thua',
              timeout: 'Hết giờ 30 giây/nước',
              checkmate: 'Chiếu hết',
              stalemate: 'Hòa Pat',
              draw: 'Hòa cờ',
            };
            handleGameOver({
              over: true,
              reason: room.end_reason || 'finished',
              winner: room.winner_color,
              labelVi: reasonMap[room.end_reason] || 'Kết thúc ván đấu',
            });
          } else {
            updateTimerBars();
          }
        }
      } catch (e) {}
    }, 1200);
  }

  function stopOnlinePolling() {
    if (state.onlinePollTimer) {
      clearInterval(state.onlinePollTimer);
      state.onlinePollTimer = null;
    }
  }

  function syncOnlineRoomMoves(room) {
    if (!Array.isArray(room.moves)) return;
    while (state.onlineSyncedMoves < room.moves.length) {
      const m = room.moves[state.onlineSyncedMoves];
      const rec = game.makeMove(Number(m.from), Number(m.to), Number(m.promo || 5));
      state.onlineSyncedMoves++;
      if (rec) {
        state.lastMove = { from: rec.move.from, to: rec.move.to };
        const st = game.getGameStatus();
        if (st.checked) sfx.check();
        else if (rec.move.captured !== 0) sfx.capture();
        else sfx.move();
      }
    }
    renderAllMatchUI();
  }

  async function pushOnlineMove(from, to, promo, statusObj) {
    try {
      const res = await fetch('api_chess_game.php?action=room_move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'room_move',
          room_code: state.onlineRoomCode,
          from,
          to,
          promo,
          move_count: state.onlineSyncedMoves - 1,
          game_over: !!statusObj.over,
          winner_color: statusObj.winner || 0,
          end_reason: statusObj.reason || '',
        }),
      });
      const data = await res.json();
      if (data && data.room) {
        state.moveTimeLeft = data.room.time_left;
      }
    } catch (e) {}
  }

  async function cancelOnlineRoom() {
    if (state.onlineRoomCode) {
      fetch('api_chess_game.php?action=room_leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'room_leave', room_code: state.onlineRoomCode }),
      }).catch(() => {});
    }
    stopOnlinePolling();
    state.onlineRoomCode = '';
    state.onlineStatus = '';
    renderPvpSetup();
  }

  function copyRoomInviteLink() {
    if (!state.onlineRoomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${state.onlineRoomCode}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        showToast(`Đã sao chép link mời phòng ${state.onlineRoomCode}!`, 'success');
      }).catch(() => showToast(`Mã phòng: ${state.onlineRoomCode}`, 'info'));
    } else {
      showToast(`Mã phòng của bạn: ${state.onlineRoomCode}`, 'info');
    }
  }

  // =========================================================================
  // 8. KHỞI TẠO CÁC CHẾ ĐỘ ĐẤU
  // =========================================================================
  function startTowerLevel(level, keepRun = false) {
    if (level > state.highestUnlocked) {
      showToast(`Hãy vượt qua Cấp ${level - 1} để mở khóa cấp này!`, 'warn');
      return;
    }
    stopOnlinePolling();
    state.mode = 'tower';
    state.view = 'match';
    state.towerLevel = level;
    if (!keepRun && level === 1 && state.runScore === 0) {
      state.runWins = 0;
      state.runMoves = 0;
      state.runMaxLevel = 0;
      state.runId = 0;
    }
    state.humanColor = Math.random() < 0.5 ? 1 : -1;
    state.orientation = state.humanColor;
    state.showEvalBar = false;
    initMatchState();

    const bot = TOWER_BOTS[level - 1];
    setStatusMessage(`Lượt ${state.humanColor === 1 ? 'bạn (Trắng): bấm vào quân của mình rồi bấm ô muốn đi (chấm xanh là ô đi được).' : bot.name + ' (Trắng) đi trước...'} "${bot.quoteStart}"`);
    if (state.humanColor === -1) scheduleAiMove();
  }

  function startTowerFromPrimaryBtn() {
    if (state.runScore > 0) {
      startTowerLevel(state.towerLevel, true);
    } else {
      state.runScore = 0;
      state.runWins = 0;
      state.runMoves = 0;
      state.runMaxLevel = 0;
      state.runId = 0;
      startTowerLevel(1, false);
    }
  }

  function startPvpMatch() {
    stopOnlinePolling();
    state.mode = 'pvp';
    state.view = 'match';
    state.humanColor = 1;
    state.orientation = 1;
    state.pvpClockW = state.pvpTimeMin * 60;
    state.pvpClockB = state.pvpTimeMin * 60;
    initMatchState();
    setStatusMessage('Đấu 2 người tại chỗ. Quân Trắng đi nước đầu tiên!');
  }

  function startPracticeMatch(colorChoice = 'w') {
    stopOnlinePolling();
    state.mode = 'practice';
    state.view = 'match';
    state.towerLevel = state.practiceLevel;
    state.humanColor = colorChoice === 'b' ? -1 : (colorChoice === 'r' ? (Math.random() < 0.5 ? 1 : -1) : 1);
    state.orientation = state.humanColor;
    state.showEvalBar = true;
    initMatchState();
    const bot = TOWER_BOTS[state.practiceLevel - 1];
    setStatusMessage(`Phòng Luyện Tập với Cấp ${bot.level} (${bot.name}) — Có Đi lại, Gợi ý AI và Thanh đánh giá thế cờ!`);
    if (state.humanColor === -1) scheduleAiMove();
  }

  function initMatchState() {
    stopTimer();
    dismissGuestToast();
    closeInMatchBotMenu();
    game.reset();
    state.selectedSq = -1;
    state.legalTargets = [];
    state.lastMove = null;
    state.hintMove = null;
    state.aiThinking = false;
    state.matchOver = false;
    state.pendingPromo = null;
    resetResignButton();

    state.moveTimeMax = state.mode === 'online' ? 30 : 60;
    state.moveTimeLeft = state.moveTimeMax;

    renderViewVisibility();
    updateMatchControlsVisibility();
    applyBoardTheme(state.boardTheme);
    renderAllMatchUI();
    startTimer();
  }

  function updateMatchControlsVisibility() {
    const isTower = state.mode === 'tower';
    const isOnline = state.mode === 'online';
    const isPvp = state.mode === 'pvp';

    $('btnUndoMove').classList.toggle('hidden', isTower || isOnline);
    $('btnHintMove').classList.toggle('hidden', isTower || isOnline);
    $('btnToggleEval').classList.toggle('hidden', isTower || isOnline);
    $('btnResignMatch').classList.toggle('hidden', isPvp || state.matchOver);
    $('evalBarWrapper').classList.toggle('hidden', !state.showEvalBar || isTower || isOnline);
    $('rightCardChevron').classList.toggle('hidden', isPvp || isOnline);

    if (!state.matchOver) {
      $('matchPostActions').classList.add('hidden');
      $('matchPostActions').innerHTML = '';
    }
  }

  // =========================================================================
  // 9. VẼ BÀN CỜ (VIỀN TỌA ĐỘ NGOÀI + CHẤM XANH + KÉO THẢ)
  // =========================================================================
  function applyBoardTheme(themeKey) {
    state.boardTheme = themeKey;
    localStorage.setItem('ts_chess_theme', themeKey);
    const boardEl = $('chessBoardGrid');
    if (boardEl) boardEl.setAttribute('data-board-theme', themeKey);
    document.querySelectorAll('[data-theme-opt]').forEach((btn) => {
      const act = btn.getAttribute('data-theme-opt') === themeKey;
      btn.setAttribute('aria-pressed', String(act));
      btn.classList.toggle('ring-2', act);
      btn.classList.toggle('ring-amber-400', act);
    });
  }

  function renderAllMatchUI() {
    renderBoard();
    renderPlayerCards();
    renderMoveHistory();
    renderEvalBar();
  }

  function renderBoard() {
    const grid = $('chessBoardGrid');
    if (!grid) return;

    // Render tọa độ trên viền tối bên ngoài bàn cờ (a-h, 1-8)
    const ranksEl = $('bezelRanks');
    const filesEl = $('bezelFiles');
    if (ranksEl) {
      const rArr = state.orientation === 1 ? RANKS : [...RANKS].reverse();
      ranksEl.innerHTML = rArr.map((r) => `<span>${r}</span>`).join('');
    }
    if (filesEl) {
      const fArr = state.orientation === 1 ? FILES : [...FILES].reverse();
      filesEl.innerHTML = fArr.map((f) => `<span>${f}</span>`).join('');
    }

    const checkedSide = game.inCheck(game.turn) ? game.turn : 0;
    const checkedKingSq = checkedSide !== 0 ? game.kingSq[checkedSide] : -1;
    const legalMap = new Map();
    state.legalTargets.forEach((m) => legalMap.set(m.to, m));

    let html = '';
    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = state.orientation === 1 ? vr : 7 - vr;
        const c = state.orientation === 1 ? vc : 7 - vc;
        const sq = (r << 3) | c;
        const isDark = ((r + c) & 1) === 1;
        const piece = game.board[sq];

        let cls = `ts-sq ${isDark ? 'ts-sq-dark' : 'ts-sq-light'}`;
        if (state.lastMove && (state.lastMove.from === sq || state.lastMove.to === sq)) cls += ' ts-sq-last';
        if (sq === state.selectedSq) cls += ' ts-sq-selected';
        if (state.hintMove && (state.hintMove.from === sq || state.hintMove.to === sq)) cls += ' ts-sq-hint';
        if (sq === checkedKingSq) cls += ' ts-sq-check';

        const legalMove = legalMap.get(sq);
        html += `<div class="${cls}" data-sq="${sq}" role="button" aria-label="${sqToAlgebraic(sq)}">`;
        if (piece !== 0) {
          const canMove = !state.matchOver && !state.aiThinking && isHumanControllable(piece);
          html += `<div class="ts-piece-wrap ${canMove ? 'cursor-grab active:cursor-grabbing' : ''}" data-piece-sq="${sq}">${getPieceSvg(piece)}</div>`;
        }
        if (legalMove) {
          html += (piece !== 0 || legalMove.flags === 'e')
            ? `<span class="ts-capture-ring"></span>`
            : `<span class="ts-legal-dot"></span>`;
        }
        html += `</div>`;
      }
    }
    grid.innerHTML = html;
  }

  function isHumanControllable(pieceInt) {
    if (!pieceInt) return false;
    const pColor = pieceInt > 0 ? 1 : -1;
    if (pColor !== game.turn) return false;
    if (state.mode === 'pvp') return true;
    return pColor === state.humanColor;
  }

  function selectSquare(sq) {
    if (state.matchOver || state.aiThinking || state.pendingPromo) return;

    if (state.selectedSq >= 0) {
      const targetMoves = state.legalTargets.filter((m) => m.to === sq);
      if (targetMoves.length > 0) {
        attemptHumanMove(state.selectedSq, sq, targetMoves);
        return;
      }
    }

    const piece = game.board[sq];
    if (piece !== 0 && isHumanControllable(piece)) {
      if (state.selectedSq === sq) {
        state.selectedSq = -1;
        state.legalTargets = [];
        renderBoard();
        return;
      }
      state.selectedSq = sq;
      state.legalTargets = game.getLegalMovesFrom(sq);
      sfx.click();
      const absP = Math.abs(piece);
      setStatusMessage(
        `Đã chọn ${PIECE_NAME_VI[absP]} (${sqToAlgebraic(sq)}). ${
          state.legalTargets.length > 0
            ? 'Bấm vào chấm xanh để đi, hoặc chọn quân khác. ' + PIECE_TIP_VI[absP]
            : 'Quân này hiện chưa có nước đi hợp lệ.'
        }`
      );
      renderBoard();
    } else {
      state.selectedSq = -1;
      state.legalTargets = [];
      renderBoard();
    }
  }

  function attemptHumanMove(from, to, matchingMoves) {
    const isPromo = matchingMoves.some((m) => m.promo !== 0);
    if (isPromo && !state.autoQueen) {
      state.pendingPromo = { from, to };
      showPromotionModal(game.turn);
      return;
    }
    executeMove(from, to, 5, true);
  }

  function showPromotionModal(color) {
    const modal = $('promoPickerModal');
    const choices = $('promoPickerChoices');
    if (!modal || !choices) return;
    const opts = [{ abs: 5, name: 'Hậu' }, { abs: 4, name: 'Xe' }, { abs: 3, name: 'Tượng' }, { abs: 2, name: 'Mã' }];
    choices.innerHTML = opts.map((o) => `
      <button type="button" onclick="window.TSChessApp.confirmPromotion(${o.abs})"
        class="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-slate-800/90 hover:bg-indigo-600/40 border border-slate-700 hover:border-amber-400 transition cursor-pointer">
        <div class="w-12 h-12">${getPieceSvg(o.abs * color)}</div>
        <span class="text-xs font-bold text-white">${o.name}</span>
      </button>
    `).join('');
    modal.classList.remove('hidden');
  }

  function confirmPromotion(absPiece) {
    $('promoPickerModal').classList.add('hidden');
    if (!state.pendingPromo) return;
    const { from, to } = state.pendingPromo;
    state.pendingPromo = null;
    executeMove(from, to, absPiece, true);
  }

  function cancelPromotion() {
    $('promoPickerModal').classList.add('hidden');
    state.pendingPromo = null;
    state.selectedSq = -1;
    state.legalTargets = [];
    renderBoard();
  }

  function executeMove(from, to, promoAbs = 5, isLocalUserMove = false) {
    const rec = game.makeMove(from, to, promoAbs);
    if (!rec) return false;

    state.selectedSq = -1;
    state.legalTargets = [];
    state.hintMove = null;
    state.lastMove = { from: rec.move.from, to: rec.move.to };
    state.moveTimeLeft = state.moveTimeMax;
    if (state.mode === 'tower') state.runMoves++;

    const status = game.getGameStatus();
    if (!status.over) {
      if (status.checked) sfx.check();
      else if (rec.move.flags === 'k' || rec.move.flags === 'q') sfx.castle();
      else if (rec.move.captured !== 0) sfx.capture();
      else sfx.move();
    }

    if (state.mode === 'online' && isLocalUserMove) {
      state.onlineSyncedMoves = game.history.length;
      pushOnlineMove(from, to, promoAbs, status);
    }

    if (state.mode === 'pvp' && state.pvpAutoFlip && !status.over) {
      state.orientation = game.turn;
    }

    renderAllMatchUI();

    if (status.over) {
      handleGameOver(status);
      return true;
    }

    if (status.checked) {
      setStatusMessage(`CHIẾU TƯỚNG! ${game.turn === 1 ? 'Quân Trắng' : 'Quân Đen'} bắt buộc phải giải chiếu (${rec.san}).`);
    } else {
      const mover = -game.turn === 1 ? 'Trắng' : 'Đen';
      setStatusMessage(`Nước vừa đi: ${mover} ${rec.san}. Đến lượt ${game.turn === 1 ? 'Trắng' : 'Đen'}.`);
    }

    if ((state.mode === 'tower' || state.mode === 'practice') && game.turn !== state.humanColor) {
      scheduleAiMove();
    }
    return true;
  }

  function bindBoardEvents() {
    const grid = $('chessBoardGrid');
    if (!grid) return;

    let pointerDownSq = -1;
    let startX = 0, startY = 0;
    let dragging = false;

    grid.addEventListener('pointerdown', (e) => {
      if (state.matchOver || state.aiThinking || state.pendingPromo) return;
      const sqEl = e.target.closest('[data-sq]');
      if (!sqEl) return;
      const sq = Number(sqEl.getAttribute('data-sq'));
      const piece = game.board[sq];
      pointerDownSq = sq;
      startX = e.clientX;
      startY = e.clientY;
      dragging = false;

      if (piece !== 0 && isHumanControllable(piece)) {
        state.dragSq = sq;
        grid.setPointerCapture && grid.setPointerCapture(e.pointerId);
      } else {
        state.dragSq = -1;
      }
    });

    grid.addEventListener('pointermove', (e) => {
      if (state.dragSq < 0) return;
      if (!dragging && Math.hypot(e.clientX - startX, e.clientY - startY) > 8) {
        dragging = true;
        state.selectedSq = state.dragSq;
        state.legalTargets = game.getLegalMovesFrom(state.dragSq);
        renderBoard();

        const ghost = document.createElement('div');
        ghost.className = 'fixed pointer-events-none z-[1200] w-14 h-14 -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl scale-110';
        ghost.innerHTML = getPieceSvg(game.board[state.dragSq]);
        document.body.appendChild(ghost);
        state.dragGhost = ghost;
      }
      if (dragging && state.dragGhost) {
        state.dragGhost.style.left = e.clientX + 'px';
        state.dragGhost.style.top = e.clientY + 'px';
      }
    });

    const endDrag = (e) => {
      if (dragging) {
        if (state.dragGhost) { state.dragGhost.remove(); state.dragGhost = null; }
        const dropEl = document.elementFromPoint(e.clientX, e.clientY);
        const sqEl = dropEl ? dropEl.closest('[data-sq]') : null;
        if (sqEl) {
          const toSq = Number(sqEl.getAttribute('data-sq'));
          if (toSq !== state.dragSq) {
            const matches = state.legalTargets.filter((m) => m.to === toSq);
            if (matches.length > 0) attemptHumanMove(state.dragSq, toSq, matches);
          }
        }
        dragging = false;
        state.dragSq = -1;
        pointerDownSq = -1;
        return;
      }
      if (pointerDownSq >= 0) {
        const sq = pointerDownSq;
        pointerDownSq = -1;
        state.dragSq = -1;
        selectSquare(sq);
      }
    };

    grid.addEventListener('pointerup', endDrag);
    grid.addEventListener('pointercancel', () => {
      if (state.dragGhost) { state.dragGhost.remove(); state.dragGhost = null; }
      dragging = false;
      state.dragSq = -1;
      pointerDownSq = -1;
    });
  }

  // =========================================================================
  // 10. AI TURN & TIMERS
  // =========================================================================
  function scheduleAiMove() {
    if (state.matchOver) return;
    state.aiThinking = true;
    renderPlayerCards();
    const lv = state.mode === 'tower' ? state.towerLevel : state.practiceLevel;
    setTimeout(() => {
      if (state.matchOver || !state.aiThinking) return;
      const result = ai.chooseMove(game, lv);
      state.aiThinking = false;
      if (result && result.move) {
        executeMove(result.move.from, result.move.to, result.move.promo ? Math.abs(result.move.promo) : 5, false);
      } else {
        renderPlayerCards();
      }
    }, lv <= 2 ? 320 : 420);
  }

  function startTimer() {
    stopTimer();
    let lastTick = performance.now();
    state.timerInterval = setInterval(() => {
      if (state.matchOver || state.view !== 'match') return;
      const now = performance.now();
      const dt = (now - lastTick) / 1000;
      lastTick = now;

      if (state.mode === 'tower' || state.mode === 'online') {
        state.moveTimeLeft = Math.max(0, state.moveTimeLeft - dt);
        updateTimerBars();
        if (state.mode === 'tower' && state.moveTimeLeft <= 0) {
          handleGameOver({ over: true, reason: 'timeout', winner: -game.turn, labelVi: 'Hết giờ 60 giây/nước' });
        }
      } else if (state.mode === 'pvp' && state.pvpTimeMin > 0) {
        if (game.turn === 1) {
          state.pvpClockW = Math.max(0, state.pvpClockW - dt);
          if (state.pvpClockW <= 0) handleGameOver({ over: true, reason: 'timeout', winner: -1, labelVi: 'Quân Trắng hết thời gian' });
        } else {
          state.pvpClockB = Math.max(0, state.pvpClockB - dt);
          if (state.pvpClockB <= 0) handleGameOver({ over: true, reason: 'timeout', winner: 1, labelVi: 'Quân Đen hết thời gian' });
        }
        updateTimerBars();
      }
    }, 200);
  }

  function stopTimer() {
    if (state.timerInterval) { clearInterval(state.timerInterval); state.timerInterval = null; }
  }

  // Left card = Human (or White in local PvP); Right card = Opponent (or Black in local PvP)
  function getLeftRightColors() {
    if (state.mode === 'pvp') return { left: 1, right: -1 };
    return { left: state.humanColor, right: -state.humanColor };
  }

  function updateTimerBars() {
    const { left, right } = getLeftRightColors();
    const lBar = $('leftPlayerTimerBar'), rBar = $('rightPlayerTimerBar');
    const lTxt = $('leftPlayerTimerText'), rTxt = $('rightPlayerTimerText');

    if (state.mode === 'tower' || state.mode === 'online') {
      const pct = Math.max(0, Math.min(100, (state.moveTimeLeft / state.moveTimeMax) * 100));
      const warnThr = state.mode === 'online' ? 8 : 14;
      const col = state.moveTimeLeft <= warnThr ? 'bg-rose-500' : state.moveTimeLeft <= warnThr * 2 ? 'bg-amber-400' : 'bg-sky-400';

      if (game.turn === left) {
        if (lBar) { lBar.style.width = pct + '%'; lBar.className = `h-full transition-transform duration-200 ${col}`; }
        if (rBar) { rBar.style.width = '0%'; rBar.className = 'h-full bg-slate-700'; }
        if (lTxt) lTxt.textContent = `${Math.ceil(state.moveTimeLeft)}s`;
        if (rTxt) rTxt.textContent = '';
      } else {
        if (rBar) { rBar.style.width = pct + '%'; rBar.className = `h-full transition-transform duration-200 ${col}`; }
        if (lBar) { lBar.style.width = '0%'; lBar.className = 'h-full bg-slate-700'; }
        if (rTxt) rTxt.textContent = `${Math.ceil(state.moveTimeLeft)}s`;
        if (lTxt) lTxt.textContent = '';
      }
    } else if (state.mode === 'pvp' && state.pvpTimeMin > 0) {
      const maxS = state.pvpTimeMin * 60;
      if (lTxt) lTxt.textContent = fmtClock(state.pvpClockW);
      if (rTxt) rTxt.textContent = fmtClock(state.pvpClockB);
      if (lBar) lBar.style.width = ((state.pvpClockW / maxS) * 100) + '%';
      if (rBar) rBar.style.width = ((state.pvpClockB / maxS) * 100) + '%';
    } else {
      if (lTxt) lTxt.textContent = '';
      if (rTxt) rTxt.textContent = '';
      if (lBar) lBar.style.width = game.turn === left ? '100%' : '0%';
      if (rBar) rBar.style.width = game.turn === right ? '100%' : '0%';
    }
  }

  // =========================================================================
  // 11. THẺ 2 NGƯỜI CHƠI NGANG, BIÊN BẢN SAN & EVAL BAR
  // =========================================================================
  function renderPlayerCards() {
    const { left, right } = getLeftRightColors();
    const cap = game.getCapturedAndMaterial();
    const bot = TOWER_BOTS[(state.mode === 'tower' ? state.towerLevel : state.practiceLevel) - 1];

    const humanAvatar = `<div class="w-full h-full bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center font-black text-white text-sm">${escapeHtml((CFG.userName || 'K').slice(0, 1).toUpperCase())}</div>`;

    let leftMeta, rightMeta;
    if (state.mode === 'pvp') {
      leftMeta = {
        name: 'Người chơi 1',
        sub: 'Trắng (đi trước)',
        avatar: `<div class="w-full h-full bg-slate-100 text-slate-900 flex items-center justify-center font-black text-lg">${getPieceSvg(6)}</div>`,
      };
      rightMeta = {
        name: 'Người chơi 2',
        sub: 'Đen · Tại chỗ',
        avatar: `<div class="w-full h-full bg-slate-900 text-amber-300 flex items-center justify-center font-black text-lg">${getPieceSvg(-6)}</div>`,
      };
    } else if (state.mode === 'online') {
      const oppName = state.humanColor === 1 ? state.onlineBlackName : state.onlineWhiteName;
      leftMeta = {
        name: CFG.userName || 'Bạn',
        sub: `${left === 1 ? 'Trắng (đi trước)' : 'Đen'} · bạn`,
        avatar: humanAvatar,
      };
      rightMeta = {
        name: oppName,
        sub: `${right === 1 ? 'Trắng (đi trước)' : 'Đen'} · Phòng ${state.onlineRoomCode}`,
        avatar: `<div class="w-full h-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center font-black text-white text-sm">${escapeHtml((oppName || 'O').slice(0, 1).toUpperCase())}</div>`,
      };
    } else {
      leftMeta = {
        name: CFG.userName || 'Khách',
        sub: `${left === 1 ? 'Trắng (đi trước)' : 'Đen'} · bạn`,
        avatar: humanAvatar,
      };
      rightMeta = {
        name: bot.name,
        sub: `${right === 1 ? 'Trắng' : 'Đen'} · Cấp ${bot.level}`,
        avatar: getBotAvatar(bot),
      };
    }

    const fillSide = (side, meta, color) => {
      const card = $(side + 'PlayerCard');
      if (card) card.classList.toggle('is-turn', !state.matchOver && game.turn === color);
      $(side + 'PlayerAvatar').innerHTML = meta.avatar;
      $(side + 'PlayerName').textContent = meta.name;
      $(side + 'PlayerSub').textContent = meta.sub;

      const eaten = color === 1 ? cap.capturedByWhite : cap.capturedByBlack;
      const adv = color === 1 ? cap.whiteAdvantage : -cap.whiteAdvantage;
      const capEl = $(side + 'PlayerCaptured');
      if (capEl) {
        let h = eaten.map((p) => `<span class="inline-block w-3.5 h-3.5 -mr-1">${getPieceSvg(p)}</span>`).join('');
        if (adv > 0) h += `<span class="ml-1.5 text-[10px] font-mono font-bold text-emerald-300">+${adv}</span>`;
        capEl.innerHTML = h;
      }
    };

    fillSide('left', leftMeta, left);
    fillSide('right', rightMeta, right);

    // Nhãn trung tâm giữa 2 thẻ người chơi
    const badge = $('centerTurnBadge');
    const sub = $('centerSubBadge');
    if (badge) {
      if (state.matchOver) {
        badge.textContent = 'Kết thúc';
      } else if (state.aiThinking) {
        badge.textContent = t('thinking');
      } else if (state.mode === 'pvp') {
        badge.textContent = game.turn === 1 ? 'Lượt Trắng' : 'Lượt Đen';
      } else {
        badge.textContent = game.turn === state.humanColor ? t('yourTurn') : t('oppTurn');
      }
    }
    if (sub) {
      if (state.mode === 'tower') sub.textContent = `${fmtNum(state.runScore)} đ`;
      else if (state.mode === 'online') sub.textContent = `#${state.onlineRoomCode}`;
      else if (state.mode === 'practice') sub.textContent = `AI Cấp ${state.practiceLevel}`;
      else sub.textContent = 'Solo 1-1';
    }
    updateTimerBars();
  }

  function renderMoveHistory() {
    const badge = $('moveCountBadge');
    if (badge) badge.textContent = String(game.history.length);
    const list = $('moveHistoryList');
    if (!list) return;
    if (game.history.length === 0) {
      list.innerHTML = '<div class="text-xs text-slate-500 py-2 col-span-full text-center">Chưa có nước đi nào.</div>';
      return;
    }
    let html = '';
    for (let i = 0; i < game.history.length; i += 2) {
      const num = (i >> 1) + 1;
      const wSan = game.history[i].san;
      const bSan = game.history[i + 1] ? game.history[i + 1].san : '';
      const isLast = i + 2 >= game.history.length;
      html += `<div class="flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono ${isLast ? 'bg-indigo-500/25 text-white font-bold' : 'bg-slate-900/60 text-slate-300'}"><span class="text-slate-500 w-5">${num}.</span><span class="flex-1">${escapeHtml(wSan)}</span><span class="flex-1">${escapeHtml(bSan)}</span></div>`;
    }
    list.innerHTML = html;
    list.scrollTop = list.scrollHeight;
  }

  function toggleHistoryDrawer() {
    const d = $('moveHistoryDrawer');
    if (d) d.classList.toggle('hidden');
  }

  function renderEvalBar() {
    if (!state.showEvalBar || state.mode === 'tower' || state.mode === 'online') return;
    const cp = ai.evaluateWhiteCentipawns(game);
    const clamped = Math.max(-1000, Math.min(1000, cp));
    const whitePct = 50 + (clamped / 1000) * 46;
    const fill = $('evalBarWhiteFill');
    const lbl = $('evalBarLabel');
    if (fill) fill.style.setProperty('--score-share', (state.orientation === 1 ? whitePct : 100 - whitePct) + '%');
    if (lbl) lbl.textContent = (cp >= 0 ? '+' : '') + (cp / 100).toFixed(1);
  }

  function setStatusMessage(msg) {
    const el = $('matchStatusText');
    if (el) el.textContent = msg;
  }

  // =========================================================================
  // 12. KẾT THÚC VÁN & LƯU ĐIỂM LEO THÁP
  // =========================================================================
  function handleGameOver(status) {
    state.matchOver = true;
    state.aiThinking = false;
    stopTimer();
    resetResignButton();
    renderAllMatchUI();

    const postBox = $('matchPostActions');
    if (postBox) postBox.classList.remove('hidden');

    if (state.mode === 'pvp') {
      if (status.winner === 0) { sfx.draw(); setStatusMessage(`Hòa cờ! ${status.labelVi}.`); }
      else { sfx.win(); fireConfetti(); setStatusMessage(`${status.winner === 1 ? 'Trắng' : 'Đen'} thắng (${status.labelVi})!`); }
      postBox.innerHTML = `<button type="button" onclick="window.TSChessApp.startPvpMatch()" class="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer">Chơi ván mới</button>`;
      updateMatchControlsVisibility();
      return;
    }

    if (state.mode === 'online') {
      stopOnlinePolling();
      const humanWon = status.winner === state.humanColor;
      const isDraw = status.winner === 0;
      if (humanWon) { sfx.win(); fireConfetti(); }
      else if (isDraw) sfx.draw();
      else sfx.lose();
      setStatusMessage(
        humanWon ? `CHIẾN THẮNG SOLO 1-1! Bạn đã thắng (${status.labelVi})!`
        : isDraw ? `HÒA CỜ SOLO 1-1 (${status.labelVi}).`
        : `Thua rồi (${status.labelVi}). Bạn có thể tạo phòng mới đấu lại!`
      );
      postBox.innerHTML = `<button type="button" onclick="window.TSChessApp.backToLobby()" class="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-black text-xs cursor-pointer">Về sảnh</button>`;
      updateMatchControlsVisibility();
      return;
    }

    const humanWon = status.winner === state.humanColor;
    const isDraw = status.winner === 0;
    const bot = TOWER_BOTS[state.towerLevel - 1];

    if (state.mode === 'practice') {
      if (humanWon) { sfx.win(); fireConfetti(); }
      else if (isDraw) sfx.draw();
      else sfx.lose();
      setStatusMessage(
        humanWon ? `Bạn đã thắng ${bot.name} (${status.labelVi})! "${bot.quoteWin}"`
        : isDraw ? `Hòa cờ với ${bot.name} (${status.labelVi}).`
        : `${bot.name} thắng (${status.labelVi}). "${bot.quoteLose}"`
      );
      postBox.innerHTML = `<button type="button" onclick="window.TSChessApp.startPracticeMatch('${state.humanColor === 1 ? 'w' : 'b'}')" class="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-black text-xs cursor-pointer">Đấu lại</button>`;
      updateMatchControlsVisibility();
      return;
    }

    // CHẾ ĐỘ CÀY TOP (TOWER)
    if (humanWon) {
      sfx.win();
      fireConfetti();
      state.runScore += bot.points;
      state.runWins += 1;
      state.runMaxLevel = Math.max(state.runMaxLevel, state.towerLevel);
      const nextLv = Math.min(10, state.towerLevel + 1);
      if (nextLv > state.highestUnlocked) state.highestUnlocked = nextLv;

      setStatusMessage(
        state.towerLevel < 10
          ? `Thắng Cấp ${state.towerLevel}! +${fmtNum(bot.points)} điểm (Tổng lượt: ${fmtNum(state.runScore)} đ). "${bot.quoteWin}"`
          : `CHINH PHỤC QUÁN QUÂN TEENSCHOOLS! +1.000 điểm (Tổng lượt: ${fmtNum(state.runScore)} đ).`
      );
      postBox.innerHTML = `<button type="button" onclick="window.TSChessApp.startTowerLevel(${nextLv}, true)" class="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-xs cursor-pointer whitespace-nowrap">${state.towerLevel < 10 ? `Lên cấp ${nextLv}` : 'Đấu tiếp'}</button>`;
      syncMatchResultToServer('win', state.towerLevel);
    } else if (isDraw) {
      sfx.draw();
      setStatusMessage(`Hòa Cấp ${state.towerLevel} (${status.labelVi}). Điểm lượt (${fmtNum(state.runScore)} đ) được giữ nguyên!`);
      postBox.innerHTML = `<button type="button" onclick="window.TSChessApp.startTowerLevel(${state.towerLevel}, true)" class="px-4 py-2.5 rounded-2xl bg-sky-500 text-slate-950 font-black text-xs cursor-pointer whitespace-nowrap">Đấu lại</button>`;
      syncMatchResultToServer('draw', state.towerLevel);
    } else {
      sfx.lose();
      const finalScore = state.runScore;
      const stoppedAt = state.towerLevel;
      setStatusMessage(`Thua rồi. ${bot.name} thắng: ${status.labelVi}. Lượt leo tháp dừng ở Cấp ${stoppedAt}: ${fmtNum(finalScore)} điểm${CFG.isLoggedIn ? '' : ' (khách, không lưu)'}.`);
      syncMatchResultToServer('loss', stoppedAt);

      if (!CFG.isLoggedIn) {
        showGuestEndToast(
          state.lang === 'en'
            ? `This round (${fmtNum(finalScore)} pts) was not saved. Sign in or sign up to save your score and join the TeenSchools leaderboard.`
            : `Lượt leo tháp này (${fmtNum(finalScore)} điểm) chưa được lưu. Đăng nhập hoặc đăng ký tài khoản TeenSchools để lưu điểm và ghi danh Bảng Vàng!`
        );
      }

      state.runScore = 0;
      state.runWins = 0;
      state.runMoves = 0;
      state.runMaxLevel = 0;
      state.runId = 0;

      postBox.innerHTML = `<button type="button" onclick="window.TSChessApp.startTowerLevel(1, false)" class="px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs cursor-pointer whitespace-nowrap">Leo lại</button>`;
    }
    updateMatchControlsVisibility();
  }

  async function syncMatchResultToServer(result, level) {
    try {
      const res = await fetch('api_chess_game.php?action=record_match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'record_match',
          level,
          result,
          run_score: state.runScore,
          wins_in_run: state.runWins,
          moves_total: state.runMoves,
          max_level: state.runMaxLevel || (result === 'win' ? level : Math.max(0, level - 1)),
          run_id: state.runId,
        }),
      });
      const data = await res.json();
      if (data && data.status === 'success') {
        if (data.run_id && result === 'win') state.runId = Number(data.run_id);
        if (data.progress) {
          state.highestUnlocked = Math.max(state.highestUnlocked, Number(data.progress.highest_unlocked) || 1);
          state.bestScore = Math.max(state.bestScore, Number(data.progress.best_score) || 0);
          state.totalWins = Number(data.progress.total_wins) || state.totalWins;
          if ($('myBestScoreBadge')) $('myBestScoreBadge').textContent = fmtNum(state.bestScore);
          if ($('myUnlockedBadge')) $('myUnlockedBadge').textContent = `${state.highestUnlocked}/10`;
          if ($('myWinsBadge')) $('myWinsBadge').textContent = String(state.totalWins);
        }
        if (Array.isArray(data.leaderboard)) renderLeaderboard(data.leaderboard);
        if (data.saved && result === 'win') showToast(data.message || 'Đã lưu điểm leo tháp!', 'success');
      }
    } catch (e) {}
  }

  function fireConfetti() {
    if (typeof window.confetti === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.confetti({ particleCount: 90, spread: 70, origin: { y: 0.65 } });
    }
  }

  // =========================================================================
  // 13. NHẬN THUA 2 BƯỚC INLINE, UNDO, HINT, FULLSCREEN, SOUND
  // =========================================================================
  function handleResignClick() {
    if (state.matchOver) return;
    const btn = $('btnResignMatch');
    if (!state.resignConfirm) {
      state.resignConfirm = true;
      if (btn) {
        btn.textContent = t('confirmResign');
        btn.classList.remove('bg-slate-900/95', 'text-rose-100');
        btn.classList.add('bg-rose-600', 'text-white', 'animate-pulse');
      }
      clearTimeout(state.resignTimer);
      state.resignTimer = setTimeout(resetResignButton, 4000);
      return;
    }
    resetResignButton();
    if (state.mode === 'online' && state.onlineRoomCode) {
      fetch('api_chess_game.php?action=room_resign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'room_resign', room_code: state.onlineRoomCode }),
      }).catch(() => {});
    }
    handleGameOver({ over: true, reason: 'resign', winner: -state.humanColor, labelVi: 'nhận thua' });
  }

  function resetResignButton() {
    state.resignConfirm = false;
    clearTimeout(state.resignTimer);
    const btn = $('btnResignMatch');
    if (btn) {
      btn.textContent = t('resign');
      btn.classList.remove('bg-rose-600', 'text-white', 'animate-pulse');
      btn.classList.add('bg-slate-900/95', 'text-rose-100');
    }
  }

  function undoMoveAction() {
    if (state.mode === 'tower' || state.mode === 'online' || state.aiThinking || game.history.length === 0) return;
    state.matchOver = false;
    $('matchPostActions').classList.add('hidden');
    if (state.mode === 'practice') {
      game.undoMove();
      if (game.turn !== state.humanColor && game.history.length > 0) game.undoMove();
    } else {
      game.undoMove();
    }
    const prev = game.history[game.history.length - 1];
    state.lastMove = prev ? { from: prev.move.from, to: prev.move.to } : null;
    state.selectedSq = -1;
    state.legalTargets = [];
    state.hintMove = null;
    sfx.click();
    renderAllMatchUI();
    setStatusMessage('Đã hoàn tác nước đi gần nhất.');
  }

  function showHintAction() {
    if (state.mode === 'tower' || state.mode === 'online' || state.matchOver || state.aiThinking) return;
    const res = ai.chooseMove(game, 6);
    if (res && res.move) {
      state.hintMove = { from: res.move.from, to: res.move.to };
      sfx.click();
      renderBoard();
      setStatusMessage(`Gợi ý AI: Đi ${PIECE_NAME_VI[Math.abs(res.move.piece)]} từ ${sqToAlgebraic(res.move.from)} → ${sqToAlgebraic(res.move.to)}!`);
    }
  }

  function flipBoard() {
    state.orientation = -state.orientation;
    sfx.click();
    renderAllMatchUI();
  }

  function toggleEvalBar() {
    if (state.mode === 'tower' || state.mode === 'online') return;
    state.showEvalBar = !state.showEvalBar;
    $('evalBarWrapper').classList.toggle('hidden', !state.showEvalBar);
    renderEvalBar();
  }

  function toggleSound() {
    sfx.enabled = !sfx.enabled;
    localStorage.setItem('ts_chess_sound', sfx.enabled ? '1' : '0');
    updateSoundBtn();
    if (sfx.enabled) sfx.click();
  }

  function updateSoundBtn() {
    const lbl = $('chessSoundLabel');
    const btn = $('chessSoundBtn');
    if (lbl) lbl.textContent = sfx.enabled ? t('soundOn') : t('soundOff');
    if (btn) btn.setAttribute('aria-pressed', sfx.enabled ? 'true' : 'false');
  }

  function toggleAutoQueen(checked) {
    state.autoQueen = !!checked;
    localStorage.setItem('ts_chess_autoqueen', state.autoQueen ? '1' : '0');
  }

  function setFullscreenButtons(expanded) {
    const stage = $('chessWorkspaceCard');
    if (stage) stage.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    const label = expanded ? 'Thu nhỏ bàn cờ' : 'Toàn màn hình';
    document.querySelectorAll('button[onclick*="toggleFullscreen"]').forEach((btn) => {
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      btn.setAttribute('aria-pressed', expanded ? 'true' : 'false');
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
  }

  function setStageExpanded(expanded) {
    const stage = $('chessWorkspaceCard');
    if (!stage) return;
    stage.classList.toggle('is-chess-expanded', expanded);
    document.documentElement.classList.toggle('ts-stage-expanded', expanded);
    setFullscreenButtons(expanded);
    window.dispatchEvent(new Event('resize'));
  }

  function toggleFullscreen() {
    const stage = $('chessWorkspaceCard');
    if (!stage) return;
    if (document.fullscreenElement) {
      if (typeof document.exitFullscreen === 'function') {
        Promise.resolve(document.exitFullscreen()).catch(() => {}).finally(() => {
          setStageExpanded(false);
        });
      } else {
        setStageExpanded(false);
      }
      return;
    }
    if (stage.classList.contains('is-chess-expanded')) {
      setStageExpanded(false);
      return;
    }
    if (typeof stage.requestFullscreen === 'function') {
      try {
        const res = stage.requestFullscreen();
        if (res && typeof res.then === 'function') {
          res.then(() => {
            setFullscreenButtons(true);
            window.dispatchEvent(new Event('resize'));
          }).catch(() => {
            setStageExpanded(true);
          });
        } else {
          setFullscreenButtons(true);
          window.dispatchEvent(new Event('resize'));
        }
      } catch (e) {
        setStageExpanded(true);
      }
    } else {
      setStageExpanded(true);
    }
  }

  function backToLobby() {
    stopTimer();
    if (state.mode === 'online') cancelOnlineRoom();
    closeInMatchBotMenu();
    state.aiThinking = false;
    state.view = 'lobby';
    if (state.mode === 'online') state.mode = 'pvp';
    renderViewVisibility();
    if (state.mode === 'tower') renderTowerGrid();
    else if (state.mode === 'pvp') renderPvpSetup();
    else renderPracticeSetup();
  }

  // =========================================================================
  // 14. LEADERBOARD & 12 CHƯƠNG LUẬT CHƠI MINH HỌA
  // =========================================================================
  async function loadLeaderboard(period = state.lbPeriod) {
    state.lbPeriod = period;
    document.querySelectorAll('[data-lb-period]').forEach((btn) => {
      const act = btn.getAttribute('data-lb-period') === period;
      btn.classList.toggle('bg-amber-500/25', act);
      btn.classList.toggle('text-amber-200', act);
      btn.classList.toggle('border-amber-400/50', act);
    });
    try {
      const res = await fetch(`api_chess_game.php?action=get_leaderboard&period=${encodeURIComponent(period)}`);
      const data = await res.json();
      if (data && data.status === 'success' && Array.isArray(data.leaderboard)) {
        renderLeaderboard(data.leaderboard);
      }
    } catch (e) {}
  }

  function renderLeaderboard(rows) {
    const tbody = $('chessLeaderboardBody');
    if (!tbody) return;
    if (!rows || rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="3" class="py-9 text-center text-xs text-slate-400">Chưa có kỳ thủ ghi danh.<br><span class="text-amber-300 font-semibold">Hãy chinh phục Cấp 1 đầu tiên!</span></td></tr>`;
      return;
    }
    tbody.innerHTML = rows.map((row, idx) => {
      const rank = idx + 1;
      const rankStr = String(rank).padStart(2, '0');
      const rankCls = rank === 1 ? 'text-amber-300 font-black' : rank === 2 ? 'text-sky-300 font-black' : rank === 3 ? 'text-orange-300 font-black' : 'text-slate-400 font-semibold';
      const initial = escapeHtml((row.player_name || 'K').trim().slice(0, 1).toUpperCase());
      const hi = row.is_me ? 'bg-indigo-500/20' : 'hover:bg-slate-800/40';
      return `
        <tr class="border-b border-slate-800/60 transition ${hi}">
          <td class="py-2 pl-3 pr-1 text-center font-mono text-xs ${rankCls}">${rankStr}</td>
          <td class="py-2 px-2">
            <div class="flex items-center gap-2 min-w-0">
              <div class="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 text-sky-200 font-extrabold text-[11px] flex items-center justify-center shrink-0">${initial}</div>
              <div class="min-w-0">
                <div class="text-xs font-bold text-slate-100 truncate">${escapeHtml(row.player_name)}${row.is_me ? ' <span class="text-[10px] text-amber-300">(Bạn)</span>' : ''}</div>
              </div>
            </div>
          </td>
          <td class="py-2 pl-1 pr-3 text-right font-mono font-extrabold text-xs text-amber-300 whitespace-nowrap">${fmtNum(row.score)}</td>
        </tr>`;
    }).join('');
  }

  function renderRulesCardsGrid() {
    const grid = $('rulesCardsGrid');
    if (!grid) return;
    grid.innerHTML = RULES_CHAPTERS.map((ch, idx) => `
      <button type="button" onclick="window.TSChessApp.openRulesModal(${idx})"
        class="group text-left p-3 rounded-2xl bg-slate-900/75 hover:bg-slate-800/85 border border-slate-800 hover:border-sky-400/50 transition-transform duration-200 flex flex-col gap-2.5 cursor-pointer hover:-translate-y-0.5">
        <div class="w-full aspect-square max-w-[152px] mx-auto transition-transform duration-200 group-hover:scale-[1.03]">
          ${renderMiniBoardSvg(ch.board)}
        </div>
        <div>
          <div class="text-xs font-extrabold text-white group-hover:text-sky-300 transition leading-snug">${escapeHtml(ch.title)}</div>
          <div class="text-[11px] text-slate-400 mt-1 leading-relaxed line-clamp-2">${escapeHtml(ch.short)}</div>
        </div>
      </button>
    `).join('');
  }

  function openRulesModal(chapterIdx = 0) {
    state.rulesChapterIdx = Math.max(0, Math.min(RULES_CHAPTERS.length - 1, chapterIdx));
    renderRulesModalContent();
    $('rulesModalOverlay').classList.remove('hidden');
    sfx.click();
  }
  function closeRulesModal() { $('rulesModalOverlay').classList.add('hidden'); }
  function renderRulesModalContent() {
    const ch = RULES_CHAPTERS[state.rulesChapterIdx];
    const tabs = $('rulesModalTabs');
    if (tabs) {
      tabs.innerHTML = RULES_CHAPTERS.map((item, idx) => `
        <button type="button" onclick="window.TSChessApp.openRulesModal(${idx})"
          class="px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition shrink-0 cursor-pointer ${
            idx === state.rulesChapterIdx ? 'bg-sky-500 text-slate-950 shadow' : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
          }">${item.id}</button>
      `).join('');
    }
    $('rulesModalTitle').textContent = ch.title;
    $('rulesModalBoard').innerHTML = renderMiniBoardSvg(ch.board);
    $('rulesModalBullets').innerHTML = ch.bullets.map((b) => `
      <li class="flex items-start gap-2.5 text-sm text-slate-200 leading-relaxed">
        <span class="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"></span>
        <span>${escapeHtml(b)}</span>
      </li>
    `).join('');
    if ($('rulesPrevBtn')) $('rulesPrevBtn').disabled = state.rulesChapterIdx === 0;
    if ($('rulesNextBtn')) $('rulesNextBtn').disabled = state.rulesChapterIdx === RULES_CHAPTERS.length - 1;
  }

  // =========================================================================
  // 15. INIT
  // =========================================================================
  function init() {
    const aq = $('autoQueenCheckbox');
    if (aq) aq.checked = state.autoQueen;

    bindBoardEvents();
    applyLanguage();
    renderPvpSetup();
    renderPracticeSetup();
    renderRulesCardsGrid();
    renderLeaderboard(CFG.initialLeaderboard || []);
    renderViewVisibility();
    applyBoardTheme(state.boardTheme);

    // Nếu mở trang kèm ?room=XXXXXX -> tự động chuyển sang Solo 1-1 và vào phòng!
    if (CFG.inviteRoomCode && CFG.inviteRoomCode.length >= 4) {
      setMode('pvp');
      const inp = $('joinRoomCodeInput');
      if (inp) inp.value = CFG.inviteRoomCode;
      joinOnlineRoom(CFG.inviteRoomCode);
    }

    setFullscreenButtons(false);
    document.addEventListener('fullscreenchange', () => {
      const stage = $('chessWorkspaceCard');
      const isFs = Boolean(document.fullscreenElement && stage && document.fullscreenElement === stage);
      if (!isFs && stage && stage.classList.contains('is-chess-expanded')) {
        return;
      }
      setFullscreenButtons(isFs);
      window.dispatchEvent(new Event('resize'));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeRulesModal();
        cancelPromotion();
        closeInMatchBotMenu();
        const stage = $('chessWorkspaceCard');
        if (stage && stage.classList.contains('is-chess-expanded')) {
          setStageExpanded(false);
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  global.TSChessApp = {
    setMode,
    startTowerLevel,
    startTowerFromPrimaryBtn,
    startPvpMatch,
    startPracticeMatch,
    selectPracticeLevel: (lv) => { state.practiceLevel = lv; sfx.click(); renderPracticeSetup(); },
    selectPvpTime: (min) => { state.pvpTimeMin = min; sfx.click(); renderPvpSetup(); },
    togglePvpAutoFlip: (checked) => { state.pvpAutoFlip = !!checked; },
    createOnlineRoom,
    quickMatchOnline,
    joinOnlineRoom,
    cancelOnlineRoom,
    copyRoomInviteLink,
    toggleInMatchBotMenu,
    closeInMatchBotMenu,
    switchInMatchBot,
    toggleHistoryDrawer,
    toggleLang,
    toggleSiteTheme,
    dismissGuestToast,
    backToLobby,
    handleResignClick,
    undoMoveAction,
    showHintAction,
    flipBoard,
    toggleEvalBar,
    toggleSound,
    toggleAutoQueen,
    toggleFullscreen,
    applyBoardTheme,
    confirmPromotion,
    cancelPromotion,
    loadLeaderboard,
    openRulesModal,
    closeRulesModal,
    stepRulesModal: (delta) => openRulesModal(state.rulesChapterIdx + delta),
  };
})(window);
