/* ============================================================
   gaslight-1891 · era.js
   证据板 ↔ 四份关键报纸的聚焦阅读态
   状态由 history 驱动（ESC 与浏览器后退同一条路径）
   ============================================================ */
(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const board = document.getElementById('board');
  const svg = document.getElementById('threads');
  const hint = document.getElementById('hint');
  const papers = Array.from(document.querySelectorAll('.paper'));
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const HINT_BOARD = '点击红圈里的报纸 · ESC 返回';
  const HINT_FOCUS = '按 ESC 退回证据板';

  // 丝线连接：图钉 id → 图钉 id（见 index.html 的 data-pin）
  const LINKS = [
    ['case-1', 'case-2'],
    ['case-2', 'case-3'],
    ['case-3', 'case-4'],
    ['case-4', 'case-1'],
    ['case-2', 'case-4'],
    ['case-1', 'clip-a'],
    ['case-2', 'clip-b'],
    ['case-3', 'clip-c'],
    ['case-4', 'clip-d'],
    ['case-2', 'clip-c'],
  ];

  const paths = [];
  let current = null;
  let lastTrigger = null;

  /* ---------- 丝线 ---------- */

  function anchorOf(el) {
    const r = el.getBoundingClientRect();
    const b = board.getBoundingClientRect();
    return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top };
  }

  function pathFor(a, b) {
    const sag = Math.min(64, Math.hypot(b.x - a.x, b.y - a.y) * 0.16);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 + sag;
    return 'M' + a.x + ',' + a.y + ' Q' + mx + ',' + my + ' ' + b.x + ',' + b.y;
  }

  function buildThreads() {
    if (!svg || !board) return;
    const b = board.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + Math.max(1, b.width) + ' ' + Math.max(1, b.height));
    svg.setAttribute('width', String(b.width));
    svg.setAttribute('height', String(b.height));
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    paths.length = 0;

    const pins = new Map();
    document.querySelectorAll('[data-pin]').forEach((el) => pins.set(el.dataset.pin, el));

    LINKS.forEach(([from, to], i) => {
      const a = pins.get(from);
      const b2 = pins.get(to);
      if (!a || !b2) return;
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', pathFor(anchorOf(a), anchorOf(b2)));
      p.dataset.a = from;
      p.dataset.b = to;
      svg.appendChild(p);
      paths.push(p);

      // 绷紧动画：先设 dash 全长，再归零
      try {
        const len = p.getTotalLength();
        p.style.strokeDasharray = String(len);
        if (reduceMQ.matches) {
          p.style.strokeDashoffset = '0';
        } else {
          p.style.strokeDashoffset = String(len);
          p.style.transition = 'stroke-dashoffset 900ms cubic-bezier(.2,.7,.2,1) ' + (i * 80) + 'ms, opacity 180ms, stroke 180ms';
          requestAnimationFrame(() => { p.style.strokeDashoffset = '0'; });
        }
      } catch (e) { /* getTotalLength 在极旧引擎上可能不存在：忽略 */ }
    });
  }

  function highlight(caseId) {
    if (!svg) return;
    if (!caseId) {
      svg.classList.remove('is-dim');
      paths.forEach((p) => p.classList.remove('is-hot'));
      return;
    }
    svg.classList.add('is-dim');
    paths.forEach((p) => p.classList.toggle('is-hot', p.dataset.a === caseId || p.dataset.b === caseId));
  }


  /* ---------- 拼贴：每份报纸边缘的"剪下来"残片 ---------- */

  const CUT_LEFT = '…the fog persisted until six, when the lamps were lit early and the streets were blind…';
  const CUT_RIGHT = 'LAMPS! LAMPS! BY ORDER OF THE PARISH — apply at the Vestry, Duke’s Yard. — TO LET, a first floor, unfurnished…';
  const EDGE_TEXT = '…continued from the late edition · set in Brevier · Duke’s Yard…';

  function buildPaperCut(paper) {
    if (paper.dataset.cut === '1') return;
    paper.dataset.cut = '1';
    const left = document.createElement('span');
    left.className = 'paper__cut paper__cut--l';
    left.setAttribute('aria-hidden', 'true');
    left.textContent = CUT_LEFT;
    const right = document.createElement('span');
    right.className = 'paper__cut paper__cut--r';
    right.setAttribute('aria-hidden', 'true');
    right.textContent = CUT_RIGHT;
    paper.insertBefore(right, paper.firstChild);
    paper.insertBefore(left, paper.firstChild);
  }

  function buildPaperDress(paper) {
    const hit = paper.querySelector('.paper__hit');
    if (!hit || hit.dataset.dress === '1') return;
    hit.dataset.dress = '1';
    const stain = document.createElement('span');
    stain.className = 'paper__stain';
    stain.setAttribute('aria-hidden', 'true');
    const curl = document.createElement('span');
    curl.className = 'paper__curl';
    curl.setAttribute('aria-hidden', 'true');
    hit.insertBefore(curl, hit.firstChild);
    hit.insertBefore(stain, hit.firstChild);
  }

  /* ---------- 阅读态：把文章拆成几块撕下来的纸片 ---------- */

  function buildCollage(paper) {
    const article = paper.querySelector('.paper__article');
    if (!article || article.dataset.collage === 'ready') return;
    const title = article.querySelector('.article__title');
    const meta = article.querySelector('.article__meta');
    const body = article.querySelector('.article__body');
    if (!title || !body) return;

    const makeScrap = (cls) => {
      const s = document.createElement('div');
      s.className = 'scrap ' + cls;
      s.setAttribute('aria-hidden', 'false');
      return s;
    };

    const head = makeScrap('scrap--head');
    head.appendChild(title);
    if (meta) head.appendChild(meta);

    const photo = body.querySelector('.article__photo');
    const quote = body.querySelector('.article__quote');
    if (photo) photo.remove();
    if (quote) quote.remove();

    const bodyWrap = makeScrap('scrap--body');
    bodyWrap.appendChild(body);

    const closeBtn = article.querySelector('.paper__close');
    if (closeBtn) article.insertBefore(head, closeBtn.nextSibling);
    else article.insertBefore(head, article.firstChild);
    article.appendChild(bodyWrap);

    if (photo) {
      const fig = makeScrap('scrap--figure');
      fig.appendChild(photo);
      article.appendChild(fig);
    }
    if (quote) {
      const q = makeScrap('scrap--quote');
      q.appendChild(quote);
      article.appendChild(q);
    }

    const tail = makeScrap('scrap--tail');
    const clue = body.querySelector('.article__clue');
    const note = body.querySelector('.article__note');
    if (clue) tail.appendChild(clue);
    if (note) tail.appendChild(note);
    if (tail.childNodes.length) article.appendChild(tail);
    article.dataset.collage = 'ready';
  }
  /* ---------- 聚焦 / 退回 ---------- */

  function paperFor(id) {
    return papers.find((p) => p.dataset.case === String(id)) || null;
  }

  function setBoardState() {
    document.body.dataset.state = 'board';
    document.body.dataset.case = '';
    if (hint) hint.textContent = HINT_BOARD;
    papers.forEach((p) => {
      p.classList.remove('is-focused');
      p.inert = false;
      p.style.transform = '';
      p.style.transformOrigin = '';
    });
    if (svg) svg.classList.remove('is-dim');
    paths.forEach((p) => p.classList.remove('is-hot'));
  }

  function openPaper(paper, animate) {
    if (!paper || current === paper) return;
    if (current) { setBoardState(); }

    const trigger = paper.querySelector('.paper__hit');
    lastTrigger = trigger || null;

    const first = paper.getBoundingClientRect();
    paper.classList.add('is-focused');
    document.body.dataset.state = 'focused';
    document.body.dataset.case = String(paper.dataset.case);
    if (hint) hint.textContent = HINT_FOCUS;
    papers.forEach((p) => { p.inert = p !== paper; });
    current = paper;

    const title = paper.querySelector('.article__title');
    if (title) {
      const focusTitle = () => title.focus({ preventScroll: true });
      // 等一帧让布局生效；再兜底一次（部分无头环境 rAF 时机偏早）
      requestAnimationFrame(focusTitle);
      window.setTimeout(focusTitle, 90);
    }

    if (animate && !reduceMQ.matches) {
      const last = paper.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      const sx = first.width / last.width;
      const sy = first.height / last.height;
      paper.style.transformOrigin = 'top left';
      paper.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')';
      requestAnimationFrame(() => {
        paper.classList.add('is-animating');
        paper.style.transform = 'none';
      });
      const settle = () => {
        paper.classList.remove('is-animating');
        paper.style.transform = '';
        paper.style.transformOrigin = '';
        paper.removeEventListener('transitionend', settle);
      };
      paper.addEventListener('transitionend', settle);
      setTimeout(settle, 900);
    }
  }

  function closePaper(animate) {
    const paper = current;
    if (!paper) return;
    const trigger = lastTrigger;

    if (animate && !reduceMQ.matches) {
      const first = paper.getBoundingClientRect();
      setBoardState();
      current = null;
      const last = paper.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      const sx = first.width / last.width;
      const sy = first.height / last.height;
      paper.style.transformOrigin = 'top left';
      paper.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')';
      requestAnimationFrame(() => {
        paper.classList.add('is-animating');
        paper.style.transform = 'none';
      });
      const settle = () => {
        paper.classList.remove('is-animating');
        paper.style.transform = '';
        paper.style.transformOrigin = '';
        paper.removeEventListener('transitionend', settle);
        if (trigger && trigger.focus) trigger.focus({ preventScroll: true });
      };
      paper.addEventListener('transitionend', settle);
      setTimeout(settle, 900);
    } else {
      const triggerEl = trigger;
      setBoardState();
      current = null;
      if (triggerEl && triggerEl.focus) triggerEl.focus({ preventScroll: true });
    }
  }

  function closeAndReturn() {
    if (current) {
      history.back();
    } else if (location.hash && location.hash !== '#/') {
      history.back();
    }
  }

  /* ---------- 路由 ---------- */

  function idFromHash() {
    const m = /^#\/case\/([1-4])$/.exec(location.hash || '');
    return m ? Number(m[1]) : null;
  }

  function applyHash(animate) {
    const id = idFromHash();
    if (id) {
      const paper = paperFor(id);
      if (paper) openPaper(paper, animate);
    } else {
      closePaper(animate);
    }
  }

  function init() {
    const initial = idFromHash();

    // 保证 ESC / 后退始终有"板面"可退：栈底先压入 board
    history.replaceState({ board: true }, '', '#/');
    if (initial) {
      history.pushState({ case: initial }, '', '#/case/' + initial);
    }

    if (initial) {
      const paper = paperFor(initial);
      if (paper) openPaper(paper, false);
    } else {
      setBoardState();
    }

    papers.forEach(buildPaperCut);
    papers.forEach(buildCollage);
    papers.forEach(buildPaperDress);
    document.querySelectorAll('.clip').forEach((c) => {
      if (c.querySelector('.clip__stain')) return;
      const s = document.createElement('span');
      s.className = 'clip__stain';
      s.setAttribute('aria-hidden', 'true');
      c.appendChild(s);
    });
    buildThreads();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ---------- 事件 ---------- */

  papers.forEach((paper) => {
    const hit = paper.querySelector('.paper__hit');
    if (hit) {
      hit.addEventListener('click', (e) => {
        e.preventDefault();
        const id = Number(paper.dataset.case);
        history.pushState({ case: id }, '', '#/case/' + id);
        openPaper(paper, true);
      });
      hit.addEventListener('mouseenter', () => highlight('case-' + paper.dataset.case));
      hit.addEventListener('mouseleave', () => highlight(null));
      hit.addEventListener('focus', () => highlight('case-' + paper.dataset.case));
      hit.addEventListener('blur', () => highlight(null));
    }

    const close = paper.querySelector('.paper__close');
    if (close) {
      close.addEventListener('click', (e) => {
        e.preventDefault();
        closeAndReturn();
      });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    if (!current) return;
    e.preventDefault();
    closeAndReturn();
  });

  window.addEventListener('popstate', () => applyHash(true));

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(buildThreads, 160);
  });

  // 字体加载完成后线宽/位置可能变，重画一次
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(buildThreads).catch(() => {});
  }
})();
