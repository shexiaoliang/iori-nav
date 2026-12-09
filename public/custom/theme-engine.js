(function () {
  const cfg = window.IoriCustomConfig?.themeEngine;
  if (!cfg || !cfg.enabled) return;

  const STORAGE_KEY = 'iori_custom_theme_state_v1';
  const PREV_KEY = 'iori_custom_theme_prev_v1';
  const STYLE_TAG_ID = 'iori-custom-tweakcn-vars';

  const PRESETS = [
    { id: 'default', name: '默认跟随后台', swatch: '#416d9d', dark: null },
    { id: 'minimal-white', name: '极简纯净白', swatch: '#2563eb', dark: false },
    { id: 'deep-space', name: '深空暗夜蓝', swatch: '#1e3a8a', dark: true },
    { id: 'claude-warm', name: 'Claude 暖米', swatch: '#c96442', dark: false },
    { id: 'cyber-violet', name: '赛博紫灰', swatch: '#a855f7', dark: true },
    { id: 'forest-emerald', name: '森林墨绿', swatch: '#10b981', dark: true },
  ];

  // CSS 变量名与值的严格白名单校验（防止注入 url()/expression()/分号/花括号）
  const SAFE_VAR_NAME = /^--[a-zA-Z0-9_-]{1,50}$/;
  const SAFE_VAR_VALUE = /^[#a-zA-Z0-9(),.%\s/_+-]{1,120}$/;
  const FORBIDDEN_PATTERNS = /(url\s*\(|expression\s*\(|javascript:|@import|<|>|;|\{|\})/i;

  function sanitizeCssVars(inputObj) {
    const clean = {};
    if (!inputObj || typeof inputObj !== 'object') return clean;
    for (const [k, v] of Object.entries(inputObj)) {
      const key = String(k).trim();
      const val = String(v).trim();
      if (!SAFE_VAR_NAME.test(key)) continue;
      if (!SAFE_VAR_VALUE.test(val) || FORBIDDEN_PATTERNS.test(val)) continue;
      clean[key] = val;
    }
    return clean;
  }

  function parseTweakcnInput(rawText) {
    const text = String(rawText || '').trim();
    if (!text || text.length > 51200) return {};
    // 1. 尝试 JSON 格式
    if (text.startsWith('{')) {
      try {
        const parsed = JSON.parse(text);
        const flat = {};
        const source = parsed.cssVars?.light || parsed.vars || parsed;
        let count = 0;
        for (const [k, v] of Object.entries(source)) {
          if (count >= 100) break;
          const cssKey = k.startsWith('--') ? k : `--${k}`;
          flat[cssKey] = v;
          count += 1;
        }
        return sanitizeCssVars(flat);
      } catch {
        return {};
      }
    }
    // 2. 尝试 CSS 变量块（如 tweakcn 复制的 :root { --primary: ...; }）
    const vars = {};
    const regex = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+);/g;
    let match;
    let count = 0;
    while ((match = regex.exec(text)) !== null && count < 100) {
      vars[match[1]] = match[2];
      count += 1;
    }
    return sanitizeCssVars(vars);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return { preset: cfg.defaultPreset || 'default', customVars: {} };
  }

  function saveState(nextState, recordPrev = true) {
    try {
      if (recordPrev) {
        const prev = localStorage.getItem(STORAGE_KEY);
        if (prev) localStorage.setItem(PREV_KEY, prev);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch { /* ignore */ }
  }

  function applyThemeState(state, syncDarkMode = false) {
    const presetId = PRESETS.some((p) => p.id === state.preset) ? state.preset : 'default';
    if (presetId === 'default') {
      document.documentElement.removeAttribute('data-custom-theme');
    } else {
      document.documentElement.setAttribute('data-custom-theme', presetId);
    }

    if (syncDarkMode) {
      const preset = PRESETS.find((p) => p.id === presetId);
      const targetDark = preset && preset.dark !== null ? preset.dark : Boolean(state.dark);
      document.documentElement.classList.toggle('dark', targetDark);
      try {
        localStorage.setItem('theme', targetDark ? 'dark' : 'light');
      } catch { /* ignore */ }
    }

    let styleTag = document.getElementById(STYLE_TAG_ID);
    const cleanVars = sanitizeCssVars(state.customVars || {});
    const entries = Object.entries(cleanVars);
    if (entries.length === 0) {
      styleTag?.remove();
      return;
    }
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = STYLE_TAG_ID;
      document.head.appendChild(styleTag);
    }
    const rules = entries.map(([k, v]) => `  ${k}: ${v};`).join('\n');
    // 将常见 tweakcn 变量映射到导航站变量
    const mappedAccent = cleanVars['--primary'] || cleanVars['--custom-accent'];
    const accentRule = mappedAccent ? `  --custom-accent: ${mappedAccent};\n` : '';
    const mappedRadius = cleanVars['--radius'];
    const radiusRule = mappedRadius ? `  --card-radius: ${mappedRadius};\n` : '';
    styleTag.textContent = `:root {\n${rules}\n${accentRule}${radiusRule}}`;
  }

  function buildModal(currentStateRef) {
    const backdrop = document.createElement('div');
    backdrop.id = 'ioriThemeModalBackdrop';
    backdrop.className = 'iori-theme-modal-backdrop';

    const modal = document.createElement('div');
    modal.className = 'iori-theme-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', '主题皮肤设置');

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:0.5rem;';
    const title = document.createElement('h3');
    title.textContent = '🎨 主题皮肤与 tweakcn 引擎';
    title.style.cssText = 'font-size:1.05rem;font-weight:700;margin:0;';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.className = 'iori-theme-btn';
    closeBtn.addEventListener('click', () => backdrop.classList.remove('open'));
    header.appendChild(title);
    header.appendChild(closeBtn);

    const grid = document.createElement('div');
    grid.className = 'iori-theme-grid';

    const refreshActiveChips = () => {
      grid.querySelectorAll('.iori-theme-chip').forEach((chip) => {
        chip.classList.toggle('active', chip.dataset.preset === currentStateRef.current.preset);
      });
    };

    PRESETS.forEach((p) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'iori-theme-chip';
      chip.dataset.preset = p.id;
      const swatch = document.createElement('span');
      swatch.className = 'iori-theme-swatch';
      swatch.style.backgroundColor = p.swatch;
      const label = document.createElement('span');
      label.textContent = p.name;
      chip.appendChild(swatch);
      chip.appendChild(label);
      chip.addEventListener('click', () => {
        const next = { ...currentStateRef.current, preset: p.id };
        saveState(next, true);
        currentStateRef.current = next;
        applyThemeState(next, true);
        refreshActiveChips();
        window.IoriHome?.showToast?.(`已应用主题：${p.name}`);
      });
      grid.appendChild(chip);
    });

    const label = document.createElement('div');
    label.textContent = '粘贴 tweakcn CSS 变量或 JSON 配置（安全白名单校验）：';
    label.style.cssText = 'font-size:0.8rem;opacity:0.8;margin-bottom:0.4rem;';

    const textarea = document.createElement('textarea');
    textarea.className = 'iori-theme-textarea';
    textarea.placeholder = ':root {\n  --primary: #e11d48;\n  --radius: 14px;\n}';

    const btnRow = document.createElement('div');
    btnRow.className = 'iori-theme-btn-row';

    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'iori-theme-btn primary';
    applyBtn.textContent = '导入并应用';
    applyBtn.addEventListener('click', () => {
      const parsed = parseTweakcnInput(textarea.value);
      const count = Object.keys(parsed).length;
      if (count === 0) {
        window.IoriHome?.showToast?.('未识别到合法的 CSS 变量');
        return;
      }
      const next = { ...currentStateRef.current, customVars: parsed };
      saveState(next, true);
      currentStateRef.current = next;
      applyThemeState(next, false);
      window.IoriHome?.showToast?.(`已导入 ${count} 项主题变量`);
    });

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'iori-theme-btn';
    exportBtn.textContent = '导出当前配置';
    exportBtn.addEventListener('click', () => {
      const exported = JSON.stringify(currentStateRef.current, null, 2);
      textarea.value = exported;
      navigator.clipboard?.writeText(exported).catch(() => {});
      window.IoriHome?.showToast?.('当前主题配置已写入输入框并复制');
    });

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'iori-theme-btn';
    undoBtn.textContent = '回退上一套';
    undoBtn.addEventListener('click', () => {
      try {
        const prevRaw = localStorage.getItem(PREV_KEY);
        if (!prevRaw) {
          window.IoriHome?.showToast?.('暂无可回退的历史主题');
          return;
        }
        const prevState = JSON.parse(prevRaw);
        saveState(prevState, false);
        currentStateRef.current = prevState;
        applyThemeState(prevState, true);
        refreshActiveChips();
        window.IoriHome?.showToast?.('已回退到上一套主题');
      } catch {
        window.IoriHome?.showToast?.('回退失败');
      }
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'iori-theme-btn';
    resetBtn.textContent = '恢复默认';
    resetBtn.addEventListener('click', () => {
      const next = { preset: 'default', customVars: {}, dark: false };
      saveState(next, true);
      currentStateRef.current = next;
      applyThemeState(next, true);
      textarea.value = '';
      refreshActiveChips();
      window.IoriHome?.showToast?.('已恢复默认主题');
    });

    btnRow.append(applyBtn, exportBtn, undoBtn, resetBtn);
    modal.append(header, grid, label, textarea, btnRow);
    backdrop.appendChild(modal);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.remove('open');
    });

    document.body.appendChild(backdrop);
    refreshActiveChips();
    return { backdrop, refreshActiveChips };
  }

  function initThemeEngine() {
    const stateRef = { current: loadState() };
    applyThemeState(stateRef.current, false);

    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const container = themeToggleBtn?.parentElement;
    if (!container || document.getElementById('ioriThemePaletteBtn')) return;

    const modalApi = buildModal(stateRef);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ioriThemePaletteBtn';
    btn.className = 'iori-custom-action-btn';
    btn.title = '主题皮肤与 tweakcn 换肤';
    btn.setAttribute('aria-label', '主题皮肤与 tweakcn 换肤');
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>';

    btn.addEventListener('click', () => {
      modalApi.refreshActiveChips();
      modalApi.backdrop.classList.add('open');
    });

    container.insertBefore(btn, themeToggleBtn);
  }

  initThemeEngine();
})();
