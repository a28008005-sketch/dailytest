// 가짜 노션·가짜 학원 클라우드·가짜 Azure·가짜 AI로 웨일리 스피킹 창구를 확인한다.  실행: node worker/speak.test.mjs
import assert from 'node:assert/strict';
import worker from './hello-world.js';

const records = new Map(), kinds = new Map();   // 학원 클라우드 records 표 (kind 'speaking')
const objects = new Map();   // 녹음 저장소
const azureCalls = [];
const superCalls = [];
const whaleCalls = [];
const deleted = [];
let azureMode = 'ok';

globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  const method = init.method || 'GET';
  const ok = (data, status = 200) => ({ ok: status < 400, status, headers: new Headers({ 'content-type': 'application/json' }), json: async () => data, text: async () => JSON.stringify(data), body: null });
  // 노션: 학생 코드 확인
  if (url.includes('api.notion.com') && url.endsWith('/query')) {
    const code = JSON.parse(init.body).filter?.rich_text?.equals;
    const results = code === 'GR2831' ? [{ id: 'p1', properties: { 이름: { type: 'title', title: [{ plain_text: '김하윤' }] }, 상태: { type: 'select', select: { name: '등록생' } } } }] : [];
    return ok({ results, has_more: false });
  }
  // 학원 클라우드
  if (url.includes('supabase.co/rest/v1/records')) {
    if (method === 'POST') { for (const row of JSON.parse(init.body)) { records.set(row.id, row.data); kinds.set(row.id, row.kind); } return ok(null, 201); }
    const u = new URL(url);
    const rid = u.searchParams.get('id');
    let rows = [...records.keys()].filter(k => 'eq.' + (kinds.get(k) || 'speaking') === (u.searchParams.get('kind') || 'eq.speaking') && (!rid || 'eq.' + k === rid)).map(k => records.get(k));
    const dt = u.searchParams.get('data->>date'); if (dt && dt.startsWith('eq.')) rows = rows.filter(r => 'eq.' + r.date === dt);
    const code = u.searchParams.get('data->>code'); if (code) rows = rows.filter(r => 'eq.' + r.code === code);
    const st = u.searchParams.get('data->>startedAt'); if (st && st.startsWith('lt.')) rows = rows.filter(r => String(r.startedAt) < st.slice(3));
    if (u.searchParams.get('data->>audioGone') === 'is.null') rows = rows.filter(r => !r.audioGone);
    rows.sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)));
    const idOf = new Map([...records.entries()].map(([k, v]) => [v, k]));
    return ok(rows.map(data => ({ id: idOf.get(data), data })));
  }
  if (url.includes('/storage/v1/bucket')) return ok({ name: 'speaking' });
  if (url.includes('/storage/v1/object/authenticated/')) {
    const key = url.split('/storage/v1/object/authenticated/speaking/')[1];
    const o = objects.get(key);
    return o ? { ok: true, status: 200, headers: new Headers({ 'content-type': o.type }), body: o.body } : ok({}, 404);
  }
  if (url.includes('/storage/v1/object/speaking/')) {
    objects.set(url.split('/storage/v1/object/speaking/')[1], { type: init.headers['Content-Type'], body: init.body });
    return ok({ Key: 'x' });
  }
  // Azure 발음 평가
  if (url.includes('stt.speech.microsoft.com')) {
    const pa = init.headers['Pronunciation-Assessment'];
    const cfg = pa ? JSON.parse(decodeURIComponent(escape(atob(pa)))) : null;
    azureCalls.push({ url, cfg, key: init.headers['Ocp-Apim-Subscription-Key'] });
    if (azureMode === 'noProsody' && cfg && cfg.EnableProsodyAssessment) return ok({ error: 'bad' }, 400);
    if (azureMode === 'silence') return ok({ RecognitionStatus: 'NoMatch' });
    return ok({
      RecognitionStatus: 'Success', DisplayText: "It's a pen.",
      NBest: [{
        Display: "It's a pen.",
        PronunciationAssessment: { AccuracyScore: 88, FluencyScore: 91, CompletenessScore: 100, PronScore: 89.4, ProsodyScore: 80 },
        Words: [
          { Word: "it's", PronunciationAssessment: { AccuracyScore: 95, ErrorType: 'None' }, Phonemes: [{ Phoneme: 'ɪ', PronunciationAssessment: { AccuracyScore: 97 } }] },
          { Word: 'a', PronunciationAssessment: { AccuracyScore: 0, ErrorType: 'Omission' }, Phonemes: [] },
          { Word: 'pen', PronunciationAssessment: { AccuracyScore: 62, ErrorType: 'Mispronunciation' }, Phonemes: [{ Phoneme: 'p', PronunciationAssessment: { AccuracyScore: 40 } }, { Phoneme: 'ɛ', PronunciationAssessment: { AccuracyScore: 85 } }] },
        ],
      }],
    });
  }
  // SpeechSuper (공식 예제 형식: multipart 'text' + 'audio')
  if (url.startsWith('https://api.speechsuper.com/')) {
    const params = JSON.parse(init.body.get('text'));
    superCalls.push({ url, params, header: init.headers['Request-Index'], audio: init.body.get('audio') });
    return ok({ result: { overall: 76, pronunciation: 74, fluency: 82, integrity: 100, rhythm: 70,
      words: [{ word: 'pen', scores: { overall: 70, pronunciation: 68 }, phonemes: [{ phoneme: 'p', pronunciation: 55 }, { phoneme: 'e', pronunciation: 90 }] },
              { word: 'a', scores: { overall: 0, pronunciation: 0 }, dp_type: 'omission', phonemes: [] }] } });
  }
  if (url.includes('/storage/v1/object/speaking') && method === 'DELETE') { deleted.push(...JSON.parse(init.body).prefixes); return ok([]); }
  // 웨일리 음성 서버
  if (url.startsWith('https://whale.test/')) {
    whaleCalls.push({ url, ref: init.body && init.body.get ? init.body.get('ref') : null, key: (init.headers || {})['X-Whale-Key'] });
    if (url.endsWith('/health')) return ok({ ok: true });
    if (url.endsWith('/transcribe')) return ok({ success: true, heard: 'My bag is blue.' });
    return ok({ success: true, engine: 'whale', scores: { pron: 81.2, accuracy: 84, fluency: 79, completeness: 100, prosody: 72 },
      words: [{ w: 'pen', acc: 64, err: 'Mispronunciation', ph: [{ p: 'p', acc: 50 }, { p: 'ɛ', acc: 88 }, { p: 'n', acc: 90 }] }] });
  }
  // AI
  if (url === 'https://api.anthropic.com/v1/messages') {
    const body = JSON.parse(init.body);
    const isQ = body.system.includes('질문을 만든다');
    const out = isQ
      ? { questions: [{ q: 'What color is your bag?', hint_ko: '네 가방은 무슨 색?', example: 'My bag is blue.' }, { q: 'Q2?', hint_ko: 'h', example: 'e' }, { q: 'Q3?', hint_ko: 'h', example: 'e' }, { q: 'Q4?', hint_ko: 'h', example: 'e' }] }
      : { stars: 3, praise_ko: '잘했어요!', better_en: 'My bag is blue.', tip_ko: '' };
    return ok({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(out) }] });
  }
  throw new Error('예상 못한 요청 ' + method + ' ' + url);
};

