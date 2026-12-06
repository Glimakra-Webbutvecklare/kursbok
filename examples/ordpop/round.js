export const roundSeconds = 60;
export const words = [
  ['sol', 1], ['is', 1], ['hus', 1], ['båt', 1], ['moln', 1], ['tåg', 1],
  ['regn', 1], ['bok', 1], ['löv', 1], ['sten', 1], ['öga', 1], ['bro', 1],
  ['nyckel', 2], ['cykel', 2], ['stjärna', 2], ['apelsin', 2], ['fönster', 2], ['vinter', 2],
  ['ballong', 2], ['böcker', 2], ['strumpa', 2], ['sjögräs', 2], ['päron', 2], ['kompass', 2],
  ['självständighet', 3], ['mellanmål', 3], ['väderstation', 3], ['födelsedag', 3],
  ['tandborste', 3], ['skärgård', 3], ['vattenmelon', 3], ['överraskning', 3],
  ['stjärnhimmel', 3], ['sommarstuga', 3], ['rymdstation', 3], ['trädgårdsmästare', 3],
];

export function normalizeWord(value) {
  return value.trim().normalize('NFC').toLocaleLowerCase('sv');
}

export function createRound(participants = [], {
  now = Date.now(), duration = roundSeconds * 1000, random = Math.random, minimumPlayers = 2,
} = {}) {
  const running = participants.length >= minimumPlayers;
  const players = participants.map(({ id, name }) => ({ id, name, score: 0 }));
  const state = {
    phase: running ? 'running' : 'waiting',
    endsAt: running ? now + duration : null,
    players,
    balloons: [],
  };
  const remaining = words.slice();
  let nextId = 0;

  function fill(slot, points) {
    const choices = remaining.filter((entry) => entry[1] === points);
    const choice = choices[Math.floor(random() * choices.length)];
    if (!choice) return;
    remaining.splice(remaining.indexOf(choice), 1);
    const [word] = choice;
    state.balloons.push({ id: ++nextId, slot, word, points });
  }

  if (running) [1, 2, 3].forEach((points, slot) => fill(slot, points));

  function finishIfDue(now) {
    if (state.phase !== 'running' || now < state.endsAt) return false;
    state.phase = 'finished';
    return true;
  }

  // Ingen väntan mellan kontroll och poängutdelning.
  function guess(playerId, value, now = Date.now()) {
    finishIfDue(now);
    if (state.phase !== 'running') return 'closed';
    const player = state.players.find((entry) => entry.id === playerId);
    if (!player || typeof value !== 'string') return 'wrong';
    const index = state.balloons.findIndex(({ word }) => word === normalizeWord(value));
    if (index === -1) return 'wrong';
    const [balloon] = state.balloons.splice(index, 1);
    player.score += balloon.points;
    fill(balloon.slot, balloon.points);
    if (state.balloons.length === 0) state.phase = 'finished';
    return 'correct';
  }

  return { state, guess, finishIfDue };
}
