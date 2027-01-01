#!/usr/bin/env python3
"""football-data.org runner (free tier). Usage: python fd_run.py [--mock] [--days N]
Key: environment variable FOOTBALL_DATA_KEY (not needed with --mock). Standard library only.
What it does: 1 call for the upcoming fixtures, 1 call per competition for the season's finished matches
(form, season averages), 1 call per fixture for head-to-head. ~25 calls, ~3 minutes under the 10/min limit.
Writes docs/data/fd_picks.json. Injuries and bookmaker prices are NOT on the free tier: put them in
data/manual.json (see README_fd.md) and the runner will use them."""
import json, os, sys, time, datetime, urllib.request, urllib.parse, urllib.error
import model as M, extras2 as X, news as N, odds as O, longbet as LB

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "docs", "data")

class Api:
    def __init__(self, key, base, mock=None):
        self.key, self.base, self.mock, self.calls = key, base, mock, 0
    def get(self, path, **params):
        if self.mock is not None: return self.mock(path, params)
        url = self.base + path + ("?" + urllib.parse.urlencode(params) if params else "")
        req = urllib.request.Request(url, headers={"X-Auth-Token": self.key})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=30) as r: data = json.load(r)
                self.calls += 1; time.sleep(6.5)            # free tier: 10 calls per minute
                return data
            except urllib.error.HTTPError as e:
                if e.code == 429: print("rate limited, waiting 60s"); time.sleep(60); continue
                if e.code in (400, 403, 404):
                    try: body = e.read().decode()[:200]
                    except Exception: body = ""
                    print("not available on this plan:", path, e.code, body); return None
                print("HTTP", e.code, path); time.sleep(8)
            except Exception as e:
                print("request failed", path, e); time.sleep(8)
        return None

def goals(m):
    s = (m.get("score") or {}).get("fullTime") or {}
    return s.get("home"), s.get("away")

def team_stats(finished, tid, n):
    """finished: all finished matches (any competition), newest first. Returns form (last n) and season stats."""
    mine = []
    for m in finished:
        hg, ag = goals(m)
        if hg is None or ag is None: continue
        if m["homeTeam"]["id"] == tid: mine.append((hg, ag))
        elif m["awayTeam"]["id"] == tid: mine.append((ag, hg))
    def avg(lst): return (len(lst), sum(x[0] for x in lst) / len(lst), sum(x[1] for x in lst) / len(lst)) if lst else (0, None, None)
    return avg(mine[:n]), avg(mine)

def team_form(finished, tid, n=10):
    out = []
    for m in finished:
        hg, ag = goals(m)
        if hg is None or ag is None: continue
        if m["homeTeam"]["id"] == tid: gf, ga, ha, opp = hg, ag, "H", m["awayTeam"]["name"]
        elif m["awayTeam"]["id"] == tid: gf, ga, ha, opp = ag, hg, "A", m["homeTeam"]["name"]
        else: continue
        out.append(["W" if gf > ga else ("D" if gf == ga else "L"), f"{gf}-{ga} ({ha}) v {opp}"])
        if len(out) == n: break
    return out[::-1]
def h2h_stats(matches, home_id):
    n = tot = w = l = 0
    for m in matches or []:
        hg, ag = goals(m)
        if hg is None or ag is None: continue
        if m["homeTeam"]["id"] != home_id: hg, ag = ag, hg
        n += 1; tot += hg + ag; w += hg > ag; l += hg < ag
    return dict(h2h_n=n, h2h_tot=(tot / n if n else None), h2h_w=w, h2h_l=l)

def h2h_list(matches, home_id, hn, an):
    """Past meetings for the Match details page, newest first, with scores shown as this game's home v away."""
    out = []
    for m in matches or []:
        hg, ag = goals(m)
        if hg is None or ag is None: continue
        flip = m["homeTeam"]["id"] != home_id
        out.append(dict(date=(m.get("utcDate") or "")[:10], home=an if flip else hn, away=hn if flip else an,
                        hg=hg, ag=ag, hw=(ag > hg) if flip else (hg > ag), aw=(hg > ag) if flip else (ag > hg)))
    out.sort(key=lambda r: r["date"], reverse=True)
    return out

