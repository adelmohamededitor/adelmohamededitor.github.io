// Reels. With .js-deck on <html> they behave like a hand of cards: one card in
// front plays, the rest sit stacked behind it, and he can pick or flip through
// them. Without it (no JS, or reduced motion) they stay a plain grid.
(function () {
  var deck = document.querySelector('[data-deck]');
  if (!deck) return;
  var cards = Array.prototype.slice.call(deck.querySelectorAll('.deck-card'));
  if (!cards.length) return;

  var deckMode = document.documentElement.classList.contains('js-deck');
  var nav = document.querySelector('[data-deck-nav]');
  var prevBtn = nav ? nav.querySelector('[data-deck-prev]') : null;
  var nextBtn = nav ? nav.querySelector('[data-deck-next]') : null;
  var dotsWrap = nav ? nav.querySelector('.deck-dots') : null;
  var dots = [];
  var soundBtn = nav ? nav.querySelector('[data-deck-sound]') : null;
  var active = 0;
  var soundOn = false;
  var justEnabled = false;

  function videoOf(i) { return cards[i].querySelector('video'); }

  // Phones get the lighter encode. Nothing is fetched until a card is asked to
  // play (every video is preload="none"), so this swap costs nothing up front.
  var wantLight = window.matchMedia && window.matchMedia('(max-width: 600px)').matches;

  // Posters are 16-19 KB WebP files and are fetched only when a card needs
  // them; the blurred base64 placeholder painted in the HTML covers every card
  // from the very first paint, so a card is never empty.
  function loadPoster(i) {
    var n = cards.length;
    var img = cards[((i % n) + n) % n].querySelector('.reel-poster');
    if (!img || img.getAttribute('data-loaded') === '1') return;
    var src = img.getAttribute('data-src');
    if (!src) return;
    img.setAttribute('data-loaded', '1');
    img.addEventListener('load', function () { img.classList.add('is-ready'); });
    img.src = src;
  }

  function prefetch(i) {
    var v = videoOf(((i % cards.length) + cards.length) % cards.length);
    if (!v || v.getAttribute('data-warmed') === '1') return;
    v.setAttribute('data-warmed', '1');
    if (v.preload !== 'auto') { v.preload = 'auto'; }
    if (v.readyState === 0) { try { v.load(); } catch (err) {} }
  }

  function pauseOthers(except) {
    cards.forEach(function (c, i) {
      if (i === except) return;
      c.classList.remove('playing');
      var v = videoOf(i);
      if (v && !v.paused) { v.pause(); }
    });
  }

  function play(i) {
    var v = videoOf(i);
    if (!v) return;
    pauseOthers(i);
    loadPoster(i);
    if (!v.classList.contains('is-ready')) { cards[i].classList.add('is-loading'); }
    var p = v.play();
    if (p && p.catch) { p.catch(function () {}); }
    cards[i].classList.add('playing');
    applySound();
  }

  // Sound: the deck starts muted (browsers only allow muted autoplay). The
  // first tap anywhere on the deck, or the speaker button, turns it on; only
  // the front card is ever audible.
  function applySound() {
    cards.forEach(function (c, i) {
      var v = videoOf(i);
      if (v) { v.muted = !(soundOn && i === active); }
    });
    if (soundBtn) {
      soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
      soundBtn.setAttribute('aria-label', soundOn ? 'اقفل الصوت' : 'تشغيل الصوت');
    }
  }

  function enableSound() {
    if (soundOn) return;
    soundOn = true;
    justEnabled = true;
    applySound();
    setTimeout(function () { justEnabled = false; }, 700);
  }

  function stop(i) {
    var v = videoOf(i);
    if (v && !v.paused) { v.pause(); }
    cards[i].classList.remove('playing');
  }

  cards.forEach(function (c, i) {
    var v = c.querySelector('video');
    if (!v) return;
    if (wantLight) {
      var light = v.getAttribute('data-light');
      if (light) { v.src = light; }
    }
    v.addEventListener('playing', function () {
      v.classList.add('is-ready');
      c.classList.remove('is-loading');
      prefetch(i + 1);
      loadPoster(i + 1);
      loadPoster(i - 1);
      warmPosters(i);
    });
    v.addEventListener('waiting', function () {
      if (!v.classList.contains('is-ready')) { c.classList.add('is-loading'); }
    });
    v.addEventListener('error', function () { c.classList.remove('is-loading'); });
  });

  function warmPosters(from) {
    var n = cards.length;
    for (var k = 1; k < n; k++) {
      (function (k) {
        setTimeout(function () { loadPoster(from + k); }, 400 * k);
      })(k);
    }
  }

  if (!deckMode) {
    // Plain grid: play on hover (desktop) or tap, one at a time.
    cards.forEach(function (reel) {
      var btn = reel.querySelector('.play');
      var v = reel.querySelector('video');
      function toggle() {
        var idx = cards.indexOf(reel);
        if (reel.classList.contains('playing')) { stop(idx); }
        else { soundOn = true; play(idx); }
      }
      if (btn) { btn.addEventListener('click', toggle); }
      if (v) { v.addEventListener('click', toggle); }
      if (window.matchMedia && window.matchMedia('(hover:hover)').matches) {
        reel.addEventListener('mouseenter', function () { play(cards.indexOf(reel)); });
        reel.addEventListener('mouseleave', function () { stop(cards.indexOf(reel)); });
      }
    });
    cards.forEach(function (c, i) { setTimeout(function () { loadPoster(i); }, 150 * i); });
    return;
  }

  // ---- deck mode ----
  function slotFor(i) {
    var n = cards.length;
    var d = (i - active + n) % n;
    if (d === 0) return 0;
    if (d === 1) return 1;
    if (d === 2) return 2;
    if (d === 3) return 3;
    if (d === 4) return -2;
    return -1;
  }

  function render() {
    cards.forEach(function (c, i) {
      var s = slotFor(i);
      c.setAttribute('data-slot', s);
      c.setAttribute('tabindex', s === 0 ? '0' : '-1');
    });
    dots.forEach(function (d, i) {
      if (i === active) { d.setAttribute('aria-current', 'true'); }
      else { d.removeAttribute('aria-current'); }
    });
  }

  function go(i) {
    var n = cards.length;
    active = ((i % n) + n) % n;
    render();
    play(active);
  }

  if (dotsWrap) {
    cards.forEach(function (c, i) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'deck-dot';
      d.setAttribute('aria-label', 'ريل رقم ' + (i + 1));
      d.addEventListener('click', function () { go(i); });
      dotsWrap.appendChild(d);
      dots.push(d);
    });
  }

  cards.forEach(function (c, i) {
    c.addEventListener('click', function () {
      if (dragged) return;
      var s = parseInt(c.getAttribute('data-slot'), 10);
      if (s !== 0) { go(i); return; }
      // First tap turns the sound on and keeps the reel running; later taps
      // are the normal play/pause toggle.
      if (justEnabled) { justEnabled = false; play(i); return; }
      if (c.classList.contains('playing')) { stop(i); } else { play(i); }
    });
    c.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(i); }
    });
  });

  deck.addEventListener('pointerdown', enableSound, { once: true });
  deck.addEventListener('keydown', enableSound, { once: true });
  if (soundBtn) {
    soundBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      soundOn = !soundOn;
      applySound();
      if (soundOn && videoOf(active) && videoOf(active).paused) { play(active); }
    });
  }

  if (prevBtn) { prevBtn.addEventListener('click', function () { go(active - 1); }); }
  if (nextBtn) { nextBtn.addEventListener('click', function () { go(active + 1); }); }

  deck.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
  });

  // Swipe / drag: touch, pen or mouse.
  var startX = 0, startY = 0, tracking = false, dragged = false;

  deck.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    tracking = true; dragged = false;
    startX = e.clientX; startY = e.clientY;
  });

  deck.addEventListener('pointermove', function (e) {
    if (!tracking) return;
    var dx = e.clientX - startX;
    var dy = e.clientY - startY;
    if (!dragged && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy)) {
      dragged = true;
      try { deck.setPointerCapture(e.pointerId); } catch (err) {}
      deck.style.transition = 'none';
    }
    if (dragged) {
      deck.style.transform = 'translateX(' + Math.round(dx * 0.22) + 'px)';
      if (e.cancelable) { e.preventDefault(); }
    }
  });

  function endDrag(e) {
    if (!tracking) return;
    tracking = false;
    var dx = e ? e.clientX - startX : 0;
    deck.style.transition = '';
    deck.style.transform = '';
    if (dragged) {
      if (dx <= -40) { go(active + 1); }
      else if (dx >= 40) { go(active - 1); }
      setTimeout(function () { dragged = false; }, 80);
    }
  }
  deck.addEventListener('pointerup', endDrag);
  deck.addEventListener('pointercancel', endDrag);

  render();

  // Warm the front card a little before the deck reaches the screen, so the
  // reel has a head start on a slow connection.
  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        near.disconnect();
        loadPoster(active);
        var v0 = videoOf(active);
        if (v0 && !v0.classList.contains('is-ready')) {
          v0.preload = 'auto';
          if (v0.readyState === 0) { try { v0.load(); } catch (err) {} }
        }
      });
    }, { rootMargin: '700px 0px 700px 0px', threshold: 0 });
    near.observe(deck);
  }

  // Start the front card when the deck first comes into view; pause it when the
  // deck leaves the screen, so nothing plays off-screen.
  if ('IntersectionObserver' in window) {
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { play(active); }
        else { stop(active); }
      });
    }, { threshold: 0.35 });
    dio.observe(deck);
  } else {
    play(0);
  }
})();

