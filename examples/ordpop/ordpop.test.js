import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { WebSocket } from 'ws';
import { createRound } from './round.js';
import { createOrdpopServer } from './server.js';

const players = [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Bo' }];

test('fel ord, normalisering, poäng och tidsgräns', () => {
  const round = createRound(players, { now: 0, duration: 100, random: () => 0 });
  const word = round.state.balloons.find((balloon) => balloon.points === 3).word;
  assert.equal(round.guess('a', 'okänt', 10), 'wrong');
  assert.equal(round.guess('a', ` ${word.toUpperCase().normalize('NFD')} `, 10), 'correct');
  assert.equal(round.guess('b', word, 11), 'wrong');
  assert.deepEqual(round.state.players.map(({ score }) => score), [3, 0]);
  assert.equal(round.guess('b', round.state.balloons[0].word, 100), 'closed');
  assert.equal(round.state.phase, 'finished');
});

test('ett ord används högst en gång per match och tom ordlista avslutar', () => {
  const round = createRound(players, { now: 0, random: () => 0 });
  const used = new Set();
  while (round.state.balloons.length) {
    const { word } = round.state.balloons[0];
    assert.equal(used.has(word), false);
    used.add(word);
    assert.equal(round.guess('a', word, 1), 'correct');
  }
  assert.equal(used.size, 36);
  assert.equal(round.state.phase, 'finished');
});

async function setup(t, mode, options) {
  const server = createOrdpopServer(mode, options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const sockets = [];
  t.after(async () => {
    for (const ws of sockets) ws.terminate();
    await new Promise((resolve) => server.close(resolve));
  });
  return {
    origin,
    async connect(clientOrigin = origin) {
      const ws = new WebSocket(`${origin.replace('http:', 'ws:')}/ws`, { origin: clientOrigin });
      sockets.push(ws);
      const messages = [];
      const signal = new EventTarget();
      ws.on('message', (data) => {
        messages.push(mode === 'echo' ? data.toString() : JSON.parse(data));
        signal.dispatchEvent(new Event('message'));
      });
      await once(ws, 'open');
      return {
        ws,
        send: (data) => ws.send(JSON.stringify(data)),
        async take(match) {
          for (;;) {
            const index = messages.findIndex(match);
            if (index !== -1) return messages.splice(index, 1)[0];
            await once(signal, 'message', { signal: AbortSignal.timeout(2000) });
          }
        },
      };
    },
  };
}

const hasType = (type) => (message) => message.type === type;
const hasPhase = (phase) => (message) => message.type === 'state' && message.phase === phase;

test('eko returnerar samma text och HTTP serverar sidan', async (t) => {
  const site = await setup(t, 'echo');
  const response = await fetch(site.origin);
  assert.match(await response.text(), /WebSocket-eko/);
  const client = await site.connect();
  client.ws.send('Hej ÅÄÖ');
  assert.equal(await client.take(() => true), 'Hej ÅÄÖ');
});

test('localhost fungerar, men WebSocket avvisar ett främmande ursprung', async (t) => {
  const site = await setup(t, 'echo');
  const local = await site.connect(site.origin.replace('127.0.0.1', 'localhost'));
  local.ws.send('Hej');
  assert.equal(await local.take(() => true), 'Hej');
  await assert.rejects(site.connect('https://example.com'), /403/);
});

test('chatt fungerar i väntan, under matchen och efter slutsignalen', async (t) => {
  const site = await setup(t, 'game', { duration: 1800 });
  const a = await site.connect();
  a.send({ type: 'join', name: 'Ada' });
  const { id: adaId } = await a.take(hasType('joined'));
  await a.take(hasPhase('waiting'));
  a.send({ type: 'chat', text: 'Väntar!', name: 'Bo', senderId: 'förfalskat' });
  assert.deepEqual(await a.take(hasType('chat')), {
    type: 'chat', senderId: adaId, name: 'Ada', text: 'Väntar!',
  });

  const b = await site.connect();
  b.send({ type: 'join', name: 'Bo' });
  const first = await a.take(hasPhase('running'));
  assert.deepEqual(await b.take(hasPhase('running')), first);

  const extra = await site.connect();
  extra.send({ type: 'join', name: 'Cia' });
  assert.match((await extra.take(hasType('error'))).text, /full/);
  a.ws.send('ogiltig json');
  assert.match((await a.take(hasType('error'))).text, /JSON/);
  a.send({ type: 'chat', text: 'Lycka till!' });
  assert.equal((await b.take(hasType('chat'))).text, 'Lycka till!');

  const { word, points } = first.balloons[0];
  for (const client of [a, b]) client.send({ type: 'guess', word, points: 999 });
  const results = await Promise.all([a, b].map((client) => client.take(hasType('guess_result'))));
  assert.deepEqual(results.map(({ result }) => result).sort(), ['correct', 'wrong']);
  const next = await a.take(hasPhase('running'));
  assert.deepEqual(await b.take(hasPhase('running')), next);
  assert.equal(next.players.reduce((sum, player) => sum + player.score, 0), points);
  assert.equal(next.balloons.some((balloon) => balloon.word === word), false);

  await b.take(hasPhase('finished'));
  b.send({ type: 'guess', word: next.balloons[0].word });
  assert.equal((await b.take(hasType('guess_result'))).result, 'closed');
  b.send({ type: 'chat', text: 'Tack för matchen!' });
  assert.equal((await a.take((m) => m.type === 'chat' && m.name === 'Bo')).text, 'Tack för matchen!');

  b.ws.close();
  assert.match((await a.take(hasType('notice'))).text, /lämnat/);
  assert.equal((await a.take(hasPhase('waiting'))).players.length, 1);
});
