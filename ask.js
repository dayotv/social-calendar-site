'use strict';
// A question card texted from the app, for someone who does not have it. As with plan.js, everything is in the address after the #, which a
// browser never sends to a server, and the answer goes back as a link in the person's own message. The app's side builds the same links:
// base64url JSON with sorted keys, #q= a question, #a= the same with who answered (n) and what they said (r).
const $ = id => document.getElementById(id);
const TINTS = ['#B3D6FF', '#CDF08A', '#FFB0CF', '#FFC9A3', '#D5C6FF', '#A6EDD6', '#D5C6FF', '#B3D6FF'];     // behind each creature colour
const FIXED = { likely: ['from', 'to'], never: ['yes', 'no'], dare: ['done', 'pass'] };
const STYLES = ['question', 'rather', 'knowMe', 'likely', 'never', 'truth', 'dare'];

const read = raw => {
  if (raw.length > 40000 || !/^[\w-]+$/.test(raw)) throw new Error('odd');
  const bytes = Uint8Array.from(atob(raw.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
};
const write = value => {
  const sorted = Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(sorted)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const link = (kind, value) => `${location.href.split('#')[0]}#${kind}=${write(value)}`;

// Length in characters as the app counts them: an emoji is one.
const length = s => Intl.Segmenter ? [...new Intl.Segmenter().segment(s)].length : [...s].length;
const text = (v, most, least = 0) => typeof v === 'string' && v.length <= most * 16 && length(v) <= most && v.trim().length >= least;
const whole = (v, most) => Number.isInteger(v) && v >= 0 && v <= most;

/// The same creature as the app draws for this name.
function creature(name) {
  let h = 1469598103934665603n; const all = (1n << 64n) - 1n;
  for (const b of new TextEncoder().encode(name.toLowerCase())) h = ((h ^ BigInt(b)) * 1099511628211n) & all;
  const pick = () => { const n = Number((h >> 33n) % 8n); h = (h * 6364136223846793005n + 1442695040888963407n) & all; return n; };
  return [pick(), pick()];
}
const picture = ([species, color], mood) => `creatures/${species}${color}-${mood}.svg`;

/// The card in a link, or nothing at all: whatever is odd is refused. Only the fields of the contract are kept.
function card(c, back) {
  const bad = () => { throw new Error('odd'); };
  if (!c || c.v !== 1 || typeof c.i !== 'string' || !/^[A-Za-z0-9]{8,12}$/.test(c.i)) bad();
  if (!text(c.f, 20) || !whole(c.k, 7) || !whole(c.c, 7) || !whole(c.t, 5) || !STYLES.includes(c.s)) bad();
  if (!text(c.q, 300) || !Array.isArray(c.o) || c.o.length > 4 || !c.o.every(o => text(o, 120, 1))) bad();
  if ((!c.q.trim() && !c.o.length) || (c.s === 'rather' && c.o.length < 2)) bad();
  const out = { v: 1, i: c.i, f: c.f, k: c.k, c: c.c, s: c.s, q: c.q, o: c.o, t: c.t };
  const codes = codesFor(out);
  const answer = v => text(v, 300, 1) && (!codes || codes.includes(v));
  if (c.a !== undefined) { if (!answer(c.a)) bad(); out.a = c.a; }
  if (back) { if (!text(c.n, 20, 1) || !answer(c.r)) bad(); out.n = c.n; out.r = c.r; }
  return out;
}
/// What can be picked, or null when the answer is typed.
const codesFor = c => FIXED[c.s] || ((c.s === 'rather' || c.s === 'knowMe') && c.o.length ? c.o : null);

/// A stored answer in the words of whoever is reading. `asker` is true for whoever sent the card.
function words(c, value, asker) {
  if (c.s === 'likely') return value === 'from' ? (asker ? 'Me' : c.f.trim() || 'Your friend') : (asker ? c.n.trim() : 'Me');
  if (c.s === 'never') return value === 'yes' ? 'I Have' : 'I Haven\u2019t';
  if (c.s === 'dare') return value === 'done' ? 'Did It' : 'Passed';
  return value;
}

/// The heading of the card and the words under it.
function heading(c) {
  const q = c.q.trim(), who = c.f.trim();
  if (c.s === 'rather') return ['Would you rather', /^would you rather/i.test(q) || q.toLowerCase().includes(c.o[0].trim().toLowerCase()) ? '' : q];
  if (c.s === 'knowMe') return [`How well do you know ${who || 'your friend'}?`, q];
  if (c.s === 'likely') return /^who\b/i.test(q) ? [q, ''] : ['Who is most likely to', q];
  if (c.s === 'never') return /^never\b/i.test(q) ? [q, ''] : ['Never have I ever', q];
  if (c.s === 'truth') return ['Truth', q];
  if (c.s === 'dare') return ['Dare', q];
  return [q || c.o[0], ''];
}

function box(tag, words, colour) { const e = document.createElement(tag); e.className = `choice c${colour}`; e.textContent = words; return e; }
function line(words) { const e = document.createElement('p'); e.className = 'whose'; e.textContent = words; return e; }
function show(who, title, prompt) { $('who').textContent = who; $('title').textContent = title; $('prompt').textContent = prompt; $('title').classList.toggle('long', title.length > 70); $('note').textContent = ''; $('card').hidden = false; }
function lone(title, prompt) { $('host').src = picture([0, 3], 'no'); show('', title, prompt); }

/// Both creatures side by side.
function pair(c, name, mood) {
  $('host').src = picture([c.k, c.c], mood); $('host').alt = `${c.f.trim() || 'Your friend'}\u2019s creature`;
  $('guest').src = picture(creature(name), mood); $('guest').alt = `${name}\u2019s creature`; $('guest').hidden = false;
  $('stage').className = 'stage two'; void $('stage').offsetWidth; if (mood === 'yes') $('stage').classList.add('hop');
}

/// Both answers, or the only one there is. `mine` and `theirs` are the reader's and the other person's stored answers.
function reveal(c, mine, theirs, other, asker) {
  const codes = codesFor(c), verb = codes ? 'picked' : 'said';
  const colour = (value, fallback) => codes ? Math.max(codes.indexOf(value), 0) : fallback;
  const both = mine !== undefined && theirs !== undefined, same = both && mine.trim().toLowerCase() === theirs.trim().toLowerCase();
  const [title, prompt] = heading(c);
  const top = both && c.s === 'knowMe' ? (same ? (asker ? `${other} knows you` : `You know ${c.f.trim() || 'them'}`) : 'Not this time') : same ? `You both ${verb}` : title;
  const out = [];
  if (same) { const e = box('p', words(c, mine, asker), colour(mine, 0)); e.classList.add('on'); out.push(e); }
  else {
    if (mine !== undefined) out.push(line(`You ${verb}`), box('p', words(c, mine, asker), colour(mine, 0)));
    if (theirs !== undefined) out.push(line(`${other} ${verb}`), box('p', words(c, theirs, asker), colour(theirs, 1)));
  }
  $('result').replaceChildren(...out); $('result').hidden = false;
  // The card's own words stay in sight, since an answer means little without them.
  show('', top, top === title ? prompt : c.q.trim());
  return !both || same;
}

/// Through the share sheet, or copied when there is none.
async function share(words, button, who) {
  if (navigator.share) { try { await navigator.share({ text: words }); $('note').textContent = 'All done'; return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(words); button.textContent = 'Copied'; $('note').textContent = `Copied. Paste it in your chat with ${who}.`; } catch { prompt('Copy this', words); }
}

const newID = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');

function question(c) {
  const sender = c.f.trim(), from = sender || 'Your friend', codes = codesFor(c);
  const sendIcon = $('send').querySelector('svg').cloneNode(true);
  let name = '', answer = '';
  $('stage').style.setProperty('--tint', TINTS[c.c]);

  const ask = () => {
    $('host').src = picture([c.k, c.c], 'wave'); $('host').alt = `${from}\u2019s creature waving`; $('guest').hidden = true; $('stage').className = 'stage';
    $('ask').hidden = false; $('result').hidden = true; $('done').hidden = true;
    show(`${from} asks`, ...heading(c));
  };

  const reply = value => {
    name = $('name').value.trim().split(/\s+/)[0];
    $('name').classList.toggle('missing', !name);
    if (!name) { $('name').setAttribute('aria-invalid', 'true'); $('name').focus(); $('note').textContent = 'Add your name first.'; return; }
    $('name').removeAttribute('aria-invalid');
    answer = value;
    $('ask').hidden = true; $('done').hidden = false; $('own').hidden = true; $('more').setAttribute('aria-expanded', 'false');
    const happy = reveal(c, answer, c.a, from, false);
    pair(c, name, happy ? 'yes' : 'wave');
    $('send').replaceChildren(sendIcon, sender ? `Text ${sender} My Answer` : 'Text My Answer');
    $('more').textContent = sender ? `Ask ${sender} One Back` : 'Ask One Back';
    $('sendQuestion').textContent = 'Text It';
    $('title').focus({ preventScroll: true }); scrollTo(0, 0);
  };

  $('typed').hidden = !!codes; $('answered').hidden = !!codes; $('choices').hidden = !codes;
  $('choices').replaceChildren(...(codes || []).map((code, n) => {
    const b = box('button', words(c, code, false), n);
    b.type = 'button'; b.onclick = () => reply(code);
    return b;
  }));
  $('lock').hidden = c.a === undefined;
  $('locked').textContent = `${from} has answered. ${codes ? 'Pick' : 'Answer'} to see it.`;

  $('ask').onsubmit = e => {
    e.preventDefault();
    if (codes) { $('name').blur(); return; }
    const value = $('answer').value.trim();
    $('answer').classList.toggle('missing', !value);
    if (!value) { $('answer').focus(); $('note').textContent = 'Write your answer first.'; return; }
    reply(value);
  };
  $('again').onclick = () => { ask(); $('title').focus({ preventScroll: true }); };
  $('send').onclick = () => {
    const back = { ...c, n: name, r: answer };
    share(`I answered your question\n${link('a', back)}`, $('send'), sender || 'your friend');
  };
  $('more').onclick = () => {
    $('own').hidden = !$('own').hidden; $('more').setAttribute('aria-expanded', String(!$('own').hidden));
    if (!$('own').hidden) $('question').focus();
  };
  $('question').oninput = () => { $('question').classList.remove('missing'); $('sendQuestion').textContent = 'Text It'; $('note').textContent = ''; };
  $('own').onsubmit = e => {
    e.preventDefault();
    const q = $('question').value.trim();
    $('question').classList.toggle('missing', !q);
    if (!q) { $('question').focus(); return; }
    const [k, colour] = creature(name);
    const next = { v: 1, i: newID(), f: name, k, c: colour, s: 'question', q, o: [], t: c.t };
    share(`A question for you\n${link('q', next)}`, $('sendQuestion'), sender || 'your friend');
  };
  ask();
}

/// The link that came back, opened by whoever asked.
function answered(raw, c) {
  const name = c.n.trim();
  $('stage').style.setProperty('--tint', TINTS[c.c]);
  const happy = reveal(c, c.a, c.r, name, true);
  pair(c, name, happy ? 'yes' : 'wave');
  $('back').hidden = false; $('open').href = `adda://card?a=${raw}`;
  document.title = `${name} answered`;
}

function start() {
  const [kind, raw] = [location.hash.slice(1, 3), location.hash.slice(3)];
  try { if (kind === 'q=') question(card(read(raw), false)); else if (kind === 'a=') answered(raw, card(read(raw), true)); else throw new Error('empty'); }
  catch { lone('This link is not complete', 'Ask for it again, and open the whole link.'); }
}
addEventListener('hashchange', () => location.reload());
start();