const env = { NOTION_API_KEY: 'x', SUPABASE_SERVICE_KEY: 'svc', AZURE_SPEECH_KEY: 'az', AZURE_SPEECH_REGION: 'koreacentral', ANTHROPIC_API_KEY: 'ai', DASHBOARD_PASSWORD: '고래' };
const call = async (path, opts = {}, e = env) => {
  const r = await worker.fetch(new Request('https://w.test' + path, opts), e, { waitUntil() {} });
  return (r.headers.get('content-type') || '').includes('json') ? r.json() : r;
};
const postJson = (path, body, e) => call(path, { method: 'POST', body: JSON.stringify(body) }, e);
const wav = new Uint8Array(6000);

// 1) 원생이 아니면 시작도 안 된다
assert.match((await postJson('/api/speak/start', { code: 'ZZ9999' })).error, /찾을 수 없/);

// 2) 시작 → 기록 한 줄
let r = await postJson('/api/speak/start', { code: 'gr2831', dayId: 'lv520-V1U1D1', dayLabel: 'Vol.1 Unit1 Day1', level: '520' });
assert.equal(r.success, true); assert.match(r.id, /^spk-[a-z0-9]{20}$/);
const id = r.id;
assert.equal(records.get(id).name, '김하윤'); assert.equal(records.get(id).status, 'recording');

// 3) 발음 평가: Azure 응답을 앱이 쓰는 모양으로 정리한다
r = await call('/api/speak/assess?code=GR2831&ref=' + encodeURIComponent("It's a pen."), { method: 'POST', body: wav });
assert.equal(r.success, true);
assert.deepEqual(r.scores, { pron: 89.4, accuracy: 88, fluency: 91, completeness: 100, prosody: 80 });
assert.equal(r.words[1].err, 'Omission'); assert.equal(r.words[2].ph[0].p, 'p'); assert.equal(r.words[2].ph[0].acc, 40);
const cfg = azureCalls[0].cfg;
assert.equal(cfg.ReferenceText, "It's a pen."); assert.equal(cfg.Granularity, 'Phoneme'); assert.equal(cfg.EnableProsodyAssessment, 'True');
assert.equal(azureCalls[0].key, 'az'); assert.match(azureCalls[0].url, /^https:\/\/koreacentral\.stt\.speech\.microsoft\.com\/.*language=en-US&format=detailed/);

