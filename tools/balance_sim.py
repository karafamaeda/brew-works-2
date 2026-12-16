#!/usr/bin/env python3
"""Brew Works 2 の数値表（data/balance.json）を、画面なしで速回しして進み方を確かめる。

ゲーム本体のコードではない。中身をざっくり「1秒ごとの流れ」に置き換えたモデル。
  - 作る量  = タンク本数 × 仕込み量 ÷ 発酵時間（ブリューハウスの速さ・ケグの数でも頭打ち）
  - 売れる量 = 店（席 × 客の来る速さ） ＋ 出荷（特注・外販・EC・OEM・海外）
  - 手作業は「プレイヤーの手（1秒に使える時間 attention）」を食う。足りないと全体が遅れ、品質も下がる
  - 買い物は「1コインあたり、いちばん稼ぎが増えるもの」を選ぶ（規模アップの直前は貯金）

使い方:
  python3 tools/balance_sim.py              # 4人分（ミス多め／ふつう／上手／イージー）＋二号醸造所
  python3 tools/balance_sim.py --skill 0.5 --log   # 1人分、30分ごとの様子つき
  python3 tools/balance_sim.py --tables     # 設計書用の表（Markdown）を出す
"""
import argparse, json, math, pathlib, random

ROOT = pathlib.Path(__file__).resolve().parent.parent
D = json.loads((ROOT / 'data' / 'balance.json').read_text(encoding='utf-8'))
B, Q, SEL, AUT = D['base'], D['quality'], D['selling'], D['automation']
SCALES = D['scales']
ING = {i['id']: i for i in D['ingredients'] if not i.get('event')}
STY = [s for s in D['styles'] if not s.get('event')]
SEC = {s['id']: s for s in D['sections']}
UPS = {u['id']: u for u in D['upgrades']}
MACH = {m['section']: m for m in AUT['machine']}
WORK = B['work_sec']
MACHINE = 99


def up_cost(u, lv, vol=20, disc=1.0):
    c = u['base'] * u['g'] ** lv
    if u.get('vol_scaled'):
        c *= (vol / 20) ** 0.8
    return c * disc


def star_of(q):
    return 1 + sum(q >= c for c in Q['star_cut'])


