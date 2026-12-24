'use strict';
// An invitation from the app, for someone who does not have it. Everything the page shows is in the address after the #, which a browser
// never sends to a server. The page has no way to send anything either (see the Content-Security-Policy in plan.html): the answer goes back
// as a link in the guest's own message. The app's side is SchedulingCore/GuestLink.swift.
const $ = id => document.getElementById(id);
const TINTS = ['#B3D6FF', '#CDF08A', '#FFB0CF', '#FFC9A3', '#D5C6FF', '#A6EDD6', '#D5C6FF', '#B3D6FF'];     // behind each creature colour

const read = text => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const write = value => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text = (v, most) => typeof v === 'string' ? v.trim().slice(0, most) : '';
const time = v => Number.isFinite(v) && v > 0 && v < 1e11 ? new Date(v * 1000) : null;
const eighth = v => Number.isInteger(v) && v >= 0 && v < 8 ? v : 0;

/// The same creature as the app draws for this name.
function creature(name) {
  let h = 1469598103934665603n; const all = (1n << 64n) - 1n;
  for (const b of new TextEncoder().encode(name.toLowerCase())) h = ((h ^ BigInt(b)) * 1099511628211n) & all;
  const pick = () => { const n = Number((h >> 33n) % 8n); h = (h * 6364136223846793005n + 1442695040888963407n) & all; return n; };
  return [pick(), pick()];
}
const picture = ([species, color], mood) => `creatures/${species}${color}-${mood}.svg`;

const locale = (navigator.languages || []).find(l => /^en/i.test(l)) || 'en';
const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
/// The hour where it happens. Someone who is somewhere else is told whose hour it is.
function when(start, end, zone) {
  let at = zone;
  try { new Intl.DateTimeFormat(locale, { timeZone: at }); } catch { at = undefined; }
  const day = new Intl.DateTimeFormat(locale, { timeZone: at, weekday: 'long', month: 'long', day: 'numeric' }), hour = new Intl.DateTimeFormat(locale, { timeZone: at, hour: 'numeric', minute: '2-digit' });
  const hours = end ? hour.formatRange(start, end) : hour.format(start);
  const away = at && at !== here && hour.format(start) !== new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(start);
  return `${day.format(start)}, ${hours}${away ? ` (${at.split('/').pop().replace(/_/g, ' ')} time)` : ''}`;
}

function show(who, title, line, note) { $('who').textContent = who; $('title').textContent = title; $('when').textContent = line; $('note').textContent = note; $('card').hidden = false; }
function lone(title, line) { $('host').src = picture([0, 3], 'no'); $('ask').hidden = true; show('', title, line, ''); }

function invitation(i) {
  const plan = { id: text(i.i, 40), from: text(i.f, 20), title: text(i.t, 80), start: time(i.s), end: time(i.e), zone: text(i.z, 60), look: [eighth(i.k), eighth(i.c)] };
  if (!plan.id || !plan.title || !plan.start) throw new Error('incomplete');
  const from = plan.from || 'your friend', line = when(plan.start, plan.end, plan.zone);
  $('stage').style.setProperty('--tint', TINTS[plan.look[1]]);
  if ((plan.end || plan.start) < new Date()) return lone('This one is over', `${plan.title}, ${line}`);

  const ask = () => {
    $('host').src = picture(plan.look, 'wave'); $('guest').hidden = true; $('stage').className = 'stage';
    $('ask').hidden = false; $('done').hidden = true;
    show(plan.from ? `${plan.from} asks` : 'You\'re invited', plan.title, line, 'Nothing you write here is saved or sent by this page.');
  };
  let answer = '';
  const reply = coming => {
    const name = $('name').value.trim().split(/\s+/)[0];
    $('name').classList.toggle('missing', !name);
    if (!name) { $('name').focus(); return; }
    answer = `${coming ? 'I can come' : 'I can\'t come'}: ${plan.title}, ${line}\n${location.href.split('#')[0]}#a=${write({ i: plan.id, n: name, t: plan.title, y: coming, s: plan.start / 1000, k: plan.look[0], c: plan.look[1] })}`;
    $('host').src = picture(plan.look, coming ? 'yes' : 'no');
    $('guest').src = picture(creature(name), coming ? 'yes' : 'no'); $('guest').hidden = false;
    $('stage').className = 'stage two'; void $('stage').offsetWidth; if (coming) $('stage').classList.add('hop');
    $('ask').hidden = true; $('done').hidden = false; $('calendar').hidden = !coming; $('send').textContent = `Tell ${from}`;
    show('One more tap', coming ? 'You\'re in' : 'Not this time', `${plan.title}, ${line}`, `Your answer goes in a message you send. ${plan.from || 'Your friend'} taps the link in it.`);
  };
  $('ask').onsubmit = e => { e.preventDefault(); reply(true); };
  $('no').onclick = () => reply(false);
  $('again').onclick = ask;
  $('send').onclick = async () => {
    if (navigator.share) { try { await navigator.share({ text: answer }); $('who').textContent = 'All done'; return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(answer); $('send').textContent = 'Copied'; $('note').textContent = `Paste it in your chat with ${from}.`; } catch { prompt('Copy your answer', answer); }
  };
  $('calendar').onclick = () => {
    const stamp = d => d.toISOString().replace(/[-:]|\.\d+/g, ''), plain = s => s.replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' ');
    const file = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Add a//Invitation//EN', 'BEGIN:VEVENT', `UID:${plain(plan.id)}@add-a`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(plan.start)}`,
      `DTEND:${stamp(plan.end || new Date(+plan.start + 7200000))}`, `SUMMARY:${plain(plan.title)}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([file], { type: 'text/calendar' })); a.download = 'plan.ics'; a.click();
  };
  ask();
}

/// The link that came back, opened by whoever asked.
function answered(raw, a) {
  const name = text(a.n, 20), start = time(a.s), title = text(a.t, 80);
  if (!name || !start) throw new Error('incomplete');
  const mood = a.y === true ? 'yes' : 'no', look = [eighth(a.k), eighth(a.c)];
  $('stage').style.setProperty('--tint', TINTS[look[1]]);
  $('host').src = picture(look, mood); $('guest').src = picture(creature(name), mood); $('guest').hidden = false; $('stage').className = a.y === true ? 'stage two hop' : 'stage two';
  $('ask').hidden = true; $('back').hidden = false; $('open').href = `adda://guest?a=${raw}`;
  show('', `${name} ${a.y === true ? 'is coming' : 'can\'t come'}`, `${title}, ${when(start)}`, 'Open it on the iPhone you asked from, and the plan shows it.');
  document.title = $('title').textContent;
}

function start() {
  const [kind, raw] = [location.hash.slice(1, 3), location.hash.slice(3)];
  try { if (kind === 'i=') invitation(read(raw)); else if (kind === 'a=') answered(raw.replace(/[^\w-]/g, ''), read(raw)); else throw new Error('empty'); }
  catch { lone('This link is not complete', 'Ask for it again, and open the whole link.'); }
}
addEventListener('hashchange', () => location.reload());
start();
