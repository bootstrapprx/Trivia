from pathlib import Path
p=Path(__file__).resolve().parents[1] / "client/src/pages/Home.tsx"
s=p.read_text()
needle='</section></div>;\n}'
feed='<section className="ranking-feed"><div className="section-head"><div><span className="new-kicker">FEED DA COMUNIDADE</span><h3>Conquistas em destaque</h3></div><span>Ranking público</span></div>{(feedQuery.data || []).length ? <div className="ranking-feed-grid">{(feedQuery.data || []).map(post => <article key={post.id}><img src={post.imageData} alt={`Card público de ${post.title}`} /><div><b>{post.title}</b><small>{post.score}% de acerto · {post.streak} dias</small><div className="feed-actions"><button onClick={() => reactPost.mutate({ postId: post.id, type: "like" })}>♥ {post.likes}</button><button onClick={() => reactPost.mutate({ postId: post.id, type: "celebrate" })}>✦ {post.celebrates}</button></div></div></article>)}</div> : <div className="gallery-empty"><p>Os cards de ranking publicados aparecerão aqui para a comunidade.</p></div>}</section></div>;\n}'
pos=s.rfind(needle)
if pos < 0: raise SystemExit('share view terminator not found')
s=s[:pos]+feed+s[pos+len(needle):]
p.write_text(s)
