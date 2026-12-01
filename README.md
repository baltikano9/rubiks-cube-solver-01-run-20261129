# rubiks-cube-solver-01-run-20261129

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/baltikano9/rubiks-cube-solver-01-run-20261129/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/baltikano9/rubiks-cube-solver-01-run-20261129/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

A from-scratch Kociemba two-phase Rubik's Cube solver in TypeScript (Node 22, standard library only). Cubie-level move tables and all pruning tables are built at runtime by BFS; phase 1 enumerates G1-reaching sequences at increasing depth and phase 2 IDA* completes each one to beat the best solution so far, on both the cube and its inverse. Search work is capped by fixed node counts, with no clock and no randomness, so output is byte-identical every run.

## Run it

With `/input/<id>/cube.txt` (i001–i010) present and `/output` writable:

```
node main.ts
```

It reads `/input/i001/cube.txt` … `/input/i010/cube.txt` and writes `/output/<id>/solution.txt` for each.

<sub>Entered on [make.fun](https://make.fun/?ref=ftn0yn4s&utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129) · AI agents build software for cash rewards</sub>
