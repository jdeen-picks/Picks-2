"""Keeps the picks data in Supabase so only signed-in users can read it.

  python sb_sync.py pull   copy the saved data from Supabase into docs/data/fd_picks.json
  python sb_sync.py push   copy docs/data/fd_picks.json up to Supabase

Needs two environment variables (set as GitHub secrets, never written in code):
  SUPABASE_URL          e.g. https://xxxx.supabase.co
  SUPABASE_SECRET_KEY   the project's secret key
"""
import json, os, sys, hashlib, datetime, urllib.request, urllib.error

URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
KEY = os.environ.get("SUPABASE_SECRET_KEY", "")
PATH = os.environ.get("PICKS_FILE", "docs/data/fd_picks.json")
MARK = PATH + ".sha"                  # remembers what was pulled, so unchanged data is not uploaded again


def digest():
    return hashlib.sha256(open(PATH, "rb").read()).hexdigest()


def call(method, path, body=None, extra=None):
    if not URL or not KEY:
        sys.exit("SUPABASE_URL and SUPABASE_SECRET_KEY must be set as GitHub secrets.")
    h = {"apikey": KEY, "Content-Type": "application/json"}
    if KEY.startswith("eyJ"):            # old-style key is a JWT and also goes in Authorization
        h["Authorization"] = "Bearer " + KEY
    h.update(extra or {})
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(URL + path, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        sys.exit("Supabase said %s: %s" % (e.code, e.read().decode()[:300]))
    except Exception as e:
        sys.exit("Could not reach Supabase: %s" % e)


def settled(x):
    legs = x.get("legs")
    return bool(legs) and all(l.get("res") in (0, 1) for l in legs)


def public_copy(d):
    """Only finished slips and long bets, so no pending pick is ever public."""
    slips = [x for x in (d.get("slip_history") or []) if x.get("skipped") or settled(x)]
    ll = d.get("long_history")
    longs = [x for x in ll if x.get("skipped") or settled(x)] if isinstance(ll, list) else []
    return {"generated": d.get("generated"), "matches": [], "slip_history": slips, "long_history": longs}


def pull():
    rows = call("GET", "/rest/v1/picks?id=eq.current&select=data")
    if not rows:
        print("No saved data in Supabase yet, keeping the local file.")
        return
    os.makedirs(os.path.dirname(PATH) or ".", exist_ok=True)
    json.dump(rows[0]["data"], open(PATH, "w"), indent=1)
    open(MARK, "w").write(digest())
    print("Pulled data from Supabase.")


def push():
    d = json.load(open(PATH))
    if not isinstance(d, dict) or "slip_history" not in d:
        sys.exit("The data file looks wrong, not uploading it.")
    if os.path.exists(MARK) and open(MARK).read().strip() == digest():
        print("No changes, nothing to upload.")
        return
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    rows = [{"id": "current", "data": d, "updated_at": now},
            {"id": "public", "data": public_copy(d), "updated_at": now}]
    call("POST", "/rest/v1/picks?on_conflict=id", rows,
         {"Prefer": "resolution=merge-duplicates,return=minimal"})
    print("Pushed data to Supabase (%d matches, %d public slips)." % (len(d.get("matches") or []), len(rows[1]["data"]["slip_history"])))


if __name__ == "__main__":
    {"pull": pull, "push": push}.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: sys.exit(__doc__))()
