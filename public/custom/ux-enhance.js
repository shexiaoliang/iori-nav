(function () {
  const cfg = window.IoriCustomConfig?.uxEnhance;
  if (!cfg || !cfg.enabled) return;

  // ---------------- 1. 图标三级兜底（主源 -> Google -> Xinac -> 首字母 SVG） ----------------
  const PALETTE = ['#416d9d', '#2563eb', '#7c3aed', '#db2777', '#059669', '#d97706', '#0891b2', '#4f46e5'];

  function hashColor(text) {
    let h = 0;
    const str = String(text || 'N');
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return PALETTE[h % PALETTE.length];
  }

  function makeLetterSvgDataUri(title) {
    const ch = String(title || '?').trim().charAt(0).toUpperCase() || '?';
    const safeChar = ch.replace(/[<>&"']/g, '');
    const bg = hashColor(title);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui,-apple-system,sans-serif" font-size="30" font-weight="700">${safeChar}</text></svg>`;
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
      img.src = `https://api.xinac.net/icon/?url=https://${encodeURIComponent(hostname)}`;
      return;
    }
    if (step === 1 && hostname) {
      img.dataset.fallbackStep = '2';
      img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
      return;
    }
    img.dataset.fallbackStep = '3';
    img.dataset.fallbackDone = '1';
    img.src = makeLetterSvgDataUri(title);
  }

  function isIconBrokenOrBlank(img) {
    if (!img.complete) return false;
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
    if (grid && typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => {
        setTimeout(() => scanBrokenIcons(false), 400);
        setTimeout(() => scanBrokenIcons(true), 3000);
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
})();
