"""Every plugin and connector target must match kit/kit.json (one source, one release).
Run: python3 -m unittest discover -s tests
"""
import json
import os
import shutil
import subprocess
import unittest

REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


class KitTest(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node is not installed")
    def test_no_drift(self):
        run = subprocess.run(["node", "kit/sync.mjs", "--check"], cwd=REPO, capture_output=True, text=True)
        self.assertEqual(run.returncode, 0, run.stderr or run.stdout)

    def test_one_release_everywhere(self):
        release = json.load(open(os.path.join(REPO, "kit", "kit.json")))["release"]
        manifests = [
            ".claude-plugin/marketplace.json", "plugins/frijolito/.claude-plugin/plugin.json",
            "plugins/frijolito-receipts/.claude-plugin/plugin.json", "gemini-extension.json",
            "chrome/manifest.json", "claude-app/frijolito/.claude-plugin/plugin.json",
        ]
        for rel in manifests:
            data = json.load(open(os.path.join(REPO, rel)))
            versions = [p["version"] for p in data["plugins"]] if "plugins" in data else [data["version"]]
            for v in versions:
                self.assertEqual(v, release, rel)

    def test_one_icon_everywhere(self):
        icons = json.load(open(os.path.join(REPO, "kit", "kit.json")))["icons"]
        read = lambda p: open(os.path.join(REPO, p), "rb").read()
        for source, places in icons.items():
            for place in places if source != "$comment" else []:
                self.assertEqual(read(source), read(place), place)

    def test_every_place_is_complete(self):
        kit = json.load(open(os.path.join(REPO, "kit", "kit.json")))
        places = json.load(open(os.path.join(REPO, "kit", "stores.json")))["places"]
        self.assertEqual(len({p["id"] for p in places}), len(places))
        for p in places:
            self.assertIn(p["how"], ("self", "release", "site", "person"), p["id"])
            for watched in p["watches"] + list(p.get("paste", {}).values()):
                if watched.startswith("file:"):
                    self.assertTrue(os.path.exists(os.path.join(REPO, watched[5:])), watched)
                    continue
                value = kit
                for key in watched.split("."):
                    self.assertIn(key, value, p["id"])
                    value = value[key]
            if p["how"] == "person":
                self.assertTrue(p["page"].startswith("https://"), p["id"])
                self.assertTrue(p["steps"] or p["hold"], p["id"])
            for picture in p.get("upload", []):
                self.assertTrue(os.path.isfile(os.path.join(REPO, picture)), picture)

    def test_registry_entries_fit(self):
        for name in ("verify", "ops"):
            entry = json.load(open(os.path.join(REPO, "kit", "registry", name + ".json")))
            self.assertLessEqual(len(entry["description"]), 100)
            self.assertTrue(entry["name"].startswith("io.github.slyaidevelop/"))

    def test_claude_app_has_the_three_connectors(self):
        servers = json.load(open(os.path.join(REPO, "claude-app/frijolito/.mcp.json")))["mcpServers"]
        for name in ("frijolito", "frijolito-verify", "frijolito-ops"):
            self.assertIn(name, servers)
        text = open(os.path.join(REPO, "claude-app/frijolito/skills/setup/SKILL.md")).read()
        self.assertNotIn("Portal provides", text)


if __name__ == "__main__":
    unittest.main()
