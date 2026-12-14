"""Offline source checks. No credentials, engine, publishing or external calls."""
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent


def require(ok, reason):
    if not ok:
        raise SystemExit("ERROR " + reason)


def read(name):
    path = ROOT / name
    require(path.is_file() and not path.is_symlink(), f"Missing or linked file {name}")
    return json.loads(path.read_text(encoding="utf-8"))


pin = read(".heaven/toolbox-subscriptions.json")
require(pin["repository"] == "fengie/Heaven_gametest_1", "Wrong repository identity")
require(pin["schema"] == "heaven-toolbox/child-subscription/v1", "Unknown subscription")
require(re.fullmatch("[0-9a-f]{40}", pin["toolboxRevision"]), "Expected exact revision")
require(pin["capabilities"] == [], "Review new capabilities before enrollment")
require((ROOT / "AGENTS.md").stat().st_size > 0, "Missing project guidance")
contract = read("contracts/playtest-v1.json")
require(contract["id"] == "playtest-receipt" and contract["version"] == 1, "Unexpected contract")
require(set(contract["required"]) == {
    "revision", "engine", "engineVersion", "platform", "scenario",
    "expected", "observed", "result", "evidence"
}, "Playtest evidence fields drifted")
require(contract["results"] == ["pass", "fail", "blocked"], "Missing result state")
domain = read(".heaven/domain.json")
require(domain["contract"] == "playtest-receipt/v1", "Unknown game dependency")
require(hashlib.sha256((ROOT / "contracts/playtest-v1.json").read_bytes()).hexdigest()
        == domain["sha256"], "Review contract revision before updating digest")
print("Source enrollment verified")
