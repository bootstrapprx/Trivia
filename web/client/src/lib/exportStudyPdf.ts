export function exportStudyPdf(title: string, body: string) {
  const popup = window.open("", "_blank", "width=800,height=700");
  if (!popup) return;
  const doc = popup.document;
  doc.title = title;
  const style = doc.createElement("style");
  style.textContent =
    "body{font-family:Georgia,serif;padding:40px;color:#243f3a}h1{font-size:28px}p{font:14px Arial;line-height:1.6;white-space:pre-wrap}";
  doc.head.replaceChildren(style);
  const h1 = doc.createElement("h1");
  h1.textContent = title;
  const content = doc.createElement("p");
  content.textContent = body;
  const footer = doc.createElement("p");
  footer.textContent = "Exportado da Trivia para estudo offline.";
  doc.body.replaceChildren(h1, content, footer);
  popup.focus();
  popup.print();
}