CORE = [("FT 1X2", None), ("FT DC", None), ("FT OU 1.5", None), ("FT OU 2.5", None), ("FT OU 3.5", None), ("FT OU 4.5", None),
        ("FT BTTS", None), ("FT AH -0.5", None), ("FT AH 0.5", None), ("FT AH -1.5", None), ("FT AH 1.5", None),
        ("FT TTH 0.5", None), ("FT TTH 1.5", None), ("FT TTA 0.5", None), ("FT TTA 1.5", None),
        ("FT DC&T1.5", None), ("FT DC&T2.5", None), ("FT DC&T3.5", None), ("1H OU 0.5", None), ("1H OU 1.5", None)]

# From the 3,364-match backtest: markets the model badly overrates are blocked; the rest are shrunk to what really won.
BLOCK = ("FT OU 2.5", "FT BTTS", "FT 1X2", "FT DC&T")
CAL = {"FT AH": 1.0, "FT DC": 0.99, "FT OU 4.5": 1.0, "FT OU 1.5": 0.98, "FT OU 3.5": 0.92, "FT TT": 0.955, "1H": 0.94}
def blocked(key): return any(key.startswith(b) for b in BLOCK)
def cal(key):
    for k, f in CAL.items():
        if key.startswith(k): return f
    return 0.93

def adj(key, w, league=None):
    """Calibrated chance. Market factor first, then two small data-backed corrections (backtest of 8,400 matches):
    - handicaps rated 85%+ by the model won 2 to 3 points less in the latest season, so they lose 2 (85-90%) or 3 (90%+) points;
    - in Serie A the goals markets (overs, team goals, both teams to score) said 76% but won 72%, so they are cut by 5%."""
    w = w * cal(key)
    if key.startswith("FT AH") and w >= 0.85:
        w -= 0.03 if w >= 0.90 else 0.02
    if league == "Italy" and key.startswith(("FT OU", "FT TT", "FT BTTS", "1H")):
        w *= 0.95
    return w

def label(key, o):
    """Plain-English name for a market line, as it appears on Sportybet."""
    t = key.split(" ", 1)[1] if " " in key else key; half = "1st half " if key.startswith("1H") else ""
    if t.startswith("OU "): return f"{half}{'Over' if o == 'O' else 'Under'} {t[3:]}"
    if t in ("AH 0", "AH 0.0"): return f"{half}Draw no bet: {'Home' if o == 'H' else 'Away'}"
    if t.startswith("AH "): return f"{half}Asian handicap {'Home' if o == 'H' else 'Away'} {('+' if (float(t[3:]) <= 0) == (o == 'A') and float(t[3:]) != 0 else '')}{(-float(t[3:]) if o == 'A' else float(t[3:])):g}"
    if t.startswith("TTH "): return f"Home team {'over' if o == 'O' else 'under'} {t[4:]}"
    if t.startswith("TTA "): return f"Away team {'over' if o == 'O' else 'under'} {t[4:]}"
    if t == "1X2": return {"H": "Home win", "D": "Draw", "A": "Away win"}[o]
    if t == "DC": return {"1X": "Home or Draw", "12": "Home or Away", "X2": "Draw or Away"}[o]
    if t == "BTTS": return "Both teams to score: " + ("Yes" if o == "Y" else "No")
    if t.startswith("DC&T"): return f"Double chance {o.split('&')[0]} & {'Over' if o.endswith('O') else 'Under'} {t[4:]}"
    return f"{key} {o}"

def shortlist(lam, S, min_chance, league=None):
    """No prices needed: markets the model rates >= min_chance, with the minimum Sportybet odds that would make each worth taking."""
    P = X.price_book(lam[0], lam[1], deep=False); out = []
    for key, _ in CORE:
        if blocked(key): continue
        for o, (w, p, l) in P.get(key, {}).items():
            if p > 1e-9: continue
            w = adj(key, w, league)
            if w >= min_chance:
                out.append(dict(name=label(key, o), market=key, outcome=o, chance=round(w, 3), fair_odds=round(1 / w, 2),
                                min_odds=round(max(S["minO"], (1 + S["minE"]) / w), 2)))
    return sorted(out, key=lambda r: -r["chance"])

