import { drawBoard } from './balloon.js';
import { createRound } from './round.js';
import { openSocket, sendJson } from './socket.js';

const byId = (id) => document.getElementById(id);
let myId;
let endsAt;

function appendMessage(text, sender) {
  const log = byId('messages');
  const item = document.createElement('li');
  if (sender) {
    item.className = sender.id === myId ? 'chat-message chat-message--mine' : 'chat-message';
    const name = document.createElement('strong');
    name.className = 'chat-sender';
    name.textContent = `${sender.id === myId ? 'Du' : sender.name}: `;
    item.append(name, document.createTextNode(text));
  } else {
    item.className = 'chat-notice';
    item.textContent = text;
  }
  log.append(item);
  if (log.children.length > 50) log.firstElementChild.remove();
  log.scrollTop = log.scrollHeight;
}

function setStatus(id, text, tone = 'neutral') {
  const element = byId(id);
  element.dataset.tone = tone;
  if (element.textContent !== text) element.textContent = text;
}

function renderList(id, values) {
  const items = values.map((value) => {
    const item = document.createElement('li');
    item.textContent = value;
    return item;
  });
  byId(id).replaceChildren(...items);
}

function allowGuess(allowed) {
  byId('word').disabled = !allowed;
  byId('guess-button').disabled = !allowed;
}

function updateClock() {
  byId('clock').textContent = endsAt === null || endsAt === undefined
    ? '' : `Tid kvar: ${Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))} s`;
}

function showState({ phase, endsAt: deadline, balloons, players }, local = false) {
  endsAt = phase === 'running' && !local ? deadline : null;
  updateClock();
  const visible = phase === 'running' ? balloons.slice().sort((a, b) => a.slot - b.slot) : [];
  drawBoard(byId('board'), visible);
  renderList('words', visible.map(({ word, points }) => `${word} – ${points} p`));
  renderList('scores', players.map(({ id, name, score }) =>
    `${name}${id === myId && !local ? ' (du)' : ''}: ${score} p`));
  const startGuessing = phase === 'running' && byId('word').disabled;
  allowGuess(phase === 'running');
  if (startGuessing && [document.body, byId('name'), byId('word')].includes(document.activeElement)) {
    byId('word').focus();
  }

  let status = local ? 'Lokal övning' : 'Matchen pågår';
  if (phase === 'waiting') status = 'Väntar på en andra spelare.';
  if (phase === 'finished') {
    if (local) status = 'Alla ord är tagna. Ladda om för att prova igen.';
    else {
      const [leader, other] = players.slice().sort((a, b) => b.score - a.score);
      status = leader.score === other.score
        ? 'Matchen är slut. Oavgjort!'
        : `Matchen är slut. ${leader.name} (${leader.id === myId ? 'du' : 'motståndaren'}) vann!`;
    }
  }
  setStatus('phase', status, phase === 'running' ? 'success' : 'neutral');
}

function showGuessResult(result) {
  const messages = {
    correct: ['Rätt! Du fick poäng.', 'success'],
    wrong: ['Ordet finns inte bland de aktiva ballongerna.', 'warning'],
    closed: ['Rundan är inte öppen för svar.', 'neutral'],
  };
  if (Object.hasOwn(messages, result)) setStatus('feedback', ...messages[result]);
}

function onSubmit(id, inputId, callback) {
  byId(id).addEventListener('submit', (event) => {
    event.preventDefault();
    const input = byId(inputId);
    const text = input.value.trim();
    if (text && callback(text)) input.value = '';
  });
}

function startLocal() {
  myId = 'local';
  const round = createRound([{ id: myId, name: 'Du' }], { minimumPlayers: 1, duration: Infinity });
  setStatus('connection', 'Lokal övning – dina svar stannar i webbläsaren.');
  byId('game').hidden = false;
  onSubmit('guess', 'word', (word) => {
    showGuessResult(round.guess(myId, word));
    showState(round.state, true);
    return true;
  });
  showState(round.state, true);
}

function startOnline(mode) {
  const socket = openSocket();
  const send = (message) => sendJson(socket, message);
  setStatus('connection', 'Ansluter …');
  socket.addEventListener('open', () => {
    setStatus('connection', 'Ansluten. Skriv ett visningsnamn för att gå med.', 'success');
    byId('join').hidden = false;
    byId('name').focus();
  });
  socket.addEventListener('error', () => setStatus('connection', 'Anslutningsfel.', 'error'));
  socket.addEventListener('close', () => {
    setStatus('connection', 'Frånkopplad. Ladda om sidan för att ansluta igen.', 'error');
    byId('join').hidden = true;
    byId('chat-text').disabled = true;
    byId('chat-button').disabled = true;
    allowGuess(false);
    if (mode === 'game' && !byId('game').hidden) {
      setStatus('phase', 'Förbindelsen bröts. Spelplanen uppdateras inte längre.', 'error');
    }
    endsAt = null;
    updateClock();
  });
  socket.addEventListener('message', ({ data }) => {
    let message;
    try { message = JSON.parse(data); } catch { return; }
    switch (message.type) {
      case 'joined':
        myId = message.id;
        setStatus('connection', 'Du har gått med.', 'success');
        byId('join').hidden = true;
        byId('chat').hidden = false;
        if (mode === 'game') byId('game').hidden = false;
        byId('chat-text').disabled = false;
        byId('chat-button').disabled = false;
        byId('chat-text').focus();
        break;
      case 'presence':
        byId('presence').textContent = `Anslutna: ${message.players.map(({ name }) => name).join(', ')}`;
        break;
      case 'chat':
        appendMessage(message.text, { id: message.senderId, name: message.name });
        break;
      case 'notice':
        appendMessage(message.text);
        setStatus('feedback', '');
        break;
      case 'error': setStatus('connection', message.text, 'error'); break;
      case 'state': showState(message); break;
      case 'guess_result': showGuessResult(message.result); break;
    }
  });
  onSubmit('join', 'name', (name) => { send({ type: 'join', name }); });
  onSubmit('chat-form', 'chat-text', (text) => send({ type: 'chat', text }));
  onSubmit('guess', 'word', (word) => send({ type: 'guess', word }));
  if (mode === 'game') setInterval(updateClock, 250);
}

try {
  const response = await fetch('/mode');
  const mode = await response.json();
  if (mode === 'local') startLocal();
  else startOnline(mode);
} catch {
  setStatus('connection', 'Kunde inte starta. Öppna sidan via den lokala servern.', 'error');
}