class Game:
    def __init__(self, skill, easy=False, seed=1, carry=None):
        self.p, self.easy = skill, easy
        self.rng = random.Random(seed)
        self.t = 0.0
        self.coins = 0.0
        self.s = 0  # index into SCALES
        self.lv = {k: 0 for k in UPS}
        self.auto = {k: 0 for k in ('brewhouse', 'fermenter', 'kegwash', 'taproom', 'shipping', 'canning', 'shop2', 'shop3')}
        self.staff = 0
        self.built = {k for k, v in SEC.items() if v['scale'] == 1}
        self.ing = {k for k, v in ING.items() if v['cost'] == 0}
        self.found = {}
        self.ready_at = {}
        self.star4 = 0
        self.specials = 0
        self.contest_wins = 0
        self.medals = 0
        self.medals_spent = 0
        self.perk = {p['id']: 0 for p in D['medals']['perks']}
        self.strain = {s['id']: 0 for s in D['strains']['list']}
        self.batches = 0.0
        self.next_contest = None
        self.next_special = SEL['group_reservation_every_sec']
        self.marks = {}
        self.busy_log = {}
        self.share = {'tap': 0.0, 'ship': 0.0}
        self.found['pale_ale'] = 0.0
        if carry:  # 二号醸造所
            self.found = {k: 0.0 for k in carry['found']}
            self.ing = set(carry['ing'])
            self.medals = carry['medals']
            self.spend_medals()
            start = D['second_brewery']['start_scale'] - 1 + self.perk['m_start']
            self.s = min(start, len(SCALES) - 1)
            for k in D['second_brewery']['carry_machines']:
                if k in self.auto:
                    self.auto[k] = MACHINE
            self.built |= {k for k, v in SEC.items() if v['scale'] <= self.s + 1 and v['build'] <= 3e5}

    # ---------- いまの状態から1秒あたりの数字を出す ----------
    @property
    def sc(self):
        return SCALES[self.s]

    def disc(self):
        return 1 - 0.04 * self.perk['m_supply']

    def styles_on_tap(self):
        fs = [s for s in STY if s['id'] in self.found]
        fs.sort(key=lambda s: -s['price'])
        return fs[: self.sc['taps']]

    # auto[区画] = 置いたスタッフの人数（1人で STAFF_COVER ぶん代わりにやる）。MACHINE なら機械化済み
    def cover(self, sec):
        a = self.auto.get(sec, 0)
        if a >= MACHINE or self.easy:
            return 1.0
        return min(1.0, a * AUT['staff_cover'])

    def sec_q(self, sec, aq_id):
        aq = self.lv.get(aq_id, 0)
        hand = min(1.0, Q['manual_base'] + Q['manual_per_skill'] * min(1, self.p + 0.04 * self.perk['m_hand']))
        if self.auto.get(sec, 0) >= MACHINE:
            return min(Q['machine_cap'], Q['machine_base'] + Q['machine_per_lv'] * aq)
        staff = min(Q['staff_cap'], Q['staff_base'] + Q['staff_per_lv'] * (aq + self.perk['m_staff']))
        c = self.cover(sec)
        return c * staff + (1 - c) * hand

    def manual(self, sec):
        """その区画で自分がやる割合（0〜1）"""
        return 1 - self.cover(sec)

    def model(self):
        sc = self.sc
        V = sc['vol'] * (1 + 0.03 * self.strain['bulk'])
        tap = self.styles_on_tap()
        ferm_avg = sum(s['ferm'] for s in tap) / len(tap)
        sp = lambda uid: 1 / (1 + UPS[uid]['effect'] * self.lv[uid])
        half = 0.5 if self.batches < B['first_batches_half_time'] else 1.0
        def ms(sec):
            if self.auto.get(sec, 0) >= MACHINE: return 1 / AUT['machine_speed']
            c = self.cover(sec)
            return 1 / (c * AUT['staff_speed'] + (1 - c))
        brew_t = B['brew_sec'] * sp('bh_speed') * half * ms('brewhouse')
        ferm_t = B['ferm_sec'] * ferm_avg * sp('fm_speed') * half * (1 - 0.06 * self.strain['swift']) * ms('fermenter')
        if 'bright' in self.built:
            ferm_t *= SEL['bright_ferm_mult']
        tanks = min(sc['tanks_max'], 2 + self.lv['fm_tanks'])
        batch_rate = min((1 + self.lv['bh_lines']) / brew_t, tanks / ferm_t)
        kegs = sc['kegs'] * (1 + UPS['kw_kegs']['effect'] * self.lv['kw_kegs'])
        keg_cap = kegs * B['keg_L'] / (B['keg_roundtrip_sec'] * sp('kw_speed') * ms('kegwash'))
        if 'canning' in self.built:
            keg_cap *= 2
        prod = min(batch_rate * V, keg_cap)

        # 売る側
        shops = ('shop2' in self.built) + ('shop3' in self.built)
        seats = sc['seats'] + UPS['tr_seats']['effect'] * self.lv['tr_seats']
        groups_one = seats * B['group_per_seat_sec'] * B['rush_avg_mult']
        groups = seats * B['group_per_seat_sec'] * B['rush_avg_mult'] * (1 + UPS['tr_ads']['effect'] * self.lv['tr_ads']) \
            * (1 + SEL['shop_extra_demand'] * shops)
        tap_L = groups * B['cups_per_group'] * B['cup_L'] * sc['unit']
        ships = []  # (cap L/s, price mult)
        if 'shipping' in self.built:
            spec_every = SEL['special_every_sec'] / (1 + UPS['sh_board']['effect'] * self.lv['sh_board'])
            ships.append((SEL['special_batch_share'] * V / spec_every, SEL['special_price'] * (1 + UPS['sh_reward']['effect'] * self.lv['sh_reward'])))
            base_cap = V * SEL['ship_cap_L_per_sec_per_vol'] * (1 + SEL['ship_cap_per_lv'] * self.lv['sh_trucks'])
            can = (1 + SEL['can_price_bonus'] - SEL['can_cost_share']) if 'canning' in self.built else 1
            ships.append((base_cap, SEL['wholesale_price'] * can))
            if 'ec' in self.built:
                ships.append((base_cap * SEL['ec_extra_ship_cap'], 0.8 * can))
            if 'overseas' in self.built:
                ships.append((base_cap * SEL['overseas_extra_ship_cap'], SEL['overseas_price'] * can))
            if 'oem' in self.built:
                ships.append((base_cap * SEL['oem_extra_ship_cap'], SEL['oem_price']))
        else:
            ships.append((0.15 * V / SEL['group_reservation_every_sec'], SEL['special_price']))  # 団体予約

        # 手作業の量 → 手が足りるか
        def need(prod_L, tap_sold):
            br = prod_L / V
            w = 0.0
            w += self.manual('brewhouse') * br * WORK['brewhouse']
            w += self.manual('fermenter') * br * (WORK['fermenter'] + WORK['fill'])
            w += self.manual('kegwash') * br * (V / B['keg_L'] / sc['unit']) * WORK['kegwash']
            w += self.manual('taproom') * tap_sold / (B['cups_per_group'] * B['cup_L'] * sc['unit']) * WORK['pour'] * sp('tr_speed')
            if 'canning' in self.built: w += self.manual('canning') * br * WORK['canning']
            for shop in ('shop2', 'shop3'):  # 新しい店は、最初は自分で注ぐ（スタッフを置くと楽になる）
                if shop in self.built:
                    w += self.manual(shop) * groups_one * SEL['shop_extra_demand'] * WORK['pour'] * sp('tr_speed')
            if 'barrel' in self.built: w += WORK['barrel'] / 60  # 樽の引き上げは1分に1回ほど
            w += 1 / SEL['special_every_sec'] * WORK['ship']
            return w
        tap_sold = min(prod, tap_L)
        w = need(prod, tap_sold)
        k = min(1.0, B['attention'] / w) if w > 0 else 1.0
        prod *= k
        mt = self.manual('taproom')
        tap_sold = min(prod, tap_L * (mt * k + 1 - mt))

        # 品質
        q = (self.sec_q('brewhouse', 'bh_aq') + self.sec_q('fermenter', 'fm_aq') + self.sec_q('kegwash', 'kw_aq')) / 3
        q += Q['grade_per_lv'] * self.lv['in_grade'] + (Q['study_zone_bonus'] if 'study' in self.built else 0)
        q += 0.02 * self.strain['clean'] - B['overload_quality_loss'] * (1 - k)
        q = max(0.0, min(1.0, q))
        smult = Q['star_mult'][star_of(q) - 1]

        price = B['cup_coin'] * (sum(s['price'] for s in tap) / len(tap)) * (1 + B['tap_variety_bonus'] * (len(tap) - 1))
        price *= smult * (1 + UPS['tr_price']['effect'] * self.lv['tr_price']) * (1 + 0.05 * self.perk['m_brand'])
        combo = 1 + B['pour_combo_bonus'] * self.p * self.manual('taproom')
        cups = 1 / B['cup_L']
        inc_tap = tap_sold * cups * price * combo
        left = prod - tap_sold
        inc_ship = 0.0
        for cap, pm in sorted(ships, key=lambda x: -x[1]):
            x = min(left, cap)
            inc_ship += x * cups * price * pm
            left -= x
        sold = prod - left
        return dict(inc=inc_tap + inc_ship, inc_tap=inc_tap, inc_ship=inc_ship, q=q, busy=w / B['attention'],
                    batch_rate=sold / V, prod=prod, tap_L=tap_L, k=k)

    # ---------- 買えるもの ----------
    def candidates(self):
        sc, out = self.sc, []
        for u in UPS.values():
            if u['section'] not in self.built or u.get('scale', 1) > self.s + 1 or self.lv[u['id']] >= u['max']:
                continue
            if u['id'] == 'fm_tanks' and 2 + self.lv['fm_tanks'] >= sc['tanks_max']:
                continue
            if u['kind'] == 'autoq' and self.cover(u['section']) == 0:
                continue
            out.append(('up', u['id'], up_cost(u, self.lv[u['id']], sc['vol'], 1)))
        for sec in self.auto:
            if sec not in self.built:
                continue
            a = self.auto[sec]
            if self.cover(sec) < 1 and not self.easy and self.s + 1 >= AUT['staff_from_scale'].get(sec, AUT['staff_from_scale']['default']) \
                    and self.staff < sc['staff_max']:
                out.append(('staff', sec, AUT['staff_hire_base'] * AUT['staff_hire_growth'] ** self.staff * (sc['vol'] / 20) ** 0.8))
            if a < MACHINE and sec in MACH and MACH[sec]['scale'] <= self.s + 1:
                out.append(('machine', sec, MACH[sec]['cost'] * self.disc()))
        return out

    def apply(self, kind, key, on=True):
        d = 1 if on else -1
        if kind == 'up':
            self.lv[key] += d
        elif kind == 'staff':
            self.auto[key] += d
            self.staff += d
        elif kind == 'machine':
            if on:
                self._prev = self.auto[key]; self.auto[key] = MACHINE; self.staff -= self._prev
            else:
                self.auto[key] = self._prev; self.staff += self._prev

    def scale_ready(self):
        if self.s + 1 >= len(SCALES):
            return False
        need = SCALES[self.s + 1]['need']
        return (len(self.found) >= need.get('styles', 0) and self.star4 >= need.get('star4', 0)
                and self.specials >= need.get('specials', 0) and self.contest_wins >= need.get('contest', 0))

    def shop(self):
        disc = self.disc()
        nxt = SCALES[self.s + 1] if self.s + 1 < len(SCALES) else None
        if nxt and self.scale_ready() and self.coins >= nxt['cost'] * disc:
            self.coins -= nxt['cost'] * disc
            self.s += 1
            self.medals += D['medals']['per_scale_up']
            self.mark(f"規模{self.s + 1}")
            return
        # 区画の建設・材料の仕入れ（安いものから）
        for sid, sec in sorted(SEC.items(), key=lambda x: x[1]['build']):
            if sid not in self.built and sec['scale'] <= self.s + 1 and self.coins >= sec['build'] * disc:
                self.coins -= sec['build'] * disc
                self.built.add(sid)
                self.mark('区画:' + sec['name'])
                if sid == 'contest':
                    self.next_contest = self.t + D['medals']['contest_every_sec']
        for iid, it in sorted(ING.items(), key=lambda x: x[1]['cost']):
            if iid not in self.ing and it['scale'] <= self.s + 1 and self.coins >= it['cost'] * disc \
                    and ('supply' in self.built or it['scale'] == 1):
                self.coins -= it['cost'] * disc
                self.ing.add(iid)
        reserve = 0.0
        if nxt and self.scale_ready():
            reserve = nxt['cost'] * disc
        base = self.model()
        need_q = nxt and base['q'] < Q['star4_count_cut'] and (nxt['need'].get('star4', 0) > self.star4
                                                             or nxt['need'].get('contest', 0) > self.contest_wins)
        best, best_v = None, 0.0
        for kind, key, cost in self.candidates():
            self.apply(kind, key, True)
            m = self.model()
            self.apply(kind, key, False)
            # 人は稼ぎだけでなく「楽になる」ことにもお金を払う（手作業が減ると気持ちいい）
            gain = (m['q'] - base['q']) * 1e9 if need_q else \
                (m['inc'] - base['inc']) + max(0.0, base['busy'] - m['busy']) * base['inc'] * AUT['comfort_value']
            v = gain / cost
            if v > best_v:
                best, best_v = (kind, key, cost), v
        if best and self.coins - best[2] >= 0 and (reserve == 0 or best[2] < 0.05 * reserve):
            self.coins -= best[2]
            self.apply(best[0], best[1], True)

    def spend_medals(self):
        order = ['m_start', 'm_brand', 'm_supply', 'm_hand', 'm_staff']
        perks = {p['id']: p for p in D['medals']['perks']}
        bought = True
        while bought:
            bought = False
            for pid in order:
                p = perks[pid]
                c = math.ceil(p['base'] * p['g'] ** self.perk[pid])
                if self.perk[pid] < p['max'] and self.medals >= c:
                    self.medals -= c; self.perk[pid] += 1; bought = True

    def mark(self, name):
        self.marks.setdefault(name, self.t)

    # ---------- 1秒すすめる ----------
    def step(self, dt=1.0):
        m = self.model()
        self.coins += m['inc'] * dt
        self.share['tap'] += m['inc_tap'] * dt
        self.share['ship'] += m['inc_ship'] * dt
        nb = m['batch_rate'] * dt
        self.batches += nb
        if m['q'] >= Q['star4_count_cut']:
            self.star4 += nb
            for _ in range(int(nb) + (self.rng.random() < nb % 1)):
                if self.rng.random() < D['strains']['find_chance_per_batch_star4']:
                    sid = self.rng.choice(list(self.strain))
                    self.strain[sid] = min(D['strains']['max_lv'], self.strain[sid] + 1)
        # 特注（規模1は団体予約）
        if self.t >= self.next_special:
            self.specials += 1
            if self.specials % 5 == 0:
                self.medals += D['medals']['per_5_specials']
            every = SEL['special_every_sec'] / (1 + UPS['sh_board']['effect'] * self.lv['sh_board']) \
                if 'shipping' in self.built else SEL['group_reservation_every_sec']
            self.next_special = self.t + every
        # 大会
        if self.next_contest and self.t >= self.next_contest:
            self.next_contest = self.t + D['medals']['contest_every_sec']
            if m['q'] >= D['medals']['contest_win_q']:
                self.contest_wins += 1
                self.medals += D['medals']['contest_medals'][1 if m['q'] >= D['medals']['contest_gold_q'] else 0]
                self.mark('大会で入賞')
        # スタイル発見
        rule = D['style_rules']
        for s in STY:
            sid = s['id']
            if sid in self.found:
                continue
            ok = self.s + 1 >= max(1, s['tier']) and all(n in self.ing for n in s['needs']) \
                and (not s.get('section') or s['section'] in self.built)
            if ok and sid not in self.ready_at:
                f = rule['find_skill_factor'][0] + rule['find_skill_factor'][1] * self.p
                if self.easy:
                    f = rule['find_skill_factor'][0] + rule['find_skill_factor'][1] * 0.5
                lab = 0.6 if 'lab' in self.built else 1.0
                extra = SEL['barrel_age_sec'] if s.get('section') == 'barrel' else 0
                self.ready_at[sid] = self.t + rule['find_sec_per_tier'] * (s['tier'] + 1) * f * lab + extra
            if sid in self.ready_at and self.t >= self.ready_at[sid]:
                self.found[sid] = self.t
                if len(self.found) % 5 == 0:
                    self.medals += D['medals']['per_5_styles']
        if len(self.found) == len(STY):
            self.mark('全スタイル')
        if len(self.found) == len(STY) and len(self.built) == len(SEC):
            self.mark('全部（全スタイル・全区画）')
        h = int(self.t // 1800)
        self.busy_log.setdefault((self.s + 1), []).append(min(m['busy'], 3))
        self.t += dt

    def run(self, hours, log=False):
        end = hours * 3600
        while self.t < end:
            if int(self.t) % 3 == 0:
                self.shop()
            self.step()
            if log and int(self.t) % 1800 == 0:
                m = self.model()
                print(f"  {self.t/3600:5.1f}h 規模{self.s+1} コイン{fmt(self.coins):>8} 収入{fmt(m['inc']*60):>8}/分 "
                      f"★{star_of(m['q'])}(q{m['q']:.2f}) スタイル{len(self.found):2d} 忙しさ{m['busy']*100:4.0f}% "
                      f"店{self.lv['tr_seats']:2d} タンク{min(self.sc['tanks_max'], 2+self.lv['fm_tanks'])} "
                      f"自動{''.join('M' if v >= MACHINE else str(v) for v in self.auto.values())} メダル{self.medals}")
            if '全部（全スタイル・全区画）' in self.marks and self.t > self.marks['全部（全スタイル・全区画）'] + 60:
                break
        return self


UNITS = ['', 'a', 'b', 'c', 'd', 'e', 'f', 'g']


def fmt(v):
    i = 0
    while abs(v) >= 1000 and i < len(UNITS) - 1:
        v /= 1000; i += 1
    return f"{v:.3g}{UNITS[i]}"


def hm(sec):
    if sec is None:
        return '—'
    m = int(sec // 60)
    return f"{m // 60}:{m % 60:02d}"


PROFILES = [('ミス多め(0%)', 0.0, False), ('ふつう(50%)', 0.5, False), ('上手(90%)', 0.9, False), ('イージー', 0.5, True)]
KEYS = [('規模2', 'scale2'), ('規模3', 'scale3'), ('規模4', 'scale4'), ('規模5', 'scale5'), ('全部（全スタイル・全区画）', 'all')]


def report(hours):
    T = D['targets_min']
    rows = []
    games = []
    for name, p, easy in PROFILES:
        g = Game(p, easy).run(hours)
        games.append((name, g))
        rows.append([name] + [hm(g.marks.get(k)) for k, _ in KEYS])
    print('\n## 到達時間（時:分）')
    print('| 腕前 | ' + ' | '.join(k for k, _ in KEYS) + ' |')
    print('|---|' + '---|' * len(KEYS))
    print('| 目安 | ' + ' | '.join(hm(T[t] * 60) for _, t in KEYS) + ' |')
    for r in rows:
        print('| ' + ' | '.join(r) + ' |')

    print('\n## 忙しさ（手作業の量 ÷ 手の余裕。100%＝手いっぱい）規模ごとの平均')
    print('| 腕前 | ' + ' | '.join(f'規模{i}' for i in range(1, 6)) + ' | 店の売上の割合 |')
    print('|---|' + '---|' * 6)
    for name, g in games:
        cells = []
        for i in range(1, 6):
            b = g.busy_log.get(i)
            cells.append(f"{sum(b)/len(b)*100:.0f}%" if b else '—')
        tot = g.share['tap'] + g.share['ship']
        cells.append(f"{g.share['tap']/tot*100:.0f}%")
        print(f"| {name} | " + ' | '.join(cells) + ' |')

    print('\n## スタイル発見（ふつう 50%）')
    g = games[1][1]
    print(' / '.join(f"{next(s['name'] for s in STY if s['id']==k)} {hm(v)}" for k, v in sorted(g.found.items(), key=lambda x: x[1])))

    print('\n## 二号醸造所（ふつう 50%、一号のメダル・図鑑・材料を引き継ぎ）')
    g1 = games[1][1]
    g2 = Game(0.5, carry=dict(found=g1.found, ing=g1.ing, medals=g1.medals)).run(hours)
    perks = ', '.join(f"{k}:{v}" for k, v in g2.perk.items() if v)
    print(f"一号で集めたメダル {g1.medals}（買った永久強化 {perks}）")
    t1 = g1.marks.get('規模5'); t2 = g2.marks.get('規模5')
    print(f"規模5まで：一号 {hm(t1)} → 二号 {hm(t2)}（{t2/t1*100:.0f}%、目安 {D['second_brewery']['target_ratio']*100:.0f}%）" if t1 and t2 else '規模5に届かず')


def tables():
    print('### 規模')
    print('| 規模 | 仕込み1回 | タンク上限 | 席 | タップ | スタッフ上限 | 上がる値段 | 条件 |')
    print('|---|---|---|---|---|---|---|---|')
    names = {'styles': 'スタイル', 'star4': '★4を', 'specials': '特注', 'contest': '大会入賞'}
    for s in SCALES:
        need = '＋'.join(f"{names[k]}{v}{'種' if k=='styles' else '回'}" for k, v in s['need'].items())
        print(f"| {s['lv']} {s['name']} | {s['vol']:,}L | {s['tanks_max']} | {s['seats']} | {s['taps']} | {s['staff_max']} | {fmt(s['cost']) if s['cost'] else '—'} | {need or '—'} |")
    print('\n### 材料（仕入れ）')
    print('| 材料 | 種類 | 買える規模 | 値段 |')
    print('|---|---|---|---|')
    gname = {'malt': 'モルト', 'hop': 'ホップ', 'yeast': '酵母', 'water': '水', 'adj': '副原料'}
    for i in D['ingredients']:
        print(f"| {i['name']} | {gname[i['group']]} | {i['scale']} | {'最初から' if i['cost']==0 and not i.get('event') else ('収穫期イベント' if i.get('event') else fmt(i['cost']))} |")
    print('\n### スタイル（売値倍率・発酵時間）')
    print('| スタイル | 段 | 規模 | 売値 | 発酵時間 | 必要な仕入れ |')
    print('|---|---|---|---|---|---|')
    for s in D['styles']:
        needs = '、'.join(ING[n]['name'] if n in ING else 'フレッシュホップ' for n in s['needs'] if n not in ('base_malt', 'bitter_hop', 'ale_yeast'))
        if s.get('section'): needs += '＋バレルエイジ'
        sc = '期間' if s['tier'] == 'season' else max(1, s['tier'])
        print(f"| {s['name']} | {s['tier']} | {sc} | ×{s['price']} | ×{s['ferm']} | {needs or '—'} |")
    print('\n### 区画の建設費')
    print('| 区画 | 規模 | 建設費 |')
    print('|---|---|---|')
    for s in D['sections']:
        print(f"| {s['name']} | {s['scale']} | {'最初から' if s['build']==0 else fmt(s['build'])} |")
    print('\n### 強化（値段＝基本×倍率^Lv）')
    print('| 区画 | 強化 | 効き目/Lv | Lv1 | Lv5 | Lv10 | Lv20 | 上限 |')
    print('|---|---|---|---|---|---|---|---|')
    secname = {k: v['name'] for k, v in SEC.items()}
    eff = {'speed': lambda u: f"時間 1/(1+{u['effect']}×Lv)", 'autoq': lambda u: 'パーフェクト率↑',
           'amount': lambda u: f"+{u['effect']}", 'special': lambda u: f"+{u['effect']*100:.0f}%" if u['effect'] < 1 else '品質+0.02'}
    for u in D['upgrades']:
        cs = [fmt(up_cost(u, lv)) if lv < u['max'] else '—' for lv in (0, 4, 9, 19)]
        note = '（仕込み量で値段も上がる）' if u.get('vol_scaled') else ''
        print(f"| {secname[u['section']]} | {u['name']}{note} | {eff[u['kind']](u)} | " + ' | '.join(cs) + f" | {u['max']} |")
    print('\n### 自動化')
    print(f"- スタッフを雇う：{fmt(AUT['staff_hire_base'])} × {AUT['staff_hire_growth']}^(雇った人数)。規模2から。")
    print('| 機械 | 規模 | 値段 |')
    print('|---|---|---|')
    for m in AUT['machine']:
        print(f"| {m['name']} | {m['scale']} | {fmt(m['cost'])} |")


def fit(write=False):
    """ふつう(50%)の人が目安どおりに規模アップするよう、規模アップの値段と規模5の品の値段を合わせる。"""
    T = D['targets_min']
    for i in range(1, len(SCALES)):
        key = f"規模{i + 1}"
        lo, hi = math.log(SCALES[i]['cost']) - 6, math.log(SCALES[i]['cost']) + 8
        for _ in range(16):
            mid = (lo + hi) / 2
            SCALES[i]['cost'] = math.exp(mid)
            g = Game(0.5).run(T[f'scale{i + 1}'] / 60 * 1.6)
            t = g.marks.get(key)
            if t is None or t > T[f'scale{i + 1}'] * 60:
                hi = mid
            else:
                lo = mid
        SCALES[i]['cost'] = float(f"{math.exp(lo):.2g}")
        print(key, fmt(SCALES[i]['cost']), hm(Game(0.5).run(T[f'scale{i + 1}'] / 60 * 1.6).marks.get(key)))
    late = [x for x in list(ING.values()) + list(SEC.values()) if x.get('scale') == 5 and (x.get('cost') or x.get('build'))]
    orig = {id(x): (x.get('cost') or x.get('build')) for x in late}
    lo, hi = -3.0, 8.0
    for _ in range(14):
        mid = (lo + hi) / 2
        for x in late:
            x['cost' if 'cost' in x else 'build'] = orig[id(x)] * math.exp(mid)
        g = Game(0.5).run(T['all'] / 60 * 1.3)
        t = g.marks.get('全部（全スタイル・全区画）')
        if t is None or t > T['all'] * 60:
            hi = mid
        else:
            lo = mid
    f = math.exp(lo)
    for x in late:
        x['cost' if 'cost' in x else 'build'] = float(f"{orig[id(x)] * f:.2g}")
        print(x['name'], fmt(x.get('cost') or x.get('build')))
    if write:
        import re
        path = ROOT / 'data' / 'balance.json'
        txt = path.read_text(encoding='utf-8')
        for sc in SCALES[1:]:
            txt = re.sub(r'(\{ "lv": %d,.*?\n\s*"cost": )[0-9.e+]+' % sc['lv'], lambda m: m.group(1) + f"{sc['cost']:.2g}", txt, flags=re.S)
        for x in late:
            k = 'cost' if 'cost' in x else 'build'
            txt = re.sub(r'("id": "%s",.*?"%s": )[0-9.e+]+' % (x['id'], k), lambda m: m.group(1) + f"{x[k]:.2g}", txt)
        path.write_text(txt, encoding='utf-8')
        print('data/balance.json に書きました')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--skill', type=float)
    ap.add_argument('--easy', action='store_true')
    ap.add_argument('--hours', type=float, default=30)
    ap.add_argument('--log', action='store_true')
    ap.add_argument('--tables', action='store_true')
    ap.add_argument('--fit', action='store_true')
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()
    if a.fit:
        fit(a.write)
    elif a.tables:
        tables()
    elif a.skill is not None:
        g = Game(a.skill, a.easy).run(a.hours, log=a.log)
        for k, v in sorted(g.marks.items(), key=lambda x: x[1]):
            print(f"{hm(v):>6} {k}")
    else:
        report(a.hours)
