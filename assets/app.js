(() => {
      'use strict';

      const $ = (selector, root = document) => root.querySelector(selector);
      const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const finePointer = window.matchMedia('(pointer: fine)').matches;

      const yearEl = $('#year');
      if (yearEl) yearEl.textContent = String(new Date().getFullYear());

      const preloader = $('#preloader');
      const finishLoading = () => {
        document.body.classList.remove('is-loading');
        if (preloader) preloader.classList.add('is-done');
      };
      window.addEventListener('load', () => window.setTimeout(finishLoading, 420), { once: true });
      window.setTimeout(finishLoading, 1800);

      const header = $('#header');
      const progressBar = $('#progressBar');
      const updateScroll = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? window.scrollY / max : 0;
        if (progressBar) progressBar.style.width = `${Math.min(100, ratio * 100)}%`;
        if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
      };
      window.addEventListener('scroll', updateScroll, { passive: true });
      updateScroll();

      const menuBtn = $('#menuBtn');
      const nav = $('#nav');
      menuBtn?.addEventListener('click', () => {
        const open = nav?.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', String(Boolean(open)));
        menuBtn.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
      });
      $$('#nav a').forEach((link) => link.addEventListener('click', () => {
        nav?.classList.remove('is-open');
        menuBtn?.setAttribute('aria-expanded', 'false');
      }));

      if (finePointer && !reduceMotion) {
        const dot = $('#cursorDot');
        const ring = $('#cursorRing');
        let mouseX = -100, mouseY = -100, ringX = -100, ringY = -100;
        window.addEventListener('mousemove', (event) => {
          mouseX = event.clientX;
          mouseY = event.clientY;
          if (dot) dot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;
        }, { passive: true });
        const cursorLoop = () => {
          ringX += (mouseX - ringX) * .16;
          ringY += (mouseY - ringY) * .16;
          if (ring) ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
          requestAnimationFrame(cursorLoop);
        };
        cursorLoop();
        $$('a, button, input, textarea, select, .gift-card').forEach((el) => {
          el.addEventListener('mouseenter', () => ring?.classList.add('is-hover'));
          el.addEventListener('mouseleave', () => ring?.classList.remove('is-hover'));
        });
      }

      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: .14, rootMargin: '0px 0px -40px 0px' });
      $$('.reveal').forEach((el) => revealObserver.observe(el));

      const snowCanvas = $('#snowCanvas');
      const confettiCanvas = $('#confettiCanvas');
      const snowCtx = snowCanvas?.getContext('2d');
      const confettiCtx = confettiCanvas?.getContext('2d');
      let viewW = 0, viewH = 0, dpr = 1;
      let snowflakes = [];
      let confetti = [];

      const resizeCanvas = () => {
        viewW = window.innerWidth;
        viewH = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        [snowCanvas, confettiCanvas].forEach((canvas) => {
          if (!canvas) return;
          canvas.width = Math.floor(viewW * dpr);
          canvas.height = Math.floor(viewH * dpr);
          canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
        });
        const count = reduceMotion ? 0 : Math.max(34, Math.min(118, Math.floor(viewW / 12)));
        snowflakes = Array.from({ length: count }, () => ({
          x: Math.random() * viewW,
          y: Math.random() * viewH,
          r: 1.2 + Math.random() * 3.4,
          speed: .35 + Math.random() * 1.05,
          drift: -.35 + Math.random() * .7,
          phase: Math.random() * Math.PI * 2,
          alpha: .35 + Math.random() * .55
        }));
      };
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas, { passive: true });

      let snowRaf = null;
      const drawSnow = () => {
        if (!snowCtx) return;
        snowCtx.clearRect(0, 0, viewW, viewH);
        snowflakes.forEach((flake) => {
          flake.phase += .012;
          flake.y += flake.speed;
          flake.x += flake.drift + Math.sin(flake.phase) * .28;
          if (flake.y > viewH + 8) {
            flake.y = -8;
            flake.x = Math.random() * viewW;
          }
          if (flake.x < -10) flake.x = viewW + 10;
          if (flake.x > viewW + 10) flake.x = -10;
          snowCtx.beginPath();
          snowCtx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
          snowCtx.fillStyle = `rgba(255,255,255,${flake.alpha})`;
          snowCtx.shadowBlur = 8;
          snowCtx.shadowColor = 'rgba(255,255,255,.55)';
          snowCtx.fill();
        });
        snowCtx.shadowBlur = 0;
        snowRaf = reduceMotion ? null : requestAnimationFrame(drawSnow);
      };
      const startSnow = () => {
        if (!reduceMotion && snowRaf === null) drawSnow();
      };
      const stopSnow = () => {
        if (snowRaf !== null) cancelAnimationFrame(snowRaf);
        snowRaf = null;
      };
      startSnow();
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopSnow();
        else startSnow();
      });

      const confettiColors = ['#ffe9a8', '#f6c96a', '#ff7a6b', '#74d6a8', '#ffffff', '#d94b4b'];
      const burst = (x = viewW / 2, y = viewH / 2, amount = 110) => {
        if (reduceMotion) amount = Math.min(28, amount);
        for (let i = 0; i < amount; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const velocity = 3 + Math.random() * 8;
          confetti.push({
            x, y,
            vx: Math.cos(angle) * velocity,
            vy: Math.sin(angle) * velocity - 3,
            size: 5 + Math.random() * 7,
            rotation: Math.random() * Math.PI,
            spin: -.22 + Math.random() * .44,
            color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
            life: 1
          });
        }
        if (!confettiAnimating) animateConfetti();
      };
      let confettiAnimating = false;
      const animateConfetti = () => {
        if (!confettiCtx) return;
        confettiAnimating = true;
        confettiCtx.clearRect(0, 0, viewW, viewH);
        confetti = confetti.filter((piece) => piece.life > 0 && piece.y < viewH + 30);
        confetti.forEach((piece) => {
          piece.vy += .16;
          piece.x += piece.vx;
          piece.y += piece.vy;
          piece.vx *= .992;
          piece.rotation += piece.spin;
          piece.life -= .008;
          confettiCtx.save();
          confettiCtx.globalAlpha = Math.max(0, piece.life);
          confettiCtx.translate(piece.x, piece.y);
          confettiCtx.rotate(piece.rotation);
          confettiCtx.fillStyle = piece.color;
          confettiCtx.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * .58);
          confettiCtx.restore();
        });
        if (confetti.length) requestAnimationFrame(animateConfetti);
        else {
          confettiCtx.clearRect(0, 0, viewW, viewH);
          confettiAnimating = false;
        }
      };

      const toast = $('#toast');
      let toastTimer;
      const showToast = (message) => {
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('is-show');
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toast.classList.remove('is-show'), 2600);
      };

      const wishWall = $('#wishWall');
      const wishForm = $('#wishForm');
      const wishName = $('#wishName');
      const wishText = $('#wishText');
      const wishTag = $('#wishTag');
      const userWishesKey = 'noel-user-wishes-v1';
      const noteColors = ['#f7e7b8', '#d9f0df', '#f4d7d4', '#d9e8f5', '#efe2f7'];
      const presetWishes = [
        { name: '林小满', text: '愿家人平安，日子有光；愿我爱的人，都能在冬天里等到春天。', tag: '平安', tilt: '-1.8deg' },
        { name: '阿野', text: '希望今年没说出口的勇气，明年都能变成坦荡的行动。', tag: '热爱', tilt: '1.4deg' },
        { name: '知夏', text: '愿远方的朋友早日重逢，我们一起吃一顿热气腾腾的饭。', tag: '重逢', tilt: '-.8deg' },
        { name: 'Mia', text: '愿所有努力都有回响，所有等待都值得，圣诞快乐。', tag: '好运', tilt: '2.1deg' },
        { name: '陈星星', text: '希望自己不再为了讨好别人而疲惫，先把自己照顾好。', tag: '平安', tilt: '-2.4deg' },
        { name: '晚风', text: '愿世界少一点争吵，多一点雪花、热可可和无缘无故的开心。', tag: '好运', tilt: '.9deg' }
      ];

      const readUserWishes = () => {
        try {
          const parsed = JSON.parse(localStorage.getItem(userWishesKey) || '[]');
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      };
      const saveUserWishes = (items) => {
        try { localStorage.setItem(userWishesKey, JSON.stringify(items.slice(0, 40))); } catch { /* 隐私模式下忽略 */ }
      };
      const createWishNote = (wish, index = 0) => {
        const note = document.createElement('article');
        note.className = 'wish-note';
        note.style.setProperty('--note-color', noteColors[index % noteColors.length]);
        note.style.setProperty('--tilt', wish.tilt || `${(-2 + Math.random() * 4).toFixed(1)}deg`);

        const text = document.createElement('p');
        text.textContent = `“${wish.text}”`;
        const footer = document.createElement('footer');
        const name = document.createElement('span');
        name.textContent = `— ${wish.name || '匿名的朋友'}`;
        const tag = document.createElement('span');
        tag.className = 'wish-tag';
        tag.textContent = `# ${wish.tag || '圣诞心愿'}`;
        footer.append(name, tag);
        note.append(text, footer);
        return note;
      };
      const renderWishes = () => {
        if (!wishWall) return;
        wishWall.replaceChildren();
        const all = [...presetWishes, ...readUserWishes()];
        all.forEach((wish, index) => wishWall.appendChild(createWishNote(wish, index)));
      };
      renderWishes();

      wishForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        const text = wishText?.value.trim();
        if (!text) {
          showToast('先写下一句心愿吧，哪怕只有几个字。');
          wishText?.focus();
          return;
        }
        const wish = {
          name: wishName?.value.trim() || '匿名的朋友',
          text,
          tag: wishTag?.value || '圣诞心愿',
          tilt: `${(-2 + Math.random() * 4).toFixed(1)}deg`,
          createdAt: new Date().toISOString()
        };
        const items = readUserWishes();
        items.unshift(wish);
        saveUserWishes(items);
        renderWishes();
        wishForm.reset();
        burst(window.innerWidth * .5, window.innerHeight * .62, 90);
        showToast('愿望已贴上圣诞墙，愿它悄悄实现。');
      });

      const checkboxes = $$('[data-check]');
      const checkProgress = $('#checkProgress');
      const checkCount = $('#checkCount');
      const checkPercent = $('#checkPercent');
      const checklistKey = 'noel-checklist-v1';
      const lightBtn = $('#lightBtn');
      const lightBtnText = $('#lightBtnText');
      const heroTree = $('#heroTree');
      const ritualTree = $('#ritualTree');
      const lightStateKey = 'noel-lights-v1';

      const updateChecklist = () => {
        const done = checkboxes.filter((box) => box.checked).length;
        const total = checkboxes.length;
        const percent = total ? Math.round((done / total) * 100) : 0;
        if (checkProgress) checkProgress.style.width = `${percent}%`;
        if (checkCount) checkCount.textContent = `${done} / ${total}`;
        if (checkPercent) checkPercent.textContent = `${percent}%`;
        if (done === total) {
          burst(window.innerWidth * .5, window.innerHeight * .55, 130);
          showToast('圣诞清单全部完成！今晚的好运已经签收。');
        }
      };
      const saveChecklist = () => {
        const state = Object.fromEntries(checkboxes.map((box) => [box.dataset.check, box.checked]));
        try { localStorage.setItem(checklistKey, JSON.stringify(state)); } catch { /* ignore */ }
      };
      try {
        const saved = JSON.parse(localStorage.getItem(checklistKey) || '{}');
        checkboxes.forEach((box) => { box.checked = Boolean(saved[box.dataset.check]); });
      } catch { /* ignore */ }
      checkboxes.forEach((box) => box.addEventListener('change', () => {
        saveChecklist();
        updateChecklist();
        if (box.checked) burst(box.getBoundingClientRect().left, box.getBoundingClientRect().top, 34);
      }));
      updateChecklist();

      const setLights = (on, announce = false) => {
        heroTree?.classList.toggle('is-lit', on);
        ritualTree?.classList.toggle('is-lit', on);
        lightBtn?.setAttribute('aria-pressed', String(on));
        if (lightBtnText) lightBtnText.textContent = on ? '熄灭灯串' : '点亮灯串';
        try { localStorage.setItem(lightStateKey, on ? 'on' : 'off'); } catch { /* ignore */ }
        if (announce) {
          burst(window.innerWidth * .5, window.innerHeight * .42, on ? 120 : 30);
          showToast(on ? '灯串亮起来了，圣诞氛围 +1。' : '灯串暂时休息，星光仍在。');
        }
      };
      let initialLights = true;
      try { initialLights = localStorage.getItem(lightStateKey) !== 'off'; } catch { /* ignore */ }
      setLights(initialLights);
      lightBtn?.addEventListener('click', () => {
        const next = lightBtn.getAttribute('aria-pressed') !== 'true';
        setLights(next, true);
      });

      const gifts = [
        {
          title: '给勇敢的你',
          message: '这一年你也许有过害怕、犹豫和深夜的自我怀疑，但你依然把自己带到了今天。圣诞礼物是：允许自己不必时刻坚强，也允许快乐毫无理由地发生。'
        },
        {
          title: '给温柔的你',
          message: '你把温暖分给了很多人，也请把一份温柔留给自己。今晚不必回复所有消息，不必完成所有期待。喝一口热的，裹紧毯子，你已经做得很好。'
        },
        {
          title: '给期待明天的你',
          message: '雪会融化，节日会结束，但你心里的光不会。愿新的一年，你遇到的人都真诚，走过的路都有回响，那些看似遥远的愿望，正悄悄向你靠近。'
        }
      ];
      const modal = $('#giftModal');
      const modalTitle = $('#modalTitle');
      const modalMessage = $('#modalMessage');
      const modalClose = $('#modalClose');
      const modalConfirm = $('#modalConfirm');
      let lastFocused = null;
      const openGift = (index, trigger) => {
        const gift = gifts[index];
        if (!gift || !modal) return;
        lastFocused = trigger;
        modalTitle.textContent = gift.title;
        modalMessage.textContent = gift.message;
        modal.hidden = false;
        requestAnimationFrame(() => {
          modal.classList.add('is-open');
          modalClose?.focus();
        });
        burst(window.innerWidth * .5, window.innerHeight * .42, 150);
      };
      const closeGift = () => {
        if (!modal) return;
        modal.classList.remove('is-open');
        window.setTimeout(() => { modal.hidden = true; }, 280);
        lastFocused?.focus?.();
      };
      $$('.gift-card').forEach((card) => card.addEventListener('click', (event) => {
        const trigger = event.target.closest('.gift-card__open');
        if (trigger) openGift(Number(card.dataset.gift), trigger);
      }));
      modalClose?.addEventListener('click', closeGift);
      modalConfirm?.addEventListener('click', closeGift);
      modal?.addEventListener('click', (event) => { if (event.target === modal) closeGift(); });
      document.addEventListener('keydown', (event) => {
        if (!modal || modal.hidden) return;
        if (event.key === 'Escape') {
          closeGift();
          return;
        }
        if (event.key === 'Tab') {
          const focusable = $$('a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])', modal)
            .filter((el) => el.offsetParent !== null);
          if (!focusable.length) return;
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      });

      const soundBtn = $('#soundBtn');
      const soundOnIcon = $('#soundOnIcon');
      const soundOffIcon = $('#soundOffIcon');
      let audioCtx = null;
      let masterGain = null;
      let activeNodes = [];
      let isPlaying = false;
      const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 659.25, 523.25, 587.33, 659.25, 783.99];
      const stopMusic = () => {
        activeNodes.forEach((node) => {
          try { node.stop(); } catch { /* ignore */ }
        });
        activeNodes = [];
        isPlaying = false;
        soundBtn?.setAttribute('aria-pressed', 'false');
        if (soundOnIcon) soundOnIcon.hidden = false;
        if (soundOffIcon) soundOffIcon.hidden = true;
      };
      const playMusic = () => {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
          showToast('当前浏览器暂不支持音乐盒，安静地看雪也很好。');
          return;
        }
        if (!audioCtx) {
          audioCtx = new AudioContextClass();
          masterGain = audioCtx.createGain();
          masterGain.gain.value = .16;
          masterGain.connect(audioCtx.destination);
        }
        audioCtx.resume?.();
        const start = audioCtx.currentTime + .08;
        melody.forEach((freq, index) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0, start + index * .34);
          gain.gain.linearRampToValueAtTime(.9, start + index * .34 + .035);
          gain.gain.exponentialRampToValueAtTime(.001, start + index * .34 + .52);
          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(start + index * .34);
          osc.stop(start + index * .34 + .56);
          activeNodes.push(osc);
        });
        isPlaying = true;
        soundBtn?.setAttribute('aria-pressed', 'true');
        if (soundOnIcon) soundOnIcon.hidden = true;
        if (soundOffIcon) soundOffIcon.hidden = false;
        window.setTimeout(() => {
          if (isPlaying) stopMusic();
        }, melody.length * .34 * 1000 + 700);
      };
      soundBtn?.addEventListener('click', () => {
        if (isPlaying) {
          stopMusic();
          showToast('音乐盒已暂停。');
        } else {
          playMusic();
          showToast('音乐盒开始播放，圣诞夜快乐。');
        }
      });

      window.addEventListener('pointerdown', (event) => {
        if (reduceMotion) return;
        if (event.target.closest('button, a, input, textarea, select, .gift-card')) {
          const rect = event.target.getBoundingClientRect();
          burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 24);
        }
      }, { passive: true });

      if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('./sw.js').catch(() => {
            /* 离线缓存不可用时静默降级，不影响页面使用 */
          });
        }, { once: true });
      }
    })();