def settle(key, o, hg, ag, h1=None, a1=None):
    """1 = leg won, 0 = lost, None = cannot be settled yet."""
    t = key.split(" ", 1)[1]; tot = hg + ag
    if t == "1X2": return int({"H": hg > ag, "D": hg == ag, "A": hg < ag}[o])
    if t == "DC": return int({"1X": hg >= ag, "12": hg != ag, "X2": ag >= hg}[o])
    if t == "BTTS": return int((hg > 0 and ag > 0) == (o == "Y"))
    if key.startswith("1H OU"):
        if h1 is None or a1 is None: return None
        return int(((h1 + a1) > float(t[3:])) == (o == "O"))
    if t.startswith("OU "): return int((tot > float(t[3:])) == (o == "O"))
    if t.startswith("AH "):
        line = float(t[3:]); return int((hg + line > ag) if o == "H" else (ag - line > hg))
    if t.startswith("TTH "): return int((hg > float(t[4:])) == (o == "O"))
    if t.startswith("TTA "): return int((ag > float(t[4:])) == (o == "O"))
    if t.startswith("DC&T"):
        dc, ou = o.split("&"); line = float(t[4:])
        return int({"1X": hg >= ag, "12": hg != ag, "X2": ag >= hg}[dc] and ((tot > line) == (ou == "O")))
    return None

def window_end(d):
    wd = d.weekday()
    return d + datetime.timedelta(days=(5 - wd) if wd in (2, 3, 4, 5) else (1 - wd) % 7)

def window_end(d):
    wd = d.weekday()
    return d + datetime.timedelta(days=(5 - wd) if wd in (2, 3, 4, 5) else (1 - wd) % 7)

MIN_LEG = 1.20   # legs priced below this need ~87%+ to break even, so a 2-3 point model error turns them into losers

def build_slip(results, lo=1.90, hi=2.30, until=None, skip=()):
    c = []
    for e in results:
        if e.get("id") in skip: continue
        if until and e["kickoff"][:10] > until: continue
        for r in e.get("shortlist", []):
            if r.get("ref_odds") and r["ref_odds"] >= r["min_odds"] and r["ref_odds"] >= MIN_LEG and not LB.too_far(r["chance"], r["ref_odds"]):
                c.append(dict(id=e.get("id"), match=e["match"], kickoff=e["kickoff"], name=r["name"], market=r["market"],
                              outcome=r["outcome"], odds=r["ref_odds"], chance=r["chance"]))
    best = None
    def tryit(legs):
        nonlocal best
        if len({l["match"] for l in legs}) < len(legs): return
        o = p = 1.0
        for l in legs: o *= l["odds"]; p *= l["chance"]
        if o < lo or o > hi: return
        if best is None or p > best[1] + 1e-9 or (abs(p - best[1]) < 1e-9 and len(legs) < len(best[0])): best = (legs, p, o)
    n = len(c)
    for i in range(n):
        tryit([c[i]])
        for j in range(i + 1, n):
            tryit([c[i], c[j]])
            for k in range(j + 1, n): tryit([c[i], c[j], c[k]])
    return best

def update_history(prev, results, api, today, now):
    hist = [d for d in (prev or []) if d.get("date") >= (today - datetime.timedelta(days=30)).isoformat()]
    used = {l.get("id") for d in hist if d.get("date") < today.isoformat() for l in d.get("legs", []) if l.get("id")}
    hist = [d for d in hist if not (d.get("date") == today.isoformat() and any(l.get("id") in used for l in d.get("legs", [])))]
    have = {d["date"] for d in hist}
    if results and today.isoformat() not in have:
        b = build_slip(results, until=window_end(today).isoformat(), skip=used)
        if b: hist.append(dict(date=today.isoformat(), skipped=False, odds=round(b[2], 2), chance=round(b[1], 3), legs=b[0]))
        else: hist.append(dict(date=today.isoformat(), skipped=True, legs=[]))
    for d in hist:
        for l in d.get("legs", []):
            if l.get("res") is not None or not l.get("id"): continue
            ko = datetime.datetime.fromisoformat(l["kickoff"].replace("Z", ""))
            if now < ko + datetime.timedelta(hours=2, minutes=30): continue
            m = api.get(f"/matches/{l['id']}") or {}
            if m.get("status") != "FINISHED": continue
            sc = m.get("score") or {}; ft = sc.get("fullTime") or {}; ht = sc.get("halfTime") or {}
            if ft.get("home") is None: continue
            r = settle(l["market"], l["outcome"], ft["home"], ft["away"], ht.get("home"), ht.get("away"))
            if r is not None: l["res"] = r; l["score"] = f"{ft['home']}-{ft['away']}"
    return sorted(hist, key=lambda d: d["date"])

