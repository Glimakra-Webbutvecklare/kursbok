import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { createRound, roundSeconds } from './round.js';

const assets = new Map([
  ['/app.js', ['text/javascript', 'app.js']],
  ['/socket.js', ['text/javascript', 'socket.js']],
  ['/balloon.js', ['text/javascript', 'balloon.js']],
  ['/round.js', ['text/javascript', 'round.js']],
  ['/style.css', ['text/css', 'style.css']],
]);

export function createOrdpopServer(mode, { duration = roundSeconds * 1000 } = {}) {
  if (!['echo', 'chat', 'local', 'game'].includes(mode)) throw new Error('Okänt läge');
  const server = createServer(async (request, response) => {
    if (request.url === '/mode') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      return response.end(JSON.stringify(mode));
    }
    const asset = request.url === '/'
      ? ['text/html', mode === 'echo' ? 'echo.html' : 'index.html']
      : assets.get(request.url);
    if (!asset) return response.writeHead(404).end('Sidan finns inte');
    try {
      const [type, file] = asset;
      const body = await readFile(new URL(file, import.meta.url));
      response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` });
      response.end(body);
    } catch {
      response.writeHead(500).end('Kunde inte läsa filen');
    }
  });
  if (mode === 'local') return server;

  const wss = new WebSocketServer({ noServer: true, maxPayload: 2048 });
  server.on('upgrade', (request, socket, head) => {
    const { port } = server.address();
    const allowedOrigins = [`http://127.0.0.1:${port}`, `http://localhost:${port}`];
    if (request.url !== '/ws' || !allowedOrigins.includes(request.headers.origin)) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => wss.emit('connection', ws));
  });

  const players = new Map(); // WebSocket -> { id, name }
  let round = createRound();
  let timer;

  function send(ws, message) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
  }

  function broadcast(message) {
    for (const ws of players.keys()) send(ws, message);
  }

  function publishState() {
    broadcast({ type: 'state', ...round.state });
  }

  function resetRound() {
    clearTimeout(timer);
    round = createRound([...players.values()], { duration });
    publishState();
    if (round.state.phase === 'running') {
      timer = setTimeout(() => {
        if (round.finishIfDue(Date.now())) publishState();
      }, Math.max(0, round.state.endsAt - Date.now()));
    }
  }

  function presence() {
    broadcast({ type: 'presence', players: [...players.values()] });
  }

  function handleMessage(ws, packet, isBinary) {
    const fail = (text) => send(ws, { type: 'error', text });
    if (isBinary) return fail('Skicka text, inte binär data.');
    const raw = packet.toString();
    if (mode === 'echo') {
      if (ws.readyState === WebSocket.OPEN) ws.send(raw);
      return;
    }

    let message;
    try {
      message = JSON.parse(raw);
    } catch {
      return fail('Meddelandet måste vara giltig JSON.');
    }
    if (!message || typeof message.type !== 'string') return fail('Meddelandet saknar typ.');

    if (message.type === 'join') {
      const name = typeof message.name === 'string' ? message.name.trim() : '';
      if (!name || name.length > 24) return fail('Skriv ett namn på 1–24 tecken.');
      if (players.has(ws)) return fail('Du har redan gått med.');
      if (mode === 'game' && players.size >= 2) return fail('Matchen är full.');
      const player = { id: randomUUID(), name };
      players.set(ws, player);
      send(ws, { type: 'joined', id: player.id });
      presence();
      if (mode === 'game') resetRound();
      return;
    }

    const player = players.get(ws);
    if (!player) return fail('Gå med med ett visningsnamn först.');

    if (message.type === 'chat') {
      const text = typeof message.text === 'string' ? message.text.trim() : '';
      if (!text || text.length > 200) return fail('Skriv ett chattmeddelande på 1–200 tecken.');
      broadcast({ type: 'chat', senderId: player.id, name: player.name, text });
      return;
    }

    if (mode === 'game' && message.type === 'guess') {
      if (typeof message.word !== 'string' || !message.word.trim() || message.word.length > 40) {
        return fail('Skriv ett ord på 1–40 tecken.');
      }
      const previousPhase = round.state.phase;
      const result = round.guess(player.id, message.word);
      send(ws, { type: 'guess_result', result });
      if (result === 'correct' || round.state.phase !== previousPhase) publishState();
      return;
    }

    fail('Okänd meddelandetyp.');
  }

  wss.on('connection', (ws) => {
    ws.on('error', (error) => console.warn('WebSocket:', error.message));
    ws.on('message', (packet, isBinary) => handleMessage(ws, packet, isBinary));
    ws.on('close', () => {
      if (!players.delete(ws)) return;
      broadcast({ type: 'notice', text: 'En spelare har lämnat.' });
      presence();
      if (mode === 'game') resetRound();
    });
  });

  server.on('close', () => clearTimeout(timer));
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  const server = createOrdpopServer(mode);
  server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => {
    console.log(`Ordpop (${mode}): http://127.0.0.1:${server.address().port}`);
  });
}