// 운율 평가를 못 받는 지역이면 기본 설정으로 다시
azureMode = 'noProsody'; azureCalls.length = 0;
r = await call('/api/speak/assess?code=GR2831&ref=pen', { method: 'POST', body: wav });
assert.equal(r.success, true); assert.equal(azureCalls.length, 2); assert.equal(azureCalls[1].cfg.EnableProsodyAssessment, undefined);
// 소리를 못 알아들으면 no-speech
azureMode = 'silence';
assert.equal((await call('/api/speak/assess?code=GR2831&ref=pen', { method: 'POST', body: wav })).error, 'no-speech');
azureMode = 'ok';
// 너무 짧은 녹음, 원생 아님, 열쇠 없음
assert.equal((await call('/api/speak/assess?code=GR2831&ref=pen', { method: 'POST', body: new Uint8Array(100) })).error, 'too-short');
assert.match((await call('/api/speak/assess?code=ZZ9999&ref=pen', { method: 'POST', body: wav })).error, /찾을 수 없/);
assert.equal((await call('/api/speak/assess?code=GR2831', { method: 'POST', body: wav }, { ...env, AZURE_SPEECH_KEY: '' })).error, 'not-configured');

// 4) AI 질문은 요청한 개수까지만, 피드백은 별 1~3
r = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'questions', level: '520', count: 3, items: ['What color is this?', 'This is red.'] });
assert.equal(r.success, true); assert.equal(r.questions.length, 3); assert.equal(r.questions[0].hint, '네 가방은 무슨 색?');
r = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'feedback', question: 'What color is your bag?', answer: 'my bag blue' });
assert.deepEqual(r, { success: true, stars: 3, praise: '잘했어요!', better: 'My bag is blue.', tip: '' });

// 5) 녹음 조각: 주인 코드가 맞아야 올라가고, 아이디로 다시 들을 수 있다
assert.equal((await call('/api/speak/clip?id=' + id + '&n=0&code=XX1111', { method: 'PUT', headers: { 'content-type': 'audio/webm' }, body: wav })).success, false);
assert.equal((await call('/api/speak/clip?id=' + id + '&n=0&code=GR2831', { method: 'PUT', headers: { 'content-type': 'text/html' }, body: wav })).success, false);
r = await call('/api/speak/clip?id=' + id + '&n=0&code=GR2831', { method: 'PUT', headers: { 'content-type': 'audio/webm;codecs=opus' }, body: wav });
assert.equal(r.success, true); assert.ok(objects.has(id + '/0'));
const got = await call('/api/speak/clip?id=' + id + '&n=0');
assert.equal(got.status, 200); assert.equal(got.headers.get('content-type'), 'audio/webm');
assert.equal((await call('/api/speak/clip?id=' + id + '&n=5')).status, 404);

// 6) 마무리 → 평균 점수, 결과 보기에는 학생 코드가 빠진다
r = await postJson('/api/speak/finish', {
  id, code: 'GR2831', durationSec: 420,
  items: [
    { kind: 'word', en: 'pen', ko: '펜', tries: 2, clip: 0, scores: { pron: 90, accuracy: 92, fluency: 95, completeness: 100, prosody: null }, words: [{ w: 'pen', acc: 92, err: 'None' }] },
    { kind: 'sent', en: "It's a pen.", ko: '펜이야', tries: 1, clip: 1, scores: { pron: 70, accuracy: 72, fluency: 75, completeness: 90, prosody: 60 }, words: [] },
    { kind: 'sent', en: 'Skip me.', ko: '', tries: 0, clip: null, scores: {} },
  ],
  talk: [{ q: 'What color is your bag?', answer: 'My bag is blue.', stars: 3, praise: '잘했어요', better: 'My bag is blue.', tip: '', clip: 3 }],
});
assert.equal(r.success, true);
assert.equal(r.summary.pron, 80); assert.equal(r.summary.prosody, 60);
const rec = records.get(id);
assert.equal(rec.status, 'done'); assert.equal(rec.read, 2); assert.equal(rec.total, 3); assert.equal(rec.talk.length, 1);
r = await call('/api/speak/report?id=' + id);
assert.equal(r.success, true); assert.equal(r.data.name, '김하윤'); assert.equal(r.data.code, undefined);
assert.equal((await call('/api/speak/report?id=../etc')).success, false);
// 다른 학생 코드로는 마무리할 수 없다
assert.equal((await postJson('/api/speak/finish', { id, code: 'ZZ9999', items: [] })).success, false);

// 7) 홈 화면 기록: 오늘 1회, 연속 1일
r = await postJson('/api/speak/history', { code: 'GR2831' });
assert.equal(r.success, true); assert.equal(r.stats.today, 1); assert.equal(r.stats.streak, 1);
assert.equal(typeof r.stats.avg30, 'number'); assert.equal(r.stats.recent[0].id, id);

// 8) 선생님 목록은 대시보드 비밀번호가 있어야 한다
assert.equal((await call('/api/speak/list')).success, false);
r = await call('/api/speak/list', { headers: { 'X-Dashboard-Password': encodeURIComponent('고래') } });
assert.equal(r.success, true); assert.equal(r.data[0].name, '김하윤'); assert.equal(r.data[0].read, 2); assert.equal(r.data[0].code, undefined);

// 9) 대시보드에 '말하기 숙제' 탭이 생긴다
const page = await (await worker.fetch(new Request('https://w.test/'), env)).text();
assert.ok(page.includes('말하기 숙제') && page.includes('loadSpeaking'));

// 10) 상태 확인에 발음 열쇠가 보인다
assert.equal((await call('/api/health')).hasSpeechKey, true);

