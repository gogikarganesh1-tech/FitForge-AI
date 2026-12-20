"""FitForge single-user local edition. Start with python app.py."""

import json
import math
import sqlite3
from contextlib import closing
from datetime import date
from pathlib import Path

from flask import Flask, abort, request, send_from_directory

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "dist"
app = Flask(__name__, static_folder=None)
app.config.update(
    DATABASE=ROOT / "instance" / "fitforge.db",
    MAX_CONTENT_LENGTH=4 * 1024 * 1024,
    TRUSTED_HOSTS=["localhost", "127.0.0.1", "[::1]"],
)


def number(x, low=0, high=20000):
    return type(x) in (int, float) and low <= x <= high and math.isfinite(x)


def valid_journal(data):
    """Validate IDs, dates, labels and numeric ranges before storing a snapshot."""
    try:
        if (
            not isinstance(data, dict)
            or type(data["version"]) is not int
            or data["version"] != 1
        ):
            return False
        p = data["profile"]
        if not isinstance(p["name"], str) or not 1 <= len(p["name"].strip()) <= 32:
            return False
        if not isinstance(p["goal"], str) or p["diet"] not in (
            "All foods",
            "Vegetarian",
            "Vegetarian + eggs",
        ):
            return False
        if type(p.get("setup", False)) is not bool:
            return False
        if "layout" in p:
            layout = p["layout"]
            if (
                not isinstance(layout, list)
                or not 1 <= len(layout) <= 5
                or any(
                    key not in ("workout", "steps", "nutrition", "meals", "weight")
                    for key in layout
                )
                or len(set(layout)) != len(layout)
            ):
                return False
        for field in ("kcal", "water", "protein", "carbs", "fat"):
            if not number(p[field], 1):
                return False
        if not number(p["budget"]) or not number(data.get("dayLimit", 200)):
            return False
        if len(p["prices"]) not in (27, 160, 180) or not all(
            number(v) for v in p["prices"]
        ):
            return False
        if any(p[k] != "" and not number(p[k]) for k in ["age", "height"]):
            return False
        if p["goal"] not in (
            "Build muscle",
            "Maintain weight",
            "Improve fitness",
            "Lose fat",
        ):
            return False
        if p.get("activity", "Moderate") not in (
            "Light",
            "Moderate",
            "Active",
            "Very active",
        ):
            return False
        if p["age"] != "" and not number(p["age"], 1, 120):
            return False
        if p["height"] != "" and not number(p["height"], 60, 260):
            return False
        if not all(
            number(p[k], 1, v)
            for k, v in dict(water=15000, protein=1000, carbs=2000, fat=1000).items()
        ):
            return False
        if (
            not isinstance(p["prices"], list)
            or any(not number(cost, 0, 5000) for cost in p["prices"])
            or p["budget"] > 5000
        ):
            return False
        if not isinstance(data.get("exclude", []), list) or any(
            type(i) != int or i not in range(180) for i in data.get("exclude", [])
        ):
            return False
        for key, day in data["days"].items():
            if key < "2000-01-01" or date.fromisoformat(key).isoformat() != key:
                return False
            if (
                type(day.get("steps", 0)) is not int
                or not 0 <= day.get("steps", 0) <= 200000
            ):
                return False
            if not number(day["water"]):
                return False
            if type(day["routine"]) is not int or not 0 <= day["routine"] < 5:
                return False
            if type(day.get("finished", False)) is not bool:
                return False
            if day.get("weight") is not None and not number(day["weight"], 1, 500):
                return False
            if day.get("duration") is not None and not number(
                day["duration"], 0, 10**15
            ):
                return False
            if day.get("run") is not None and not isinstance(day["run"], dict):
                return False
            size = (6, 5, 5, 4, 4)[day["routine"]]
            if day.get("plan") is not None:
                plan = day["plan"]
                if not isinstance(plan, list) or not 1 <= len(plan) <= 12:
                    return False
                for row in plan:
                    if (
                        not isinstance(row, list)
                        or len(row) != 3
                        or any(type(x) is not int for x in row)
                        or not 0 <= row[0] < 24
                        or not 1 <= row[1] <= 10
                        or not 1 <= row[2] <= 999
                    ):
                        return False
                size = len(plan)
            run = day.get("run") or {}
            for sets in (day.get("completedSets") or [], run.get("sets", [])):
                if not isinstance(sets, list) or len(sets) > size:
                    return False
                if any(
                    not isinstance(row, list)
                    or len(row) > 10
                    or any(x is not None and not number(x, 1, 999) for x in row)
                    for row in sets
                ):
                    return False
            if day.get("run") is not None:
                if day.get("finished") or not number(run.get("rest", 0), 0, 10**15):
                    return False
                if any(type(x) != int or not 0 <= x < size for x in run["done"]):
                    return False
                run = day["run"]
                if not (
                    isinstance(run["done"], list)
                    and number(run["elapsed"], 0, 10**15)
                    and (run["start"] is None or number(run["start"], 1, 10**15))
                ):
                    return False
            if not isinstance(day["meals"], list):
                return False
            for row in day["meals"]:
                item, qty, group, *extra = row
                if (
                    not isinstance(row, list)
                    or type(item) is not int
                    or type(group) is not int
                    or group not in range(4)
                    or not number(qty, 0.00001, 30)
                ):
                    return False
                if item == -1:
                    (food,) = extra
                    if not (
                        isinstance(food, list)
                        and len(food) == 6
                        and food[0].strip()
                        and len(food[0]) <= 60
                        and len(food[1]) <= 60
                        and food[1].strip()
                        and isinstance(food[0], str)
                        and isinstance(food[1], str)
                        and all(number(n, 0, 5000) for n in food[2:])
                    ):
                        return False
                elif extra or item not in range(180):
                    return False
        return True
    except (KeyError, TypeError, ValueError, AttributeError, IndexError):
        return False