// Hero reel: the poster shows first and the video starts just after the page
// has loaded, so it never competes with the critical files. It also pauses
// whenever it scrolls out of view, which frees the link for the reels.
(function () {
  var hero = document.querySelector('.phone-video');
  if (!hero) return;
  var src = hero.getAttribute('data-src');
  if (!src) return;
  function start() {
    if (!hero.getAttribute('src')) {
      hero.setAttribute('src', src);
      hero.preload = 'auto';
    }
    var p = hero.play();
    if (p && p.catch) { p.catch(function () {}); }
  }
  function schedule() { setTimeout(start, 1200); }
  if (document.readyState === 'complete') { schedule(); }
  else { window.addEventListener('load', schedule); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { start(); } else if (!hero.paused) { hero.pause(); }
      });
    }, { threshold: 0.25 }).observe(hero);
  }
})();

// Copy the Instagram handle.
(function () {
  var copyBtn = document.querySelector('[data-copy]');
  if (!copyBtn) return;
  copyBtn.addEventListener('click', function () {
    var text = copyBtn.getAttribute('data-copy');
    var done = function () {
      copyBtn.textContent = 'اتنسخ ✓';
      setTimeout(function () { copyBtn.textContent = 'انسخ الهاندل'; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {});
    }
  });
})();

// Editing-timeline panel: one reel playing inside a mock editing timeline, with
// a playhead and timecode driven by the video's real currentTime.
(function () {
  var panel = document.querySelector('[data-tl]');
  if (!panel) return;
  var v = panel.querySelector('video');
  var ph = panel.querySelector('[data-tl-ph]');
  var tc = panel.querySelector('[data-tl-time]');
  var snd = panel.querySelector('[data-tl-sound]');
  if (!v) return;

  var light = window.matchMedia && window.matchMedia('(max-width: 600px)').matches;
  var src = light ? (v.getAttribute('data-light') || v.getAttribute('data-src')) : v.getAttribute('data-src');

  function load() {
    if (v.getAttribute('src')) return;
    v.setAttribute('src', src);
    v.preload = 'auto';
  }

  function paint() {
    var d = v.duration || 6;
    var p = Math.min(1, (v.currentTime || 0) / d);
    if (ph) { ph.style.setProperty('--p', p.toFixed(4)); }
    if (tc) {
      var t = v.currentTime || 0;
      var mm = Math.floor(t / 60);
      var ss = Math.floor(t % 60);
      var ff = Math.floor((t % 1) * 30);
      tc.textContent = '00:' + (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss + ':' + (ff < 10 ? '0' : '') + ff;
    }
  }

  // The playhead is driven by requestAnimationFrame reading currentTime every
  // frame, not by the coarser timeupdate event, so it glides instead of
  // stepping. The loop only runs while the reel is playing and on screen.
  var raf = 0;
  function loop() { paint(); raf = requestAnimationFrame(loop); }
  function startLoop() { if (!raf) { raf = requestAnimationFrame(loop); } }
  function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } paint(); }

  v.addEventListener('playing', startLoop);
  v.addEventListener('pause', stopLoop);
  v.addEventListener('ended', stopLoop);
  v.addEventListener('loadedmetadata', paint);
  v.addEventListener('seeked', paint);

  function setSound(on) {
    v.muted = !on;
    if (snd) {
      snd.setAttribute('aria-pressed', on ? 'true' : 'false');
      snd.setAttribute('aria-label', on ? 'اقفل الصوت' : 'تشغيل الصوت');
      snd.setAttribute('title', on ? 'اقفل الصوت' : 'تشغيل الصوت');
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          load();
          var p = v.play();
          if (p && p.catch) { p.catch(function () {}); }
        } else if (!v.paused) { v.pause(); }
      });
    }, { threshold: 0.3 }).observe(v);
  } else { load(); }

  panel.addEventListener('click', function () {
    setSound(true);
    if (v.paused) { load(); var p = v.play(); if (p && p.catch) { p.catch(function () {}); } }
  });

  if (snd) {
    snd.addEventListener('click', function (e) {
      e.stopPropagation();
      setSound(v.muted);
      if (v.paused) { load(); var p = v.play(); if (p && p.catch) { p.catch(function () {}); } }
    });
  }
})();