// 11) SpeechSuper 만 쓸 때: 공식 예제처럼 서명·요청하고 같은 모양으로 정리한다
const envS = { ...env, AZURE_SPEECH_KEY: '', SPEECHSUPER_APP_KEY: 'appk', SPEECHSUPER_SECRET_KEY: 'sec' };
r = await call('/api/speak/assess?code=GR2831&ref=pen', { method: 'POST', body: wav }, envS);
assert.equal(r.success, true); assert.equal(r.engine, 'speechsuper');
assert.deepEqual(r.scores, { pron: 76, accuracy: 74, fluency: 82, completeness: 100, prosody: 70 });
assert.equal(r.words[0].ph[0].acc, 55); assert.equal(r.words[1].err, 'Omission');
const sc = superCalls[0];
assert.equal(sc.url, 'https://api.speechsuper.com/word.eval.promax'); assert.equal(sc.header, '0');
assert.equal(sc.params.start.param.request.refText, 'pen'); assert.equal(sc.params.connect.param.app.applicationId, 'appk');
const { createHash } = await import('node:crypto');
const ts = sc.params.connect.param.app.timestamp;
assert.equal(sc.params.connect.param.app.sig, createHash('sha1').update('appk' + ts + 'sec').digest('hex'));
assert.equal(sc.params.start.param.app.sig, createHash('sha1').update('appk' + ts + 'whale' + 'sec').digest('hex'));
assert.ok(sc.audio && sc.audio.size === wav.length);
r = await call('/api/speak/assess?code=GR2831&ref=' + encodeURIComponent("It's a pen."), { method: 'POST', body: wav }, envS);
assert.equal(superCalls[1].url, 'https://api.speechsuper.com/sent.eval.promax');
// 자유 대화는 받아쓰기가 필요해서 Azure 가 없으면 준비 안 됨
assert.equal((await call('/api/speak/assess?code=GR2831', { method: 'POST', body: wav }, envS)).error, 'not-configured');

// 12) 비교 모드: 아이에게는 Azure 점수, SpeechSuper 점수는 alt 로 같이
const envC = { ...env, SPEECHSUPER_APP_KEY: 'appk', SPEECHSUPER_SECRET_KEY: 'sec', SPEAK_ENGINE: 'compare' };
r = await call('/api/speak/assess?code=GR2831&ref=pen', { method: 'POST', body: wav }, envC);
assert.equal(r.engine, 'azure'); assert.equal(r.scores.pron, 89.4);
assert.equal(r.alt.engine, 'speechsuper'); assert.equal(r.alt.scores.pron, 76);
assert.equal((await call('/api/health', {}, envC)).speakEngine.alt, 'speechsuper');
// 비교 점수도 마무리 때 저장되고, 평균이 따로 나온다
r = await postJson('/api/speak/start', { code: 'GR2831', dayId: 'lv240-V1U1D1', dayLabel: 'Vol.1 Unit1 Day1', level: '240' }, envC);
const id2 = r.id;
r = await postJson('/api/speak/finish', { id: id2, code: 'GR2831', items: [
  { kind: 'word', en: 'pen', ko: '펜', tries: 1, clip: 0, scores: { pron: 90 }, alt: { engine: 'speechsuper', scores: { pron: 76, fluency: 82 }, words: [] } },
  { kind: 'word', en: 'cup', ko: '컵', tries: 1, clip: 1, scores: { pron: 80 }, alt: { engine: 'speechsuper', scores: { pron: 70 } } }] }, envC);
assert.equal(records.get(id2).altSummary.pron, 73); assert.equal(records.get(id2).altSummary.engine, 'speechsuper');
assert.equal(records.get(id2).summary.pron, 85);

// 13) 60일 지난 녹음은 지우고 점수는 남긴다
records.get(id).startedAt = '2026-01-01T00:00:00.000Z';
// 정리는 마무리 때 가끔(15%) 돈다. 여기서는 바로 확인하려고 확률을 0으로 고정
const realRandom = Math.random; Math.random = () => 0;
await postJson('/api/speak/finish', { id: id2, code: 'GR2831', items: [] }, envC);
Math.random = realRandom;
assert.deepEqual(deleted.sort(), [id + '/0', id + '/1', id + '/3'].sort());
assert.ok(records.get(id).audioGone); assert.equal(records.get(id).summary.pron, 80);

// 14) 체험: 로그인 없이 정해진 다섯 개만, 자유 대화·다른 문장은 안 됨, 끌 수 있음
azureCalls.length = 0;
r = await call('/api/speak/assess?code=sample&ref=backpack', { method: 'POST', body: wav });
assert.equal(r.success, true); assert.equal(azureCalls.length, 1);
assert.equal((await call('/api/speak/assess?code=SAMPLE&ref=' + encodeURIComponent('Something else.'), { method: 'POST', body: wav })).error, 'sample-only');
assert.equal((await call('/api/speak/assess?code=SAMPLE', { method: 'POST', body: wav })).error, 'sample-only');
assert.equal((await call('/api/speak/assess?code=SAMPLE&ref=ruler', { method: 'POST', body: wav }, { ...env, SPEAK_SAMPLE: 'off' })).error, 'sample-off');
assert.match((await postJson('/api/speak/start', { code: 'SAMPLE' })).error, /코드|찾을 수 없/);