def archive_games(d, keep_days=30):
    """Moves every finished game on the page into d["game_history"] (once per game) so the History page can show past days."""
    gh = {g["id"]: g for g in (d.get("game_history") or []) if g.get("id")}
    for m in d.get("matches") or []:
        f = m.get("final") or {}
        if f.get("status") != "FINISHED" or not m.get("id") or m["id"] in gh: continue
        rows = []
        for s, r in zip(m.get("shortlist") or [], f.get("rows") or []):
            rows.append(dict(name=s["name"], chance=s["chance"], res=r.get("res"), odds=s.get("ref_odds"), risk=s.get("risk"), fc=(s.get("form_check") or {}).get("v")))
        gh[m["id"]] = dict(id=m["id"], match=m["match"], league=m.get("league"), kickoff=m["kickoff"], home=f.get("home"), away=f.get("away"), rows=rows)
    cut = (datetime.date.today() - datetime.timedelta(days=keep_days)).isoformat()
    return sorted([g for g in gh.values() if g["kickoff"][:10] >= cut], key=lambda g: g["kickoff"], reverse=True)

def leaders_list(cfg, api, fixtures, results):
    """The team top of each domestic league table, its next game inside the window, and the model's chance that it wins that game."""
    byid = {r["id"]: r for r in results}; out = []
    for code, comp in cfg["competitions"].items():
        if comp.get("european"): continue
        d = api.get(f"/competitions/{code}/standings") or {}
        tab = next((s.get("table") for s in d.get("standings", []) if s.get("type") == "TOTAL"), None) or []
        if not tab: continue
        top = tab[0]; second = tab[1] if len(tab) > 1 else None; t = top["team"]
        row = dict(league=comp["name"], team=t["name"], points=top.get("points"), played=top.get("playedGames"),
                   gd=top.get("goalDifference"), form=top.get("form"), lead=(top["points"] - second["points"]) if second else None,
                   second=second["team"]["name"] if second else None, game=None)
        nxt = next((f for f in fixtures if f["competition"]["code"] == code and t["id"] in (f["homeTeam"]["id"], f["awayTeam"]["id"])), None)
        e = byid.get(nxt["id"]) if nxt else None
        if nxt and e and e.get("xg"):
            home = nxt["homeTeam"]["id"] == t["id"]
            P = X.price_book(e["xg"][0], e["xg"][1], deep=False).get("FT 1X2", {})
            pr = {o: adj("FT 1X2", P[o][0], comp["key"]) for o in ("H", "D", "A") if o in P}
            if len(pr) == 3:
                tot = sum(pr.values()); pr = {o: v / tot for o, v in pr.items()}      # the three outcomes add up to 100%
                win = pr["H"] if home else pr["A"]; lose = pr["A"] if home else pr["H"]
                row["game"] = dict(id=nxt["id"], match=e["match"], kickoff=e["kickoff"], home=home,
                                   opponent=(nxt["awayTeam"] if home else nxt["homeTeam"])["name"],
                                   win=round(win, 3), draw=round(pr["D"], 3), lose=round(lose, 3), safe=round(1 - lose, 3))
        out.append(row)
    return out

def _games(form):
    out = []
    for res, txt in form or []:
        try: gf, ga = txt.split(" ", 1)[0].split("-"); out.append((int(gf), int(ga)))
        except Exception: pass
    return out

