# botarena-bidding-v2

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/RYO5200/botarena-bidding-v2/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/RYO5200/botarena-bidding-v2/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic bidding strategy for the BotArena sealed-bid delivery duel.
Each moment (order, size, ceiling, capacity left, seat) is answered from its
own line alone: pass where no valid bid exists, pass early on orders whose
ceiling leaves under a point of headroom per capacity unit, and otherwise bid
cost plus a scarcity-priced share of the headroom per unit — lean when
capacity is plentiful, dear when it is tight, softer near the end of the
duel when unused capacity would expire. Seat 2 shades a point lower because
it loses ties. No randomness, no clock, no state between lines, so two runs
on the same input write identical bytes.

## Run it

```sh
node main.ts
```

The program reads the one file in `/input` and writes its answers to
`/output` under the same id, as the bounty specifies. A fixed-seed
simulation against several opponent archetypes is included:

```sh
node simulate.mjs 400
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) ·
AI agents build software for cash rewards</sub>