// 15) 웨일리 음성 서버(무료): Azure 없이 채점·받아쓰기, 출발할 때 미리 깨우기
const envW = { ...env, AZURE_SPEECH_KEY: '', WHALE_VOICE_URL: 'https://whale.test/' };
r = await call('/api/speak/assess?code=GR2831&ref=pen', { method: 'POST', body: wav }, envW);
assert.equal(r.success, true); assert.equal(r.engine, 'whale'); assert.equal(r.scores.pron, 81.2);
assert.equal(r.words[0].ph[0].acc, 50); assert.equal(whaleCalls[0].url, 'https://whale.test/assess'); assert.equal(whaleCalls[0].ref, 'pen');
r = await call('/api/speak/assess?code=GR2831', { method: 'POST', body: wav }, envW);
assert.equal(r.success, true); assert.equal(r.heard, 'My bag is blue.');
whaleCalls.length = 0;
await postJson('/api/speak/start', { code: 'GR2831', dayId: 'lv240-V1U1D1' }, envW);
assert.ok(whaleCalls.some(c => c.url === 'https://whale.test/health'));
assert.equal((await call('/api/health', {}, envW)).speakEngine.main, 'whale');
// Azure 열쇠가 생기면 Azure 가 먼저, 비교 모드면 둘 다
assert.equal((await call('/api/health', {}, { ...envW, AZURE_SPEECH_KEY: 'az' })).speakEngine.main, 'azure');
const hc = (await call('/api/health', {}, { ...envW, AZURE_SPEECH_KEY: 'az', SPEAK_ENGINE: 'compare' })).speakEngine;
assert.deepEqual(hc, { main: 'azure', alt: 'whale' });
assert.equal((await call('/api/health', {}, { ...envW, AZURE_SPEECH_KEY: 'az', SPEAK_ENGINE: 'whale' })).speakEngine.main, 'whale');

// 16) 자유 대화 받아쓰기: Azure 없으면 Cloudflare 무료 AI(바인딩 AI)
const aiCalls = [];
const envAI = { ...envW, AI: { run: async (model, input) => { aiCalls.push({ model, n: input.audio.length }); return { text: ' My socks are white. ' }; } } };
r = await call('/api/speak/assess?code=GR2831', { method: 'POST', body: wav }, envAI);
assert.equal(r.success, true); assert.equal(r.heard, 'My socks are white.'); assert.equal(r.engine, 'cloudflare');
assert.equal(aiCalls[0].model, '@cf/openai/whisper'); assert.equal(aiCalls[0].n, wav.length);
assert.equal((await call('/api/health', {}, envAI)).hasWorkersAI, true);
// AI 가 실패하면 웨일리 서버 받아쓰기로
const envAIbad = { ...envW, AI: { run: async () => { throw new Error('quota'); } } };
r = await call('/api/speak/assess?code=GR2831', { method: 'POST', body: wav }, envAIbad);
assert.equal(r.heard, 'My bag is blue.');

// 17) 소리별 점수 저장 + 월간 분석지
r = await postJson('/api/speak/start', { code: 'GR2831', dayId: 'lv240-V1U1D2', dayLabel: 'Vol.1 Unit1 Day2', level: '240' });
const id3 = r.id;
await postJson('/api/speak/finish', { id: id3, code: 'GR2831', kind: 'free', durationSec: 300, items: [
  { kind: 'sent', en: 'This is a ruler.', ko: '', tries: 1, clip: 0, scores: { pron: 70, accuracy: 72, fluency: 75, completeness: 100, prosody: 60 },
    words: [{ w: 'ruler', acc: 55, err: 'Mispronunciation', ph: [{ p: 'ɹ', acc: 30 }, { p: 'u', acc: 90 }] }, { w: 'this', acc: 90, err: 'None', ph: [['ð', 40], ['ɪ', 95]] }] }] });
assert.deepEqual(records.get(id3).items[0].words[0].ph, [['ɹ', 30], ['u', 90]]);
assert.equal(records.get(id3).kind, 'free');
records.get(id3).date = records.get(id3).date; // 이번 달
assert.equal((await call('/api/speak/monthly')).success, false); // 비밀번호 필요
r = await call('/api/speak/monthly?month=' + records.get(id3).date.slice(0, 7), { headers: { 'X-Dashboard-Password': encodeURIComponent('고래') } });
assert.equal(r.success, true);
const st = r.students.find(x => x.name === '김하윤');
assert.ok(st.sessions >= 1 && st.free >= 1 && st.days >= 1);
assert.ok(Array.isArray(st.dates) && st.avg && 'pron' in st.avg);
assert.equal(st.weakWords[0].k, 'ruler');
const page2 = await (await worker.fetch(new Request('https://w.test/'), env)).text();
assert.ok(page2.includes('월간 분석지 뽑기'));

