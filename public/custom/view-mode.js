(function () {
  const cfg = window.IoriCustomConfig?.viewMode;
  if (!cfg || !cfg.enabled) return;

  const STORAGE_KEY = 'iori_custom_view_mode';
  const MODES = [
    { id: 'card', label: '卡片', title: '当前：标准卡片视图（点击切换）' },
    { id: 'app', label: 'APP', title: '当前：APP 极简图标视图（点击切换）' },
    { id: 'compact', label: '紧凑', title: '当前：紧凑高密度视图（点击切换）' },
  ];

  function getSavedMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (MODES.some((m) => m.id === saved)) return saved;
    } catch { /* ignore */ }
    return MODES.some((m) => m.id === cfg.defaultMode) ? cfg.defaultMode : 'card';
  }

  function applyMode(modeId, btn) {
    document.body.classList.remove('iori-view-card', 'iori-view-app', 'iori-view-compact');
    if (modeId !== 'card') {
      document.body.classList.add(`iori-view-${modeId}`);
    }
    try {
      localStorage.setItem(STORAGE_KEY, modeId);
    } catch { /* ignore */ }

    const modeObj = MODES.find((m) => m.id === modeId) || MODES[0];
    if (btn) {
      btn.title = modeObj.title;
      btn.setAttribute('aria-label', modeObj.title);
      const textSpan = btn.querySelector('.iori-view-label');
      if (textSpan) textSpan.textContent = modeObj.label;
    }
  }

  function initViewModeSwitcher() {
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const container = themeToggleBtn?.parentElement;
    if (!container || document.getElementById('ioriViewModeBtn')) return;

    let currentMode = getSavedMode();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ioriViewModeBtn';
    btn.className = 'iori-custom-action-btn';

    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('width', '16');
    icon.setAttribute('height', '16');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '2');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('stroke-linejoin', 'round');
    icon.innerHTML = '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>';

    const label = document.createElement('span');
    label.className = 'iori-view-label';

    btn.appendChild(icon);
    btn.appendChild(label);

    btn.addEventListener('click', () => {
      const idx = MODES.findIndex((m) => m.id === currentMode);
      currentMode = MODES[(idx + 1) % MODES.length].id;
      applyMode(currentMode, btn);
      window.IoriHome?.showToast?.(`已切换至：${MODES.find((m) => m.id === currentMode)?.label}视图`);
    });

    container.insertBefore(btn, themeToggleBtn);
    applyMode(currentMode, btn);
  }

  initViewModeSwitcher();
})();
