import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  Medal,
  MessageCircle,
  Send,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export function CommunityView() {
  const { user } = useAuth();
  const query = trpc.community.list.useQuery();
  const leaderboard = trpc.community.leaderboard.useQuery();
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const replies = trpc.community.replies.useQuery(
    { postId: expanded || 0 },
    { enabled: expanded !== null }
  );
  const create = trpc.community.create.useMutation({
    onSuccess: () => {
      query.refetch();
      leaderboard.refetch();
      setDraft("");
    },
  });
  const reply = trpc.community.reply.useMutation({
    onSuccess: () => {
      replies.refetch();
      query.refetch();
      leaderboard.refetch();
      setReplyDraft("");
    },
  });
  const fallback = [
    {
      id: "demo-1",
      author: "Camila R.",
      title: "Como vocês revisam competências legislativas?",
      body: "Montei um mapa mental com LIMPE e consegui lembrar dos princípios na hora da prova.",
      tag: "Direito Constitucional",
      replyCount: 8,
    },
    {
      id: "demo-2",
      author: "Rafael M.",
      title: "Material: resumos de Português para FGV",
      body: "Compartilhei meu método de revisão de regência e concordância.",
      tag: "Português",
      replyCount: 14,
    },
  ];
  const posts = query.data?.length
    ? query.data.map(post => ({
        ...post,
        author: post.author || "Aluno Trivia",
        replyCount: Number(post.replyCount || 0),
      }))
    : fallback;
  const board = leaderboard.data?.length
    ? leaderboard.data
    : [
        { position: 1, name: "Camila R.", posts: 18, comments: 31, score: 116 },
        { position: 2, name: "Rafael M.", posts: 14, comments: 24, score: 90 },
        { position: 3, name: "Você", posts: 8, comments: 12, score: 48 },
      ];
  const publish = () => {
    if (!draft.trim() || create.isPending) return;
    create.mutate({
      title: "Nova contribuição da comunidade",
      body: draft.trim(),
      tag: "Dica de estudo",
    });
  };
  const publishReply = () => {
    if (
      !replyDraft.trim() ||
      expanded === null ||
      typeof expanded !== "number" ||
      reply.isPending
    )
      return;
    reply.mutate({ postId: expanded, body: replyDraft.trim() });
  };
  return (
    <div className="new-page">
      <PageHeader
        kicker="COMUNIDADE TRIVIA"
        title="Ninguém estuda sozinho."
        description="Tire dúvidas, compartilhe materiais e encontre quem está atravessando a mesma rota."
      />
      <div className="community-layout">
        <section className="community-feed">
          <div className="community-compose">
            <textarea
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder={
                user
                  ? "Compartilhe uma dúvida, dica ou material..."
                  : "Entre para publicar na comunidade..."
              }
            />
            <button className="new-primary" onClick={publish} disabled={!user}>
              {create.isPending ? "Publicando..." : "Publicar contribuição"}
            </button>
          </div>
          {posts.map((post: any) => {
            const isOpen = expanded === post.id;
            const postProf =
              post.authorRole === "professor" || post.authorRole === "admin";
            return (
              <article className="community-post" key={post.id || post.title}>
                <div className="post-avatar">{post.author[0]}</div>
                <div className="post-body">
                  <small>
                    {post.author}
                    {postProf
                      ? " · Professor Trivia"
                      : " · contribuição da comunidade"}
                  </small>
                  <h3>{post.title}</h3>
                  <p>{post.body}</p>
                  <div className="post-meta">
                    <span>
                      {post.tag} · {post.replyCount} respostas
                    </span>
                    <button
                      className="under-link"
                      onClick={() => {
                        setExpanded(
                          typeof post.id === "number"
                            ? isOpen
                              ? null
                              : post.id
                            : null
                        );
                        setReplyDraft("");
                      }}
                    >
                      {isOpen ? "Fechar conversa" : "Ver conversa"}{" "}
                      <MessageCircle size={14} />
                    </button>
                  </div>
                  {isOpen && (
                    <div className="community-replies">
                      <div className="reply-list">
                        {replies.data?.length ? (
                          replies.data.map((item: any) => (
                            <p key={item.id}>
                              <b>
                                {item.author || "Aluno Trivia"}
                                {item.authorRole === "professor" ||
                                item.authorRole === "admin"
                                  ? " · Professor"
                                  : ""}
                              </b>
                              {item.body}
                            </p>
                          ))
                        ) : (
                          <p className="reply-empty">
                            Ainda não há respostas. Seja o primeiro a
                            contribuir.
                          </p>
                        )}
                      </div>
                      {user ? (
                        <div className="comment-form">
                          <input
                            value={replyDraft}
                            onChange={e => setReplyDraft(e.target.value)}
                            placeholder="Escreva uma resposta útil..."
                          />
                          <button
                            onClick={publishReply}
                            disabled={reply.isPending}
                          >
                            <Send size={15} />
                          </button>
                        </div>
                      ) : (
                        <small>Entre na conta para responder.</small>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>
        <aside className="community-aside">
          <span className="new-kicker">RANKING DE CONTRIBUIÇÃO</span>
          <h3>Quem faz a comunidade avançar.</h3>
          <p>
            Pontuação por posts publicados e respostas úteis. Quanto mais você
            ajuda, mais sobe.
          </p>
          <div className="leaderboard">
            {board.slice(0, 5).map((item: any) => (
              <div
                className={`leaderboard-row ${item.name === "Você" ? "current" : ""}`}
                key={`${item.position}-${item.name}`}
              >
                <span className="leaderboard-position">
                  {item.position === 1 ? (
                    <Medal size={16} />
                  ) : (
                    `0${item.position}`
                  )}
                </span>
                <span>
                  <b>{item.name || "Aluno Trivia"}</b>
                  <small>
                    {item.posts} posts · {item.comments} respostas
                  </small>
                </span>
                <strong>{item.score} pts</strong>
              </div>
            ))}
          </div>
          <h3>Em alta</h3>
          <p>
            Direito Constitucional, Português e controle externo estão entre os
            tópicos mais discutidos.
          </p>
        </aside>
      </div>
    </div>
  );
}