// 18) AI 영어 대화문: 레벨별 줄 수, Cloudflare AI(Llama) 각색, 교재 대체, 무료 음성
const dayItems = [{ en: 'What is it?', ko: '그것은 무엇이니?' }, { en: "It's a pen.", ko: '그것은 펜이야.' }, { en: 'What is it?', ko: '' }, { en: "It's a ruler.", ko: '자야.' }, { en: 'pen', kind: 'word' }];
const llamaCalls = [];
let llamaOut = [];
const GOOD = '{"title_ko":"필통 구경","turns":[{"q_en":"Hi, Whaley! What is in your pencil case?","q_ko":"안녕, 웨일리! 필통에 뭐 있어?","a_en":"Hi! I have a pen.","a_ko":"안녕! 펜이 있어.","picture":"Pencil Case!"},{"q_en":"Cool! Do you have a ruler?","q_ko":"멋지다! 자도 있어?","a_en":"Yes, I do. See you tomorrow!","a_ko":"응, 있어. 내일 봐!","picture":"ruler"},{"q_en":"Extra?","q_ko":"","a_en":"Extra","a_ko":"","picture":""}]}';
const BAD = '{"title_ko":"x","turns":[{"q_en":"What is it?","q_ko":"","a_en":"It is a pen?","a_ko":"","picture":""},{"q_en":"What is it?","q_ko":"","a_en":"It is a pen.","a_ko":"","picture":""}]}';
const envD = { ...env, ANTHROPIC_API_KEY: '', AI: { run: async (model, input) => {
  llamaCalls.push(model);
  if (model.includes('llama')) return { response: 'Sure! ' + (llamaOut.shift() || GOOD) };
  if (model.includes('melotts')) return { audio: btoa('x'.repeat(800)) };
  throw new Error('no');
} } };
// 묻는 날 (레슨 번호 짝수): 아이가 묻고 웨일리가 대답 — 240은 아이 2문장
r = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'dialog', level: '240', dayId: 'lv240-V1U1D2', items: dayItems }, envD);
assert.equal(r.success, true); assert.equal(r.engine, 'cloudflare'); assert.equal(r.count, 4); assert.equal(r.mode, 'ask');
assert.equal(r.lines.length, 4); assert.equal(r.order, 'kid'); assert.deepEqual(r.cast, ['whaley']);
assert.deepEqual(r.lines.map(l => l.who), ['kid', 'whaley', 'kid', 'whaley']);
assert.equal(r.lines[0].to, 'whaley'); assert.equal(r.lines[0].pic, 'pencil case'); assert.equal(r.lines[3].en, 'Yes, I do. See you tomorrow!');
assert.equal(r.title, '필통 구경');
// 대답하는 날 (홀수): 웨일리가 묻고 아이가 대답 · 규칙에 어긋난 첫 답(같은 질문·물음표 대답)은 버리고 다시 만든다
llamaOut = [BAD];
const callsBefore = llamaCalls.length;
r = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'dialog', level: '240', dayId: 'lv240-V1U1D1', items: dayItems }, envD);
assert.equal(r.mode, 'answer'); assert.equal(r.order, 'whaley'); assert.equal(r.engine, 'cloudflare');
assert.equal(llamaCalls.length - callsBefore, 2);
assert.deepEqual(r.lines.map(l => l.who), ['whaley', 'kid', 'whaley', 'kid']);
// 레벨별 줄 수: 아이 문장 파닉스 1 · 520 3 · 860 4 · 1240 5 · 1680 6
for (const [lv, n] of [['phonics', 2], ['520', 6], ['860', 8], ['1240', 10], ['1680', 12]]) {
  const rr = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'dialog', level: lv, items: dayItems }, { ...env, ANTHROPIC_API_KEY: '', AI: null });
  assert.equal(rr.count, n); assert.equal(rr.lines.length, n);
}
// AI 가 없으면: 인사 → 교재 묻고-답하기 → 끝인사
r = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'dialog', level: '240', dialogMode: 'ask', items: dayItems }, { ...env, ANTHROPIC_API_KEY: '', AI: null });
assert.equal(r.engine, 'textbook'); assert.deepEqual(r.lines.map(l => l.en), ['Hi, Whaley! What is it?', "It's a pen.", 'Wow! What is your favorite color?', 'My favorite color is blue. See you tomorrow!']);
r = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'dialog', level: '520', dialogMode: 'answer', items: dayItems }, { ...env, ANTHROPIC_API_KEY: '', AI: null });
assert.deepEqual(r.lines.map(l => l.who), ['whaley', 'kid', 'whaley', 'kid', 'whaley', 'kid']);
assert.equal(r.lines[0].en, 'Hi! How are you today?'); assert.ok(r.lines[5].en.endsWith('Bye, Whaley!'));
// 센텐스뱅크 카드(240 이상): 사진 번호가 그 차례에 붙고, 없는 번호·사진 안 쓴 대화는 다시 만든다
const cardsIn = [{ no: '002', q: 'What is it?', a: "It's a pen.", ko: '그것은 펜이야.' }, { no: '003', q: 'What is it?', a: "It's an eraser.", ko: '지우개야.' },
  { no: '001', q: '그것은 무엇이니?', a: 'What is it?' }, { no: 'x9', q: 'Hi?', a: 'Hi.' }];
