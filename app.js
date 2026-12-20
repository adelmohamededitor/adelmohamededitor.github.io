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
