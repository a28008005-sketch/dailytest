"""데일리 듣기 두 화면(index.html, test/index.html)의 재생 부분을 바꾼다. (2026-12-25 한 번 실행)"""
import sys
CSS = '''
/* ── 속도 고르기 ─────────────────────────────────── */
.speeds {
  display: flex;
  margin: 10px 0 0;
  border: 1px solid var(--line);
  border-radius: 999px;
  overflow: hidden;
  background: var(--card);
}
.speeds button {
  flex: 1;
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.speeds button + button { border-left: 1px solid var(--line); }
.speeds button[aria-pressed="true"] { background: var(--orange); color: var(--on-accent); }
.speeds button:focus-visible { outline: 2px solid var(--rust); outline-offset: -3px; }
.dock-stop.dock-speed { white-space: nowrap; color: var(--rust); }
</style>

<div class="wrap">
'''
SPEEDS_HTML = '''    </button>
    <div class="speeds" id="speeds" role="group" aria-label="듣기 속도"></div>
    <p class="tracker-note" id="trackerNote">'''
JS = r'''// ── 음원 ────────────────────────────────────────
  // 단어·문장마다 음원이 하나씩 있습니다 (미국 남성 목소리, listen/ 폴더).
  // 한 줄 듣기와 전체 듣기가 같은 음원을 씁니다. 만드는 법: _src/listen/README.md
  var CLIP_BASE = "@@BASE@@";

  function clipId(str) {
    var a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return ("0000000" + (b >>> 0).toString(16)).slice(-8) + ("0000000" + (a >>> 0).toString(16)).slice(-8);
  }
  function clipUrl(i) { return CLIP_BASE + clipId(day.items[i][0]) + ".mp3"; }

  // 오늘 것을 미리 받아 두어 다음 줄로 넘어갈 때 끊기지 않게 합니다.
  var ready = {};
  (function preload(i) {
    if (i >= day.items.length || !window.fetch || !window.URL) return;
    fetch(clipUrl(i)).then(function (r) { return r.ok ? r.blob() : null; })
      .then(function (b) { if (b) ready[i] = URL.createObjectURL(b); })
      .catch(function () {})
      .then(function () { preload(i + 1); });
  })(0);

  // ── 속도 ────────────────────────────────────────
  // [빠르기, 이름, 줄 사이 쉬는 시간(ms)]
  var SPEEDS = [[0.75, "천천히", 1500], [1, "보통", 1000], [1.2, "빠르게", 600]];
  var speedIx = 1;
  try {
    var sv = parseInt(localStorage.getItem("whale-listen-speed"), 10);
    if (sv >= 0 && sv < SPEEDS.length) speedIx = sv;
  } catch (e) {}

  var player = new Audio();
  player.preload = "auto";
  // 재생 중에도 바로 바뀝니다. 새 음원을 넣을 때 1배로 돌아가지 않도록 기본값도 함께 바꿉니다.
  function applySpeed() {
    var r = SPEEDS[speedIx][0];
    player.preservesPitch = player.webkitPreservesPitch = player.mozPreservesPitch = true;
    player.defaultPlaybackRate = r;
    player.playbackRate = r;
  }
  player.addEventListener("loadedmetadata", applySpeed);
  player.addEventListener("playing", applySpeed);

  var speedBtns = SPEEDS.map(function (s, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = s[1];
    b.addEventListener("click", function () { setSpeed(i); });
    $("speeds").appendChild(b);
    return b;
  });
  function setSpeed(i) {
    speedIx = i;
    try { localStorage.setItem("whale-listen-speed", String(i)); } catch (e) {}
    speedBtns.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    $("dockSpeed").textContent = SPEEDS[i][1];
    applySpeed();
  }
  setSpeed(speedIx);
  $("dockSpeed").addEventListener("click", function () { setSpeed((speedIx + 1) % SPEEDS.length); });

  // ── 재생 ────────────────────────────────────────
  var playing = false;   // 전체 듣기가 도는 중인지
  var cursor = -1;
  var soloIx = -1;       // 한 줄만 눌러 듣는 중인 줄
  var turn = 0;          // 멈추거나 다른 줄로 가면 올라갑니다. 지난 재생의 뒤늦은 신호를 거릅니다.
  var timer = 0;
  var synth = window.speechSynthesis;

  function markRow(i) {
    rows.forEach(function (r, k) { r.classList.toggle("speaking", k === i); });
    if (i >= 0) {
      $("dockNow").textContent = day.items[i][0];
      rows[i].scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }
  function dock(up) { $("dock").classList.toggle("up", up); }

  function playLine(i, onEnd) {
    var my = ++turn, over = false;
    function finish() { if (over || my !== turn) return; over = true; onEnd(); }
    function fallback() { if (over || my !== turn) return; over = true; deviceVoice(i, my, onEnd); }
    player.onended = finish;
    player.onerror = fallback;
    player.src = ready[i] || clipUrl(i);
    applySpeed();
    var p = player.play();
    if (p && p.catch) p.catch(fallback);
  }

  // 음원을 못 받았을 때만(인터넷 끊김 등) 기기에 든 미국 남성 음성으로 대신 읽습니다.
  function deviceVoice(i, my, onEnd) {
    if (!synth || !window.SpeechSynthesisUtterance) {
      stop();
      $("voiceWarn").hidden = false;
      $("voiceWarn").textContent = "소리를 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.";
      return;
    }
    var us = synth.getVoices().filter(function (v) { return /^en[-_]us/i.test(v.lang || ""); });
    var u = new SpeechSynthesisUtterance(day.items[i][0]);
    u.lang = "en-US";
    u.voice = us.filter(function (v) { return /\b(guy|andrew|brian|christopher|eric|roger|david|mark|alex|aaron|evan|nathan|tom|fred)\b/i.test(v.name); })[0] || us[0] || null;
    u.rate = SPEEDS[speedIx][0] * 0.85;
    u.onend = u.onerror = function () { if (my === turn) onEnd(); };
    synth.speak(u);
  }

  function stop() {
    playing = false;
    cursor = -1;
    soloIx = -1;
    turn++;
    clearTimeout(timer);
    player.pause();
    if (synth) synth.cancel();
    markRow(-1);
    dock(false);
    $("playAllLabel").textContent = "전체 듣기";
  }

  function speakOne(i) {
    // 읽고 있던 줄을 다시 누르면 멈춥니다.
    var again = !playing && soloIx === i;
    stop();
    if (again) return;
    soloIx = i;
    markRow(i);
    dock(true);
    playLine(i, stop);
  }

  function step() {
    if (!playing) return;
    cursor++;
    if (cursor >= day.items.length) {
      var was = count;
      stop();
      if (was < 10) setCount(was + 1);
      return;
    }
    markRow(cursor);
    playLine(cursor, function () {
      // 듣고 따라 읽을 틈을 둡니다.
      timer = setTimeout(step, SPEEDS[speedIx][2]);
    });
  }

  function playAll() {
    if (playing) { stop(); return; }
    stop();
    playing = true;
    dock(true);
    $("playAllLabel").textContent = "그만 듣기";
    step();
  }

  $("playAll").addEventListener("click", playAll);'''

