import { playTurn, createChatNarrator } from '../src/index.ts';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const useAI = process.argv.includes('--ai');
const narrator = useAI ? createChatNarrator({
  url: process.env.AI_API_URL ?? 'https://api.openai.com/v1/chat/completions',
  model: process.env.AI_MODEL ?? '',
  apiKey: process.env.AI_API_KEY ?? '',
}) : undefined;
const scene = 'A small mountain village has lost its lighthouse signal. An old bridge blocks the road.';
const actionArg = process.argv.find(arg => arg.startsWith('--action='));
const rl = actionArg ? undefined : createInterface({ input: stdin, output: stdout });
try {
  console.log(scene);
  const action = actionArg?.slice('--action='.length) ?? await rl!.question('What do you do? ');
  const turn = await playTurn({ scene, action, check: { modifier: 3, dc: 13 } }, { narrator });
  console.log(`d20: ${turn.result.dice.join(', ')}; +${turn.result.modifier}; total ${turn.result.total} vs DC ${turn.result.dc} — ${turn.result.success ? 'success' : 'failure'}`);
  console.log(`[${turn.narrator}] ${turn.text}`);
} finally { rl?.close(); }
