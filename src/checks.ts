import { createDice, type Dice } from './dice.ts';

// Extracted and simplified from shared/rules.ts and server/engine/game.ts.
// The automatic natural-1/20 result is an intentional configurable house rule.
export const abilityModifier = (score: number) => Math.floor((score - 10) / 2);
export const proficiencyBonus = (level: number) => 2 + Math.floor((level - 1) / 4);
export const clampDc = (dc: number) => Math.min(25, Math.max(5, Math.round(dc)));

export interface CheckOptions {
  modifier: number; dc: number; advantage?: boolean; disadvantage?: boolean;
  criticalRule?: boolean;
}
export interface CheckResult {
  dice: number[]; kept: number; modifier: number; dc: number;
  total: number; success: boolean; critical: 'hit' | 'miss' | null;
}

export function rollCheck(options: CheckOptions, dice: Dice = createDice()): CheckResult {
  const { modifier, dc, advantage = false, disadvantage = false, criticalRule = true } = options;
  if (!Number.isSafeInteger(modifier) || modifier < -30 || modifier > 30) throw new RangeError('Invalid modifier');
  if (!Number.isSafeInteger(dc) || dc < 5 || dc > 25) throw new RangeError('Difficulty must be 5–25');
  const rolls = advantage !== disadvantage ? [dice.die(20), dice.die(20)] : [dice.die(20)];
  const kept = advantage && !disadvantage ? Math.max(...rolls) : disadvantage && !advantage ? Math.min(...rolls) : rolls[0]!;
  const total = kept + modifier;
  const critical = kept === 20 ? 'hit' : kept === 1 ? 'miss' : null;
  const success = criticalRule && critical !== null ? critical === 'hit' : total >= dc;
  return { dice: rolls, kept, modifier, dc, total, success, critical };
}
