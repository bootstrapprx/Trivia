import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Medal, MessageCircle, Send } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export function CommunityView() {
  const { user } = useAuth();
  const query = trpc.community.list.useQuery();
  const leaderboard = trpc.community.leaderboard.useQuery();
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const replies = trpc.community.replies.useQuery(
    { postId: expanded ?? 0 },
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

  const posts = query.data ?? [];
  const board = leaderboard.data ?? [];
  const trendingTopics = Array.from(
    posts.reduce((counts, post) => {
      counts.set(post.tag, (counts.get(post.tag) ?? 0) + 1);
      return counts;
    }, new Map<string, number>())
  )
    .sort((left, right) => right[1] - left[1])
    .slice(0, 3);

  const publish = () => {
    const body = draft.trim();
    if (!body || create.isPending) return;
    create.mutate({
      title: body.slice(0, 180),
      body,
      tag: "Dica de estudo",
    });
  };

  const publishReply = () => {
    const body = replyDraft.trim();
    if (!body || expanded === null || reply.isPending) return;
    reply.mutate({ postId: expanded, body });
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
              onChange={event => setDraft(event.target.value)}
              placeholder={
                user
                  ? "Compartilhe uma dúvida, dica ou material..."
                  : "Entre para publicar na comunidade..."
              }
            />
            <button
              className="new-primary"
              onClick={publish}
              disabled={!user || draft.trim().length < 3 || create.isPending}
            >
              {create.isPending ? "Publicando..." : "Publicar contribuição"}
            </button>
            {create.isError && (
              <p role="alert">
                Não foi possível publicar. Verifique sua conexão e tente
                novamente.
              </p>
            )}
          </div>

          {query.isLoading ? (
            <p role="status">Carregando publicações...</p>
          ) : query.isError ? (
            <div role="alert">
              <p>Não foi possível carregar a comunidade.</p>
              <button onClick={() => query.refetch()}>Tentar novamente</button>
            </div>
          ) : posts.length === 0 ? (
            <p className="reply-empty">
              Ainda não há publicações. Compartilhe a primeira contribuição.
            </p>
          ) : (
            posts.map(post => {
              const isOpen = expanded === post.id;
              const postProf =
                post.authorRole === "professor" || post.authorRole === "admin";
              return (
                <article className="community-post" key={post.id}>
                  <div className="post-avatar">{post.author?.[0] ?? "?"}</div>
                  <div className="post-body">
                    <small>
                      {post.author || "Estudante"}
                      {postProf
                        ? " · Professor Trivia"
                        : " · contribuição da comunidade"}
                    </small>
                    <h3>{post.title}</h3>
                    <p>{post.body}</p>
                    <div className="post-meta">
                      <span>
                        {post.tag} · {Number(post.replyCount || 0)} respostas
                      </span>
                      <button
                        className="under-link"
                        onClick={() => {
                          setExpanded(isOpen ? null : post.id);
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
                          {replies.isLoading ? (
                            <p role="status">Carregando respostas...</p>
                          ) : replies.isError ? (
                            <div role="alert">
                              <p>Não foi possível carregar as respostas.</p>
                              <button onClick={() => replies.refetch()}>
                                Tentar novamente
                              </button>
                            </div>
                          ) : replies.data?.length ? (
                            replies.data.map(item => (
                              <p key={item.id}>
                                <b>
                                  {item.author || "Estudante"}
                                  {item.authorRole === "professor" ||
                                  item.authorRole === "admin"
                                    ? " · Professor"
                                    : ""}
                                </b>{" "}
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
                              onChange={event =>
                                setReplyDraft(event.target.value)
                              }
                              placeholder="Escreva uma resposta útil..."
                            />
                            <button
                              onClick={publishReply}
                              disabled={!replyDraft.trim() || reply.isPending}
                              aria-label="Enviar resposta"
                            >
                              <Send size={15} />
                            </button>
                            {reply.isError && (
                              <p role="alert">
                                Não foi possível enviar. Tente novamente.
                              </p>
                            )}
                          </div>
                        ) : (
                          <small>Entre na conta para responder.</small>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>

        <aside className="community-aside">
          <span className="new-kicker">RANKING DE CONTRIBUIÇÃO</span>
          <h3>Quem faz a comunidade avançar.</h3>
          <p>
            A pontuação considera publicações e respostas compartilhadas na
            comunidade.
          </p>
          <div className="leaderboard">
            {leaderboard.isLoading ? (
              <p role="status">Carregando ranking...</p>
            ) : leaderboard.isError ? (
              <div role="alert">
                <p>Não foi possível carregar o ranking.</p>
                <button onClick={() => leaderboard.refetch()}>
                  Tentar novamente
                </button>
              </div>
            ) : board.length === 0 ? (
              <p className="reply-empty">
                O ranking aparecerá quando houver contribuições.
              </p>
            ) : (
              board.slice(0, 5).map(item => (
                <div
                  className={`leaderboard-row ${item.userId === user?.id ? "current" : ""}`}
                  key={`${item.position}-${item.userId}`}
                >
                  <span className="leaderboard-position">
                    {item.position === 1 ? (
                      <Medal size={16} />
                    ) : (
                      `0${item.position}`
                    )}
                  </span>
                  <span>
                    <b>{item.name || "Estudante"}</b>
                    <small>
                      {item.posts} publicações · {item.comments} respostas
                    </small>
                  </span>
                  <strong>{item.score} pts</strong>
                </div>
              ))
            )}
          </div>
          <h3>Tópicos ativos</h3>
          {query.isLoading ? (
            <p role="status">Carregando tópicos...</p>
          ) : query.isError ? (
            <p>Os tópicos não puderam ser carregados.</p>
          ) : trendingTopics.length ? (
            <p>
              {trendingTopics
                .map(([tag, count]) => `${tag} (${count})`)
                .join(" · ")}
            </p>
          ) : (
            <p>Os tópicos aparecerão após as primeiras publicações.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
