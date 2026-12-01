#!/usr/bin/env python3
"""Checks finished games for the saved slips, marks legs won/lost, and sends a Telegram alert once a slip is decided.
Also keeps ONE slip per window (Wed-Sat, Sun-Tue). Cheap: it only calls football-data.org for legs that are not settled yet.
Usage: python settle.py [--mock] [--dry]"""
import json, os, sys, datetime, urllib.request, urllib.parse
import fd_run as F

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, "docs", "data", "fd_picks.json")

def send(text):
    tok, chat = os.environ.get("TELEGRAM_BOT_TOKEN"), os.environ.get("TELEGRAM_CHAT_ID")
    if not tok or not chat: print("Telegram secrets not set, skipping."); return False
    data = urllib.parse.urlencode({"chat_id": chat.strip(), "text": text, "disable_web_page_preview": "true"}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{tok.strip()}/sendMessage", data=data), timeout=30) as r:
            return r.status == 200
    except Exception as e:
        print("Telegram failed:", type(e).__name__); return False

def window_start(iso):
    """Your two windows: Wednesday to Saturday, and Sunday to Tuesday. Returns the first day of the window."""
    d = datetime.date.fromisoformat(iso); wd = d.weekday()          # Monday = 0
    start = d - datetime.timedelta(days=(wd - 2) if wd in (2, 3, 4, 5) else (wd + 1) % 7)
    return start.isoformat()

def prune(hist):
    """One slip per window: keeps the FIRST slip that passed in each window and drops the later daily extras.
    A window where nothing ever passed keeps one 'skipped' entry."""
    keep, byw = [], {}
    for x in sorted(hist, key=lambda x: x["date"]):
        byw.setdefault(window_start(x["date"]), []).append(x)
    for w, days in byw.items():
        real = [x for x in days if not x.get("skipped") and x.get("legs")]
        keep.append(real[0] if real else days[-1])
    return sorted(keep, key=lambda x: x["date"])

def decided(day):
    legs = day.get("legs") or []
    if day.get("skipped") or not legs: return None
    if any(l.get("res") == 0 for l in legs): return "lost"
    if all(l.get("res") == 1 for l in legs): return "won"
    return None

def text(day, state):
    head = f"Your slip for {day['date']} WON at {day['odds']:.2f}. 10 cedis would return about {10 * day['odds']:.0f}." if state == "won" else \
           f"Your slip for {day['date']} lost. A leg did not come in."
    L = [head]
    for g in day["legs"]:
        r = {1: "won", 0: "LOST", None: "still to play"}[g.get("res")]
        L.append(f"- {g['match']}: {g['name']}: {r}" + (f" (score {g['score']})" if g.get("score") else ""))
    L.append("Full record: https://jdeen-picks.github.io/Picks-2/results.html")
    return "\n".join(L)

def main():
    mock = "--mock" in sys.argv; dry = "--dry" in sys.argv
    d = json.load(open(PATH)); hist = d.get("slip_history", [])
    pruned = prune(hist)
    if len(pruned) != len(hist):
        hist = pruned; d["slip_history"] = pruned
        if not dry: json.dump(d, open(PATH, "w"), indent=1)
    recent = (datetime.date.today() - datetime.timedelta(days=2)).isoformat()
    todo = any(l.get("res") is None and l.get("id") for x in hist for l in x.get("legs", []))
    owed = any(decided(x) and not x.get("notified") and x["date"] >= recent for x in hist)
    if not todo and not owed:
        print("Nothing to settle or send."); return
    cfg = json.load(open(os.path.join(HERE, "fd_config.json")))
    if mock:
        from selftest.mock_fd import mock_get
        api = F.Api("", cfg["base"], mock=mock_get)
    else:
        key = os.environ.get("FOOTBALL_DATA_KEY")
        if not key: sys.exit("Set FOOTBALL_DATA_KEY.")
        api = F.Api(key, cfg["base"])
    now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
    new = F.update_history(hist, [], api, now.date(), now)
    for day in new:
        st = decided(day)
        if st and not day.get("notified") and day["date"] >= recent:
            msg = text(day, st); print(msg)
            if not dry and send(msg): day["notified"] = True
    d["slip_history"] = new
    if not dry: json.dump(d, open(PATH, "w"), indent=1)

if __name__ == "__main__":
    main()
