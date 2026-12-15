"""Make a standalone HTML playtest without a server or install."""
from pathlib import Path

root = Path(__file__).resolve().parent
template = (root / 'index.html').read_text(encoding='utf-8')
logic = (root / 'game.js').read_text(encoding='utf-8')
slot = '<script src="game.js"></script>'
if template.count(slot) != 1 or '</script' in logic.lower():
    raise SystemExit('ERROR: Check the script slot and embedded game source.')
build = template.replace(slot, '<script>\n' + logic + '\n</script>')
output = Path('EmberRun.html')
with output.open('x', encoding='utf-8', newline='\n') as handle:
    handle.write(build)
print(output.resolve())
