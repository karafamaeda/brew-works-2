// 数値（試作1）。数値表 data/balance.json（PR #12）から読む。
// 試作で変えたところには「試作」と書いた（規模2の値段・お客さんの間隔・待ち時間）。
import B from '../../data/balance.json' with { type: 'json' };

const sc = (lv: number) => B.scales.find((x) => x.lv === lv)!;
const ing = (id: string) => B.ingredients.find((x) => x.id === id)!;
const sty = (id: string) => B.styles.find((x) => x.id === id)!;

export const TUNING = {
  /** 1杯の売値（balance: base.cup_coin） */
  cupCoin: B.base.cup_coin,
  /** 1回の注文で出る杯数（balance: base.cups_per_group） */
  cupsPerOrder: B.base.cups_per_group,
  /** ケグ1本 20L ÷ 0.5L ÷ 2杯 ＝ 20回の注文（balance: keg_L / cup_L / cups_per_group） */
  ordersPerKeg: Math.round(B.base.keg_L / B.base.cup_L / B.base.cups_per_group),
  /** 発酵（balance: base.ferm_sec = 90）。最初の2回はチュートリアルの短い値 */
  fermentSec: B.base.ferm_sec,
  tutorialFermentSec: [10, 20], // 試作：台本の 15秒・30秒より短く（サクサク）
  /** お客さんの来る間隔（秒）。試作：balance の計算（席6で約5.5秒）より少しゆっくり。手は空いてよい方針 */
  customerEverySec: [7, 13] as [number, number],
  /** 待ってくれる秒数。試作の値 */
  customerPatienceSec: 30,
  gradeMul: { perfect: 1.4, good: 1.0, miss: 0.5 },
  /** パーフェクト連続のボーナス：1回ごと +3%、最大 +30%（balance: pour_combo_bonus = 0.3） */
  comboStep: 0.03,
  comboMax: B.base.pour_combo_bonus,
  /** タップの種類が多いほど売値アップ（balance: tap_variety_bonus） */
  tapVarietyBonus: B.base.tap_variety_bonus,
  /** 名前のつかないビールの売値（balance: style_rules.unnamed_price） */
  unnamedPrice: B.style_rules.unnamed_price,
  /** スタイル発見のボーナス：注文何回ぶん */
  discoverBonusOrders: 3,
  /** イージーモード：この秒数でスタッフ相当が自動でやる（グッド） */
  easyAutoSec: 3,
  /** 規模ごと（balance: scales）。試作：規模2の値段は 1.4M → 10万（10分くらいで届くように） */
  scales: [
    { lv: 1, id: 'home', tanks: sc(1).tanks_max, seats: sc(1).seats, taps: sc(1).taps, kegs: sc(1).kegs, cost: 0, needStyles: 0 },
    // 試作：ケグは balance の 30本（量も5倍の前提）ではなく 10本。仕込み量の5倍はまだ入れていない
    { lv: 2, id: 'nano', tanks: sc(2).tanks_max, seats: sc(2).seats, taps: sc(2).taps, kegs: 10, cost: 100_000, needStyles: sc(2).need.styles ?? 2 },
  ],
} as const;

export type IngredientGroup = 'malt' | 'hop' | 'yeast' | 'water' | 'adj';

export interface Ingredient { id: string; group: IngredientGroup; cost: number; base?: boolean }

/** 材料（balance: ingredients の規模1のもの） */
export const INGREDIENTS: Ingredient[] = [
  { id: 'base_malt', group: 'malt', cost: 0, base: true },
  { id: 'bitter_hop', group: 'hop', cost: 0, base: true },
  { id: 'ale_yeast', group: 'yeast', cost: 0, base: true },
  // 試作：台本6章「最初の3〜4杯で買える額」に合わせて 15,000 → 8,000
  { id: 'caramel_malt', group: 'malt', cost: Math.min(8_000, ing('caramel_malt').cost) },
  { id: 'aroma_hop', group: 'hop', cost: ing('aroma_hop').cost },
  { id: 'roast_barley', group: 'malt', cost: ing('roast_barley').cost },
  { id: 'choc_malt', group: 'malt', cost: ing('choc_malt').cost },
];

export interface Style { id: string; price: number; needs: string[]; color: string; card: string; foam: 'lots' | 'finger' | 'thin' }

/** スタイル（balance: styles の tier 0〜1。needs は「ペールエールの材料」に足すもの） */
export const STYLES: Style[] = [
  { id: 'pale_ale', price: 1.0, needs: [], color: '#f2b33d', card: 'k_ale_vs_lager', foam: 'finger' },
  { id: 'amber_ale', price: sty('amber_ale').price, needs: ['caramel_malt'], color: '#c9562a', card: 'k_malt_caramel', foam: 'finger' },
  { id: 'stout', price: sty('stout').price, needs: ['roast_barley'], color: '#3a2318', card: 'k_malt_roast', foam: 'finger' },
  { id: 'porter', price: sty('porter').price, needs: ['choc_malt'], color: '#5a2e1a', card: 'k_malt_chocolate', foam: 'finger' },
  { id: 'brown_ale', price: sty('brown_ale').price, needs: ['caramel_malt', 'choc_malt'], color: '#7a3d1e', card: 'k_malt_color', foam: 'finger' },
  { id: 'ipa', price: sty('ipa').price, needs: ['aroma_hop'], color: '#e8a530', card: 'k_hist_ipa', foam: 'finger' },
];

export const BASE_RECIPE = INGREDIENTS.filter((i) => i.base).map((i) => i.id);
export const styleById = (id: string) => STYLES.find((s) => s.id === id);

/** レシピ → スタイル。足した材料がいちばん多く当たるスタイル。足しすぎ（どれにも当たらない材料がある）は名無し */
export function judgeStyle(recipe: string[]): string {
  const extra = recipe.filter((r) => !BASE_RECIPE.includes(r));
  if (!BASE_RECIPE.every((b) => recipe.includes(b))) return 'unnamed';
  let best: Style | null = null;
  for (const st of STYLES) {
    if (st.needs.every((n) => extra.includes(n)) && (!best || st.needs.length > best.needs.length)) best = st;
  }
  if (!best) return 'unnamed';
  // 使わなかった材料が残っていたら名無し（例：ロースト＋チョコ）
  if (extra.some((e) => !best!.needs.includes(e))) return 'unnamed';
  return best.id;
}
