export async function generateShareCard(
  kind: "result" | "progress",
  payload: {
    score: number;
    correct: number;
    total: number;
    title: string;
    minutes: number;
    streak: number;
  },
  format: "story" | "linkedin" | "whatsapp" | "twitter",
  theme:
    | "editorial"
    | "celebratory"
    | "minimal"
    | "achievement"
    | "ranking"
    | "seasonal",
  customMessage: string,
  primaryColor: string,
  accentColor: string
) {
  const dimensions =
    format === "story" || format === "whatsapp"
      ? { width: 1080, height: 1920 }
      : format === "twitter"
        ? { width: 1600, height: 900 }
        : { width: 1200, height: 627 };
  const canvas = document.createElement("canvas");
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");
  const isVertical = dimensions.height > dimensions.width;
  const left = isVertical ? 92 : 82;
  const top = isVertical ? 120 : 78;
  const palette =
    theme === "celebratory"
      ? {
          start: primaryColor,
          end: accentColor,
          ink: "#fff",
          soft: "#f5ca82",
          accent: accentColor,
        }
      : theme === "achievement"
        ? {
            start: "#4b2b5e",
            end: "#d36b52",
            ink: "#fff",
            soft: "#f7dba6",
            accent: "#f0bd63",
          }
        : theme === "ranking"
          ? {
              start: "#203f5c",
              end: "#5c8fb1",
              ink: "#fff",
              soft: "#d5e8f1",
              accent: "#f0bd63",
            }
          : theme === "seasonal"
            ? {
                start: "#6c3246",
                end: "#db7057",
                ink: "#fff",
                soft: "#ffe0b9",
                accent: "#f4b35f",
              }
            : theme === "minimal"
              ? {
                  start: "#f7f4ed",
                  end: "#eee9dc",
                  ink: primaryColor,
                  soft: "#68766f",
                  accent: accentColor,
                }
              : {
                  start: primaryColor,
                  end: accentColor,
                  ink: "#fff",
                  soft: "#c8ddd5",
                  accent: "#e6b36c",
                };
  const gradient = ctx.createLinearGradient(
    0,
    0,
    dimensions.width,
    dimensions.height
  );
  gradient.addColorStop(0, palette.start);
  gradient.addColorStop(1, palette.end);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, dimensions.width, dimensions.height);
  ctx.globalAlpha = theme === "minimal" ? 0.08 : 0.2;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;
  [180, 390, 640].forEach((radius, index) => {
    ctx.beginPath();
    ctx.arc(
      dimensions.width - 40 - index * 100,
      40 + index * 170,
      radius * (isVertical ? 1.55 : 1),
      0,
      Math.PI * 2
    );
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#db7057";
  ctx.beginPath();
  ctx.arc(left + 28, top, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "700 25px Arial";
  ctx.fillText("α", left + 19, top + 9);
  ctx.font = "700 26px Arial";
  ctx.fillText("Trivia", left + 71, top + 5);
  ctx.fillStyle = palette.soft;
  ctx.font = "600 13px Arial";
  ctx.fillText("uma via para cada conquista", left + 72, top + 29);
  const sectionY = isVertical ? 390 : 168;
  ctx.fillStyle = palette.accent;
  ctx.font = "700 18px Arial";
  ctx.fillText(
    kind === "result" ? "RESULTADO DO SIMULADO" : "PROGRESSO SEMANAL",
    left,
    sectionY
  );
  ctx.fillStyle = palette.ink;
  ctx.font = `700 ${isVertical ? 72 : 62}px Georgia`;
  ctx.fillText(
    kind === "result"
      ? `${payload.score}% de acerto`
      : `${payload.streak} dias de consistência`,
    left,
    sectionY + (isVertical ? 130 : 102)
  );
  ctx.font = `400 ${isVertical ? 30 : 28}px Arial`;
  ctx.fillStyle = palette.soft;
  ctx.fillText(
    kind === "result"
      ? payload.title
      : "Minha rota de aprovação está avançando.",
    left + 2,
    sectionY + (isVertical ? 190 : 154)
  );
  ctx.font = `700 ${isVertical ? 34 : 30}px Arial`;
  ctx.fillStyle = palette.ink;
  if (kind === "result") {
    ctx.fillText(
      `${payload.correct}/${payload.total} questões`,
      left,
      sectionY + (isVertical ? 310 : 232)
    );
    ctx.fillText(
      `${payload.minutes} min de foco`,
      left,
      sectionY + (isVertical ? 370 : 282)
    );
  } else
    ctx.fillText(
      "A consistência vence a ansiedade.",
      left,
      sectionY + (isVertical ? 310 : 232)
    );
  if (customMessage.trim()) {
    ctx.font = `italic ${isVertical ? 29 : 25}px Georgia`;
    ctx.fillStyle = palette.ink;
    const words = customMessage.trim().split(/\s+/);
    let line = "";
    let y = sectionY + (isVertical ? 500 : 370);
    const max = isVertical ? 850 : 900;
    for (const word of words) {
      const test = `${line} ${word}`.trim();
      if (ctx.measureText(test).width > max) {
        ctx.fillText(line, left, y);
        line = word;
        y += isVertical ? 42 : 36;
      } else line = test;
    }
    if (line) ctx.fillText(line, left, y);
  }
  if (theme === "celebratory") {
    ctx.fillStyle = palette.accent;
    [0, 1, 2, 3, 4, 5].forEach(i => {
      ctx.beginPath();
      ctx.arc(
        left + 20 + i * 150,
        sectionY - 70 + (i % 2) * 30,
        5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    });
  }
  const badgeY = isVertical ? dimensions.height - 250 : dimensions.height - 105;
  ctx.fillStyle = theme === "minimal" ? palette.accent : "#db7057";
  ctx.beginPath();
  ctx.roundRect(left, badgeY, 190, 54, 27);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "700 17px Arial";
  ctx.fillText("#TRIVIA", left + 32, badgeY + 34);
  ctx.fillStyle = palette.soft;
  ctx.font = "400 18px Arial";
  ctx.fillText("Estude com direção · Trivia", left, dimensions.height - 48);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      blob =>
        blob
          ? resolve(blob)
          : reject(new Error("Não foi possível gerar a imagem")),
      "image/png"
    )
  );
}
