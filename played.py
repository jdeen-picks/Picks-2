#!/usr/bin/env python3
"""Final scores for the games on the Today page. After a game has finished, this adds its final score and whether each
shortlisted idea hit to that game's entry in docs/data/fd_picks.json (key "final"). The next 07:00 run replaces the file's games.
Usage: python played.py [--dry] [--mock]"""
import json, os, sys, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, "docs", "data", "fd_picks.json")
MAX_PER_RUN = 14          # football-data free tier allows 10 calls a minute, so keep each run short

def main():
    dry = "--dry" in sys.argv; mock = "--mock" in sys.argv
    d = json.load(open(PATH))
    now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
    todo = []
    for m in d.get("matches", []):
        if m.get("final") or not m.get("id"): continue
        ko = datetime.datetime.fromisoformat(m["kickoff"].replace("Z", ""))
        if now >= ko + datetime.timedelta(hours=1, minutes=55): todo.append(m)      # a game cannot finish sooner than this
    todo = todo[:MAX_PER_RUN]
    import fd_run as F
    if not todo:
        before = len(d.get("game_history") or []); d["game_history"] = F.archive_games(d)
        if len(d["game_history"]) != before and not dry: json.dump(d, open(PATH, "w"), indent=1)
        print("Nothing to check."); return
    cfg = json.load(open(os.path.join(HERE, "fd_config.json")))
    if mock:
        from selftest.mock_fd import mock_get
        api = F.Api("", cfg["base"], mock=mock_get)
    else:
        key = os.environ.get("FOOTBALL_DATA_KEY")
        if not key: sys.exit("Set FOOTBALL_DATA_KEY.")
        api = F.Api(key, cfg["base"])
    changed = 0
    for m in todo:
        r = api.get(f"/matches/{m['id']}") or {}
        st = r.get("status")
        if st in ("POSTPONED", "CANCELLED", "SUSPENDED"):
            m["final"] = dict(status=st); changed += 1; continue
        if st != "FINISHED": continue
        sc = r.get("score") or {}; ft = sc.get("fullTime") or {}; ht = sc.get("halfTime") or {}
        if ft.get("home") is None: continue
        rows = []
        for s in m.get("shortlist", []):
            try: res = F.settle(s["market"], s["outcome"], ft["home"], ft["away"], ht.get("home"), ht.get("away"))
            except Exception: res = None
            rows.append(dict(name=s["name"], res=res))
        m["final"] = dict(status="FINISHED", home=ft["home"], away=ft["away"], rows=rows); changed += 1
        print(m["match"], f"{ft['home']}-{ft['away']}", f"{sum(1 for x in rows if x['res'] == 1)}/{len(rows)} ideas hit")
    print(f"Updated {changed} of {len(todo)} games checked.")
    d["game_history"] = F.archive_games(d)
    if not dry: json.dump(d, open(PATH, "w"), indent=1)

if __name__ == "__main__":
    main()
