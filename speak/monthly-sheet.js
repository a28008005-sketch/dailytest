/* 웨일리 스피킹 월간 성취 보고서 (Monthly Speaking Progress Report)
 * 선생님 인쇄 화면(monthly.html)과 부모님 카톡 링크 화면(month.html)이 같은 양식을 쓴다.
 * MonthlySheet.render(student, 'YYYY-MM', { memoEditable }) → HTML 문자열 */
(function () {
  'use strict';
  var DIMS = [
    ['pron', 'Pronunciation', '발음', '단어와 소리를 정확하게 내는 정도'],
    ['accuracy', 'Accuracy', '정확도', '음소 하나하나가 원어민 기준에 맞는 정도'],
    ['fluency', 'Fluency', '유창성', '끊기지 않고 자연스러운 속도로 읽는 정도'],
    ['completeness', 'Completeness', '완성도', '빠뜨리는 단어 없이 끝까지 읽는 정도'],
    ['prosody', 'Prosody', '운율', '강세·억양·리듬을 살려 읽는 정도']
  ];
  var LEVELS = [
    [90, 4, 'Advanced', '매우 우수'],
    [80, 3, 'Proficient', '우수'],
    [65, 2, 'Developing', '발전 중'],
    [0, 1, 'Beginning', '기초 다지기']
  ];
  var TIPS = {
    'θ': ['혀끝을 이 사이에 살짝 물고 바람만', 'think'], 'ð': ['혀끝을 이 사이에 물고 목을 울려요', 'this'], 'f': ['윗니를 아랫입술에 대고 바람', 'fish'],
    'v': ['윗니를 아랫입술에 대고 목을 울려요', 'very'], 'ɹ': ['혀끝이 입천장에 닿지 않게 말아요', 'red'], 'l': ['혀끝을 윗니 뒤에 꼭 붙여요', 'like'],
    'z': ['“ㅈ”이 아니라 “즈~” 떨리게', 'zoo'], 'ʒ': ['입술을 내밀고 부드럽게 “쥐”', 'television'], 'ʃ': ['입술을 내밀고 “쉬”', 'she'],
    'tʃ': ['입술을 내밀고 짧게 “취”', 'chair'], 'dʒ': ['입술을 내밀고 짧게 “쥐”', 'jump'], 'æ': ['입을 옆·아래로 크게 “애”', 'cat'],
    'ɪ': ['힘을 빼고 짧게 “이”', 'sit'], 'i': ['입꼬리를 올리고 길게 “이-”', 'see'], 'ʊ': ['입술을 둥글게 짧게 “우”', 'book'], 'u': ['입술을 모아 길게 “우-”', 'blue'],
    'ə': ['힘을 빼고 아주 짧게 “어”', 'about'], 'ʌ': ['짧고 힘 있게 “어”', 'cup'], 'ɑ': ['입을 크게 “아”', 'hot'], 'ɔ': ['입술을 둥글게 “오”', 'dog'],
    'ŋ': ['혀 뒤쪽을 올리고 코로 “응”', 'sing'], 'w': ['입술을 동그랗게 모았다 펴요', 'water'], 'j': ['“이”를 짧게 붙여요', 'yes'], 'h': ['목에서 바람만', 'hat'],
    'p': ['입술을 붙였다 터뜨려요', 'pen'], 'b': ['입술을 붙였다 목을 울려요', 'bag'], 't': ['혀끝을 윗니 뒤에 댔다 떼요', 'top'], 'd': ['혀끝을 댔다 떼며 목을 울려요', 'dog'],
    'k': ['혀 뒤쪽으로 막았다 터뜨려요', 'cat'], 'ɡ': ['혀 뒤쪽으로 막았다 목을 울려요', 'go'], 's': ['이를 모으고 바람', 'sun'], 'm': ['입술을 닫고 코로', 'mom'],
    'n': ['혀끝을 윗니 뒤에 대고 코로', 'no'], 'eɪ': ['“에이”를 이어서', 'cake'], 'aɪ': ['“아이”를 이어서', 'like'], 'oʊ': ['“오우”를 이어서', 'go'],
    'aʊ': ['“아우”를 이어서', 'now'], 'ɔɪ': ['“오이”를 이어서', 'boy'], 'ɝ': ['혀를 말고 “얼”', 'bird'], 'ɚ': ['혀를 살짝 말고 약하게 “얼”', 'teacher'], 'ɛ': ['입을 살짝 벌려 “에”', 'bed']
  };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function r0(v) { return num(v) ? String(Math.round(v)) : '–'; }
  function lv(v) { if (!num(v)) return null; for (var i = 0; i < LEVELS.length; i++) if (v >= LEVELS[i][0]) return LEVELS[i]; return LEVELS[3]; }
  function delta(a, p) {
    if (!num(a) || !num(p)) return '<span class="ms-dl">–</span>';
    var v = Math.round(a - p);
    return v > 0 ? '<span class="ms-dl up">+' + v + '</span>' : v < 0 ? '<span class="ms-dl dn">−' + (-v) + '</span>' : '<span class="ms-dl">±0</span>';
  }
  function dots(v) {
    var L = lv(v); if (!L) return '<span class="ms-muted">–</span>';
    var h = ''; for (var i = 1; i <= 4; i++) h += '<i class="' + (i <= L[1] ? 'on' : '') + '"></i>';
    return '<span class="ms-dots">' + h + '</span><span class="ms-lvn">' + L[2] + '</span>';
  }
  function crest() {
    return '<svg class="ms-crest" viewBox="0 0 64 74" aria-hidden="true">' +
      '<path d="M32 2 L60 10 V36 C60 54 47 66 32 72 C17 66 4 54 4 36 V10 Z" fill="#14284b" stroke="#b8943f" stroke-width="3"/>' +
      '<path d="M32 9 L53 15 V36 C53 50 44 59 32 64 C20 59 11 50 11 36 V15 Z" fill="none" stroke="#b8943f" stroke-width="1"/>' +
      '<path d="M18 38 C18 29 25 24 33 24 C42 24 47 30 47 37 C47 43 42 47 35 47 L27 47 C24 47 22 49 21 52 C20 47 18 44 18 38 Z" fill="#f4efe2"/>' +
      '<path d="M47 33 C50 29 53 28 56 29 C54 31 53 33 51 35 Z" fill="#f4efe2"/>' +
      '<circle cx="27" cy="34" r="1.8" fill="#14284b"/>' +
      '<path d="M30 21 C29 17 27 15 25 14 M30 21 C31 17 33 15 35 15" stroke="#f4efe2" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '<text x="32" y="60" text-anchor="middle" font-family="Cormorant Garamond,serif" font-size="7" font-weight="700" fill="#b8943f" letter-spacing="1">EST.</text></svg>';
  }
  function trend(s) {
    var pts = (s.dates || []).filter(function (d) { return num(d.total); });
    if (pts.length < 2) return '<div class="ms-empty">점수 기록이 2번 이상 쌓이면 그래프가 나와요</div>';
    var W = 340, H = 104, L = 26, R = 8, T = 10, B = 20, n = pts.length;
    var x = function (k) { return L + (W - L - R) * k / (n - 1); }, y = function (v) { return T + (H - T - B) * (1 - (Math.max(40, Math.min(100, v)) - 40) / 60); };
    var grid = [40, 60, 80, 100].map(function (v) {
      return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + (v === 80 ? '#cdb57a' : '#e7e2d6') + '" stroke-dasharray="' + (v === 80 ? '3 3' : '0') + '"/>' +
        '<text x="' + (L - 5) + '" y="' + (y(v) + 3) + '" font-size="8.5" fill="#8a8578" text-anchor="end">' + v + '</text>';
    }).join('');
    var line = pts.map(function (p, k) { return (k ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(p.total).toFixed(1); }).join(' ');
    var area = line + ' L' + x(n - 1).toFixed(1) + ' ' + (H - B) + ' L' + x(0).toFixed(1) + ' ' + (H - B) + ' Z';
    var ds = pts.map(function (p, k) { return '<circle cx="' + x(k).toFixed(1) + '" cy="' + y(p.total).toFixed(1) + '" r="2.6" fill="#fff" stroke="#14284b" stroke-width="1.6"/>'; }).join('');
    var lab = [0, n - 1].map(function (k) { return '<text x="' + x(k) + '" y="' + (H - 5) + '" font-size="8.5" fill="#8a8578" text-anchor="' + (k ? 'end' : 'start') + '">' + pts[k].date.slice(5).replace('-', '/') + '</text>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="ms-trend">' + grid +
      '<path d="' + area + '" fill="rgba(20,40,75,.07)"/><path d="' + line + '" fill="none" stroke="#14284b" stroke-width="1.8" stroke-linejoin="round"/>' + ds + lab +
      '<text x="' + (L + 3) + '" y="' + (y(80) - 3) + '" font-size="7.5" fill="#a88a3d">Proficient 80</text></svg>';
  }
  function calendar(s, month) {
    var y = +month.slice(0, 4), m = +month.slice(5, 7), first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var sc = {}; (s.dates || []).forEach(function (d) { sc[d.date] = d.total; });
    var done = {}; (s.practiced || []).forEach(function (d) { done[d] = 1; });
    var h = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(function (d) { return '<b>' + d + '</b>'; }).join('');
    for (var i = 0; i < first; i++) h += '<span></span>';
    for (var dd = 1; dd <= days; dd++) {
      var key = month + '-' + String(dd).padStart(2, '0'), v = sc[key], c = '';
      if (num(v)) c = v >= 90 ? 'l4' : v >= 80 ? 'l3' : v >= 65 ? 'l2' : 'l1'; else if (done[key]) c = 'l2';
      h += '<span class="' + c + '">' + dd + '</span>';
    }
    return '<div class="ms-cal">' + h + '</div><div class="ms-calkey"><span class="l1"></span><span class="l2"></span><span class="l3"></span><span class="l4"></span> 진할수록 높은 점수 · 빈칸은 쉰 날</div>';
  }
  function summary(s) {
    var a = s.avg || {}, p = s.prevAvg || {}, t = [];
    var dims = DIMS.filter(function (d) { return num(a[d[0]]); });
    t.push('이번 달 <b>' + s.days + '일</b> 동안 <b>' + s.sessions + '번</b> 말하기 연습을 했어요' + (s.free ? '(자유 학습 ' + s.free + '번 포함)' : '') + '.');
    if (!dims.length) { t.push('점수가 기록된 연습은 없었고, 녹음은 선생님이 직접 들어 확인했어요.'); return t.join(' '); }
    var best = dims.slice().sort(function (x, y) { return a[y[0]] - a[x[0]]; })[0], worst = dims.slice().sort(function (x, y) { return a[x[0]] - a[y[0]]; })[0];
    if (num(a.total)) {
      var diff = num(p.total) ? Math.round(a.total - p.total) : null;
      t.push('종합 점수는 <b>' + r0(a.total) + '점</b>' + (diff == null ? '이에요.' : diff > 0 ? '으로 지난달보다 <b>' + diff + '점</b> 올랐어요.' : diff < 0 ? '으로 지난달보다 ' + (-diff) + '점 낮아요.' : '으로 지난달과 같아요.'));
    }
    t.push('가장 돋보인 영역은 <b>' + best[2] + '</b>' + (worst[0] !== best[0] ? '이고, 다음 달에는 <b>' + worst[2] + '</b>을(를) 함께 키워 가면 좋아요.' : '이에요.'));
    if ((s.weakSounds || []).length) t.push('집에서는 <b>/' + esc(s.weakSounds[0].k) + '/</b>' + (s.weakSounds[1] ? ', <b>/' + esc(s.weakSounds[1].k) + '/</b>' : '') + ' 소리가 들어간 단어를 원어민 소리로 듣고 따라 해 보세요.');
    if (worst[0] === 'fluency') t.push('문장을 끊지 않고 한 번에 읽는 연습(전체 듣기 → 따라 읽기)을 추천해요.');
    if (worst[0] === 'prosody') t.push('앱의 리듬 표시(● 강세, ↗↘ 억양)를 보며 따라 읽는 연습을 추천해요.');
    if (worst[0] === 'completeness') t.push('빠뜨리는 단어가 없도록 천천히 또박또박 읽는 연습을 추천해요.');
    return t.join(' ');
  }

  function render(s, month, opt) {
    opt = opt || {};
    var a = s.avg || {}, p = s.prevAvg || {};
    var mm = +month.slice(5, 7), yy = month.slice(0, 4);
    var period = MONTHS[mm - 1] + ' ' + yy;
    var last = new Date(Date.UTC(+yy, mm, 0)).getUTCDate();
    var overall = lv(a.total);
    var rows = DIMS.map(function (d) {
      return '<tr><td><b>' + d[1] + '</b><small>' + d[2] + '</small></td><td class="ms-desc">' + d[3] + '</td>' +
        '<td class="ms-n">' + r0(a[d[0]]) + '</td><td class="ms-n ms-prev">' + r0(p[d[0]]) + '</td><td class="ms-n">' + delta(a[d[0]], p[d[0]]) + '</td><td>' + dots(a[d[0]]) + '</td></tr>';
    }).join('');
    var weak = (s.weakSounds || []).slice(0, 4);
    var snd = weak.length ? '<table class="ms-t ms-snd"><thead><tr><th>Sound</th><th>Score</th><th>How to practice</th><th>e.g.</th></tr></thead><tbody>' + weak.map(function (x) {
      var tp = TIPS[x.k] || ['원어민 소리를 천천히 듣고 따라 해요', ''];
      return '<tr><td class="ms-ipa">/' + esc(x.k) + '/</td><td class="ms-n">' + x.avg + '</td><td>' + esc(tp[0]) + '</td><td class="ms-eg">' + esc(tp[1]) + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="ms-empty">소리별 기록이 아직 적어요. 다음 달부터 더 자세히 나와요.</div>';
    var strong = (s.strongSounds || []).length ? '<div class="ms-tags"><em>Strengths</em>' + s.strongSounds.map(function (x) { return '<span>/' + esc(x.k) + '/ ' + x.avg + '</span>'; }).join('') + '</div>' : '';
    var words = (s.weakWords || []).length ? '<div class="ms-words">' + s.weakWords.slice(0, 10).map(function (x) { return '<span><b>' + esc(x.k) + '</b>' + x.avg + '</span>'; }).join('') + '</div>' : '<div class="ms-empty good">크게 어려워한 단어가 없었어요.</div>';
    var memo = opt.memoEditable
      ? '<textarea class="ms-memo-in" data-token="' + esc(s.token || '') + '" placeholder="여기에 적은 말이 인쇄물과 부모님 링크에 함께 나가요">' + esc(s.memo || '') + '</textarea>'
      : (s.memo ? '<div class="ms-memo-tx">' + esc(s.memo).replace(/\n/g, '<br>') + '</div>' : '<div class="ms-memo-tx ms-muted">선생님 코멘트가 곧 추가될 예정이에요.</div>');
    var talkN = s.talk ? s.talk.answered || 0 : 0;
    return '<article class="ms-sheet">' +
      '<header class="ms-head">' + crest() +
        '<div class="ms-school"><div class="ms-sname">GORAE ENGLISH ACADEMY</div><div class="ms-sub">Chojeon Campus · Jinju, Korea</div></div>' +
        '<div class="ms-doc"><div class="ms-dt">Monthly Speaking <br>Progress Report</div><div class="ms-dk">월간 말하기 성취 보고서</div></div>' +
      '</header>' +
      '<table class="ms-info"><tr><th>Student</th><td><b class="ms-name">' + esc(s.name) + '</b></td><th>Program</th><td>Whaley Speaking' + (s.level ? ' · Level ' + esc(s.level) : '') + '</td></tr>' +
        '<tr><th>Period</th><td>' + period + ' (' + yy + '.' + String(mm).padStart(2, '0') + '.01 – ' + last + ')</td><th>Overall</th><td><b class="ms-ov">' + r0(a.total) + '</b> / 100' + (overall ? ' · <span class="ms-ovl">' + overall[2] + '</span>' : '') + ' ' + delta(a.total, p.total) + '</td></tr></table>' +

      '<section><h2><span>I</span>Attendance &amp; Engagement <small>학습 참여</small></h2>' +
        '<div class="ms-kpis">' +
          '<div><b>' + s.days + '</b><span>Days Practiced<br><small>연습한 날</small></span></div>' +
          '<div><b>' + (s.homework || 0) + '</b><span>Assignments<br><small>숙제 완료</small></span></div>' +
          '<div><b>' + (s.free || 0) + '</b><span>Self-study<br><small>자유 학습</small></span></div>' +
          '<div><b>' + (s.minutes || 0) + '<i>min</i></b><span>Speaking Time<br><small>말하기 시간</small></span></div>' +
          '<div><b>' + talkN + '</b><span>AI Conversation<br><small>AI 대화 질문</small></span></div>' +
        '</div></section>' +

      '<section><h2><span>II</span>Speaking Skills Assessment <small>영역별 성취도</small></h2>' +
        '<table class="ms-t ms-skills"><thead><tr><th>Skill</th><th>What it measures</th><th>This<br>Month</th><th>Last<br>Month</th><th>Change</th><th>Proficiency</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<div class="ms-key">Proficiency Scale · <b>4</b> Advanced 90+ · <b>3</b> Proficient 80–89 · <b>2</b> Developing 65–79 · <b>1</b> Beginning ~64</div></section>' +

      '<div class="ms-two">' +
        '<section><h2><span>III</span>Progress Over Time <small>날짜별 점수</small></h2>' + trend(s) + '</section>' +
        '<section><h2><span>IV</span>Practice Calendar <small>연습 달력</small></h2>' + calendar(s, month) + '</section>' +
      '</div>' +

      '<div class="ms-two">' +
        '<section><h2><span>V</span>Pronunciation Focus <small>더 연습할 소리</small></h2>' + snd + strong + '</section>' +
        '<section><h2><span>VI</span>Words to Review <small>다시 연습할 단어</small></h2>' + words +
          '<div class="ms-read">Read <b>' + (s.readItems || 0) + '</b> of ' + (s.totalItems || 0) + ' items · Omitted words <b>' + (s.omissions || 0) + '</b></div></section>' +
      '</div>' +

      '<section class="ms-sum"><h2><span>VII</span>Summary of Progress <small>이달의 총평</small></h2><p>' + summary(s) + '</p></section>' +
      '<section class="ms-memo"><h2><span>VIII</span>Teacher’s Comments <small>선생님 한마디</small></h2>' + memo + '</section>' +

      '<footer class="ms-foot"><div class="ms-sign"><span>Homeroom Teacher</span></div><div class="ms-sign"><span>Director</span></div>' +
        '<div class="ms-seal">GORAE<br>ENGLISH<br><small>' + yy + '</small></div></footer>' +
      '<div class="ms-addr">Gorae English Academy · 1639-2 Chojeon-dong, Jinju · 010-3803-8335 · Scores are based on AI pronunciation analysis and reviewed by the teacher.</div>' +
    '</article>';
  }

  var CSS = [
    '.ms-sheet{--nv:#14284b;--gd:#b8943f;--bd:#8c1d2c;--ink:#1f2430;--mut:#7a7466;--ln:#ddd5c4;--pp:#fffdf8;',
    'background:var(--pp);color:var(--ink);width:210mm;min-height:297mm;margin:0 auto 20px;padding:10mm 12mm 8mm;position:relative;',
    'font-family:"Noto Serif KR","Noto Sans KR",serif;font-size:11px;line-height:1.45;font-variant-numeric:lining-nums;word-break:keep-all;box-shadow:0 10px 30px rgba(20,40,75,.14);',
    'border:1px solid #e9e1cf;outline:2px solid var(--nv);outline-offset:-6mm}',
    '.ms-sheet *{box-sizing:border-box}',
    '.ms-sheet b{font-weight:700}',
    '.ms-head{display:flex;align-items:center;gap:12px;padding:1.5mm 2mm 2mm;border-bottom:2.5px double var(--nv)}',
    '.ms-crest{width:40px;height:47px;flex:none}',
    '.ms-school{flex:1}',
    '.ms-sname{font-family:"Cormorant Garamond",Georgia,serif;font-weight:700;font-size:21px;letter-spacing:2.5px;color:var(--nv);line-height:1.1}',
    '.ms-sub{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:13px;color:var(--mut)}',
    '.ms-doc{text-align:right}',
    '.ms-dt{font-family:"Cormorant Garamond",Georgia,serif;font-weight:700;font-size:19px;line-height:1.05;color:var(--bd)}',
    '.ms-dk{font-size:10.5px;color:var(--mut);letter-spacing:1px;margin-top:2px}',
    '.ms-info{width:100%;border-collapse:collapse;margin:2mm 0 0;font-size:11px}',
    '.ms-info th{font-family:"Cormorant Garamond",Georgia,serif;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:var(--mut);text-align:left;font-weight:700;padding:2px 6px;width:16%;border-bottom:1px solid var(--ln)}',
    '.ms-info td{padding:2px 6px;border-bottom:1px solid var(--ln)}',
    '.ms-name{font-size:15px;color:var(--nv)}',
    '.ms-ov{font-family:"Cormorant Garamond",Georgia,serif;font-size:18px;color:var(--nv)}',
    '.ms-ovl{font-family:"Cormorant Garamond",Georgia,serif;font-weight:700;font-style:italic;color:var(--bd);font-size:13px}',
    '.ms-sheet section{margin-top:2.2mm}',
    '.ms-sheet h2{display:flex;align-items:baseline;gap:7px;margin:0 0 1.5mm;font-family:"Cormorant Garamond",Georgia,serif;font-size:14.5px;font-weight:700;color:var(--nv);border-bottom:1px solid var(--gd);padding-bottom:1px}',
    '.ms-sheet h2 span{font-size:12px;color:var(--gd);min-width:16px}',
    '.ms-sheet h2 small{font-family:"Noto Serif KR",serif;font-size:10px;color:var(--mut);font-weight:600;margin-left:auto}',
    '.ms-kpis{display:grid;grid-template-columns:repeat(5,1fr);border:1px solid var(--ln);background:#fff}',
    '.ms-kpis>div{padding:4px 4px;text-align:center;border-left:1px solid var(--ln)}',
    '.ms-kpis>div:first-child{border-left:0}',
    '.ms-kpis b{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-size:21px;line-height:1.05;color:var(--nv)}',
    '.ms-kpis b i{font-size:11px;font-style:normal;margin-left:2px;color:var(--mut)}',
    '.ms-kpis span{font-family:"Cormorant Garamond",Georgia,serif;font-size:11.5px;font-weight:700;color:var(--ink);line-height:1.15;display:block}',
    '.ms-kpis span small{font-family:"Noto Serif KR",serif;font-size:9.5px;font-weight:500;color:var(--mut)}',
    '.ms-t{width:100%;border-collapse:collapse;background:#fff;font-size:10.8px}',
    '.ms-t th{background:var(--nv);color:#f4efe2;font-family:"Cormorant Garamond",Georgia,serif;font-size:11.5px;font-weight:700;letter-spacing:.4px;padding:3px 6px;text-align:left;line-height:1.1}',
    '.ms-t td{border-bottom:1px solid var(--ln);padding:2.5px 6px;vertical-align:middle}',
    '.ms-t tbody tr:nth-child(even) td{background:#faf7ef}',
    '.ms-skills td:first-child b{font-family:"Cormorant Garamond",Georgia,serif;font-size:13px;color:var(--nv);line-height:1.1;margin-right:5px}',
    '.ms-skills td:first-child small{font-size:9.5px;color:var(--mut)}',
    '.ms-desc{color:#4b4a45;font-size:10.3px}',
    '.ms-n{text-align:center;font-family:"Cormorant Garamond",Georgia,serif;font-size:14px;font-weight:700}',
    '.ms-skills th:nth-child(n+3){text-align:center}',
    '.ms-prev{color:var(--mut)}',
    '.ms-dl{font-size:12px;color:var(--mut)}.ms-dl.up{color:#2d6a2f}.ms-dl.dn{color:var(--bd)}',
    '.ms-dots{display:inline-flex;gap:2.5px;vertical-align:middle;margin-right:5px}',
    '.ms-dots i{width:9px;height:9px;border-radius:50%;border:1.3px solid var(--nv)}',
    '.ms-dots i.on{background:var(--nv)}',
    '.ms-lvn{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:700;font-size:12px;color:var(--nv)}',
    '.ms-key{font-family:"Cormorant Garamond",Georgia,serif;font-size:11px;color:var(--mut);margin-top:3px;font-style:italic}',
    '.ms-key b{color:var(--nv);font-style:normal}',
    '.ms-two{display:grid;grid-template-columns:1fr 1fr;gap:6mm;align-items:start}',
    '.ms-trend{width:100%;display:block}',
    '.ms-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font-family:"Cormorant Garamond",Georgia,serif;font-size:11px}',
    '.ms-cal b{color:var(--mut);font-size:10px}',
    '.ms-cal span{padding:0;line-height:15px;border:1px solid #eee7d8;background:#fff;color:#b5ad9c}',
    '.ms-cal .l1{background:#e8edf5;color:var(--nv)}.ms-cal .l2{background:#c6d2e5;color:var(--nv)}.ms-cal .l3{background:#6f88b0;color:#fff}.ms-cal .l4{background:var(--nv);color:#fff}',
    '.ms-calkey{font-size:9.5px;color:var(--mut);margin-top:3px;display:flex;align-items:center;gap:2px}',
    '.ms-calkey span{width:10px;height:8px;display:inline-block}',
    '.ms-calkey .l1{background:#e8edf5}.ms-calkey .l2{background:#c6d2e5}.ms-calkey .l3{background:#6f88b0}.ms-calkey .l4{background:var(--nv);margin-right:4px}',
    '.ms-snd td{font-size:10.3px}',
    '.ms-ipa{font-family:"Noto Sans","Doulos SIL",sans-serif;font-size:14px;font-weight:700;color:var(--bd);text-align:center;white-space:nowrap}',
    '.ms-eg{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:13px}',
    '.ms-tags{margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:10.5px}',
    '.ms-tags em{font-family:"Cormorant Garamond",Georgia,serif;font-weight:700;color:#2d6a2f;margin-right:2px}',
    '.ms-tags span{border:1px solid #b9cdb4;color:#2d6a2f;padding:0 6px;font-family:"Noto Sans",sans-serif}',
    '.ms-words{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}',
    '.ms-words span{display:flex;justify-content:space-between;border-bottom:1px dotted var(--ln);padding:2px 0;font-family:"Cormorant Garamond",Georgia,serif;font-size:13px}',
    '.ms-words b{font-weight:700;color:var(--nv)}',
    '.ms-read{margin-top:5px;font-family:"Cormorant Garamond",Georgia,serif;font-size:12px;color:var(--mut)}',
    '.ms-read b{color:var(--ink)}',
    '.ms-sum p{margin:0;font-size:11px;line-height:1.7;text-align:justify}',
    '.ms-sum b{color:var(--nv)}',
    '.ms-memo-in,.ms-memo-tx{width:100%;min-height:15mm;border:1px solid var(--ln);background:#fff;padding:6px 9px;font:inherit;font-size:11.5px;line-height:1.75;color:var(--ink);',
    'background-image:repeating-linear-gradient(transparent 0 19px,#efe8d8 19px 20px);background-position:0 5px}',
    '.ms-memo-in{resize:vertical;outline:0}',
    '.ms-memo-in:focus{border-color:var(--gd)}',
    '.ms-foot{display:flex;align-items:flex-end;gap:10mm;margin-top:3mm}',
    '.ms-sign{flex:1;border-top:1px solid var(--ink);padding-top:2px;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:12px;color:var(--mut)}',
    '.ms-seal{width:16mm;height:16mm;border-radius:50%;border:2px solid var(--bd);color:var(--bd);display:flex;flex-direction:column;align-items:center;justify-content:center;',
    'font-family:"Cormorant Garamond",Georgia,serif;font-weight:700;font-size:9px;line-height:1.05;text-align:center;transform:rotate(-12deg);opacity:.85;box-shadow:inset 0 0 0 2px var(--pp),inset 0 0 0 3px var(--bd)}',
    '.ms-addr{margin-top:2mm;text-align:center;font-family:"Cormorant Garamond",Georgia,serif;font-size:10px;color:var(--mut);font-style:italic}',
    '.ms-empty{color:var(--mut);font-size:10.5px;padding:8px 0;text-align:center}',
    '.ms-empty.good{color:#2d6a2f}',
    '.ms-muted{color:var(--mut)}',
    /* 휴대폰: 종이 모양을 풀고 한 줄로 */
    '@media screen and (max-width:820px){',
    ' .ms-sheet{width:auto;min-height:0;margin:0 0 16px;padding:18px 16px 16px;outline-offset:-7px;font-size:13px;box-shadow:0 6px 20px rgba(20,40,75,.12)}',
    ' .ms-head{flex-wrap:wrap;padding:4px 4px 10px;gap:10px}',
    ' .ms-doc{text-align:left;width:100%}',
    ' .ms-dt br{display:none}',
    ' .ms-sname{font-size:18px;letter-spacing:1.5px}',
    ' .ms-info th{width:auto}',
    ' .ms-info tr{display:grid;grid-template-columns:72px 1fr}',
    ' .ms-two{grid-template-columns:1fr;gap:0}',
    ' .ms-kpis{grid-template-columns:repeat(6,1fr)}',
    ' .ms-kpis>div{grid-column:span 2}.ms-kpis>div:nth-child(n+4){grid-column:span 3}',
    ' .ms-kpis>div{border-top:1px solid var(--ln)}',
    ' .ms-desc{display:none}',
    ' .ms-skills th:nth-child(2){display:none}',
    ' .ms-t{font-size:12px}',
    ' .ms-sum p{font-size:13.5px;text-align:left}',
    ' .ms-memo-tx{font-size:13.5px;background-image:none}',
    ' .ms-foot{gap:6mm}',
    '}',
    '@media print{.ms-sheet{box-shadow:none;margin:0;border:0;height:297mm;min-height:0;overflow:hidden;break-inside:avoid}.ms-sheet+.ms-sheet{break-before:page}.ms-memo-in{resize:none}}'
  ].join('\n');
  var FONTS = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600;1,700&family=Noto+Serif+KR:wght@500;600;700&family=Noto+Sans:wght@600;700&display=swap';
  function install() {
    if (document.getElementById('ms-css')) return;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONTS; document.head.appendChild(l);
    var st = document.createElement('style'); st.id = 'ms-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  window.MonthlySheet = { render: render, install: install, esc: esc };
})();
