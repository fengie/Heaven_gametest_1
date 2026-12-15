# Ember Run

[Download the offline playtest](https://github.com/fengie/Heaven_gametest_1/releases/latest/download/EmberRun.html) and open the saved file in a modern browser with JavaScript enabled. No installer, account, network access or external assets are needed. The first target is desktop Chromium. Mobile touch is experimental.

Reach the bell on roof eight. Space or tap starts the run. Press again near each gold edge to jump. P pauses or resumes. R resets. An early press can queue for six simulation ticks. A late jump can still work four ticks after leaving the roof. Holding the button never repeats a jump.

## Reproduce

Open index.html alongside game.js for development. Run these checks using Python 3.11+ and Node 22 from a clean checkout.

~~~sh
python -B verify.py
node test.cjs
python -B package.py
~~~

The packager creates EmberRun.html in the current folder and refuses to overwrite a previous build. HTML, scripts and artwork were created for this prototype, including the procedural skyline and runner. No third-party art, fonts or audio are bundled.

For browser acceptance, make Playwright 1.64.1 and its matching Chromium available to Node in a test environment. Run `node playtest.cjs EmberRun.html`. The playtest runs offline. The six portable cases in jump-cases.json check contact and press timing at 30, 60 and 144 simulated frames per second. The renderer uses Canvas 2D and a 60 Hz fixed simulation.

The browser trial starts a run, misses the first roof, retries, pauses, resumes and jumps at ticks 59, 135, 204, 282, 347, 417 and 504. Expect roof 8 and the bell message by tick 563. Check reset and repeat with simulated touch. A separate real-time trial checks falling, retry and jumping. Use the [receipt format](contracts/playtest-v1.json) with exact revision and browser version. Test failures, skipped checks and device limitations belong in the release evidence.

Keep earlier releases for rollback. To revert locally, close the tab and open the previous file. There is no persistent save state.