def _tests(market, o):
    """(test for the home side's games, test for the away side's games): would this pick have landed in that game? None = cannot tell."""
    k = market.split(" ", 1)[1] if " " in market else market
    if market.startswith("1H"): return None
    try:
        if k.startswith("OU "):
            x = float(k[3:]); f = (lambda gf, ga: gf + ga > x) if o == "O" else (lambda gf, ga: gf + ga < x); return f, f
        if k == "BTTS":
            f = (lambda gf, ga: gf > 0 and ga > 0) if o == "Y" else (lambda gf, ga: not (gf > 0 and ga > 0)); return f, f
        if k.startswith("TTH "):
            x = float(k[4:]); s = 1 if o == "O" else -1; return (lambda gf, ga: s * (gf - x) > 0), (lambda gf, ga: s * (ga - x) > 0)
        if k.startswith("TTA "):
            x = float(k[4:]); s = 1 if o == "O" else -1; return (lambda gf, ga: s * (ga - x) > 0), (lambda gf, ga: s * (gf - x) > 0)
        if k == "DC":
            if o == "1X": return (lambda gf, ga: gf >= ga), (lambda gf, ga: gf <= ga)
            if o == "X2": return (lambda gf, ga: gf <= ga), (lambda gf, ga: gf >= ga)
            if o == "12": f = lambda gf, ga: gf != ga; return f, f
        if k == "1X2":
            if o == "H": return (lambda gf, ga: gf > ga), (lambda gf, ga: gf < ga)
            if o == "A": return (lambda gf, ga: gf < ga), (lambda gf, ga: gf > ga)
            if o == "D": f = lambda gf, ga: gf == ga; return f, f
        if k.startswith("AH "):
            t = float(k[3:])
            if o == "H": return (lambda gf, ga: gf - ga > -t), (lambda gf, ga: gf - ga < t)
            if o == "A": return (lambda gf, ga: gf - ga < -t), (lambda gf, ga: gf - ga > t)
    except Exception: return None
    return None

def form_check(r, form):
    """How often this pick would have landed in each team's last games, and whether that backs up the model."""
    t = _tests(r["market"], r["outcome"])
    if not t or not form: return None
    hg, ag = _games(form.get("home")), _games(form.get("away"))
    if not hg or not ag: return None
    a = sum(1 for gf, ga in hg if t[0](gf, ga)); b = sum(1 for gf, ga in ag if t[1](gf, ga))
    rate = (a + b) / (len(hg) + len(ag)); c = r["chance"]
    v = "thin" if min(len(hg), len(ag)) < 5 else ("backs" if rate >= c - 0.05 else ("mixed" if rate >= c - 0.20 else "against"))
    return dict(h=a, hn=len(hg), a=b, an=len(ag), v=v)

def game_story(hn, an, xg, form):
    """One or two plain sentences about the game, built only from the numbers on the page."""
    if not xg or not form: return None
    lh, la = xg; tot = lh + la
    hg, ag = _games(form.get("home")), _games(form.get("away"))
    if len(hg) < 5 or len(ag) < 5: return None
    if lh - la >= 0.7: s1 = f"{hn} are clear favourites at home"
    elif la - lh >= 0.5: s1 = f"{an} are favourites even away from home"
    elif abs(lh - la) < 0.25: s1 = "A very even game"
    elif lh > la: s1 = f"{hn} are slight favourites"
    else: s1 = f"{an} are slight favourites"
    if tot >= 3.0: s1 += ", and goals look likely."
    elif tot <= 2.2: s1 += ", in what should be a tight, low-scoring game."
    else: s1 += ", with an average amount of goals expected."
    facts = []                                  # (how notable, sentence)
    for name, g in ((hn, hg), (an, ag)):
        last = g[-5:]; w = sum(1 for gf, ga in last if gf > ga); l = sum(1 for gf, ga in last if gf < ga)
        if w >= 4: facts.append((w, f"{name} have won {w} of their last 5."))
        elif l >= 4: facts.append((l, f"{name} have lost {l} of their last 5."))
        conc = sum(ga for gf, ga in g) / len(g); cs = sum(1 for gf, ga in g if ga == 0); sc = sum(1 for gf, ga in g if gf == 0)
        if conc >= 1.8: facts.append((conc + 1, f"{name} let in {conc:.1f} goals a game."))
        elif cs >= 5: facts.append((cs - 1, f"{name} kept a clean sheet in {cs} of their last {len(g)}."))
        if sc >= 4: facts.append((sc, f"{name} failed to score in {sc} of their last {len(g)}."))
    if facts: s1 += " " + max(facts, key=lambda f: f[0])[1]
    return s1

def risk_of(r, form_games, key):
    """A plain Low / Medium / High label for one shortlist pick, with the reasons."""
    pts, why = 0, []
    c = r["chance"]
    if c < 0.75: pts += 2; why.append("model chance is under 75%")
    elif c < 0.85: pts += 1; why.append("model chance is 75-85%")
    fewest = min(form_games or [0])
    if fewest < 3: pts += 2; why.append("very few recent games for one team")
    elif fewest < 6: pts += 1; why.append("little recent form data for one team")
    ro = r.get("ref_odds")
    if ro and c - 1 / ro / 1.05 > 0.10: pts += 1; why.append("model is well above the bookmaker price")
    if r["market"].startswith("FT AH"): pts += 1; why.append("handicap lines lose to a draw or a one-goal margin")
    fc = r.get("form_check")
    if fc and fc["v"] == "against": pts += 1; why.append("recent games do not back it up")
    return ("Low" if pts == 0 else "Medium" if pts <= 2 else "High"), why

