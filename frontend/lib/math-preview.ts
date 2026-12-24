export type MathPreviewPart = { type: "text" | "inline" | "block"; content: string };

/** Truncate prose while keeping explicitly delimited formulas atomic. */
export function mathPreviewParts(text: string, limit = 140): MathPreviewPart[] {
  const parts: MathPreviewPart[] = [];
  const pattern = /\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|(?<![\\R$])\$(?!\$)((?:\\.|[^$\\])+)\$/g;
  let cursor = 0;
  let consumed = 0;
  const appendText = (value: string) => {
    const available = Math.max(0, limit - consumed);
    // Para na última palavra inteira: "dete…" não diz nada
    const cortou = /\S/.test(value[available] ?? " ") && available > 0;
    const content = cortou ? value.slice(0, available).replace(/(\s)\S*$/, "$1") : value.slice(0, available);
    if (content) parts.push({ type: "text", content });
    consumed += content.length;
    return content.length === value.length;
  };
  for (const match of text.matchAll(pattern)) {
    if (!appendText(text.slice(cursor, match.index))) break;
    if (consumed >= limit) break;
    parts.push({
      type: match[1] !== undefined || match[2] !== undefined ? "block" : "inline",
      content: match[1] ?? match[2] ?? match[3] ?? match[4],
    });
    consumed += match[0].length;
    cursor = match.index + match[0].length;
    if (consumed >= limit) break;
  }
  if (consumed < limit) appendText(text.slice(cursor));
  if (consumed < text.length) {
    // "pontos , …" e "sólido de …": nada pendurado antes das reticências
    const ultima = parts.at(-1);
    if (ultima?.type === "text") {
      ultima.content = ultima.content.replace(/[\s,;:]+$/, "");
      if (!ultima.content) parts.pop();
    }
    parts.push({ type: "text", content: "…" });
  }
  return parts;
}
