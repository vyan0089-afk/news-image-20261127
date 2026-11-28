# THE TWENTY-SEVENTH — Friday 27 November 2026 in one image

[![make.fun](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/vyan0089-afk/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/vyan0089-afk/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

An entry for the [make.fun news-image-20261127 bounty](https://make.fun/bounty/news-image-20261127): one image summing up the world's news of **Friday 27 November 2026** — 40 stories across 10 regions, with 3 hero illustrations (NZ hung parliament, Amazon strikes in 20+ countries, the Thanksgiving storm), 10 card illustrations, a world map with numbered pins, a UTC timeline, a numbers strip, and a date check that lists the specific stories left out with their dates. Every card carries an OFFICIAL / REPORTED / CLAIM badge, explained by a HOW SURE legend.

## How it works

`main.ts` is a Node 22 program (standard library only, no network, deterministic) that draws the whole broadsheet with a pure-JS rasterizer and a hand-built 5×7 bitmap font, then writes a 1024×1024 PNG to `$MAKEFUN_OUTPUT_DIR/entry.png` (default `/output/entry.png`). Two runs produce byte-identical output.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Contents

- `main.ts` — the program that draws the image
- `LICENSE` — MIT

Stories are labelled OFFICIAL (on the record), REPORTED (wires and outlets) or CLAIM (one side's account, unverified). No make.fun story and no forecast appears in the image. The date check panel lists the big stories deliberately left out because they happened on other days — the Kuwait drone strike, the Gaza strikes, the Ibiza tanker, the Depardieu ruling, Kim's nuclear vow, the F-16 sale, Musk's SpaceX gift, the chess Game 3 draw, the ECB appointment, the EU–Indonesia pact, the Macy's parade postponement, the US tariff proposal and the Riyadh intercepts — each with its date.
