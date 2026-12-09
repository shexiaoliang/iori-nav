(function () {
  const cfg = window.IoriCustomConfig?.uxEnhance;
  if (!cfg || !cfg.enabled) return;

  // ---------------- 1. 图标三级兜底（主源 -> Google -> Xinac -> 首字母 SVG） ----------------
  const GRADIENT_PAIRS = [
    ['#3b82f6', '#6366f1'], ['#ec4899', '#f43f5e'], ['#10b981', '#06b6d4'],
    ['#f59e0b', '#ef4444'], ['#8b5cf6', '#d946ef'], ['#0ea5e9', '#2563eb'],
    ['#14b8a6', '#22c55e'], ['#f97316', '#eab308'], ['#6366f1', '#8b5cf6'],
    ['#0284c7', '#4f46e5'], ['#059669', '#0d9488'], ['#e11d48', '#9333ea'],
  ];

  function hashPair(text) {
    let h = 2166136261;
    const str = String(text || 'N');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return GRADIENT_PAIRS[h % GRADIENT_PAIRS.length];
  }

  function makeLetterSvgDataUri(title, hostname) {
    const clean = String(title || hostname || '?').replace(/^[\[\(【（\s]+/, '').trim();
    const isAscii = /^[A-Za-z0-9]/.test(clean);
    const label = (isAscii ? clean.slice(0, 2).toUpperCase() : clean.slice(0, 1)) || '?';
    const safeLabel = label.replace(/[<>&"']/g, '');
    const [c1, c2] = hashPair((title || '') + '|' + (hostname || ''));
    const fontSize = safeLabel.length > 1 ? 24 : 30;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui,-apple-system,sans-serif" font-size="${fontSize}" font-weight="700">${safeLabel}</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function getCardMeta(img) {
    const card = img.closest('.site-card');
    const link = card?.querySelector('a[href]');
    const titleEl = card?.querySelector('.site-title');
    let hostname = '';
    try {
      if (link?.href) hostname = new URL(link.href).hostname;
    } catch { /* ignore */ }
    const title = titleEl?.textContent?.trim() || img.alt || hostname || 'Site';
    return { hostname, title };
  }

  function handleIconError(img) {
    if (!img || !img.closest('.site-card')) return;
    if (img.dataset.fallbackDone === '1') return;
    const step = Number(img.dataset.fallbackStep || '0');
    const { hostname, title } = getCardMeta(img);

    if (step === 0 && hostname) {
      img.dataset.fallbackStep = '1';
      img.src = `https://favicon.im/${encodeURIComponent(hostname)}?larger=true`;
      return;
    }
    if (step === 1 && hostname) {
      img.dataset.fallbackStep = '2';
      img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`;
      return;
    }
    img.dataset.fallbackStep = '3';
    img.dataset.fallbackDone = '1';
    img.src = makeLetterSvgDataUri(title, hostname);
  }

  function isIconBrokenOrBlank(img) {
    if (!img.complete) return false;
    // 捕获破图(0x0)、1x1透明占位、以及 faviconsnap 默认极小灰球(16x16以下低质占位)
    return img.naturalWidth <= 2 || img.naturalHeight <= 2;
  }

  if (cfg.iconFallback) {
    document.addEventListener('error', (e) => {
      if (e.target && e.target.tagName === 'IMG') {
        handleIconError(e.target);
      }
    }, true);

    document.addEventListener('load', (e) => {
      const img = e.target;
      if (img && img.tagName === 'IMG' && img.closest('.site-card') && isIconBrokenOrBlank(img)) {
        handleIconError(img);
      }
    }, true);

    // 扫描首屏及动态重绘后的破损/空白/超时图片
    const scanBrokenIcons = (forcePending = false) => {
      document.querySelectorAll('.site-card img').forEach((img) => {
        if (img.dataset.fallbackDone === '1') return;
        if (isIconBrokenOrBlank(img)) {
          handleIconError(img);
        } else if (forcePending && !img.complete) {
          handleIconError(img);
        }
      });
    };
    setTimeout(() => scanBrokenIcons(false), 500);
    setTimeout(() => scanBrokenIcons(false), 1800);
    setTimeout(() => scanBrokenIcons(true), 3500);

    const grid = document.getElementById('sitesGrid');
    // 监听懒加载卡片进入视口，避免滚动到下方后破图/超时图标漏检
    const watchLazyIcons = () => {
      if (typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const img = entry.target;
          io.unobserve(img);
          if (img.dataset.fallbackDone === '1') return;
          if (isIconBrokenOrBlank(img)) {
            handleIconError(img);
          } else if (!img.complete) {
            setTimeout(() => {
              if (img.dataset.fallbackDone !== '1' && (!img.complete || isIconBrokenOrBlank(img))) {
                handleIconError(img);
              }
            }, 2200);
          }
        });
      }, { rootMargin: '120px' });
      document.querySelectorAll('.site-card img').forEach((img) => io.observe(img));
    };
    watchLazyIcons();

    if (grid && typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => {
        setTimeout(() => scanBrokenIcons(false), 400);
        setTimeout(() => scanBrokenIcons(true), 3000);
        watchLazyIcons();
      });
      observer.observe(grid, { childList: true });
    }
  }

  // ---------------- 2. 全局键盘快捷键（/, Ctrl/Cmd+K, ↑/↓/Enter, Esc） ----------------
  if (cfg.keyboardShortcuts) {
    let selectedIndex = -1;

    function getVisibleSearchInput() {
      const inputs = Array.from(document.querySelectorAll('.search-input-target'));
      return inputs.find((el) => el.offsetParent !== null) || inputs[0] || null;
    }

    function getVisibleCards() {
      return Array.from(document.querySelectorAll('#sitesGrid .site-card:not(.hidden)'));
    }

    function clearSelection() {
      document.querySelectorAll('.site-card.iori-kbd-selected').forEach((c) => c.classList.remove('iori-kbd-selected'));
      selectedIndex = -1;
    }

    function highlightCard(index) {
      const cards = getVisibleCards();
      if (cards.length === 0) {
        clearSelection();
        return;
      }
      const next = ((index % cards.length) + cards.length) % cards.length;
      clearSelection();
      selectedIndex = next;
      const card = cards[selectedIndex];
      card.classList.add('iori-kbd-selected');
      card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    document.addEventListener('keydown', (e) => {
      const target = e.target;
      const isInputFocused = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      const isSearchInput = target && target.classList?.contains('search-input-target');

      // Ctrl+K / Cmd+K 随时聚焦搜索框
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = getVisibleSearchInput();
        if (input) {
          input.focus();
          input.select();
        }
        return;
      }

      // 非输入状态按 '/' 聚焦搜索框（防止 '/' 字符泄漏进输入框）
      if (e.key === '/' && !isInputFocused && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        const input = getVisibleSearchInput();
        if (input) {
          requestAnimationFrame(() => {
            input.focus();
            input.select();
          });
        }
        return;
      }

      // Esc 清空搜索并关闭弹窗
      if (e.key === 'Escape') {
        document.getElementById('ioriThemeModalBackdrop')?.classList.remove('open');
        clearSelection();
        const inputs = document.querySelectorAll('.search-input-target');
        let hadValue = false;
        inputs.forEach((inp) => {
          if (inp.value) {
            hadValue = true;
            inp.value = '';
            inp.dispatchEvent(new Event('input'));
          }
          if (document.activeElement === inp) inp.blur();
        });
        if (hadValue) e.preventDefault();
        return;
      }

      // 搜索框聚焦或已选中卡片时，支持 ↑ / ↓ / Enter
      if (isSearchInput || selectedIndex >= 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          highlightCard(selectedIndex + 1);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          highlightCard(selectedIndex <= 0 ? getVisibleCards().length - 1 : selectedIndex - 1);
          return;
        }
        if (e.key === 'Enter' && selectedIndex >= 0) {
          const cards = getVisibleCards();
          const card = cards[selectedIndex];
          const link = card?.querySelector('a[href]');
          if (link?.href) {
            e.preventDefault();
            window.open(link.href, '_blank', 'noopener,noreferrer');
          }
        }
      }
    });

    // 搜索词变化时重置选中索引
    document.querySelectorAll('.search-input-target').forEach((inp) => {
      inp.addEventListener('input', clearSelection);
    });
  }

  // ---------------- 3. 分类栏单行滚轮横向滚动 + 子分类下拉防裁切 + 标题无限循环滚动 ----------------
  const navBar = document.getElementById('horizontalCategoryNav');
  if (navBar) {
    navBar.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && navBar.scrollWidth > navBar.clientWidth) {
        e.preventDefault();
        navBar.scrollLeft += e.deltaY;
      }
    }, { passive: false });

    // 让子分类下拉菜单使用 fixed 定位脱离横向滚动容器裁切
    const positionDropdown = (wrapper) => {
      const menu = wrapper.querySelector(':scope > .dropdown-menu');
      if (!menu) return;
      const rect = wrapper.getBoundingClientRect();
      menu.classList.add('iori-fixed-dropdown');
      menu.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 200))}px`;
      menu.style.top = `${rect.bottom + 4}px`;
    };

    navBar.querySelectorAll(':scope > .menu-item-wrapper').forEach((wrapper) => {
      wrapper.addEventListener('mouseenter', () => positionDropdown(wrapper));
      wrapper.addEventListener('click', () => positionDropdown(wrapper));
    });
  }

  function initHoverMarquee() {
    const grid = document.getElementById('sitesGrid');
    if (!grid) return;

    grid.addEventListener('mouseenter', (e) => {
      const card = e.target.closest?.('.site-card');
      if (!card) return;
      const titleEl = card.querySelector('.site-title');
      if (!titleEl) return;

      let track = titleEl.querySelector('.iori-marquee-track');
      if (!track) {
        const text = titleEl.textContent || '';
        track = document.createElement('span');
        track.className = 'iori-marquee-track';
        const primary = document.createElement('span');
        primary.className = 'iori-marquee-primary';
        primary.textContent = text;
        const dup = document.createElement('span');
        dup.className = 'iori-marquee-dup';
        dup.textContent = text;
        dup.setAttribute('aria-hidden', 'true');
        track.append(primary, dup);
        titleEl.textContent = '';
        titleEl.appendChild(track);
        titleEl.classList.add('iori-marquee-host');
      }

      const primaryEl = track.querySelector('.iori-marquee-primary');
      const overflow = Math.ceil((primaryEl?.scrollWidth || 0) - titleEl.clientWidth);
      if (overflow > 4) {
        const duration = Math.max(4.5, Math.min(14, (primaryEl.scrollWidth + 40) / 36));
        track.style.setProperty('--marquee-dur', `${duration.toFixed(2)}s`);
        track.classList.add('is-overflowing');
      } else {
        track.classList.remove('is-overflowing');
      }
    }, true);
  }

  initHoverMarquee();
})();
