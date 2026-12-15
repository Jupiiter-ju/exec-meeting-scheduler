// End-to-end health check of the production booking webhook.
// Uses callerName "เทสระบบ", company "TEST", no email (no invites), far-future Mon/Tue dates, and cancels everything it creates.
const URL = 'https://regionalteam.bifrostconnect.co.th/webhook/exec-meeting';
const ORIGIN = 'https://jupiiter-ju.github.io';
const WHO = { callerName: 'เทสระบบ', requesterEmail: '' };
const MON = '2027-02-01', TUE = '2027-02-02', MON2 = '2027-02-08';

const results = [];
const times = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}
async function wh(payload, extraHeaders = {}) {
  const t0 = Date.now();
  const res = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json', ...extraHeaders }, body: JSON.stringify(payload) });
  const txt = await res.text();
  let json; try { json = JSON.parse(txt); } catch { json = null; }
  const ms = Date.now() - t0;
  times.push({ action: payload.action, ms });
  return { status: res.status, json, txt, ms, headers: res.headers };
}
const free = j => ((j && j.allSlots) || []).filter(s => s.available).map(s => s.start);
const short = o => JSON.stringify(o).slice(0, 260);

async function cleanup() {
  const r = await wh({ action: 'find_meeting', date: '', topic: '', ...WHO });
  const matches = (r.json && r.json.matches) || [];
  const batches = [...new Set(matches.map(m => m.batchId).filter(Boolean))];
  for (const b of batches) await wh({ action: 'cancel_batch', batchId: b, ...WHO });
  for (const m of matches.filter(x => !x.batchId)) {
    await wh({ action: 'cancel', source: 'website', date: m.start.slice(0, 10), time: m.start.slice(11, 16), topic: (m.description.match(/หัวข้อ:\s*(.+)/) || [])[1] || '', ...WHO });
  }
  const again = await wh({ action: 'find_meeting', date: '', topic: '', ...WHO });
  return { before: matches.length, after: ((again.json && again.json.matches) || []).length };
}

