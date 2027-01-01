import { randomInt } from 'node:crypto';

// Adapted from AI Dungeon Table's server/engine/dice.ts.
// A separate source per session avoids sharing predictable test RNGs between games.
export type DiceSource = (sides: number) => number;
export const secureDie: DiceSource = (sides) => randomInt(1, sides + 1);

export function parseDice(text: string) {
  const match = /^(\d{1,2})d(\d{1,3})([+-]\d{1,3})?$/.exec(text.replace(/\s/g, ''));
  if (!match) throw new RangeError('Expected NdS, optionally followed by +N or -N');
  const n = Number(match[1]), sides = Number(match[2]), plus = Number(match[3] ?? 0);
  if (n < 1 || sides < 2) throw new RangeError('Dice must have a positive count and at least two sides');
  return { n, sides, plus };
}

export function createDice(source: DiceSource = secureDie) {
  function die(sides: number): number {
    if (!Number.isSafeInteger(sides) || sides < 2 || sides > 999) throw new RangeError('Invalid die size');
    const value = source(sides);
    if (!Number.isInteger(value) || value < 1 || value > sides) throw new RangeError('Dice source returned an invalid roll');
    return value;
  }
  function rollDice(expression: string, double = false) {
    const { n, sides, plus } = parseDice(expression);
    const dice = Array.from({ length: n * (double ? 2 : 1) }, () => die(sides));
    return { dice, modifier: plus, total: Math.max(0, dice.reduce((a, b) => a + b, plus)) };
  }
  return { die, rollDice };
}
export type Dice = ReturnType<typeof createDice>;
export const averageDice = (text: string) => {
  const { n, sides, plus } = parseDice(text);
  return n * (sides + 1) / 2 + plus;
};
