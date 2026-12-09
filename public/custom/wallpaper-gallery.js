(function () {
  const cfg = window.IoriCustomConfig?.wallpaperGallery;
  if (!cfg || !cfg.enabled) return;

  const STORAGE_KEY = 'iori_custom_wallpaper_v1';

  const GALLERY = {
    '唯美人像': [
      { name: '光影佳人', url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=2200&q=85' },
      { name: '日落侧颜', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=2200&q=85' },
      { name: '森系仙气', url: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=2200&q=85' },
      { name: '复古电影感', url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=2200&q=85' },
      { name: '海风漫步', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=2200&q=85' },
      { name: '霓虹人像', url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=2200&q=85' },
    ],
    '绝美风景': [
      { name: '优胜美地暮色', url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2400&q=85' },
      { name: '极光星夜', url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=2400&q=85' },
      { name: '雪山碧湖', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2400&q=85' },
      { name: '富士山樱韵', url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=2400&q=85' },
      { name: '海岸霞光', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2400&q=85' },
      { name: '海上帆影', url: 'https://img.peapix.com/dc6e559cacb14f9c83b46d5a7f189bab_1920.jpg' },
    ],
    '赛博星空': [
      { name: '赛博霓虹城', url: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=2400&q=85' },
      { name: '深空星云', url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2400&q=85' },
      { name: '东京雨夜', url: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=2400&q=85' },
      { name: '银河穹顶', url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2400&q=85' },
      { name: '幻彩极光波', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=2400&q=85' },
      { name: '暗夜科技感', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=2400&q=85' },
    ],
    '极简美学': [
      { name: '晨雾山峦', url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=2400&q=85' },
      { name: '几何光影', url: 'https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=2400&q=85' },
      { name: '静谧沙丘', url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=2400&q=85' },
      { name: '纯净冰川', url: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=2400&q=85' },
      { name: '柔光水波', url: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2400&q=85' },
      { name: '暗金质感', url: 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?auto=format&fit=crop&w=2400&q=85' },
    ],
  };

  function sanitizeHttpUrl(url) {
    try {
      const u = new URL(String(url || '').trim());
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : '';
    } catch {
      return '';
    }
  }

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return null;
  }

  function applyWallpaper(url, blurPx) {
    const bg = document.getElementById('fixed-background');
    if (!bg) return;
    let img = bg.querySelector('img');
    if (url) {
      if (!img) {
        img = document.createElement('img');
        img.alt = '';
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;transition:filter 0.25s ease;';
        bg.textContent = '';
        bg.appendChild(img);
      }
      img.src = url;
      const b = Number.isFinite(Number(blurPx)) ? Number(blurPx) : 4;
      img.style.filter = b > 0 ? `blur(${b}px)` : 'none';
      img.style.transform = b > 0 ? 'scale(1.03)' : 'none';
    }
  }

  function saveAndApply(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* ignore */ }
    if (state?.url) applyWallpaper(state.url, state.blur);
  }

  function initWallpaperGallery() {
    const saved = loadSaved();
    if (saved?.url) {
      applyWallpaper(saved.url, saved.blur ?? 4);
    }

    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const container = themeToggleBtn?.parentElement;
    if (!container || document.getElementById('ioriWallpaperBtn')) return;

    const categories = Object.keys(GALLERY);
    let activeTab = categories[0];
    let currentState = saved || { url: '', blur: 4 };

    const backdrop = document.createElement('div');
    backdrop.id = 'ioriWallpaperModalBackdrop';
    backdrop.className = 'iori-theme-modal-backdrop';

    const modal = document.createElement('div');
    modal.className = 'iori-theme-modal';
    modal.style.maxWidth = '36rem';

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:0.4rem;';
    const title = document.createElement('h3');
    title.textContent = '🖼️ 多风格高清壁纸图库';
    title.style.cssText = 'font-size:1.05rem;font-weight:700;margin:0;';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.className = 'iori-theme-btn';
    closeBtn.addEventListener('click', () => backdrop.classList.remove('open'));
    header.append(title, closeBtn);

    const tabsEl = document.createElement('div');
    tabsEl.className = 'iori-wp-tabs';
    const gridEl = document.createElement('div');
    gridEl.className = 'iori-wp-grid';

    const blurRow = document.createElement('div');
    blurRow.style.cssText = 'display:flex;align-items:center;gap:0.75rem;font-size:0.82rem;margin:0.5rem 0 0.75rem;';
    const blurLabel = document.createElement('span');
    blurLabel.textContent = `背景虚化：${currentState.blur ?? 4}px`;
    const blurInput = document.createElement('input');
    blurInput.type = 'range';
    blurInput.min = '0';
    blurInput.max = '12';
    blurInput.step = '1';
    blurInput.value = String(currentState.blur ?? 4);
    blurInput.style.flex = '1';
    blurInput.addEventListener('input', () => {
      const val = Number(blurInput.value);
      blurLabel.textContent = `背景虚化：${val}px`;
      currentState = { ...currentState, blur: val };
      const bgImg = document.querySelector('#fixed-background img');
      if (bgImg) {
        bgImg.style.filter = val > 0 ? `blur(${val}px)` : 'none';
        bgImg.style.transform = val > 0 ? 'scale(1.03)' : 'none';
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
      } catch { /* ignore */ }
    });
    blurRow.append(blurLabel, blurInput);

    const customInput = document.createElement('input');
    customInput.type = 'url';
    customInput.placeholder = '粘贴自定义高清壁纸 URL（https://...）';
    customInput.style.cssText = 'width:100%;padding:0.5rem 0.75rem;border-radius:0.6rem;border:1px solid rgba(148,163,184,0.4);background:rgba(148,163,184,0.08);color:inherit;font-size:0.82rem;box-sizing:border-box;';

    const btnRow = document.createElement('div');
    btnRow.className = 'iori-theme-btn-row';

    const applyCustomBtn = document.createElement('button');
    applyCustomBtn.type = 'button';
    applyCustomBtn.className = 'iori-theme-btn primary';
    applyCustomBtn.textContent = '应用自定义壁纸';
    applyCustomBtn.addEventListener('click', () => {
      const safe = sanitizeHttpUrl(customInput.value);
      if (!safe) {
        window.IoriHome?.showToast?.('请输入合法的 http/https 图片链接');
        return;
      }
      currentState = { ...currentState, url: safe };
      saveAndApply(currentState);
      renderGrid();
      window.IoriHome?.showToast?.('已应用自定义壁纸');
    });

    const randomBtn = document.createElement('button');
    randomBtn.type = 'button';
    randomBtn.className = 'iori-theme-btn';
    randomBtn.textContent = '🎲 随机换一张';
    randomBtn.addEventListener('click', () => {
      const all = Object.values(GALLERY).flat();
      const pick = all[Math.floor(Math.random() * all.length)];
      currentState = { ...currentState, url: pick.url };
      saveAndApply(currentState);
      renderGrid();
      window.IoriHome?.showToast?.(`已切换壁纸：${pick.name}`);
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'iori-theme-btn';
    resetBtn.textContent = '恢复默认';
    resetBtn.addEventListener('click', () => {
      try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
      window.location.reload();
    });

    btnRow.append(applyCustomBtn, randomBtn, resetBtn);

    function renderTabs() {
      tabsEl.textContent = '';
      categories.forEach((cat) => {
        const t = document.createElement('button');
        t.type = 'button';
        t.className = `iori-wp-tab${cat === activeTab ? ' active' : ''}`;
        t.textContent = cat;
        t.addEventListener('click', () => {
          activeTab = cat;
          renderTabs();
          renderGrid();
        });
        tabsEl.appendChild(t);
      });
    }

    function renderGrid() {
      gridEl.textContent = '';
      (GALLERY[activeTab] || []).forEach((item) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `iori-wp-thumb${currentState.url === item.url ? ' active' : ''}`;
        const img = document.createElement('img');
        img.src = item.url.replace(/w=\d+/, 'w=480');
        img.alt = item.name;
        img.loading = 'lazy';
        const caption = document.createElement('span');
        caption.textContent = item.name;
        card.append(img, caption);
        card.addEventListener('click', () => {
          currentState = { ...currentState, url: item.url };
          saveAndApply(currentState);
          renderGrid();
          window.IoriHome?.showToast?.(`已切换壁纸：${item.name}`);
        });
        gridEl.appendChild(card);
      });
    }

    renderTabs();
    renderGrid();

    modal.append(header, tabsEl, gridEl, blurRow, customInput, btnRow);
    backdrop.appendChild(modal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.remove('open');
    });
    document.body.appendChild(backdrop);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ioriWallpaperBtn';
    btn.className = 'iori-custom-action-btn';
    btn.title = '多风格壁纸图库';
    btn.setAttribute('aria-label', '多风格壁纸图库');
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
    btn.addEventListener('click', () => backdrop.classList.add('open'));

    container.insertBefore(btn, themeToggleBtn);
  }

  initWallpaperGallery();
})();
