#!/usr/bin/env python3
"""Summarise Daily Challenge balance runs (specs/daily.json).

    python3 tools/balance/analyze_daily.py [tools/balance/out/daily.jsonl]

Prints, per pilot tier: clears, median clear time, grades, the form each failed run died in,
and the mean share of the chimera's HP removed. Then the time and damage taken per donor boss
and per form slot (completed forms only), repairs collected and escort releases per run,
the killing blows, the damage by source, and how often each bounty was earned.
"""
import collections
import json
import os
import sys

DIR = os.path.dirname(os.path.abspath(__file__))
path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.environ.get('BALANCE_OUT', os.path.join(DIR, 'out')), 'daily.jsonl')
rows = [json.loads(l) for l in open(path) if l.strip()]
rows = [r for r in rows if r.get('daily')]
if not rows:
    sys.exit('no daily runs in ' + path)


def tier(r):
    c = r.get('cfg') or {}
    return c.get('label') or c.get('mode')


def med(v):
    v = sorted(v)
    return v[len(v) // 2] if v else None


errs = [r['id'] for r in rows if r.get('errors') or r.get('harnessErr') or r['stop'] not in ('clear', 'dead')]
if errs:
    print('CHECK: runs that errored or hit a cap:', errs)

print('tier       runs clears  med-time  grades                       died-in-form          mean-progress')
by = collections.defaultdict(list)
for r in rows:
    by[tier(r)].append(r)
for t, rs in by.items():
    res = [r['daily']['result'] for r in rs if r['daily'].get('result')]
    clears = [x for x in res if x['win']]
    g = collections.Counter(x['grade'] for x in res)
    died = collections.Counter(x['form'] + 1 for x in res if not x['win'])
    prog = sum(x['prog'] for x in res) / max(1, len(res))
    mt = med([x['time'] for x in clears])
    print(f"{t:10} {len(rs):4} {len(clears):6}  {mt if mt is not None else '-':>8}  {str(dict(sorted(g.items()))):28} {str(dict(sorted(died.items()))):21} {prog:.2f}")

kind_t, kind_d, slot_t = (collections.defaultdict(list) for _ in range(3))
for r in rows:
    R = r['daily'].get('result') or {}
    for F in r['daily']['perForm']:
        if 'secs' not in F or not (R.get('win') or F['f'] < R.get('form', 9)):
            continue  # only forms that were broken
        kind_t[(tier(r), F['kind'])].append(F['secs'])
        kind_d[(tier(r), F['kind'])].append(F['dmg'])
        slot_t[(tier(r), F['f'])].append(F['secs'])
print('\nper donor boss (broken forms): tier, boss, n, median seconds, mean damage taken')
for k in sorted(kind_t):
    print(f"  {k[0]:9} {k[1]:10} {len(kind_t[k]):3} {med(kind_t[k]):6.1f} {sum(kind_d[k]) / len(kind_d[k]):6.0f}")
print('\nper form slot (broken forms): tier, form, n, median seconds')
for k in sorted(slot_t):
    print(f"  {k[0]:9} form {k[1] + 1}  {len(slot_t[k]):3} {med(slot_t[k]):6.1f}")

print('\nrepairs and escorts per run: tier, cells picked up (form breaks / kills), Hull Cores, releases, share of damage taken from escorts')
for t, rs in by.items():
    n = len(rs)
    got = lambda k: sum((r['daily'].get('got') or {}).get(k, 0) for r in rs) / n
    esc = sum(v for r in rs for k, v in (r.get('bySrc') or {}).items() if 'boss' not in k and k not in ('unknown', 'shot:secondary'))
    tot = sum(sum((r.get('bySrc') or {}).values()) for r in rs) or 1
    rel = sum(r['daily'].get('releases', 0) for r in rs) / n
    print(f"  {t:9} cells {got('cell'):.1f} / {got('cell:kill'):.1f}  cores {got('core'):.2f}  releases {rel:.1f}  escort damage {esc / tot:.0%}")

kill, src = collections.Counter(), collections.Counter()
for r in rows:
    for h in (r.get('lastHits') or [])[-1:]:
        if h.get('dead'):
            kill[h['src']] += 1
    for k, v in (r.get('bySrc') or {}).items():
        src[':'.join(k.split(':')[:3])] += v
print('\nkilling blows:', ', '.join(f'{k} {v}' for k, v in kill.most_common(12)))
print('damage by source:', ', '.join(f'{k} {v}' for k, v in src.most_common(14)))

print('\nbounties earned: tier, bounty (form), earned / drawn  (EXTERMINATOR: median enemies destroyed)')
bt = collections.defaultdict(lambda: [0, 0, []])
for r in rows:
    for b in r['daily'].get('bounty') or []:
        k = (tier(r), b['id'] + (f" {b['f'] + 1}" if b['id'] in ('swift', 'clean') else ''))
        bt[k][0] += b['st'] == 1
        bt[k][1] += 1
        bt[k][2].append(b.get('n', 0))
for k in sorted(bt):
    won, n, kills = bt[k]
    extra = f"  enemies {med(kills)}" if k[1] == 'cull' else ''
    print(f"  {k[0]:9} {k[1]:10} {won:3} / {n:<3} {won / n:4.0%}{extra}")
