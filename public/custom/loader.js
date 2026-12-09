(function () {
  const DEFAULT_FEATURES = {
    widgetBar: {
      enabled: true,
      showClock: true,
      showGreeting: true,
      showLunar: true,
      showWeather: true,
      weatherCity: '北京',
      weatherLat: 39.9042,
      weatherLon: 116.4074,
      weatherAutoIp: true,
      weatherCacheMinutes: 30,
      avatar: { enabled: true, text: '导', imageUrl: '', linkUrl: '/admin', title: '进入后台管理' },
      statusBadge: { enabled: false, label: '服务运行正常', status: 'ok', url: '', uptimeApiUrl: '' },
    },
    viewMode: { enabled: true, defaultMode: 'card' },
    themeEngine: { enabled: true, defaultPreset: 'default' },
    resilience: { enabled: true, doubleClickFooterAdmin: true, tripleClickLogoAdmin: true, enableOfflineCache: true, cacheMaxAgeHours: 72 },
    uxEnhance: { enabled: true, iconFallback: true, keyboardShortcuts: true },
    wallpaperGallery: { enabled: true },
    effects: { enabled: true },
    pet: { enabled: true },
    pwa: { enabled: true },
  };

  function mergeConfig(base, override) {
    if (!override || typeof override !== 'object') return base;
    const result = { ...base };
    for (const key of Object.keys(base)) {
      if (override[key] && typeof override[key] === 'object' && !Array.isArray(override[key])) {
        result[key] = mergeConfig(base[key], override[key]);
      } else if (override[key] !== undefined) {
        result[key] = override[key];
      }
    }
    return result;
  }

  function loadScript(src) {
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.defer = true;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
  }

  async function bootstrap() {
    let userConfig = null;
    try {
      const res = await fetch('/custom/features.json', { cache: 'no-cache' });
      if (res.ok) userConfig = await res.json();
    } catch {
      // Offline or missing features.json — gracefully use defaults
    }

    const config = mergeConfig(DEFAULT_FEATURES, userConfig);
    window.IoriCustomConfig = config;
    window.IoriCustom = window.IoriCustom || {};

    const tasks = [];
    if (config.widgetBar?.enabled) tasks.push(loadScript('/custom/widget-bar.js'));
    if (config.viewMode?.enabled) tasks.push(loadScript('/custom/view-mode.js'));
    if (config.themeEngine?.enabled) tasks.push(loadScript('/custom/theme-engine.js'));
    if (config.resilience?.enabled) tasks.push(loadScript('/custom/resilience.js'));
    if (config.uxEnhance?.enabled) tasks.push(loadScript('/custom/ux-enhance.js?v=6'));
    if (config.wallpaperGallery?.enabled) tasks.push(loadScript('/custom/wallpaper-gallery.js?v=6'));
    if (config.effects?.enabled || config.pet?.enabled) tasks.push(loadScript('/custom/effects-pet.js?v=6'));

    await Promise.all(tasks);

    if (config.pwa?.enabled && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
