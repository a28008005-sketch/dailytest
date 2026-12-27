/* 고래 학습패드 공용 — 보카·스피킹·카드 앱의 <head> 에서 맨 먼저 부른다.
 *
 * 학원 태블릿은 여러 아이가 함께 쓴다. 학습패드(pad/)에서 한 번이라도 들어온 기기(pad.device)에서만 동작하고,
 * 집에서 쓰는 휴대폰에는 아무 영향이 없다.
 *  1) 새로 연 앱에 앞 아이의 로그인이 남아 있으면 지운다 (학습패드를 거쳐 온 경우는 그대로)
 *  2) 왼쪽 아래 🏠 로 학습패드로 돌아간다 (문제를 푸는 중에는 한 번 더 눌러야 나간다)
 *  3) 10분 동안 아무도 만지지 않으면 로그아웃하고 학습패드 첫 화면으로 간다
 */
(function () {
  var KEYS = ['speak.me', 'tutor.me', 'sbs.me', 'phs.me', 'swv.code', 'swv.profile', 'swv.students'];
  var IDLE = 10 * 60 * 1000;
  function L(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
  function S(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function clearKid() { KEYS.forEach(function (k) { L(k, null); }); S('pad.me', null); S('sv.hand', null); }
  window.WhalePad = { clear: clearKid, on: function () { return L('pad.device') === '1'; } };
  if (/\/pad\//.test(location.pathname) || L('pad.device') !== '1') return;

  var fromPad = !!S('pad.me');
  if (!fromPad && !S('pad.sess')) clearKid();
  S('pad.sess', '1');

  var HOME = '../pad/';
  function recording() { // 녹음·녹화 중에는 단추를 숨기고 자동으로 나가지도 않는다
    try { if (window.Rec && (Rec.on || Rec.starting)) return true; } catch (e) {}
    try { if (window.REC && REC.on) return true; } catch (e) {}
    var pl = document.getElementById('play'); return !!(pl && document.getElementById('stage') && !pl.hidden);
  }
  function busy() {
    var v = document.documentElement.getAttribute('data-view'); if (v && v !== 'home') return true; // 보카
    return ['vRead', 'vTalk'].some(function (id) { var e = document.getElementById(id); return e && !e.hidden; }); // 스피킹
  }
  function leave(out) { if (out) clearKid(); location.href = HOME; }

  document.documentElement.setAttribute('data-pad', '1');
  var st = document.createElement('style');
  st.textContent = '#padHome{position:fixed;left:calc(10px + env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));z-index:950;min-width:52px;height:52px;padding:0 15px;border:0;border-radius:26px;' +
    'background:#003C70;color:#fff;font:700 17px/1 system-ui,sans-serif;box-shadow:0 5px 14px rgba(0,30,70,.4);cursor:pointer;opacity:.92}' +
    '#padHome[data-ask]{background:#e0402f}#padHome[hidden]{display:none}' +
    'html[data-pad] #whale-switch,html[data-pad] #whale-install{display:none!important}';
  document.head.appendChild(st);
  var last = Date.now();
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (n) { addEventListener(n, function () { last = Date.now(); }, { capture: true, passive: true }); });

  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('button'), t = 0;
    b.id = 'padHome'; b.type = 'button'; b.setAttribute('aria-label', '학습패드로 돌아가기'); b.textContent = '🏠';
    function calm() { clearTimeout(t); b.removeAttribute('data-ask'); b.textContent = '🏠'; }
    b.onclick = function () {
      if (!busy() || b.hasAttribute('data-ask')) { leave(false); return; }
      b.setAttribute('data-ask', '1'); b.textContent = '🏠 그만하고 나갈까요? 한 번 더 누르기'; t = setTimeout(calm, 3500);
    };
    document.body.appendChild(b);
    function check() {
      var r = recording(); b.hidden = r;
      if (r) { last = Date.now(); return; }
      if (Date.now() - last > IDLE) leave(true);
    }
    setInterval(check, 500);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  });
})();
