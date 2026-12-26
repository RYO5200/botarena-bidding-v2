// BotArena bidding strategy — short note
// --------------------------------------
// Each moment is answered from its own line alone: order, size, ceiling,
// capacity left and seat. A bid must beat our cost of 3 points per capacity
// unit, stay at or under the ceiling, and fit in the capacity left; where no
// such bid exists we pass.
//
// Otherwise we price the margin per capacity unit by scarcity. Capacity is
// the real budget of a duel: 24 units spread over 30 orders. Early on, or
// whenever plenty of capacity remains for the orders still to come, we bid
// lean so we actually win work instead of hoarding units that expire unused.
// As capacity tightens relative to the orders left, the margin rises, so the
// units we still hold are sold dearer. Large orders earn a small extra margin
// because they consume the budget in one bite, and a high ceiling lets us
// take a share of the headroom rather than leaving it all on the table.
// Seat 2 loses ties, so it shades one point lower than seat 1 would; seat 1
// can afford to sit a point higher. The final bid is always clamped into the
// valid window, and the whole computation is a pure function of the line:
// no randomness, no clock, no state between lines, so two runs on the same
// input write identical bytes.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const COST_PER_UNIT = 3;
const TOTAL_ORDERS = 30;

type Moment = {
  order: number;
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
};

function clamp(value: number, low: number, high: number): number {
  if (value < low) return low;
  if (value > high) return high;
  return value;
}

// Margin (points per capacity unit above cost) we aim for at this moment.
// Capacity is the scarce resource, so what matters is profit per unit:
// an order whose ceiling leaves little headroom per unit is only worth
// winning dear, or late, while a fat ceiling can be won cheaper and still
// pay well per unit.
function targetMargin(m: Moment): number {
  const ordersLeft = Math.max(1, TOTAL_ORDERS - m.order + 1);
  const capacityPerOrder = m.capacity / ordersLeft;
  const headroomPerUnit = (m.ceiling - COST_PER_UNIT * m.size) / m.size;

  // Share of the available headroom per unit we ask for. Plentiful
  // capacity bids a small share to win work; scarce capacity asks most
  // of the headroom, so units are only spent where they pay.
  let share: number;
  if (capacityPerOrder >= 2.0) share = 0.3;
  else if (capacityPerOrder >= 1.2) share = 0.4;
  else if (capacityPerOrder >= 0.8) share = 0.5;
  else if (capacityPerOrder >= 0.5) share = 0.62;
  else share = 0.75;

  // Near the end unused capacity is worthless: ask less, win something.
  if (ordersLeft <= 3) share = Math.min(share, 0.3);
  else if (ordersLeft <= 6) share *= 0.75;

  let margin = headroomPerUnit * share;

  // A floor keeps us from giving units away on thin orders we do take,
  // and big orders pay a little extra for swallowing the budget at once.
  // A cap keeps fat orders winnable: asking most of a huge headroom
  // simply hands the order to any steadier bidder.
  margin = Math.max(margin, 0.7);
  margin = Math.min(margin, 2.8);
  if (m.size >= 4) margin += 0.25;
  return margin;
}

export function decide(m: Moment): string {
  const cost = COST_PER_UNIT * m.size;
  const lowestValid = cost + 1;

  // No valid bid exists: pass is the only correct answer.
  if (m.size > m.capacity) return "pass";
  if (m.ceiling < lowestValid) return "pass";

  // Selectivity: early in a duel, an order whose ceiling leaves under a
  // point of headroom per unit is not worth the capacity it would eat,
  // unless capacity is plentiful for the orders remaining. Passing keeps
  // units for fatter orders; late in the duel we take what is offered.
  const ordersLeft = Math.max(1, TOTAL_ORDERS - m.order + 1);
  const headroomPerUnit = (m.ceiling - cost) / m.size;
  if (
    headroomPerUnit < 1.0 &&
    ordersLeft > 8 &&
    m.capacity / ordersLeft < 1.6
  ) {
    return "pass";
  }

  let bid = cost + Math.round(targetMargin(m) * m.size);

  // Seat 2 loses equal bids, so shade a point; seat 1 wins them.
  if (m.seat === 2) bid -= 1;

  bid = clamp(Math.round(bid), lowestValid, m.ceiling);
  return String(bid);
}

function parseMoment(line: string): Moment | null {
  const parts = line.trim().split(/\s+/).map((p) => Number(p));
  if (parts.length !== 5 || parts.some((p) => !Number.isFinite(p))) {
    return null;
  }
  return {
    order: parts[0],
    size: parts[1],
    ceiling: parts[2],
    capacity: parts[3],
    seat: parts[4],
  };
}

function main(): void {
  // The grader mounts /input and /output; the local process driver hands
  // the same directories over through the environment instead.
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const files = readdirSync(inputDir).filter((f) => f.endsWith(".in")).sort();
  if (files.length === 0) return;
  const name = files[0];
  const text = readFileSync(join(inputDir, name), "utf8");
  const lines = text.split(/\r?\n/);
  const count = Number((lines[0] || "0").trim());
  const answers: string[] = [];
  for (let i = 0; i < count; i++) {
    const moment = parseMoment(lines[i + 1] || "");
    answers.push(moment ? decide(moment) : "pass");
  }
  mkdirSync(outputDir, { recursive: true });
  const outName = name.replace(/\.in$/, ".out");
  writeFileSync(join(outputDir, outName), answers.join("\n") + "\n", "utf8");
}

// Run only when invoked as the entrypoint, so tests can import decide().
if (process.argv[1] && process.argv[1].endsWith("main.ts")) {
  main();
}
