/* Front-end Christmas card generator: live preview, share URL, copy and PNG export. */
(function () {
  'use strict';

  const form = document.getElementById('cardForm');
  if (!form) return;

  const recipientInput = document.getElementById('cardTo');
  const senderInput = document.getElementById('cardFrom');
  const messageInput = document.getElementById('cardMessage');
  const templateInputs = Array.from(form.querySelectorAll('input[name="cardTemplate"]'));
  const preview = document.getElementById('cardPreview');
  const previewRecipient = document.getElementById('cardRecipient');
  const previewMessage = document.getElementById('cardMessagePreview');
  const previewSender = document.getElementById('cardSender');
  const shareUrlBox = document.getElementById('cardShareUrl');
  const copyTextBtn = document.getElementById('copyCardText');
  const copyUrlBtn = document.getElementById('copyCardUrl');
  const downloadBtn = document.getElementById('downloadCardPng');

  const TEMPLATE_META = {
    midnight: {
      label: '雪夜鎏金',
      canvas: {
        background: ['#17384b', '#0a2028', '#07110f'],
        accent: 'rgba(246, 201, 106, .30)',
        border: 'rgba(255, 233, 168, .58)',
        text: '#f8f1df',
        muted: 'rgba(248, 241, 223, .72)',
        gold: '#ffe9a8',
        snow: 'rgba(255,255,255,.62)'
      }
    },
    pine: {
      label: '松林暖灯',
      canvas: {
        background: ['#2f8060', '#15513c', '#0b2c22'],
        accent: 'rgba(255, 233, 168, .28)',
        border: 'rgba(255, 248, 232, .56)',
        text: '#fff8e8',
        muted: 'rgba(255, 248, 232, .74)',
        gold: '#ffe9a8',
        snow: 'rgba(255,255,255,.58)'
      }
    },
    holly: {
      label: '极简冬青',
      canvas: {
        background: ['#fffaf0', '#f3e7d1', '#e7d5b8'],
        accent: 'rgba(217, 75, 75, .14)',
        border: 'rgba(160, 42, 52, .42)',
        text: '#24352b',
        muted: 'rgba(36, 53, 43, .68)',
        gold: '#a02a34',
        snow: 'rgba(36,53,43,.22)'
      }
    }
  };

  const DEFAULT_MESSAGE = '愿雪落在你肩头，愿灯照亮你回家的路。圣诞快乐，愿你被温柔与好运包围。';
  const DEFAULT_SENDER = '一个想念你的人';
  let urlTimer = 0;
  let toastTimer = 0;

  function notify(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-show'), 2400);
  }

  function selectedTemplate() {
    const checked = templateInputs.find((input) => input.checked);
    return checked && TEMPLATE_META[checked.value] ? checked.value : 'midnight';
  }

  function clean(value, fallback) {
    const text = String(value || '').trim();
    return text || fallback;
  }

  function cardData() {
    return {
      to: recipientInput.value.trim(),
      from: senderInput.value.trim(),
      message: messageInput.value.trim(),
      template: selectedTemplate()
    };
  }

  function plainMessage() {
    const data = cardData();
    const to = clean(data.to, '亲爱的你');
    const message = clean(data.message, DEFAULT_MESSAGE);
    const from = clean(data.from, DEFAULT_SENDER);
    return `致 ${to}：\n\n${message}\n\n—— ${from}`;
  }

  function updateTemplateClasses() {
    const current = selectedTemplate();
    templateInputs.forEach((input) => {
      const option = input.closest('.template-option');
      option?.classList.toggle('is-active', input.checked);
    });
    preview?.classList.remove('xmas-card--midnight', 'xmas-card--pine', 'xmas-card--holly');
    preview?.classList.add(`xmas-card--${current}`);
  }

  function updatePreview() {
    const data = cardData();
    const to = clean(data.to, '亲爱的你');
    const message = clean(data.message, DEFAULT_MESSAGE);
    const from = clean(data.from, DEFAULT_SENDER);

    if (previewRecipient) previewRecipient.textContent = `致 ${to}`;
    if (previewMessage) previewMessage.textContent = message;
    if (previewSender) previewSender.textContent = `—— ${from}`;
    updateTemplateClasses();
    scheduleUrlUpdate();
  }

  function buildShareUrl() {
    const data = cardData();
    const params = new URLSearchParams();
    if (data.to) params.set('to', data.to);
    if (data.from) params.set('from', data.from);
    if (data.message) params.set('msg', data.message);
    if (data.template) params.set('t', data.template);
    const query = params.toString();
    const base = `${window.location.origin}${window.location.pathname}`;
    return query ? `${base}?${query}` : base;
  }

  function scheduleUrlUpdate() {
    window.clearTimeout(urlTimer);
    urlTimer = window.setTimeout(() => {
      const url = buildShareUrl();
      window.history.replaceState(null, '', url);
      if (shareUrlBox) shareUrlBox.textContent = url;
    }, 280);
  }

  function copyText(text, successMessage) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(() => notify(successMessage))
        .catch(() => fallbackCopy(text, successMessage));
    } else {
      fallbackCopy(text, successMessage);
    }
  }

  function fallbackCopy(text, successMessage) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      notify(successMessage);
    } catch (error) {
      notify('复制失败，请手动选择文本复制');
    }
    textarea.remove();
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const paragraphs = String(text).split('\n');
    const lines = [];
    paragraphs.forEach((paragraph) => {
      const chars = Array.from(paragraph);
      let line = '';
      if (!chars.length) {
        lines.push('');
        return;
      }
      chars.forEach((char) => {
        const testLine = line + char;
        if (ctx.measureText(testLine).width > maxWidth && line) {
          lines.push(line);
          line = char;
        } else {
          line = testLine;
        }
      });
      if (line) lines.push(line);
    });
    return lines;
  }

  function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function drawSnow(ctx, colors, width, height) {
    ctx.save();
    ctx.fillStyle = colors.snow;
    for (let i = 0; i < 58; i += 1) {
      const x = (i * 137.5) % width;
      const y = (i * 89.3) % height;
      const radius = 1.2 + (i % 3) * .8;
      ctx.globalAlpha = .35 + (i % 5) * .1;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  async function exportPng() {
    const data = cardData();
    const template = TEMPLATE_META[data.template] || TEMPLATE_META.midnight;
    const colors = template.canvas;
    const width = 1200;
    const height = 1500;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      notify('当前浏览器不支持 PNG 导出');
      return;
    }

    try {
      await document.fonts.ready;
    } catch (error) {
      // Font loading is optional; system fallback remains usable.
    }

    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, colors.background[0]);
    bg.addColorStop(.52, colors.background[1]);
    bg.addColorStop(1, colors.background[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(width * .82, height * .12, 20, width * .82, height * .12, 620);
    glow.addColorStop(0, colors.accent);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    drawSnow(ctx, colors, width, height);

    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 4;
    roundRect(ctx, 58, 58, width - 116, height - 116, 44);
    ctx.stroke();
    ctx.globalAlpha = .55;
    ctx.lineWidth = 2;
    roundRect(ctx, 82, 82, width - 164, height - 164, 32);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.textAlign = 'left';
    ctx.fillStyle = colors.muted;
    ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('A CHRISTMAS WISH', 126, 190);

    ctx.fillStyle = colors.gold;
    ctx.font = '900 92px "Playfair Display", "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('圣诞快乐', 122, 306);

    ctx.fillStyle = colors.text;
    ctx.font = '700 34px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(`致 ${clean(data.to, '亲爱的你')}`, 126, 408);

    ctx.fillStyle = colors.text;
    ctx.font = '400 38px "Noto Serif SC", "Songti SC", "PingFang SC", serif';
    ctx.lineHeight = 1.85;
    const messageLines = wrapCanvasText(ctx, clean(data.message, DEFAULT_MESSAGE), width - 252);
    let y = 492;
    messageLines.forEach((line) => {
      ctx.fillText(line, 126, y);
      y += 68;
    });

    ctx.fillStyle = colors.gold;
    ctx.font = '700 34px "Playfair Display", "Noto Serif SC", serif';
    ctx.fillText(`—— ${clean(data.from, DEFAULT_SENDER)}`, 126, height - 210);

    ctx.fillStyle = colors.muted;
    ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('MERRY CHRISTMAS · 12.25', width - 126, height - 150);

    const safeTo = clean(data.to, 'christmas-card').replace(/[\\/:*?"<>|]+/g, '').slice(0, 32);
    const download = (url) => {
      const link = document.createElement('a');
      link.href = url;
      link.download = `christmas-card-${data.template}-${safeTo}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    };

    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob) {
          notify('PNG 生成失败，请更换浏览器重试');
          return;
        }
        const url = URL.createObjectURL(blob);
        download(url);
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        notify('贺卡 PNG 已开始下载');
      }, 'image/png');
    } else {
      download(canvas.toDataURL('image/png'));
      notify('贺卡 PNG 已开始下载');
    }
  }

  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const to = params.get('to');
    const from = params.get('from');
    const message = params.get('msg');
    const template = params.get('t');

    if (to !== null) recipientInput.value = to.slice(0, 40);
    if (from !== null) senderInput.value = from.slice(0, 40);
    if (message !== null) messageInput.value = message.slice(0, 280);
    if (template && TEMPLATE_META[template]) {
      const radio = templateInputs.find((input) => input.value === template);
      if (radio) radio.checked = true;
    }
  }

  form.addEventListener('input', updatePreview);
  form.addEventListener('change', updatePreview);
  form.addEventListener('submit', (event) => event.preventDefault());

  copyTextBtn?.addEventListener('click', () => {
    copyText(plainMessage(), '祝福文案已复制');
  });

  copyUrlBtn?.addEventListener('click', () => {
    updatePreview();
    copyText(buildShareUrl(), '贺卡分享链接已复制');
  });

  downloadBtn?.addEventListener('click', exportPng);

  applyUrlParams();
  updatePreview();
})();
