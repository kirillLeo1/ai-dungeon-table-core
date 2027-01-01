import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDice, parseDice, averageDice, rollCheck, abilityModifier, proficiencyBonus, clampDc, readNarration, createChatNarrator, playTurn } from '../src/index.ts';

const seq = (...values: number[]) => createDice(() => {
  const n = values.shift();
  if (n === undefined) throw new Error('Unexpected extra die');
  return n;
});
test('parses modifiers and whitespace', () => assert.deepEqual(parseDice('2d6 + 3'), { n: 2, sides: 6, plus: 3 }));
test('rejects invalid dice notation and bounds', () => { for (const x of ['0d6','1d0','1d1','100d20','1d1000','2d6+1000','1d6-','foo']) assert.throws(() => parseDice(x)); });
test('damage roll doubles only dice for a critical', () => assert.deepEqual(seq(1,2,3,4).rollDice('2d6+3',true), { dice:[1,2,3,4], modifier:3,total:13 }));
test('negative total is clamped like the original engine', () => assert.equal(seq(1).rollDice('1d6-9').total,0));
test('average and derived mechanics', () => { assert.equal(averageDice('2d6+3'),10); assert.equal(abilityModifier(15),2); assert.equal(proficiencyBonus(5),3); assert.equal(clampDc(99),25); });
test('invalid die source fails instead of producing invalid game state', () => assert.throws(() => seq(21).die(20)));
test('normal check resolves on the server', () => assert.deepEqual(rollCheck({modifier:3,dc:13},seq(10)),{dice:[10],kept:10,modifier:3,dc:13,total:13,success:true,critical:null}));
test('advantage and disadvantage select correct die', () => { assert.equal(rollCheck({modifier:0,dc:13,advantage:true},seq(4,17)).kept,17); assert.equal(rollCheck({modifier:0,dc:13,disadvantage:true},seq(4,17)).kept,4); });
test('advantage and disadvantage cancel', () => assert.deepEqual(rollCheck({modifier:1,dc:13,advantage:true,disadvantage:true},seq(8)).dice,[8]));
test('house rule natural one/twenty can be disabled', () => { assert.equal(rollCheck({modifier:30,dc:5},seq(1)).success,false); assert.equal(rollCheck({modifier:-30,dc:25},seq(20)).success,true); assert.equal(rollCheck({modifier:30,dc:5,criticalRule:false},seq(1)).success,true); });
test('invalid checks are rejected', () => { assert.throws(() => rollCheck({modifier:0,dc:100})); assert.throws(() => rollCheck({modifier:NaN,dc:10})); });
test('narration parser ignores untrusted fields', () => assert.deepEqual(readNarration('{"text":"Done","total":999,"commands":["grant"]}'),{text:'Done'}));
test('narration parser rejects missing, empty or oversized text', () => { for (const t of ['bad','[]','{"text":""}','{"text":1}',JSON.stringify({text:'x'.repeat(2001)})]) assert.throws(() => readNarration(t)); });
test('failed narrator cannot reroll', async () => { const r = await playTurn({scene:'Village',action:'Inspect a bridge',check:{modifier:0,dc:13}},{dice:seq(7),narrator:async()=>{throw new Error('offline');}}); assert.equal(r.narrator,'fallback'); assert.equal(r.result.kept,7); });
test('narrator cannot mutate authoritative roll or dice array', async () => { const r=await playTurn({scene:'Village',action:'Inspect',check:{modifier:0,dc:10}},{dice:seq(12),narrator:async({result})=>{result.dice[0]=1; return {text:'Still done'};}}); assert.equal(r.result.dice[0],12); assert.equal(r.result.success,true); });
test('mocked compatible endpoint sends one request with server result', async () => {
  let calls=0;
  const narrator=createChatNarrator({url:'https://example.test/completions',model:'mock',apiKey:'test-only',fetchImpl:async(_url, init)=>{
    calls++;
    const req=JSON.parse(String(init?.body));
    assert.equal(req.model,'mock');
    assert.equal(JSON.parse(req.messages[1].content).result.success,true);
    return new Response(JSON.stringify({choices:[{message:{content:'{"text":"Across the bridge."}'}}]}),{status:200});
  }});
  const r=await playTurn({scene:'Bridge',action:'Cross',check:{dc:10,modifier:0}},{dice:seq(15),narrator});
  assert.equal(calls,1); assert.equal(r.text,'Across the bridge.');
});
test('API failure is handled offline without secrets', async () => {
 const narrator=createChatNarrator({url:'https://example.test/completions',model:'mock',apiKey:'test-only',fetchImpl:async()=>new Response('do not expose', {status:429})});
 const r=await playTurn({scene:'Bridge',action:'Cross',check:{dc:10,modifier:0}},{dice:seq(15),narrator});
 assert.equal(r.narrator,'fallback'); assert.equal(r.result.kept,15);
});
test('malicious plain HTTP endpoint is rejected', () => assert.throws(()=>createChatNarrator({url:'http://example.test',model:'mock',apiKey:'test'})));
