// 言葉の辞書（branding.md 3章）。画面のコードに文章を直接書かず、ここにキーで置く。
// {name} の形で差し込みができる。英語は長くなりやすいので、ボタンは英語の長さで確認する。
export const STRINGS = {
  'app.title': { ja: 'Homebrew to Factory', en: 'Homebrew to Factory' },
  'app.subtitle': { ja: '自家醸造から、工場まで。', en: '' },

  'hud.perMin': { ja: '{v}/分', en: '{v}/min' },
  'bar.staff': { ja: 'スタッフ', en: 'Staff' },
  'bar.upgrade': { ja: '強化', en: 'Upgrades' },
  'bar.zukan': { ja: '図鑑', en: 'Book' },
  'bar.settings': { ja: '設定', en: 'Settings' },

  'area.shop': { ja: '店', en: 'Taproom' },
  'area.tap': { ja: 'タップ', en: 'Taps' },
  'area.fridge': { ja: '冷蔵庫', en: 'Cold room' },
  'area.fermenter': { ja: 'ファーメンター', en: 'Fermenters' },
  'area.brewhouse': { ja: 'ブリューハウス', en: 'Brewhouse' },
  'area.materials': { ja: '材料', en: 'Ingredients' },
  'area.kegwash': { ja: 'ケグ洗浄', en: 'Keg wash' },
  'area.shipping': { ja: '出荷', en: 'Shipping' },
  'area.shop2': { ja: '2号店', en: 'Taproom #2' },
  'area.supply': { ja: '仕入れ・水処理', en: 'Supply & water' },
  'area.shop3': { ja: '3号店', en: 'Taproom #3' },
  'area.contest': { ja: '大会', en: 'Contest' },
  'area.study': { ja: '勉強ゾーン', en: 'Study' },
  'area.barrel': { ja: 'バレルエイジ', en: 'Barrel aging' },
  'area.bright': { ja: 'ブライトタンク', en: 'Bright tanks' },
  'area.canning': { ja: '缶詰め機', en: 'Canning' },
  'area.lab': { ja: '試験醸造ラボ', en: 'Pilot lab' },
  'area.cooling': { ja: '冷却', en: 'Cooling' },

  'sign.soon': { ja: '準備中', en: 'Coming soon' },
  'sign.unlock': { ja: '規模{n}で解放', en: 'Opens at size {n}' },

  'job.brew': { ja: '仕込み', en: 'Brew' },
  'job.keg': { ja: 'ケグ詰め', en: 'Kegging' },
  'job.pour': { ja: '注ぐ', en: 'Pour' },
  'job.wash': { ja: 'ケグ洗浄', en: 'Wash keg' },

  'grade.perfect': { ja: 'パーフェクト！', en: 'Perfect!' },
  'grade.good': { ja: 'グッド', en: 'Good' },
  'grade.miss': { ja: 'ミス', en: 'Miss' },

  'mg.hold': { ja: '長押しして、緑で離す', en: 'Hold, release on green' },

  'settings.title': { ja: '設定', en: 'Settings' },
  'settings.lang': { ja: '言葉：日本語', en: 'Language: English' },
  'settings.easy.on': { ja: 'イージーモード：ON', en: 'Easy mode: ON' },
  'settings.easy.off': { ja: 'イージーモード：OFF', en: 'Easy mode: OFF' },
  'settings.reset': { ja: 'はじめから', en: 'New game' },
  'settings.close': { ja: '閉じる', en: 'Close' },
  'toast.saved': { ja: 'セーブしました', en: 'Saved' },
  'toast.notYet': { ja: 'まだ作っていません', en: 'Not built yet' },
} as const satisfies Record<string, { ja: string; en: string }>;

export type StringKey = keyof typeof STRINGS;
