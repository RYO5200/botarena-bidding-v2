// Deterministic simulation harness for the BotArena strategy.
// Fixed seed only: the same run always prints the same table.
// Usage: node simulate.mjs [duels]

import { decide } from "./main.ts";

// Small seeded PRNG (mulberry32) so simulations are reproducible.
function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeOrders(rand) {
  const orders = [];
  for (let i = 0; i < 30; i++) {
    orders.push({
      order: i + 1,
      size: 1 + Math.floor(rand() * 5),
      ceiling: 8 + Math.floor(rand() * 21),
    });
  }
  return orders;
}

function validBid(bid, size, ceiling, capacity) {
  return (
    Number.isInteger(bid) && bid > 3 * size && bid <= ceiling && size <= capacity
  );
}

// Opponent archetypes, each a pure function of the moment.
const opponents = {
  "cost-plus-one": (m) => 3 * m.size + 1,
  "flat-margin-1.5": (m) => 3 * m.size + Math.round(1.5 * m.size),
  "flat-margin-2.5": (m) => 3 * m.size + Math.round(2.5 * m.size),
  "ceiling-shaver": (m) => m.ceiling - 2,
  "mid-headroom": (m) => 3 * m.size + Math.max(1, Math.floor((m.ceiling - 3 * m.size) / 2)),
};

function ourBid(m) {
  const answer = decide(m);
  return answer === "pass" ? null : Number(answer);
}

// Play one duel; seatOfUs is 1 or 2. Returns profit and capacity spent.
function playDuel(orders, opponent, seatOfUs) {
  let ourCapacity = 24;
  let oppCapacity = 24;
  let profit = 0;
  let oppProfit = 0;
  for (const o of orders) {
    const mine = ourBid({ ...o, capacity: ourCapacity, seat: seatOfUs });
    const theirsRaw = opponent({
      ...o,
      capacity: oppCapacity,
      seat: seatOfUs === 1 ? 2 : 1,
    });
    const theirs = validBid(theirsRaw, o.size, o.ceiling, oppCapacity)
      ? theirsRaw
      : null;
    if (mine !== null && !validBid(mine, o.size, o.ceiling, ourCapacity)) {
      throw new Error(`invalid bid ${mine} on ${JSON.stringify(o)} cap ${ourCapacity}`);
    }
    let winner = null;
    if (mine !== null && theirs !== null) {
      if (mine < theirs) winner = "us";
      else if (theirs < mine) winner = "opp";
      else winner = seatOfUs === 1 ? "us" : "opp"; // seat 1 wins ties
    } else if (mine !== null) winner = "us";
    else if (theirs !== null) winner = "opp";

    if (winner === "us") {
      profit += mine - 3 * o.size;
      ourCapacity -= o.size;
    } else if (winner === "opp") {
      oppProfit += theirs - 3 * o.size;
      oppCapacity -= o.size;
    }
  }
  return { profit, oppProfit, spent: 24 - ourCapacity };
}

const duels = Number(process.argv[2] || 400);
for (const [name, opponent] of Object.entries(opponents)) {
  const rand = rng(20261226);
  let profit = 0;
  let oppProfit = 0;
  let spent = 0;
  let wins = 0;
  for (let d = 0; d < duels; d++) {
    const orders = makeOrders(rand);
    // Same orders twice, seats swapped, as the arena plays them.
    for (const seat of [1, 2]) {
      const r = playDuel(orders, opponent, seat);
      profit += r.profit;
      oppProfit += r.oppProfit;
      spent += r.spent;
      if (r.profit > r.oppProfit) wins++;
    }
  }
  const games = duels * 2;
  console.log(
    `${name.padEnd(16)} avg profit ${(profit / games).toFixed(2)}` +
      `  opp ${(oppProfit / games).toFixed(2)}` +
      `  capacity used ${(spent / games).toFixed(1)}/24` +
      `  duel wins ${wins}/${games}`,
  );
}
