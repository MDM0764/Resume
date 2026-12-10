(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', function () {
    var nav = document.getElementById('siteNav');
    var toggle = document.getElementById('navToggle');
    var links = document.getElementById('navLinks');

    initTheme();

    /* sticky nav background */
    var onScroll = function () {
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 20);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* mobile menu */
    if (toggle && links) {
      toggle.addEventListener('click', function () {
        var open = links.classList.toggle('open');
        toggle.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });

      links.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          links.classList.remove('open');
          toggle.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    /* reveal on scroll */
    var revealEls = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window) {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });

      revealEls.forEach(function (el) { revealObserver.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }

    /* active nav link */
    var sections = document.querySelectorAll('section[id], footer[id]');
    var anchors = links ? Array.prototype.slice.call(links.querySelectorAll('a')) : [];

    if ('IntersectionObserver' in window && sections.length) {
      var byId = {};
      anchors.forEach(function (a) {
        byId[a.getAttribute('href').slice(1)] = a;
      });

      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          anchors.forEach(function (a) { a.classList.remove('active'); });
          var active = byId[entry.target.id];
          if (active) active.classList.add('active');
        });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

      sections.forEach(function (section) { observer.observe(section); });
    }

    initBackground(reduceMotion);
    initCursorHalo(reduceMotion);
    initCardSpotlight(reduceMotion);
  });

  /* ---------- theme ---------- */

  function initTheme() {
    var toggle = document.getElementById('themeToggle');
    var meta = document.getElementById('themeColor');
    var root = document.documentElement;

    function apply(theme, persist) {
      root.setAttribute('data-theme', theme);

      if (meta) {
        meta.setAttribute('content', theme === 'light' ? '#f5f8fc' : '#080c12');
      }

      if (toggle) {
        var isLight = theme === 'light';
        toggle.setAttribute('aria-pressed', isLight ? 'true' : 'false');
        toggle.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
      }

      if (persist) {
        try { localStorage.setItem('theme', theme); } catch (e) { }
      }

      document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: theme } }));
    }

    apply(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);

    if (toggle) {
      toggle.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        apply(next, true);
      });
    }
  }

  /* ---------- interactive particle background ---------- */

  function initBackground(reduceMotion) {
    var canvas = document.getElementById('bgCanvas');
    if (!canvas) return;

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0;
    var height = 0;
    var particles = [];
    var frameId = null;
    var pointer = { x: -9999, y: -9999 };
    var colors = getPalette();

    function getPalette() {
      var light = document.documentElement.getAttribute('data-theme') === 'light';

      if (light) {
        return {
          auroraA: ['rgba(2, 132, 199, 0.07)', 'rgba(2, 132, 199, 0.025)', 'rgba(2, 132, 199, 0)'],
          auroraB: ['rgba(99, 102, 241, 0.05)', 'rgba(99, 102, 241, 0)'],
          dot: 'rgba(2, 132, 199, 0.4)',
          line: '2, 132, 199',
          lineAlpha: 0.16,
          cursorAlpha: 0.3,
          halo: ['rgba(2, 132, 199, 0.06)', 'rgba(2, 132, 199, 0)']
        };
      }

      return {
        auroraA: ['rgba(56, 189, 248, 0.09)', 'rgba(56, 189, 248, 0.03)', 'rgba(56, 189, 248, 0)'],
        auroraB: ['rgba(129, 140, 248, 0.07)', 'rgba(129, 140, 248, 0)'],
        dot: 'rgba(125, 211, 252, 0.45)',
        line: '56, 189, 248',
        lineAlpha: 0.15,
        cursorAlpha: 0.35,
        halo: ['rgba(56, 189, 248, 0.09)', 'rgba(56, 189, 248, 0)']
      };
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.min(90, Math.max(26, Math.round((width * height) / 24000)));
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: Math.random() * 1.5 + 0.6
        });
      }
    }

    function draw(time) {
      ctx.clearRect(0, 0, width, height);

      /* ambient aurora */
      var ax = width * (0.24 + Math.sin(time * 0.00013) * 0.07);
      var ay = height * (0.22 + Math.cos(time * 0.00011) * 0.06);
      var glow = ctx.createRadialGradient(ax, ay, 0, ax, ay, Math.max(width, height) * 0.55);
      glow.addColorStop(0, colors.auroraA[0]);
      glow.addColorStop(0.5, colors.auroraA[1]);
      glow.addColorStop(1, colors.auroraA[2]);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      var bx = width * (0.78 + Math.cos(time * 0.00009) * 0.06);
      var by = height * (0.74 + Math.sin(time * 0.00012) * 0.06);
      var glow2 = ctx.createRadialGradient(bx, by, 0, bx, by, Math.max(width, height) * 0.5);
      glow2.addColorStop(0, colors.auroraB[0]);
      glow2.addColorStop(1, colors.auroraB[1]);
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, width, height);

      /* particles */
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -20) p.x = width + 20;
        else if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        else if (p.y > height + 20) p.y = -20;

        var dx = p.x - pointer.x;
        var dy = p.y - pointer.y;
        var dist2 = dx * dx + dy * dy;
        if (dist2 < 28900 && dist2 > 0.01) {
          var dist = Math.sqrt(dist2);
          p.x += (dx / dist) * 0.32;
          p.y += (dy / dist) * 0.32;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = colors.dot;
        ctx.fill();
      }

      /* links between nearby particles */
      for (var a = 0; a < particles.length; a++) {
        for (var b = a + 1; b < particles.length; b++) {
          var pa = particles[a];
          var pb = particles[b];
          var lx = pa.x - pb.x;
          var ly = pa.y - pb.y;
          var ldist2 = lx * lx + ly * ly;
          if (ldist2 < 12100) {
            var alpha = (1 - Math.sqrt(ldist2) / 110) * colors.lineAlpha;
            ctx.strokeStyle = 'rgba(' + colors.line + ', ' + alpha.toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.stroke();
          }
        }
      }

      /* links to the cursor + soft glow */
      if (pointer.x > -9998) {
        for (var k = 0; k < particles.length; k++) {
          var q = particles[k];
          var qx = q.x - pointer.x;
          var qy = q.y - pointer.y;
          var qdist2 = qx * qx + qy * qy;
          if (qdist2 < 32400) {
            var qalpha = (1 - Math.sqrt(qdist2) / 180) * colors.cursorAlpha;
            ctx.strokeStyle = 'rgba(' + colors.line + ', ' + qalpha.toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(q.x, q.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }

        var halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 170);
        halo.addColorStop(0, colors.halo[0]);
        halo.addColorStop(1, colors.halo[1]);
        ctx.fillStyle = halo;
        ctx.fillRect(pointer.x - 170, pointer.y - 170, 340, 340);
      }
    }

    function loop(time) {
      draw(time);
      frameId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (frameId === null && !reduceMotion) {
        frameId = window.requestAnimationFrame(loop);
      }
    }

    function stop() {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
    }

    window.addEventListener('resize', function () {
      resize();
      if (reduceMotion) draw(0);
    }, { passive: true });

    window.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      pointer.x = -9999;
      pointer.y = -9999;
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });

    document.addEventListener('themechange', function () {
      colors = getPalette();
      if (reduceMotion) draw(0);
    });

    resize();
    if (reduceMotion) {
      draw(0);
    } else {
      start();
    }
  }

  /* ---------- cursor halo ---------- */

  function initCursorHalo(reduceMotion) {
    var halo = document.getElementById('cursorHalo');
    if (!halo || reduceMotion) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    var currentX = window.innerWidth / 2;
    var currentY = window.innerHeight / 2;
    var targetX = currentX;
    var targetY = currentY;
    var frameId = null;
    var active = false;

    function render() {
      currentX += (targetX - currentX) * 0.16;
      currentY += (targetY - currentY) * 0.16;

      halo.style.transform = 'translate3d(' + currentX.toFixed(2) + 'px,' + currentY.toFixed(2) + 'px,0) translate(-50%,-50%)';

      if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
        frameId = window.requestAnimationFrame(render);
      } else {
        frameId = null;
      }
    }

    document.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      targetX = event.clientX;
      targetY = event.clientY;

      if (!active) {
        active = true;
        halo.classList.add('active');
      }

      if (frameId === null) frameId = window.requestAnimationFrame(render);
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      active = false;
      halo.classList.remove('active');
    });
  }

  /* ---------- card spotlight ---------- */

  function initCardSpotlight(reduceMotion) {
    if (reduceMotion) return;

    document.querySelectorAll('.panel').forEach(function (card) {
      card.addEventListener('pointermove', function (event) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', (event.clientX - rect.left) + 'px');
        card.style.setProperty('--my', (event.clientY - rect.top) + 'px');
      }, { passive: true });
    });
  }
})();