def league_stats(by_code, cfg, today):
    """Season and last-30-days numbers for every league from its finished games."""
    cut = (today - datetime.timedelta(days=30)).isoformat()
    def agg(ms):
        rows = []
        for m in ms:
            hg, ag = goals(m)
            if hg is not None and ag is not None: rows.append((hg, ag))
        n = len(rows)
        if not n: return None
        p = lambda k: round(sum(1 for x in rows if k(x)) / n, 3)
        return dict(n=n, goals=round(sum(h + a for h, a in rows) / n, 2), home=p(lambda x: x[0] > x[1]), draw=p(lambda x: x[0] == x[1]),
                    away=p(lambda x: x[0] < x[1]), o15=p(lambda x: sum(x) >= 2), o25=p(lambda x: sum(x) >= 3), o35=p(lambda x: sum(x) >= 4),
                    btts=p(lambda x: x[0] > 0 and x[1] > 0))
    out = []
    for code, comp in cfg["competitions"].items():
        ms = list((by_code.get(code) or {}).values())
        s = agg(ms)
        if s: out.append(dict(code=code, league=comp["name"], season=s, recent=agg([m for m in ms if m["utcDate"][:10] >= cut])))
    return out

def o15_daily(prev, results, today):
    """Remembers the model's best Over 1.5 game of each day (chosen once, on the day's first run) so its record can be shown."""
    cut = (today - datetime.timedelta(days=30)).isoformat(); day = today.isoformat()
    hist = [x for x in (prev or []) if x.get("date", "") >= cut]
    if not any(x["date"] == day for x in hist):
        best = None
        for e in results:
            if e["kickoff"][:10] != day: continue
            for r in e.get("shortlist") or []:
                if r["market"] == "FT OU 1.5" and r["outcome"] == "O":
                    k = (r["chance"], min(e.get("form_games") or [0]))
                    if best is None or k > best[0]: best = (k, e, r)
        if best:
            _, e, r = best
            hist.append(dict(date=day, id=e["id"], match=e["match"], league=e["league"], chance=r["chance"], odds=r.get("ref_odds"), risk=r.get("risk")))
    return sorted(hist, key=lambda x: x["date"])

def load_manual():
    p = os.path.join(HERE, "data", "manual.json")
    return json.load(open(p)) if os.path.exists(p) else {}

