#!/usr/bin/env python3
"""Sends today's slip to Telegram. Needs secrets TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID. Run with --dry to just print."""
import json, os, sys, datetime, urllib.request, urllib.parse

SITE = "https://jdeen-picks.github.io/Picks-2/"

def window_start(iso):
    d = datetime.date.fromisoformat(iso); wd = d.weekday()
    return (d - datetime.timedelta(days=(wd - 2) if wd in (2, 3, 4, 5) else (wd + 1) % 7)).isoformat()

def message(d, today):
    day = next((x for x in d.get("slip_history", []) if x.get("date") == today), None)
    n = len(d.get("matches", []))
    L = [f"Daily Match Picks, {today}"]
    if not n:
        L.append("No games were loaded today, so there is no slip. Check the Actions log if this keeps happening.")
    elif not day or day.get("skipped") or not day.get("legs"):
        L.append("No slip passed the rules today. Skip this one and keep your money.")
    else:
        earlier = [x for x in d.get("slip_history", []) if x.get("date") < today and not x.get("skipped") and x.get("legs")
                   and window_start(x["date"]) == window_start(today)]
        if earlier: L.append(f"Note: your slip for this window is already the one from {earlier[0]['date']}. Today's slip below is an extra and will not be counted.")
        L.append(f"Model slip at {day['odds']:.2f} (chance about {round(day['chance'] * 100)}%):")
        for g in day["legs"]:
            ko = g["kickoff"][11:16]
            L.append(f"- {g['match']}: {g['name']} @ {g['odds']:.2f} (kickoff {ko})")
        L.append(f"10 cedis would return about {10 * day['odds']:.0f}.")
        L.append("Before betting: confirm the price on your bookmaker, check team news and line-ups, and stake 10 to 15 cedis only.")
    L.append(f"{n} games on the page: {SITE}")
    return "\n".join(L)

def main():
    d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "docs", "data", "fd_picks.json")))
    text = message(d, datetime.datetime.now(datetime.timezone.utc).date().isoformat())
    if "--dry" in sys.argv: print(text); return
    tok, chat = os.environ.get("TELEGRAM_BOT_TOKEN"), os.environ.get("TELEGRAM_CHAT_ID")
    if not tok or not chat: print("Telegram secrets not set, skipping."); return
    data = urllib.parse.urlencode({"chat_id": chat.strip(), "text": text, "disable_web_page_preview": "true"}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{tok.strip()}/sendMessage", data=data), timeout=30) as r:
            print("Telegram sent:", r.status)
    except urllib.error.HTTPError as e:
        print("Telegram error", e.code, e.read().decode()[:200])
    except Exception as e:
        print("Telegram failed:", type(e).__name__)

if __name__ == "__main__":
    main()
