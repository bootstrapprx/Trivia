from pathlib import Path
p=Path(__file__).resolve().parents[1] / "client/src/pages/Home.tsx"
s=p.read_text()
old='</div>}<section className="ranking-feed">'
if old not in s: raise SystemExit('pattern not found')
s=s.replace(old, '</div>}</section><section className="ranking-feed">', 1)
p.write_text(s)
