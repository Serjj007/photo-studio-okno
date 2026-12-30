/* ==========================================================================
   Новогодний снег: лёгкие снежинки на canvas поверх страницы.
   Не перехватывает клики, уважает prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var canvas = document.getElementById("ny-snow");
  if (!canvas) {
    return;
  }

  var ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    canvas.style.display = "none";
    return;
  }

  var flakes = [];
  var width = 0;
  var height = 0;
  var lastTime = 0;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeFlake(initial) {
    var depth = Math.random();
    return {
      x: rand(-10, width + 10),
      y: initial ? rand(-10, height) : rand(-24, -6),
      radius: 1 + depth * 2.6,
      speed: 0.35 + depth * 1.05,
      drift: rand(-0.32, 0.32),
      sway: rand(0.25, 0.85),
      phase: rand(0, Math.PI * 2),
      alpha: 0.42 + depth * 0.52
    };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var target = Math.round(Math.min(105, Math.max(36, (width * height) / 17000)));

    while (flakes.length < target) {
      flakes.push(makeFlake(true));
    }

    if (flakes.length > target) {
      flakes.length = target;
    }
  }

  function tick(now) {
    var delta = lastTime ? Math.min(2.2, (now - lastTime) / 16.67) : 1;
    lastTime = now;

    ctx.clearRect(0, 0, width, height);
    ctx.shadowColor = "rgba(84, 130, 190, 0.55)";
    ctx.shadowBlur = 4;

    var t = now * 0.001;

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];

      f.y += f.speed * delta;
      f.x += (f.drift + Math.sin(t * f.sway + f.phase) * 0.38) * delta;

      if (f.y > height + 10) {
        f.y = -10;
        f.x = rand(-10, width + 10);
      }

      if (f.x < -14) {
        f.x = width + 12;
      } else if (f.x > width + 14) {
        f.x = -12;
      }

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, " + f.alpha.toFixed(3) + ")";
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    window.requestAnimationFrame(tick);
  }

  resize();

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 150);
  });

  window.requestAnimationFrame(tick);
})();
