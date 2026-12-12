#!/usr/bin/env python3
"""Second backtest: shows the raw model, the model AFTER the live corrections, and a fair test (factors learned on last season only).
Uses backtest.py for the heavy lifting. Usage: python backtest2.py [--mock]. Writes docs/backtest.txt."""
import json, os, sys, collections, datetime
import model as M
from fd_run import Api, blocked, cal
from backtest import run_season, report
import fd_run
fd_run.blocked = lambda k: False   # the raw test must see ALL markets, with no shrinking
fd_run.cal = lambda k: 1.0
HERE = os.path.dirname(os.path.abspath(__file__))

def fkey(market):
    if market.startswith("1H"): return "1H"
    if market.startswith("FT OU"): return market
    for p in ("FT AH", "FT TT", "FT BTTS", "FT 1X2"):
        if market.startswith(p): return p
    return "FT DC" if market.startswith("FT DC") and "&" not in market else market

def corrected(rows, factors=None):
    out = []
    for r in rows:
        if blocked(r[2]): continue
        f = factors.get(fkey(r[2]), 1.0) if factors is not None else cal(r[2])
        c = r[0] * f
        if c >= 0.65: out.append((c,) + r[1:])
    return out

def fit(rows):
    g = collections.defaultdict(list)
    for r in rows: g[fkey(r[2])].append(r)
    return {k: (sum(r[1] for r in b) / len(b)) / (sum(r[0] for r in b) / len(b)) for k, b in g.items() if len(b) >= 50}

def slips_line(rows):
    if not rows: return ""
    p = sum(r[0] for r in rows) / len(rows); a = sum(r[1] for r in rows) / len(rows)
    return f"Two-leg slip of such rows: model says {100*p*p:.0f}% to win, would really win about {100*a*a:.0f}%."

def by_league(rows, cfg):
    """Model says vs actually won, per league, split into result markets (double chance, handicap, 1X2) and goals markets."""
    res = ("FT DC", "FT AH", "FT 1X2")
    L = ["chance 65%+ rows after the live rules. 'Result' = double chance, handicap, 1X2. 'Goals' = overs/unders, team goals, BTTS, 1st half.",
         "league               result rows  says   won    | goals rows  says   won"]
    g = collections.defaultdict(list)
    for r in rows:
        if len(r) > 7: g[r[7]].append(r)
    for code, b in sorted(g.items(), key=lambda kv: -len(kv[1])):
        rr = [r for r in b if r[2].startswith(res) and "&" not in r[2]]; gg = [r for r in b if r not in rr]
        f = lambda l: (f"{len(l):6d}  {100*sum(r[0] for r in l)/len(l):5.1f}% {100*sum(r[1] for r in l)/len(l):5.1f}%" if len(l) >= 30 else "   too few            ")
        name = cfg["competitions"].get(code, {}).get("name", code)
        L.append(f"{name[:20].ljust(20)} {f(rr)}  | {f(gg)}")
    return "\n".join(L)

def main():
    mock = "--mock" in sys.argv
    cfg = json.load(open(os.path.join(HERE, "fd_config.json"))); S = dict(M.DEFAULTS)
    if mock:
        from selftest.mock_backtest import mock_get
        api = Api("", cfg["base"], mock=mock_get)
    else:
        key = os.environ.get("FOOTBALL_DATA_KEY")
        if not key: sys.exit("Set FOOTBALL_DATA_KEY")
        api = Api(key, cfg["base"])
    today = datetime.date.today(); seasons = [today.year if today.month >= 7 else today.year - 1]; seasons.append(seasons[0] - 1)
    rows = []; total = 0; by = {}
    for sea in seasons:
        pool = []
        for c in cfg["competitions"]:
            d = api.get(f"/competitions/{c}/matches", status="FINISHED", season=sea)
            if d: pool += d.get("matches", [])
        uniq = {m["id"]: m for m in pool}.values()
        print(f"season {sea}: {len(uniq)} finished matches downloaded")
        if uniq:
            total += len(uniq); by[sea] = run_season(list(uniq), cfg, S); rows += by[sea]
    txt = "=== 1. BEFORE any correction (raw model) ===\n" + report(rows, total)
    txt += "\n\n=== 2. AFTER the live rules (weak markets blocked, chances shrunk) ===\n" + report(corrected(rows), total)
    txt += "\n" + slips_line(corrected(rows))
    txt += "\n\n=== BY LEAGUE (after the live rules) ===\n" + by_league(corrected(rows), cfg)
    if len(seasons) == 2 and seasons[0] in by and seasons[1] in by:
        fac = fit(by[seasons[1]])
        txt += "\n\n=== 3. FAIR TEST: factors learned on last season only, applied to this season ===\n"
        txt += "factors: " + ", ".join(f"{k.replace('FT ','')} x{v:.2f}" for k, v in sorted(fac.items())) + "\n"
        txt += report(corrected(by[seasons[0]], fac), len(by[seasons[0]])) + "\n" + slips_line(corrected(by[seasons[0]], fac))
    print(txt)
    if not mock:
        os.makedirs(os.path.join(HERE, "docs"), exist_ok=True); open(os.path.join(HERE, "docs", "backtest.txt"), "w").write(txt + "\n")

if __name__ == "__main__": main()
