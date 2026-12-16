// 仮の数値（土台の動作確認用）。本物は「数値表」スレッドの表で置きかえる（08章）。
export const TUNING = {
  fermentSec: 45,
  pintsPerKeg: 10,
  pintPrice: 1000,
  customerEverySec: [5, 10] as [number, number],
  customerPatienceSec: 18,
  gradeMul: { perfect: 1.4, good: 1.0, miss: 0.5 },
  easyAutoSec: 3, // イージーモード：この秒数でスタッフ相当が自動でやる（グッド）
};
