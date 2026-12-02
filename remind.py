#!/usr/bin/env python3
"""Telegram reminder before kickoff for your window slip."""
import json, os, sys, datetime
from settle import PATH, send, window_start

def main():
    dry = "--dry" in sys.argv
    now = datetime.datetime.utcnow()
    if "--now" in sys.argv: now = datetime.datetime.fromisoformat(sys.argv[sys.argv.index("--now") + 1])
    d = json.load(open(PATH)); hist = d.get("slip_history", [])
    ws = window_start(now.date().isoformat())
    real = sorted([x for x in hist if window_start(x["date"]) == ws and not x.get("skipped") and x.get("legs")], key=lambda x: x["date"])
    if not real: print("No slip in this window."); return
    day = real[0]; done = set(day.get("reminded", [])); soon = []
    for l in day["legs"]:
        if l.get("res") is not None or not l.get("id") or l["id"] in done: continue
        ko = datetime.datetime.fromisoformat(l["kickoff"].replace("Z", ""))
        if datetime.timedelta(0) < ko - now <= datetime.timedelta(minutes=100): soon.append((ko, l))
    if not soon: print("Nothing to remind."); return
    soon.sort(key=lambda t: t[0])
    L = ["Heads up: games from your slip start soon."]
    for ko, g in soon: L.append(f"- {g['match']} (kickoff {ko.strftime('%H:%M')}): {g['name']} @ {g['odds']:.2f}")
    L.append("Now check line-ups and team news, and confirm the price on your bookmaker. If a key player is out, skip the slip. Stake 10 to 15 cedis only.")
    L.append(f"Slip: {day['odds']:.2f} total, from {day['date']}.")
    msg = "\n".join(L); print(msg)
    if dry: return
    if send(msg):
        day["reminded"] = sorted(done | {g["id"] for _, g in soon})
        json.dump(d, open(PATH, "w"), indent=1)

if __name__ == "__main__": main()
