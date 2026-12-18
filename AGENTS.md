# Project instructions

This public repository owns the game, its tests and release evidence. Read README.md and the pinned playtest receipt contract. Keep internal planning, private repository locations, player data, credentials and unlicensed assets out of issues, commits and logs. Use original or licensed assets with documented rights.

Verify the actual engine version and target before making support claims. Report blockers and failures explicitly. Preserve reproducible build inputs and rollback. Share sanitized reusable behavior and test results with the game-development owner. A schema check alone cannot establish gameplay or release readiness.

Use the reviewed revision in .heaven/toolbox-subscriptions.json for shared engineering guidance. Run research-preflight.mjs with the exact revision, repository scope and task when available. Review original evidence, check live ownership and preserve current holds. Keep the previous pin for rollback. Report failed checks with impact and recovery.

Record new failures with the affected revision, reproduction and recovery in the owning issue. For repeats, link the earlier fix and check where it stopped reaching the game. From the reviewed game development checkout run `python -B verify.py --consumer GAME --focus all --incident repeat --toolbox PATH`. Use `--incident new` for first reports. Keep private evidence local. Return transferable findings through the reviewed feedback route and verify reuse on a fresh task.
