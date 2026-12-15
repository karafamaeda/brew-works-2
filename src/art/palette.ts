// 画風ルール（HANDOFF 4-1）：色は約20色、各色「明るい / 影」の2段だけ。
// グラデーションなし・輪郭線なし・光は左上・円柱は右側が影。
// 値は bw2/flat2.py の C と同じ。
export const C = {
  ink: '#3a2e27', floor: '#efe3cc', floor2: '#e6d6b8', tap: '#c98a4b', tap2: '#b97b3f',
  wall: '#a8553b', wall2: '#96492f',
  wood: '#c98a4b', woodS: '#a86e38', woodL: '#dca266',
  steel: '#d3dadd', steelS: '#aab4ba', steelD: '#6f7c84', steelL: '#eef2f3',
  cop: '#d9874a', copS: '#b5652f', copL: '#eaa671',
  green: '#3e8e5e', greenS: '#2f7049', red: '#d9533f', redS: '#b33f2e',
  yel: '#f2b33d', yelS: '#d6962a', blue: '#4f86c6', blueS: '#3d6ea8',
  cream: '#fbf4e6', skin: '#f3c9a0', skinS: '#dba97f', hair: '#5a3a26',
  beer: '#f2b33d', stout: '#3a2318', glass: '#bfe0ee', glassS: '#9cc9dd',
  sack: '#e2c48e', sackS: '#c9a66b', hop: '#8cc152', hopS: '#6fa33a',
  shadow: 'rgba(120,80,40,.16)',
} as const;
