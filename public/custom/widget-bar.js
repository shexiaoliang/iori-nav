(function () {
  const cfg = window.IoriCustomConfig?.widgetBar;
  if (!cfg || !cfg.enabled) return;

  const WEATHER_CACHE_KEY = 'iori_custom_weather_v1';
  const SOLAR_TERMS = [
    ['小寒', 1, 5], ['大寒', 1, 20], ['立春', 2, 4], ['雨水', 2, 19],
    ['惊蛰', 3, 5], ['春分', 3, 20], ['清明', 4, 4], ['谷雨', 4, 20],
    ['立夏', 5, 5], ['小满', 5, 21], ['芒种', 6, 5], ['夏至', 6, 21],
    ['小暑', 7, 7], ['大暑', 7, 22], ['立秋', 8, 7], ['处暑', 8, 23],
    ['白露', 9, 7], ['秋分', 9, 23], ['寒露', 10, 8], ['霜降', 10, 23],
    ['立冬', 11, 7], ['小雪', 11, 22], ['大雪', 12, 7], ['冬至', 12, 21],
  ];

  const WMO_LABELS = {
    0: '☀️ 晴', 1: '🌤️ 晴间多云', 2: '⛅ 多云', 3: '☁️ 阴',
    45: '🌫️ 雾', 48: '🌫️ 冻雾', 51: '🌦️ 小毛毛雨', 53: '🌦️ 毛毛雨',
    55: '🌧️ 密毛毛雨', 61: '🌧️ 小雨', 63: '🌧️ 中雨', 65: '🌧️ 大雨',
    71: '❄️ 小雪', 73: '❄️ 中雪', 75: '❄️ 大雪', 80: '🌦️ 阵雨',
    81: '🌧️ 中阵雨', 82: '⛈️ 强阵雨', 95: '⛈️ 雷阵雨',
  };

  function getGreeting(now) {
    const m = now.getMonth() + 1;
    const d = now.getDate();
    if (m === 1 && d === 1) return '元旦快乐';
    if (m === 5 && d === 1) return '劳动节快乐';
    if (m === 10 && d >= 1 && d <= 3) return '国庆快乐';

    const h = now.getHours();
    if (h < 5) return '夜深了，注意休息';
    if (h < 9) return '早上好';
    if (h < 12) return '上午好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    if (h < 22) return '晚上好';
    return '夜色已深，早点休息';
  }

  function getLunarAndTerm(now) {
    let lunarText = '';
    try {
      const fmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
        month: 'long',
        day: 'numeric',
      });
      lunarText = '农历' + fmt.format(now).replace(/\s+/g, '');
    } catch {
      lunarText = `${now.getMonth() + 1}月${now.getDate()}日`;
    }

    const m = now.getMonth() + 1;
    const d = now.getDate();
    const matched = SOLAR_TERMS.find(([, tm, td]) => tm === m && Math.abs(td - d) <= 1);
    return matched ? `${lunarText} · ${matched[0]}` : lunarText;
  }

  function sanitizeLink(url) {
    if (!url) return '';
    const trimmed = String(url).trim();
    if (trimmed.startsWith('/')) return trimmed;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
    } catch {
      return '';
    }
  }

  async function loadWeather(el) {
    const ttlMs = Math.max(5, Number(cfg.weatherCacheMinutes) || 30) * 60 * 1000;
    try {
      const cachedRaw = localStorage.getItem(WEATHER_CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && Date.now() - cached.ts < ttlMs && cached.text) {
          el.textContent = cached.text;
          return;
        }
      }
    } catch { /* ignore cache errors */ }

    let lat = Number(cfg.weatherLat) || 39.9042;
    let lon = Number(cfg.weatherLon) || 116.4074;
    let city = String(cfg.weatherCity || '北京');

    if (cfg.weatherAutoIp) {
      try {
        const geoRes = await fetch('https://get.geojs.io/v1/ip/geo.json', {
          signal: AbortSignal.timeout(3500),
        });
        if (geoRes.ok) {
          const geo = await geoRes.json();
          if (geo && geo.latitude && geo.longitude) {
            lat = Number(geo.latitude);
            lon = Number(geo.longitude);
            if (geo.city) city = String(geo.city);
          }
        }
      } catch { /* fallback to configured city */ }
    }

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code&timezone=auto`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (!res.ok) throw new Error('weather http error');
      const data = await res.json();
      const temp = Math.round(data?.current?.temperature_2m);
      const code = Number(data?.current?.weather_code);
      const label = WMO_LABELS[code] || '🌤️ 多云';
      const text = Number.isFinite(temp) ? `${city} ${label} ${temp}°C` : '';
      if (text) {
        el.textContent = text;
        try {
          localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ ts: Date.now(), text }));
        } catch { /* ignore */ }
      }
    } catch {
      el.remove();
    }
  }

  function createDivider() {
    const div = document.createElement('span');
    div.className = 'iori-widget-divider';
    div.setAttribute('aria-hidden', 'true');
    return div;
  }

  function mountWidgetBar() {
    const header = document.querySelector('main > header');
    if (!header || document.getElementById('ioriWidgetBar')) return;

    const bar = document.createElement('div');
    bar.id = 'ioriWidgetBar';
    bar.className = 'iori-widget-bar';

    let hasPrev = false;
    const appendItem = (node) => {
      if (hasPrev) bar.appendChild(createDivider());
      bar.appendChild(node);
      hasPrev = true;
    };

    if (cfg.avatar?.enabled) {
      const linkUrl = sanitizeLink(cfg.avatar.linkUrl || '/admin');
      const avatarEl = document.createElement(linkUrl ? 'a' : 'span');
      avatarEl.className = 'iori-widget-avatar';
      avatarEl.id = 'ioriCustomAvatar';
      if (linkUrl) avatarEl.href = linkUrl;
      avatarEl.title = cfg.avatar.title || '个人主页';
      const imgUrl = sanitizeLink(cfg.avatar.imageUrl);
      if (imgUrl) {
        const img = document.createElement('img');
        img.src = imgUrl;
        img.alt = cfg.avatar.text || 'Avatar';
        avatarEl.appendChild(img);
      } else {
        avatarEl.textContent = (cfg.avatar.text || '导').slice(0, 2);
      }
      bar.appendChild(avatarEl);
      hasPrev = false;
    }

    let clockEl = null;
    if (cfg.showClock) {
      clockEl = document.createElement('span');
      clockEl.className = 'iori-widget-item iori-widget-clock';
      appendItem(clockEl);
    }

    let greetingEl = null;
    if (cfg.showGreeting) {
      greetingEl = document.createElement('span');
      greetingEl.className = 'iori-widget-item';
      appendItem(greetingEl);
    }

    let lunarEl = null;
    if (cfg.showLunar) {
      lunarEl = document.createElement('span');
      lunarEl.className = 'iori-widget-item';
      appendItem(lunarEl);
    }

    if (cfg.showWeather) {
      const weatherEl = document.createElement('span');
      weatherEl.className = 'iori-widget-item';
      weatherEl.textContent = `${cfg.weatherCity || '北京'} 天气加载中...`;
      appendItem(weatherEl);
      loadWeather(weatherEl);
    }

    if (cfg.statusBadge?.enabled) {
      const badgeUrl = sanitizeLink(cfg.statusBadge.url);
      const badge = document.createElement(badgeUrl ? 'a' : 'span');
      badge.className = 'iori-status-badge';
      if (badgeUrl) {
        badge.href = badgeUrl;
        badge.target = '_blank';
        badge.rel = 'noopener noreferrer';
      }
      const dot = document.createElement('span');
      dot.className = 'iori-status-dot';
      const labelSpan = document.createElement('span');
      labelSpan.textContent = cfg.statusBadge.label || '服务正常';
      badge.appendChild(dot);
      badge.appendChild(labelSpan);
      if (cfg.statusBadge.status === 'warn') badge.classList.add('is-warn');
      if (cfg.statusBadge.status === 'down') badge.classList.add('is-down');
      appendItem(badge);

      const apiUrl = sanitizeLink(cfg.statusBadge.uptimeApiUrl);
      if (apiUrl) {
        fetch(apiUrl, { signal: AbortSignal.timeout(4000) })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!data) return;
            const downCount = Number(data.down ?? data.overallDown ?? 0);
            if (downCount > 0) {
              badge.classList.add('is-down');
              labelSpan.textContent = `${downCount} 项服务异常`;
            } else {
              labelSpan.textContent = '全部服务在线';
            }
          })
          .catch(() => {});
      }
    }

    const updateTime = () => {
      const now = new Date();
      if (clockEl) {
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const ss = String(now.getSeconds()).padStart(2, '0');
        clockEl.textContent = `${hh}:${mm}:${ss}`;
      }
      if (greetingEl) greetingEl.textContent = getGreeting(now);
      if (lunarEl) lunarEl.textContent = getLunarAndTerm(now);
    };

    updateTime();
    setInterval(updateTime, 1000);

    header.insertBefore(bar, header.firstChild);
  }

  mountWidgetBar();
})();
