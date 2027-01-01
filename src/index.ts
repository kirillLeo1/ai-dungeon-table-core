import { createDice, type Dice } from './dice.ts';
import { rollCheck, type CheckOptions } from './checks.ts';
import { offlineNarrator, type Narrator } from './narrator.ts';

export * from './dice.ts';
export * from './checks.ts';
export * from './narrator.ts';

export interface Turn { scene: string; action: string; check: CheckOptions }
export async function playTurn(turn: Turn, options: { dice?: Dice; narrator?: Narrator } = {}) {
  const { scene, action, check } = turn;
  if (typeof scene !== 'string' || !scene.trim() || scene.length > 4000) throw new RangeError('Invalid scene');
  if (typeof action !== 'string' || !action.trim() || action.length > 1000) throw new RangeError('Invalid action');
  const result = rollCheck(check, options.dice ?? createDice());
  const narrator = options.narrator ?? offlineNarrator;
  // Do not hand references to authoritative game state to a narrator.
  const snapshot = Object.freeze({ ...result, dice: [...result.dice] });
  try {
    const response = await narrator({ scene, action, result: snapshot });
    if (typeof response?.text !== 'string' || !response.text.trim() || response.text.length > 2000) throw new TypeError('Invalid narrator response');
    return { result, text: response.text.trim(), narrator: options.narrator ? 'custom' : 'offline' } as const;
  } catch {
    // Network failure doesn't reroll dice or interrupt the game.
    const response = await offlineNarrator({ scene, action, result });
    return { result, text: response.text, narrator: 'fallback' } as const;
  }
}