try {
  console.log('=== 0. leftovers from earlier tests');
  const pre = await cleanup();
  check('no stale test events before start', pre.after === 0, `found ${pre.before}, remaining ${pre.after}`);

  console.log('\n=== 1. get_availability');
  const aExe = await wh({ action: 'get_availability', date: MON, executives: ['exe'] });
  check('availability exe (array form) returns 8 slots', aExe.status === 200 && aExe.json?.allSlots?.length === 8 && aExe.json.dayNameTh === 'วันจันทร์', `${aExe.ms}ms free=${free(aExe.json).join(',')}`);
  const aBoth = await wh({ action: 'get_availability', date: MON, executives: 'both' });
  check('availability "both" (Discord string form) works', aBoth.status === 200 && aBoth.json?.allSlots?.length === 8, `free=${free(aBoth.json).join(',')}`);
  const aBlocked = aBoth.json?.allSlots?.filter(s => ['14:00', '14:30'].includes(s.start)).every(s => !s.available);
  check('fixed blocked times respected (Mon 14:00/14:30 closed for both)', !!aBlocked);
  const aWed = await wh({ action: 'get_availability', date: '2027-02-03', executives: ['exe'] });
  check('Wednesday is rejected', aWed.status !== 200 || aWed.json?.success === false, `HTTP ${aWed.status} ${short(aWed.json ?? aWed.txt)}`);
  const aHol = await wh({ action: 'get_availability', date: '2026-12-07', executives: ['exe'] });
  check('holiday flagged (2026-12-07)', aHol.json?.isHoliday === true && free(aHol.json).length === 0, `isHoliday=${aHol.json?.isHoliday}`);
  const cors = await wh({ action: 'get_availability', date: MON, executives: ['combo'] }, { Origin: ORIGIN });
  const acao = cors.headers.get('access-control-allow-origin');
  check('CORS header present for the website origin', acao === '*' || acao === ORIGIN, `access-control-allow-origin=${acao}`);

  const F = free(aBoth.json);
  if (F.length < 2) throw new Error('not enough free slots on ' + MON + ' to run booking tests: ' + F.join(','));
  const S1 = F[0], S2 = F[1], S3 = F[2] || F[0], S4 = F[3] || F[1];

  console.log('\n=== 2. single booking, conflict, find, cancel, re-book');
  const bk = p => ({ action: 'book', source: 'website', executives: ['exe'], participants: '', company: 'TEST', ...WHO, ...p });
  const b1 = await wh(bk({ date: MON, start: S1, topic: 'HCsingle' }));
  check('book single', b1.json?.success === true && b1.json.events?.length === 1, `${b1.ms}ms ${MON} ${S1} ${short(b1.json ?? b1.txt)}`);
  const b1dup = await wh(bk({ date: MON, start: S1, topic: 'HCdup' }));
  check('booking a taken slot is refused with JSON + otherAvailableSlots', b1dup.json?.success === false && Array.isArray(b1dup.json.otherAvailableSlots) && !b1dup.json.otherAvailableSlots.includes(S1), short(b1dup.json ?? `EMPTY BODY "${b1dup.txt}"`));
  const f1 = await wh({ action: 'find_meeting', date: MON, topic: '', ...WHO });
  check('find_meeting sees it', f1.json?.matches?.some(m => m.summary.includes('HCsingle') && m.start.slice(11, 16) === S1 && m.dayNameTh === 'วันจันทร์'), `matches=${f1.json?.matches?.length}`);
  const fOther = await wh({ action: 'find_meeting', date: MON, topic: '', callerName: 'ไม่มีคนนี้ในระบบ', requesterEmail: '' });
  check('another caller cannot see it', (fOther.json?.matches || []).length === 0);
  const cOther = await wh({ action: 'cancel', source: 'website', date: MON, time: S1, topic: 'HCsingle', callerName: 'ไม่มีคนนี้ในระบบ', requesterEmail: '' });
  check('another caller cannot cancel it', cOther.json?.success === false, short(cOther.json ?? cOther.txt));
  const c1 = await wh({ action: 'cancel', source: 'website', date: MON, time: S1, topic: 'HCsingle', ...WHO });
  check('cancel single', c1.json?.success === true, short(c1.json ?? c1.txt));
  const b1again = await wh(bk({ date: MON, start: S1, topic: 'HCrebook' }));
  check('re-book a cancelled slot (tombstone fix)', b1again.json?.success === true, short(b1again.json ?? b1again.txt));
  const c1again = await wh({ action: 'cancel', source: 'website', date: MON, time: S1, topic: 'HCrebook', ...WHO });
  check('cancel the re-booking', c1again.json?.success === true);

  console.log('\n=== 3. race: 2 concurrent bookings on one slot');
  const [r1, r2] = await Promise.all([wh(bk({ date: MON, start: S2, topic: 'HCraceA' })), wh(bk({ date: MON, start: S2, topic: 'HCraceB' }))]);
  const wins = [r1, r2].filter(r => r.json?.success === true).length;
  check('exactly one of two concurrent bookings wins', wins === 1, `wins=${wins} | ${short(r1.json ?? r1.txt)} | ${short(r2.json ?? r2.txt)}`);
  const fr = await wh({ action: 'find_meeting', date: MON, topic: '', ...WHO });
  const raceEvents = (fr.json?.matches || []).filter(m => /HCrace/.test(m.summary));
  check('only one event exists for that slot', raceEvents.length === 1 && raceEvents[0].eventIds.length === 1, `events=${raceEvents.length}`);
  for (const m of raceEvents) await wh({ action: 'cancel', source: 'website', date: MON, time: S2, topic: /HCraceA/.test(m.summary) ? 'HCraceA' : 'HCraceB', ...WHO });

  console.log('\n=== 4. both executives in one booking');
  const bb = await wh(bk({ date: MON, start: S3, topic: 'HCboth', executives: ['exe', 'combo'] }));
  check('book both executives creates 2 events', bb.json?.success === true && bb.json.events?.length === 2, `${bb.ms}ms ${short(bb.json ?? bb.txt)}`);
  const fb = await wh({ action: 'find_meeting', date: MON, topic: 'HCboth', ...WHO });
  const g = (fb.json?.matches || []).find(m => m.summary.includes('HCboth'));
  check('find_meeting groups the 2 calendars into 1 meeting', !!g && g.calendarIds.length === 2);
  const cb = await wh({ action: 'cancel', source: 'website', date: MON, time: S3, topic: 'HCboth', ...WHO });
  check('one cancel removes both events', cb.json?.success === true);
  const fb2 = await wh({ action: 'find_meeting', date: MON, topic: 'HCboth', ...WHO });
  check('both events are gone', !(fb2.json?.matches || []).some(m => m.summary.includes('HCboth')));

  console.log('\n=== 5. batch booking and batch cancel');
  const bm = p => ({ action: 'book_multi', source: 'website', start: S4, executives: ['exe'], participants: '', company: 'TEST', ...WHO, ...p });
  const m1 = await wh(bm({ dates: [MON, TUE, '2027-02-03'], topic: 'HCbatchA' }));
  check('book_multi books valid days and reports the invalid one', m1.json?.success === true && m1.json.booked?.includes(MON) && m1.json.failed?.some(f => f.date === '2027-02-03'), `${m1.ms}ms booked=${m1.json?.booked} failed=${short(m1.json?.failed)}`);
  const m2 = await wh(bm({ dates: [MON2], topic: 'HCbatchB' }));
  check('second batch booked', m2.json?.success === true && m2.json.booked?.length === 1, `batchId=${m2.json?.batchId}`);
  const amb = await wh({ action: 'cancel_batch', ...WHO });
  check('ambiguous cancel_batch refuses and deletes nothing', amb.json?.success === false && /มากกว่า 1 ชุด/.test(amb.json.error || ''), short(amb.json ?? amb.txt));
  const cbB = await wh({ action: 'cancel_batch', topic: 'HCbatchB', ...WHO });
  check('cancel_batch by topic removes only batch B', cbB.json?.success === true && cbB.json.batchId === m2.json?.batchId && cbB.json.deletedDates?.join() === MON2, short(cbB.json ?? cbB.txt));
  const cbA = await wh({ action: 'cancel_batch', batchId: m1.json?.batchId, ...WHO });
  check('cancel_batch by batchId returns real deletedDates', cbA.json?.success === true && cbA.json.deletedDates?.join() === (m1.json?.booked || []).join(), short(cbA.json ?? cbA.txt));
} catch (e) {
  check('script ran to completion', false, e.message);
} finally {
  console.log('\n=== 6. cleanup');
  const post = await cleanup();
  check('no test events left on the calendars', post.after === 0, `found ${post.before} leftover, remaining ${post.after}`);
  const by = {};
  for (const t of times) (by[t.action] ||= []).push(t.ms);
  console.log('\n=== response times (ms)');
  for (const [a, v] of Object.entries(by)) console.log(`${a.padEnd(18)} n=${String(v.length).padEnd(3)} avg=${Math.round(v.reduce((x, y) => x + y, 0) / v.length)} max=${Math.max(...v)}`);
  const failed = results.filter(r => !r.ok);
  console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed` + (failed.length ? '\nFAILED: ' + failed.map(f => f.name).join(' | ') : ''));
}
