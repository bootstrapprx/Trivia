import { useState } from "react";
import { openLmsLogin } from "@/lib/lms-auth";
import { trpc } from "@/lib/trpc";
import {
  Flag,
  MessageSquare,
  Send,
} from "lucide-react";

export function FeedPost({
  post,
  user,
  reactPost,
}: {
  post: any;
  user: any;
  reactPost: any;
}) {
  const comments = trpc.shareCards.comments.useQuery({ postId: post.id });
  const add = trpc.shareCards.comment.useMutation({
    onSuccess: () => {
      comments.refetch();
      setDraft("");
      setReplyTo(undefined);
    },
  });
  const report = trpc.shareCards.report.useMutation({
    onSuccess: () => setReported(true),
  });
  const [draft, setDraft] = useState("");
  const [show, setShow] = useState(false);
  const [replyTo, setReplyTo] = useState<number>();
  const [reported, setReported] = useState(false);
  return (
    <article>
      <img src={post.imageData} alt={`Card público de ${post.title}`} />
      <div>
        <b>{post.title}</b>
        <small>
          {post.score}% de acerto · {post.streak} dias
        </small>
        <div className="feed-actions">
          <button
            onClick={() =>
              user
                ? reactPost.mutate({ postId: post.id, type: "like" })
                : openLmsLogin()
            }
          >
            ♥ {post.likes}
          </button>
          <button
            onClick={() =>
              user
                ? reactPost.mutate({ postId: post.id, type: "celebrate" })
                : openLmsLogin()
            }
          >
            ✦ {post.celebrates}
          </button>
          <button onClick={() => setShow(!show)}>
            <MessageSquare size={12} /> {comments.data?.length || 0}
          </button>
          <button
            onClick={() =>
              user
                ? report.mutate({
                    postId: post.id,
                    reason: "Conteúdo inadequado",
                  })
                : openLmsLogin()
            }
          >
            <Flag size={12} /> {reported ? "Enviada" : "Denunciar"}
          </button>
        </div>
        {show && (
          <div className="feed-comments">
            {comments.data?.map(item => (
              <div
                className={`feed-comment ${item.parentId ? "nested" : ""}`}
                key={item.id}
              >
                <p>
                  <b>{item.author || "Aluno"}</b>
                  {item.body}
                </p>
                {user && (
                  <button
                    className="reply-link"
                    onClick={() => {
                      setReplyTo(item.id);
                      setDraft(`@${(item.author || "aluno").split(" ")[0]} `);
                    }}
                  >
                    Responder
                  </button>
                )}
              </div>
            ))}
            {user ? (
              <div className="feed-comment-form">
                <input
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  placeholder={
                    replyTo
                      ? "Responder com @menção..."
                      : "Comente com @nome para mencionar"
                  }
                />
                <button
                  disabled={draft.trim().length < 2}
                  onClick={() =>
                    add.mutate({
                      postId: post.id,
                      parentId: replyTo,
                      body: draft.trim(),
                    })
                  }
                >
                  <Send size={13} />
                </button>
              </div>
            ) : (
              <small>Entre na conta para comentar.</small>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
