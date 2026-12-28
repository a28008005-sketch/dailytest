const NOTION_API_URL = 'https://api.notion.com/v1';

const DATABASES = {
  students: '3bc7e934731849f893208973a5ea9650',
  attendance: '07a67769a5504e10a61736c3de6f436e',
  counseling: 'e968535167dd492b90f63d335a123d47',
  payment: 'fb5eb6a5171a429c84a02ec0a60aa268',
  tasks: 'e511f5492e25485da9da30f8b411a224',
  patrols: 'f8c08fb1005c47c9a728fb088039ca7f',
  notifications: '4cefa2a2adb94923ad722bbbe21c2461',
  resources: '65deb8ef95a94b2f8439bda34d7a0b77',
  books: 'fef622ad46444043acadb99fae0f8cd4',
  memos: '53c66a36431c45c69fdc12950f88c734',
  calendar: 'a6650ba193bb4332b1747c5bdb0ac4d6',
  // NEWSLETTERS 저장소가 워크시트 PDF를 올리는 표
  newsletters: '3c8dc243c7ea4ebb9956508c1dc61c7c',
  // 보카 앱이 하루치를 끝낼 때마다 스스로 쌓는 표
  voca: '934da1ef11974796af76fca51d6f4af2',
  // 학생별 진도. 기기가 아니라 여기에 있어야 집·학원 어디서 열어도 이어진다.
  vocaProgress: 'b157655521584b14a64158358b440fe7',
};

// 학생·출석·캘린더는 전용 화면을 쓰고, 나머지는 표 내용을 그대로 목록으로 보여준다.
const TABLES = [
  { key: 'newsletters', label: '영자신문', icon: '📰', color: '#93c5fd' },
  { key: 'counseling', label: '상담일지', icon: '💬', color: '#ddd6fe' },
  { key: 'payment', label: '결제', icon: '💳', color: '#fde68a' },
  { key: 'tasks', label: '과제', icon: '📋', color: '#86efac' },
  { key: 'patrols', label: '수업일지', icon: '📓', color: '#bfdbfe' },
  { key: 'notifications', label: '알림', icon: '🔔', color: '#fbcfe8' },
  { key: 'resources', label: '자료실', icon: '📂', color: '#a5f3fc' },
  { key: 'books', label: '도서대여', icon: '📚', color: '#ddd6fe' },
  { key: 'memos', label: '업무메모', icon: '📝', color: '#fed7aa' },
];

// 탭·제목 앞에 붙는 색깔 타일. 보내주신 아이콘 그림과 같은 느낌을 내기 위한 것.
function iconTile(icon, color, cls) {
  return '<span class="' + cls + '" style="background:' + color + '">' + icon + '</span>';
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Dashboard-Password',
};

// 노션 속성은 종류(제목/텍스트/선택/날짜…)마다 값의 모양이 달라서, 종류를 보고 읽는다.
function textOf(prop) {
  if (!prop) return '';
  switch (prop.type) {
    case 'title': return prop.title?.[0]?.plain_text || '';
    case 'rich_text': return prop.rich_text?.[0]?.plain_text || '';
    case 'select': return prop.select?.name || '';
    case 'multi_select': return (prop.multi_select || []).map(o => o.name).join(', ');
    case 'number': return prop.number === null || prop.number === undefined ? '' : String(prop.number);
    case 'date': return prop.date?.start || '';
    case 'checkbox': return prop.checkbox ? 'Y' : 'N';
    case 'phone_number': return prop.phone_number || '';
    case 'email': return prop.email || '';
    case 'url': return prop.url || '';
    case 'status': return prop.status?.name || '';
    case 'people': return (prop.people || []).map(p => p.name).filter(Boolean).join(', ');
    case 'files': return (prop.files || []).map(f => f.name).filter(Boolean).join(', ');
    case 'created_time': return prop.created_time || '';
    case 'last_edited_time': return prop.last_edited_time || '';
    case 'relation': return (prop.relation || []).length ? (prop.relation.length + '건 연결') : '';
    case 'formula': return textOf({ type: prop.formula?.type, ...prop.formula });
    case 'rollup': return textOf({ type: prop.rollup?.type, ...prop.rollup });
    default: return '';
  }
}