// Reveal on scroll: sections, cards and the deck come in as they enter the
// viewport, side-by-side items cascading one after another. No libraries.
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!items.length) return;

  function showAll() {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) { showAll(); return; }

  items.forEach(function (el) {
    var group = el.parentNode;
    if (!group || !group.children) return;
    var sibs = Array.prototype.filter.call(group.children, function (c) {
      return c.classList && c.classList.contains('reveal');
    });
    var i = sibs.indexOf(el);
    if (i > 0) { el.style.setProperty('--reveal-delay', (Math.min(i, 5) % 3) * 90 + 'ms'); }
  });

  var io;
  try {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } catch (err) {
    showAll();
    return;
  }

  function sweep() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    items.forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) { el.classList.add('is-in'); io.unobserve(el); }
    });
  }
  window.addEventListener('load', sweep);
  window.addEventListener('resize', function () { clearTimeout(window.__rvT); window.__rvT = setTimeout(sweep, 250); });
})();

// Page guide: a small marker that lives in the document (not pinned to the
// screen). It waits beside the heading of the section being entered, moves
// ahead to the next heading when a new section comes in, and leaves a thin
// thread behind it showing the path already walked. No libraries, no layout
// impact, no animation loop: it only reacts to scroll and resize.
(function () {
  var guide = document.getElementById('guide');
  if (!guide) return;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (mq && mq.matches) { if (guide.parentNode) { guide.parentNode.removeChild(guide); } return; }

  var dot = document.getElementById('guide-dot');
  var svg = document.getElementById('guide-thread');
  var path = document.getElementById('guide-path');
  var grad = document.getElementById('guide-grad');
  var sections = Array.prototype.slice.call(document.querySelectorAll('main > section'));
  var anchors = [];
  var walked = [];      // indices, in the order he met the headings
  var current = -1;
  var ticking = false;

  // offsetTop/offsetLeft are used instead of getBoundingClientRect so the
  // reveal animations (which translate elements) cannot skew the anchors.
  function docPos(el) {
    var x = 0, y = 0, n = el;
    while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y };
  }

  function measure() {
    anchors = sections.map(function (sec) {
      var h = sec.querySelector('h1, h2');
      if (!h) return null;
      var p = docPos(h);
      // beside the heading's outer edge, level with its first line, so the
      // marker never sits on the words and never hides under the sticky header
      var x = Math.min(window.innerWidth - 8, Math.max(10, p.x + h.offsetWidth + 8));
      var y = Math.max(28, p.y + Math.round(h.offsetHeight / 2));
      return { x: x, y: y };
    });
    var docH = Math.max(document.documentElement.scrollHeight, window.innerHeight);
    svg.setAttribute('height', docH);
    if (grad) { grad.setAttribute('y1', 0); grad.setAttribute('y2', docH); }
  }

  function drawThread() {
    if (walked.length < 2) { path.setAttribute('d', ''); return; }
    var d = '';
    for (var i = 1; i < walked.length; i++) {
      var a = anchors[walked[i - 1]], b = anchors[walked[i]];
      if (!a || !b) continue;
      var dy = b.y - a.y;
      if (i === 1) { d += 'M' + a.x + ' ' + a.y; }
      d += ' C' + a.x + ' ' + (a.y + dy * 0.45) + ' ' + b.x + ' ' + (b.y - dy * 0.45) + ' ' + b.x + ' ' + b.y;
    }
    path.setAttribute('d', d);
  }

  function moveTo(i) {
    if (!anchors[i] || i === current) return;
    current = i;
    var seen = walked.lastIndexOf(i);
    if (seen >= 0) { walked.length = seen + 1; }
    else { walked.push(i); }
    dot.style.left = anchors[i].x + 'px';
    dot.style.top = anchors[i].y + 'px';
    drawThread();
  }

  function activeIndex() {
    var line = window.scrollY + window.innerHeight * 0.38;
    var idx = 0;
    for (var i = 0; i < anchors.length; i++) {
      if (anchors[i] && anchors[i].y <= line) { idx = i; }
    }
    return idx;
  }

  function update() {
    ticking = false;
    moveTo(activeIndex());
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  measure();
  moveTo(activeIndex());
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    measure();
    drawThread();
    current = -1;
    moveTo(activeIndex());
  });
  window.addEventListener('load', function () { measure(); drawThread(); current = -1; moveTo(activeIndex()); });

  // "شوف الشغل" sends the guide down to the work heading ahead of the scroll.
  var cta = document.querySelector('.hero-actions a[href="#work"]');
  if (cta) {
    cta.addEventListener('click', function () {
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].id === 'work') { moveTo(i); break; }
      }
    });
  }
})();
