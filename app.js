// Reels: play on hover (desktop) or tap (phone). Only one plays at a time.
(function () {
  var reels = Array.prototype.slice.call(document.querySelectorAll('[data-reel]'));

  function stop(reel) {
    var v = reel.querySelector('video');
    reel.classList.remove('playing');
    if (v) { v.pause(); }
  }

  function play(reel) {
    var v = reel.querySelector('video');
    if (!v) return;
    reels.forEach(function (r) { if (r !== reel) stop(r); });
    var p = v.play();
    if (p && p.catch) { p.catch(function () {}); }
    reel.classList.add('playing');
  }

  reels.forEach(function (reel) {
    var btn = reel.querySelector('.play');
    if (btn) {
      btn.addEventListener('click', function () {
        if (reel.classList.contains('playing')) { stop(reel); } else { play(reel); }
      });
    }
    reel.querySelector('video').addEventListener('click', function () {
      if (reel.classList.contains('playing')) { stop(reel); } else { play(reel); }
    });
    if (window.matchMedia('(hover:hover)').matches) {
      reel.addEventListener('mouseenter', function () { play(reel); });
      reel.addEventListener('mouseleave', function () { stop(reel); });
    }
  });

  // Pause everything that scrolls out of view.
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) {
          var r = e.target.closest('[data-reel]');
          if (r) stop(r);
        }
      });
    }, { threshold: 0.15 });
    reels.forEach(function (r) { io.observe(r); });
  }

  // Copy the Instagram handle.
  var copyBtn = document.querySelector('[data-copy]');
  if (copyBtn) {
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
  }

})();

// Reveal on scroll: sections, cards and the six reels come in as they enter the
// viewport, side-by-side items cascading one after another. No libraries.
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!items.length) return;

  function showAll() {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) { showAll(); return; }

  // Stagger neighbours inside the same grid so they arrive one by one.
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

  // Safety net: if anything on screen has not been revealed by the time the page
  // has loaded (or a late layout change moved it), show it rather than leave it blank.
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
