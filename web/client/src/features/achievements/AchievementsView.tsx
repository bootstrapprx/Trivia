import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  FileText,
  X,
} from "lucide-react";
import { STORAGE_KEYS, readStoredJson, writeStored, clearStored } from "@/app/storage";
import { generateShareCard } from "@/features/achievements/generateShareCard";
import { PageHeader } from "@/components/PageHeader";
import { FeedPost } from "@/features/achievements/FeedPost";

export function AchievementsView() {
  type Format = "story" | "linkedin" | "whatsapp" | "twitter";
  type Theme =
    | "editorial"
    | "celebratory"
    | "minimal"
    | "achievement"
    | "ranking"
    | "seasonal";
  type GalleryItem = {
    id: number | string;
    imageData: string;
    format: Format;
    theme: Theme;
    primaryColor: string;
    accentColor: string;
    customMessage: string;
    createdAt: string | Date;
    title: string;
    score?: number;
    correct?: number;
    total?: number;
    streak?: number;
  };
  const { user } = useAuth();
  const gamification = trpc.gamification.me.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const attempts = trpc.attempts.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const cardsQuery = trpc.shareCards.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const feedQuery = trpc.shareCards.feed.useQuery();
  const publishPost = trpc.shareCards.publish.useMutation({
    onSuccess: () => feedQuery.refetch(),
  });
  const reactPost = trpc.shareCards.react.useMutation({
    onSuccess: () => feedQuery.refetch(),
  });
  const createCard = trpc.shareCards.create.useMutation({
    onSuccess: () => cardsQuery.refetch(),
  });
  const updateCard = trpc.shareCards.update.useMutation({
    onSuccess: () => {
      cardsQuery.refetch();
      setEditingId(null);
      setCopied("updated");
      window.setTimeout(() => setCopied(""), 2200);
    },
  });
  const duplicateCard = trpc.shareCards.duplicate.useMutation({
    onSuccess: () => {
      cardsQuery.refetch();
      setCopied("duplicated");
      window.setTimeout(() => setCopied(""), 2200);
    },
  });
  const removeCard = trpc.shareCards.remove.useMutation({
    onSuccess: () => cardsQuery.refetch(),
  });
  const [copied, setCopied] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [format, setFormat] = useState<Format>("linkedin");
  const [theme, setTheme] = useState<Theme>("editorial");
  const [customMessage, setCustomMessage] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#153d38");
  const [accentColor, setAccentColor] = useState("#2d6258");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filterFormat, setFilterFormat] = useState<Format | "all">("all");
  const [filterTheme, setFilterTheme] = useState<Theme | "all">("all");
  const [filterPeriod, setFilterPeriod] = useState<"all" | "7" | "30" | "90">(
    "all"
  );
  const [localGallery, setLocalGallery] = useState<GalleryItem[]>(() => {
    try {
      return readStoredJson<GalleryItem[]>(STORAGE_KEYS.shareGallery, []);
    } catch {
      return [];
    }
  });
  const streak = gamification.data?.profile?.streakDays || 0;
  const latest = attempts.data?.[0];
  const payload = {
    score: latest ? Math.round((latest.correct / latest.total) * 100) : 0,
    correct: latest?.correct || 0,
    total: latest?.total || 0,
    title: latest?.title || "Faça seu primeiro simulado",
    minutes: latest?.minutes || 0,
    streak,
  };
  const resultText = latest
    ? `Consegui ${latest.correct}/${latest.total} (${Math.round((latest.correct / latest.total) * 100)}%) no simulado \"${latest.title}\" pela Trivia.`
    : "Estou me preparando para concursos públicos com a Trivia.";
  const progressText = `Completei ${streak} dias de consistência na minha rota de aprovação com a Trivia.`;
  const gallery: GalleryItem[] = user
    ? ((cardsQuery.data || []) as GalleryItem[])
    : localGallery;
  const filteredGallery = gallery.filter(item => {
    const age = (Date.now() - new Date(item.createdAt).getTime()) / 86400000;
    return (
      (filterFormat === "all" || item.format === filterFormat) &&
      (filterTheme === "all" || item.theme === filterTheme) &&
      (filterPeriod === "all" || age <= Number(filterPeriod))
    );
  });
  useEffect(() => {
    let active = true;
    setImageUrl("");
    generateShareCard(
      "result",
      payload,
      format,
      theme,
      customMessage,
      primaryColor,
      accentColor
    )
      .then(blob => {
        if (!active) return;
        setImageBlob(blob);
        setImageUrl(URL.createObjectURL(blob));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [
    latest?.id,
    streak,
    format,
    theme,
    customMessage,
    primaryColor,
    accentColor,
  ]);
  useEffect(() => {
    if (!user || cardsQuery.isLoading || !localGallery.length) return;
    let cancelled = false;
    const migrate = async () => {
      for (const item of localGallery) {
        const imageData = item.imageData || (item as any).url;
        if (!imageData) continue;
        await createCard.mutateAsync({
          title: item.title || "Meu progresso",
          format: item.format,
          theme: item.theme,
          primaryColor: item.primaryColor || "#153d38",
          accentColor: item.accentColor || "#2d6258",
          customMessage: item.customMessage || "",
          score: item.score || 0,
          correct: item.correct || 0,
          total: item.total || 0,
          streak: item.streak || 0,
          imageData,
        });
      }
      if (!cancelled) {
        setLocalGallery([]);
        clearStored(STORAGE_KEYS.shareGallery);
        setCopied("migrated");
        window.setTimeout(() => setCopied(""), 2400);
      }
    };
    migrate().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user?.id, cardsQuery.isLoading]);
  const formatLabel =
    format === "story"
      ? "Instagram Story"
      : format === "whatsapp"
        ? "WhatsApp Status"
        : format === "twitter"
          ? "X/Twitter"
          : "LinkedIn";
  const blobToData = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  const saveGallery = async () => {
    if (!imageBlob) return;
    const imageData = await blobToData(imageBlob);
    const input = {
      title: latest?.title || "Meu progresso",
      format,
      theme,
      primaryColor,
      accentColor,
      customMessage,
      score: payload.score,
      correct: payload.correct,
      total: payload.total,
      streak: payload.streak,
      imageData,
    };
    if (user) {
      if (editingId)
        updateCard.mutate({
          id: editingId,
          title: input.title,
          format: input.format,
          theme: input.theme,
          primaryColor,
          accentColor,
          customMessage,
          imageData,
        });
      else createCard.mutate(input);
    } else {
      const item: GalleryItem = {
        id: `${Date.now()}`,
        imageData,
        format,
        theme,
        primaryColor,
        accentColor,
        customMessage,
        createdAt: new Date().toISOString(),
        title: input.title,
        score: payload.score,
        correct: payload.correct,
        total: payload.total,
        streak: payload.streak,
      };
      const next = [item, ...localGallery].slice(0, 12);
      setLocalGallery(next);
      writeStored(STORAGE_KEYS.shareGallery, JSON.stringify(next));
      setCopied("saved");
      window.setTimeout(() => setCopied(""), 2200);
    }
  };
  const editCard = (item: GalleryItem) => {
    setEditingId(typeof item.id === "number" ? item.id : null);
    setFormat(item.format);
    setTheme(item.theme);
    setPrimaryColor(item.primaryColor);
    setAccentColor(item.accentColor);
    setCustomMessage(item.customMessage || "");
    setCopied("editing");
    window.setTimeout(() => setCopied(""), 1800);
  };
  const duplicate = (item: GalleryItem) => {
    if (user && typeof item.id === "number")
      duplicateCard.mutate({ id: item.id });
    else {
      const copy = {
        ...item,
        id: `${Date.now()}`,
        createdAt: new Date().toISOString(),
        title: `${item.title} · cópia`,
      };
      const next = [copy, ...localGallery].slice(0, 12);
      setLocalGallery(next);
      writeStored(STORAGE_KEYS.shareGallery, JSON.stringify(next));
      setCopied("duplicated");
      window.setTimeout(() => setCopied(""), 2200);
    }
  };
  const publish = (item: GalleryItem) => {
    if (user && typeof item.id === "number") {
      if (item.theme === "ranking" || item.theme === "achievement")
        publishPost.mutate({ id: item.id });
      else {
        setCopied("ranking-only");
        window.setTimeout(() => setCopied(""), 2200);
      }
    }
  };
  const remove = (item: GalleryItem) => {
    if (user && typeof item.id === "number") removeCard.mutate({ id: item.id });
    else {
      const next = localGallery.filter(card => card.id !== item.id);
      setLocalGallery(next);
      writeStored(STORAGE_KEYS.shareGallery, JSON.stringify(next));
    }
  };
  const shareText = async (kind: "result" | "progress") => {
    const text = kind === "result" ? resultText : progressText;
    if (navigator.share)
      await navigator.share({
        title:
          kind === "result"
            ? "Meu resultado na Trivia"
            : "Meu progresso na Trivia",
        text,
      });
    else {
      await navigator.clipboard?.writeText(text);
      setCopied(`${kind}-text`);
      window.setTimeout(() => setCopied(""), 2200);
    }
  };
  const shareImage = async () => {
    if (!imageBlob) return shareText("result");
    const file = new File([imageBlob], `resultado-Trivia-${format}.png`, {
      type: "image/png",
    });
    if (navigator.share && navigator.canShare?.({ files: [file] }))
      await navigator.share({
        title: "Meu resultado na Trivia",
        text: resultText,
        files: [file],
      });
    else {
      await navigator.clipboard?.writeText(resultText);
      setCopied("image-text");
      window.setTimeout(() => setCopied(""), 2200);
    }
  };
  return (
    <div className="new-page">
      <PageHeader
        kicker="COMPARTILHE SUA EVOLUÇÃO"
        title="Faça seu progresso circular."
        description="Escolha o formato, o tema, as cores e sua mensagem para criar um card pronto para cada rede."
      />
      <div className="share-controls">
        <label>
          FORMATO
          <select
            value={format}
            onChange={e => {
              setEditingId(null);
              setFormat(e.target.value as Format);
            }}
          >
            <option value="linkedin">LinkedIn · horizontal</option>
            <option value="twitter">X/Twitter · paisagem</option>
            <option value="story">Instagram Story · vertical</option>
            <option value="whatsapp">WhatsApp Status · vertical</option>
          </select>
        </label>
        <label>
          TEMA
          <select
            value={theme}
            onChange={e => setTheme(e.target.value as Theme)}
          >
            <option value="editorial">Editorial · Trivia</option>
            <option value="celebratory">Comemorativo · conquista</option>
            <option value="achievement">Conquista especial · medalha</option>
            <option value="ranking">Ranking · destaque</option>
            <option value="seasonal">Sazonal · celebração</option>
            <option value="minimal">Minimalista · foco</option>
          </select>
        </label>
        <label className="color-control">
          COR PRINCIPAL
          <input
            type="color"
            value={primaryColor}
            onChange={e => setPrimaryColor(e.target.value)}
          />
        </label>
        <label className="color-control">
          COR DE DESTAQUE
          <input
            type="color"
            value={accentColor}
            onChange={e => setAccentColor(e.target.value)}
          />
        </label>
      </div>
      <div className="share-message-control">
        <label>
          SUA MENSAGEM <span>{customMessage.length}/120</span>
        </label>
        <textarea
          maxLength={120}
          value={customMessage}
          onChange={e => setCustomMessage(e.target.value)}
          placeholder="Ex.: Mais uma etapa vencida na minha rota!"
        />
      </div>
      <div className="share-grid">
        <div className="share-card share-result-card">
          <div
            className={`share-image-preview ${format === "story" || format === "whatsapp" ? "story-preview" : ""}`}
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={`Card ${formatLabel} do resultado do simulado`}
              />
            ) : (
              <div className="share-image-loading">Gerando seu card...</div>
            )}
          </div>
          <span className="route-label">
            <span /> {editingId ? "EDITANDO CARD" : "RESULTADO DO SIMULADO"} ·{" "}
            {formatLabel.toUpperCase()}
          </span>
          <h2>
            {latest
              ? `${latest.correct}/${latest.total} acertos`
              : "Seu próximo resultado"}
          </h2>
          <p>
            {latest
              ? `${latest.title} · ${latest.minutes} minutos registrados.`
              : "Faça um simulado para liberar um cartão de resultado real."}
          </p>
          <div className="share-actions">
            <Button className="new-primary" onClick={shareImage}>
              {copied === "image-text"
                ? "Mensagem copiada"
                : "Compartilhar imagem"}
            </Button>
            <Button className="paper-button" onClick={saveGallery}>
              {copied === "updated"
                ? "Card atualizado"
                : copied === "saved"
                  ? "Salvo na galeria"
                  : editingId
                    ? "Salvar edição"
                    : "Salvar na galeria"}
            </Button>
            {imageUrl && (
              <a
                className="paper-button share-download"
                href={imageUrl}
                download={`resultado-Trivia-${format}.png`}
              >
                Baixar PNG
              </a>
            )}
          </div>
        </div>
        <div className="share-card share-week">
          <div className="share-orbit">
            {streak}
            <small>dias</small>
          </div>
          <span className="route-label">
            <span /> PROGRESSO SEMANAL
          </span>
          <h2>{streak} dias de consistência</h2>
          <p>
            Compartilhe seu marco semanal e incentive outras pessoas a manterem
            a rota.
          </p>
          <div className="share-actions">
            <Button
              className="new-primary"
              onClick={() => shareText("progress")}
            >
              {copied === "progress-text"
                ? "Progresso copiado"
                : "Compartilhar progresso"}
            </Button>
            <Button
              className="paper-button"
              onClick={() => shareText("progress")}
            >
              Copiar mensagem
            </Button>
          </div>
        </div>
      </div>
      <section className="share-gallery">
        <div className="section-head">
          <div>
            <span className="new-kicker">MEUS CARDS</span>
            <h3>Galeria sincronizada</h3>
          </div>
          <span>
            {gallery.length}/30 salvos
            {user ? " · conta conectada" : " · modo local"}
          </span>
        </div>
        <div className="gallery-filters">
          <select
            value={filterFormat}
            onChange={e => setFilterFormat(e.target.value as Format | "all")}
          >
            <option value="all">Todos os formatos</option>
            <option value="linkedin">LinkedIn</option>
            <option value="twitter">X/Twitter</option>
            <option value="story">Instagram Story</option>
            <option value="whatsapp">WhatsApp Status</option>
          </select>
          <select
            value={filterTheme}
            onChange={e => setFilterTheme(e.target.value as Theme | "all")}
          >
            <option value="all">Todos os temas</option>
            <option value="ranking">Ranking</option>
            <option value="achievement">Conquista</option>
            <option value="seasonal">Sazonal</option>
            <option value="editorial">Editorial</option>
            <option value="celebratory">Comemorativo</option>
            <option value="minimal">Minimalista</option>
          </select>
          <select
            value={filterPeriod}
            onChange={e =>
              setFilterPeriod(e.target.value as "all" | "7" | "30" | "90")
            }
          >
            <option value="all">Qualquer período</option>
            <option value="7">Últimos 7 dias</option>
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
          </select>
        </div>
        {!user && (
          <p className="gallery-login-note">
            Entre na conta para sincronizar seus cards em qualquer dispositivo.
          </p>
        )}
        {filteredGallery.length ? (
          <div className="gallery-grid">
            {filteredGallery.map(item => (
              <article key={item.id}>
                <img
                  src={item.imageData || (item as any).url}
                  alt={`Card salvo ${item.format}`}
                />
                <div>
                  <b>
                    {item.format === "twitter"
                      ? "X/Twitter"
                      : item.format === "whatsapp"
                        ? "WhatsApp Status"
                        : item.format === "story"
                          ? "Instagram Story"
                          : "LinkedIn"}
                  </b>
                  <small>
                    {item.theme} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                  </small>
                  <div className="gallery-actions">
                    <button onClick={() => editCard(item)}>Editar</button>
                    <button onClick={() => duplicate(item)}>Duplicar</button>
                    {(item.theme === "ranking" ||
                      item.theme === "achievement") && (
                      <button onClick={() => publish(item)}>Publicar</button>
                    )}
                    <button onClick={() => remove(item)}>Remover</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="gallery-empty">
            <FileText size={20} />
            <p>
              Seus cards salvos aparecerão aqui para revisitar, editar e
              duplicar.
            </p>
          </div>
        )}
        <section className="ranking-feed">
          <div className="section-head">
            <div>
              <span className="new-kicker">FEED DA COMUNIDADE</span>
              <h3>Conquistas em destaque</h3>
            </div>
            <span>Ranking público</span>
          </div>
          {(feedQuery.data || []).length ? (
            <div className="ranking-feed-grid">
              {(feedQuery.data || []).map(post => (
                <FeedPost
                  key={post.id}
                  post={post}
                  user={user}
                  reactPost={reactPost}
                />
              ))}
            </div>
          ) : (
            <div className="gallery-empty">
              <p>
                Os cards de ranking publicados aparecerão aqui para a
                comunidade.
              </p>
            </div>
          )}
        </section>
      </section>
    </div>
  );
}