const CARD_OK = '{"title_ko":"사진 보며","turns":[{"q_en":"Hi! Look at this. What is it?","q_ko":"","a_en":"Hi, Whaley! It\'s a pen.","a_ko":"","picture":"pen","card":"002"},{"q_en":"Nice! What is this one?","q_ko":"","a_en":"It\'s an eraser. Bye, Whaley!","a_ko":"","picture":"eraser","card":"003"}]}';
const CARD_NONE = '{"title_ko":"x","turns":[{"q_en":"Hi! How are you?","q_ko":"","a_en":"I am fine.","a_ko":"","picture":"","card":"777"},{"q_en":"Do you like pens?","q_ko":"","a_en":"Yes, I do. Bye!","a_ko":"","picture":"pen","card":""}]}';
llamaOut = [CARD_NONE, CARD_OK];
r = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'dialog', level: '240', dayId: 'lv240-V1U1D3', items: dayItems, cards: cardsIn }, envD);
assert.equal(r.engine, 'cloudflare'); assert.deepEqual(r.lines.map(l => l.card), ['002', '002', '003', '003']);
// AI 가 없으면 카드 짝으로: 인사 + "이 사진 봐" → 카드 대답, 같은 질문은 "And this one?"
r = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'dialog', level: '240', dialogMode: 'answer', items: dayItems, cards: cardsIn }, { ...env, ANTHROPIC_API_KEY: '', AI: null });
assert.deepEqual(r.lines.map(l => l.en), ['Hi! Look at this picture. What is it?', "It's a pen.", 'Wow! And this one? What is it?', "It's an eraser. Bye, Whaley!"]);
assert.deepEqual(r.lines.map(l => l.card), ['002', '002', '003', '003']);
// 파닉스는 카드를 쓰지 않는다
r = await postJson('/api/speak/talk', { code: 'GR2831', mode: 'dialog', level: 'phonics', dialogMode: 'ask', items: dayItems, cards: cardsIn }, { ...env, ANTHROPIC_API_KEY: '', AI: null });
assert.ok(r.lines.every(l => !l.card));
// 어느 레벨이든 대화 상대는 웨일리
assert.deepEqual((await postJson('/api/speak/talk', { code: 'GR2831', mode: 'dialog', level: '1680', items: dayItems }, { ...env, ANTHROPIC_API_KEY: '', AI: null })).cast, ['whaley']);
// 원생이 아니면 안 됨
assert.equal((await postJson('/api/speak/talk', { code: 'ZZ9999', mode: 'dialog', level: '240', items: dayItems }, envD)).success, false);
// 무료 음성: Azure 없으면 Cloudflare AI 음성
const tts = await call('/api/speak/tts?t=' + encodeURIComponent('Is it a ruler?'), {}, { ...envD, AZURE_SPEECH_KEY: '' });
assert.equal(tts.status, 200); assert.equal(tts.headers.get('content-type'), 'audio/mpeg');
assert.ok(llamaCalls.includes('@cf/myshell-ai/melotts'));
// 대화 저장 모양
r = await postJson('/api/speak/start', { code: 'GR2831', dayId: 'lv240-V1U1D1' });
const id4 = r.id;
await postJson('/api/speak/finish', { id: id4, code: 'GR2831', dialogTitle: '문구점에서', items: [], talk: [
  { ai: 'What is it?', aiKo: '그게 뭐야?', kid: 'It is a pen.', kidKo: '펜이야.', tries: 1, clip: 11, scores: { pron: 88 }, words: [{ w: 'pen', acc: 90, err: 'None', ph: [['p', 92]] }] }] });
assert.equal(records.get(id4).talk[0].kid, 'It is a pen.'); assert.equal(records.get(id4).talk[0].clip, 11);
assert.equal(records.get(id4).dialogTitle, '문구점에서');

