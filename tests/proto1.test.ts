// 試作1（1つの醸造所のループ・チュートリアル・規模アップ）のテスト。npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judgeStyle, STYLES, INGREDIENTS } from '../src/data/tuning.ts';
import { JOB_CARDS, START_CARDS } from '../src/data/jobcards.ts';
import { STRINGS } from '../src/data/strings.ts';
import { STEPS } from '../src/core/tutorial.ts';
import { createState } from '../src/core/state.ts';
import { buy, complete, scaleUp, step, canScaleUp } from '../src/core/model.ts';
import { simulateFresh } from '../src/core/sim.ts';
import { deserialize, serialize } from '../src/core/save.ts';

const CARDS = JSON.parse(readFileSync(new URL('../src/data/knowledge-cards.json', import.meta.url), 'utf8')) as { id: string }[];
const cardIds = new Set(CARDS.map((c) => c.id));
const B = ['base_malt', 'bitter_hop', 'ale_yeast'];

test('レシピ → スタイル', () => {
  assert.equal(judgeStyle(B), 'pale_ale');
  assert.equal(judgeStyle([...B, 'caramel_malt']), 'amber_ale');
  assert.equal(judgeStyle([...B, 'roast_barley']), 'stout');
  assert.equal(judgeStyle([...B, 'caramel_malt', 'choc_malt']), 'brown_ale');
  assert.equal(judgeStyle([...B, 'aroma_hop']), 'ipa');
  assert.equal(judgeStyle([...B, 'roast_barley', 'choc_malt']), 'unnamed');
  assert.equal(judgeStyle(['base_malt', 'bitter_hop']), 'unnamed');
});

test('知識カード：作業・スタイル・始まりのカードが全部ある。最低100枚', () => {
  assert.ok(CARDS.length >= 100);
  for (const id of [...START_CARDS, ...Object.values(JOB_CARDS).flat(2), ...STYLES.map((s) => s.card), 'k_hop_timing', 'k_hist_ancient', 'k_proc_gravity_meter']) assert.ok(cardIds.has(id), id);
});

test('辞書：チュートリアル・スタイル・材料の言葉がそろっている', () => {
  const keys = new Set(Object.keys(STRINGS));
  for (const st of STEPS) for (const k of st.lines) assert.ok(keys.has(k), k);
  for (const st of STYLES) for (const p of ['style', 'desc', 'taste', 'hint']) assert.ok(keys.has(`${p}.${st.id}`), `${p}.${st.id}`);
  for (const ing of INGREDIENTS) assert.ok(keys.has(`ing.${ing.id}`), ing.id);
});

test('1周：仕込み → 発酵 → おりびき（ペールエール発見）→ ケグ → 注ぐ → 売上', () => {
  const s = createState(1, 'ja');
  for (let i = 0; i < 60; i++) step(s, 0.1);
  const brew = s.jobs.find((j) => j.kind === 'brew')!;
  assert.ok(brew, 'brew job');
  complete(s, brew.id, 'perfect', { recipe: B, parts: ['perfect', 'good', 'perfect'] });
  assert.equal(s.tanks[0].phase, 'ferment');
  assert.equal(s.tanks[0].dur, 10, 'tutorial ferment is short');
  for (let i = 0; i < 160; i++) step(s, 0.1);
  const rack = s.jobs.find((j) => j.kind === 'rack')!;
  const ev = complete(s, rack.id, 'good');
  assert.ok(ev.some((e) => e.type === 'discover' && e.style === 'pale_ale'));
  step(s, 0.1);
  const keg = s.jobs.find((j) => j.kind === 'keg')!;
  complete(s, keg.id, 'perfect');
  assert.equal(s.taps[0]?.style, 'pale_ale', 'keg goes on tap');
  assert.equal(s.tut.step, 'cust1');
  const pour = s.jobs.find((j) => j.kind === 'pour')!;
  assert.ok(pour.frozen, 'first customer waits');
  const before = s.coins;
  complete(s, pour.id, 'perfect');
  assert.ok(s.coins > before);
  assert.equal(s.tut.step, 'free1');
});

test('チュートリアル：腕前0%/50%/90%とイージーで、みんな最後まで行ける（詰まらない）', () => {
  for (const o of [{ perfect: 0 }, { perfect: 0.5 }, { perfect: 0.9 }, { easy: true }]) {
    const r = simulateFresh(900, { ...o, seed: 4, react: 3, work: 5 });
    const end = r.marks.find((m) => m[0] === 'tutorial.end');
    assert.ok(end, JSON.stringify(o) + ' ' + JSON.stringify(r.marks));
    assert.ok(end[1] < 600, `tutorial end at ${end[1]}s`);
  }
});

test('規模アップ：スタイル2種とコインで工事でき、タンク・席・タップ・ケグが増える', () => {
  const s = createState(2, 'ja', true);
  s.found = ['pale_ale'];
  s.coins = 1e6;
  assert.equal(canScaleUp(s), false, 'needs 2 styles');
  s.found.push('amber_ale');
  assert.equal(canScaleUp(s), true);
  const kegs = s.kegsClean;
  const ev = scaleUp(s);
  assert.ok(ev.some((e) => e.type === 'scaleUp'));
  assert.equal(s.scale, 2);
  assert.equal(s.tanks.length, 4);
  assert.equal(s.taps.length, 3);
  assert.equal(s.counts.seats, 10);
  assert.ok(s.kegsClean > kegs);
  assert.equal(scaleUp(s).length, 0, 'prototype stops at size 2');
});

test('自動プレイ：腕前50%で規模2まで25分以内', () => {
  const r = simulateFresh(1500, { perfect: 0.5, seed: 7, react: 3, work: 5 });
  assert.ok(r.marks.some((m) => m[0] === 'scale.2'), JSON.stringify(r.marks));
});

test('仕入れ：チュートリアル中はカラメルだけ。お金が足りないと買えない', () => {
  const s = createState(3, 'ja');
  s.tut.step = 'buy1';
  s.coins = 5_000;
  assert.equal(buy(s, 'caramel_malt').length, 0);
  s.coins = 20_000;
  assert.equal(buy(s, 'caramel_malt').length, 1);
  assert.equal(s.tut.step, 'brew2');
  assert.equal(s.coins, 12_000);
});

test('セーブ：版2で書いて読める。版1（土台の仮ループ）は読まない', () => {
  const s = createState(5, 'en');
  step(s, 20);
  assert.deepEqual(deserialize(serialize(s, 1))!.state, s);
  assert.equal(deserialize(JSON.stringify({ v: 1, savedAt: 0, state: { v: 1 } })), null);
});

test('チュートリアル：タップで次の説明へ。はじめの挨拶はタップで仕込みへ', async () => {
  const { tutUi, tutLine } = await import('../src/core/tutorial.ts');
  const s = createState(1, 'ja');
  step(s, 0.1);
  assert.equal(tutLine(s), 'tut.s01.1');
  tutUi(s, 'next');
  assert.equal(tutLine(s), 'tut.s01.2');
  tutUi(s, 'next');
  assert.equal(s.tut.step, 'brew1');
});

test('チュートリアル：材料を買う歩では、光っていてもお客さんに注げる（詰まらない）', async () => {
  const { tutLocked } = await import('../src/core/tutorial.ts');
  const s = createState(1, 'ja');
  s.tut.step = 'buy1';
  assert.equal(tutLocked(s), false);
  s.tut.step = 'brew1';
  assert.equal(tutLocked(s), true);
});
