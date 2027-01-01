# AI Dungeon Table Core

A reusable, early-stage tabletop roleplaying engine extracted from AI Dungeon Table, an actively developed browser RPG with a human or AI game master.

The goal is to make the separation between deterministic game rules and generated narration easy to reuse. The server owns dice, modifiers, difficulty checks and results; an optional narrator can describe the outcome but cannot alter those values.

## What's included

- Server-side cryptographically random dice with injectable deterministic sources for testing; notation such as `2d6+3`.
- Advantage and disadvantage, difficulty checks, ability/proficiency calculations, and the original game's configurable natural-1/20 house rule.
- A small turn-resolution API with an offline narrator and an optional server-side OpenAI-compatible chat-completions adapter. The adapter only uses a validated text response and falls back without rerolling if a request fails.
- An independent terminal demonstration and offline tests, including malformed model output and a mocked provider.

This is the open-source core, not the full game. The original interface, campaigns, artwork, multiplayer accounts, premium game content, and private configuration are intentionally excluded. The initial core has no claim of external adoption or production readiness.

## Run locally

Requires Node.js 24 or newer. No packages, credentials or paid AI calls are needed for the offline example.

```sh
npm test
npm run demo
npm run demo -- --action="Inspect the bridge"
```

## Use the API

```ts
import { playTurn } from './src/index.ts';
const turn = await playTurn({
  scene: 'A bridge blocks the road.',
  action: 'Look for a safe way across.',
  check: { modifier: 3, dc: 13, advantage: true },
});
console.log(turn.result, turn.text);
```

For reproducible tests, pass `{ dice: createDice(() => 12) }` as the second argument. In real sessions use the default secure dice source. The check modifier and DC must be supplied by your trusted game server, not directly by untrusted players.

## Optional AI narration

Copy `.env.example` to `.env` and set the endpoint, a supported model and your own API key. Model/provider compatibility and billing depend on the endpoint. Keep the key server-side; the offline demo does not require it. If you explicitly enable AI, the app sends the scene, action and calculated result to the configured provider, so do not include private player information. Example:

```sh
node --env-file=.env examples/demo.ts --ai
```

The optional adapter is tested against a simulated HTTP response, not a live paid provider. The core is not itself an online service or complete security boundary; your application must authenticate players, validate authorized inputs, and handle rate limits and data protection.

## Development

The dice and check logic was adapted from the original project's `server/engine/dice.ts`, `shared/rules.ts` and `server/engine/game.ts`. Narrator separation is based on the original project architecture and has been simplified into an independent adapter with an offline fallback. This separate package is starting at version 0.1; the source history of the original project is not included.

Issues and contributions are welcome: report reproducible bugs, add tests, or propose ruleset adapters and improvements to the narrator boundary. Run `npm test` before proposing a change.

## License and attribution

Our original source code is licensed under MIT (see [LICENSE](LICENSE)). The d20 mechanics are inspired by the System Reference Document 5.2.1, published under CC BY 4.0; see [NOTICE](NOTICE.md). No rulebook prose, third-party illustrations, or commercial campaigns are included in this repository.

## Кратко по-русски

Открытое ядро AI Dungeon Table: кубики, честные серверные проверки, отделённый от правил ИИ-ведущий и автономный демо-режим. Это отдельный небольшой проект на основе реально используемой логики, а не публикация всей игры. Для запуска без ключа: `npm run demo`.