@app.after_request
def headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    if request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.route("/api/journal", methods=["GET", "PUT"])
def journal():
    path = Path(app.config["DATABASE"])
    path.parent.mkdir(exist_ok=True)
    with closing(sqlite3.connect(path)) as db, db:
        db.execute(
            "CREATE TABLE IF NOT EXISTS journal (id INTEGER PRIMARY KEY, "
            "revision INTEGER NOT NULL, payload TEXT)"
        )
        db.execute("INSERT OR IGNORE INTO journal VALUES (1, 0, NULL)")
        revision, raw = db.execute(
            "SELECT revision, payload FROM journal WHERE id=1"
        ).fetchone()
        if request.method != "PUT":
            return {"revision": revision, "journal": json.loads(raw) if raw else None}
        if request.headers.get(
            "Origin", request.host_url.rstrip("/")
        ) != request.host_url.rstrip("/"):
            abort(403)
        if request.headers.get("If-Match") != str(revision):
            return {"error": "Another tab saved first. Reload the page."}, 409
        data = request.get_json()
        try:
            payload = json.dumps(data, allow_nan=False)
        except (ValueError, TypeError, RecursionError):
            abort(400)
        if not valid_journal(data):
            return {"error": "Invalid journal"}, 400
        db.execute(
            "UPDATE journal SET revision=revision+1, payload=? WHERE id=1", (payload,)
        )
        return {"revision": revision + 1}


@app.get("/")
@app.get("/index.html")
def index():
    return (
        (WEB / "index.html")
        .read_text(encoding="utf-8")
        .replace("<head>", "<head><script>window.FITFORGE_SQLITE=true</script>", 1)
    )


@app.get("/<path:asset>")
def static_asset(asset):
    return send_from_directory(WEB, asset)


if __name__ == "__main__":
    import sys

    if "--open" in sys.argv:
        import threading
        import webbrowser

        threading.Timer(1.2, webbrowser.open, args=("http://127.0.0.1:5051",)).start()
    app.run(host="127.0.0.1", port=5051, debug=False)
