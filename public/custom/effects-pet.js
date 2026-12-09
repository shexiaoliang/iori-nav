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

    const MOODS = [
      { badge: '⚡', anim: 'translateY(0) rotate(0deg) scale(1)' },
      { badge: '😜', anim: 'translateY(-4px) rotate(-6deg) scale(1.04)' },
      { badge: '🍪', anim: 'translateY(-2px) rotate(5deg) scale(1.02)' },
      { badge: '✨', anim: 'translateY(-6px) rotate(-3deg) scale(1.05)' },
    ];
    let currentMoodIdx = 0;

    const wrap = document.createElement('div');
    wrap.id = 'ioriSitePet';
    wrap.className = 'iori-pet-wrap';

    const bubble = document.createElement('div');
    bubble.className = 'iori-pet-bubble';

    const avatar = document.createElement('div');
    avatar.className = 'iori-pet-avatar';
    avatar.style.cssText = 'width:76px;height:76px;border-radius:9999px;background:#ffffff;border:2.5px solid rgba(255,255,255,0.92);overflow:visible;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 24px rgba(15,23,42,0.35);';
    avatar.title = '我是蜡笔小新，点我互动～';

    const imgWrap = document.createElement('div');
    imgWrap.style.cssText = 'width:100%;height:100%;border-radius:9999px;overflow:hidden;transition:transform 0.45s cubic-bezier(0.22,1,0.36,1);';
    const petImg = document.createElement('img');
    petImg.src = '/custom/shinchan-pet.jpg';
    petImg.alt = '蜡笔小新';
    petImg.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;';
    imgWrap.appendChild(petImg);

    const moodBadge = document.createElement('span');
    moodBadge.textContent = MOODS[0].badge;
    moodBadge.style.cssText = 'position:absolute;left:-4px;top:-4px;width:22px;height:22px;border-radius:9999px;background:rgba(15,23,42,0.82);color:#fff;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.28);pointer-events:none;';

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
    avatar.append(imgWrap, moodBadge, closeBtn);

    let bubbleTimer = null;
    let quoteIdx = 0;
    const say = (msg) => {
      bubble.textContent = msg;
      bubble.classList.add('show');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 3800);
    };

    const applyMood = (idx) => {
      const m = MOODS[idx % MOODS.length];
      moodBadge.textContent = m.badge;
      imgWrap.style.transform = m.anim;
    };

    // 随时间定时自动切换小新动作与表情（每 5 秒变化一次）
    setInterval(() => {
      if (document.hidden) return;
      currentMoodIdx = (currentMoodIdx + 1) % MOODS.length;
      applyMood(currentMoodIdx);
    }, 5000);

    avatar.addEventListener('click', () => {
      currentMoodIdx = (currentMoodIdx + 1) % MOODS.length;
      applyMood(currentMoodIdx);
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