// 표마다 칸 구성이 달라서, 노션이 알려주는 대로 읽어 목록으로 만든다.
// 이렇게 해두면 나중에 노션에서 칸을 더해도 코드를 고칠 필요가 없다.
async function getTable(env, key) {
  try {
    const data = await notionQuery(env, DATABASES[key]);

    const rows = data.results.map(page => {
      let heading = '';
      let when = '';
      const fields = [];
      const links = [];

      for (const [label, prop] of Object.entries(page.properties)) {
        if (prop.type === 'title') {
          heading = textOf(prop);
          continue;
        }
        // 첫 날짜는 오른쪽에 따로 보여주므로 아래 목록에서는 뺀다.
        if (prop.type === 'date' && !when) {
          const value = textOf(prop);
          if (value) {
            when = value;
            continue;
          }
        }
        // 첨부 파일과 주소는 눌러서 열 수 있게 한다 (영자신문 워크시트 PDF 등).
        // 노션이 주는 파일 주소는 한 시간쯤 뒤 만료되지만, 탭을 열 때마다 새로 받아온다.
        if (prop.type === 'files') {
          for (const file of prop.files || []) {
            const url = file.file?.url || file.external?.url;
            if (url) links.push({ label, url });
          }
          continue;
        }
        if (prop.type === 'url' && prop.url) {
          links.push({ label, url: prop.url });
          continue;
        }

        const value = textOf(prop);
        if (value) fields.push({ label, value });
      }

      return { id: page.id, heading: heading || '(제목 없음)', when, fields, links };
    });

    // 날짜가 있는 표는 최근 것이 위로 오게 한다.
    rows.sort((a, b) => (b.when || '').localeCompare(a.when || ''));

    return { success: true, data: rows };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function notionApi(env, path, method, body) {
  const notionApiKey = env.NOTION_API_KEY;
  if (!notionApiKey) throw new Error('NOTION_API_KEY 시크릿이 등록되지 않았습니다');

  const response = await fetch(NOTION_API_URL + path, {
    method,
    headers: {
      'Authorization': 'Bearer ' + notionApiKey,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error('노션 응답 ' + response.status + ': ' + detail.slice(0, 300));
  }
  return response.json();
}

async function notionQuery(env, databaseId, filters = null, sorts = null) {
  const body = { page_size: 100 };
  if (filters) body.filter = filters;
  if (sorts) body.sorts = sorts;
  return notionApi(env, '/databases/' + databaseId + '/query', 'POST', body);
}

// 노션은 한 번에 100줄까지만 준다. 한 달 출석은 (학생 수 × 수업일) 그보다 쉽게 넘어서
// 이어받기를 해야 뒷날짜가 통째로 빠지지 않는다.
async function notionQueryAll(env, databaseId, filters = null) {
  const results = [];
  let cursor = null;
  for (let page = 0; page < 20; page++) {
    const body = { page_size: 100 };
    if (filters) body.filter = filters;
    if (cursor) body.start_cursor = cursor;

    const chunk = await notionApi(env, '/databases/' + databaseId + '/query', 'POST', body);
    results.push(...chunk.results);
    if (!chunk.has_more) break;
    cursor = chunk.next_cursor;
  }
  return results;
}

async function getStudents(env) {
  try {
    const data = await notionQuery(env, DATABASES.students);
    return {
      success: true,
      data: data.results.map(page => ({
        id: page.id,
        name: textOf(page.properties['이름']),
        grade: textOf(page.properties['학년']),
        status: textOf(page.properties['상태']),
        code: textOf(page.properties['단어장코드']),
        // 아이가 보카 앱·출결에 누르는 번호. 비어 있으면 그 학생은 4자리로 들어올 수 없다.
        phone4: parentPhonesOf(page).join(', '),
      })),
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 워커는 UTC로 도는데 학원은 한국 시간을 쓴다. 새벽 0~9시에 어제 출석이 뜨지 않도록 서울 기준으로 계산한다.
function seoulToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

async function getTodayAttendance(env) {
  try {
    const today = seoulToday();
    const data = await notionQuery(env, DATABASES.attendance, {
      property: '날짜',
      date: { equals: today },
    });
    return {
      success: true,
      data: data.results.map(page => ({
        id: page.id,
        student: textOf(page.properties['학생명']),
        status: textOf(page.properties['상태']),
      })),
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 달력 칸에 보여줄 이번 달 출결을 날짜별로 센다.
async function getMonthAttendance(env) {
  try {
    const month = seoulToday().slice(0, 7);
    const year = Number(month.slice(0, 4));
    const monthNumber = Number(month.slice(5, 7));
    const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

    const pages = await notionQueryAll(env, DATABASES.attendance, {
      and: [
        { property: '날짜', date: { on_or_after: month + '-01' } },
        { property: '날짜', date: { on_or_before: month + '-' + String(lastDay).padStart(2, '0') } },
      ],
    });

    const byDate = {};
    for (const page of pages) {
      const date = textOf(page.properties['날짜']).slice(0, 10);
      if (!date) continue;
      if (!byDate[date]) byDate[date] = { present: 0, absent: 0 };

      const status = textOf(page.properties['상태']);
      if (status === '출석') byDate[date].present++;
      else if (status === '결석') byDate[date].absent++;
    }

    return { success: true, month, data: byDate };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function getCalendarEvents(env) {
  try {
    const data = await notionQuery(env, DATABASES.calendar, null, [
      { property: '날짜', direction: 'ascending' },
    ]);
    return {
      success: true,
      data: data.results.map(page => ({
        id: page.id,
        date: textOf(page.properties['날짜']),
        title: textOf(page.properties['제목']),
        kind: textOf(page.properties['종류']),
      })),
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

const ATTENDANCE_STATUSES = ['출석', '결석'];

// 출석을 누르면 그 학생의 오늘 줄을 찾아 고치고, 없으면 새로 만든다.
// 같은 학생을 두 번 눌러도 줄이 두 개 생기지 않게 하기 위함이다.
async function markAttendance(env, student, status) {
  try {
    const name = String(student || '').trim();
    if (!name) return { success: false, error: '학생 이름이 비어 있습니다' };
    if (name.length > 50) return { success: false, error: '학생 이름이 너무 깁니다' };
    if (!ATTENDANCE_STATUSES.includes(status)) {
      return { success: false, error: '출석 또는 결석만 저장할 수 있습니다' };
    }

    const today = seoulToday();
    const existing = await notionQuery(env, DATABASES.attendance, {
      and: [
        { property: '날짜', date: { equals: today } },
        { property: '학생명', title: { equals: name } },
      ],
    });

    const properties = { 상태: { select: { name: status } } };

    if (existing.results.length > 0) {
      await notionApi(env, '/pages/' + existing.results[0].id, 'PATCH', { properties });
    } else {
      await notionApi(env, '/pages', 'POST', {
        parent: { database_id: DATABASES.attendance },
        properties: {
          ...properties,
          학생명: { title: [{ text: { content: name } }] },
          날짜: { date: { start: today } },
        },
      });
    }

    return { success: true, student: name, status, date: today };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 원생관리(학원 클라우드)로도 성적 보내기 ──
// 원생관리 홈페이지는 학원 클라우드(Supabase)의 records 표를 선생님 기기들이 나눠 쓴다.
// 여기에 kind 'vocab' 한 줄을 넣으면 '단어 학습' 화면에 자동으로 쌓인다.
// 그 표는 로그인한 선생님만 쓸 수 있게 잠겨 있어서, 워커 비밀값의 서버 키로 넣는다.
// 키는 브라우저로 절대 나가지 않는다.
const STAFF_CLOUD_URL = 'https://olzyfwiurfgaxctdemxa.supabase.co';

function staffCloudHeaders(key) {
  // 새 형식 키(sb_secret_…)는 apikey 머리말만 받고, 예전 service_role 키(JWT)는 둘 다 받는다.
  const h = { apikey: key, 'Content-Type': 'application/json' };
  if (!key.startsWith('sb_')) h.Authorization = 'Bearer ' + key;
  return h;
}

async function pushVocaToStaffCloud(env, r) {
  const key = env.SUPABASE_SERVICE_KEY;
  if (!key) return 'not-configured';
  const base = (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records';

  // 원생관리 명부에서 같은 이름의 학생을 찾는다. (두 명부는 이름으로 이어진다)
  const res = await fetch(base + '?kind=eq.student&deleted=eq.false&select=id,data', { headers: staffCloudHeaders(key) });
  if (!res.ok) throw new Error('학원 클라우드 응답 ' + res.status);
  const rows = await res.json();
  const matches = rows.filter(row => String((row.data || {}).name || '').trim() === r.student);
  if (matches.length === 0) return 'no-student';
  if (matches.length > 1) return 'same-name';
  const studentId = matches[0].id;

  // 같은 학생이 같은 레벨·일차를 다시 풀면 새 줄이 아니라 덮어쓴다.
  // 공부하는 동안 오는 진행 보고도 같은 줄이라 '학습 중' → '완료'로 바뀌어 보인다.
  const sessionId = 'whaley-' + studentId + '-' + r.level.replace(/[^A-Za-z0-9가-힣]+/g, '') + '-' + r.day;
  const id = 'voc-' + sessionId;

  // 늦게 도착한 '학습 중' 보고가 오늘 이미 끝난 기록을 덮지 않게 한다.
  if (r.status !== 'done') {
    const got = await fetch(base + '?kind=eq.vocab&id=eq.' + encodeURIComponent(id) + '&select=data', { headers: staffCloudHeaders(key) });
    if (!got.ok) throw new Error('학원 클라우드 응답 ' + got.status);
    const prev = ((await got.json())[0] || {}).data;
    if (prev && prev.date === r.date && (prev.status || 'done') === 'done') return 'already-done';
  }

  const data = {
    id,
    studentId,
    date: r.date,
    setName: (r.level + ' ' + (r.dayLabel || r.day + '일차')).trim() + ' · ' + statusText(r),
    total: r.total,
    correct: r.correct,
    durationSec: r.durationSec,
    status: r.status,
    step: r.step || undefined,
    clearPct: r.clearPct,
    wrongLeft: r.wrongLeft,
    sessionId,
    source: 'whaley-voca',
    updatedAt: new Date().toISOString(),
  };
  const put = await fetch(base, {
    method: 'POST',
    headers: Object.assign(staffCloudHeaders(key), { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{ kind: 'vocab', id, data, deleted: false }]),
  });
  if (!put.ok) throw new Error('학원 클라우드 저장 실패 ' + put.status + ': ' + (await put.text()).slice(0, 200));

  // 하루치를 끝낸 학생에게 고래 포인트를 준다. 포인트가 실패해도 성적은 이미 들어갔다.
  if (r.status === 'done' && r.pointsOk) {
    try {
      r.points = await awardVocaPoints(env, studentId, r);
    } catch (error) {
      r.points = { error: error.message };
    }
  }
  return 'ok';
}

// ── 고래 포인트 ──
// 보카 앱 코인(꾸미기·게임용)과 따로 센다. 고래 포인트는 마켓데이·고래카드로 바꿔 주는 진짜 돈이라
// 학생 기기가 아니라 여기(워커)에서만 계산하고, 원생관리 클라우드에 한 줄씩 남긴다.
//  · 하루 학습(오늘 항해)을 끝내면 8P, 그날 정답률이 90% 이상이면 2P 더
//  · 7일 연속으로 끝내면 10P 더 (7일·14일·21일…)
//  · 하루 한 번만, 한 달에 300P(3,000원)까지. 같은 날 복습을 더 해도 늘지 않는다
//  · 1P = 10원. 원장님이 원생관리 '고래 포인트' 화면에서 쓴 만큼 뺀다(음수 줄)
const POINT_RULES = { won: 10, day: 8, high: 2, highPct: 90, streak: 7, streakBonus: 10, monthCap: 300 };

async function cloudPointRows(env, studentId) {
  const key = env.SUPABASE_SERVICE_KEY;
  const base = (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records';
  const res = await fetch(base + '?kind=eq.point&deleted=eq.false&data->>studentId=eq.' + encodeURIComponent(studentId) + '&select=id,data',
    { headers: staffCloudHeaders(key) });
  if (!res.ok) throw new Error('학원 클라우드 응답 ' + res.status);
  return (await res.json()).map(row => Object.assign({}, row.data || {}, { id: row.id }));
}

function pointSummary(rows, today) {
  const month = today.slice(0, 7);
  let balance = 0;
  let earnedMonth = 0;
  for (const p of rows) {
    const n = Number(p.amount) || 0;
    balance += n;
    if (p.source === 'whaley-voca' && String(p.date || '').slice(0, 7) === month) earnedMonth += n;
  }
  return { balance, month: earnedMonth, monthCap: POINT_RULES.monthCap, won: POINT_RULES.won };
}

function dayBefore(ymd, n) {
  const d = new Date(ymd + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

async function awardVocaPoints(env, studentId, r) {
  const rows = await cloudPointRows(env, studentId);
  const id = 'pt-' + studentId + '-' + r.date;
  const sum = pointSummary(rows, r.date);
  if (rows.some(p => p.id === id)) return Object.assign(sum, { earned: 0, already: true });

  // 어제부터 거꾸로 며칠 연속으로 끝냈는지
  const auto = new Set(rows.filter(p => p.source === 'whaley-voca').map(p => p.date));
  let streak = 1;
  while (auto.has(dayBefore(r.date, streak))) streak++;

  const parts = ['하루 학습 완료 ' + POINT_RULES.day + 'P'];
  let amount = POINT_RULES.day;
  if ((r.clearPct || 0) >= POINT_RULES.highPct) { amount += POINT_RULES.high; parts.push('정답률 ' + POINT_RULES.highPct + '% 이상 ' + POINT_RULES.high + 'P'); }
  if (streak % POINT_RULES.streak === 0) { amount += POINT_RULES.streakBonus; parts.push(streak + '일 연속 ' + POINT_RULES.streakBonus + 'P'); }

  const room = Math.max(0, POINT_RULES.monthCap - sum.month);
  if (room <= 0) return Object.assign(sum, { earned: 0, capped: true });
  if (amount > room) { amount = room; parts.push('이번 달 최대 ' + POINT_RULES.monthCap + 'P까지'); }

  const data = {
    id, studentId, date: r.date, amount,
    reason: '보카 ' + (r.level + ' ' + (r.dayLabel || r.day + '일차')).trim() + ' · ' + parts.join(' + '),
    source: 'whaley-voca', streak, updatedAt: new Date().toISOString(),
  };
  const base = (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records';
  // 같은 날 보고가 두 번 겹쳐 와도 한 줄만 남는다 (id가 같으면 무시)
  const put = await fetch(base, {
    method: 'POST',
    headers: Object.assign(staffCloudHeaders(env.SUPABASE_SERVICE_KEY), { Prefer: 'resolution=ignore-duplicates,return=minimal' }),
    body: JSON.stringify([{ kind: 'point', id, data, deleted: false }]),
  });
  if (!put.ok) throw new Error('포인트 저장 실패 ' + put.status);
  return { balance: sum.balance + amount, month: sum.month + amount, monthCap: POINT_RULES.monthCap, won: POINT_RULES.won, earned: amount, streak };
}

// 앱 홈 화면에 보여 줄 포인트. 학생 코드로만 물어볼 수 있다.
async function vocaPoints(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const student = await findStudentByCode(env, payload && payload.code);
    if (student.error) return { success: false, error: student.error };
    const matches = (await cloudStudents(env)).filter(s => s.name === student.name);
    if (matches.length !== 1) return { success: false, error: matches.length ? 'same-name' : 'no-student' };
    const rows = await cloudPointRows(env, matches[0].id);
    const recent = rows.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      .slice(0, 10).map(p => ({ date: p.date, amount: Number(p.amount) || 0, reason: p.reason || '' }));
    return Object.assign({ success: true }, pointSummary(rows, seoulToday()), { recent });
  } catch (error) {
    return { success: false, error: error.message };
  }
}

const VOCA_STATUS = { 'in-progress': '학습 중', stopped: '중간에 멈춤', done: '완료' };

function statusText(r) {
  if (r.status === 'done') {
    return '완료' + (r.clearPct != null ? ' · 오늘 정답률 ' + r.clearPct + '%' : '') +
      (r.wrongLeft ? ' (남은 오답 ' + r.wrongLeft + '개)' : '');
  }
  return VOCA_STATUS[r.status] + (r.step ? ' · ' + r.step : '');
}

function smallInt(v, max) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n) : undefined;
}

// 앱이 보낸 성적을 검사한다. 맞으면 정리된 값을, 아니면 { error }를 돌려준다.
function checkVoca(payload) {
  const student = String(payload.student || '').trim();
  const level = String(payload.level || '').trim().slice(0, 60);
  const day = Number(payload.day);
  const correct = Number(payload.correct);
  const total = Number(payload.total);

  if (!student || student.length > 50) return { error: '학생 이름이 올바르지 않습니다' };
  if (!Number.isFinite(day) || day < 1 || day > 1000) return { error: '일차가 올바르지 않습니다' };
  if (!Number.isFinite(total) || total < 0 || total > 500) return { error: '문항수가 올바르지 않습니다' };
  if (!Number.isFinite(correct) || correct < 0 || correct > total) return { error: '정답수가 올바르지 않습니다' };
  return {
    student, level, day, correct, total, date: seoulToday(),
    status: VOCA_STATUS[payload.status] ? payload.status : 'done',
    durationSec: smallInt(payload.durationSec, 86399),
    dayLabel: String(payload.dayLabel || '').slice(0, 40),
    step: String(payload.step || '').slice(0, 40),
    clearPct: smallInt(payload.clearPct, 100),
    wrongLeft: smallInt(payload.wrongLeft, 500),
  };
}

// 보카 앱이 하루치를 끝내면 이 창구로 성적을 보낸다.
// 학생 앱은 공개 주소라 비밀번호를 줄 수 없으므로, 등록된 학생 이름인지로 거른다.
// 노션(이 대시보드)과 원생관리 클라우드에 각각 넣는다. 한쪽이 실패해도 다른 쪽은 넣는다.
async function reportVoca(env, payload) {
  const checked = checkVoca(payload);
  if (checked.error) return { success: false, error: checked.error, cloud: 'invalid' };

  // 공부하는 동안 오는 진행 보고는 원생관리 화면에만 보낸다.
  // 노션(수행률·성취률)에는 하루치를 끝낸 성적만 넣는다.
  const notion = checked.status === 'done'
    ? await reportVocaToNotion(env, checked)
    : { success: true, status: checked.status };
  // 포인트는 진짜 돈이라, 이름만이 아니라 그 학생의 코드까지 맞아야 준다.
  if (checked.status === 'done' && payload && payload.code) {
    try {
      const who = await findStudentByCode(env, payload.code);
      checked.pointsOk = !who.error && who.name === checked.student;
    } catch (e) {
      checked.pointsOk = false;
    }
  }
  let cloud;
  try {
    cloud = await pushVocaToStaffCloud(env, checked);
  } catch (error) {
    cloud = 'error: ' + error.message;
  }
  return Object.assign(notion, { cloud }, checked.points ? { points: checked.points } : {});
}

async function reportVocaToNotion(env, checked) {
  try {
    const { student, level, day, correct, total } = checked;

    const known = await notionQuery(env, DATABASES.students, { property: '이름', title: { equals: student } });
    if (known.results.length === 0) return { success: false, error: '등록되지 않은 학생입니다' };

    // 같은 학생이 같은 일차를 다시 풀면 줄을 늘리지 않고 덮어쓴다.
    const key = student + '|' + level + '|' + day;
    const existing = await notionQuery(env, DATABASES.voca, { property: '키', rich_text: { equals: key } });

    const properties = {
      레벨: { rich_text: [{ text: { content: level } }] },
      일차: { number: day },
      정답: { number: correct },
      문항수: { number: total },
      날짜: { date: { start: seoulToday() } },
      키: { rich_text: [{ text: { content: key } }] },
    };

    if (existing.results.length > 0) {
      await notionApi(env, '/pages/' + existing.results[0].id, 'PATCH', { properties });
    } else {
      await notionApi(env, '/pages', 'POST', {
        parent: { database_id: DATABASES.voca },
        properties: { ...properties, 학생명: { title: [{ text: { content: student } }] } },
      });
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

function daysAgo(dateText, n) {
  const d = new Date(dateText + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

// 수행률 = 최근 7일 중 공부한 날 비율 (꾸준히 했는가)
// 성취률 = 전체 정답 ÷ 전체 문항 (얼마나 맞혔는가)
async function getVocaProgress(env) {
  try {
    const pages = await notionQueryAll(env, DATABASES.voca);
    const today = seoulToday();
    const weekStart = daysAgo(today, 6);

    const byStudent = new Map();
    for (const page of pages) {
      const name = textOf(page.properties['학생명']);
      if (!name) continue;

      if (!byStudent.has(name)) {
        byStudent.set(name, { name, correct: 0, total: 0, recentDays: new Set(), records: [] });
      }
      const row = byStudent.get(name);

      const correct = page.properties['정답']?.number || 0;
      const total = page.properties['문항수']?.number || 0;
      const date = textOf(page.properties['날짜']).slice(0, 10);

      row.correct += correct;
      row.total += total;
      if (date && date >= weekStart && date <= today) row.recentDays.add(date);
      row.records.push({
        date,
        level: textOf(page.properties['레벨']),
        day: page.properties['일차']?.number || 0,
        correct,
        total,
      });
    }

    const students = [...byStudent.values()].map(row => {
      row.records.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.day - a.day);
      return {
        name: row.name,
        doneRate: Math.round((row.recentDays.size / 7) * 100),
        doneDays: row.recentDays.size,
        achieveRate: row.total ? Math.round((row.correct / row.total) * 100) : 0,
        correct: row.correct,
        total: row.total,
        records: row.records.slice(0, 5),
      };
    }).sort((a, b) => a.name.localeCompare(b.name));

    return { success: true, data: students };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 학생 앱이 공개 주소라 워커 주소도 알려지게 된다. 그래서 원생 정보를 주는 창구는 모두 비밀번호를 본다.
// 노션 글자 칸은 조각 하나에 2000자까지다. 진도는 그보다 길 수 있어 나눠 담고, 읽을 때 도로 붙인다.
function toRichText(text) {
  const chunks = [];
  for (let i = 0; i < text.length; i += 1800) chunks.push({ text: { content: text.slice(i, i + 1800) } });
  return chunks.length ? chunks : [{ text: { content: '' } }];
}

function fromRichText(prop) {
  return (prop?.rich_text || []).map(piece => piece.plain_text).join('');
}

// 헷갈리는 글자(O·0, I·1)는 빼고 만든다. 아이들이 손으로 적어 들고 다니기 때문이다.
function makeCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  let code = '';
  for (let i = 0; i < 2; i++) code += letters[Math.floor(Math.random() * letters.length)];
  for (let i = 0; i < 4; i++) code += digits[Math.floor(Math.random() * digits.length)];
  return code;
}

async function findStudentByCode(env, code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(clean)) return { error: '코드는 영문과 숫자로만 되어 있습니다' };

  // 원생관리에만 등록된 학생의 코드(W로 시작)는 원생관리 명부에서 찾는다.
  if (/^W[A-Z0-9]{7}$/.test(clean)) {
    const hit = (await cloudStudents(env)).find(s => cloudCode(s.id) === clean);
    if (hit) return { name: hit.name, code: clean, cls: clanOf(hit) };
  }

  const found = await notionQuery(env, DATABASES.students, {
    property: '단어장코드',
    rich_text: { equals: clean },
  });
  if (found.results.length === 0) return { error: '코드를 찾을 수 없습니다. 선생님께 확인해 주세요' };

  const page = found.results[0];
  if (textOf(page.properties['상태']) === '퇴원생') return { error: '지금은 쓸 수 없는 코드입니다' };

  return { name: textOf(page.properties['이름']), code: clean, cls: clanOf(page.properties) };
}

// 반(담당 선생님) 알아내기: 칸 이름에 반·담당·선생·class가 들어간 칸에서 Jinny/Binny(지니/비니)를 찾는다.
// 못 찾으면 null — 앱이 아이에게 한 번 물어보고 그 답을 함께 보낸다.
const CLANS = ['jinny', 'binny'];
function clanOf(obj) {
  for (const [label, v] of Object.entries(obj || {})) {
    if (!/(반|담당|선생|teacher|class|cls|클래스)/i.test(label)) continue;
    const t = v && typeof v === 'object' ? (v.type ? textOf(v) : JSON.stringify(v)) : String(v || '');
    if (/jinny|지니/i.test(t)) return 'jinny';
    if (/binny|비니/i.test(t)) return 'binny';
  }
  return null;
}

// ── 게임 순위표 (웨일리 아케이드 520·860, 바다 친구 잡기 파닉스·240) ──
// 학생 한 명·레벨·게임·날짜마다 한 줄(kind=gamescore). 그날 최고 점수(best)와 함께 쌓은 양(amount: 계단 층수 등)을 둔다.
//  · 오늘의 TOP 5: 같은 레벨·게임에서 오늘 최고 점수
//  · 이번 달 누적 TOP 5: 같은 레벨·게임에서 이번 달 날마다의 최고 점수를 더한 값 (매일 와서 하는 친구가 올라가요)
//  · 다 함께: 오늘 모든 레벨 학생이 그 게임에서 쌓은 양의 합 (예: 함께 오른 계단 ○○층)
// 이름은 가운데 글자를 가려서(김O수) 보낸다. 주소만 알면 누구나 볼 수 있는 화면이라서.
const GAME_LEVELS = ['phonics', 'lv240', 'lv520', 'lv860', 'lv1240', 'lv1680'];
const GAME_KINDS = ['stairs', 'run', 'obby', 'sea', 'expedition'];
function maskName(n) {
  const a = Array.from(String(n || '').trim());
  if (a.length <= 1) return a.join('') || '친구';
  if (a.length === 2) return a[0] + 'O';
  return a[0] + 'O'.repeat(a.length - 2) + a[a.length - 1];
}
// 틀린 단어를 { 단어: 횟수 }로 모은다 (많아도 30개까지)
function mergeWrong(prev, add) {
  const out = Object.assign({}, prev || {});
  (Array.isArray(add) ? add : []).slice(0, 15).forEach(w => {
    const k = String(w || '').trim().slice(0, 40); if (k) out[k] = (out[k] || 0) + 1;
  });
  return Object.fromEntries(Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 30));
}
async function gameRows(env, game, month) {
  const base = (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records';
  const res = await fetch(base + '?kind=eq.gamescore&deleted=eq.false&data->>game=eq.' + encodeURIComponent(game)
    + '&data->>month=eq.' + encodeURIComponent(month) + '&select=id,data&limit=5000', { headers: staffCloudHeaders(env.SUPABASE_SERVICE_KEY) });
  if (!res.ok) throw new Error('학원 클라우드 응답 ' + res.status);
  return (await res.json()).map(r => r.data || {});
}
function gameBoard(rows, level, today, me) {
  const lv = rows.filter(r => r.level === level);
  const todayRows = lv.filter(r => r.date === today).sort((a, b) => b.best - a.best);
  const sum = {};
  for (const r of lv) { const k = r.sid; (sum[k] = sum[k] || { sid: k, name: r.name, score: 0, days: 0 }); sum[k].score += Number(r.best) || 0; sum[k].days++; }
  const monthList = Object.values(sum).sort((a, b) => b.score - a.score);
  const pack = (list, f) => list.slice(0, 5).map((r, i) => ({ rank: i + 1, name: maskName(r.name), score: f(r), me: r.sid === me }));
  const rankOf = (list) => { const i = list.findIndex(r => r.sid === me); return i < 0 ? null : i + 1; };
  const team = rows.filter(r => r.date === today);
  return {
    today: pack(todayRows, r => r.best), month: pack(monthList, r => r.score),
    myToday: me ? rankOf(todayRows) : null, myMonth: me ? rankOf(monthList) : null,
    players: { today: todayRows.length, month: monthList.length },
    team: { amount: team.reduce((t, r) => t + (Number(r.amount) || 0), 0), friends: new Set(team.map(r => r.sid)).size },
  };
}
async function gameScore(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const game = String(payload.game || ''), level = String(payload.level || '');
    if (!GAME_KINDS.includes(game) || !GAME_LEVELS.includes(level)) return { success: false, error: 'bad-game' };
    const today = seoulToday(), month = today.slice(0, 7);
    let me = null;
    if (payload.code) {
      const student = await findStudentByCode(env, payload.code);
      if (student.error) return { success: false, error: student.error };
      me = student.code;
      const score = Math.max(0, Math.min(100000, Math.round(Number(payload.score) || 0)));
      const amount = Math.max(0, Math.min(10000, Math.round(Number(payload.amount) || 0)));
      const id = 'gs-' + me + '-' + level + '-' + game + '-' + today;
      const base = (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records';
      const got = await fetch(base + '?kind=eq.gamescore&id=eq.' + encodeURIComponent(id) + '&select=data', { headers: staffCloudHeaders(env.SUPABASE_SERVICE_KEY) });
      const prev = got.ok ? ((await got.json())[0] || {}).data : null;
      const data = {
        id, sid: me, name: student.name, level, game, date: today, month,
        best: Math.max(score, (prev && prev.best) || 0),
        amount: ((prev && prev.amount) || 0) + amount,
        plays: ((prev && prev.plays) || 0) + 1,
        secs: ((prev && prev.secs) || 0) + Math.max(0, Math.min(3600, Math.round(Number(payload.sec) || 0))),
        wrong: mergeWrong(prev && prev.wrong, payload.wrong),
        updatedAt: new Date().toISOString(),
      };
      const put = await fetch(base, {
        method: 'POST',
        headers: Object.assign(staffCloudHeaders(env.SUPABASE_SERVICE_KEY), { Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify([{ kind: 'gamescore', id, data, deleted: false }]),
      });
      if (!put.ok) throw new Error('순위 저장 실패 ' + put.status);
    }
    const rows = await gameRows(env, game, month);
    return Object.assign({ success: true, date: today, saved: !!me }, gameBoard(rows, level, today, me));
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 고스트 배틀 · 반 대항전 (웨일리 원정대 1240·1680부터) ──
// 고스트: 학생·Day마다 가장 잘한 판의 기록(kind=ghost). 문제마다 '몇 초에 맞혔는지/틀렸는지'(tl)만 남긴다.
//   친구는 같은 Day·같은 문제 순서로 그 기록과 겨룬다. 같은 시간에 접속하지 않아도 된다.
// 반 대항전: 학생·주마다 한 줄(kind=clanpt). 맞힌 문제 1개 = 1점, 고스트 승리 +5, 원정 탈출 +10.
//   한 번에 최대 60점, 하루 최대 300점까지만 받는다(몰아서 점수 부풀리기 방지).
function seoulWeek() {
  const t = new Date(seoulToday() + 'T00:00:00Z'), dow = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - dow);
  return t.toISOString().slice(0, 10);
}
function prevWeek(w) { const t = new Date(w + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - 7); return t.toISOString().slice(0, 10); }
const cloudBase = env => (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records';
async function cloudGet(env, query) {
  const res = await fetch(cloudBase(env) + '?' + query, { headers: staffCloudHeaders(env.SUPABASE_SERVICE_KEY) });
  if (!res.ok) throw new Error('학원 클라우드 응답 ' + res.status);
  return (await res.json()).map(r => Object.assign({ _id: r.id }, r.data || {}));
}
async function cloudPut(env, kind, id, data) {
  const res = await fetch(cloudBase(env), {
    method: 'POST',
    headers: Object.assign(staffCloudHeaders(env.SUPABASE_SERVICE_KEY), { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{ kind, id, data, deleted: false }]),
  });
  if (!res.ok) throw new Error('저장 실패 ' + res.status);
}
async function battleStudent(env, payload) {
  if (!payload.code) return null;
  const st = await findStudentByCode(env, payload.code);
  if (st.error) throw new Error(st.error);
  const asked = CLANS.includes(payload.cls) ? payload.cls : null;
  return { sid: st.code, name: st.name, cls: st.cls || asked };
}
const DAY_RE = /^lv\d+-V\d+U\d+D\d+$/;
async function ghostList(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const level = String(payload.level || ''), dayId = String(payload.dayId || '');
    if (!GAME_LEVELS.includes(level) || !DAY_RE.test(dayId)) return { success: false, error: 'bad-request' };
    const me = await battleStudent(env, payload);
    const rows = await cloudGet(env, 'kind=eq.ghost&deleted=eq.false&data->>level=eq.' + encodeURIComponent(level) + '&select=id,data&limit=2000');
    const others = rows.filter(r => !me || r.sid !== me.sid);
    const same = others.filter(r => r.dayId === dayId).sort((a, b) => b.score - a.score);
    const rest = others.filter(r => r.dayId !== dayId).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    const list = same.concat(rest).slice(0, 12).map(r => ({
      gid: r.id, name: maskName(r.name), cls: r.cls || null, score: r.score, acc: r.acc, ms: r.ms, tl: r.tl || [],
      dayId: r.dayId, sameDay: r.dayId === dayId, wins: r.wins || 0,
    }));
    const mine = me ? rows.find(r => r.sid === me.sid && r.dayId === dayId) : null;
    return { success: true, ghosts: list, me: me ? { name: me.name, cls: me.cls, best: mine ? mine.score : 0 } : null };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
async function ghostSave(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const level = String(payload.level || ''), dayId = String(payload.dayId || '');
    if (!GAME_LEVELS.includes(level) || !DAY_RE.test(dayId)) return { success: false, error: 'bad-request' };
    const me = await battleStudent(env, payload);
    if (!me) return { success: false, error: 'no-code' };
    const tl = (Array.isArray(payload.tl) ? payload.tl : []).slice(0, 40)
      .map(x => [Math.max(0, Math.min(900000, Math.round(Number(x && x[0]) || 0))), x && x[1] ? 1 : 0]);
    const score = Math.max(0, Math.min(100000, Math.round(Number(payload.score) || 0)));
    const id = 'gh-' + me.sid + '-' + dayId;
    const prev = (await cloudGet(env, 'kind=eq.ghost&id=eq.' + encodeURIComponent(id) + '&select=id,data'))[0] || null;
    const better = !prev || score > (prev.score || 0);
    const data = better ? {
      id, sid: me.sid, name: me.name, cls: me.cls, level, dayId, score,
      acc: Math.max(0, Math.min(100, Math.round(Number(payload.acc) || 0))),
      ms: Math.max(0, Math.min(900000, Math.round(Number(payload.ms) || 0))), tl,
    } : Object.assign({}, prev, { cls: me.cls || prev.cls });
    delete data._id;
    data.wins = ((prev && prev.wins) || 0) + (payload.win ? 1 : 0);
    data.plays = ((prev && prev.plays) || 0) + 1;
    data.date = seoulToday(); data.updatedAt = new Date().toISOString();
    await cloudPut(env, 'ghost', id, data);
    // 진 쪽 고스트 주인에게도 '방어 성공'을 적어 준다
    if (payload.vs && !payload.win && /^gh-[A-Z0-9]+-lv/.test(String(payload.vs))) {
      const opp = (await cloudGet(env, 'kind=eq.ghost&id=eq.' + encodeURIComponent(payload.vs) + '&select=id,data'))[0];
      if (opp && opp.sid !== me.sid) { delete opp._id; opp.defends = (opp.defends || 0) + 1; await cloudPut(env, 'ghost', payload.vs, opp); }
    }
    return { success: true, best: data.score, improved: better, cls: me.cls };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
async function clanBoard(env, payload, add) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const week = seoulWeek(), last = prevWeek(week), today = seoulToday();
    const me = await battleStudent(env, payload);
    if (add && me && me.cls) {
      const id = 'cp-' + me.sid + '-' + week;
      const prev = (await cloudGet(env, 'kind=eq.clanpt&id=eq.' + encodeURIComponent(id) + '&select=id,data'))[0] || null;
      const days = Object.assign({}, prev && prev.days);
      const room = Math.max(0, 300 - (days[today] || 0));
      const pts = Math.min(room, 60, Math.max(0, Math.round(Number(payload.pts) || 0)));
      days[today] = (days[today] || 0) + pts;
      const level = GAME_LEVELS.includes(payload.level) ? payload.level : ((prev && prev.level) || '');
      await cloudPut(env, 'clanpt', id, { id, sid: me.sid, name: me.name, cls: me.cls, week, level, days,
        pts: ((prev && prev.pts) || 0) + pts, updatedAt: new Date().toISOString() });
    }
    const rows = await cloudGet(env, 'kind=eq.clanpt&deleted=eq.false&data->>week=in.(' + week + ',' + last + ')&select=id,data&limit=5000');
    const team = w => {
      const out = {};
      for (const c of CLANS) {
        const m = rows.filter(r => r.week === w && r.cls === c).sort((a, b) => b.pts - a.pts);
        out[c] = { pts: m.reduce((t, r) => t + (Number(r.pts) || 0), 0), members: m.length,
          top: m.slice(0, 3).map(r => ({ name: maskName(r.name), pts: r.pts, me: !!me && r.sid === me.sid })) };
      }
      return out;
    };
    const now = team(week), before = team(last);
    const lw = before.jinny.pts === before.binny.pts ? null : (before.jinny.pts > before.binny.pts ? 'jinny' : 'binny');
    const mine = me ? rows.find(r => r.week === week && r.sid === me.sid) : null;
    return { success: true, week, teams: now, lastWinner: lw, lastTeams: before,
      me: me ? { name: me.name, cls: me.cls, pts: mine ? mine.pts : 0 } : null };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 꾸미기 자랑 · 계단 친구와 같이 오르기 ──
// look: 학생마다 한 줄(kind=look). 아이가 '꾸미기 저장'을 누른 그 모습(wear)을 친구들이 구경하고 하트를 준다.
// stairsghost: 학생·레벨마다 가장 높이 오른 기록(kind=stairsghost). 층마다 오른 시각(tl)으로 친구가 함께 오른다.
const WEAR_SLOTS = ['skin', 'head', 'face', 'hand', 'back', 'fx'];
function cleanWear(w) {
  const out = {};
  for (const k of WEAR_SLOTS) { const v = w && w[k]; if (typeof v === 'string' && /^[a-z0-9_]{1,30}$/.test(v)) out[k] = v; }
  return out;
}
async function lookSave(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const me = await battleStudent(env, payload);
    if (!me) return { success: false, error: 'no-code' };
    const id = 'lk-' + me.sid;
    const prev = (await cloudGet(env, 'kind=eq.look&id=eq.' + encodeURIComponent(id) + '&select=id,data'))[0] || null;
    const level = GAME_LEVELS.includes(payload.level) ? payload.level : ((prev && prev.level) || '');
    const data = { id, sid: me.sid, name: me.name, cls: me.cls, level, wear: cleanWear(payload.wear),
      hearts: (prev && prev.hearts) || 0, likedBy: (prev && prev.likedBy) || [], updatedAt: new Date().toISOString() };
    await cloudPut(env, 'look', id, data);
    return { success: true };
  } catch (error) { return { success: false, error: error.message }; }
}
async function lookList(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const me = await battleStudent(env, payload).catch(() => null);
    const rows = await cloudGet(env, 'kind=eq.look&deleted=eq.false&select=id,data&limit=1000');
    const lv = GAME_LEVELS.includes(payload.level) ? payload.level : '';
    const list = rows.filter(r => !lv || r.level === lv)
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 80)
      .map(r => ({ id: r.id, name: maskName(r.name), cls: r.cls || null, level: r.level, wear: r.wear || {}, hearts: r.hearts || 0,
        me: !!me && r.sid === me.sid, liked: !!me && (r.likedBy || []).includes(me.sid) }));
    return { success: true, looks: list };
  } catch (error) { return { success: false, error: error.message }; }
}
async function lookLike(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const me = await battleStudent(env, payload);
    if (!me) return { success: false, error: 'no-code' };
    const id = String(payload.id || '');
    if (!/^lk-[A-Z0-9]+$/.test(id) || id === 'lk-' + me.sid) return { success: false, error: 'bad-request' };
    const r = (await cloudGet(env, 'kind=eq.look&id=eq.' + encodeURIComponent(id) + '&select=id,data'))[0];
    if (!r) return { success: false, error: 'not-found' };
    delete r._id; r.likedBy = r.likedBy || [];
    if (!r.likedBy.includes(me.sid)) { r.likedBy.push(me.sid); r.hearts = (r.hearts || 0) + 1; await cloudPut(env, 'look', id, r); }
    return { success: true, hearts: r.hearts };
  } catch (error) { return { success: false, error: error.message }; }
}
async function stairsSave(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const level = String(payload.level || '');
    if (!GAME_LEVELS.includes(level)) return { success: false, error: 'bad-request' };
    const me = await battleStudent(env, payload);
    if (!me) return { success: false, error: 'no-code' };
    const floors = Math.max(0, Math.min(2000, Math.round(Number(payload.floors) || 0)));
    const tl = (Array.isArray(payload.tl) ? payload.tl : []).slice(0, 400).map(x => Math.max(0, Math.min(3600000, Math.round(Number(x) || 0))));
    const id = 'sg-' + me.sid + '-' + level;
    const prev = (await cloudGet(env, 'kind=eq.stairsghost&id=eq.' + encodeURIComponent(id) + '&select=id,data'))[0] || null;
    const better = !prev || floors > (prev.floors || 0);
    const data = better ? { id, sid: me.sid, name: me.name, cls: me.cls, level, floors, tl } : Object.assign({}, prev);
    delete data._id;
    data.wear = cleanWear(payload.wear || (prev && prev.wear));
    data.plays = ((prev && prev.plays) || 0) + 1; data.date = seoulToday(); data.updatedAt = new Date().toISOString();
    await cloudPut(env, 'stairsghost', id, data);
    return { success: true, best: data.floors, improved: better };
  } catch (error) { return { success: false, error: error.message }; }
}
async function stairsList(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const level = String(payload.level || '');
    if (!GAME_LEVELS.includes(level)) return { success: false, error: 'bad-request' };
    const me = await battleStudent(env, payload).catch(() => null);
    const rows = await cloudGet(env, 'kind=eq.stairsghost&deleted=eq.false&data->>level=eq.' + encodeURIComponent(level) + '&select=id,data&limit=1000');
    const list = rows.filter(r => !me || r.sid !== me.sid).sort((a, b) => b.floors - a.floors).slice(0, 20)
      .map(r => ({ id: r.id, name: maskName(r.name), cls: r.cls || null, floors: r.floors, tl: r.tl || [], wear: r.wear || {} }));
    const mine = me ? rows.find(r => r.sid === me.sid) : null;
    return { success: true, friends: list, myBest: mine ? mine.floors : 0 };
  } catch (error) { return { success: false, error: error.message }; }
}

// ── 선생님 화면 · 학부모 주간 리포트 · 칭찬 우편함 · 주간 챌린지 · 배틀 스위치 ──
// 선생님 화면은 원생관리와 같은 비밀번호(X-Dashboard-Password)로만 열린다.
// 학습 시간 = 보카 학습 기록(kind=vocab)의 durationSec, 게임 시간 = 게임 기록(kind=gamescore)의 secs.
function weekStart(day) { const t = new Date(day + 'T00:00:00Z'), dow = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - dow); return t.toISOString().slice(0, 10); }
function statBlank() { return { learnSec: 0, gameSec: 0, sessions: 0, done: 0, correct: 0, total: 0, plays: 0, days: new Set(), gameDays: new Set(), wrong: {}, games: {} }; }
function addVocab(st, v) {
  st.learnSec += Number(v.durationSec) || 0; st.sessions++;
  if ((v.status || 'done') === 'done') { st.done++; st.days.add(v.date); }
  st.correct += Number(v.correct) || 0; st.total += Number(v.total) || 0;
}
function addGame(st, g) {
  st.gameSec += Number(g.secs) || 0; st.plays += Number(g.plays) || 0; st.gameDays.add(g.date);
  st.games[g.game] = (st.games[g.game] || 0) + (Number(g.plays) || 0);
  for (const [w, n] of Object.entries(g.wrong || {})) st.wrong[w] = (st.wrong[w] || 0) + n;
}
function statOut(st) {
  const sum = st.learnSec + st.gameSec;
  return {
    learnMin: Math.round(st.learnSec / 60), gameMin: Math.round(st.gameSec / 60),
    learnPct: sum ? Math.round(st.learnSec / sum * 100) : null,
    sessions: st.sessions, done: st.done, acc: st.total ? Math.round(st.correct / st.total * 100) : null,
    correct: st.correct, plays: st.plays, learnDays: st.days.size, games: st.games,
    wrong: Object.entries(st.wrong).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, n]) => ({ w, n })),
  };
}
async function teacherOverview(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const today = seoulToday(), from = payload.range === 'today' ? today : weekStart(today);
    const [roster, vocab, games, clan, setting] = await Promise.all([
      cloudStudents(env),
      cloudGet(env, 'kind=eq.vocab&deleted=eq.false&data->>date=gte.' + from + '&select=id,data&limit=10000'),
      cloudGet(env, 'kind=eq.gamescore&deleted=eq.false&data->>date=gte.' + from + '&select=id,data&limit=10000'),
      cloudGet(env, 'kind=eq.clanpt&deleted=eq.false&data->>week=eq.' + weekStart(today) + '&select=id,data&limit=5000'),
      cloudGet(env, 'kind=eq.setting&id=eq.battle&select=id,data'),
    ]);
    const students = roster.map(s => {
      const code = cloudCode(s.id), st = statBlank();
      vocab.filter(v => v.studentId === s.id).forEach(v => addVocab(st, v));
      games.filter(g => g.sid === code).forEach(g => addGame(st, g));
      const cp = clan.find(c => c.sid === code);
      const lv = (games.find(g => g.sid === code) || {}).level || '';
      return Object.assign({ id: s.id, code, name: s.name, cls: clanOf(s) || (cp && cp.cls) || null, level: lv, clanPts: cp ? cp.pts : 0 }, statOut(st));
    });
    return { success: true, from, today, students, battle: Object.assign({ open: true }, setting[0] || {}) };
  } catch (error) { return { success: false, error: error.message }; }
}
async function battleSet(env, payload) {
  try {
    const data = { open: !!payload.open, by: String(payload.by || '').slice(0, 20), updatedAt: new Date().toISOString() };
    await cloudPut(env, 'setting', 'battle', data);
    return { success: true, battle: data };
  } catch (error) { return { success: false, error: error.message }; }
}
async function battleStatus(env) {
  try {
    const r = (await cloudGet(env, 'kind=eq.setting&id=eq.battle&select=id,data'))[0];
    return { success: true, open: r ? r.open !== false : true };
  } catch (error) { return { success: true, open: true }; }
}
// 학부모 주간 리포트 (아이 코드로 연다 — 부모님 휴대폰 뒤 4자리로 로그인하면 코드를 받는다)
async function familyReport(env, payload) {
  try {
    if (!env.SUPABASE_SERVICE_KEY) return { success: false, error: 'not-configured' };
    const st0 = await findStudentByCode(env, payload.code);
    if (st0.error) return { success: false, error: st0.error };
    const today = seoulToday(), from = weekStart(today), code = st0.code;
    const roster = await cloudStudents(env);
    const me = roster.find(s => cloudCode(s.id) === code) || roster.find(s => s.name === st0.name);
    const [vocab, games, clan, praise, ch] = await Promise.all([
      me ? cloudGet(env, 'kind=eq.vocab&deleted=eq.false&data->>studentId=eq.' + encodeURIComponent(me.id) + '&data->>date=gte.' + from + '&select=id,data&limit=500') : [],
      cloudGet(env, 'kind=eq.gamescore&deleted=eq.false&data->>sid=eq.' + encodeURIComponent(code) + '&data->>date=gte.' + from + '&select=id,data&limit=500'),
      cloudGet(env, 'kind=eq.clanpt&deleted=eq.false&id=eq.' + encodeURIComponent('cp-' + code + '-' + from) + '&select=id,data'),
      cloudGet(env, 'kind=eq.praise&deleted=eq.false&data->>sid=eq.' + encodeURIComponent(code) + '&select=id,data&limit=200'),
      cloudGet(env, 'kind=eq.challenge&id=eq.' + encodeURIComponent('ch-' + code + '-' + from) + '&select=id,data'),
    ]);
    const st = statBlank(); vocab.forEach(v => addVocab(st, v)); games.forEach(g => addGame(st, g));
    // 요일별 막대 (월~일)
    const days = []; for (let i = 0; i < 7; i++) { const t = new Date(from + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + i); days.push(t.toISOString().slice(0, 10)); }
    const daily = days.map(d => ({ date: d,
      learnMin: Math.round(vocab.filter(v => v.date === d).reduce((a, v) => a + (Number(v.durationSec) || 0), 0) / 60),
      gameMin: Math.round(games.filter(g => g.date === d).reduce((a, g) => a + (Number(g.secs) || 0), 0) / 60),
      done: vocab.some(v => v.date === d && (v.status || 'done') === 'done') }));
    const challenge = ch[0] ? Object.assign({}, ch[0], { _id: undefined, doneDays: st.days.size }) : null;
    return { success: true, name: st0.name, code, cls: me ? clanOf(me) : null, from, today, daily,
      week: statOut(st), clanPts: clan[0] ? clan[0].pts : 0, challenge,
      praise: praise.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 20).map(p => ({ id: p._id, from: p.from, fromName: p.fromName, text: p.text, at: p.at, read: !!p.read })) };
  } catch (error) { return { success: false, error: error.message }; }
}
async function praiseSend(env, payload, teacher) {
  try {
    const text = String(payload.text || '').trim().slice(0, 120);
    if (!text) return { success: false, error: 'empty' };
    let code;
    if (teacher) code = String(payload.sid || '');
    else { const st = await findStudentByCode(env, payload.code); if (st.error) return { success: false, error: st.error }; code = st.code; }
    if (!/^[A-Z0-9]{4,12}$/.test(code)) return { success: false, error: 'bad-request' };
    const at = new Date().toISOString(), id = 'pr-' + code + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await cloudPut(env, 'praise', id, { id, sid: code, from: teacher ? 'teacher' : 'parent', fromName: String(payload.fromName || (teacher ? '선생님' : '엄마·아빠')).slice(0, 12), text, at, date: seoulToday(), read: false });
    return { success: true };
  } catch (error) { return { success: false, error: error.message }; }
}
// 아이 쪽: 우편함 열기(열면 읽음으로) + 이번 주 챌린지 + 배틀 스위치
async function praiseInbox(env, payload) {
  try {
    const st = await findStudentByCode(env, payload.code); if (st.error) return { success: false, error: st.error };
    const code = st.code, wk = weekStart(seoulToday());
    const [list, ch, bt] = await Promise.all([
      cloudGet(env, 'kind=eq.praise&deleted=eq.false&data->>sid=eq.' + encodeURIComponent(code) + '&select=id,data&limit=200'),
      cloudGet(env, 'kind=eq.challenge&id=eq.' + encodeURIComponent('ch-' + code + '-' + wk) + '&select=id,data'),
      battleStatus(env),
    ]);
    const items = list.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 10);
    if (payload.markRead) for (const p of items.filter(x => !x.read)) { const id = p._id; delete p._id; p.read = true; await cloudPut(env, 'praise', id, p); }
    return { success: true, praise: items.map(p => ({ from: p.from, fromName: p.fromName, text: p.text, at: p.at, read: !!p.read })),
      challenge: ch[0] ? { goal: ch[0].goal, reward: ch[0].reward } : null, battleOpen: bt.open };
  } catch (error) { return { success: false, error: error.message }; }
}
async function challengeSet(env, payload) {
  try {
    const st = await findStudentByCode(env, payload.code); if (st.error) return { success: false, error: st.error };
    const goal = Math.max(1, Math.min(7, Math.round(Number(payload.goal) || 5)));
    const reward = String(payload.reward || '').trim().slice(0, 40);
    const wk = weekStart(seoulToday()), id = 'ch-' + st.code + '-' + wk;
    await cloudPut(env, 'challenge', id, { id, sid: st.code, week: wk, goal, reward, setAt: new Date().toISOString() });
    return { success: true };
  } catch (error) { return { success: false, error: error.message }; }
}

// ── 부모님 휴대폰 뒤 4자리 로그인 ──
// 출결 번호와 같은 번호를 쓴다. 아이가 번호 하나만 기억하면 되게 하기 위함이다.
// 학생 명부의 칸 이름을 코드에 박아 두지 않고, 이름에 학부모·부모·보호자가 들어간
// 전화번호(또는 글자) 칸을 찾아 읽는다. 칸 이름이 조금 달라도 그대로 동작한다.
const PARENT_FIELD = /(학부모|부모|보호자|어머니|아버지|엄마|아빠)/;

// 전화번호처럼 보이는 것(숫자 7~13자리)에서만 뒤 4자리를 뽑는다.
// 메모 칸의 '3시 하원' 같은 숫자가 번호로 잘못 잡히지 않게 하기 위함이다.
function phoneLast4(text) {
  const digits = String(text || '').replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 13 ? digits.slice(-4) : '';
}

// 아버지·어머니 번호를 한 칸에 쉼표나 / 로 이어 적어도 둘 다 쓴다.
function parentPhonesOf(page) {
  const props = Object.entries(page.properties || {});
  const read = list => list
    .flatMap(([, prop]) => textOf(prop).split(/[,/;·\n]|\s{2,}/))
    .map(phoneLast4)
    .filter(Boolean);

  const named = props.filter(([label, prop]) =>
    PARENT_FIELD.test(label) && (prop.type === 'phone_number' || prop.type === 'rich_text'));
  if (named.length) return [...new Set(read(named))];

  // 학부모 칸이 따로 없으면, 학생 본인 칸이 아닌 전화번호 칸을 쓴다.
  return [...new Set(read(props.filter(([label, prop]) => prop.type === 'phone_number' && !/학생/.test(label))))];
}

// 단어장코드는 진도를 저장하는 열쇠다. 4자리는 형제끼리 같아서 열쇠가 될 수 없다.
// 코드가 아직 없는 학생은 처음 들어오는 순간 하나 만들어 명부에 적어 둔다.
async function ensureCode(env, page, pages) {
  const have = textOf(page.properties['단어장코드']);
  if (have) return have.trim().toUpperCase();

  const taken = new Set(pages.map(p => textOf(p.properties['단어장코드'])).filter(Boolean));
  let code = makeCode();
  while (taken.has(code)) code = makeCode();

  await notionApi(env, '/pages/' + page.id, 'PATCH', {
    properties: { 단어장코드: { rich_text: [{ text: { content: code } }] } },
  });
  return code;
}

// ── 원생관리(학원 클라우드) 명부 ──
// 원장님이 원생관리 홈페이지에 학생을 등록하면, 그 '학부모 연락처'로도 보카에 들어올 수 있다.
// 키가 없거나 클라우드가 응답하지 않으면 빈 명부로 보고 노션 명부만 쓴다.
async function cloudStudents(env) {
  const key = env.SUPABASE_SERVICE_KEY;
  if (!key) return [];
  try {
    const base = (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records';
    const res = await fetch(base + '?kind=eq.student&deleted=eq.false&select=id,data', { headers: staffCloudHeaders(key) });
    if (!res.ok) return [];
    return (await res.json())
      .map(row => Object.assign({}, row.data || {}, { id: row.id }))
      .filter(s => String(s.name || '').trim())
      .map(s => Object.assign(s, { name: String(s.name).trim() }));
  } catch (e) {
    return [];
  }
}

// 원생관리 학생에게는 명부에 코드를 적지 않고, 학생 번호(id)에서 늘 같은 코드를 만들어 쓴다.
// 원생관리 화면이 저장할 때 다른 칸을 덮어쓰지 않도록, 워커는 그 명부를 고치지 않는다.
function cloudCode(id) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h = 2166136261;
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  let code = 'W';
  for (let i = 0; i < 7; i++) {
    code += chars[h % 32];
    h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0;
  }
  return code;
}

// 원생관리의 학부모 연락처 칸에는 '010-…, 010-…' 처럼 두 번호가 함께 적혀 있기도 하다.
function cloudPhonesOf(s) {
  return [...new Set(String(s.parentPhone || '').split(/[,/;·\n]|\s{2,}/).map(phoneLast4).filter(Boolean))];
}

async function findStudentByPhone4(env, phone4, payload) {
  // 두 명부를 함께 본다. 노션이 잠시 안 돼도 원생관리 명부로는 들어올 수 있게 한다.
  const [cloud, pages] = await Promise.all([
    cloudStudents(env),
    notionQueryAll(env, DATABASES.students).catch(() => []),
  ]);

  let anyPhone = false;
  const list = [];
  const seen = new Set();

  // 원생관리 명부가 먼저다. 같은 이름이 노션에도 있고 단어장코드가 있으면 그 코드를 그대로 써서
  // 예전에 하던 진도가 이어지게 한다.
  for (const s of cloud) {
    const phones = cloudPhonesOf(s);
    if (phones.length) anyPhone = true;
    if (s.status === '퇴원생' || s.archived) continue;
    if (!phones.includes(phone4) || seen.has(s.name)) continue;
    seen.add(s.name);
    const page = pages.find(p => textOf(p.properties['이름']) === s.name && textOf(p.properties['상태']) !== '퇴원생');
    list.push({ id: s.id, name: s.name, grade: s.grade || '', page, code: page ? '' : cloudCode(s.id) });
  }

  // 원생관리에 아직 없는 학생은 예전처럼 노션 명부로 찾는다.
  for (const page of pages) {
    const phones = parentPhonesOf(page);
    if (phones.length) anyPhone = true;
    if (textOf(page.properties['상태']) === '퇴원생') continue;
    const name = textOf(page.properties['이름']);
    if (!phones.includes(phone4) || seen.has(name)) continue;
    seen.add(name);
    list.push({ id: page.id, name, grade: textOf(page.properties['학년']), page, code: '' });
  }

  if (!anyPhone) return { error: '학생 명부에 학부모 연락처가 없습니다. 선생님께 알려 주세요' };
  if (list.length === 0) return { error: '이 번호로 등록된 학생이 없어요. 번호를 다시 확인해 주세요' };

  // 형제·자매가 이름을 고른 뒤 다시 들어온 경우. 앞서 받은 id가 노션 쪽 번호여도 찾아 준다.
  let picked = list;
  if (payload.studentId) {
    const want = String(payload.studentId);
    picked = list.filter(x => x.id === want || (x.page && x.page.id === want));
  } else if (payload.name) {
    picked = list.filter(x => x.name === String(payload.name).trim());
  }
  if (picked.length === 0) return { error: '이름을 다시 골라 주세요' };

  if (picked.length > 1) {
    return { choices: picked.map(x => ({ id: x.id, name: x.name, grade: x.grade })) };
  }

  const one = picked[0];
  return { name: one.name, code: one.code || await ensureCode(env, one.page, pages) };
}

// ── 센텐스뱅크·파닉스 서바이벌 카드 로그인 ──
// 아이가 부모님 휴대폰 뒤 4자리를 누르면 이름과 함께 원생관리 '학습 현황판'에 적힌 지금 교재(레벨·권·Unit)를 돌려준다.
// 카드 앱은 그 교재를 바로 열고, 아이는 Unit 만 고른다.
const SV_LEVELS = { 0: 'Phonics', 1: '240', 2: '520', 3: '860', 4: '1240', 5: '1680' };
function svBookInfo(book) {
  const m = /^WE-L(\d+)V(\d+)$/.exec(book || '');
  if (!m || !SV_LEVELS[m[1]]) return null;
  return { key: book, level: SV_LEVELS[m[1]], vol: +m[2] };
}
function svBookFromTitle(t) {
  t = String(t || '');
  let m = /phonics\s*(\d)/i.exec(t);
  if (m) return 'WE-L0V' + m[1];
  m = /^\s*(\d{3,4})\s*vol\.?\s*(\d)/i.exec(t);
  if (m) for (const k in SV_LEVELS) if (SV_LEVELS[k] === m[1]) return 'WE-L' + k + 'V' + m[2];
  return '';
}
function svBookOfBoard(r) {
  if (!r) return null;
  const wt = r.wt || {};
  const key = (wt.book && svBookInfo(wt.book) && wt.done !== wt.book) ? wt.book : svBookFromTitle(r.current && r.current.title);
  const info = svBookInfo(key);
  if (!info) return null;
  // 웨일튜터 기록에서 이 교재로 가장 많이 나간 회차 → 그 회차의 Unit
  let n = 0;
  const days = wt.days || {};
  for (const d of Object.keys(days)) {
    const mm = /^WE-L(\d+)V(\d+)U(\d)D(\d)$/.exec((days[d] || [])[0] || '');
    if (mm && 'WE-L' + mm[1] + 'V' + mm[2] === key) n = Math.max(n, (+mm[3] - 1) * 5 + +mm[4]);
  }
  let unit = n ? Math.min(4, Math.ceil(Math.min(n, 20) / 5)) : 0;
  if (!unit && r.current && r.current.total) unit = Math.min(4, Math.floor((+r.current.done || 0) / 5) + 1);
  return { level: info.level, vol: info.vol, unit: unit || 1 };
}
async function svBookOf(env, name) {
  const key = env.SUPABASE_SERVICE_KEY;
  if (!key) return null;
  const list = (await cloudStudents(env)).filter(s => s.name === name && s.status !== '퇴원생' && !s.archived);
  if (list.length !== 1) return null;
  const base = (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records';
  const res = await fetch(base + '?kind=eq.board&deleted=eq.false&id=eq.' + encodeURIComponent(list[0].id) + '&select=data', { headers: staffCloudHeaders(key) });
  if (!res.ok) return null;
  return svBookOfBoard(((await res.json())[0] || {}).data);
}
async function svLogin(env, payload) {
  try {
    const p4 = String((payload && payload.phone4) || '').trim();
    if (!/^\d{4}$/.test(p4)) return { success: false, error: '부모님 휴대폰 뒤 4자리를 눌러 주세요' };
    const st = await findStudentByPhone4(env, p4, payload || {});
    if (st.choices) return { success: false, choices: st.choices };
    if (st.error) return { success: false, error: st.error };
    let book = null;
    try { book = await svBookOf(env, st.name); } catch (e) { book = null; }
    return { success: true, name: st.name, code: st.code, book };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 학생이 부모님 휴대폰 뒤 4자리(또는 예전 학습코드)를 넣으면 이름과 지난 진도를 돌려준다.
// 함께 돌려주는 code(단어장코드)로 앱이 진도를 저장하므로, 기기가 바뀌어도 이어서 한다.
async function vocaLogin(env, payload) {
  try {
    const given = String((payload && (payload.phone4 || payload.code)) || '').trim();

    let student;
    if (/^\d{4}$/.test(given)) {
      student = await findStudentByPhone4(env, given, payload || {});
      if (student.choices) return { success: false, choices: student.choices };
    } else {
      student = await findStudentByCode(env, given);
    }
    if (student.error) return { success: false, error: student.error };

    const saved = await notionQuery(env, DATABASES.vocaProgress, {
      property: '학생명',
      title: { equals: student.name },
    });

    let progress = null;
    let levelId = '';
    let dayIdx = 0;

    if (saved.results.length > 0) {
      const row = saved.results[0];
      levelId = textOf(row.properties['레벨']);
      dayIdx = row.properties['일차']?.number || 0;
      try {
        progress = JSON.parse(fromRichText(row.properties['진도']) || 'null');
      } catch (e) {
        progress = null; // 깨진 진도는 없는 셈 치고 새로 시작하게 둔다
      }
    }

    return { success: true, name: student.name, code: student.code, levelId, dayIdx, progress };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function vocaSave(env, payload) {
  try {
    const student = await findStudentByCode(env, payload.code);
    if (student.error) return { success: false, error: student.error };

    const levelId = String(payload.levelId || '').slice(0, 60);
    const dayIdx = Number(payload.dayIdx);

    let blob = JSON.stringify(payload.progress || {});
    // 마스터한 단어 목록이 아주 길어지면 진도 칸에 다 안 들어간다.
    // 그때는 목록을 비운다 — 다음 일차와 학습 이력은 그대로 남는다.
    if (blob.length > 150000) {
      blob = JSON.stringify(Object.assign({}, payload.progress, { mastered: {} }));
    }
    if (blob.length > 178000) return { success: false, error: '진도가 너무 큽니다' };

    const properties = {
      레벨: { rich_text: [{ text: { content: levelId } }] },
      일차: { number: Number.isFinite(dayIdx) ? dayIdx : 0 },
      진도: { rich_text: toRichText(blob) },
      수정일: { date: { start: seoulToday() } },
    };

    const existing = await notionQuery(env, DATABASES.vocaProgress, {
      property: '학생명',
      title: { equals: student.name },
    });

    if (existing.results.length > 0) {
      await notionApi(env, '/pages/' + existing.results[0].id, 'PATCH', { properties });
    } else {
      await notionApi(env, '/pages', 'POST', {
        parent: { database_id: DATABASES.vocaProgress },
        properties: Object.assign({ 학생명: { title: [{ text: { content: student.name } }] } }, properties),
      });
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 코드가 없는 학생에게 한 번에 발급한다. 원장님이 코드를 직접 지어내지 않아도 되게.
async function issueCodes(env) {
  try {
    const pages = await notionQueryAll(env, DATABASES.students);
    const taken = new Set(pages.map(page => textOf(page.properties['단어장코드'])).filter(Boolean));
    const issued = [];

    for (const page of pages) {
      if (textOf(page.properties['단어장코드'])) continue;
      if (textOf(page.properties['상태']) === '퇴원생') continue;

      let code = makeCode();
      while (taken.has(code)) code = makeCode();
      taken.add(code);

      await notionApi(env, '/pages/' + page.id, 'PATCH', {
        properties: { 단어장코드: { rich_text: [{ text: { content: code } }] } },
      });
      issued.push({ name: textOf(page.properties['이름']), code });
    }

    return { success: true, issued };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

function passwordOk(request, env) {
  const expected = env.DASHBOARD_PASSWORD;
  if (!expected) return true; // 아직 안 걸었으면 보기는 막지 않는다 (저장은 따로 막는다)

  let given = '';
  try {
    // 한글 비밀번호를 헤더에 담으려면 인코딩이 필요하다.
    given = decodeURIComponent(request.headers.get('X-Dashboard-Password') || '');
  } catch (e) { /* 깨진 값은 틀린 비밀번호와 똑같이 다룬다 */ }

  return sameSecret(given, expected);
}

function sameSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// 아래 문자열 안에서는 역따옴표와 ${ 를 절대 쓰지 않는다. 바깥이 템플릿 문자열이라 깨진다.
const dashboardHTML = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#2563eb">
<title>고래영어 대시보드</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🐋</text></svg>">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html{color-scheme:light dark}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;background:#f8fafc;color:#1e293b;line-height:1.6;word-break:keep-all}
@media(prefers-color-scheme:dark){body{background:#0f172a;color:#e2e8f0}}
.container{max-width:1200px;margin:0 auto;padding:16px}
header{background:#fff;border-bottom:1px solid #e2e8f0;padding:16px 0}
@media(prefers-color-scheme:dark){header{background:#1e293b;border-color:#334155}}
.logo{font-size:28px}
.header-title{font-size:20px;font-weight:600;margin-top:4px}
.header-date{font-size:13px;color:#64748b}
@media(prefers-color-scheme:dark){.header-date{color:#94a3b8}}
.tabs{display:flex;gap:8px;border-bottom:1px solid #e2e8f0;margin:20px 0;overflow-x:auto}
@media(prefers-color-scheme:dark){.tabs{border-color:#334155}}
.tab-btn{display:inline-flex;align-items:center;gap:7px;padding:10px 14px;border:none;background:transparent;cursor:pointer;font-size:14px;font-weight:500;color:#64748b;border-bottom:2px solid transparent;white-space:nowrap}
.tab-ico{width:24px;height:24px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;font-size:14px;line-height:1;flex-shrink:0}
.title-ico{width:28px;height:28px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font-size:16px;line-height:1;margin-right:8px;flex-shrink:0}
@media(prefers-color-scheme:dark){.tab-btn{color:#94a3b8}}
.tab-btn.active{color:#2563eb;border-bottom-color:#2563eb}
.tab-content{display:none}
.tab-content.active{display:block}
.card{background:#fff;border-radius:12px;padding:20px;margin-bottom:16px;border:1px solid #e2e8f0}
@media(prefers-color-scheme:dark){.card{background:#1e293b;border-color:#334155}}
.card-title{display:flex;align-items:center;font-size:16px;font-weight:600;margin-bottom:16px}
.stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:16px}
.stat-box{padding:16px;background:#fff;border:1px solid #e2e8f0;border-radius:12px}
@media(prefers-color-scheme:dark){.stat-box{background:#1e293b;border-color:#334155}}
.stat-label{font-size:12px;color:#64748b;margin-bottom:4px}
@media(prefers-color-scheme:dark){.stat-label{color:#94a3b8}}
.stat-value{font-size:28px;font-weight:700;color:#2563eb}
.student-list{display:grid;gap:10px}
.student-item{padding:12px;background:#f8fafc;border-radius:8px;border-left:4px solid #2563eb;display:flex;justify-content:space-between;align-items:center;gap:12px}
@media(prefers-color-scheme:dark){.student-item{background:#334155}}
.student-name{font-weight:600}
.student-info{font-size:12px;color:#64748b;margin-top:2px}
@media(prefers-color-scheme:dark){.student-info{color:#94a3b8}}
.student-info .no-phone{color:#dc2626;font-weight:600}
.badge{padding:4px 8px;background:#dbeafe;color:#1e40af;border-radius:4px;font-size:12px;font-weight:600;white-space:nowrap}
@media(prefers-color-scheme:dark){.badge{background:#1e3a8a;color:#93c5fd}}
.attendance-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:12px}
.attendance-item{padding:16px;background:#f8fafc;border-radius:8px;text-align:center}
@media(prefers-color-scheme:dark){.attendance-item{background:#334155}}
.attendance-status{font-size:28px}
.attendance-name{font-size:12px;color:#64748b}
@media(prefers-color-scheme:dark){.attendance-name{color:#94a3b8}}
.weekdays{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-bottom:8px}
.weekday{text-align:center;font-size:12px;color:#64748b;font-weight:600}
.calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.calendar-day{padding:4px 2px;min-width:0;background:#f8fafc;border-radius:8px;text-align:center;font-size:13px;min-height:52px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:2px}
.d-num{font-size:13px;line-height:1.1}
.d-att{display:flex;gap:4px;font-size:10px;font-weight:700;line-height:1}
.d-att .p{color:#16a34a}
.d-att .a{color:#dc2626}
@media(prefers-color-scheme:dark){.d-att .p{color:#4ade80}.d-att .a{color:#f87171}}
.calendar-day.today .p{color:#bbf7d0}
.calendar-day.today .a{color:#fecaca}
.calendar-day.event .p{color:#15803d}
.calendar-day.event .a{color:#b91c1c}
.cal-legend{display:flex;flex-wrap:wrap;gap:14px;margin-top:12px;font-size:12px;color:#64748b}
@media(prefers-color-scheme:dark){.cal-legend{color:#94a3b8}}
.cal-legend b{font-weight:700}
.cal-legend .p{color:#16a34a}
.cal-legend .a{color:#dc2626}
.ev-chip{display:inline-block;width:12px;height:12px;border-radius:3px;background:#fef08a;vertical-align:-2px;margin-right:2px}
@media(prefers-color-scheme:dark){.calendar-day{background:#334155}}
.calendar-day.blank{background:transparent}
.calendar-day.today{background:#2563eb;color:#fff;font-weight:700}
.calendar-day.event{background:#fef08a;color:#713f12;font-weight:600}
@media(prefers-color-scheme:dark){.calendar-day.event{background:#854d0e;color:#fef08a}}
.event-list{margin-top:16px;display:grid;gap:8px}
.event-row{display:flex;gap:10px;font-size:13px;padding:8px 12px;background:#f8fafc;border-radius:8px}
@media(prefers-color-scheme:dark){.event-row{background:#334155}}
.event-date{color:#2563eb;font-weight:600;white-space:nowrap}
.check-list{display:grid;gap:10px}
.check-row{padding:12px 14px;background:#f8fafc;border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
@media(prefers-color-scheme:dark){.check-row{background:#334155}}
.check-btns{display:flex;gap:8px}
.chk{padding:8px 16px;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;min-width:64px}
@media(prefers-color-scheme:dark){.chk{background:#1e293b;border-color:#475569;color:#cbd5e1}}
.chk:disabled{opacity:.5;cursor:progress}
.chk.on-present{background:#16a34a;border-color:#16a34a;color:#fff}
.chk.on-absent{background:#dc2626;border-color:#dc2626;color:#fff}
.code-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.code-note{font-size:12px;color:#64748b}
@media(prefers-color-scheme:dark){.code-note{color:#94a3b8}}
.code-bar button{padding:8px 14px;border:1px solid #cbd5e1;background:#fff;color:#1e293b;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer}
@media(prefers-color-scheme:dark){.code-bar button{background:#1e293b;border-color:#475569;color:#e2e8f0}}
.code-bar button:disabled{opacity:.5;cursor:progress}
.code-msg{font-size:12px;padding:10px 12px;background:#dbeafe;color:#1e40af;border-radius:8px;margin-bottom:12px;line-height:1.5}
@media(prefers-color-scheme:dark){.code-msg{background:#1e3a8a;color:#bfdbfe}}
.code-cell{display:flex;align-items:center;gap:8px}
.code-chip{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;font-weight:700;letter-spacing:.06em;padding:4px 9px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;color:#1e293b}
@media(prefers-color-scheme:dark){.code-chip{background:#0f172a;border-color:#475569;color:#e2e8f0}}
.code-none{font-size:11px;color:#94a3b8}
.voca-row{padding:14px;background:#f8fafc;border-radius:10px;margin-bottom:10px}
@media(prefers-color-scheme:dark){.voca-row{background:#334155}}
.voca-name{font-weight:700;margin-bottom:10px}
.voca-bars{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}
.pbar-top{display:flex;justify-content:space-between;font-size:12px;color:#64748b;margin-bottom:4px}
@media(prefers-color-scheme:dark){.pbar-top{color:#94a3b8}}
.pbar-top b{font-size:14px;color:#1e293b}
@media(prefers-color-scheme:dark){.pbar-top b{color:#e2e8f0}}
.pbar-track{height:10px;border-radius:999px;background:#e2e8f0;overflow:hidden}
@media(prefers-color-scheme:dark){.pbar-track{background:#475569}}
.pbar-fill{height:100%;border-radius:999px;transition:width .4s ease}
.pbar-note{font-size:11px;color:#94a3b8;margin-top:4px}
.voca-recent{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.rec{font-size:11px;padding:4px 8px;background:#fff;border:1px solid #e2e8f0;border-radius:6px;color:#475569}
@media(prefers-color-scheme:dark){.rec{background:#1e293b;border-color:#475569;color:#cbd5e1}}
.pw-box{padding:12px 14px;background:#fef3c7;border-radius:8px;margin-bottom:14px}
@media(prefers-color-scheme:dark){.pw-box{background:#78350f}}
.pw-msg{font-size:13px;color:#92400e;margin-bottom:8px}
@media(prefers-color-scheme:dark){.pw-msg{color:#fde68a}}
.pw-row{display:flex;gap:8px;flex-wrap:wrap}
.pw-row input{flex:1;min-width:140px;padding:8px 10px;border:1px solid #d6d3d1;border-radius:6px;font-size:14px}
.pw-row button{padding:8px 16px;border:none;background:#2563eb;color:#fff;border-radius:6px;font-weight:600;cursor:pointer}
.rows{display:grid;gap:10px}
.row-item{padding:12px 14px;background:#f8fafc;border-radius:8px;border-left:4px solid #2563eb}
@media(prefers-color-scheme:dark){.row-item{background:#334155}}
.row-head{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
.row-title{font-weight:600}
.row-when{font-size:12px;color:#2563eb;font-weight:600;white-space:nowrap}
.row-fields{margin-top:6px;display:flex;flex-wrap:wrap;gap:4px 14px}
.field{font-size:12px;color:#475569}
@media(prefers-color-scheme:dark){.field{color:#cbd5e1}}
.row-links{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px}
.link-chip{display:inline-block;padding:5px 10px;background:#dbeafe;color:#1e40af;border-radius:6px;font-size:12px;font-weight:600;text-decoration:none}
.link-chip:hover{background:#bfdbfe}
@media(prefers-color-scheme:dark){.link-chip{background:#1e3a8a;color:#93c5fd}.link-chip:hover{background:#1d4ed8}}
.field b{color:#64748b;font-weight:600}
@media(prefers-color-scheme:dark){.field b{color:#94a3b8}}
.muted{text-align:center;padding:32px 16px;color:#64748b;font-size:14px}
.error{padding:14px 16px;background:#fee2e2;color:#991b1b;border-radius:8px;font-size:13px;line-height:1.5}
@media(prefers-color-scheme:dark){.error{background:#7f1d1d;color:#fca5a5}}
</style>
</head>
<body>
<header><div class="container">
<div class="logo">🐋</div>
<div class="header-title">고래영어 대시보드</div>
<div class="header-date" id="today-date"></div>
</div></header>

<div class="container">
<div class="tabs">
<button class="tab-btn active" data-tab="dashboard"><span class="tab-ico" style="background:#bfdbfe">🐋</span>대시보드</button>
<button class="tab-btn" data-tab="students"><span class="tab-ico" style="background:#bbf7d0">👥</span>학생 목록</button>
<button class="tab-btn" data-tab="attendance"><span class="tab-ico" style="background:#a5f3fc">✅</span>출석 현황</button>
<button class="tab-btn" data-tab="calendar"><span class="tab-ico" style="background:#bfdbfe">📅</span>월간 캘린더</button>
<!--EXTRA_TABS-->
</div>

<div id="pw-box" class="pw-box" hidden>
<div class="pw-msg" id="pw-msg">비밀번호를 입력하세요</div>
<div class="pw-row"><input id="pw-input" type="password" placeholder="비밀번호" autocomplete="current-password"><button id="pw-save" type="button">확인</button></div>
</div>

<div id="dashboard" class="tab-content active">
<div class="stats-grid">
<div class="stat-box"><div class="stat-label">등록된 학생</div><div class="stat-value" id="stat-students">-</div></div>
<div class="stat-box"><div class="stat-label">오늘 출석</div><div class="stat-value" id="stat-attendance">-</div></div>
<div class="stat-box"><div class="stat-label">이번 달 행사</div><div class="stat-value" id="stat-events">-</div></div>
</div>
<div class="card"><div class="card-title"><span class="title-ico" style="background:#bbf7d0">👥</span>최근 학생</div><div id="recent-students" class="student-list"><div class="muted">불러오는 중…</div></div></div>
</div>

<div id="students" class="tab-content">
<div class="card"><div class="card-title"><span class="title-ico" style="background:#bbf7d0">👥</span>학생 목록</div><div class="code-bar"><span class="code-note">아이들은 부모님 휴대폰 뒤 4자리로 보카 앱에 들어갑니다. 학습코드는 진도를 저장하는 열쇠라, 처음 들어올 때 자동으로 생깁니다</span><button id="issue-codes" type="button">코드 없는 학생에게 발급</button></div>
<div id="code-msg" class="code-msg" hidden></div>
<div id="students-list" class="student-list"><div class="muted">불러오는 중…</div></div></div>
</div>

<div id="attendance" class="tab-content">
<div class="card">
<div class="card-title"><span class="title-ico" style="background:#a5f3fc">✅</span>오늘 출석 체크</div>
<div id="save-msg" class="error" hidden></div>
<div id="attendance-list" class="check-list"><div class="muted">불러오는 중…</div></div>
</div>
</div>

<div id="calendar" class="tab-content">
<div class="card">
<div class="card-title"><span class="title-ico" style="background:#bfdbfe">📅</span><span id="calendar-title">캘린더</span></div>
<div class="weekdays"><div class="weekday">일</div><div class="weekday">월</div><div class="weekday">화</div><div class="weekday">수</div><div class="weekday">목</div><div class="weekday">금</div><div class="weekday">토</div></div>
<div id="calendar-grid" class="calendar"></div>
<div class="cal-legend"><span><b class="p">3</b> 출석</span><span><b class="a">1</b> 결석</span><span><i class="ev-chip"></i> 행사가 있는 날</span></div>
<div id="event-list" class="event-list"></div>
</div>
</div>
<!--EXTRA_PANELS-->
</div>

<script>
function esc(s) {
  return String(s == null ? '' : s)
    .split('&').join('&amp;')
    .split('<').join('&lt;')
    .split('>').join('&gt;')
    .split('"').join('&quot;');
}

function showError(el, message) {
  el.innerHTML = '<div class="error"><b>불러오지 못했습니다</b><br>' + esc(message) + '</div>';
}

function updateDate() {
  var today = new Date();
  document.getElementById('today-date').textContent =
    today.toLocaleDateString('ko-KR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

async function fetchAPI(endpoint) {
  try {
    var headers = {};
    var password = getPassword();
    // 한글 비밀번호는 그대로 헤더에 넣을 수 없어 인코딩해서 보낸다.
    if (password) headers['X-Dashboard-Password'] = encodeURIComponent(password);

    var response = await fetch('/api' + endpoint, { headers: headers });
    if (response.status === 401) {
      setPassword('');
      askPassword('비밀번호가 맞지 않습니다. 다시 입력해 주세요');
      return { success: false, error: '비밀번호가 필요합니다' };
    }
    return await response.json();
  } catch (error) {
    return { success: false, error: '서버에 연결하지 못했습니다 (' + error.message + ')' };
  }
}

var PW_KEY = 'gorae-dashboard-pw';

function getPassword() {
  try { return localStorage.getItem(PW_KEY) || ''; } catch (e) { return ''; }
}

function setPassword(value) {
  try {
    if (value) localStorage.setItem(PW_KEY, value);
    else localStorage.removeItem(PW_KEY);
  } catch (e) { /* 저장이 막힌 브라우저에서도 이번 사용은 되도록 넘어간다 */ }
}

var pendingMark = null;

function askPassword(message) {
  var box = document.getElementById('pw-box');
  document.getElementById('pw-msg').textContent = message;
  box.hidden = false;
  document.getElementById('pw-input').focus();
}

async function saveMark(student, status) {
  var password = getPassword();
  if (!password) return { needPassword: true };

  try {
    var response = await fetch('/api/attendance/mark', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // 한글 비밀번호는 그대로 헤더에 넣을 수 없어 인코딩해서 보낸다.
        'X-Dashboard-Password': encodeURIComponent(password),
      },
      body: JSON.stringify({ student: student, status: status }),
    });

    if (response.status === 401) {
      setPassword('');
      return { needPassword: true, wrong: true };
    }
    return await response.json();
  } catch (error) {
    return { success: false, error: '서버에 연결하지 못했습니다 (' + error.message + ')' };
  }
}

async function loadStudents() {
  var listEl = document.getElementById('students-list');
  var recentEl = document.getElementById('recent-students');
  var result = await fetchAPI('/students');

  if (!result || !result.success) {
    var message = (result && result.error) || '알 수 없는 오류';
    showError(listEl, message);
    showError(recentEl, message);
    return result;
  }

  var students = result.data || [];
  document.getElementById('stat-students').textContent = students.length;

  if (students.length === 0) {
    listEl.innerHTML = '<div class="muted">등록된 학생이 없습니다</div>';
    recentEl.innerHTML = '<div class="muted">등록된 학생이 없습니다</div>';
    return result;
  }

  function row(s) {
    // 번호가 비어 있는 학생은 4자리로 들어올 수 없으니 빨갛게 표시해 둔다.
    var phone = s.status === '퇴원생' ? ''
      : (s.phone4 ? ' · 번호 ' + esc(s.phone4) : ' · <span class="no-phone">학부모 연락처 없음</span>');
    return '<div class="student-item"><div>' +
      '<div class="student-name">' + esc(s.name) + '</div>' +
      '<div class="student-info">' + esc([s.grade, s.status].filter(Boolean).join(' · ')) + phone + '</div>' +
      '</div><span class="code-cell">' +
      (s.code ? '<span class="code-chip">' + esc(s.code) + '</span>' : '<span class="code-none">코드 없음</span>') +
      '<span class="badge">' + esc(s.status || '-') + '</span></span></div>';
  }

  listEl.innerHTML = students.map(row).join('');
  recentEl.innerHTML = students.slice(0, 5).map(row).join('');
  return result;
}

async function loadAttendance(studentsResult) {
  var el = document.getElementById('attendance-list');
  var result = await fetchAPI('/attendance/today');

  if (!result || !result.success) {
    showError(el, (result && result.error) || '알 수 없는 오류');
    return;
  }

  var marked = {};
  (result.data || []).forEach(function (r) { marked[r.student] = r.status; });
  document.getElementById('stat-attendance').textContent =
    (result.data || []).filter(function (a) { return a.status === '출석'; }).length;

  if (!studentsResult || !studentsResult.success) {
    showError(el, '학생 목록을 불러오지 못해 출석 체크를 만들 수 없습니다');
    return;
  }

  // 퇴원생은 매일 보는 체크 목록에 남길 필요가 없다.
  var students = (studentsResult.data || []).filter(function (s) { return s.status !== '퇴원생'; });
  if (students.length === 0) {
    el.innerHTML = '<div class="muted">출석을 체크할 학생이 없습니다</div>';
    return;
  }

  el.innerHTML = students.map(function (s) {
    var now = marked[s.name] || '';
    return '<div class="check-row" data-student="' + esc(s.name) + '">' +
      '<div><div class="student-name">' + esc(s.name) + '</div>' +
      '<div class="student-info">' + esc([s.grade, s.status].filter(Boolean).join(' · ')) + '</div></div>' +
      '<div class="check-btns">' +
      '<button type="button" class="chk' + (now === '출석' ? ' on-present' : '') + '" data-status="출석">출석</button>' +
      '<button type="button" class="chk' + (now === '결석' ? ' on-absent' : '') + '" data-status="결석">결석</button>' +
      '</div></div>';
  }).join('');
}

async function applyMark(row, status) {
  var buttons = row.querySelectorAll('.chk');
  buttons.forEach(function (b) { b.disabled = true; });
  var result = await saveMark(row.dataset.student, status);
  buttons.forEach(function (b) { b.disabled = false; });

  if (result.needPassword) {
    pendingMark = { row: row, status: status };
    askPassword(result.wrong
      ? '비밀번호가 맞지 않습니다. 다시 입력해 주세요'
      : '출석을 저장하려면 비밀번호가 필요합니다');
    return;
  }

  var saveMsg = document.getElementById('save-msg');
  if (!result.success) {
    saveMsg.textContent = '저장하지 못했습니다: ' + (result.error || '알 수 없는 오류');
    saveMsg.hidden = false;
    return;
  }

  saveMsg.hidden = true;
  document.getElementById('pw-box').hidden = true;
  buttons.forEach(function (b) {
    b.classList.remove('on-present', 'on-absent');
    if (b.dataset.status === status) {
      b.classList.add(status === '출석' ? 'on-present' : 'on-absent');
    }
  });
  document.getElementById('stat-attendance').textContent =
    document.querySelectorAll('#attendance-list .chk.on-present').length;
}

document.getElementById('attendance-list').addEventListener('click', function (e) {
  var btn = e.target.closest('button.chk');
  if (btn) applyMark(btn.closest('.check-row'), btn.dataset.status);
});

document.getElementById('pw-save').addEventListener('click', function () {
  var input = document.getElementById('pw-input');
  var value = input.value.trim();
  if (!value) return;

  setPassword(value);
  input.value = '';
  document.getElementById('pw-box').hidden = true;

  if (pendingMark) {
    var row = pendingMark.row;
    var status = pendingMark.status;
    pendingMark = null;
    applyMark(row, status);
  } else {
    loadAll();
  }
});

document.getElementById('pw-input').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') document.getElementById('pw-save').click();
});

async function loadCalendar() {
  var grid = document.getElementById('calendar-grid');
  var listEl = document.getElementById('event-list');
  var both = await Promise.all([fetchAPI('/calendar'), fetchAPI('/attendance/month')]);
  var result = both[0];
  var attResult = both[1];

  if (!result || !result.success) {
    showError(listEl, (result && result.error) || '알 수 없는 오류');
    return;
  }

  var events = result.data || [];
  var attendance = (attResult && attResult.success && attResult.data) || {};
  var today = new Date();
  var year = today.getFullYear();
  var month = today.getMonth();

  document.getElementById('calendar-title').textContent = year + '년 ' + (month + 1) + '월';

  var daysInMonth = new Date(year, month + 1, 0).getDate();
  var firstWeekday = new Date(year, month, 1).getDay();

  function localDate(y, m, d) {
    return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  var thisMonth = events.filter(function (e) {
    return e.date && e.date.slice(0, 7) === year + '-' + String(month + 1).padStart(2, '0');
  });
  document.getElementById('stat-events').textContent = thisMonth.length;

  var cells = [];
  for (var i = 0; i < firstWeekday; i++) {
    cells.push('<div class="calendar-day blank"></div>');
  }
  for (var day = 1; day <= daysInMonth; day++) {
    var key = localDate(year, month, day);
    var isToday = key === localDate(today.getFullYear(), today.getMonth(), today.getDate());
    var hasEvent = events.some(function (e) { return e.date && e.date.slice(0, 10) === key; });
    var cls = isToday ? ' today' : (hasEvent ? ' event' : '');

    var counts = attendance[key];
    var marks = '';
    if (counts && (counts.present || counts.absent)) {
      marks = '<span class="d-att">' +
        (counts.present ? '<b class="p">' + counts.present + '</b>' : '') +
        (counts.absent ? '<b class="a">' + counts.absent + '</b>' : '') +
        '</span>';
    }

    cells.push('<div class="calendar-day' + cls + '">' +
      '<span class="d-num">' + day + '</span>' + marks + '</div>');
  }
  grid.innerHTML = cells.join('');

  listEl.innerHTML = thisMonth.length === 0
    ? '<div class="muted">이번 달 일정이 없습니다</div>'
    : thisMonth.map(function (e) {
        return '<div class="event-row"><span class="event-date">' + esc(e.date.slice(5, 10)) + '</span>' +
          '<span>' + esc(e.title) + (e.kind ? ' (' + esc(e.kind) + ')' : '') + '</span></div>';
      }).join('');
}

function progressBar(label, pct, note, color) {
  var width = Math.max(0, Math.min(100, pct));
  return '<div class="pbar-item">' +
    '<div class="pbar-top"><span>' + label + '</span><b>' + width + '%</b></div>' +
    '<div class="pbar-track"><div class="pbar-fill" style="width:' + width + '%;background:' + color + '"></div></div>' +
    '<div class="pbar-note">' + esc(note) + '</div>' +
    '</div>';
}

async function loadVoca() {
  var el = document.getElementById('voca-progress');
  if (!el) return;

  var result = await fetchAPI('/voca/progress');
  if (!result || !result.success) {
    showError(el, (result && result.error) || '알 수 없는 오류');
    return;
  }

  var students = result.data || [];
  if (students.length === 0) {
    el.innerHTML = '<div class="muted">아직 보카 학습 기록이 없습니다. 학생이 앱에서 하루치를 끝내면 여기에 쌓입니다.</div>';
    return;
  }

  el.innerHTML = students.map(function (st) {
    var recent = st.records.map(function (r) {
      return '<span class="rec">' + esc((r.date || '').slice(5)) + ' · ' +
        esc(r.level) + ' ' + r.day + '일차 <b>' + r.correct + '/' + r.total + '</b></span>';
    }).join('');

    return '<div class="voca-row">' +
      '<div class="voca-name">' + esc(st.name) + '</div>' +
      '<div class="voca-bars">' +
        progressBar('수행률', st.doneRate, '최근 7일 중 ' + st.doneDays + '일 학습', '#2563eb') +
        progressBar('성취률', st.achieveRate, st.correct + ' / ' + st.total + ' 문항 정답', '#16a34a') +
      '</div>' +
      (recent ? '<div class="voca-recent">' + recent + '</div>' : '') +
      '</div>';
  }).join('');
}

var SPEAK_REPORT = 'https://a28008005-sketch.github.io/dailytest/speak/report.html?full=1&id=';
async function loadSpeaking() {
  var el = document.getElementById('speak-list');
  if (!el) return;
  var result = await fetchAPI('/speak/list');
  if (!result || !result.success) { showError(el, (result && result.error) || '알 수 없는 오류'); return; }
  var rows = result.data || [];
  if (!rows.length) { el.innerHTML = '<div class="muted">아직 말하기 숙제가 없습니다. 아이가 앱에서 읽기를 마치면 여기에 쌓입니다.</div>'; return; }
  var badge = function (v) {
    if (typeof v !== 'number') return '<span class="rec">점수 없음</span>';
    var c = v >= 85 ? '#16a34a' : v >= 70 ? '#ca8a04' : '#dc2626';
    return '<b style="color:' + c + '">' + Math.round(v) + '점</b>';
  };
  var st = { done: '완료', stopped: '중간에 멈춤', recording: '하는 중' };
  el.innerHTML = rows.map(function (r) {
    var link = SPEAK_REPORT + encodeURIComponent(r.id);
    return '<div class="voca-row" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px">' +
      '<a class="voca-name" href="' + link + '" target="_blank" rel="noopener" style="color:inherit">' + esc(r.name || '') + ' ▸</a>' +
      '<span class="rec">' + esc((r.date || '').slice(5)) + '</span>' +
      '<span class="rec">' + esc(r.level || '') + ' ' + esc(r.dayLabel || '') + '</span>' +
      badge(r.total) + (typeof r.alt === 'number' ? '<span class="rec">비교 ' + Math.round(r.alt) + '점</span>' : '') +
      '<span class="rec">읽기 ' + r.read + '/' + r.count + ' · AI 대화 ' + r.talk + '</span>' +
      '<span class="rec">' + (st[r.status] || esc(r.status || '')) + (r.durationSec ? ' · ' + Math.round(r.durationSec / 60) + '분' : '') + '</span>' +
      '<button type="button" class="rec" style="cursor:pointer;border:0" data-copy="' + link + '">주소 복사</button>' +
      '</div>';
  }).join('');
  el.querySelectorAll('[data-copy]').forEach(function (b) {
    b.onclick = function () {
      var t = b.getAttribute('data-copy');
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = '복사됨 ✓'; }, function () { prompt('주소를 복사하세요', t); });
    };
  });
}

async function loadTable(key) {
  var el = document.querySelector('[data-table="' + key + '"]');
  if (!el || el.dataset.loaded === 'yes') return;
  el.dataset.loaded = 'yes';

  var result = await fetchAPI('/table/' + key);
  if (!result || !result.success) {
    el.dataset.loaded = 'no';
    showError(el, (result && result.error) || '알 수 없는 오류');
    return;
  }

  var rows = result.data || [];
  if (rows.length === 0) {
    el.innerHTML = '<div class="muted">아직 등록된 내용이 없습니다</div>';
    return;
  }

  el.innerHTML = rows.map(function (r) {
    var fields = r.fields.map(function (f) {
      return '<span class="field"><b>' + esc(f.label) + '</b> ' + esc(f.value) + '</span>';
    }).join('');

    var links = (r.links || []).map(function (l) {
      return '<a class="link-chip" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
        esc(l.label) + ' 열기</a>';
    }).join('');

    return '<div class="row-item"><div class="row-head">' +
      '<span class="row-title">' + esc(r.heading) + '</span>' +
      (r.when ? '<span class="row-when">' + esc(r.when.slice(0, 10)) + '</span>' : '') +
      '</div>' +
      (fields ? '<div class="row-fields">' + fields + '</div>' : '') +
      (links ? '<div class="row-links">' + links + '</div>' : '') +
      '</div>';
  }).join('');
}

document.getElementById('issue-codes').addEventListener('click', async function () {
  var button = this;
  var msg = document.getElementById('code-msg');
  button.disabled = true;
  msg.hidden = false;
  msg.textContent = '발급하는 중…';

  var password = getPassword();
  var result;
  try {
    var response = await fetch('/api/voca/codes', {
      method: 'POST',
      headers: password ? { 'X-Dashboard-Password': encodeURIComponent(password) } : {},
    });
    result = await response.json();
  } catch (error) {
    result = { success: false, error: error.message };
  }
  button.disabled = false;

  if (!result || !result.success) {
    msg.textContent = '발급하지 못했습니다: ' + ((result && result.error) || '알 수 없는 오류');
    return;
  }
  msg.textContent = result.issued.length === 0
    ? '모든 학생이 이미 코드를 갖고 있습니다'
    : result.issued.length + '명에게 발급했습니다: ' +
      result.issued.map(function (x) { return x.name + ' ' + x.code; }).join(', ');

  loadStudents();
});

document.querySelectorAll('.tab-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
    document.querySelectorAll('.tab-content').forEach(function (c) { c.classList.remove('active'); });
    btn.classList.add('active');
    var tab = btn.dataset.tab;
    document.getElementById(tab).classList.add('active');
    // 나머지 표는 눌렀을 때 불러온다. 12개를 한꺼번에 부르면 첫 화면이 느려진다.
    if (document.querySelector('[data-table="' + tab + '"]')) loadTable(tab);
    if (tab === 'tasks') loadVoca();
    if (tab === 'speaking') loadSpeaking();
  });
});

async function loadAll() {
  // 비밀번호를 묻는 중이면 조회하지 않는다. 5분 자동 새로고침도 여기서 멈춘다.
  var box = document.getElementById('pw-box');
  if (box && !box.hidden && !getPassword()) return;

  loadCalendar();
  // 학생 목록은 한 번만 불러서 학생 탭과 출석 체크 목록이 함께 쓴다.
  loadAttendance(await loadStudents());

  var open = document.querySelector('.tab-btn.active');
  var openTable = open && document.querySelector('[data-table="' + open.dataset.tab + '"]');
  if (openTable) {
    openTable.dataset.loaded = 'no';
    loadTable(open.dataset.tab);
  }
}

async function boot() {
  updateDate();

  // 비밀번호를 걸어 두었는지 먼저 확인한다. 안 걸어 두었으면 묻지 않고 그냥 연다.
  var health = await fetch('/api/health')
    .then(function (r) { return r.json(); })
    .catch(function () { return null; });

  if (health && health.hasPassword && !getPassword()) {
    askPassword('대시보드를 보려면 비밀번호를 입력하세요');
    return;
  }
  loadAll();
}

boot();
setInterval(loadAll, 5 * 60 * 1000);
</script>
</body>
</html>`;

// 탭과 화면은 TABLES 하나만 고치면 따라오도록, 내보낼 때 끼워 넣는다.
function renderDashboard() {
  const tabs = TABLES.map(t =>
    '<button class="tab-btn" data-tab="' + t.key + '">' +
    iconTile(t.icon, t.color, 'tab-ico') + t.label + '</button>'
  ).join('');

  const panels = TABLES.map(t =>
    '<div id="' + t.key + '" class="tab-content">' +
    (t.key === 'tasks'
      ? '<div class="card"><div class="card-title">' +
        iconTile('🐳', '#a5f3fc', 'title-ico') + '보카 수행률 · 성취률</div>' +
        '<div id="voca-progress"><div class="muted">불러오는 중…</div></div></div>'
      : '') +
    '<div class="card">' +
    '<div class="card-title">' + iconTile(t.icon, t.color, 'title-ico') + t.label + '</div>' +
    '<div class="rows" data-table="' + t.key + '"><div class="muted">불러오는 중…</div></div>' +
    '</div></div>'
  ).join('');

  // 웨일리 스피킹: 아이들이 읽고 녹음한 숙제 (카톡 영상 대신)
  const speakTab = '<button class="tab-btn" data-tab="speaking">' + iconTile('🎙️', '#fbcfe8', 'tab-ico') + '말하기 숙제</button>';
  const speakPanel = '<div id="speaking" class="tab-content"><div class="card">' +
    '<div class="card-title">' + iconTile('🎙️', '#fbcfe8', 'title-ico') + '말하기 숙제 (데일리 읽기 · AI 대화)</div>' +
    '<div class="muted" style="margin-bottom:10px">이름을 누르면 점수와 아이 목소리를 문장별로 들을 수 있어요. 결과 주소는 부모님께 그대로 보내도 됩니다.</div>' +
    '<a href="https://a28008005-sketch.github.io/dailytest/speak/monthly.html" target="_blank" rel="noopener" style="display:inline-block;margin-bottom:12px;padding:10px 16px;border-radius:12px;background:#2f7bff;color:#fff;font-weight:800;text-decoration:none">📊 월간 분석지 뽑기</a>' +
    '<div id="speak-list"><div class="muted">불러오는 중…</div></div></div></div>';

  return dashboardHTML
    .replace('<!--EXTRA_TABS-->', speakTab + tabs)
    .replace('<!--EXTRA_PANELS-->', speakPanel + panels);
}

// ── AI 튜터 (문장 카드로 말하기 연습) ──
// 아이가 카드 문장을 말하면, 앱이 그 말(음성 인식 글자)을 여기로 보낸다.
// 워커가 AI에게 맞았는지 봐 달라고 묻고, 짧은 한국어 칭찬·힌트를 돌려준다.
// AI 열쇠(ANTHROPIC_API_KEY)는 워커 비밀값에만 있고 아이 기기에는 가지 않는다.
// 원생 코드가 맞아야만 AI를 부른다 — 주소만 아는 사람이 사용료를 쓰지 못하게.
// 한 문장 채점이라 가벼운 모델로 충분하다. 판정이 엉성하면 'claude-opus-5-5'로 올린다
// (그때는 아래 요청에 fallbacks: 'default' 와 anthropic-beta: server-side-fallback-2026-07-01 을 다시 넣는다)
const TUTOR_MODEL = 'claude-haiku-5-5';
const TUTOR_SYSTEM = [
  '너는 고래영어학원의 영어 말하기 선생님 "웨일리"다. 초등학생과 교재 문장 카드로 말하기 연습을 한다.',
  '매번 카드 한 장(질문, 목표 영어 문장, 한글 뜻)과 아이가 말한 내용이 주어진다.',
  '아이가 말한 내용은 휴대폰 음성 인식이 받아 적은 글자라서 철자·대소문자·문장부호가 틀리거나 비슷한 소리의 다른 단어로 적힐 수 있다. 그 정도는 감안해서 판단한다.',
  '',
  '판정 기준:',
  '- correct: 목표 문장과 뜻·구조가 같다. 축약형(It\'s / It is), 음성 인식의 사소한 오류, 이름·물건만 자연스럽게 바꾼 경우도 맞음으로 본다.',
  '- almost: 거의 맞았지만 단어 하나가 빠졌거나(a/the, be동사 등), 순서·형태가 하나 틀렸다.',
  '- retry: 많이 다르거나, 한국어로 말했거나, 아무 말도 알아들을 수 없다.',
  '',
  'reply_ko 쓰는 법:',
  '- 아이에게 소리 내어 읽어 줄 말이다. 한국어 반말이 아닌 다정한 존댓말("~해요")로 1~2문장, 60자 안쪽.',
  '- correct면 구체적으로 짧게 칭찬한다(무엇을 잘했는지). 매번 같은 말을 반복하지 않는다.',
  '- almost/retry면 무엇이 빠졌거나 틀렸는지 딱 하나만 짚는다. 정답 문장 전체를 말해 주지는 않는다(앱이 원어민 녹음으로 들려준다).',
  '- 아이가 질문을 하거나 엉뚱한 말을 하면 짧게 받아 주고 카드 문장으로 돌아오게 한다.',
  '- 영어 단어를 짚을 때는 영어 철자 그대로 쓴다(예: "a를 빼먹었어요").',
  '',
  'hint_en: almost/retry일 때 아이가 놓친 부분(단어 1~3개, 예: "a pen"). correct면 빈 문자열.',
].join('\n');

const TUTOR_SCHEMA = {
  type: 'object',
  properties: {
    result: { type: 'string', enum: ['correct', 'almost', 'retry'] },
    reply_ko: { type: 'string' },
    hint_en: { type: 'string' },
  },
  required: ['result', 'reply_ko', 'hint_en'],
  additionalProperties: false,
};

// 같은 아이가 문장마다 노션을 다시 뒤지지 않게, 확인된 코드는 잠깐 기억해 둔다.
const tutorCodeCache = new Map();
async function tutorStudent(env, code) {
  const key = String(code || '').trim().toUpperCase();
  const hit = tutorCodeCache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.student;
  const student = await findStudentByCode(env, key);
  if (!student.error) tutorCodeCache.set(key, { at: Date.now(), student });
  return student;
}

function clip(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }

async function tutorTurn(env, payload) {
  try {
    if (!env.ANTHROPIC_API_KEY) return { success: false, error: 'AI 열쇠(ANTHROPIC_API_KEY)가 워커에 등록되지 않았습니다' };
    const student = await tutorStudent(env, payload && payload.code);
    if (student.error) return { success: false, error: student.error };

    const card = (payload && payload.card) || {};
    const target = clip(card.a, 200);
    if (!target) return { success: false, error: '카드 정보가 없습니다' };
    const said = clip(payload.said, 200);
    const tries = Math.max(1, Math.min(5, Number(payload.tries) || 1));

    const lines = [
      '레벨: ' + clip(card.level, 10),
      card.qLang === 'ko'
        ? '과제: 한글 뜻을 보고 영어로 말하기 → "' + clip(card.q, 200) + '"'
        : '과제: 영어 질문에 대답하기 → 질문 "' + clip(card.q, 200) + '"',
      '목표 문장: ' + target,
      '한글 뜻: ' + clip(card.ko, 200),
      '이번이 ' + tries + '번째 시도',
      '아이가 말한 것(음성 인식): ' + (said ? '"' + said + '"' : '(아무 말도 인식되지 않음)'),
    ];

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2026-10-21',
      },
      body: JSON.stringify({
        model: TUTOR_MODEL,
        max_tokens: 2000,
        output_config: {
          effort: 'low', // 한 문장 채점이라 깊게 생각할 필요가 없고, 아이가 기다리지 않게 빠르게
          format: { type: 'json_schema', schema: TUTOR_SCHEMA },
        },
        system: TUTOR_SYSTEM,
        messages: [{ role: 'user', content: lines.join('\n') }],
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { success: false, error: 'AI 응답 오류 ' + res.status, detail: text.slice(0, 300) };
    }
    const data = await res.json();
    if (data.stop_reason === 'refusal' || data.stop_reason === 'max_tokens') {
      return { success: false, error: 'AI가 답을 만들지 못했습니다 (' + data.stop_reason + ')' };
    }
    const textBlock = (data.content || []).filter(b => b.type === 'text').pop();
    let out;
    try { out = JSON.parse(textBlock ? textBlock.text : ''); } catch (e) { out = null; }
    if (!out || !['correct', 'almost', 'retry'].includes(out.result)) {
      return { success: false, error: 'AI 답을 읽지 못했습니다' };
    }
    return {
      success: true,
      result: out.result,
      reply: clip(out.reply_ko, 160),
      hint: clip(out.hint_en, 60),
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ══════════════════════════════════════════════════════════════════
// 웨일리 스피킹 (데일리 읽기 + 발음 분석 + AI 자유 대화) — 카톡 영상 숙제를 대신한다
// ══════════════════════════════════════════════════════════════════
// 흐름: 앱이 /start 로 기록을 만들고 → 단어·문장마다 녹음(16kHz WAV)을 /assess 로 보내 발음 점수를 받고
//       가장 잘한 녹음(압축된 짧은 소리 파일)을 /clip 으로 올린다 → AI 대화 2~3문제 → /finish 로 마무리.
// 발음 점수: Azure 음성(발음 평가). 열쇠: AZURE_SPEECH_KEY, 지역: AZURE_SPEECH_REGION (예: koreacentral)
// AI 질문·피드백: Claude Haiku (ANTHROPIC_API_KEY)
// 기록: 원생관리 학원 클라우드(Supabase) records 표에 kind 'speaking' 으로 한 줄,
//       녹음은 같은 클라우드의 비공개 저장소 'speaking' 에 넣는다. (SUPABASE_SERVICE_KEY)
// 결과 보기: https://a28008005-sketch.github.io/dailytest/speak/report.html?id=… (아이디를 아는 사람만 열린다)

const SPEAK_BUCKET = 'speaking';
const SPEAK_MAX_CLIP = 3 * 1024 * 1024;     // 한 녹음 조각 최대 3MB (보통 50KB 안쪽)
const SPEAK_MAX_WAV = 2 * 1024 * 1024;      // 채점용 WAV 최대 2MB (16kHz 기준 약 60초)
const SPEAK_ID = /^spk-[a-z0-9]{20}$/;

function speakCloud(env) {
  const key = env.SUPABASE_SERVICE_KEY;
  if (!key) return null;
  const base = env.SUPABASE_URL || STAFF_CLOUD_URL;
  return { key, base, headers: staffCloudHeaders(key) };
}

async function speakGet(env, id) {
  const c = speakCloud(env);
  if (!c) throw new Error('학원 클라우드 열쇠(SUPABASE_SERVICE_KEY)가 없습니다');
  const res = await fetch(c.base + '/rest/v1/records?kind=eq.speaking&id=eq.' + encodeURIComponent(id) + '&select=data', { headers: c.headers });
  if (!res.ok) throw new Error('학원 클라우드 응답 ' + res.status);
  const row = (await res.json())[0];
  return row ? row.data : null;
}

async function speakPut(env, data) {
  const c = speakCloud(env);
  if (!c) throw new Error('학원 클라우드 열쇠(SUPABASE_SERVICE_KEY)가 없습니다');
  data.updatedAt = new Date().toISOString();
  const res = await fetch(c.base + '/rest/v1/records', {
    method: 'POST',
    headers: Object.assign({}, c.headers, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{ kind: 'speaking', id: data.id, data, deleted: false }]),
  });
  if (!res.ok) throw new Error('학원 클라우드 저장 실패 ' + res.status + ': ' + (await res.text()).slice(0, 200));
}

let speakBucketReady = false;
async function speakEnsureBucket(c) {
  if (speakBucketReady) return;
  const res = await fetch(c.base + '/storage/v1/bucket', {
    method: 'POST',
    headers: Object.assign({}, c.headers, { Authorization: 'Bearer ' + c.key }),
    body: JSON.stringify({ id: SPEAK_BUCKET, name: SPEAK_BUCKET, public: false, file_size_limit: SPEAK_MAX_CLIP }),
  });
  // 이미 있으면 400/409 가 오는데, 그것도 준비된 것이다.
  if (res.ok || res.status === 400 || res.status === 409) speakBucketReady = true;
  else throw new Error('녹음 저장소를 만들지 못했습니다 ' + res.status);
}

function speakNum(v) { if (v === null || v === undefined || v === '') return null; const n = Number(v); return Number.isFinite(n) ? Math.round(Math.max(0, Math.min(100, n)) * 10) / 10 : null; }

// 같은 아이디의 주인(학생 코드)을 잠깐 기억해 둔다. 녹음 조각마다 클라우드를 다시 읽지 않게.
const speakOwners = new Map();
async function speakOwnerOk(env, id, code) {
  if (!SPEAK_ID.test(String(id || ''))) return false;
  const want = String(code || '').trim().toUpperCase();
  if (speakOwners.get(id) === want) return true;
  const data = await speakGet(env, id);
  if (!data || data.code !== want) return false;
  speakOwners.set(id, want);
  return true;
}

// ── 1) 시작: 오늘 읽을 날짜로 기록 한 줄을 만든다 ──
async function speakStart(env, payload) {
  try {
    const student = await tutorStudent(env, payload && payload.code);
    if (student.error) return { success: false, error: student.error };
    const id = 'spk-' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    const data = {
      id,
      code: student.code,
      name: student.name,
      date: seoulToday(),
      startedAt: new Date().toISOString(),
      dayId: clip(payload.dayId, 40),
      dayLabel: clip(payload.dayLabel, 60),
      level: clip(payload.level, 20),
      status: 'recording',
      items: [],
      talk: [],
    };
    await speakPut(env, data);
    speakOwners.set(id, student.code);
    return { success: true, id, name: student.name };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 2) 발음 평가: 아이 녹음(WAV)을 Azure 에 보내 점수와 음소별 정확도를 받는다 ──
function azurePick(o, k) {
  if (!o) return undefined;
  if (o.PronunciationAssessment && o.PronunciationAssessment[k] !== undefined) return o.PronunciationAssessment[k];
  return o[k];
}

function azureNormalize(json, reference) {
  const best = (json.NBest || [])[0] || {};
  const words = (best.Words || []).map(w => ({
    w: String(w.Word || ''),
    acc: speakNum(azurePick(w, 'AccuracyScore')),
    err: String(azurePick(w, 'ErrorType') || 'None'),
    ph: (w.Phonemes || []).map(p => ({ p: String(p.Phoneme || ''), acc: speakNum(azurePick(p, 'AccuracyScore')) })),
  }));
  const scores = {
    pron: speakNum(azurePick(best, 'PronScore')),
    accuracy: speakNum(azurePick(best, 'AccuracyScore')),
    fluency: speakNum(azurePick(best, 'FluencyScore')),
    completeness: speakNum(azurePick(best, 'CompletenessScore')),
    prosody: speakNum(azurePick(best, 'ProsodyScore')),
  };
  return {
    success: true,
    heard: String(best.Display || json.DisplayText || ''),
    reference: reference || '',
    scores,
    words,
  };
}

async function azureRecognize(env, wav, assess) {
  const region = String(env.AZURE_SPEECH_REGION || 'koreacentral').trim();
  const url = 'https://' + region + '.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed';
  const headers = {
    'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY,
    'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
    Accept: 'application/json',
  };
  if (assess) headers['Pronunciation-Assessment'] = btoa(unescape(encodeURIComponent(JSON.stringify(assess))));
  const res = await fetch(url, { method: 'POST', headers, body: wav });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* 아래에서 오류로 다룬다 */ }
  return { ok: res.ok, status: res.status, json, text };
}

// 채점 엔진 — 워커 변수 SPEAK_ENGINE 으로 고른다
//  whale(학원 무료 음성 서버) | azure | speechsuper | compare(아이에게는 첫째 엔진 점수, 둘째는 선생님 비교용으로 같이 저장)
//  비우면: Azure 열쇠가 있으면 Azure, 없으면 웨일리 음성 서버
// 웨일리 음성 서버 주소: 워커 변수 WHALE_VOICE_URL (비우면 아래 기본 주소)
const WHALE_VOICE_DEFAULT = '';
function whaleUrl(env) { return String(env.WHALE_VOICE_URL || WHALE_VOICE_DEFAULT || '').replace(/\/+$/, ''); }
function speakEngines(env) {
  const has = { azure: Boolean(env.AZURE_SPEECH_KEY), whale: Boolean(whaleUrl(env)),
    speechsuper: Boolean(env.SPEECHSUPER_APP_KEY && env.SPEECHSUPER_SECRET_KEY) };
  const want = String(env.SPEAK_ENGINE || '').trim().toLowerCase();
  if (want === 'compare') {
    const two = ['azure', 'whale', 'speechsuper'].filter(k => has[k]);
    if (two.length >= 2) return { main: two[0], alt: two[1] };
  }
  if (has[want]) return { main: want, alt: null };
  const main = ['azure', 'whale', 'speechsuper'].find(k => has[k]) || null;
  return { main, alt: null };
}

// 웨일리 음성 서버 (Hugging Face 무료 서버에서 도는 공개 채점 엔진). 첫 요청에 잠에서 깨는 데 시간이 걸릴 수 있다.
async function whaleCall(env, path, wav, reference) {
  const form = new FormData();
  form.append('audio', new Blob([wav], { type: 'audio/wav' }), 'a.wav');
  if (reference) form.append('ref', reference);
  const headers = env.WHALE_VOICE_KEY ? { 'X-Whale-Key': env.WHALE_VOICE_KEY } : {};
  const res = await fetch(whaleUrl(env) + path, { method: 'POST', headers, body: form });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* 아래에서 오류 */ }
  if (!res.ok || !json) return { success: false, error: 'whale-' + res.status, message: text.slice(0, 200) };
  return json;
}
async function whaleAssess(env, wav, reference) {
  const r = await whaleCall(env, '/assess', wav, reference);
  if (!r.success) return r;
  return { success: true, engine: 'whale', heard: '', reference, scores: r.scores || {},
    words: (r.words || []).map(w => ({ w: String(w.w || ''), acc: speakNum(w.acc), err: String(w.err || 'None'),
      ph: (w.ph || []).map(p => ({ p: String(p.p || ''), acc: speakNum(p.acc) })) })) };
}
async function whaleTranscribe(env, wav) {
  const r = await whaleCall(env, '/transcribe', wav, '');
  if (!r.success) return r;
  return { success: true, engine: 'whale', heard: clip(r.heard, 300), reference: '', scores: {}, words: [] };
}
// Cloudflare 무료 AI(Workers AI)의 Whisper 로 받아쓰기. 워커 Settings → Bindings → Workers AI, 이름 AI
async function cfTranscribe(env, wav) {
  try {
    const out = await env.AI.run('@cf/openai/whisper', { audio: [...new Uint8Array(wav)] });
    const text = clip(out && (out.text || (out.result && out.result.text)), 300);
    if (!text) return { success: false, error: 'no-speech', message: '목소리를 알아듣지 못했어요' };
    return { success: true, engine: 'cloudflare', heard: text, reference: '', scores: {}, words: [] };
  } catch (e) {
    return { success: false, error: 'cf-ai', message: String(e && e.message || e).slice(0, 200) };
  }
}

// 아이가 [출발!]을 누르면 음성 서버를 미리 깨워 둔다 (기다리지 않게)
function whaleWake(env, ctx) {
  if (!whaleUrl(env)) return;
  const p = fetch(whaleUrl(env) + '/health').catch(() => null);
  if (ctx && ctx.waitUntil) ctx.waitUntil(p);
}

async function azureAssess(env, wav, reference) {
  // 정해진 문장이면 그 문장과 비교하고(대본 평가), 자유 대화면 대본 없이 평가한다.
  const full = {
    ReferenceText: reference,
    GradingSystem: 'HundredMark',
    Granularity: 'Phoneme',
    Dimension: 'Comprehensive',
    EnableMiscue: Boolean(reference),
    EnableProsodyAssessment: 'True',
    PhonemeAlphabet: 'IPA',
  };
  let r = await azureRecognize(env, wav, full);
  // 지역·버전에 따라 운율·IPA 를 못 받으면 기본 설정으로 한 번 더
  if (!r.ok && r.status === 400) {
    r = await azureRecognize(env, wav, { ReferenceText: reference, GradingSystem: 'HundredMark', Granularity: 'Phoneme', Dimension: 'Comprehensive', EnableMiscue: Boolean(reference) });
  }
  // 그래도 안 되면 글자만이라도 받는다 (자유 대화 피드백에 필요)
  if (!r.ok && !reference) r = await azureRecognize(env, wav, null);
  if (!r.ok) return { success: false, error: 'azure-' + r.status, message: (r.text || '').slice(0, 200) };
  if (!r.json || r.json.RecognitionStatus !== 'Success') {
    return { success: false, error: 'no-speech', message: '목소리를 알아듣지 못했어요', status: r.json && r.json.RecognitionStatus };
  }
  return Object.assign(azureNormalize(r.json, reference), { engine: 'azure' });
}

// SpeechSuper: 공식 예제(http_samples/python_http_sample)와 같은 방식으로 요청한다
async function sha1Hex(text) {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function superNormalize(json, reference) {
  const r = json && json.result;
  if (!r) return { success: false, error: 'speechsuper-' + ((json && (json.errId || json.error)) || 'empty'), message: String((json && json.error) || '').slice(0, 200) };
  const num = v => speakNum(v);
  const errType = w => {
    const t = String(w.dp_type || (w.scores && w.scores.dp_type) || '').toLowerCase();
    return t === 'omission' ? 'Omission' : t === 'insertion' ? 'Insertion' : t === 'mispronunciation' ? 'Mispronunciation' : 'None';
  };
  const words = (Array.isArray(r.words) ? r.words : []).map(w => {
    const sc = w.scores || {};
    return {
      w: String(w.word || ''),
      acc: num(sc.pronunciation != null ? sc.pronunciation : (sc.overall != null ? sc.overall : w.quality_score)),
      err: errType(w),
      ph: (Array.isArray(w.phonemes) ? w.phonemes : []).map(p => ({
        p: String(p.phoneme || ''),
        acc: num(p.pronunciation != null ? p.pronunciation : (p.quality_score != null ? p.quality_score : p.scores && p.scores.overall)),
      })),
    };
  });
  return {
    success: true,
    engine: 'speechsuper',
    heard: '',
    reference: reference || '',
    scores: {
      pron: num(r.overall),
      accuracy: num(r.pronunciation != null ? r.pronunciation : r.overall),
      fluency: num(r.fluency),
      completeness: num(r.integrity),
      prosody: num(r.rhythm),
    },
    words,
  };
}

async function superAssess(env, wav, reference) {
  if (!reference) return { success: false, error: 'speechsuper-needs-text' };
  const appKey = env.SPEECHSUPER_APP_KEY, secretKey = env.SPEECHSUPER_SECRET_KEY;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const userId = 'whale';
  // 낱말 하나는 단어 평가, 두 낱말 이상은 문장 평가
  const coreType = /\s/.test(reference.trim()) ? 'sent.eval.promax' : 'word.eval.promax';
  const params = {
    connect: { cmd: 'connect', param: { sdk: { version: 16777472, source: 9, protocol: 2 },
      app: { applicationId: appKey, sig: await sha1Hex(appKey + timestamp + secretKey), timestamp } } },
    start: { cmd: 'start', param: {
      app: { userId, applicationId: appKey, timestamp, sig: await sha1Hex(appKey + timestamp + userId + secretKey) },
      audio: { audioType: 'wav', channel: 1, sampleBytes: 2, sampleRate: 16000 },
      request: { coreType, refText: reference, tokenId: crypto.randomUUID().slice(0, 12) } } },
  };
  const form = new FormData();
  form.append('text', JSON.stringify(params));
  form.append('audio', new Blob([wav], { type: 'audio/wav' }), 'audio.wav');
  const res = await fetch('https://api.speechsuper.com/' + coreType, { method: 'POST', headers: { 'Request-Index': '0' }, body: form });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* 아래에서 오류 */ }
  if (!res.ok || !json) return { success: false, error: 'speechsuper-' + res.status, message: text.slice(0, 200) };
  return superNormalize(json, reference);
}

function runEngine(env, name, wav, reference) {
  if (name === 'speechsuper') return superAssess(env, wav, reference);
  if (name === 'whale') return whaleAssess(env, wav, reference);
  return azureAssess(env, wav, reference);
}

// 체험(?sample=1): 로그인 없이 240 Vol.1 Unit1 Day1 의 이 다섯 개만 채점한다. 사용료가 새지 않게 문장을 정해 둔다.
// 끄려면 워커 변수 SPEAK_SAMPLE = off
const SPEAK_SAMPLE_REFS = ['ruler', 'pencil case', 'backpack', 'What is it?', "It's an eraser."];

async function speakAssess(env, request) {
  try {
    const eng = speakEngines(env);
    if (!eng.main) return { success: false, error: 'not-configured', message: '발음 채점 엔진(웨일리 음성 서버 주소 또는 AZURE_SPEECH_KEY)이 워커에 없습니다' };
    const u = new URL(request.url);
    const reference = clip(u.searchParams.get('ref'), 300);
    if (String(u.searchParams.get('code') || '').trim().toUpperCase() === 'SAMPLE') {
      if (String(env.SPEAK_SAMPLE || '').toLowerCase() === 'off') return { success: false, error: 'sample-off', message: '지금은 체험을 쉬고 있어요' };
      if (!SPEAK_SAMPLE_REFS.includes(reference)) return { success: false, error: 'sample-only', message: '체험은 정해진 다섯 개만 채점해요' };
    } else {
      const student = await tutorStudent(env, u.searchParams.get('code'));
      if (student.error) return { success: false, error: student.error };
    }
    const wav = await request.arrayBuffer();
    if (wav.byteLength < 2000) return { success: false, error: 'too-short', message: '소리가 너무 짧아요' };
    if (wav.byteLength > SPEAK_MAX_WAV) return { success: false, error: 'too-long', message: '녹음이 너무 길어요' };

    // 자유 대화(대본 없음)는 말한 글자를 받는다:
    //  Azure 가 있으면 Azure → Cloudflare 무료 AI(워커 바인딩 AI) → 웨일리 음성 서버 받아쓰기(켜 둔 경우)
    if (!reference) {
      if (env.AZURE_SPEECH_KEY) return await azureAssess(env, wav, '');
      if (env.AI && env.AI.run) {
        const t = await cfTranscribe(env, wav);
        if (t.success || !whaleUrl(env)) return t;
      }
      if (whaleUrl(env)) return await whaleTranscribe(env, wav);
      return { success: false, error: 'not-configured', message: '자유 대화 받아쓰기 엔진이 없습니다' };
    }
    const [main, alt] = await Promise.all([
      runEngine(env, eng.main, wav, reference),
      eng.alt ? runEngine(env, eng.alt, wav, reference).catch(e => ({ success: false, error: e.message })) : null,
    ]);
    if (alt && alt.success) main.alt = { engine: alt.engine, scores: alt.scores, words: alt.words.map(w => ({ w: w.w, acc: w.acc, err: w.err })) };
    else if (alt) main.altError = alt.error;
    return main;
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 3) 원어민 소리: Azure 음성 합성 (같은 문장은 저장해 두고 다시 쓴다) ──
function xmlEsc(s) { return String(s).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c])); }

async function speakTts(env, request, ctx) {
  const u = new URL(request.url);
  const text = clip(u.searchParams.get('t'), 300);
  const slow = u.searchParams.get('slow') === '1';
  const ko = u.searchParams.get('lang') === 'ko';
  if (!text || (!env.AZURE_SPEECH_KEY && !(env.AI && env.AI.run))) return new Response('', { status: 404, headers: corsHeaders });
  const cacheKey = new Request('https://tts.cache/' + (ko ? 'ko' : 'en') + (slow ? '-slow' : '') + '/' + encodeURIComponent(text));
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return new Response(hit.body, { headers: Object.assign({}, corsHeaders, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=2592000' }) });
  }
  if (!env.AZURE_SPEECH_KEY) {
    // Azure 열쇠가 없으면 Cloudflare 무료 AI 음성으로 (느리게는 앱이 재생 속도로 조절)
    const bytes = ko ? null : await cfTts(env, text);
    if (!bytes) return new Response('', { status: 404, headers: corsHeaders });
    const out0 = new Response(bytes, { headers: Object.assign({}, corsHeaders, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=2592000' }) });
    if (cache) { const save = cache.put(cacheKey, out0.clone()); if (ctx && ctx.waitUntil) ctx.waitUntil(save); else await save; }
    return out0;
  }
  const region = String(env.AZURE_SPEECH_REGION || 'koreacentral').trim();
  const voice = ko ? 'ko-KR-SunHiNeural' : 'en-US-JennyNeural';
  const ssml = '<speak version="1.0" xml:lang="' + (ko ? 'ko-KR' : 'en-US') + '"><voice name="' + voice + '">' +
    '<prosody rate="' + (slow ? '-35%' : (ko ? '+5%' : '-8%')) + '">' + xmlEsc(text) + '</prosody></voice></speak>';
  const res = await fetch('https://' + region + '.tts.speech.microsoft.com/cognitiveservices/v1', {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'whale-speaking',
    },
    body: ssml,
  });
  if (!res.ok) return new Response('', { status: 502, headers: corsHeaders });
  const buf = await res.arrayBuffer();
  const out = new Response(buf, { headers: Object.assign({}, corsHeaders, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=2592000' }) });
  if (cache) {
    const save = cache.put(cacheKey, out.clone());
    if (ctx && ctx.waitUntil) ctx.waitUntil(save); else await save;
  }
  return out;
}

// Cloudflare Workers AI 음성: MeloTTS → 안 되면 Aura. 모델마다 돌려주는 모양이 달라서 소리 바이트로 맞춘다.
async function aiAudioBytes(out) {
  if (!out) return null;
  if (out instanceof ArrayBuffer) return out;
  if (ArrayBuffer.isView(out)) return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength);
  if (typeof ReadableStream !== 'undefined' && out instanceof ReadableStream) return await new Response(out).arrayBuffer();
  if (typeof out.audio === 'string') {
    const bin = atob(out.audio), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }
  if (out.audio) return aiAudioBytes(out.audio);
  return null;
}
async function cfTts(env, text) {
  if (!(env.AI && env.AI.run)) return null;
  const tries = [
    ['@cf/myshell-ai/melotts', { prompt: text, lang: 'en' }],
    ['@cf/deepgram/aura-1', { text, speaker: 'asteria', encoding: 'mp3' }],
  ];
  for (const [model, input] of tries) {
    try {
      const bytes = await aiAudioBytes(await env.AI.run(model, input));
      if (bytes && bytes.byteLength > 500) return bytes;
    } catch (e) { /* 다음 모델로 */ }
  }
  return null;
}

// ── 4) AI 영어 대화: 오늘 레슨을 각색한 짧은 대화문 (웨일리 ↔ 아이) ──
async function claudeJson(env, system, user, schema, maxTokens) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2026-10-21',
    },
    body: JSON.stringify({
      model: TUTOR_MODEL,
      max_tokens: maxTokens || 3000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!res.ok) throw new Error('AI 응답 오류 ' + res.status);
  const data = await res.json();
  if (data.stop_reason === 'refusal' || data.stop_reason === 'max_tokens') throw new Error('AI가 답을 만들지 못했습니다 (' + data.stop_reason + ')');
  const block = (data.content || []).filter(b => b.type === 'text').pop();
  return JSON.parse(block ? block.text : '');
}

const TALK_SYSTEM_Q = [
  '너는 고래영어학원의 영어 말하기 선생님 "웨일리"다. 초등학생이 오늘 배운 단어·문장을 다 읽은 뒤, 짧게 자유 대화를 한다.',
  '오늘 배운 내용을 바탕으로, 아이가 자기 이야기로 대답할 수 있는 영어 질문을 만든다.',
  '- 오늘 배운 문장 패턴을 그대로 써서 대답할 수 있는 질문이어야 한다(예: 오늘 "What color is this?"를 배웠으면 "What color is your bag?").',
  '- 레벨에 맞춰 쉽게. 240·파닉스는 아주 짧은 질문(5단어 안팎), 1240·1680은 이유를 한 번 더 물어도 된다.',
  '- 정답이 하나인 퀴즈가 아니라 아이 자신의 생활·생각을 묻는다. 개인정보(주소·전화·학교 이름)는 묻지 않는다.',
  '- hint_ko: 질문 뜻과 대답 시작 방법을 한국어로 한 문장(예: "네 가방은 무슨 색이야? → My bag is ~ 로 시작해 봐요").',
  '- example: 오늘 배운 표현을 쓴 짧은 모범 대답 한 문장.',
].join('\n');

const TALK_SYSTEM_F = [
  '너는 고래영어학원의 영어 말하기 선생님 "웨일리"다. 초등학생이 영어 질문에 말로 대답했고, 음성 인식이 받아 적은 글자가 주어진다.',
  '음성 인식은 철자·문장부호가 틀릴 수 있으니 감안한다. 아이가 한국어로 말했거나 아무 말이 없으면 그 상황에 맞게 다정하게 안내한다.',
  '- stars: 1~3. 질문에 맞는 영어로 대답했으면 2, 오늘 배운 표현을 문장으로 잘 썼으면 3, 단어만 말하거나 엉뚱하면 1.',
  '- praise_ko: 구체적인 칭찬 한 문장(무엇을 잘했는지). 존댓말("~해요"), 40자 안쪽.',
  '- better_en: 아이 대답을 살려서 자연스럽고 정확하게 고친 한 문장. 이미 완벽하면 아이 문장 그대로.',
  '- tip_ko: 고칠 점 하나만 짧게(예: "a를 넣으면 더 자연스러워요"). 고칠 게 없으면 빈 문자열.',
].join('\n');

const TALK_Q_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: { q: { type: 'string' }, hint_ko: { type: 'string' }, example: { type: 'string' } },
        required: ['q', 'hint_ko', 'example'],
        additionalProperties: false,
      },
    },
  },
  required: ['questions'],
  additionalProperties: false,
};
const TALK_F_SCHEMA = {
  type: 'object',
  properties: {
    stars: { type: 'integer', enum: [1, 2, 3] },
    praise_ko: { type: 'string' },
    better_en: { type: 'string' },
    tip_ko: { type: 'string' },
  },
  required: ['stars', 'praise_ko', 'better_en', 'tip_ko'],
  additionalProperties: false,
};

// AI 대화: 레벨별 아이 문장 수 — 파닉스 1 · 240 2 · 520 3 · 860 4 · 1240 5 · 1680 6
// 날마다 번갈아: 'ask' = 아이가 묻고 웨일리가 대답 / 'answer' = 웨일리가 묻고 아이가 대답
const DIALOG_TURNS = { phonics: 1, '파닉스': 1, Phonics: 1, '240': 2, '520': 3, '860': 4, '1240': 5, '1680': 6 };
function levelKey(level) { const k = String(level || '').replace(/^lv/, ''); return /파닉스|phonics/i.test(k) ? 'phonics' : k; }
function dialogTurns(level) { return DIALOG_TURNS[levelKey(level)] || 2; }
function dialogLines(level) { return dialogTurns(level) * 2; }
// 아이 문장 길이(단어 수) — 레벨에 맞게
const KID_WORDS = { phonics: [2, 6], '240': [3, 8], '520': [4, 10], '860': [5, 12], '1240': [6, 14], '1680': [7, 16] };
function kidWords(level) { return KID_WORDS[levelKey(level)] || [3, 9]; }
// 묻는 날 / 대답하는 날 — 레슨 번호(없으면 날짜)로 번갈아
function dialogMode(dayId, date) {
  const m = String(dayId || '').match(/(\d+)(?!.*\d)/);
  const n = m ? Number(m[1]) : Number(String(date || '').replace(/\D/g, '').slice(-2)) || 0;
  return n % 2 ? 'answer' : 'ask';
}

// 대화에 나오는 바다 친구들 (앱 speak/index.html SEA_CAST 와 같은 id) — 대화 상대는 웨일리 한 명, 나머지는 앱에서 칭찬할 때 나온다
const SEA_CAST = {
  whaley: { name: 'Whaley', ko: '웨일리', persona: 'a friendly blue whale teacher who loves singing and the sea' },
  crabby: { name: 'Crabby', ko: '크래비', persona: 'a tiny crab who is always hungry, a bit silly, and walks sideways' },
  tako: { name: 'Tako', ko: '타코', persona: 'an octopus with eight arms who loves drawing and colors and does many things at once' },
  shelly: { name: 'Shelly', ko: '셸리', persona: 'a slow, sleepy, wise turtle who is 100 years old' },
  pobi: { name: 'Pobi', ko: '포비', persona: 'a playful seal who loves balls, sports and clapping' },
  coco: { name: 'Coco', ko: '코코', persona: 'a clownfish who loves jokes and hiding in sea anemones' },
};
function levelCast() { return ['whaley']; }

const DIALOG_SYSTEM = [
  'You write a tiny, natural English conversation between a Korean elementary-school child (kid) and Whaley, a friendly whale who is the child\'s friend.',
  'The child practices TODAY\'S LESSON (words and sentences given by the user) inside a real, everyday chat — like two friends talking, not a textbook drill.',
  '',
  'MODE "ask": the KID asks every question and Whaley answers. q = kid line (a question), a = Whaley line (an answer).',
  'MODE "answer": WHALEY asks every question and the kid answers about their own life. q = Whaley line (a question), a = kid line (an answer).',
  '',
  'RULES',
  '1. Write EXACTLY the number of turns requested. Each turn = one question (q) + one answer (a).',
  '2. Turn 1 opens with a greeting inside q (e.g. "Hi, Whaley! How are you today?" / "Hi! How are you today?"). The LAST turn\'s a ends with a goodbye (e.g. "...See you tomorrow!" / "...Bye, Whaley!"). If there is only 1 turn, it is a greeting turn that also uses today\'s lesson if possible.',
  '3. Find the TOPIC of today\'s lesson (e.g. school things, food, weather, family, hobbies). Ask about the child\'s or Whaley\'s REAL life around that topic, not about pictures. Good: "What is in your pencil case?", "What do you need for school?", "Do you have a red pen?". Bad: "What is it?" asked again and again.',
  '4. Use today\'s sentence patterns and words in the questions and answers, but rephrase naturally. Never just list the lesson sentences one after another.',
  '5. Each question follows from the previous answer (a follow-up question), so the talk flows. Never repeat a question. Mix in small natural reactions (Wow!, Cool!, Me too!, That\'s nice!, Oh, I see.).',
  '6. Every q ends with "?". No a ends with "?". Each line is at most 2 short sentences. Use only very easy words besides today\'s words.',
  '7. Kid lines must be easy for the child to say aloud: KID_WORDS words long (count all words in the kid line).',
  '8. "picture": ONE simple English noun (or two-word noun like "pencil case") for the main object of that turn, chosen from the words in that turn, so the app can show a picture. Use "" for greetings, feelings or anything without a clear object.',
  '9. q_ko and a_ko: natural Korean meaning. title_ko: one short Korean line describing the scene.',
  '10. No personal information (real names, address, phone, school name).',
  '11. "card": when PICTURE CARDS are given, use them! A card is a real photo from the child\'s textbook. Set "card" to the card number (e.g. "014") when that turn talks about the photo, and make the q and a fit exactly what is in the photo (use the card\'s sentence pattern; small natural changes are fine, e.g. "What do you see?" -> "I see a puppy. It\'s so cute!"). Use DIFFERENT cards in different turns. Most turns should use a card; a greeting-only turn or a personal follow-up question may use "". Never invent a card number. Without PICTURE CARDS, always use "".',
  '',
  'EXAMPLE (mode "ask", 2 turns, lesson: "What do you have? / I have a pencil. / eraser, ruler"):',
  '{"title_ko":"웨일리의 필통 구경하기","turns":[{"q_en":"Hi, Whaley! What do you have in your pencil case?","q_ko":"안녕, 웨일리! 필통에 뭐가 있어?","a_en":"Hi! I have a pencil and a blue eraser.","a_ko":"안녕! 연필이랑 파란 지우개가 있어.","picture":"pencil case","card":""},{"q_en":"Cool! Do you have a ruler, too?","q_ko":"멋지다! 자도 있어?","a_en":"No, I don\'t. I need a ruler! See you tomorrow!","a_ko":"아니, 없어. 자가 필요해! 내일 봐!","picture":"ruler","card":""}]}',
  '',
  'EXAMPLE (mode "answer", 3 turns, lesson: "What do you like? / I like apples. / banana, milk"):',
  '{"title_ko":"웨일리와 좋아하는 간식 이야기","turns":[{"q_en":"Hi! How are you today?","q_ko":"안녕! 오늘 기분 어때?","a_en":"Hi, Whaley! I\'m great, thank you.","a_ko":"안녕, 웨일리! 아주 좋아, 고마워.","picture":"","card":""},{"q_en":"What snack do you like?","q_ko":"어떤 간식을 좋아해?","a_en":"I like apples and bananas.","a_ko":"나는 사과랑 바나나를 좋아해.","picture":"apple","card":""},{"q_en":"Yummy! Do you like milk, too?","q_ko":"맛있겠다! 우유도 좋아해?","a_en":"Yes, I do! Bye, Whaley!","a_ko":"응, 좋아해! 안녕, 웨일리!","picture":"milk","card":""}]}',
  '',
  'EXAMPLE WITH PICTURE CARDS (mode "answer", 2 turns, cards: 002 "What do you see?" -> "I see a puppy." / 003 "What do you see?" -> "I see an ant."):',
  '{"title_ko":"웨일리와 사진 보며 이야기하기","turns":[{"q_en":"Hi! Look at this picture. What do you see?","q_ko":"안녕! 이 사진 봐. 뭐가 보여?","a_en":"Hi, Whaley! I see a puppy.","a_ko":"안녕, 웨일리! 강아지가 보여.","picture":"puppy","card":"002"},{"q_en":"So cute! What do you see here?","q_ko":"귀엽다! 여기는 뭐가 보여?","a_en":"I see an ant. Bye, Whaley!","a_ko":"개미가 보여. 안녕, 웨일리!","picture":"ant","card":"003"}]}',
].join('\n');
const DIALOG_SCHEMA = {
  type: 'object',
  properties: {
    title_ko: { type: 'string' },
    turns: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          q_en: { type: 'string' }, q_ko: { type: 'string' }, a_en: { type: 'string' }, a_ko: { type: 'string' }, picture: { type: 'string' }, card: { type: 'string' },
        },
        required: ['q_en', 'q_ko', 'a_en', 'a_ko', 'picture', 'card'],
        additionalProperties: false,
      },
    },
  },
  required: ['title_ko', 'turns'],
  additionalProperties: false,
};

// 묻고-답하기 짝 → 앱이 쓰는 줄 모양 (대화 순서대로). ask: 아이 → 웨일리 / answer: 웨일리 → 아이
function turnsToLines(turns, mode) {
  const lines = [];
  turns.forEach(t => {
    const pic = clip(t.picture || '', 30).toLowerCase().replace(/[^a-z ]/g, '').trim();
    const q = { en: t.q_en, ko: t.q_ko || '', pic }, a = { en: t.a_en, ko: t.a_ko || '' };
    if (t.card) q.card = a.card = t.card;
    if (mode === 'answer') lines.push(Object.assign({ who: 'whaley' }, q), Object.assign({ who: 'kid', to: 'whaley' }, a));
    else lines.push(Object.assign({ who: 'kid', to: 'whaley' }, q), Object.assign({ who: 'whaley' }, a));
  });
  return lines;
}
const wordCount = s => String(s || '').split(/\s+/).filter(w => /[a-z]/i.test(w)).length;
const normQ = s => String(s || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
// AI 대화 검사: 개수·물음표·길이·반복 — 어긋나면 버리고 다시 만든다
function cleanDialog(out, turnsN, mode, level, cards) {
  const nos = new Set((cards || []).map(c => c.no));
  const ok = t => t && /[a-z]/i.test(t) && !/[가-힣]/.test(t);
  const raw = (out && Array.isArray(out.turns) ? out.turns : []).map(t => ({
    q_en: clip(t.q_en, 200).trim(), q_ko: clip(t.q_ko, 200), a_en: clip(t.a_en, 200).trim(), a_ko: clip(t.a_ko, 200), picture: clip(t.picture, 30),
    card: nos.has(String(t.card || '').trim()) ? String(t.card).trim() : '',
  }));
  if (raw.length < turnsN) return null;
  const turns = raw.slice(0, turnsN), [, maxW] = kidWords(level), seen = new Set();
  for (const t of turns) {
    if (!ok(t.q_en) || !ok(t.a_en)) return null;
    if (!/\?\s*$/.test(t.q_en) || /\?\s*$/.test(t.a_en)) return null;
    const kid = mode === 'answer' ? t.a_en : t.q_en;
    if (wordCount(kid) > maxW + 3) return null;
    const k = normQ(t.q_en); if (seen.has(k)) return null; seen.add(k);
  }
  // 카드가 있으면 사진을 꼭 쓰고(2턴이면 1장, 그 이상은 절반 이상), 같은 사진은 한 번만
  if (nos.size) {
    const used = turns.map(t => t.card).filter(Boolean);
    if (used.length < Math.min(nos.size, Math.max(1, Math.ceil(turnsN / 2))) || new Set(used).size !== used.length) return null;
  }
  return { title: clip(out.title_ko, 60) || '웨일리와 영어 대화', lines: turnsToLines(turns, mode) };
}

// AI 가 안 될 때: 오늘 배운 묻고-답하기 짝 + 기본 일상 대화로, 인사 → 레슨 → 끝인사
const DAILY = [
  { q: 'How are you today?', qk: '오늘 기분 어때?', a: "I'm great, thank you!", ak: '아주 좋아, 고마워!', pic: '' },
  { q: 'What is your favorite color?', qk: '제일 좋아하는 색이 뭐야?', a: 'My favorite color is blue.', ak: '제일 좋아하는 색은 파란색이야.', pic: '' },
  { q: 'What did you eat for lunch?', qk: '점심에 뭐 먹었어?', a: 'I ate rice and soup.', ak: '밥이랑 국 먹었어.', pic: 'rice' },
  { q: 'How is the weather today?', qk: '오늘 날씨 어때?', a: "It's sunny and warm.", ak: '맑고 따뜻해.', pic: 'sun' },
  { q: 'What do you like to do after school?', qk: '학교 끝나고 뭐 하는 걸 좋아해?', a: 'I like to play soccer with my friends.', ak: '친구들이랑 축구하는 걸 좋아해.', pic: 'soccer' },
  { q: 'Do you like animals?', qk: '동물 좋아해?', a: 'Yes, I do. I like dogs.', ak: '응, 좋아해. 강아지를 좋아해.', pic: 'dog' },
];
function textbookDialog(items, turnsN, mode, cards) {
  const sents = items.filter(x => x && x.en && x.kind !== 'word');
  const qa = [], seen = new Set();
  // 센텐스뱅크 카드: 사진 한 장 = 묻고-답하기 한 짝 (대답이 같은 카드는 건너뛴다)
  const seenA = new Set();
  for (const c of cards || []) {
    if (!c.q || !c.a || seenA.has(normQ(c.a))) continue;
    seenA.add(normQ(c.a));
    qa.push({ q: c.q, qk: '', a: c.a, ak: c.ko || '', pic: '', card: c.no });
  }
  if (qa.length) seen.add('__cards__');
  for (let i = 0; !seen.has('__cards__') && i + 1 < sents.length; i++) {
    if (/\?$/.test(sents[i].en) && !/\?$/.test(sents[i + 1].en) && !seen.has(normQ(sents[i].en))) {
      seen.add(normQ(sents[i].en));
      qa.push({ q: sents[i].en, qk: sents[i].ko || '', a: sents[i + 1].en, ak: sents[i + 1].ko || '', pic: '' }); i++;
    }
  }
  const pick = [];
  if (turnsN >= 3 || !qa.length) pick.push(DAILY[0]); // 인사 대화
  for (const x of qa) if (pick.length < turnsN) pick.push(x);
  for (const x of DAILY.slice(1)) if (pick.length < turnsN) pick.push(x);
  const turns = pick.slice(0, turnsN).map(x => ({ q_en: x.q, q_ko: x.qk, a_en: x.a, a_ko: x.ak, picture: x.pic, card: x.card || '' }));
  // 같은 질문이 이어지면 "이건?" 으로 자연스럽게
  turns.forEach((t, i) => { if (i && normQ(t.q_en) === normQ(turns[i - 1].q_en.replace(/^(Wow|Cool|Oh, I see)[.!]?\s*/, ''))) { t.q_en = 'And this one? ' + t.q_en; t.q_ko = t.q_ko ? '이건? ' + t.q_ko : '이건?'; } });
  const first = turns[0], last = turns[turns.length - 1];
  first.q_en = (mode === 'answer' ? 'Hi! ' : 'Hi, Whaley! ') + first.q_en; first.q_ko = '안녕' + (mode === 'answer' ? '! ' : ', 웨일리! ') + first.q_ko;
  turns.slice(1).forEach((t, i) => { t.q_en = ['Wow! ', 'Cool! ', 'Oh, I see. '][i % 3] + t.q_en; });
  if (first.card && /\?$/.test(first.q_en)) { first.q_en = first.q_en.replace(/^(Hi, Whaley! |Hi! )/, '$1Look at this picture. '); first.q_ko = first.q_ko.replace(/^(안녕, 웨일리! |안녕! )/, '$1이 사진 봐. '); }
  last.a_en = last.a_en.replace(/[.!]?\s*$/, '.') + (mode === 'answer' ? ' Bye, Whaley!' : ' See you tomorrow!');
  last.a_ko = last.a_ko + (mode === 'answer' ? ' 안녕, 웨일리!' : ' 내일 봐!');
  return { title: '오늘 배운 표현으로 웨일리와 이야기하기', lines: turnsToLines(turns, mode) };
}

async function llamaJson(env, system, user, temperature) {
  const res = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
    messages: [
      { role: 'system', content: system + '\n\nOutput ONE JSON object only, no other text. Shape: {"title_ko":"...","turns":[{"q_en":"...","q_ko":"...","a_en":"...","a_ko":"...","picture":"...","card":"..."}]}' },
      { role: 'user', content: user },
    ],
    max_tokens: 1800,
    temperature: temperature == null ? 0.6 : temperature,
  });
  const r = res && (res.response !== undefined ? res.response : res.result && res.result.response);
  if (r && typeof r === 'object') return r;
  const t = String(r || '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  return JSON.parse(t.slice(a, b + 1));
}

async function speakDialog(env, payload) {
  const level = clip(payload.level, 20);
  const turnsN = dialogTurns(level), n = turnsN * 2, cast = levelCast(level);
  const items = (Array.isArray(payload.items) ? payload.items : []).slice(0, 40)
    .map(x => (typeof x === 'string' ? { en: clip(x, 160), kind: 'sent' } : { en: clip(x.en, 160), ko: clip(x.ko, 160), kind: x.kind === 'word' ? 'word' : 'sent' }))
    .filter(x => x.en);
  const dayId = clip(payload.dayId, 40);
  // 센텐스뱅크 카드 (240 이상): { no, q, a, ko } — q 는 영어 질문, a 는 영어 대답(없을 수 있음)
  const cards = levelKey(level) === 'phonics' ? [] : (Array.isArray(payload.cards) ? payload.cards : []).slice(0, 14).map(c => ({
    no: String(c && c.no || '').trim(), q: clip(c && c.q, 160).trim(), a: clip(c && c.a, 160).trim(), ko: clip(c && c.ko, 160),
  })).filter(c => /^\d{3,4}$/.test(c.no) && c.q && /\?\s*$/.test(c.q) && !/[가-힣]/.test(c.q + c.a));
  const mode = payload.dialogMode === 'ask' || payload.dialogMode === 'answer' ? payload.dialogMode : dialogMode(dayId, seoulToday());
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const key = new Request('https://dialog.cache/v6/' + encodeURIComponent(dayId || items.map(x => x.en).join('|').slice(0, 200)) + '/' + mode + '/' + turnsN + '/' + cards.map(c => c.no).join('.'));
  if (cache && dayId) {
    const hit = await cache.match(key);
    if (hit) return Object.assign(await hit.json(), { cached: true });
  }
  const [minW, maxW] = kidWords(level);
  const user = 'MODE: "' + mode + '"\nTURNS: ' + turnsN + '\nLEVEL: ' + level + '\nKID_WORDS: ' + minW + '-' + maxW + ' words per kid line\n' +
    'TODAY\'S LESSON (words and sentences):\n- ' + items.map(x => x.en + (x.ko ? ' (' + x.ko + ')' : '')).join('\n- ') +
    (cards.length ? '\nPICTURE CARDS (textbook photos; card number: question -> answer shown in the photo):\n- ' + cards.map(c => c.no + ': ' + c.q + (c.a ? ' -> ' + c.a : '') + (c.ko ? ' (' + c.ko + ')' : '')).join('\n- ') : '');
  let dlg = null, engine = 'textbook';
  try {
    if (env.ANTHROPIC_API_KEY) { dlg = cleanDialog(await claudeJson(env, DIALOG_SYSTEM, user, DIALOG_SCHEMA, 4000), turnsN, mode, level, cards); if (dlg) engine = 'claude'; }
  } catch (e) { dlg = null; }
  if (!dlg && env.AI && env.AI.run) {
    for (const temp of [0.6, 0.4]) { // 규칙에 어긋나면 한 번 더
      try { dlg = cleanDialog(await llamaJson(env, DIALOG_SYSTEM, user, temp), turnsN, mode, level, cards); } catch (e) { dlg = null; }
      if (dlg) { engine = 'cloudflare'; break; }
    }
  }
  if (!dlg) { dlg = textbookDialog(items, turnsN, mode, cards); engine = 'textbook'; }
  const out = { success: dlg.lines.length >= 2, title: dlg.title, lines: dlg.lines, cast, mode, order: mode === 'answer' ? 'whaley' : 'kid', engine, count: n };
  if (out.success && cache && dayId && engine !== 'textbook') {
    try { await cache.put(key, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=604800' } })); } catch (e) { /* 다음에 다시 */ }
  }
  return out;
}

async function speakTalk(env, payload) {
  try {
    const student = await tutorStudent(env, payload && payload.code);
    if (student.error) return { success: false, error: student.error };
    if (payload.mode === 'dialog') return await speakDialog(env, payload);
    if (!env.ANTHROPIC_API_KEY) return { success: false, error: 'not-configured' };
    const level = clip(payload.level, 20);

    if (payload.mode === 'questions') {
      const n = Math.max(2, Math.min(3, Number(payload.count) || 3));
      const items = (Array.isArray(payload.items) ? payload.items : []).slice(0, 40).map(s => clip(s, 160)).filter(Boolean);
      const user = '레벨: ' + level + '\n질문 개수: ' + n + '\n오늘 배운 단어·문장:\n- ' + items.join('\n- ');
      const out = await claudeJson(env, TALK_SYSTEM_Q, user, TALK_Q_SCHEMA, 3000);
      const questions = (out.questions || []).slice(0, n).map(q => ({ q: clip(q.q, 160), hint: clip(q.hint_ko, 160), example: clip(q.example, 160) }))
        .filter(q => q.q);
      if (!questions.length) return { success: false, error: 'AI 질문을 만들지 못했습니다' };
      return { success: true, questions };
    }

    const user = [
      '레벨: ' + level,
      '질문: ' + clip(payload.question, 200),
      '모범 대답 예: ' + clip(payload.example, 200),
      '아이가 말한 것(음성 인식): ' + (clip(payload.answer, 300) ? '"' + clip(payload.answer, 300) + '"' : '(인식된 말 없음)'),
    ].join('\n');
    const out = await claudeJson(env, TALK_SYSTEM_F, user, TALK_F_SCHEMA, 2000);
    return {
      success: true,
      stars: [1, 2, 3].includes(out.stars) ? out.stars : 2,
      praise: clip(out.praise_ko, 120),
      better: clip(out.better_en, 200),
      tip: clip(out.tip_ko, 120),
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 5) 녹음 조각 올리기 / 듣기 ──
async function speakClipPut(env, request) {
  try {
    const u = new URL(request.url);
    const id = u.searchParams.get('id');
    const n = Number(u.searchParams.get('n'));
    if (!Number.isInteger(n) || n < 0 || n > 80) return { success: false, error: '조각 번호가 올바르지 않습니다' };
    if (!(await speakOwnerOk(env, id, u.searchParams.get('code')))) return { success: false, error: '기록을 찾을 수 없습니다' };
    const body = await request.arrayBuffer();
    if (body.byteLength < 200 || body.byteLength > SPEAK_MAX_CLIP) return { success: false, error: '녹음 크기가 올바르지 않습니다' };
    const type = String(request.headers.get('content-type') || 'audio/webm').split(';')[0];
    if (!/^audio\/(webm|mp4|ogg|wav|mpeg|aac|x-m4a)$/.test(type)) return { success: false, error: '소리 파일만 올릴 수 있습니다' };
    const c = speakCloud(env);
    await speakEnsureBucket(c);
    const res = await fetch(c.base + '/storage/v1/object/' + SPEAK_BUCKET + '/' + id + '/' + n, {
      method: 'POST',
      headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': type, 'x-upsert': 'true' },
      body,
    });
    if (!res.ok) return { success: false, error: '녹음 저장 실패 ' + res.status };
    return { success: true, n };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function speakClipGet(env, request) {
  const u = new URL(request.url);
  const id = u.searchParams.get('id');
  const n = Number(u.searchParams.get('n'));
  if (!SPEAK_ID.test(String(id || '')) || !Number.isInteger(n) || n < 0 || n > 80) return new Response('', { status: 404, headers: corsHeaders });
  const c = speakCloud(env);
  if (!c) return new Response('', { status: 404, headers: corsHeaders });
  const res = await fetch(c.base + '/storage/v1/object/authenticated/' + SPEAK_BUCKET + '/' + id + '/' + n, {
    headers: { apikey: c.key, Authorization: 'Bearer ' + c.key },
  });
  if (!res.ok) return new Response('', { status: 404, headers: corsHeaders });
  return new Response(res.body, {
    headers: Object.assign({}, corsHeaders, {
      'Content-Type': res.headers.get('content-type') || 'audio/webm',
      'Cache-Control': 'private, max-age=86400',
    }),
  });
}

// ── 6) 마무리: 점수·문장별 결과·AI 대화를 기록에 넣는다 ──
function cleanScores(s) {
  s = s || {};
  return { pron: speakNum(s.pron), accuracy: speakNum(s.accuracy), fluency: speakNum(s.fluency), completeness: speakNum(s.completeness), prosody: speakNum(s.prosody) };
}

function speakSummary(items) {
  const dims = ['pron', 'accuracy', 'fluency', 'completeness', 'prosody'];
  const avg = {};
  for (const d of dims) {
    const vals = items.map(it => it.scores && it.scores[d]).filter(v => typeof v === 'number');
    avg[d] = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null;
  }
  const main = dims.map(d => avg[d]).filter(v => typeof v === 'number');
  avg.total = main.length ? Math.round(main.reduce((a, b) => a + b, 0) / main.length * 10) / 10 : null;
  return avg;
}

async function speakFinish(env, payload) {
  try {
    const id = payload && payload.id;
    const data = SPEAK_ID.test(String(id || '')) ? await speakGet(env, id) : null;
    if (!data || data.code !== String(payload.code || '').trim().toUpperCase()) return { success: false, error: '기록을 찾을 수 없습니다' };

    const items = (Array.isArray(payload.items) ? payload.items : []).slice(0, 60).map(it => ({
      kind: it.kind === 'word' ? 'word' : 'sent',
      en: clip(it.en, 200),
      ko: clip(it.ko, 200),
      tries: Math.max(0, Math.min(99, Number(it.tries) || 0)),
      clip: Number.isInteger(it.clip) ? it.clip : null,
      scores: cleanScores(it.scores),
      words: (Array.isArray(it.words) ? it.words : []).slice(0, 40).map(w => {
        const o = { w: clip(w.w, 40), acc: speakNum(w.acc), err: clip(w.err, 20) };
        // 소리(음소)별 점수: 월간 분석지의 '약한 소리'에 쓴다. [소리, 점수]
        if (Array.isArray(w.ph)) o.ph = w.ph.slice(0, 16).map(p => [clip(p[0] != null ? p[0] : p.p, 4), speakNum(p[1] != null ? p[1] : p.acc)]).filter(p => p[0]);
        return o;
      }),
      // 비교 모드: 다른 엔진(SpeechSuper) 점수
      alt: it.alt && it.alt.scores ? {
        engine: clip(it.alt.engine, 20),
        scores: cleanScores(it.alt.scores),
        words: (Array.isArray(it.alt.words) ? it.alt.words : []).slice(0, 40).map(w => ({ w: clip(w.w, 40), acc: speakNum(w.acc), err: clip(w.err, 20) })),
      } : undefined,
    }));
    // AI 영어 대화: 웨일리 대사(ai) → 아이 대사(kid, 녹음·발음 점수)
    const talk = (Array.isArray(payload.talk) ? payload.talk : []).slice(0, 6).map(t => ({
      who: SEA_CAST[t.who] ? t.who : undefined,
      order: t.order === 'kid' ? 'kid' : t.order === 'whaley' ? 'whaley' : undefined,
      scene: clip(t.scene, 30).replace(/[^a-z ]/gi, '').trim() || undefined,
      card: /^\d{3,4}$/.test(String(t.card || '')) ? String(t.card) : undefined,
      ai: clip(t.ai || t.q, 200),
      aiKo: clip(t.aiKo, 200),
      kid: clip(t.kid, 200),
      kidKo: clip(t.kidKo, 200),
      tries: Math.max(0, Math.min(99, Number(t.tries) || 0)),
      clip: Number.isInteger(t.clip) ? t.clip : null,
      scores: cleanScores(t.scores),
      words: (Array.isArray(t.words) ? t.words : []).slice(0, 30).map(w => {
        const o = { w: clip(w.w, 40), acc: speakNum(w.acc), err: clip(w.err, 20) };
        if (Array.isArray(w.ph)) o.ph = w.ph.slice(0, 16).map(p => [clip(p[0], 4), speakNum(p[1])]).filter(p => p[0]);
        return o;
      }),
    }));

    Object.assign(data, {
      items,
      talk,
      summary: speakSummary(items),
      engine: speakEngines(env).main || '',
      kind: payload.kind === 'free' ? 'free' : 'homework',
      dialogTitle: clip(payload.dialogTitle, 60) || undefined,
      avatar: payload.avatar ? cleanLook(payload.avatar) : data.avatar,
      dialogAudio: payload.dialogAudio ? 80 : undefined, // 아이 질문 + 친구 대답을 이어 붙인 대화 음성 (80번 조각)
      altSummary: items.some(it => it.alt) ? Object.assign(speakSummary(items.filter(it => it.alt).map(it => it.alt)), { engine: (items.find(it => it.alt).alt.engine) }) : undefined,
      read: items.filter(it => it.tries > 0).length,
      total: items.length,
      durationSec: smallInt(payload.durationSec, 86399),
      status: payload.status === 'stopped' ? 'stopped' : 'done',
      finishedAt: new Date().toISOString(),
    });
    await speakPut(env, data);
    // 가끔 한 번씩 60일 지난 녹음을 정리한다 (점수 기록은 남김)
    if (Math.random() < 0.15) { try { await speakCleanup(env); } catch (e) { /* 다음에 다시 */ } }
    // 오늘 얻은 진주 (하루 최대 PEARL.dayCap)
    let pearls = null;
    try {
      const today = await speakRows(env, '&data->>code=eq.' + encodeURIComponent(data.code) + '&data->>date=eq.' + encodeURIComponent(data.date));
      const sum = today.filter(r => r.id !== id).reduce((a, r) => a + sessionPearls(r), 0);
      pearls = Math.max(0, Math.min(PEARL.dayCap, sum + sessionPearls(data)) - Math.min(PEARL.dayCap, sum));
    } catch (e) { pearls = null; }
    return { success: true, id, summary: data.summary, pearls };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 내 캐릭터(학생증) · 진주 🦪 상점 ──
// 진주는 스피킹 앱 안의 꾸미기용 보상이다. 고래 포인트(마켓데이, 1P=10원)와 서로 바꿀 수 있다.
//  · 진주 10개 ↔ 고래 포인트 1P (양쪽 같은 비율이라 오가며 늘릴 수 없다)
//  · 진주 → 포인트는 한 달에 최대 50P(500원)까지 · 포인트 → 진주는 가진 포인트만큼
//  · 바꾼 기록은 원생관리 '고래 포인트'에 한 줄씩(source: whaley-pearl) 남아 원장님이 본다
// 모은 진주는 연습 기록에서 다시 계산하고(조작 불가), 쓴 진주·산 물건만 따로 저장한다.
//  · 숙제·자유 학습 끝까지 10, 중간에 멈춰도 읽었으면 3 · AI 대화 한 줄 말할 때마다 2 · 90점 넘은 단어·문장마다 1
//  · 하루 최대 60, 처음 시작 선물 30
const PEARL = { done: 10, stopped: 3, talk: 2, great: 1, greatAt: 90, dayCap: 60, starter: 30 };
const PEARL_X = { perPoint: 10, monthCap: 50 };
// 스피킹 학생(코드) → 원생관리 학생 id (고래 포인트 장부)
async function pointStudent(env, name) {
  const matches = (await cloudStudents(env)).filter(s => s.name === name);
  if (matches.length !== 1) throw new Error(matches.length ? '같은 이름의 원생이 있어 고래 포인트를 찾지 못했어요. 선생님께 말씀해 주세요' : '원생관리에서 학생을 찾지 못했어요');
  return matches[0].id;
}
function pearlMonthOut(rows, today) {
  const m = today.slice(0, 7);
  return rows.filter(p => p.source === 'whaley-pearl' && Number(p.amount) > 0 && String(p.date || '').slice(0, 7) === m).reduce((a, p) => a + Number(p.amount), 0);
}
async function pointRowPut(env, data) {
  const base = (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records';
  const put = await fetch(base, {
    method: 'POST',
    headers: Object.assign(staffCloudHeaders(env.SUPABASE_SERVICE_KEY), { Prefer: 'resolution=ignore-duplicates,return=minimal' }),
    body: JSON.stringify([{ kind: 'point', id: data.id, data, deleted: false }]),
  });
  if (!put.ok) throw new Error('고래 포인트 저장 실패 ' + put.status);
}
async function pointRowDelete(env, id) {
  const base = (env.SUPABASE_URL || STAFF_CLOUD_URL) + '/rest/v1/records?kind=eq.point&id=eq.' + encodeURIComponent(id);
  await fetch(base, { method: 'PATCH', headers: Object.assign(staffCloudHeaders(env.SUPABASE_SERVICE_KEY), { Prefer: 'return=minimal' }), body: JSON.stringify({ deleted: true }) }).catch(() => {});
}
// 가격은 앱 speak/avatar.js 와 같아야 한다 (speak.test.mjs 가 확인)
const AVATAR_PRICES = {
  'char:whale': 100, 'char:bunny': 90, 'char:chef': 80, 'char:police': 80, 'char:pirate': 100, 'char:dino': 120, 'char:shark': 120, 'char:hero': 120, 'char:princess': 120, 'char:astro': 150,
  'hat:ribbon': 20, 'hat:party': 30, 'hat:cat': 40, 'hat:flower': 50, 'hat:poop': 60, 'hat:crown': 100, 'hat:whale': 120,
  'hat:sprout': 20, 'hat:beret': 50, 'hat:cap': 60, 'hat:bunny': 70,
  'glasses:cool': 30, 'glasses:heart': 40, 'glasses:star': 40, 'glasses:goggle': 40, 'glasses:round': 30, 'glasses:groucho': 60,
  'pet:crab': 70, 'pet:octo': 90, 'pet:turtle': 90, 'pet:seal': 110, 'pet:whale': 150,
  'bg:sea': 30, 'bg:candy': 40, 'bg:beach': 40, 'bg:forest': 40, 'bg:space': 50, 'bg:castle': 60,
};
const AVATAR_PARTS = ['char', 'hat', 'glasses', 'pet', 'bg']; // 3D 캐릭터 그림 + 모자·안경·어깨 친구·배경
function cleanLook(look) {
  const o = {};
  if (!look || typeof look !== 'object') return o;
  for (const p of AVATAR_PARTS) { const v = String(look[p] || '').toLowerCase(); if (/^[a-z0-9]{1,16}$/.test(v)) o[p] = v; }
  return o;
}
function sessionPearls(r) {
  if (!r || (r.status !== 'done' && r.status !== 'stopped')) return 0;
  const items = Array.isArray(r.items) ? r.items : [], talk = Array.isArray(r.talk) ? r.talk : [];
  const read = items.filter(it => it.tries > 0).length;
  let n = r.status === 'done' ? PEARL.done : (read ? PEARL.stopped : 0);
  n += talk.filter(t => t.tries > 0).length * PEARL.talk;
  n += items.filter(it => it.scores && typeof it.scores.pron === 'number' && it.scores.pron >= PEARL.greatAt).length * PEARL.great;
  return n;
}
function pearlsEarned(rows) {
  const byDay = {};
  for (const r of rows) byDay[r.date] = (byDay[r.date] || 0) + sessionPearls(r);
  return PEARL.starter + Object.values(byDay).reduce((a, v) => a + Math.min(PEARL.dayCap, v), 0);
}
async function avatarGet(env, code) {
  const c = speakCloud(env);
  if (!c) throw new Error('학원 클라우드 열쇠(SUPABASE_SERVICE_KEY)가 없습니다');
  const res = await fetch(c.base + '/rest/v1/records?kind=eq.speak-avatar&id=eq.' + encodeURIComponent('ava-' + code) + '&select=data', { headers: c.headers });
  if (!res.ok) throw new Error('학원 클라우드 응답 ' + res.status);
  const row = (await res.json())[0];
  return row ? row.data : null;
}
async function avatarPut(env, data) {
  const c = speakCloud(env);
  data.updatedAt = new Date().toISOString();
  const res = await fetch(c.base + '/rest/v1/records', {
    method: 'POST',
    headers: Object.assign({}, c.headers, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{ kind: 'speak-avatar', id: 'ava-' + data.code, data, deleted: false }]),
  });
  if (!res.ok) throw new Error('학원 클라우드 저장 실패 ' + res.status);
}
async function speakAvatar(env, payload) {
  try {
    const student = await tutorStudent(env, payload && payload.code);
    if (student.error) return { success: false, error: student.error };
    if (!speakCloud(env)) return { success: false, error: '학원 클라우드 열쇠(SUPABASE_SERVICE_KEY)가 없습니다' };
    const rows = await speakRows(env, '&data->>code=eq.' + encodeURIComponent(student.code));
    const earned = pearlsEarned(rows);
    const cur = (await avatarGet(env, student.code)) || { code: student.code, name: student.name, look: null, owned: [], spent: 0, nick: '' };
    const owned = Array.isArray(cur.owned) ? cur.owned.filter(k => AVATAR_PRICES[k]) : [];
    let spent = Math.max(0, Number(cur.spent) || 0), error = null;
    let pIn = Math.max(0, Number(cur.pearlIn) || 0), pOut = Math.max(0, Number(cur.pearlOut) || 0);
    const left = () => earned + pIn - spent - pOut;
    const action = payload.action;
    // 고래 포인트 (원생관리 장부) — 못 읽어도 꾸미기는 그대로 된다
    let whale = null, pid = null, prows = null;
    const loadWhale = async () => {
      pid = await pointStudent(env, student.name);
      prows = await cloudPointRows(env, pid);
      const sum = pointSummary(prows, seoulToday());
      whale = { balance: sum.balance, won: POINT_RULES.won, rate: PEARL_X.perPoint, monthOut: pearlMonthOut(prows, seoulToday()), monthCap: PEARL_X.monthCap };
    };
    if (env.SUPABASE_SERVICE_KEY) { try { await loadWhale(); } catch (e) { whale = { error: e.message }; } }

    if (action === 'toPoint' || action === 'fromPoint') {
      const pts = Math.floor(Number(payload.points) || 0);
      if (!whale || whale.error) error = (whale && whale.error) || '고래 포인트를 불러오지 못했어요';
      else if (pts < 1 || pts > 1000) error = '바꿀 포인트를 1P 이상으로 골라 주세요';
      else if (action === 'toPoint') {
        const pearls = pts * PEARL_X.perPoint;
        if (left() < pearls) error = '진주가 모자라요 (' + pearls + '개 필요)';
        else if (whale.monthOut + pts > PEARL_X.monthCap) error = '진주로 바꾸는 포인트는 한 달에 ' + PEARL_X.monthCap + 'P까지예요 (이번 달 ' + Math.max(0, PEARL_X.monthCap - whale.monthOut) + 'P 남음)';
        else {
          // 진주를 먼저 빼고, 포인트를 넣는다 (포인트가 실패하면 진주를 되돌린다)
          pOut += pearls; await avatarPut(env, Object.assign(cur, { name: student.name, owned, spent, pearlIn: pIn, pearlOut: pOut }));
          const id = 'pt-pearl-' + pid + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          try {
            await pointRowPut(env, { id, studentId: pid, date: seoulToday(), amount: pts, reason: '스피킹 진주 ' + pearls + '개 → 고래 포인트', source: 'whaley-pearl', updatedAt: new Date().toISOString() });
          } catch (e) { pOut -= pearls; await avatarPut(env, Object.assign(cur, { pearlOut: pOut })); throw e; }
          whale.balance += pts; whale.monthOut += pts;
        }
      } else {
        if (whale.balance < pts) error = '고래 포인트가 모자라요 (지금 ' + whale.balance + 'P)';
        else {
          const id = 'pt-pearl-' + pid + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          await pointRowPut(env, { id, studentId: pid, date: seoulToday(), amount: -pts, reason: '고래 포인트 → 스피킹 진주 ' + (pts * PEARL_X.perPoint) + '개', source: 'whaley-pearl', updatedAt: new Date().toISOString() });
          pIn += pts * PEARL_X.perPoint;
          try { await avatarPut(env, Object.assign(cur, { name: student.name, owned, spent, pearlIn: pIn, pearlOut: pOut })); }
          catch (e) { await pointRowDelete(env, id); throw e; }
          whale.balance -= pts;
        }
      }
    }

    if (action === 'buy') {
      const k = String(payload.item || '');
      if (!AVATAR_PRICES[k]) error = '없는 물건이에요';
      else if (!owned.includes(k)) {
        if (left() < AVATAR_PRICES[k]) error = '진주가 모자라요';
        else { owned.push(k); spent += AVATAR_PRICES[k]; await avatarPut(env, Object.assign(cur, { name: student.name, owned, spent, pearlIn: pIn, pearlOut: pOut })); }
      }
    } else if (action === 'save') {
      const look = cleanLook(payload.look);
      for (const p of Object.keys(look)) { const k = p + ':' + look[p]; if (AVATAR_PRICES[k] && !owned.includes(k)) delete look[p]; }
      const nick = String(payload.nick || '').replace(/[^A-Za-z ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
      await avatarPut(env, Object.assign(cur, { name: student.name, look, owned, spent, pearlIn: pIn, pearlOut: pOut, nick, madeAt: cur.madeAt || seoulToday() }));
    }
    const pearls = { earned, spent, bought: pIn, exchanged: pOut, left: left() };
    if (error) return { success: false, error, pearls, owned, whale };
    return { success: true, name: student.name, look: cur.look, nick: cur.nick || '', madeAt: cur.madeAt || null, owned, pearls, whale };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 캐릭터 3D 그림 (Workers AI) ──
// 정해 둔 그림 목록(ART)만 만든다. 한 번 만든 그림은 저장소에 두고 다시 만들지 않는다(무료 사용량 보호).
// /api/speak/art?id=<그림 id>&v=<0~7 변형>&m=<flux|lucid>   (flux 가 기본: 무료 사용량으로 하루 수백 장)
// 캐릭터·소품은 흰 배경으로 만들어서 앱에 넣을 때 배경을 지운다.
const ART_STYLE = '3D animated movie character style like Pixar and Disney, adorable chibi proportions with a big round head, big sparkling friendly eyes, rosy cheeks, smooth soft clay-like shading, soft studio lighting, gentle rim light, polished premium mobile game avatar, high detail';
const ART_KID = 'head and shoulders portrait, centered, facing the camera, whole head fully visible with space above the hair, wearing a navy school blazer, white shirt collar and a golden yellow tie with a tiny gold whale pin, plain pure white background, no text';
const ART_ITEM = 'single isolated object only, centered, front view, cute glossy 3D game item icon render, soft studio lighting, plain pure white background, no face, no eyes, no head, no person, no character, no text';
const ART_BG = 'empty scenery background only, nobody in the scene, no characters, no people, no animals, no faces, no text, soft dreamy colors, 3D animated movie style render';
const ART_MOUTH = 'extreme close-up macro photograph of only the mouth area of a young adult woman, front view, centered, showing the tip of the nose, both lips and the chin, natural healthy skin, natural pink lips, clean white teeth, soft even studio lighting, sharp focus, educational English pronunciation guide photo, plain light beige background, no text, no makeup, no lipstick';
const ART = {
  // 발음 입 모양 사진 (PhonoGym 소리 레시피)
  'mouth-r': ['lips slightly pushed forward and rounded into a small relaxed circle, mouth slightly open, teeth barely visible, the tongue is hidden inside the mouth', ART_MOUTH],
  'mouth-l': ['mouth open about one finger wide, the tip of the tongue clearly visible pressed up against the gum just behind the upper front teeth, lips relaxed', ART_MOUTH],
  'mouth-f': ['the upper front teeth gently resting on the lower lip, lower lip tucked slightly under the upper teeth, upper lip lifted a little, mouth otherwise closed', ART_MOUTH],
  'mouth-th': ['the flat tip of the tongue sticking out slightly between the upper and lower front teeth, teeth lightly touching the tongue, lips relaxed and parted', ART_MOUTH],
  'mouth-z': ['lips spread in a slight smile, upper and lower front teeth almost touching with a tiny gap, tongue hidden behind the teeth', ART_MOUTH],
  'mouth-ae': ['jaw dropped wide open, lips stretched to the sides, mouth wide open showing the upper teeth and the tongue lying flat and low', ART_MOUTH],
  'mouth-i': ['mouth relaxed and slightly open, lips neutral, a small gap between the teeth, tongue resting low behind the lower teeth', ART_MOUTH],
  // 기본 캐릭터 (교복) — 얼굴·머리 고르기
  'kid-b1': ['a cheerful Korean boy age 9 with short fluffy dark brown hair and a big happy smile', ART_KID],
  'kid-b2': ['a smart Korean boy age 9 with neat side-parted black hair, round thin glasses and a gentle smile', ART_KID],
  'kid-b3': ['a playful Korean boy age 9 with messy spiky brown hair and a cheeky grin showing teeth', ART_KID],
  'kid-b4': ['a cute Korean boy age 8 with curly fluffy dark hair and a sweet shy smile', ART_KID],
  'kid-b5': ['a sporty Korean boy age 10 with a short buzz cut, a band-aid on his cheek and a confident wide grin', ART_KID],
  'kid-b6': ['a funny Korean boy age 8 with a round bowl cut black hair, winking and smiling', ART_KID],
  'kid-g1': ['a cheerful Korean girl age 9 with a high top bun hairstyle tied with a yellow scrunchie and a big smile', ART_KID],
  'kid-g2': ['a sweet Korean girl age 9 with two low pigtails tied with pink ribbons, straight bangs and a happy smile', ART_KID],
  'kid-g3': ['a bright Korean girl age 9 with a side ponytail, straight bangs and sparkling eyes, smiling', ART_KID],
  'kid-g4': ['a lovely Korean girl age 10 with long straight black hair, bangs and a gentle smile', ART_KID],
  'kid-g5': ['a cute Korean girl age 8 with a short bob haircut, a small blue whale hair clip and a surprised happy face', ART_KID],
  'kid-g6': ['a happy Korean girl age 9 with two space buns hairstyle and a wide laughing smile', ART_KID],
  'kid-g7': ['a cute Korean girl age 9 with wavy shoulder length brown hair, round glasses and a big smile', ART_KID],
  'kid-g8': ['a cheerful Korean girl age 8 with a short pixie haircut, freckles and a toothy grin', ART_KID],
  // 특별 의상 캐릭터 (진주로 사기)
  'kid-whale': ['a happy Korean kid age 8 wearing a cute navy blue whale hood with a little whale tail on top, winking', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  'kid-dino': ['a happy Korean kid age 8 wearing a fluffy green dinosaur costume hood with soft orange spikes, laughing', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  'kid-shark': ['a happy Korean kid age 8 wearing a blue shark costume hood with white teeth around the face, big grin', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  'kid-astro': ['a happy Korean kid age 9 in a white astronaut space suit with a mission patch, excited smile', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  'kid-pirate': ['a happy Korean kid age 9 dressed as a little pirate captain with a black tricorn hat with skull and a striped shirt, grinning', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  'kid-hero': ['a happy Korean kid age 9 dressed as a superhero with a red cape, a blue suit with a yellow star, and a small eye mask', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  'kid-princess': ['a happy Korean girl age 8 dressed as a princess with a pink sparkly dress and a small golden tiara', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  'kid-bunny': ['a happy Korean kid age 8 wearing a fluffy white bunny costume hood with long ears, giggling', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  'kid-chef': ['a happy Korean kid age 9 dressed as a little chef with a tall white chef hat and white chef jacket, proud smile', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  'kid-police': ['a happy Korean kid age 9 dressed as a little police officer with a navy cap and badge, saluting smile', 'head and shoulders portrait, centered, facing the camera, plain pure white background, no text'],
  // 머리에 쓰는 소품
  'hat-crown': ['a shiny golden king crown with colorful round gems', ART_ITEM],
  'hat-whale': ['a cute blue whale plush hat with a little tail', ART_ITEM],
  'hat-cat': ['a headband with fluffy cat ears, pastel blue', ART_ITEM],
  'hat-bunny': ['a headband with long white fluffy bunny ears with pink inside', ART_ITEM],
  'hat-party': ['a striped colorful party cone hat with a pom pom', ART_ITEM],
  'hat-flower': ['a flower crown made of pink and yellow flowers and green leaves', ART_ITEM],
  'hat-poop': ['a funny brown swirl poop shaped hat with a cute smiling face', ART_ITEM],
  'hat-sprout': ['a tiny green sprout with two leaves on a hair clip', ART_ITEM],
  'hat-headphone': ['a pair of cute pastel pink headphones with cat ears', ART_ITEM],
  'hat-ribbon': ['a big glossy red ribbon bow hair accessory', ART_ITEM],
  'hat-beret': ['a red artist beret hat', ART_ITEM],
  'hat-cap': ['a blue baseball cap with a small white whale logo', ART_ITEM],
  // 안경
  'glasses-round': ['a pair of round thin gold glasses', ART_ITEM],
  'glasses-heart': ['a pair of pink heart shaped sunglasses', ART_ITEM],
  'glasses-star': ['a pair of yellow star shaped party sunglasses', ART_ITEM],
  'glasses-groucho': ['a pair of funny disguise glasses with a big pink nose and bushy black mustache', ART_ITEM],
  'glasses-cool': ['a pair of black cool sunglasses with a shine', ART_ITEM],
  'glasses-goggle': ['a pair of orange swimming goggles', ART_ITEM],
  // 배경
  'bg-sea': ['a bright underwater coral reef with bubbles and light rays from above', ART_BG],
  'bg-space': ['a cute outer space scene with colorful planets, stars and a crescent moon', ART_BG],
  'bg-candy': ['a pastel candy land with cotton candy clouds and giant lollipops', ART_BG],
  'bg-sky': ['a sunny blue sky with fluffy white clouds and a soft rainbow', ART_BG],
  'bg-class': ['a cozy bright elementary school classroom with a green chalkboard and windows', ART_BG],
  'bg-beach': ['a sunny tropical beach with turquoise sea, palm trees and sand', ART_BG],
  'bg-forest': ['a magical green forest with glowing fireflies and mushrooms', ART_BG],
  'bg-castle': ['a sparkling underwater castle made of shells and pearls', ART_BG],
};
async function aiImageBytes(out) {
  if (!out) return null;
  if (out instanceof ArrayBuffer) return out;
  if (ArrayBuffer.isView(out)) return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength);
  if (typeof ReadableStream !== 'undefined' && out instanceof ReadableStream) return await new Response(out).arrayBuffer();
  if (typeof out.image === 'string') { const bin = atob(out.image), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8.buffer; }
  if (out.image) return aiImageBytes(out.image);
  return null;
}
async function speakArt(env, request) {
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' } });
  const u = new URL(request.url);
  const id = u.searchParams.get('id') || '', v = Math.max(0, Math.min(7, Number(u.searchParams.get('v')) || 0)), m = u.searchParams.get('m') === 'lucid' ? 'lucid' : 'flux';
  if (u.searchParams.get('list') !== null) return json({ success: true, ids: Object.keys(ART) });
  if (!ART[id]) return json({ success: false, error: '없는 그림이에요' }, 404);
  const c = speakCloud(env);
  const path = 'art/' + id + '-' + m + '-' + v;
  const head = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=2592000' };
  if (c) {
    const got = await fetch(c.base + '/storage/v1/object/authenticated/' + SPEAK_BUCKET + '/' + path, { headers: { apikey: c.key, Authorization: 'Bearer ' + c.key } });
    if (got.ok) return new Response(got.body, { headers: Object.assign({ 'Content-Type': got.headers.get('content-type') || 'image/png' }, head) });
  }
  if (!(env.AI && env.AI.run)) return json({ success: false, error: 'Workers AI 가 연결되지 않았어요' }, 503);
  const prompt = ART[id][0] + ', ' + ART[id][1] + (id.startsWith('kid-') ? ', ' + ART_STYLE : ''); // 캐릭터 그림체는 캐릭터에만 (소품·배경에 얼굴이 생기지 않게)
  let bytes = null, type = 'image/png';
  try {
    if (m === 'lucid') bytes = await aiImageBytes(await env.AI.run('@cf/leonardo/lucid-origin', { prompt, width: 1024, height: 1024, seed: 1000 + v, steps: 30, guidance: 4.5 }));
    else { bytes = await aiImageBytes(await env.AI.run('@cf/black-forest-labs/flux-1-schnell', { prompt, steps: 8 })); type = 'image/jpeg'; } // flux 는 seed 를 받지 않는다 (변형마다 새로 그린다)
  } catch (e) { return json({ success: false, error: String(e && e.message || e).slice(0, 200) }, 502); }
  if (!bytes || bytes.byteLength < 1000) return json({ success: false, error: '그림을 만들지 못했어요' }, 502);
  const b8 = new Uint8Array(bytes.slice(0, 4)); if (b8[0] === 0xff && b8[1] === 0xd8) type = 'image/jpeg';
  if (c) {
    try { await speakEnsureBucket(c); await fetch(c.base + '/storage/v1/object/' + SPEAK_BUCKET + '/' + path, { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': type, 'x-upsert': 'true' }, body: bytes }); } catch (e) { /* 다음에 다시 */ }
  }
  return new Response(bytes, { headers: Object.assign({ 'Content-Type': type }, head) });
}

// 녹음은 60일만 둔다. 저장 공간(무료 1GB)을 넘지 않게. 점수·문장별 결과는 그대로 남는다.
const SPEAK_KEEP_DAYS = 60;
async function speakCleanup(env, now) {
  const c = speakCloud(env);
  if (!c) return 0;
  const cutoff = new Date((now || Date.now()) - SPEAK_KEEP_DAYS * 86400000).toISOString();
  const res = await fetch(c.base + '/rest/v1/records?kind=eq.speaking&data->>startedAt=lt.' + encodeURIComponent(cutoff) +
    '&data->>audioGone=is.null&select=data&limit=15', { headers: c.headers });
  if (!res.ok) return 0;
  const rows = (await res.json()).map(r => r.data).filter(Boolean);
  for (const d of rows) {
    const ns = [];
    (d.items || []).concat(d.talk || []).forEach(x => { if (Number.isInteger(x.clip)) ns.push(x.clip); });
    if (ns.length) {
      await fetch(c.base + '/storage/v1/object/' + SPEAK_BUCKET, {
        method: 'DELETE',
        headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefixes: ns.map(n => d.id + '/' + n) }),
      });
    }
    d.audioGone = new Date().toISOString().slice(0, 10);
    await speakPut(env, d);
  }
  return rows.length;
}

// ── 7) 결과 보기 (아이디를 아는 사람: 학생·부모님·선생님) ──
async function speakReport(env, id) {
  try {
    if (!SPEAK_ID.test(String(id || ''))) return { success: false, error: '주소가 올바르지 않습니다' };
    const data = await speakGet(env, id);
    if (!data) return { success: false, error: '기록을 찾을 수 없습니다' };
    const out = Object.assign({}, data);
    delete out.code; // 학생 코드는 밖으로 내보내지 않는다
    return { success: true, data: out };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 8) 내 기록 (홈 화면: 연속 학습·오늘 연습·30일 평균·최고) ──
async function speakRows(env, filter) {
  const c = speakCloud(env);
  if (!c) return [];
  const res = await fetch(c.base + '/rest/v1/records?kind=eq.speaking&deleted=eq.false' + filter + '&select=data&order=data->>startedAt.desc&limit=400', { headers: c.headers });
  if (!res.ok) throw new Error('학원 클라우드 응답 ' + res.status);
  return (await res.json()).map(r => r.data).filter(Boolean);
}

function speakStats(rows, today) {
  const done = rows.filter(r => r.status === 'done' || r.status === 'stopped');
  const since = daysAgo(today, 29);
  const recent = done.filter(r => r.date >= since && r.summary && typeof r.summary.total === 'number');
  const dims = ['pron', 'accuracy', 'fluency', 'completeness', 'prosody'];
  const avg = {};
  for (const d of dims) {
    const vals = recent.map(r => r.summary[d]).filter(v => typeof v === 'number');
    avg[d] = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null;
  }
  const totals = recent.map(r => r.summary.total);
  const days = new Set(done.map(r => r.date));
  let streak = 0;
  for (let i = days.has(today) ? 0 : 1; days.has(daysAgo(today, i)); i++) streak++;
  return {
    streak,
    today: done.filter(r => r.date === today).length,
    avg30: totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length * 10) / 10 : null,
    best30: totals.length ? Math.max.apply(null, totals) : null,
    dims30: avg,
    recent: done.slice(0, 8).map(r => ({ id: r.id, date: r.date, dayLabel: r.dayLabel, level: r.level, total: r.summary ? r.summary.total : null })),
    // 끝까지 마친 숙제 Day — 앱이 다음 로그인 때 그다음 Day 를 연다
    hw: [...new Set(rows.filter(r => r.status === 'done' && r.kind !== 'free' && r.dayId).map(r => r.dayId))].slice(0, 400),
  };
}

async function speakHistory(env, payload) {
  try {
    const student = await tutorStudent(env, payload && payload.code);
    if (student.error) return { success: false, error: student.error };
    if (!speakCloud(env)) return { success: true, stats: speakStats([], seoulToday()) };
    const [rows, book] = await Promise.all([
      speakRows(env, '&data->>code=eq.' + encodeURIComponent(student.code)),
      svBookOf(env, student.name).catch(() => null), // 원생관리 학습 현황판의 지금 교재 (레벨·권)
    ]);
    return { success: true, name: student.name, stats: speakStats(rows, seoulToday()), book };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 10) 월간 분석지 (선생님용, 비밀번호 필요) ──
// 한 달 동안 학생별: 연습한 날, 숙제·자유 학습 횟수, 영역별 평균(지난달과 비교), 날짜별 점수, 약한 소리·단어, AI 대화
function monthRange(month) {
  const m = /^(\d{4})-(\d{2})$/.test(String(month || '')) ? String(month) : seoulToday().slice(0, 7);
  const [y, mo] = m.split('-').map(Number);
  const iso = (yy, mm) => yy + '-' + String(mm).padStart(2, '0') + '-01';
  const prev = mo === 1 ? iso(y - 1, 12) : iso(y, mo - 1);
  const next = mo === 12 ? iso(y + 1, 1) : iso(y, mo + 1);
  return { month: m, start: iso(y, mo), prev, next };
}

function speakMonthStats(rows, start) {
  const DIM = ['pron', 'accuracy', 'fluency', 'completeness', 'prosody', 'total'];
  const avgOf = list => {
    const o = {};
    for (const d of DIM) {
      const v = list.map(r => r.summary && r.summary[d]).filter(x => typeof x === 'number');
      o[d] = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null;
    }
    return o;
  };
  const cur = rows.filter(r => r.date >= start), prev = rows.filter(r => r.date < start);
  const byDate = {}, practiced = new Set();
  for (const r of cur) {
    practiced.add(r.date);
    if (!r.summary || typeof r.summary.total !== 'number') continue;
    (byDate[r.date] = byDate[r.date] || []).push(r.summary.total);
  }
  const sounds = {}, words = {};
  let omit = 0, readItems = 0, totalItems = 0, minutes = 0, talkN = 0, starSum = 0, starN = 0;
  for (const r of cur) {
    minutes += (r.durationSec || 0) / 60;
    readItems += r.read || 0; totalItems += r.total || 0;
    for (const t of r.talk || []) {
      talkN++;
      const v = t.scores && typeof t.scores.pron === 'number' ? t.scores.pron : null;
      if (v != null) { starSum += v; starN++; }
      for (const w of t.words || []) for (const p of w.ph || []) {
        if (typeof p[1] !== 'number') continue;
        const x = sounds[p[0]] = sounds[p[0]] || { n: 0, sum: 0 };
        x.n++; x.sum += p[1];
      }
    }
    for (const it of r.items || []) {
      for (const w of it.words || []) {
        if (w.err === 'Omission') { omit++; continue; }
        const key = String(w.w || '').toLowerCase().replace(/[^a-z']/g, '');
        if (key.length > 2 && typeof w.acc === 'number') {
          const x = words[key] = words[key] || { n: 0, sum: 0 };
          x.n++; x.sum += w.acc;
        }
        for (const p of w.ph || []) {
          if (typeof p[1] !== 'number') continue;
          const x = sounds[p[0]] = sounds[p[0]] || { n: 0, sum: 0 };
          x.n++; x.sum += p[1];
        }
      }
    }
  }
  const rank = (obj, min) => Object.keys(obj).filter(k => obj[k].n >= min)
    .map(k => ({ k, avg: Math.round(obj[k].sum / obj[k].n), n: obj[k].n }));
  const soundList = rank(sounds, 3);
  return {
    sessions: cur.length,
    homework: cur.filter(r => r.kind !== 'free').length,
    free: cur.filter(r => r.kind === 'free').length,
    days: practiced.size,
    practiced: [...practiced].sort(),
    dates: Object.keys(byDate).sort().map(d => ({ date: d, total: Math.round(byDate[d].reduce((a, b) => a + b, 0) / byDate[d].length * 10) / 10 })),
    minutes: Math.round(minutes),
    readItems, totalItems, omissions: omit,
    avg: avgOf(cur), prevAvg: avgOf(prev), prevSessions: prev.length,
    weakSounds: soundList.filter(x => x.avg < 85).sort((a, b) => a.avg - b.avg).slice(0, 6),
    strongSounds: soundList.slice().sort((a, b) => b.avg - a.avg).slice(0, 4),
    weakWords: rank(words, 1).filter(x => x.avg < 75).sort((a, b) => a.avg - b.avg).slice(0, 10),
    talk: { answered: talkN, avgScore: starN ? Math.round(starSum / starN) : null },
    level: (cur.find(r => r.level) || {}).level || '',
    recent: cur.slice(0, 12).map(r => ({ id: r.id, date: r.date, label: (r.level ? r.level + ' ' : '') + (r.dayLabel || ''), total: r.summary ? r.summary.total : null, kind: r.kind || 'homework' })),
  };
}

// 부모님께 보내는 월간 분석지 주소의 열쇠: 학생·달마다 다르고, 학원 비밀 열쇠 없이는 만들 수 없다
async function monthToken(env, key, month) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('mreport:' + (env.SUPABASE_SERVICE_KEY || env.DASHBOARD_PASSWORD || 'whale')),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(String(key) + '|' + month)));
  return [...sig.slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const MONTH_TOKEN = /^[0-9a-f]{24}$/;

async function speakMonthGroups(env, month) {
  const c = speakCloud(env);
  if (!c) throw new Error('학원 클라우드 열쇠(SUPABASE_SERVICE_KEY)가 없습니다');
  const r = monthRange(month);
  const res = await fetch(c.base + '/rest/v1/records?kind=eq.speaking&deleted=eq.false&data->>date=gte.' + r.prev +
    '&data->>date=lt.' + r.next + '&select=data&order=data->>startedAt.desc&limit=5000', { headers: c.headers });
  if (!res.ok) throw new Error('학원 클라우드 응답 ' + res.status);
  const rows = (await res.json()).map(x => x.data).filter(d => d && (d.status === 'done' || d.status === 'stopped'));
  const by = new Map();
  for (const d of rows) {
    const k = d.code || d.name;
    if (!by.has(k)) by.set(k, { key: k, name: d.name, rows: [] });
    by.get(k).rows.push(d);
  }
  return { r, groups: [...by.values()] };
}

async function monthMemos(env, month) {
  try {
    const list = await cloudGet(env, 'kind=eq.speak-memo&deleted=eq.false&data->>month=eq.' + encodeURIComponent(month) + '&select=id,data&limit=2000');
    const out = {};
    for (const m of list) if (m.token) out[m.token] = String(m.memo || '');
    return out;
  } catch (e) { return {}; }
}

// 부모님용 월간 분석지 (카톡 링크). 주소의 열쇠가 맞는 학생 한 명만 돌려준다
async function speakMonthReport(env, month, token) {
  try {
    if (!/^\d{4}-\d{2}$/.test(String(month || '')) || !MONTH_TOKEN.test(String(token || ''))) return { success: false, error: '주소가 올바르지 않습니다' };
    const { r, groups } = await speakMonthGroups(env, month);
    for (const g of groups) {
      if (await monthToken(env, g.key, r.month) !== token) continue;
      const stats = speakMonthStats(g.rows, r.start);
      if (!stats.sessions) break;
      const memos = await monthMemos(env, r.month);
      return { success: true, month: r.month, student: Object.assign({ name: g.name, memo: memos[token] || '' }, stats, { recent: undefined }) };
    }
    return { success: false, error: '분석지를 찾을 수 없습니다' };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function speakMonthMemo(env, p) {
  try {
    const month = String(p.month || ''), token = String(p.token || '');
    if (!/^\d{4}-\d{2}$/.test(month) || !MONTH_TOKEN.test(token)) return { success: false, error: '잘못된 요청' };
    await cloudPut(env, 'speak-memo', 'memo-' + month + '-' + token, { month, token, memo: String(p.memo || '').slice(0, 1500), at: new Date().toISOString() });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function speakMonthly(env, month) {
  try {
    const c = speakCloud(env);
    if (!c) return { success: false, error: '학원 클라우드 열쇠(SUPABASE_SERVICE_KEY)가 없습니다' };
    const r = monthRange(month);
    { // 학생마다 부모님 링크 열쇠와 선생님 한마디를 함께 보낸다
      const { groups } = await speakMonthGroups(env, r.month);
      const memos = await monthMemos(env, r.month);
      const students = [];
      for (const g of groups) {
        const st = speakMonthStats(g.rows, r.start);
        if (!st.sessions) continue;
        const token = await monthToken(env, g.key, r.month);
        students.push(Object.assign({ name: g.name, token, memo: memos[token] || '' }, st));
      }
      students.sort((a, b) => String(a.name).localeCompare(String(b.name), 'ko'));
      return { success: true, month: r.month, students };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ── 9) 선생님 목록 (대시보드 '말하기' 탭, 비밀번호 필요) ──
async function speakList(env) {
  try {
    if (!speakCloud(env)) return { success: false, error: '학원 클라우드 열쇠(SUPABASE_SERVICE_KEY)가 없습니다' };
    const rows = await speakRows(env, '');
    return {
      success: true,
      data: rows.slice(0, 150).map(r => ({
        id: r.id, name: r.name, date: r.date, level: r.level, dayLabel: r.dayLabel, status: r.status,
        total: r.summary ? r.summary.total : null, alt: r.altSummary ? r.altSummary.total : null, read: r.read || 0, count: r.total || 0,
        talk: (r.talk || []).length, durationSec: r.durationSec || 0,
      })),
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function handleRequest(request, env, ctx) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const path = new URL(request.url).pathname;

  const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });

  try {
    if (path === '/' || path === '/dashboard') {
      return new Response(renderDashboard(), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    if (path === '/api/health') {
      return json({
        status: 'ok',
        hasNotionKey: Boolean(env.NOTION_API_KEY),
        hasPassword: Boolean(env.DASHBOARD_PASSWORD),
        hasStaffCloud: Boolean(env.SUPABASE_SERVICE_KEY),
        hasTutorKey: Boolean(env.ANTHROPIC_API_KEY),
        hasSpeechKey: Boolean(env.AZURE_SPEECH_KEY),
        hasSpeechSuper: Boolean(env.SPEECHSUPER_APP_KEY && env.SPEECHSUPER_SECRET_KEY),
        speakEngine: speakEngines(env),
        whaleVoice: whaleUrl(env) || null,
        hasWorkersAI: Boolean(env.AI && env.AI.run),
        today: seoulToday(),
      });
    }

    // 보카 앱(학생용 공개 주소)이 쓰는 창구들. 비밀번호 대신 부모님 휴대폰 뒤 4자리(또는 학습코드)로 본인을 밝힌다.
    if (path === '/api/voca/report' && request.method === 'POST') {
      const payload = await request.json().catch(() => ({}));
      return json(await reportVoca(env, payload));
    }
    if (path === '/api/sv/login' && request.method === 'POST') {
      return json(await svLogin(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/voca/login' && request.method === 'POST') {
      const payload = await request.json().catch(() => ({}));
      return json(await vocaLogin(env, payload));
    }
    if (path === '/api/voca/points' && request.method === 'POST') {
      return json(await vocaPoints(env, await request.json().catch(() => ({}))));
    }
    // 웨일리 스피킹 (학생 앱·결과 보기 페이지가 쓰는 공개 창구. 학생 코드 또는 기록 아이디로 확인한다)
    if (path === '/api/speak/start' && request.method === 'POST') { whaleWake(env, ctx); return json(await speakStart(env, await request.json().catch(() => ({})))); }
    if (path === '/api/speak/assess' && request.method === 'POST') return json(await speakAssess(env, request));
    if (path === '/api/speak/talk' && request.method === 'POST') return json(await speakTalk(env, await request.json().catch(() => ({}))));
    if (path === '/api/speak/finish' && request.method === 'POST') return json(await speakFinish(env, await request.json().catch(() => ({}))));
    if (path === '/api/speak/history' && request.method === 'POST') return json(await speakHistory(env, await request.json().catch(() => ({}))));
    if (path === '/api/speak/month-report') { const q = new URL(request.url).searchParams; return json(await speakMonthReport(env, q.get('m'), q.get('t'))); }
    if (path === '/api/speak/report') return json(await speakReport(env, new URL(request.url).searchParams.get('id')));
    if (path === '/api/speak/clip' && (request.method === 'PUT' || request.method === 'POST')) return json(await speakClipPut(env, request));
    if (path === '/api/speak/clip') return speakClipGet(env, request);
    if (path === '/api/speak/tts') return speakTts(env, request, ctx);
    if (path === '/api/speak/art') return speakArt(env, request);
    if (path === '/api/speak/avatar' && request.method === 'POST') return json(await speakAvatar(env, await request.json().catch(() => ({}))));
    if (path === '/api/tutor/turn' && request.method === 'POST') {
      return json(await tutorTurn(env, await request.json().catch(() => ({}))));
    }
    // 게임 순위표: 기록 올리기(학생 코드가 있으면 저장) + 순위 받기
    if (path === '/api/game/score' && request.method === 'POST') {
      return json(await gameScore(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/ghost/list' && request.method === 'POST') {
      return json(await ghostList(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/ghost/save' && request.method === 'POST') {
      return json(await ghostSave(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/clan/board' && request.method === 'POST') {
      return json(await clanBoard(env, await request.json().catch(() => ({})), false));
    }
    if (path === '/api/teacher/overview' && request.method === 'POST') {
      if (!passwordOk(request, env)) return json({ success: false, error: '비밀번호가 맞지 않아요' }, 401);
      return json(await teacherOverview(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/teacher/battle' && request.method === 'POST') {
      if (!env.DASHBOARD_PASSWORD || !passwordOk(request, env)) return json({ success: false, error: '비밀번호가 맞지 않아요' }, 401);
      return json(await battleSet(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/teacher/praise' && request.method === 'POST') {
      if (!env.DASHBOARD_PASSWORD || !passwordOk(request, env)) return json({ success: false, error: '비밀번호가 맞지 않아요' }, 401);
      return json(await praiseSend(env, await request.json().catch(() => ({})), true));
    }
    if (path === '/api/battle/status') return json(await battleStatus(env));
    if (path === '/api/family/report' && request.method === 'POST') {
      return json(await familyReport(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/praise/send' && request.method === 'POST') {
      return json(await praiseSend(env, await request.json().catch(() => ({})), false));
    }
    if (path === '/api/praise/inbox' && request.method === 'POST') {
      return json(await praiseInbox(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/challenge/set' && request.method === 'POST') {
      return json(await challengeSet(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/look/save' && request.method === 'POST') {
      return json(await lookSave(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/look/list' && request.method === 'POST') {
      return json(await lookList(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/look/like' && request.method === 'POST') {
      return json(await lookLike(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/stairs/save' && request.method === 'POST') {
      return json(await stairsSave(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/stairs/list' && request.method === 'POST') {
      return json(await stairsList(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/clan/add' && request.method === 'POST') {
      return json(await clanBoard(env, await request.json().catch(() => ({})), true));
    }
    if (path === '/api/voca/save' && request.method === 'POST') {
      const payload = await request.json().catch(() => ({}));
      return json(await vocaSave(env, payload));
    }

    // ── 여기부터는 원생 정보다 ──
    if (!passwordOk(request, env)) {
      return json({ success: false, error: '비밀번호가 맞지 않습니다' }, 401);
    }

    if (path === '/api/voca/progress') return json(await getVocaProgress(env));
    if (path === '/api/speak/list') return json(await speakList(env));
    if (path === '/api/speak/monthly/memo' && request.method === 'POST') {
      if (!env.DASHBOARD_PASSWORD) return json({ success: false, error: '비밀번호(DASHBOARD_PASSWORD)가 등록되지 않아 저장할 수 없습니다' }, 403);
      return json(await speakMonthMemo(env, await request.json().catch(() => ({}))));
    }
    if (path === '/api/speak/monthly') return json(await speakMonthly(env, new URL(request.url).searchParams.get('month')));
    if (path === '/api/voca/codes' && request.method === 'POST') return json(await issueCodes(env));
    if (path === '/api/students') return json(await getStudents(env));
    if (path === '/api/attendance/today') return json(await getTodayAttendance(env));
    if (path === '/api/attendance/month') return json(await getMonthAttendance(env));
    if (path === '/api/calendar') return json(await getCalendarEvents(env));

    if (path.startsWith('/api/table/')) {
      const key = path.slice('/api/table/'.length);
      if (!TABLES.some(t => t.key === key)) return json({ success: false, error: '없는 표: ' + key }, 404);
      return json(await getTable(env, key));
    }

    // 기록을 고치는 요청은 비밀번호가 있어야만 받는다.
    // 비밀번호를 아직 안 걸었으면 보기는 되지만 저장은 막는다 — 주소만 알면 기록을 바꾸는 일이 없도록.
    if (path === '/api/attendance/mark' && request.method === 'POST') {
      // 비밀번호를 아예 안 걸어둔 상태에서는 기록을 고치지 못하게 한다.
      if (!env.DASHBOARD_PASSWORD) {
        return json({ success: false, error: '비밀번호(DASHBOARD_PASSWORD)가 등록되지 않아 저장할 수 없습니다' }, 403);
      }
      const payload = await request.json().catch(() => ({}));
      return json(await markAttendance(env, payload.student, payload.status));
    }

    return json({ error: 'Not found', path }, 404);
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}

export default {
  fetch: handleRequest,
};
