'use strict';
// card.html and board.html: where a card from the app's part of Messages lands on anything that cannot open it. The app's side is
// SchedulingCore/MessageCard.swift and Games/MessageBoard.swift. Nothing here answers or plays.
const ask = new URLSearchParams(location.search), kind = ask.get('k');
const title = (ask.get('t') || '').trim().slice(0, 80);
const CARDS = { wave: title || 'A wave', free: 'We\u2019re both free. Lock it in?', roll: 'Roll with me', game: title ? `Your turn in ${title}` : 'Your turn' };
const GAMES = { chess: 'chess', checkers: 'checkers', four: 'Four in a Row', boxes: 'Dots and Boxes', flip: 'Flip Discs' };
const board = document.body.dataset.page === 'board';
const known = (all, key) => Object.hasOwn(all, key) ? all[key] : null;
const headline = board ? known(GAMES, kind) && `A game of ${GAMES[kind]}` : known(CARDS, kind);
if (headline) document.getElementById('title').textContent = document.title = headline;
