(function () {
  const cfg = window.IoriCustomConfig?.resilience;
  if (!cfg || !cfg.enabled) return;

  const SNAPSHOT_KEY = 'iori_public_snapshot_v1';

  function openAdminEntry() {
    window.IoriHome?.showToast?.('正在进入管理后台...');
    setTimeout(() => {
      window.location.href = '/admin';
    }, 180);
  }

  // 1. 双击页脚文字进入后台
  if (cfg.doubleClickFooterAdmin) {
    const footer = document.querySelector('main > footer');
    if (footer) {
      footer.addEventListener('dblclick', (e) => {
        if (e.target.closest('a')) return;
        openAdminEntry();
      });
    }
  }

  // 2. 连续点击 3 次站点标题或头像 Logo 进入后台
  if (cfg.tripleClickLogoAdmin) {
    const targets = document.querySelectorAll('.home-title-block h1, #ioriCustomAvatar');
    targets.forEach((el) => {
      let clicks = 0;
      let timer = null;
      el.addEventListener('click', (e) => {
        clicks += 1;
        clearTimeout(timer);
        if (clicks >= 3) {
          e.preventDefault();
          clicks = 0;
          openAdminEntry();
          return;
        }
        timer = setTimeout(() => {
          clicks = 0;
        }, 700);
      });
    });
  }

  // 3. 公开书签 localStorage 容灾快照（严格使用 credentials: 'omit'，绝不缓存私密数据）
  if (!cfg.enableOfflineCache) return;

  function showOfflineBanner(text) {
    let banner = document.getElementById('ioriOfflineBanner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'ioriOfflineBanner';
      banner.className = 'iori-offline-banner';
      document.body.appendChild(banner);
    }
    banner.textContent = text;
  }

  async function refreshPublicSnapshot() {
    if (!navigator.onLine) return;
    try {
      const [sitesRes, catsRes] = await Promise.all([
        fetch('/api/config?page=1&pageSize=200', { credentials: 'omit' }),
        fetch('/api/categories', { credentials: 'omit' }).catch(() => null),
      ]);
      if (!sitesRes.ok) return;
      const sitesJson = await sitesRes.json();
      const rawSites = Array.isArray(sitesJson?.data) ? sitesJson.data : [];
      // 双重防御：过滤掉任何 is_private 标记为真值的条目
      const publicSites = rawSites
        .filter((s) => !s.is_private)
        .map((s) => ({
          id: s.id,
          name: s.name || '',
          url: s.url || '',
          logo: s.logo || '',
          desc: s.desc || '',
          catelog_name: s.catelog_name || '',
        }));

      let publicCats = [];
      if (catsRes && catsRes.ok) {
        const catsJson = await catsRes.json().catch(() => null);
        const rawCats = Array.isArray(catsJson?.data) ? catsJson.data : [];
        publicCats = rawCats.filter((c) => !c.is_private).map((c) => ({ id: c.id, catelog: c.catelog }));
      }

      const snapshot = { ts: Date.now(), sites: publicSites, categories: publicCats };
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
    } catch {
      // 网络波动时静默跳过，不覆盖已有快照
    }
  }

  function renderFallbackFromSnapshot() {
    try {
      const raw = localStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return;
      const snapshot = JSON.parse(raw);
      const maxAgeMs = Math.max(1, Number(cfg.cacheMaxAgeHours) || 72) * 3600 * 1000;
      if (!snapshot || !Array.isArray(snapshot.sites) || Date.now() - snapshot.ts > maxAgeMs) return;

      const grid = document.getElementById('sitesGrid');
      if (!grid) return;

      if (grid.querySelectorAll('.site-card').length === 0 && snapshot.sites.length > 0) {
        grid.textContent = '';
        snapshot.sites.forEach((site) => {
          const card = document.createElement('div');
          card.className = 'site-card group h-full flex flex-col bg-white dark:bg-gray-800 border border-primary-100/60 dark:border-gray-700 shadow-sm overflow-hidden';

          const content = document.createElement('div');
          content.className = 'site-card-content';

          const link = document.createElement('a');
          try {
            const parsed = new URL(site.url);
            link.href = (parsed.protocol === 'http:' || parsed.protocol === 'https:') ? parsed.href : '#';
          } catch {
            link.href = '#';
          }
          link.target = '_blank';
          link.rel = 'noopener noreferrer';

          const title = document.createElement('h3');
          title.className = 'site-title text-base font-medium text-gray-900 dark:text-gray-100 truncate';
          title.textContent = site.name || site.url;

          const desc = document.createElement('p');
          desc.className = 'mt-2 text-sm text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-2';
          desc.textContent = site.desc || '';

          link.append(title, desc);
          content.appendChild(link);
          card.appendChild(content);
          grid.appendChild(card);
        });
      }

      showOfflineBanner('⚡ 当前处于离线状态 · 已启用本地公开书签快照');
    } catch { /* ignore */ }
  }

  window.addEventListener('offline', () => {
    renderFallbackFromSnapshot();
  });

  window.addEventListener('online', () => {
    document.getElementById('ioriOfflineBanner')?.remove();
    refreshPublicSnapshot();
  });

  if (!navigator.onLine) {
    renderFallbackFromSnapshot();
  } else {
    // 延迟 1.5s 异步刷新公开快照，不阻塞首屏渲染
    setTimeout(refreshPublicSnapshot, 1500);
  }
})();
