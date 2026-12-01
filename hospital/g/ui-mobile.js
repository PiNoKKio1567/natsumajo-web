/* Hospital Seduction — 移动端适配与虚拟按键
   按键走 Unity WebGL 的 emscripten keydown/keyup 通道（已实测 document 派发有效）。
   映射取自游戏 Controls.inputactions：
     move      ← →        (ArrowLeft / ArrowRight)
     MoveScreen ↑ ↓       (ArrowUp / ArrowDown)
     interact  Enter      flash light F      use item Space
     Check Tab            map R             escape Esc
*/
(function () {
  'use strict';

  var KEYS = {
    u:   { code: 'ArrowUp',    key: 'ArrowUp',    vk: 38 },
    d:   { code: 'ArrowDown',  key: 'ArrowDown',  vk: 40 },
    l:   { code: 'ArrowLeft',  key: 'ArrowLeft',  vk: 37 },
    r:   { code: 'ArrowRight', key: 'ArrowRight', vk: 39 },
    a:   { code: 'Enter',      key: 'Enter',      vk: 13 },
    b:   { code: 'Escape',     key: 'Escape',     vk: 27 },
    f:   { code: 'KeyF',       key: 'f',          vk: 70 },
    sp:  { code: 'Space',      key: ' ',          vk: 32 },
    tab: { code: 'Tab',        key: 'Tab',        vk: 9  },
    map: { code: 'KeyR',       key: 'r',          vk: 82 }
  };

  function fire(type, k) {
    var e = new KeyboardEvent(type, { code: k.code, key: k.key, bubbles: true, cancelable: true });
    try {
      Object.defineProperty(e, 'keyCode', { get: function () { return k.vk; } });
      Object.defineProperty(e, 'which',   { get: function () { return k.vk; } });
    } catch (_) {}
    // Unity 的 emscripten 键盘监听挂在 canvas 上；bubbles:true 会一路冒到 document/window
    var t = document.getElementById('unity-canvas') || document.body || document;
    t.dispatchEvent(e);
  }

  var isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 ||
                /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

  function fitCanvas() {
    var c = document.getElementById('unity-canvas');
    if (!c) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    // 8:5，留一点边
    var s = Math.min(vw / 960, vh / 600);
    c.style.width  = Math.round(960 * s) + 'px';
    c.style.height = Math.round(600 * s) + 'px';
    // 兼容 Unity 模板里写死的 960px
    c.setAttribute('width', 960);
    c.setAttribute('height', 600);
  }

  function buildOverlay() {
    if (document.getElementById('vc')) return;
    var vc = document.createElement('div');
    vc.id = 'vc';
    vc.innerHTML =
      '<div class="pad">' +
        '<div class="btn u" data-k="u">▲</div>' +
        '<div class="btn l" data-k="l">◀</div>' +
        '<div class="btn r" data-k="r">▶</div>' +
        '<div class="btn d" data-k="d">▼</div>' +
      '</div>' +
      '<div class="keys">' +
        '<div class="btn round a" data-k="a">A</div>' +
        '<div class="btn round b" data-k="b">B</div>' +
        '<div class="btn round f" data-k="f">灯</div>' +
        '<div class="btn round sp" data-k="sp">物</div>' +
        '<div class="btn round tab" data-k="tab">查</div>' +
        '<div class="btn round map" data-k="map">图</div>' +
      '</div>' +
      '<div class="top">' +
        '<div class="btn round" id="vc-fs">⛶</div>' +
        '<div class="btn round" id="vc-hide">✕</div>' +
      '</div>';
    document.body.appendChild(vc);

    vc.querySelectorAll('[data-k]').forEach(function (el) {
      var k = KEYS[el.getAttribute('data-k')];
      var held = false;
      function down(ev) {
        ev.preventDefault();
        if (held) return;
        held = true;
        el.classList.add('down');
        fire('keydown', k);
      }
      function up(ev) {
        if (ev) ev.preventDefault();
        if (!held) return;
        held = false;
        el.classList.remove('down');
        fire('keyup', k);
      }
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });

    document.getElementById('vc-hide').addEventListener('click', function () {
      vc.classList.remove('on');
    });
    document.getElementById('vc-fs').addEventListener('click', function () {
      var t = document.documentElement;
      if (!document.fullscreenElement) {
        (t.requestFullscreen || t.webkitRequestFullscreen || function () {}).call(t);
      } else {
        (document.exitFullscreen || document.webkitExitFullscreen || function () {}).call(document);
      }
    });
  }

  function checkOrientation() {
    var rot = document.getElementById('rot');
    if (!rot) return;
    var portrait = window.innerHeight > window.innerWidth;
    rot.classList.toggle('on', isTouch && portrait);
  }

  function boot() {
    buildOverlay();
    fitCanvas();
    checkOrientation();
    if (isTouch) document.getElementById('vc').classList.add('on');
    window.addEventListener('resize', function () { fitCanvas(); checkOrientation(); });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { fitCanvas(); checkOrientation(); }, 300);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
