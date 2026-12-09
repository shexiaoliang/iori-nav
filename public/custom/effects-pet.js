(function () {
  const cfg = window.IoriCustomConfig || {};
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  // ---------------- 1. 定时随机个性签名（替代丑陋的一言灰色长条） ----------------
  const SIGNATURES = [
    '山高路远，但见风光无限 · She\'s Atlas',
    '星光不问赶路人，时光不负有心人 ✨',
    'Stay hungry, stay foolish, keep exploring.',
    '把热爱的事做到极致，本身就是一种浪漫',
    '心有所期，全力以赴，定有所成 🚀',
    '探索未知边界，记录每一次灵感闪光',
    '静水深流，行稳致远 · Xiaoliang She',
    '日拱一卒，功不唐捐，静待花开 🌸',
    '代码与科研皆是诗，点亮自己的数字星海',
    '保持好奇，温柔坚定，向着光的方向生长',
  ];

  function initRotatingSignature() {
    // 覆盖原生内联 color: #1f2937 !important，确保深色/壁纸背景下“全部收藏 · 136 个书签”清晰醒目
    const heading = document.querySelector('[data-role="list-heading"]');
    if (heading && document.body.classList.contains('custom-wallpaper')) {
      heading.style.setProperty('color', 'rgba(255, 255, 255, 0.96)', 'important');
      heading.style.textShadow = '0 2px 10px rgba(0, 0, 0, 0.6)';
    }

    const el = document.getElementById('hitokoto_text');
    if (!el) return;
    let idx = Math.floor(Math.random() * SIGNATURES.length);

    const showSignature = (nextIdx) => {
      el.classList.add('iori-quote-fade');
      setTimeout(() => {
        el.textContent = SIGNATURES[nextIdx % SIGNATURES.length];
        el.removeAttribute('href');
        el.removeAttribute('target');
        el.title = '点击切换下一句个性签名';
        el.classList.remove('iori-quote-fade');
      }, 320);
    };

    // 稍晚于原生 initHitokoto 执行，接管为干净的随机个性签名轮播
    setTimeout(() => showSignature(idx), 900);
    setInterval(() => {
      idx = (idx + 1) % SIGNATURES.length;
      showSignature(idx);
    }, 12000);

    el.addEventListener('click', (e) => {
      e.preventDefault();
      idx = (idx + 1) % SIGNATURES.length;
      showSignature(idx);
    });
  }
  initRotatingSignature();

  // ---------------- 2. 炫酷动态星空微粒 + 点击星光烟花 ----------------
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

  // ---------------- 3. 动态蜡笔小新网站小宠物（随时间切换动作/表情 + 点击互动） ----------------
  if (cfg.pet?.enabled) {
    if (sessionStorage.getItem('iori_pet_hidden') === '1') return;

    const QUOTES = [
      '动感超人光波！biubiu～ 晓亮哥哥加油！⚡',
      '大象大象～ 今天科研论文推进顺利吗？😜',
      '吃块巧克比饼干休息 2 分钟吧～ 🍪',
      '点右上角壁纸按钮，可以随时换美女和风景壁纸哦 🖼️',
      '嘿嘿，双击页脚文字或者连点 3 次 XL 头像可以进后台 🤫',
      '按 Ctrl+K 或 / 秒搜全站，动感光波搜索！✨',
      '不要总盯着屏幕啦，远眺一下保护眼睛哟 👀',
    ];

    const MOODS = ['happy', 'wink', 'shy', 'excited'];
    let currentMoodIdx = 0;

    function renderShinChanSvg(mood) {
      const leftEye = mood === 'wink'
        ? '<path d="M27 39 Q32 35 37 39" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round"/>'
        : '<circle cx="32" cy="39" r="4.6" fill="#111"/><circle class="pet-pupil" cx="33.2" cy="37.8" r="1.6" fill="#fff"/>';
      const rightEye = mood === 'excited'
        ? '<path d="M44 39 Q49 34 54 39" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round"/>'
        : '<circle cx="49" cy="39" r="4.6" fill="#111"/><circle class="pet-pupil" cx="50.2" cy="37.8" r="1.6" fill="#fff"/>';
      const mouth = mood === 'excited'
        ? '<ellipse cx="40" cy="52" rx="6" ry="5" fill="#ef4444" stroke="#111" stroke-width="1.8"/>'
        : mood === 'shy'
          ? '<path d="M36 51 Q40 54 44 51" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round"/>'
          : '<path d="M35 50 Q40 56 46 50" fill="#ef4444" stroke="#111" stroke-width="1.8" stroke-linecap="round"/>';
      const blushOpacity = mood === 'shy' ? '0.8' : '0.45';
      const leftArm = mood === 'excited'
        ? '<path d="M25 65 Q12 52 15 44" fill="none" stroke="#fed7aa" stroke-width="6.5" stroke-linecap="round"/>'
        : '<path d="M25 66 Q16 70 14 63" fill="none" stroke="#fed7aa" stroke-width="6.5" stroke-linecap="round"/>';
      const rightArm = mood === 'wink' || mood === 'excited'
        ? '<path d="M55 65 Q68 52 65 44" fill="none" stroke="#fed7aa" stroke-width="6.5" stroke-linecap="round"/>'
        : '<path d="M55 66 Q64 70 66 63" fill="none" stroke="#fed7aa" stroke-width="6.5" stroke-linecap="round"/>';

      return `
        <svg viewBox="0 0 80 96" width="100%" height="100%" aria-hidden="true">
          <!-- 招牌圆润小脸与肉肉脸颊 -->
          <path d="M18 36 C16 20, 27 12, 41 12 C56 12, 65 21, 63 36 C65 48, 57 59, 41 59 C23 59, 14 50, 18 36 Z" fill="#fed7aa" stroke="#1f2937" stroke-width="2.2"/>
          <!-- 经典黑短发 -->
          <path d="M18 33 C17 18, 28 10, 41 10 C55 10, 64 19, 63 32 C58 23, 50 20, 41 20 C31 20, 23 24, 18 33 Z" fill="#18181b"/>
          <!-- 左耳 -->
          <circle cx="16" cy="40" r="4.5" fill="#fed7aa" stroke="#1f2937" stroke-width="2"/>
          <!-- 灵魂浓黑粗眉 -->
          <path d="M24 29 Q31 23 38 28" fill="none" stroke="#111" stroke-width="4.8" stroke-linecap="round"/>
          <path d="M43 28 Q50 23 57 29" fill="none" stroke="#111" stroke-width="4.8" stroke-linecap="round"/>
          <!-- 眼睛 -->
          ${leftEye}
          ${rightEye}
          <!-- 腮红 -->
          <ellipse cx="24" cy="46" rx="4.2" ry="2.4" fill="#fb7185" opacity="${blushOpacity}"/>
          <ellipse cx="56" cy="46" rx="4.2" ry="2.4" fill="#fb7185" opacity="${blushOpacity}"/>
          <!-- 嘴巴 -->
          ${mouth}
          <!-- 手臂 -->
          ${leftArm}
          ${rightArm}
          <!-- 经典红色T恤 -->
          <path d="M25 60 L55 60 L58 79 L22 79 Z" rx="6" fill="#ef4444" stroke="#1f2937" stroke-width="2.2" stroke-linejoin="round"/>
          <!-- 经典黄色短裤 -->
          <path d="M24 79 L56 79 L54 90 L42 90 L40 85 L38 90 L26 90 Z" fill="#facc15" stroke="#1f2937" stroke-width="2.2" stroke-linejoin="round"/>
        </svg>`;
    }

    const wrap = document.createElement('div');
    wrap.id = 'ioriSitePet';
    wrap.className = 'iori-pet-wrap';

    const bubble = document.createElement('div');
    bubble.className = 'iori-pet-bubble';

    const avatar = document.createElement('div');
    avatar.className = 'iori-pet-avatar';
    avatar.title = '我是蜡笔小新，点我互动～';

    const svgHolder = document.createElement('div');
    svgHolder.style.cssText = 'width:100%;height:100%;';
    svgHolder.innerHTML = renderShinChanSvg('happy');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'iori-pet-close';
    closeBtn.textContent = '×';
    closeBtn.title = '暂时收起小新';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sessionStorage.setItem('iori_pet_hidden', '1');
      wrap.remove();
    });
    avatar.append(svgHolder, closeBtn);

    let bubbleTimer = null;
    let quoteIdx = 0;
    const say = (msg) => {
      bubble.textContent = msg;
      bubble.classList.add('show');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 3800);
    };

    const setMood = (mood) => {
      svgHolder.innerHTML = renderShinChanSvg(mood);
    };

    // 随时间定时自动切换小新动作与表情（每 6 秒变化一次）
    setInterval(() => {
      if (document.hidden) return;
      currentMoodIdx = (currentMoodIdx + 1) % MOODS.length;
      setMood(MOODS[currentMoodIdx]);
    }, 6000);

    avatar.addEventListener('click', () => {
      currentMoodIdx = (currentMoodIdx + 1) % MOODS.length;
      setMood(MOODS[currentMoodIdx]);
      avatar.classList.remove('is-bouncing');
      void avatar.offsetWidth;
      avatar.classList.add('is-bouncing');
      say(QUOTES[quoteIdx % QUOTES.length]);
      quoteIdx += 1;
    });

    wrap.append(bubble, avatar);
    document.body.appendChild(wrap);

    setTimeout(() => say('嗨！我是小新，欢迎回到晓亮星图～ ✨'), 1200);
  }
})();
