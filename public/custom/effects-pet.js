(function () {
  const cfg = window.IoriCustomConfig || {};
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  // ---------------- 1. 炫酷动态星空微粒 + 点击星光特效 ----------------
  if (cfg.effects?.enabled && !reducedMotion) {
    const canvas = document.createElement('canvas');
    canvas.id = 'ioriEffectsCanvas';
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const ambient = Array.from({ length: 28 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.35,
      alpha: 0.25 + Math.random() * 0.55,
      hue: [200, 225, 265, 45][Math.floor(Math.random() * 4)],
    }));

    const sparks = [];
    const spawnSparks = (x, y) => {
      const colors = ['#60a5fa', '#a78bfa', '#f472b6', '#fbbf24', '#34d399'];
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.3;
        const speed = 1.4 + Math.random() * 2.8;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.8 + Math.random() * 2.2,
          life: 1,
          color: colors[i % colors.length],
        });
      }
    };

    document.addEventListener('click', (e) => {
      if (e.target.closest('input, textarea, select')) return;
      spawnSparks(e.clientX, e.clientY);
    });

    let rafId = null;
    const tick = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      ctx.clearRect(0, 0, width, height);

      for (const p of ambient) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -8) { p.y = height + 8; p.x = Math.random() * width; }
        if (p.x < -8) p.x = width + 8;
        if (p.x > width + 8) p.x = -8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 82%, ${p.alpha})`;
        ctx.fill();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.06;
        s.life -= 0.032;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    window.addEventListener('beforeunload', () => cancelAnimationFrame(rafId));
  }

  // ---------------- 2. 可爱互动网站小宠物（星空小猫） ----------------
  if (cfg.pet?.enabled) {
    if (sessionStorage.getItem('iori_pet_hidden') === '1') return;

    const QUOTES = [
      '晓亮同学，今天科研与论文推进顺利吗？✨',
      '点右上角壁纸按钮，可以随时切换美女/风景壁纸哦 🖼️',
      '按 Ctrl+K 或 / 可以秒搜你的 136 个书签 ⚡',
      '双击页脚文字，或连点 3 次 XL 头像可悄悄进后台 🤫',
      '记得喝口水、远眺 20 秒，保护眼睛呀 👀',
      '喵呜～ 摸摸头给你加满今日好运 buff 🐾',
      '灵感来了就记下来，She\'s Atlas 陪你探索星海 🌟',
    ];

    const wrap = document.createElement('div');
    wrap.id = 'ioriSitePet';
    wrap.className = 'iori-pet-wrap';

    const bubble = document.createElement('div');
    bubble.className = 'iori-pet-bubble';

    const avatar = document.createElement('div');
    avatar.className = 'iori-pet-avatar';
    avatar.title = '点我互动～';
    avatar.innerHTML = `
      <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="petFur" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#312e81"/>
            <stop offset="100%" stop-color="#1e1b4b"/>
          </linearGradient>
          <linearGradient id="petBell" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fde047"/>
            <stop offset="100%" stop-color="#f59e0b"/>
          </linearGradient>
        </defs>
        <path d="M18 32 L14 12 L32 22 Z" fill="url(#petFur)" stroke="#818cf8" stroke-width="2"/>
        <path d="M62 32 L66 12 L48 22 Z" fill="url(#petFur)" stroke="#818cf8" stroke-width="2"/>
        <path d="M19 28 L18 17 L28 23 Z" fill="#f9a8d4" opacity="0.8"/>
        <path d="M61 28 L62 17 L52 23 Z" fill="#f9a8d4" opacity="0.8"/>
        <circle cx="40" cy="44" r="24" fill="url(#petFur)" stroke="#818cf8" stroke-width="2.2"/>
        <circle cx="31" cy="42" r="5" fill="#fff"/>
        <circle cx="49" cy="42" r="5" fill="#fff"/>
        <circle class="pet-pupil" cx="31" cy="42" r="2.6" fill="#0f172a"/>
        <circle class="pet-pupil" cx="49" cy="42" r="2.6" fill="#0f172a"/>
        <circle cx="32" cy="40.5" r="1" fill="#fff"/>
        <circle cx="50" cy="40.5" r="1" fill="#fff"/>
        <ellipse cx="25" cy="48" rx="3.2" ry="1.8" fill="#f472b6" opacity="0.55"/>
        <ellipse cx="55" cy="48" rx="3.2" ry="1.8" fill="#f472b6" opacity="0.55"/>
        <path d="M36 49 Q40 53 44 49" fill="none" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
        <polygon points="40,46 38,48.5 42,48.5" fill="#f472b6"/>
        <circle cx="40" cy="67" r="4.5" fill="url(#petBell)"/>
        <path d="M40 16 L41.5 19.5 L45 21 L41.5 22.5 L40 26 L38.5 22.5 L35 21 L38.5 19.5 Z" fill="#fde047"/>
      </svg>`;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'iori-pet-close';
    closeBtn.textContent = '×';
    closeBtn.title = '暂时收起小宠物';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sessionStorage.setItem('iori_pet_hidden', '1');
      wrap.remove();
    });
    avatar.appendChild(closeBtn);

    let bubbleTimer = null;
    let quoteIdx = 0;
    const say = (msg) => {
      bubble.textContent = msg;
      bubble.classList.add('show');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 3600);
    };

    avatar.addEventListener('click', () => {
      say(QUOTES[quoteIdx % QUOTES.length]);
      quoteIdx += 1;
    });

    // 眼睛跟随鼠标轻微转动
    document.addEventListener('mousemove', (e) => {
      const rect = avatar.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1.8, Math.min(1.8, (e.clientX - cx) / 140));
      const dy = Math.max(-1.6, Math.min(1.6, (e.clientY - cy) / 140));
      avatar.querySelectorAll('.pet-pupil').forEach((p, idx) => {
        p.setAttribute('cx', String((idx === 0 ? 31 : 49) + dx));
        p.setAttribute('cy', String(42 + dy));
      });
    }, { passive: true });

    wrap.append(bubble, avatar);
    document.body.appendChild(wrap);

    setTimeout(() => say('欢迎回到 She\'s Atlas，晓亮同学！✨'), 1200);
  }
})();
