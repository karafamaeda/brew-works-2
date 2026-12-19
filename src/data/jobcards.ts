// 作業ごとの知識カードの束（ミニゲーム試作 PR #11 の cards と同じ並び）。
// 初回は先頭のカード、そのあとはパーフェクトのときに3割で次のカード。
import type { JobKind } from '../core/state.ts';

export const START_CARDS = ['k_malt_what', 'k_yeast_what'];

export const JOB_CARDS: Record<JobKind, string[][]> = {
  // 仕込み＝ミル・糖化・煮沸の3つ
  brew: [
    ['k_proc_mill', 'k_malt_base', 'k_proc_mill_gap', 'k_proc_mill_stuck', 'k_proc_lauter'],
    ['k_proc_mash', 'k_proc_mash_low', 'k_proc_mash_high', 'k_proc_enzyme', 'k_proc_ph', 'k_proc_sparge'],
    ['k_hop_what', 'k_proc_boil', 'k_hop_alpha', 'k_proc_flameout', 'k_proc_dms', 'k_proc_hotbreak', 'k_hop_pellet'],
  ],
  rack: [['k_proc_rack', 'k_yeast_repitch', 'k_ferm_rack_color', 'k_ferm_cone', 'k_ferm_crash']],
  keg: [['k_pack_keg', 'k_pack_foam', 'k_pack_purge', 'k_pack_weight', 'k_pack_spear']],
  pour: [['k_serve_foam', 'k_serve_tilt', 'k_serve_rinse', 'k_serve_cleanglass', 'k_serve_shape', 'k_serve_pint', 'k_serve_temp', 'k_serve_tap']],
  wash: [['k_proc_clean', 'k_clean_vs_sanitize', 'k_clean_caustic', 'k_clean_acid', 'k_clean_beerstone', 'k_qc_infection']],
};