def once(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:60])
    return s.replace(a, b)

for path, base in (('index.html', 'listen/'), ('test/index.html', '../listen/')):
    s = open(path, encoding='utf-8').read()
    s = once(s, '</style>\n\n<div class="wrap">\n', CSS.lstrip('\n'))
    s = once(s, '    </button>\n    <p class="tracker-note" id="trackerNote">', SPEEDS_HTML)
    s = once(s, '    <button class="chip" id="speedBtn" type="button" aria-pressed="false">보통 속도</button>\n', '')
    s = once(s, '    <select class="chip" id="voiceSel" aria-label="원어민 음성 고르기"></select>\n', '')
    s = once(s, '    <button class="dock-stop" id="dockStop"', '    <button class="dock-stop dock-speed" id="dockSpeed" type="button" aria-label="속도 바꾸기"></button>\n    <button class="dock-stop" id="dockStop"')
    a = s.index('// ── 원어민 음성 고르기'); e = '$("playAll").addEventListener("click", playAll);'
    b = s.index(e) + len(e)
    s = s[:a] + JS.replace('@@BASE@@', base) + s[b:]
    i = s.index('  // 학원 서버에 올릴 때만 채워집니다.'); j = s.index('\n', s.index('var AUDIO_BASE')) + 1
    s = s[:i] + s[j:]
    open(path, 'w', encoding='utf-8').write(s)
    print(path, 'ok')
