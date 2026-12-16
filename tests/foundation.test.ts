import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/core/rng.ts';
import { fmt } from '../src/core/format.ts';
import { detectLang, t } from '../src/core/i18n.ts';
import { STRINGS } from '../src/data/strings.ts';
import { AREAS } from '../src/data/layout.ts';
import { computeLayout, overlaps, worldSize } from '../src/core/layout.ts';
import { createState } from '../src/core/state.ts';
import { deserialize, serialize, exportString, importString } from '../src/core/save.ts';
import { classifyEnd, classifyLive } from '../src/input/gestures.ts';
import { judgeHold } from '../src/minigames/hold.ts';
import { simulateFresh } from '../src/core/sim.ts';
import { step } from '../src/core/model.ts';

test('乱数：同じ種なら同じ並び', () => {
  const a = makeRng(42), b = makeRng(42);
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
  const c = makeRng(42); c(); c();
  const d = makeRng(0); d.state = c.state; // 状態から再開できる
  assert.equal(c(), d());
});

test('コイン表記 a/b/c', () => {
  assert.equal(fmt(999), '999');
  assert.equal(fmt(1000), '1.00a');
  assert.equal(fmt(12_345_678), '12.3b');
  assert.equal(fmt(1e81), '1.00aa');
});

test('辞書：全部のキーに日本語がある。英語が空なのは副題だけ', () => {
  for (const [k, v] of Object.entries(STRINGS)) {
    assert.ok(v.ja, k);
    if (k !== 'app.subtitle') assert.ok(v.en, k);
  }
  assert.equal(t('sign.unlock', { n: 3 }, 'ja'), '規模3で解放');
  assert.equal(t('sign.unlock', { n: 3 }, 'en'), 'Opens at size 3');
  for (const a of AREAS) assert.ok(STRINGS[a.name], a.id);
});

test('言葉は端末で決まる', () => {
  assert.equal(detectLang(['ja-JP', 'en']), 'ja');
  assert.equal(detectLang(['en-US']), 'en');
  assert.equal(detectLang([]), 'en');
});

test('配置：区画どうし・設備どうしが重ならず、マップの中に収まる', () => {
  const ws = worldSize();
  for (const scale of [1, 2, 3, 4, 5]) {
    const L = computeLayout(scale, { tanks: 12, taps: 6, seats: 12, fridgeSlots: 16, sackKinds: 6 });
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= ws.w && a.y + a.h <= ws.h, a.spec.id);
      for (let j = i + 1; j < L.length; j++) assert.ok(!overlaps(a, L[j]), `${a.spec.id} x ${L[j].spec.id}`);
      for (const st of a.stations) assert.ok(st.x >= a.x && st.y >= a.y && st.x + st.w <= a.x + a.w + 0.01 && st.y + st.h <= a.y + a.h + 0.01, `${a.spec.id}/${st.kind}`);
      for (let p = 0; p < a.stations.length; p++)
        for (let q = p + 1; q < a.stations.length; q++) assert.ok(!overlaps(a.stations[p], a.stations[q]));
    }
  }
});

test('配置：規模で解放され、タンクを増やすと設備が増える', () => {
  const s1 = computeLayout(1, { tanks: 2 }), s3 = computeLayout(3, { tanks: 6 });
  assert.equal(s1.find((a) => a.spec.id === 'canning')!.unlocked, false);
  assert.equal(s3.find((a) => a.spec.id === 'canning')!.unlocked, true);
  assert.equal(s1.find((a) => a.spec.id === 'fermenter')!.stations.length, 2);
  assert.equal(s3.find((a) => a.spec.id === 'fermenter')!.stations.length, 6);
});

test('セーブ：書いて読むと同じ。壊れた文字や新しすぎる版は読まない', () => {
  const s = createState(7, 'en');
  step(s, 30);
  const f = deserialize(serialize(s, 123))!;
  assert.deepEqual(f.state, s);
  assert.equal(f.savedAt, 123);
  assert.equal(deserialize('not json'), null);
  assert.equal(deserialize(JSON.stringify({ v: 999, state: s })), null);
  assert.deepEqual(importString(exportString(s, 1))!.state, s);
});

test('指の動き：タップ・長押し・スワイプ・ドラッグ', () => {
  const d = { x: 100, y: 100, t: 0 };
  assert.equal(classifyEnd(d, { x: 102, y: 101, t: 120 }, null, false), 'tap');
  assert.equal(classifyEnd(d, { x: 101, y: 100, t: 600 }, null, true), 'press');
  assert.equal(classifyEnd(d, { x: 200, y: 100, t: 120 }, { x: 150, y: 100, t: 60 }, false), 'swipe');
  assert.equal(classifyEnd(d, { x: 200, y: 100, t: 2000 }, { x: 199, y: 100, t: 1900 }, false), 'drag');
  assert.equal(classifyLive(d, { x: 101, y: 100, t: 100 }), null);
  assert.equal(classifyLive(d, { x: 101, y: 100, t: 300 }), 'press');
  assert.equal(classifyLive(d, { x: 130, y: 100, t: 50 }), 'drag');
});

test('仮ミニゲームの判定', () => {
  assert.equal(judgeHold(0.65, 0.55, 0.75), 'perfect');
  assert.equal(judgeHold(0.56, 0.55, 0.75), 'good');
  assert.equal(judgeHold(0.9, 0.55, 0.75), 'miss');
});

test('自動プレイ：同じ種なら同じ結果。うまいほど稼ぐ。止まらない', () => {
  const a = simulateFresh(600, { seed: 3, perfect: 0.9 });
  const b = simulateFresh(600, { seed: 3, perfect: 0.9 });
  assert.deepEqual(a, b);
  const bad = simulateFresh(600, { seed: 3, perfect: 0 });
  assert.ok(a.coins > bad.coins, `${a.coins} > ${bad.coins}`);
  assert.ok(a.coins > 0);
  const easy = simulateFresh(600, { seed: 3, easy: true });
  assert.ok(easy.coins > 0);
});
