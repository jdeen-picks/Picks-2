#!/usr/bin/env python3
"""Weekly long bet: one slip per week (Monday to Sunday) with total odds between 10 and 20 and at most 6 legs.
Games already used in the 2.0 slips are left out, and later 2.0 slips leave out the long bet's games.
Usage:  python longbet.py            builds this week's slip (morning run), settles legs, sends Telegram when decided
        python longbet.py summary    Monday summary of last week (long bet and 2.0 slips)
        add --dry to print without saving or sending, --mock to use the test data."""
import json, os, sys, datetime, urllib.request, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, "docs", "data", "fd_picks.json")
SITE = "https://jdeen-picks.github.io/Picks-2/"
LO, HI, MAXLEGS = 10.0, 20.0, 6
FIVE_LO, FIVE_HI, FIVE_LEGS, FIVE_MINLEG = 4.5, 6.0, 5, 1.25
FIVE_GAPS = (0.16, 0.22, 0.28)   # fallback: a weekly slip of about 5 odds when no 10-20 mix passes

GAP, GAP_LONG, MARGIN = 0.15, 0.16, 1.05
MIN_LEG_LONG = 1.40   # a 10-20 odds slip of at most 6 legs needs mid-priced legs; very short prices only dilute it

def too_far(chance, odds, gap=GAP):
    """True when the model's chance is more than `gap` above what the bookmaker price implies (price with ~5% margin removed).
    Such a big disagreement is more often the model's mistake than a bargain, so the leg is left out."""
    return chance - 1 / odds / MARGIN > gap

def week_start(d): return d - datetime.timedelta(days=d.weekday())

def load_long(out_dir):
    """The saved long bets, so the daily run can write them back unchanged."""
    try: return json.load(open(os.path.join(out_dir, "fd_picks.json"))).get("long_history", [])
    except Exception: return []

def long_ids(out_dir):
    """Game ids used by long bets that are still open or recent. fd_run uses this to keep them out of the 2.0 slips."""
    try: d = json.load(open(os.path.join(out_dir, "fd_picks.json")))
    except Exception: return set()
    return {l.get("id") for x in d.get("long_history", []) for l in x.get("legs", []) if l.get("id")}

def candidates(matches, skip, until, after, minleg=None, gap=None):
    gap = GAP_LONG if gap is None else gap
    minleg = MIN_LEG_LONG if minleg is None else minleg
    c = []
    for e in matches:
        if e.get("id") in skip: continue
        if e["kickoff"][:10] > until or e["kickoff"] <= after: continue
        rows = []
        for r in e.get("shortlist", []):
            if r.get("ref_odds") and r["ref_odds"] >= r["min_odds"] and r["ref_odds"] >= minleg and not too_far(r["chance"], r["ref_odds"], gap):
                rows.append(dict(id=e.get("id"), match=e["match"], kickoff=e["kickoff"], name=r["name"], market=r["market"],
                                 outcome=r["outcome"], odds=r["ref_odds"], chance=r["chance"]))
        rows.sort(key=lambda x: -x["chance"])
        pick = rows[:2]                                              # the two safest ideas for this game ...
        pick += [r for r in rows if r["odds"] >= 1.65 and r not in pick][:2]   # ... plus two with a bigger price, or 10+ odds is out of reach
        c += pick
    return c

def build_long(matches, skip=(), until=None, after="", lo=LO, hi=HI, maxlegs=MAXLEGS, minleg=None, gap=None):
    """Mix of up to `maxlegs` legs from different games, total odds between lo and hi, with the best model chance."""
    c = sorted(candidates(matches, set(skip), until or "9999-12-31", after, minleg, gap), key=lambda x: -x["odds"])
    n = len(c); best = [None]
    def go(i, legs, o, p, used):
        if lo <= o <= hi and legs:
            b = best[0]
            if b is None or p > b[1] + 1e-9 or (abs(p - b[1]) < 1e-9 and len(legs) < len(b[0])): best[0] = (list(legs), p, o)
        if len(legs) >= maxlegs or o > hi: return
        left = maxlegs - len(legs)
        for j in range(i, n):
            l = c[j]
            if o * (l["odds"] ** left) < lo: break              # sorted by odds: even the best remaining legs cannot reach lo
            if l["match"] in used or o * l["odds"] > hi: continue
            if best[0] and p * l["chance"] < best[0][1] - 1e-9: continue   # chance only falls as legs are added
            legs.append(l); used.add(l["match"])
            go(j + 1, legs, o * l["odds"], p * l["chance"], used)
            legs.pop(); used.discard(l["match"])
    go(0, [], 1.0, 1.0, set())
    return best[0]