def main():
    mock = "--mock" in sys.argv
    days = int(next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == "--days"), 0)) or None
    cfg = json.load(open(os.path.join(HERE, "fd_config.json"))); days = days or cfg["days_ahead"]
    S = dict(M.DEFAULTS); n = cfg["form_games"]
    if mock:
        from selftest.mock_fd import mock_get
        api = Api("", cfg["base"], mock=mock_get)
    else:
        key = os.environ.get("FOOTBALL_DATA_KEY")
        if not key: sys.exit("Set FOOTBALL_DATA_KEY (free key from football-data.org).")
        api = Api(key, cfg["base"])
    today = datetime.date.today(); end = today + datetime.timedelta(days=days)
    codes = ",".join(cfg["competitions"])
    fx = api.get("/matches", dateFrom=today.isoformat(), dateTo=end.isoformat(), competitions=codes)
    if not fx:                                       # combined call refused: ask each competition on its own
        print("combined fixtures call failed; trying one competition at a time")
        fx = {"matches": []}
        for c in cfg["competitions"]:
            d = api.get(f"/competitions/{c}/matches", dateFrom=today.isoformat(), dateTo=end.isoformat()) or {}
            fx["matches"] += d.get("matches", [])
    fixtures = [m for m in fx.get("matches", []) if m["status"] in ("SCHEDULED", "TIMED") and m["competition"]["code"] in cfg["competitions"]]
    fixtures = sorted(fixtures, key=lambda m: m["utcDate"])[:cfg["max_matches"]]
    need = sorted({m["competition"]["code"] for m in fixtures} | ({"CL"} if any(m["competition"]["code"] != "CL" for m in fixtures) and "CL" in cfg["competitions"] else set()))
    finished = []
    for c in need:                                   # one call per competition: season results
        d = api.get(f"/competitions/{c}/matches", status="FINISHED") or {}
        finished += d.get("matches", [])
    by_code = {}
    for m in finished: by_code.setdefault(m["competition"]["code"], {})[m["id"]] = m
    for c in cfg["competitions"]:                    # leagues with no game coming up still get season numbers
        if c in need: continue
        try:
            for m in (api.get(f"/competitions/{c}/matches", status="FINISHED") or {}).get("matches", []): by_code.setdefault(c, {})[m["id"]] = m
        except Exception as ex: print("league stats skipped for", c, ex)
    seen = set(); uniq = []
    for m in sorted(finished, key=lambda m: m["utcDate"], reverse=True):
        if m["id"] not in seen: seen.add(m["id"]); uniq.append(m)
    manual = load_manual(); results = []
    ncfg = cfg.get("news", {}); fpl = None; apif = {}; akey = os.environ.get("API_FOOTBALL_KEY")
    if mock:
        from selftest.mock_news import FPL_JSON
        fpl = N.fpl_table(FPL_JSON)
    elif ncfg.get("fpl", True) and any(f["competition"]["code"] == "PL" for f in fixtures):
        fpl = N.fetch_fpl()
    season = today.year if today.month >= 7 else today.year - 1
    ocfg = cfg.get("odds", {}); okey = os.environ.get("ODDS_API_KEY"); oevents = {}
    if ocfg.get("enabled") and (okey or mock):
        for code in sorted({f["competition"]["code"] for f in fixtures} & set(ocfg.get("leagues", {}))):
            if mock:
                from selftest.mock_odds import LEAGUE
                oevents[code] = LEAGUE if code == "PL" else None
            else:
                oevents[code] = O.fetch_league(ocfg["leagues"][code], okey, ocfg.get("regions", "eu"), ocfg.get("markets", "h2h,totals,spreads"))
    for f in fixtures:
        comp = cfg["competitions"][f["competition"]["code"]]; key = comp["key"]; eu = comp.get("european")
        h, a = f["homeTeam"], f["awayTeam"]
        (hn, hgf, hga), (hs, hgfs, hgas) = team_stats(uniq, h["id"], n)
        (an, agf, aga), (as_, agfs, agas) = team_stats(uniq, a["id"], n)
        hh = api.get(f"/matches/{f['id']}/head2head", limit=cfg["h2h_limit"]) or {}
        m = dict(comp=key, home=h["name"], away=a["name"], hlg=M.EU if eu else key, alg=M.EU if eu else key,
                 h_nf=hn, h_gff=hgf, h_gaf=hga, h_ns=hs, h_gfs=hgfs, h_gas=hgas,
                 a_nf=an, a_gff=agf, a_gaf=aga, a_ns=as_, a_gfs=agfs, a_gas=agas, **h2h_stats(hh.get("matches"), h["id"]))
        man = manual.get(f"{h['name']}|{a['name']}", {})
        code = f["competition"]["code"]; table = None; src = None
        if code == "PL" and fpl: table, src = fpl, "Fantasy Premier League feed"
        elif akey and not mock and code in ncfg.get("apifootball_ids", {}) and len(apif) < ncfg.get("apifootball_max_calls", 40):
            kk = (code, f["utcDate"][:10])
            if kk not in apif: apif[kk] = N.fetch_apif(akey, ncfg["apifootball_ids"][code], kk[1], season)
            table, src = apif[kk], "API-Football"
        hl_, al_ = N.team_absences(table, h["name"]), N.team_absences(table, a["name"])
        checked = hl_ is not None and al_ is not None
        if checked: m.update(N.inj_inputs("hi", hl_)); m.update(N.inj_inputs("ai", al_))
        m.update(man.get("inj", {}))
        lam = M.lambdas(m, S)
        e = dict(id=f["id"], match=f"{h['name']} v {a['name']}", league=comp["name"], kickoff=f["utcDate"], form_games=[hn, an], form=dict(home=team_form(uniq, h["id"]), away=team_form(uniq, a["id"])),
                 h2h_games=m["h2h_n"], h2h=h2h_list(hh.get("matches"), h["id"], h["name"], a["name"]), injuries_entered=bool(man.get("inj")) or checked, data_ok=bool(lam),
                 news=dict(checked=checked, source=src if checked else None, home=N.summary(hl_), away=N.summary(al_)) if (checked or man.get("inj")) else dict(checked=False),
                 xg=[round(x, 2) for x in lam] if lam else None, shortlist=[], picks=[])
        if lam:
            e["story"] = game_story(h["name"], a["name"], e["xg"], e["form"])
            e["shortlist"] = shortlist(lam, S, cfg["list_min_chance"], key)
            ev = O.find_event(oevents.get(code), h["name"], a["name"]); obook = O.event_book(ev) if ev else {}
            e["odds_checked"] = bool(obook)
            for r in e["shortlist"]:
                v = obook.get(r["market"], {}).get(r["outcome"])
                if v: r["ref_odds"], r["ref_books"] = v
            for r in e["shortlist"]:
                r["form_check"] = form_check(r, e["form"])
                r["risk"], r["risk_why"] = risk_of(r, e["form_games"], key)
            book = man.get("book") or (O.plain(obook) if obook else None)
            e["odds_source"] = "entered by hand" if man.get("book") else ("reference: median of European bookmakers" if obook else None)
            if book:
                try: r = X.scan(lam[0], lam[1], book, S["minP"], S["minE"], S["minO"], S["gap"])
                except Exception as ex: print("scan skipped:", ex); r = []
                e["picks"] = [dict({k: (round(v, 4) if isinstance(v, float) else v) for k, v in x.items()}, name=label(x["market"], x["outcome"])) for x in r if x["status"] == "PICK" and not blocked(x["market"]) and adj(x["market"], x["blended"], key) * x["odds"] - 1 >= S["minE"] and adj(x["market"], x["blended"], key) >= S["minP"]][:8]
        results.append(e)
    os.makedirs(OUT, exist_ok=True)
    now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
    try: prev_d = json.load(open(os.path.join(OUT, "fd_picks.json")))
    except Exception: prev_d = {}
    prev = prev_d.get("slip_history", [])
    try: games = archive_games(prev_d)          # finished games from the old page go into the history before the page is replaced
    except Exception as ex: print("game history skipped:", ex); games = prev_d.get("game_history", [])
    try: hist = update_history(prev, [r for r in results if r["id"] not in LB.long_ids(OUT)], api, today, now)
    except Exception as ex: print("history skipped:", ex); hist = prev
    out = dict(slip_history=hist, generated=datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None).isoformat(timespec="seconds") + "Z",
               source="football-data.org (free tier)", api_calls=api.calls, matches=results,
               note="Injuries and Sportybet prices are not on the free tier: add them in data/manual.json. 'min_odds' is the lowest price at which a shortlisted market is worth taking.")
    out["long_history"] = LB.load_long(OUT)
    try: out["leaders"] = leaders_list(cfg, api, fixtures, results)
    except Exception as ex: print("leaders skipped:", ex); out["leaders"] = prev_d.get("leaders", [])
    out["game_history"] = games
    try: out["o15_daily"] = o15_daily(prev_d.get("o15_daily", []), results, today)
    except Exception as ex: print("over 1.5 record skipped:", ex); out["o15_daily"] = prev_d.get("o15_daily", [])
    try: out["league_stats"] = league_stats(by_code, cfg, today) or prev_d.get("league_stats", [])
    except Exception as ex: print("league stats skipped:", ex); out["league_stats"] = prev_d.get("league_stats", [])
    json.dump(out, open(os.path.join(OUT, "fd_picks.json"), "w"), indent=1)
    print(f"{today}: {len(fixtures)} fixtures, {sum(1 for r in results if r['data_ok'])} priced, calls={api.calls}")
    for r in results:
        print(f"\n{r['match']} ({r['league']}) xG {r['xg']}  form games {r['form_games']} h2h {r['h2h_games']}")
        for s in r["shortlist"][:6]: print(f"   {s['name']:<34} chance {s['chance']:.0%}  take only if odds >= {s['min_odds']}")
        for p in r["picks"][:4]: print(f"   PICK {p['market']} {p['outcome']} @{p['odds']} ({p['blended']:.0%})")

if __name__ == "__main__":
    main()
