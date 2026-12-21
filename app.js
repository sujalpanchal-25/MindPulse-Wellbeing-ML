(() => {
  'use strict';

  // Supported country list matching the backend model groups
  const TOP_COUNTRIES = [
    'India', 'USA', 'Canada', 'Australia', 'UK',
    'Germany', 'Mexico', 'Turkey', 'France', 'Other'
  ];

  const PLATFORMS = [
    { name: 'Instagram', code: 'IG', color: '#E1306C' },
    { name: 'TikTok', code: 'TT', color: '#00B4D8' },
    { name: 'YouTube', code: 'YT', color: '#EF4444' },
    { name: 'Facebook', code: 'FB', color: '#3B82F6' },
    { name: 'LinkedIn', code: 'IN', color: '#0A66C2' },
    { name: 'Twitter', code: 'X', color: '#64748B' },
    { name: 'Snapchat', code: 'SC', color: '#EAB308' },
    { name: 'WhatsApp', code: 'WA', color: '#10B981' },
    { name: 'LINE', code: 'LN', color: '#22C55E' },
    { name: 'VKontakte', code: 'VK', color: '#4F46E5' },
    { name: 'WeChat', code: 'WC', color: '#16A34A' },
    { name: 'KakaoTalk', code: 'KK', color: '#F59E0B' }
  ];

  const STRESS_DESCRIPTIONS = {
    'Low': 'Calm and steady pace',
    'Medium': 'Moderate day-to-day pressure',
    'High': 'Noticeable mental load lately',
    'Very High': 'Feeling stretched thin right now'
  };

  // Empirical distribution quantiles (N=4998) for honest student comparison
  const SCORE_QUANTILES = [
    { q: 0, s: 3.6 }, { q: 10, s: 4.6 }, { q: 25, s: 5.1 },
    { q: 50, s: 6.1 }, { q: 75, s: 7.1 }, { q: 90, s: 8.0 }, { q: 100, s: 9.4 }
  ];

  const PRESETS = {
    thriving: {
      Age: 22, Gender: 'Female', Country: 'Canada', Academic_Level: 'Undergraduate',
      Most_Used_Platform: 'YouTube', Purpose_Of_Use: 'Education',
      Avg_Daily_Usage_Hours: 2.4, Daily_Unlocks: 111, Study_Hours: 5.1,
      Physical_Activity_Hours: 2.3, Sleep_Hours_Per_Night: 8.7, Stress_Level: 'Low'
    },
    balanced: {
      Age: 21, Gender: 'Male', Country: 'UK', Academic_Level: 'Undergraduate',
      Most_Used_Platform: 'Instagram', Purpose_Of_Use: 'Entertainment',
      Avg_Daily_Usage_Hours: 4.8, Daily_Unlocks: 179, Study_Hours: 4.0,
      Physical_Activity_Hours: 1.2, Sleep_Hours_Per_Night: 7.1, Stress_Level: 'Medium'
    },
    overloaded: {
      Age: 19, Gender: 'Female', Country: 'USA', Academic_Level: 'Undergraduate',
      Most_Used_Platform: 'TikTok', Purpose_Of_Use: 'Entertainment',
      Avg_Daily_Usage_Hours: 7.0, Daily_Unlocks: 215, Study_Hours: 1.8,
      Physical_Activity_Hours: 0.4, Sleep_Hours_Per_Night: 5.0, Stress_Level: 'Very High'
    }
  };

  // Application State (exact keys matching backend input fields)
  const state = { ...PRESETS.balanced };
  const apiBase = (localStorage.getItem('mindpulse_api_base') || 'http://127.0.0.1:8000').replace(/\/+$/, '');
  let history = loadHistory();
  let lastScore = null;

  // DOM References
  const el = {
    apiStatusDot: document.getElementById('apiStatusDot'),
    apiStatusText: document.getElementById('apiStatusText'),
    themeToggle: document.getElementById('themeToggle'),

    form: document.getElementById('predictionForm'),
    ageRange: document.getElementById('ageRange'),
    ageInput: document.getElementById('ageInput'),
    ageCohortHint: document.getElementById('ageCohortHint'),
    countrySelect: document.getElementById('countrySelect'),
    platformGrid: document.getElementById('platformGrid'),

    usageRange: document.getElementById('usageRange'),
    usageInput: document.getElementById('usageInput'),
    usageZoneTag: document.getElementById('usageZoneTag'),
    unlocksRange: document.getElementById('unlocksRange'),
    unlocksInput: document.getElementById('unlocksInput'),
    unlocksZoneTag: document.getElementById('unlocksZoneTag'),

    sleepRange: document.getElementById('sleepRange'),
    sleepInput: document.getElementById('sleepInput'),
    studyRange: document.getElementById('studyRange'),
    studyInput: document.getElementById('studyInput'),
    activityRange: document.getElementById('activityRange'),
    activityInput: document.getElementById('activityInput'),

    timeBudgetPill: document.getElementById('timeBudgetPill'),
    budgetWarningText: document.getElementById('budgetWarningText'),
    barSleep: document.getElementById('barSleep'),
    barStudy: document.getElementById('barStudy'),
    barUsage: document.getElementById('barUsage'),
    barActivity: document.getElementById('barActivity'),
    legSleep: document.getElementById('legSleep'),
    legStudy: document.getElementById('legStudy'),
    legUsage: document.getElementById('legUsage'),
    legActivity: document.getElementById('legActivity'),
    legFree: document.getElementById('legFree'),
    stressCohortMean: document.getElementById('stressCohortMean'),

    validationAlert: document.getElementById('validationAlert'),
    resetBtn: document.getElementById('resetBtn'),
    predictBtn: document.getElementById('predictBtn'),
    predictBtnText: document.getElementById('predictBtnText'),
    predictLoader: document.getElementById('predictLoader'),

    tierBadge: document.getElementById('tierBadge'),
    gaugeProgress: document.getElementById('gaugeProgress'),
    scoreValue: document.getElementById('scoreValue'),
    scoreSublabel: document.getElementById('scoreSublabel'),
    percentileVal: document.getElementById('percentileVal'),
    deltaMeanVal: document.getElementById('deltaMeanVal'),
    apiErrorBox: document.getElementById('apiErrorBox'),

    radarSvg: document.getElementById('radarSvg'),
    wellbeingInsights: document.getElementById('wellbeingInsights'),

    historyList: document.getElementById('historyList'),
    historyCount: document.getElementById('historyCount'),
    clearHistoryBtn: document.getElementById('clearHistoryBtn')
  };

  const GAUGE_ARC_LENGTH = 368; // Computed dynamically on init

  function init() {
    initTheme();
    populateCountries();
    renderPlatforms();
    initGaugeTrack();
    bindEvents();
    syncUIFromState();
    renderHistory();
    pingApi();
  }

  function initTheme() {
    const saved = localStorage.getItem('mindpulse_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
  }

  function initGaugeTrack() {
    if (el.gaugeProgress && typeof el.gaugeProgress.getTotalLength === 'function') {
      const len = el.gaugeProgress.getTotalLength();
      el.gaugeProgress.dataset.len = String(len);
      el.gaugeProgress.style.strokeDasharray = `${len}`;
      el.gaugeProgress.style.strokeDashoffset = `${len}`;
    }
  }

  function populateCountries() {
    el.countrySelect.innerHTML = '';
    TOP_COUNTRIES.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c === 'Other' ? 'Other Country' : c;
      el.countrySelect.appendChild(opt);
    });
  }

  function renderPlatforms() {
    el.platformGrid.innerHTML = '';
    PLATFORMS.forEach((plat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'plat-card';
      btn.dataset.value = plat.name;
      btn.innerHTML = `
        <span class="plat-badge" style="background:${plat.color}">${plat.code}</span>
        <span>${plat.name}</span>
      `;
      btn.addEventListener('click', () => {
        state.Most_Used_Platform = plat.name;
        clearPresetHighlight();
        syncUIFromState();
      });
      el.platformGrid.appendChild(btn);
    });
  }

  function bindEvents() {
    // Theme Toggle
    el.themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('mindpulse_theme', next);
      renderRadarChart();
    });

    // Preset Profiles
    document.querySelectorAll('.preset-chip[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset;
        if (!PRESETS[key]) return;
        Object.assign(state, PRESETS[key]);
        document.querySelectorAll('.preset-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        syncUIFromState();
        if (lastScore !== null) {
          submitPrediction();
        }
      });
    });

    // Segmented Controls (Gender, Academic_Level, Purpose_Of_Use, Stress_Level)
    document.querySelectorAll('.segmented-control[data-field]').forEach((group) => {
      const field = group.dataset.field;
      group.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state[field] = btn.dataset.value;
          clearPresetHighlight();
          syncUIFromState();
        });
      });
    });

    // Country Select & Quick Pills
    el.countrySelect.addEventListener('change', () => {
      state.Country = el.countrySelect.value;
      clearPresetHighlight();
      syncUIFromState();
    });

    document.querySelectorAll('.micro-pill[data-country]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.Country = btn.dataset.country;
        clearPresetHighlight();
        syncUIFromState();
      });
    });

    // Numeric & Range Two-way Bindings
    bindNumericPair(el.ageRange, el.ageInput, 'Age', true, 10, 100);
    bindNumericPair(el.usageRange, el.usageInput, 'Avg_Daily_Usage_Hours', false, 0, 24);
    bindNumericPair(el.unlocksRange, el.unlocksInput, 'Daily_Unlocks', true, 0, 10000);
    bindNumericPair(el.sleepRange, el.sleepInput, 'Sleep_Hours_Per_Night', false, 0, 24);
    bindNumericPair(el.studyRange, el.studyInput, 'Study_Hours', false, 0, 24);
    bindNumericPair(el.activityRange, el.activityInput, 'Physical_Activity_Hours', false, 0, 24);

    // Form Submit & Reset
    el.form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitPrediction();
    });

    el.resetBtn.addEventListener('click', () => {
      Object.assign(state, PRESETS.balanced);
      document.querySelectorAll('.preset-chip').forEach((b) => {
        b.classList.toggle('active', b.dataset.preset === 'balanced');
      });
      syncUIFromState();
      hideError();
      hideValidation();
    });

    el.clearHistoryBtn.addEventListener('click', () => {
      history = [];
      localStorage.removeItem('mindpulse_history');
      renderHistory();
    });
  }

  function bindNumericPair(rangeEl, numEl, field, isInt, min, max) {
    rangeEl.addEventListener('input', () => {
      const val = isInt ? parseInt(rangeEl.value, 10) : parseFloat(rangeEl.value);
      state[field] = val;
      clearPresetHighlight();
      syncUIFromState();
    });

    numEl.addEventListener('input', () => {
      const parsed = isInt ? parseInt(numEl.value, 10) : parseFloat(numEl.value);
      if (Number.isNaN(parsed)) return;
      state[field] = parsed;
      clearPresetHighlight();
      updateDynamicReadouts();
      const clampedSlider = Math.min(Number(rangeEl.max), Math.max(Number(rangeEl.min), parsed));
      updateSliderFill(rangeEl, clampedSlider);
      rangeEl.value = clampedSlider;
    });

    numEl.addEventListener('blur', () => {
      let parsed = isInt ? parseInt(numEl.value, 10) : parseFloat(numEl.value);
      if (Number.isNaN(parsed)) parsed = PRESETS.balanced[field];
      parsed = Math.max(min, Math.min(max, parsed));
      state[field] = isInt ? Math.round(parsed) : Number(parsed.toFixed(1));
      syncUIFromState();
    });
  }

  function clearPresetHighlight() {
    document.querySelectorAll('.preset-chip').forEach((b) => b.classList.remove('active'));
  }

  function updateSliderFill(slider, valueOverride) {
    const min = Number(slider.min);
    const max = Number(slider.max);
    const val = valueOverride !== undefined ? valueOverride : Number(slider.value);
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    slider.style.setProperty('--pct', `${pct}%`);
  }

  function syncUIFromState() {
    el.ageInput.value = state.Age;
    el.ageRange.value = state.Age;
    updateSliderFill(el.ageRange);

    el.usageInput.value = state.Avg_Daily_Usage_Hours;
    el.usageRange.value = Math.min(16, state.Avg_Daily_Usage_Hours);
    updateSliderFill(el.usageRange);

    el.unlocksInput.value = state.Daily_Unlocks;
    el.unlocksRange.value = Math.min(350, state.Daily_Unlocks);
    updateSliderFill(el.unlocksRange);

    el.sleepInput.value = state.Sleep_Hours_Per_Night;
    el.sleepRange.value = Math.min(14, state.Sleep_Hours_Per_Night);
    updateSliderFill(el.sleepRange);

    el.studyInput.value = state.Study_Hours;
    el.studyRange.value = Math.min(14, state.Study_Hours);
    updateSliderFill(el.studyRange);

    el.activityInput.value = state.Physical_Activity_Hours;
    el.activityRange.value = Math.min(8, state.Physical_Activity_Hours);
    updateSliderFill(el.activityRange);

    el.countrySelect.value = TOP_COUNTRIES.includes(state.Country) ? state.Country : 'Other';
    document.querySelectorAll('.micro-pill[data-country]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.country === state.Country);
    });

    document.querySelectorAll('.segmented-control[data-field]').forEach((group) => {
      const field = group.dataset.field;
      group.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.value === state[field]);
      });
    });

    el.platformGrid.querySelectorAll('.plat-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.value === state.Most_Used_Platform);
    });

    updateDynamicReadouts();
  }

  function updateDynamicReadouts() {
    el.ageCohortHint.textContent = (state.Age >= 18 && state.Age <= 24)
      ? 'Student age (18–24)'
      : 'Outside 18–24 range';

    el.stressCohortMean.textContent = STRESS_DESCRIPTIONS[state.Stress_Level] || '';

    el.usageZoneTag.className = 'zone-tag';
    if (state.Avg_Daily_Usage_Hours <= 3.0) {
      el.usageZoneTag.textContent = 'Balanced';
      el.usageZoneTag.classList.add('good');
    } else if (state.Avg_Daily_Usage_Hours <= 5.5) {
      el.usageZoneTag.textContent = 'Moderate';
      el.usageZoneTag.classList.add('warn');
    } else {
      el.usageZoneTag.textContent = 'Heavy Use';
      el.usageZoneTag.classList.add('risk');
    }

    const wakingHrs = Math.max(4, 24 - state.Sleep_Hours_Per_Night);
    el.unlocksZoneTag.textContent = `~${(state.Daily_Unlocks / wakingHrs).toFixed(1)} / waking hr`;

    const sleep = Math.max(0, state.Sleep_Hours_Per_Night);
    const study = Math.max(0, state.Study_Hours);
    const usage = Math.max(0, state.Avg_Daily_Usage_Hours);
    const activity = Math.max(0, state.Physical_Activity_Hours);
    const total = sleep + study + usage + activity;
    const scaleBase = Math.max(24, total);

    el.barSleep.style.width = `${(sleep / scaleBase) * 100}%`;
    el.barStudy.style.width = `${(study / scaleBase) * 100}%`;
    el.barUsage.style.width = `${(usage / scaleBase) * 100}%`;
    el.barActivity.style.width = `${(activity / scaleBase) * 100}%`;

    el.legSleep.textContent = `${sleep.toFixed(1)}h`;
    el.legStudy.textContent = `${study.toFixed(1)}h`;
    el.legUsage.textContent = `${usage.toFixed(1)}h`;
    el.legActivity.textContent = `${activity.toFixed(1)}h`;
    const free = Math.max(0, 24 - total);
    el.legFree.textContent = `${free.toFixed(1)}h`;

    el.timeBudgetPill.textContent = `${total.toFixed(1)}h / 24h`;
    const isOver = total > 24.0;
    el.timeBudgetPill.classList.toggle('over', isOver);
    el.budgetWarningText.classList.toggle('over', isOver);
    el.budgetWarningText.textContent = isOver
      ? `Total is ${(total - 24).toFixed(1)}h over 24h — consider trimming daily hours`
      : `${free.toFixed(1)}h left for meals, rest & hobbies`;

    renderRadarChart();
    renderWellbeingInsights();
  }

  function renderRadarChart() {
    const norm = (val, min, max, invert = false) => {
      const clamped = Math.max(min, Math.min(max, val));
      const ratio = (clamped - min) / (max - min);
      return invert ? 1 - ratio : ratio;
    };

    const userAxes = [
      norm(state.Avg_Daily_Usage_Hours, 1.0, 9.0, true),
      norm(state.Sleep_Hours_Per_Night, 3.6, 9.5, false),
      norm(state.Daily_Unlocks, 60, 275, true),
      norm(state.Study_Hours, 0.3, 8.0, false),
      norm(state.Physical_Activity_Hours, 0, 4.0, false)
    ];

    const medianAxes = [
      norm(5.0, 1.0, 9.0, true),
      norm(6.6, 3.6, 9.5, false),
      norm(171, 60, 275, true),
      norm(2.8, 0.3, 8.0, false),
      norm(1.7, 0, 4.0, false)
    ];

    const thrivingAxes = [
      norm(2.8, 1.0, 9.0, true),
      norm(8.0, 3.6, 9.5, false),
      norm(115, 60, 275, true),
      norm(5.0, 0.3, 8.0, false),
      norm(2.3, 0, 4.0, false)
    ];

    const labels = ['Less Screen', 'Quality Sleep', 'Fewer Checks', 'Study Focus', 'Movement'];
    const cx = 170;
    const cy = 140;
    const radius = 84;
    const levels = [0.25, 0.5, 0.75, 1.0];
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const gridStroke = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(148, 163, 184, 0.16)';
    const labelColor = isLight ? '#475569' : '#cbd5e1';
    const pointBorder = isLight ? '#ffffff' : '#080e1e';

    const polarPoint = (idx, scale) => {
      const angle = (-Math.PI / 2) + (idx * (2 * Math.PI / 5));
      return [cx + Math.cos(angle) * radius * scale, cy + Math.sin(angle) * radius * scale];
    };

    const polyPoints = (vals) => vals.map((v, i) => polarPoint(i, Math.max(0.1, v)).join(',')).join(' ');

    let svg = '';
    levels.forEach((lv) => {
      const pts = labels.map((_, i) => polarPoint(i, lv).join(',')).join(' ');
      svg += `<polygon points="${pts}" fill="none" stroke="${gridStroke}" stroke-width="1" />`;
    });

    labels.forEach((lbl, i) => {
      const [x, y] = polarPoint(i, 1.0);
      const [lx, ly] = polarPoint(i, 1.25);
      svg += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${gridStroke}" stroke-width="1" />`;
      svg += `<text x="${lx}" y="${ly + 3}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="600" fill="${labelColor}">${lbl}</text>`;
    });

    svg += `<polygon points="${polyPoints(medianAxes)}" fill="rgba(148, 163, 184, 0.1)" stroke="rgba(148, 163, 184, 0.55)" stroke-width="1.3" stroke-dasharray="4 3" />`;
    svg += `<polygon points="${polyPoints(thrivingAxes)}" fill="rgba(167, 139, 250, 0.1)" stroke="#a78bfa" stroke-width="1.5" stroke-dasharray="5 3" />`;
    svg += `<polygon points="${polyPoints(userAxes)}" fill="rgba(45, 212, 191, 0.2)" stroke="#2dd4bf" stroke-width="2.1" />`;

    userAxes.forEach((v, i) => {
      const [px, py] = polarPoint(i, Math.max(0.1, v));
      svg += `<circle cx="${px}" cy="${py}" r="3.8" fill="#2dd4bf" stroke="${pointBorder}" stroke-width="1.4" />`;
    });

    el.radarSvg.innerHTML = svg;
  }

  function renderWellbeingInsights() {
    const notes = [];

    if (state.Avg_Daily_Usage_Hours <= 3.0) {
      notes.push({
        tone: 'good',
        title: 'Mindful screen boundaries',
        body: `Spending ${state.Avg_Daily_Usage_Hours.toFixed(1)} hours a day on ${state.Most_Used_Platform} leaves plenty of room for offline rest and focus.`
      });
    } else if (state.Avg_Daily_Usage_Hours <= 5.5) {
      notes.push({
        tone: 'gentle',
        title: 'Moderate daily screen time',
        body: `At ${state.Avg_Daily_Usage_Hours.toFixed(1)} hours/day, trimming even 1 hour of evening scrolling can noticeably ease mental fatigue.`
      });
    } else {
      notes.push({
        tone: 'care',
        title: 'Heavy screen load',
        body: `${state.Avg_Daily_Usage_Hours.toFixed(1)} hours/day on screens can crowd out recovery. Try setting an app timer or a screen-free wind-down hour.`
      });
    }

    if (state.Sleep_Hours_Per_Night >= 7.5) {
      notes.push({
        tone: 'good',
        title: 'Restorative sleep habit',
        body: `Getting ${state.Sleep_Hours_Per_Night.toFixed(1)} hours of sleep supports emotional steadiness, memory, and daily energy.`
      });
    } else if (state.Sleep_Hours_Per_Night >= 6.0) {
      notes.push({
        tone: 'gentle',
        title: 'Room for deeper rest',
        body: `${state.Sleep_Hours_Per_Night.toFixed(1)} hours is close to healthy targets—aiming for 7.5–8.5 hours helps buffer study stress.`
      });
    } else {
      notes.push({
        tone: 'care',
        title: 'Running low on sleep',
        body: `${state.Sleep_Hours_Per_Night.toFixed(1)} hours per night is quite short. Protecting your bedtime can quickly lift focus and mood.`
      });
    }

    if (state.Physical_Activity_Hours >= 1.5 && state.Daily_Unlocks <= 140) {
      notes.push({
        tone: 'good',
        title: 'Steady movement & focus',
        body: `${state.Physical_Activity_Hours.toFixed(1)} hours of movement and ${state.Daily_Unlocks} phone checks keep your day grounded and less fragmented.`
      });
    } else if (state.Daily_Unlocks > 195) {
      notes.push({
        tone: 'care',
        title: 'Frequent phone check-ins',
        body: `${state.Daily_Unlocks} unlocks a day fragments attention. Silencing non-urgent notifications during study blocks can bring calm.`
      });
    } else {
      notes.push({
        tone: state.Stress_Level === 'Low' ? 'good' : 'gentle',
        title: `${state.Stress_Level} stress & movement balance`,
        body: `Pairing ${state.Study_Hours.toFixed(1)}h of study with a short walk or stretch during breaks helps release built-up tension.`
      });
    }

    const icons = {
      good: '<svg viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5l3 3 6-6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      gentle: '<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.5"/><path d="M8 5.3v3l1.8 1.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
      care: '<svg viewBox="0 0 16 16" fill="none"><path d="M8 13.3s-4.7-3-4.7-6.4a2.8 2.8 0 014.7-2 2.8 2.8 0 014.7 2c0 3.4-4.7 6.4-4.7 6.4z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>'
    };

    el.wellbeingInsights.innerHTML = notes.map((item) => `
      <div class="insight-item">
        <span class="insight-badge ${item.tone}" aria-hidden="true">${icons[item.tone]}</span>
        <div class="insight-copy">
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.body)}</p>
        </div>
      </div>
    `).join('');
  }

  function buildPayload() {
    return {
      Age: Number(state.Age),
      Gender: state.Gender,
      Country: state.Country,
      Academic_Level: state.Academic_Level,
      Most_Used_Platform: state.Most_Used_Platform,
      Purpose_Of_Use: state.Purpose_Of_Use,
      Avg_Daily_Usage_Hours: Number(state.Avg_Daily_Usage_Hours),
      Daily_Unlocks: Number(state.Daily_Unlocks),
      Study_Hours: Number(state.Study_Hours),
      Physical_Activity_Hours: Number(state.Physical_Activity_Hours),
      Sleep_Hours_Per_Night: Number(state.Sleep_Hours_Per_Night),
      Stress_Level: state.Stress_Level
    };
  }

  function validatePayload(payload) {
    if (!Number.isInteger(payload.Age) || payload.Age < 10 || payload.Age > 100) {
      return 'Please enter an age between 10 and 100.';
    }
    if (!payload.Country || !payload.Country.trim()) {
      return 'Please select your country.';
    }
    for (const [k, label] of [
      ['Avg_Daily_Usage_Hours', 'Daily screen time'],
      ['Study_Hours', 'Daily study hours'],
      ['Physical_Activity_Hours', 'Movement & exercise hours'],
      ['Sleep_Hours_Per_Night', 'Nightly sleep hours']
    ]) {
      if (Number.isNaN(payload[k]) || payload[k] < 0 || payload[k] > 24) {
        return `${label} must be between 0 and 24 hours.`;
      }
    }
    if (!Number.isInteger(payload.Daily_Unlocks) || payload.Daily_Unlocks < 0) {
      return 'Phone checks per day must be 0 or higher.';
    }
    return null;
  }

  function showValidation(msg) {
    el.validationAlert.textContent = msg;
    el.validationAlert.classList.remove('hidden');
  }

  function hideValidation() {
    el.validationAlert.classList.add('hidden');
  }

  function showError(html) {
    el.apiErrorBox.innerHTML = html;
    el.apiErrorBox.classList.remove('hidden');
  }

  function hideError() {
    el.apiErrorBox.classList.add('hidden');
  }

  async function pingApi() {
    el.apiStatusDot.className = 'status-dot';
    el.apiStatusText.textContent = 'Connecting...';
    try {
      const res = await fetch(`${apiBase}/`, { method: 'GET' });
      if (res.ok) {
        el.apiStatusDot.className = 'status-dot online';
        el.apiStatusText.textContent = 'Service Ready';
      } else {
        el.apiStatusDot.className = 'status-dot offline';
        el.apiStatusText.textContent = 'Service Unavailable';
      }
    } catch (_) {
      el.apiStatusDot.className = 'status-dot offline';
      el.apiStatusText.textContent = 'Offline Mode';
    }
  }

  async function submitPrediction() {
    const payload = buildPayload();
    const errMsg = validatePayload(payload);
    if (errMsg) {
      showValidation(errMsg);
      return;
    }
    hideValidation();
    hideError();

    el.predictBtn.disabled = true;
    el.predictLoader.classList.remove('hidden');
    el.predictBtnText.textContent = 'Calculating...';

    try {
      const res = await fetch(`${apiBase}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const rawText = await res.text();
      let data = null;
      try {
        data = JSON.parse(rawText);
      } catch (_) {
        data = null;
      }

      if (!res.ok) {
        const detail = data?.detail
          ? (typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail))
          : rawText || `Status ${res.status}`;
        throw new Error(detail);
      }

      if (typeof data?.predicted_mental_health_score !== 'number') {
        throw new Error('Could not read your wellbeing score from the response.');
      }

      el.apiStatusDot.className = 'status-dot online';
      el.apiStatusText.textContent = 'Service Ready';
      applyScoreResult(data.predicted_mental_health_score, payload);
    } catch (err) {
      el.apiStatusDot.className = 'status-dot offline';
      el.apiStatusText.textContent = 'Offline Mode';
      const isNetworkErr = err.name === 'TypeError' || /Failed to fetch|NetworkError/i.test(err.message);
      if (isNetworkErr) {
        showError(`
          <strong>Assessment service is currently offline.</strong><br/>
          Please start your local MindPulse server and try again.
        `);
      } else {
        showError(`<strong>Could not complete check-in:</strong> ${escapeHtml(err.message)}`);
      }
    } finally {
      el.predictBtn.disabled = false;
      el.predictLoader.classList.add('hidden');
      el.predictBtnText.textContent = 'Check My Wellbeing Score';
    }
  }

  function applyScoreResult(score, payload) {
    const prev = lastScore ?? 0;
    lastScore = score;

    animateNumber(el.scoreValue, prev, score, 550);

    const len = Number(el.gaugeProgress.dataset.len || GAUGE_ARC_LENGTH);
    const ratio = Math.max(0, Math.min(1, score / 10));
    el.gaugeProgress.style.strokeDashoffset = String(len * (1 - ratio));

    let tier = 'Balanced';
    let tierClass = 'tier-balanced';
    let sub = 'Steady day-to-day wellbeing with room to recharge even more';

    if (score >= 7.5) {
      tier = 'Thriving';
      tierClass = 'tier-thriving';
      sub = 'Great daily rhythm — your rest and screen habits are supporting you well';
    } else if (score >= 6.2) {
      tier = 'Balanced';
      tierClass = 'tier-balanced';
      sub = 'Above typical student levels — small tweaks can boost your calm further';
    } else if (score >= 5.0) {
      tier = 'Could Use a Reset';
      tierClass = 'tier-strain';
      sub = 'Screen fatigue or shorter sleep may be weighing on your energy';
    } else {
      tier = 'Needs Extra Care';
      tierClass = 'tier-risk';
      sub = 'High daily strain detected — prioritizing rest and offline time may help';
    }

    el.tierBadge.textContent = tier;
    el.tierBadge.className = `tier-badge ${tierClass}`;
    el.scoreSublabel.textContent = sub;

    const pct = estimatePercentile(score);
    el.percentileVal.textContent = `Top ${Math.max(1, Math.round(100 - pct))}%`;
    const delta = score - 6.23;
    el.deltaMeanVal.textContent = `${delta >= 0 ? '+' : ''}${delta.toFixed(2)} ${delta >= 0 ? 'above' : 'below'} typical`;

    addHistoryItem({
      score,
      tier,
      tierClass,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      payload
    });
  }

  function estimatePercentile(score) {
    if (score <= SCORE_QUANTILES[0].s) return 1;
    if (score >= SCORE_QUANTILES[SCORE_QUANTILES.length - 1].s) return 99;
    for (let i = 1; i < SCORE_QUANTILES.length; i++) {
      const a = SCORE_QUANTILES[i - 1];
      const b = SCORE_QUANTILES[i];
      if (score <= b.s) {
        const t = (score - a.s) / (b.s - a.s);
        return a.q + t * (b.q - a.q);
      }
    }
    return 50;
  }

  function animateNumber(node, from, to, duration) {
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      node.textContent = (from + (to - from) * eased).toFixed(2);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem('mindpulse_history') || '[]');
    } catch (_) {
      return [];
    }
  }

  function addHistoryItem(entry) {
    history.unshift(entry);
    history = history.slice(0, 12);
    localStorage.setItem('mindpulse_history', JSON.stringify(history));
    renderHistory();
  }

  function renderHistory() {
    el.historyCount.textContent = String(history.length);
    if (!history.length) {
      el.historyList.innerHTML = '<div class="empty-state">Complete a check-in to save and compare your wellbeing scores over time.</div>';
      return;
    }

    el.historyList.innerHTML = '';
    history.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'history-card';
      card.title = 'Click to reload this check-in';
      card.innerHTML = `
        <div class="history-card-top">
          <span class="history-score">${item.score.toFixed(2)}</span>
          <span class="tier-badge ${item.tierClass}">${escapeHtml(item.tier)}</span>
        </div>
        <div class="history-meta">
          ${escapeHtml(item.payload.Most_Used_Platform)} • ${item.payload.Avg_Daily_Usage_Hours}h screen • ${item.payload.Sleep_Hours_Per_Night}h sleep • ${escapeHtml(item.payload.Stress_Level)} stress
        </div>
        <div class="history-time">${escapeHtml(item.timestamp)} • ${escapeHtml(item.payload.Country)}</div>
      `;
      card.addEventListener('click', () => {
        Object.assign(state, item.payload);
        clearPresetHighlight();
        syncUIFromState();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      el.historyList.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  init();
})();