def decided(x):
    legs = x.get("legs") or []
    if x.get("skipped") or not legs: return None
    if any(l.get("res") == 0 for l in legs): return "lost"
    if all(l.get("res") == 1 for l in legs): return "won"
    return None

def send(text):
    tok, chat = os.environ.get("TELEGRAM_BOT_TOKEN"), os.environ.get("TELEGRAM_CHAT_ID")
    if not tok or not chat: print("Telegram secrets not set, skipping."); return False
    data = urllib.parse.urlencode({"chat_id": chat.strip(), "text": text, "disable_web_page_preview": "true"}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{tok.strip()}/sendMessage", data=data), timeout=30) as r:
            return r.status == 200
    except Exception as e:
        print("Telegram failed:", type(e).__name__); return False

def build_if_needed(d, today, now):
    hist = d.setdefault("long_history", [])
    ws = week_start(today).isoformat()
    cur = next((x for x in hist if x.get("week") == ws), None)
    if cur and not cur.get("skipped") and cur.get("kind") != "five": return False      # this week already has its 10-20 slip
    if cur and cur.get("kind") == "five" and any(l.get("res") is not None for l in cur.get("legs", [])): return False  # the 5-odds slip has started, keep it
    if str(d.get("generated", ""))[:10] != today.isoformat(): print("Shortlist is not from today, not building."); return False
    skip = {l.get("id") for x in d.get("slip_history", []) for l in x.get("legs", []) if l.get("id")}
    skip |= {l.get("id") for x in hist if x is not cur for l in x.get("legs", []) if l.get("id")}
    until = (week_start(today) + datetime.timedelta(days=6)).isoformat()
    after = now.isoformat(timespec="seconds")
    b = build_long(d.get("matches", []), skip, until, after)
    kind = "long"; gap_used = GAP_LONG
    if not b:
        if cur and cur.get("kind") == "five": return False                 # keep the 5-odds slip already built
        kind = "five"
        for g in FIVE_GAPS:                                                # loosen the model-vs-market gap step by step, only as far as needed
            b = build_long(d.get("matches", []), skip, until, after, lo=FIVE_LO, hi=FIVE_HI, maxlegs=FIVE_LEGS, minleg=FIVE_MINLEG, gap=g)
            if b: gap_used = g; break
    if not b:
        ms = d.get("matches", [])
        left = [e for e in ms if e.get("id") not in skip and after < e["kickoff"] <= until + "T99"]
        cand = candidates(ms, set(skip), until, after)
        top = sorted({c["match"]: c["odds"] for c in sorted(cand, key=lambda x: x["odds"])}.values(), reverse=True)[:6]
        mx = 1.0
        for o in top: mx *= o
        print(f"Why nothing: {len(ms)} games on the page, {len(left)} still to play this week and not used by your slips, "
              f"{len(cand)} usable legs from {len({c['match'] for c in cand})} games; the best 6 prices multiply to {mx:.1f} (need 10+).")
    entry = dict(week=ws, date=today.isoformat(), skipped=False, kind=kind, gap=gap_used, odds=round(b[2], 2), chance=round(b[1], 4), legs=b[0]) if b else \
            dict(week=ws, date=today.isoformat(), skipped=True, legs=[])
    if cur: hist.remove(cur)
    hist.append(entry); hist.sort(key=lambda x: x["week"]); del hist[:-10]
    print("Built weekly slip:", f"{entry['odds']} at {entry['chance']:.1%}, {len(entry['legs'])} legs ({'about 5 odds fallback' if kind == 'five' else 'long bet'})" if b else "nothing passed this week so far")
    return True

def settle_legs(d, now, api):
    import fd_run as F
    changed = False
    for x in d.get("long_history", []):
        for l in x.get("legs", []):
            if l.get("res") is not None or not l.get("id"): continue
            ko = datetime.datetime.fromisoformat(l["kickoff"].replace("Z", ""))
            if now < ko + datetime.timedelta(hours=2, minutes=30): continue
            m = api.get(f"/matches/{l['id']}") or {}
            if m.get("status") != "FINISHED": continue
            sc = m.get("score") or {}; ft = sc.get("fullTime") or {}; ht = sc.get("halfTime") or {}
            if ft.get("home") is None: continue
            r = F.settle(l["market"], l["outcome"], ft["home"], ft["away"], ht.get("home"), ht.get("away"))
            if r is not None: l["res"] = r; l["score"] = f"{ft['home']}-{ft['away']}"; changed = True
    return changed

def text(x, state):
    n = len(x["legs"]); won = sum(1 for l in x["legs"] if l.get("res") == 1)
    nm = "weekly 5-odds slip" if x.get("kind") == "five" else "weekly long bet"
    head = f"Your {nm} ({x['week']}) WON at {x['odds']:.2f}. 5 cedis would return about {5 * x['odds']:.0f}." if state == "won" else \
           f"Your {nm} ({x['week']}) lost: a leg did not come in ({won} of {n} legs won so far)."
    L = [head]
    for g in x["legs"]:
        r = {1: "won", 0: "LOST", None: "still to play"}[g.get("res")]
        L.append(f"- {g['match']}: {g['name']}: {r}" + (f" (score {g['score']})" if g.get("score") else ""))
    L.append("Details: " + SITE)
    return "\n".join(L)

def summary(d, today):
    ws = week_start(today) - datetime.timedelta(days=7)            # last Monday..Sunday
    we = ws + datetime.timedelta(days=6)
    L = [f"Weekly summary: {ws.isoformat()} to {we.isoformat()}"]
    lb = next((x for x in d.get("long_history", []) if x.get("week") == ws.isoformat()), None)
    if not lb or lb.get("skipped") or not lb.get("legs"): L.append("Long bet: none passed last week.")
    else:
        st = decided(lb); n = len(lb["legs"]); w = sum(1 for l in lb["legs"] if l.get("res") == 1)
        L.append(f"Long bet at {lb['odds']:.2f} ({n} legs, model chance {round(lb['chance'] * 100)}%): " + ({"won": "WON", "lost": f"lost ({w} of {n} legs won)"}.get(st, f"still waiting ({w} of {n} legs won)")) + ".")
    won = lost = wait = skip = 0
    for x in d.get("slip_history", []):
        if not (ws.isoformat() <= x.get("date", "") <= we.isoformat()): continue
        legs = x.get("legs") or []
        if x.get("skipped") or not legs: skip += 1; continue
        if any(l.get("res") == 0 for l in legs): lost += 1
        elif all(l.get("res") == 1 for l in legs): won += 1
        else: wait += 1
    L.append(f"2.0 slips: {won} won, {lost} lost, {wait} waiting, {skip} skipped.")
    L.append("Scorecard: " + SITE + "scorecard.html")
    return "\n".join(L)

def main():
    dry = "--dry" in sys.argv; mock = "--mock" in sys.argv
    d = json.load(open(PATH)); today = datetime.datetime.now(datetime.timezone.utc).date()
    now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
    if "summary" in sys.argv:
        t = summary(d, today); print(t)
        if not dry: send(t)
        return
    changed = False
    changed |= build_if_needed(d, today, now)       # any run can build it (a late or manual run too); it only builds from a shortlist made today
    hist = d.get("long_history", [])
    def due(l):
        return l.get("res") is None and l.get("id") and now >= datetime.datetime.fromisoformat(l["kickoff"].replace("Z", "")) + datetime.timedelta(hours=2, minutes=30)
    if any(due(l) for x in hist for l in x.get("legs", [])):
        import fd_run as F
        cfg = json.load(open(os.path.join(HERE, "fd_config.json")))
        if mock:
            from selftest.mock_fd import mock_get
            api = F.Api("", cfg["base"], mock=mock_get)
        else:
            key = os.environ.get("FOOTBALL_DATA_KEY")
            if not key: sys.exit("Set FOOTBALL_DATA_KEY.")
            api = F.Api(key, cfg["base"])
        changed |= settle_legs(d, now, api)
    recent = (today - datetime.timedelta(days=10)).isoformat()
    for x in hist:
        st = decided(x)
        if st and not x.get("notified") and x["week"] >= recent:
            msg = text(x, st); print(msg)
            if not dry and send(msg): x["notified"] = True; changed = True
    if changed and not dry: json.dump(d, open(PATH, "w"), indent=1)

if __name__ == "__main__":
    main()
