"""Local Flask API tests. All writes use temporary databases."""

import tempfile
import unittest
from pathlib import Path

from app import app


class JournalTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        app.config.update(TESTING=True, DATABASE=Path(tmp.name) / "test.db")
        self.client = app.test_client()
        self.url = "/api/journal"
        self.data = {
            "version": 1,
            "example": False,
            "profile": dict(
                name="Test",
                goal="Maintain weight",
                diet="All foods",
                prices=[10] * 27,
                budget=20,
                water=2000,
                kcal=2000,
                protein=100,
                carbs=250,
                fat=70,
                age="",
                height="",
            ),
            "days": {"2026-12-16": {"meals": [[9, 2, 2]], "routine": 1, "water": 250}},
        }

    def put(self, rev=0):
        return self.client.put(self.url, json=self.data, headers={"If-Match": str(rev)})

    def test_custom_plan_and_dashboard(self):
        self.data["profile"].update(
            prices=[10] * 180, layout=["steps", "meals"], setup=True
        )
        day = self.data["days"]["2026-12-16"]
        day.update(plan=[[23, 2, 5]], steps=900, meals=[[179, 1, 1]])
        self.assertEqual(self.put().status_code, 200)
        self.assertEqual(self.client.get(self.url).json["journal"], self.data)
        day["plan"] = [[24, 1, 2]]
        self.assertEqual(self.put(1).status_code, 400)
        day["plan"] = [[1, 2, 10]]
        self.data["profile"]["layout"] = ["steps", "steps"]
        self.assertEqual(self.put(1).status_code, 400)

    def test_startup(self):
        self.assertIn(b"FITFORGE_SQLITE=true", self.client.get("/").data)
        for name in (
            "app.css",
            "app.js",
            "icons.js",
            "strength.webp",
            "meals.webp",
            "data.js",
            "manifest.webmanifest",
            "mark.svg",
            "dm.woff2",
        ):
            with self.client.get("/" + name) as r:
                self.assertEqual(r.status_code, 200)
        self.assertEqual(self.client.get("/app.py").status_code, 404)

    def test_save_reload(self):
        self.assertEqual(self.client.get(self.url).json["journal"], None)
        self.assertEqual(self.put().json["revision"], 1)
        self.assertEqual(app.test_client().get(self.url).json["journal"], self.data)
        self.data["days"] = {}
        self.assertEqual(self.put(1).status_code, 200)
        self.assertEqual(self.client.get(self.url).json["journal"]["days"], {})

    def test_concurrent_save(self):
        self.put()
        self.data["days"] = {}
        self.assertEqual(self.put().status_code, 409)
        self.assertTrue(self.client.get(self.url).json["journal"]["days"])

    def test_validation(self):
        self.data["days"]["2026-12-16"]["meals"] = [[999, 1, 0]]
        self.assertEqual(self.put().status_code, 400)
        self.assertEqual(self.client.get(self.url).json["revision"], 0)

    def test_cross_origin(self):
        r = self.client.put(
            self.url,
            json=self.data,
            headers={"If-Match": "0", "Origin": "https://example.org"},
        )
        self.assertEqual(r.status_code, 403)

    def test_expanded_round_trip(self):
        self.data["profile"]["prices"] += [20] * 133
        day = self.data["days"]["2026-12-16"]
        day.update(
            meals=[
                [159, 0.01, 0],
                [-1, 1, 1, ["My food", "1 serving", 200, 10, 30, 4]],
            ],
            finished=True,
            duration=221000,
            completedSets=[[10, 12], [8, 9]],
        )
        self.assertEqual(self.put().status_code, 200)
        self.assertEqual(self.client.get(self.url).json["journal"], self.data)

    def test_invalid_session_and_portion(self):
        day = self.data["days"]["2026-12-16"]
        day.update(
            run={"elapsed": 0, "start": None, "sets": [["not a rep"]], "done": []}
        )
        self.assertEqual(self.put().status_code, 400)
        del day["run"]
        day.update(meals=[[9, -1, 0]])
        self.assertEqual(self.put().status_code, 400)
        self.assertIsNone(self.client.get(self.url).json["journal"])

    def test_private_response(self):
        self.assertEqual(self.client.get(self.url).headers["Cache-Control"], "no-store")

    def test_oversize(self):
        self.assertEqual(
            self.client.put(
                self.url,
                data=b"1" * 4200000,
                content_type="application/json",
                headers={"If-Match": "0"},
            ).status_code,
            413,
        )
