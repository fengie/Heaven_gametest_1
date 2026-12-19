"""Build an offline file without changing the checkout."""
from pathlib import Path

root = Path(__file__).resolve().parent
build = (root / "index.html").read_text(encoding="utf-8")
for name in ("renderer.js", "game.js"):
    source = (root / name).read_text(encoding="utf-8")
    slot = f'<script src="{name}"></script>'
    if build.count(slot) != 1 or "</script" in source.lower():
        raise SystemExit("Check script slot and embedded source for " + name)
    build = build.replace(slot, "<script>\n" + source + "\n</script>")
output = Path("Jinglianshan3D.html")
with output.open("x", encoding="utf-8", newline="\n") as handle:
    handle.write(build)
print(output.resolve())
