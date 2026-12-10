"""Summarise Prismfall balance runs (see README.md).

    python3 tools/balance/analyze.py                 # every out/*.jsonl except smoke.jsonl and deep.jsonl
    python3 tools/balance/analyze.py out/skilled.jsonl
"""
import collections, glob, json, os, statistics as st, sys

HERE = os.path.dirname(os.path.abspath(__file__))
files = sys.argv[1:] or [f for f in sorted(glob.glob(os.path.join(HERE, 'out', '*.jsonl'))) if not f.endswith(('smoke.jsonl', 'deep.jsonl'))]  # the uncapped deep runs would skew the suite's tables
R = [json.loads(l) for f in files for l in open(f) if l.strip()]
tier = lambda r: (r.get('cfg') or {}).get('label') or (r.get('cfg') or {}).get('mode')
TIERS = ['perfect', 'skilled', 'casual', 'average', 'beginner', 'novice']
SHIPS = ['vanguard', 'wasp', 'bulwark', 'tempest', 'hydra', 'aurora', 'reflex']
H = [r for r in R if tier(r) != 'perfect']  # human-like tiers
# boss cadence: the first boss wave in the data (4 since the every-4th-wave change, 5 in older outputs)
BOSS_EVERY = min((b['w'] for r in R for b in r.get('bosses', [])), default=4)


def group(src):  # 'shot:boss:prism:fan' -> 'boss:prism', 'contact:lancer' stays
    p = src.split(':')
    return 'boss:' + p[p.index('boss') + 1] if 'boss' in p else src


def pct(c):
    tot = sum(c.values()) or 1
    return ', '.join(f'{k} {100 * v / tot:.0f}%' for k, v in c.most_common(8))


print(f'{len(R)} runs from {len(files)} file(s)')
print('\n== sanity ==')
bad_picks = [r['id'] for r in R if len(r.get('picks', [])) != r['level'] - 1]
print('runs whose picks != level-1 (a pick stalled or was refused):', bad_picks or 'none')
print('runs with game/harness errors:', [r['id'] for r in R if r.get('errors') or r.get('harnessErr')] or 'none')
print('max |dmgTaken - logged hits| (per-hit rounding):', max(abs(r['dmgTaken'] - r['hitsLogged']) for r in R))

print('\n== outcome by tier ==')
for t in TIERS:
    rs = [r for r in R if tier(r) == t]
    if rs:
        d = sorted(r['wave'] for r in rs if r['stop'] == 'dead')
        print(f'{t:9s} n={len(rs):3d} died={len(d):3d}  death waves {d}')

print('\n== where human-like runs ended ==')
b = collections.Counter()
for r in H:
    w = r['wave']
    b['survived to cap' if r['stop'] != 'dead' else '1-4' if w < 5 else '5 (Prism)' if w == 5 else '6-9' if w < 10 else
      '10 (Hive)' if w == 10 else '11-15' if w <= 15 else '16-30' if w <= 30 else '31+'] += 1
print(dict(sorted(b.items(), key=lambda kv: -kv[1])))

print('\n== ships at the tiers where deaths happen (beginner + novice) ==')
for s in SHIPS:
    rs = [r for r in R if r['ship'] == s and tier(r) in ('beginner', 'novice')]
    if rs:
        print(f"{s:9s} survived {sum(r['stop'] != 'dead' for r in rs)}/{len(rs)}  death waves {sorted(r['wave'] for r in rs if r['stop'] == 'dead')}")

dead = [r for r in R if r['stop'] == 'dead']
print('\n== killing blows ==')
print(pct(collections.Counter(group(r['lastHits'][-1]['src']) for r in dead if r['lastHits'])))
print('\n== damage share in runs that died ==')
c = collections.Counter()
for r in dead:
    for k, v in r['bySrc'].items(): c[group(k)] += v
print(pct(c))

print('\n== damage per wave, % of max HP (mean over human-like runs alive at that wave) ==')
per = collections.defaultdict(list)
for r in H:
    for w in r['waves']: per[w['w']].append(100 * w['dmg'] / max(1, w['max']))
for w in [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70]:
    if per[w]: print(f'w{w:2d} n={len(per[w]):3d} mean {st.mean(per[w]):5.1f}%  max {max(per[w]):4.0f}%')

print('\n== damage sources for survivors ==')
c = collections.Counter()
for r in H:
    if r['stop'] != 'dead':
        for k, v in r['bySrc'].items(): c[group(k)] += v
print(pct(c))

print('\n== boss fights, human-like runs ==')
bt = collections.defaultdict(list)
for r in H:
    for x in r['bosses']: bt[(x['w'], x['kind'])].append(x)
for k in sorted(bt):
    xs = bt[k]
    print(f"w{k[0]:2d} {k[1]:9s} n={len(xs):3d} median {st.median(x['secs'] for x in xs):5.1f}s  max {max(x['secs'] for x in xs):5.1f}s"
          f"  dmg to player median {st.median(x['dmg'] for x in xs):3.0f}")

for r in [r for r in R if tier(r) == 'perfect']:
    print(f"\n== perfect pilot {r['id']}: {r['stop']} at wave {r['wave']}, {r['time'] / 3600:.1f} sim-h, {r['dmgTaken']} dmg taken ==")
    ws = [w for w in r['waves'] if w['w'] % BOSS_EVERY]
    for lo, hi in [(1, 10), (11, 30), (31, 60), (61, 80), (81, 106), (107, 150), (151, 200), (201, 250), (251, 500)]:
        d = [w for w in ws if lo <= w['w'] <= hi]
        if d: print(f"waves {lo:3d}-{hi:3d}: non-boss wave median {st.median(w['dur'] for w in d):4.0f}s, kills/wave {st.median(w['kills'] for w in d):5.0f}")
    print('all upgrades maxed by wave', next((w['w'] for w in r['waves'] if w['left'] == 0), None),
          '| boss kill times:', ', '.join(f"{x['kind']}@{x['w']} {x['secs']:.0f}s" for x in r['bosses'][:12]))

print('\n== balance targets (docs/balance-report.md) ==')
low = [r for r in R if tier(r) in ('beginner', 'novice')]
if low: print(f"beginner+novice alive after wave {2 * BOSS_EVERY} (2nd boss): {sum(r['wave'] > 2 * BOSS_EVERY or r['stop'] != 'dead' for r in low)}/{len(low)}")
mid = [r for r in R if tier(r) in ('skilled', 'average')]
if mid: print(f"skilled+average deaths in waves 30-80: {sum(r['stop'] == 'dead' and 30 <= r['wave'] <= 80 for r in mid)}/{len(mid)}")
late = [st.mean(per[w]) for w in range(40, 81) if per[w]]
if late: print(f'mean damage per wave, waves 40-80: {st.mean(late):.1f}% of max HP')
kt = [(k, st.median(x['secs'] for x in xs)) for k, xs in sorted(bt.items()) if BOSS_EVERY <= k[0] <= 75 and len(xs) >= 5]
if kt: print('boss medians outside 18-40 s:', [f'{k[1]}@{k[0]} {v:.0f}s' for k, v in kt if not 18 <= v <= 40] or 'none')
print('level-ups that offered fewer cards than the hand size:', sum(r.get('shortOffers', 0) for r in R))