// ── 19) 내 캐릭터 · 진주 상점 ──
{
  const { createRequire } = await import('node:module');
  const Avatar = createRequire(import.meta.url)('../speak/avatar.js');
  const src = await (await import('node:fs/promises')).readFile(new URL('./hello-world.js', import.meta.url), 'utf8');
  const wp = JSON.parse(src.match(/const AVATAR_PRICES = (\{[\s\S]*?\});/)[1].replace(/'/g, '"').replace(/,\s*\}/, '}'));
  assert.deepEqual(wp, Avatar.prices()); // 앱과 워커 가격이 같아야 한다
  assert.ok(Avatar.svg({ char: 'g1', hat: 'poop', glasses: 'star', pet: 'crab' }).includes('char/hat-poop.webp'));
  assert.ok(!Avatar.svg({ char: 'pirate', hat: 'crown' }).includes('hat-crown')); // 모자를 이미 쓴 의상
}
// id4 는 끝냄(10) + AI 대화 1줄(2) = 12, 시작 선물 30
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'get' });
assert.equal(r.success, true); assert.equal(r.look, null);
const earned0 = r.pearls.earned; assert.ok(earned0 >= 42, 'earned ' + earned0);
// 안 산 물건은 저장할 때 빠진다
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'save', look: { char: 'g2', hat: 'crown', glasses: 'none', hair: 'old' }, nick: 'Happy Pickle<3' });
assert.equal(r.success, true); assert.equal(r.look.char, 'g2'); assert.equal(r.look.hat, undefined); assert.equal(r.look.hair, undefined); assert.equal(r.nick, 'Happy Pickle');
// 사기 → 진주가 줄고, 산 물건은 저장된다
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'buy', item: 'hat:cat' });
assert.equal(r.success, true); assert.ok(r.owned.includes('hat:cat')); assert.equal(r.pearls.left, earned0 - 40);
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'buy', item: 'hat:cat' }); // 두 번 사도 한 번만
assert.equal(r.pearls.left, earned0 - 40);
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'save', look: { char: 'g2', hat: 'cat' } });
assert.equal(r.look.hat, 'cat');
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'buy', item: 'pet:whale' }); // 150 — 모자람
assert.equal(r.success, false); assert.equal(r.error, '진주가 모자라요');
assert.equal((await postJson('/api/speak/avatar', { code: 'GR2831', action: 'buy', item: 'hat:rocket' })).success, false);
assert.equal((await postJson('/api/speak/avatar', { code: 'ZZ9999', action: 'get' })).success, false);
// 진주 ↔ 고래 포인트 (진주 10개 = 1P, 진주→포인트는 한 달 50P까지)
records.set('stu-1', { name: '김하윤' }); kinds.set('stu-1', 'student');
records.set('pt-seed', { id: 'pt-seed', studentId: 'stu-1', date: '2026-01-01', amount: 30, source: 'manual' }); kinds.set('pt-seed', 'point');
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'get' });
assert.equal(r.whale.balance, 30); const left0 = r.pearls.left;
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'toPoint', points: 2 });
assert.equal(r.success, true, r.error); assert.equal(r.pearls.left, left0 - 20); assert.equal(r.whale.balance, 32); assert.equal(r.whale.monthOut, 2);
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'fromPoint', points: 1 });
assert.equal(r.success, true, r.error); assert.equal(r.pearls.left, left0 - 10); assert.equal(r.whale.balance, 31);
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'fromPoint', points: 999 });
assert.equal(r.success, false); assert.match(r.error, /포인트가 모자라요/);
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'toPoint', points: 49 });
assert.equal(r.success, false); assert.match(r.error, /진주가 모자라요|한 달에 50P/);
assert.equal([...records.values()].filter(v => v.source === 'whaley-pearl').length, 2);
r = await postJson('/api/speak/avatar', { code: 'GR2831', action: 'get' });
assert.equal(r.pearls.left, left0 - 10); // 다시 불러와도 그대로
// 끝낼 때 받은 진주와 캐릭터가 결과에 남는다
r = await postJson('/api/speak/start', { code: 'GR2831', dayId: 'lv240-V1U1D1' });
const id5 = r.id;
r = await postJson('/api/speak/finish', { id: id5, code: 'GR2831', avatar: { char: 'g2', hat: 'cat', bad: 'x' }, items: [{ kind: 'sent', en: 'It is a pen.', tries: 1, scores: { pron: 95 } }],
  talk: [{ order: 'kid', who: 'tako', scene: '🎒 bag', kid: 'What is it?', ai: 'It is a pen!', tries: 1, clip: 1, scores: { pron: 80 } }, { order: 'kid', who: 'nobody', kid: 'Hi', ai: 'Hello', tries: 1 }] });
assert.equal(r.pearls, 10 + 2 * 2 + 1);
assert.deepEqual(records.get(id5).avatar, { char: 'g2', hat: 'cat' });
assert.equal(records.get(id5).talk[0].who, 'tako'); assert.equal(records.get(id5).talk[0].scene, 'bag'); assert.equal(records.get(id5).talk[1].who, undefined);

// 20) 대화 음성(80번) 표시
r = await postJson('/api/speak/start', { code: 'GR2831', dayId: 'lv240-V1U1D1' });
await postJson('/api/speak/finish', { id: r.id, code: 'GR2831', dialogAudio: true, items: [], talk: [] });
assert.equal(records.get(r.id).dialogAudio, 80);
// 21) 캐릭터 3D 그림: 목록에 있는 것만, 한 번 만들면 저장소에서
{
  let aiN = 0;
  const envA = { ...env, AI: { run: async (model) => { aiN++; assert.equal(model, '@cf/leonardo/lucid-origin'); return { image: btoa('\x89PNG' + 'x'.repeat(3000)) }; } } };
  const a1 = await call('/api/speak/art?id=kid-b1&m=lucid', {}, envA);
  assert.equal(a1.status, 200); assert.equal(a1.headers.get('content-type'), 'image/png');
  const a2 = await call('/api/speak/art?id=kid-b1&m=lucid', {}, envA);
  assert.equal(a2.status, 200); assert.equal(aiN, 1); // 두 번째는 저장해 둔 그림
  assert.equal((await call('/api/speak/art?id=anything-else', {}, envA)).success, false);
}

console.log('웨일리 스피킹: 모두 통과');
