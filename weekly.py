#!/usr/bin/env python3
"""Sunday summary to Telegram: the model's slips for the last 7 days. Usage: python weekly.py [--dry]"""
import json, os, sys, datetime, urllib.request, urllib.parse

PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "docs", "data", "fd_picks.json")

def summary(hist, today):
    cut = (today - datetime.timedelta(days=7)).isoformat()
    days = [x for x in hist if x.get("date", "") > cut]
    won = lost = wait = skip = 0; net = 0.0; lw = ln = 0; fam = {}
    for x in days:
        legs = x.get("legs") or []
        if x.get("skipped") or not legs: skip += 1; continue
        for g in legs:
            if g.get("res") in (0, 1): ln += 1; lw += g["res"]
        if any(g.get("res") == 0 for g in legs): lost += 1; net -= 10
        elif all(g.get("res") == 1 for g in legs): won += 1; net += 10 * (x["odds"] - 1)
        else: wait += 1
    L = [f"Weekly summary, {today.isoformat()}"]
    if not days:
        L.append("No slips were recorded this week.")
    else:
        L.append(f"Slips: {won} won, {lost} lost, {wait} waiting, {skip} skipped (nothing passed).")
        if ln: L.append(f"Legs: {lw} of {ln} won ({round(100 * lw / ln)}%).")
        L.append(f"At 10 cedis a slip: {'+' if net >= 0 else ''}{net:.0f} cedis.")
        if won + lost < 5: L.append("Too few slips to judge the model yet. Keep stakes at 10 to 15 cedis.")
    L.append("Details: https://jdeen-picks.github.io/Picks-2/scorecard.html")
    return "\n".join(L)

def main():
    d = json.load(open(PATH))
    text = summary(d.get("slip_history", []), datetime.datetime.now(datetime.timezone.utc).date())
    print(text)
    if "--dry" in sys.argv: return
    tok, chat = os.environ.get("TELEGRAM_BOT_TOKEN"), os.environ.get("TELEGRAM_CHAT_ID")
    if not tok or not chat: print("Telegram secrets not set, skipping."); return
    data = urllib.parse.urlencode({"chat_id": chat.strip(), "text": text, "disable_web_page_preview": "true"}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{tok.strip()}/sendMessage", data=data), timeout=30) as r:
            print("Telegram sent:", r.status)
    except Exception as e:
        print("Telegram failed:", type(e).__name__)

if __name__ == "__main__":
    main()
