import { RETRATO } from "./portfolio-dados";

/** Cores da abertura, que é escura nos dois temas. */
const CLARO = "#eef1f4";
const VERMELHO = "#ff5a36";
const APAGADO = "#5b6675";

export interface NomeNoCampo {
  nome: string;
  x: number;
}

/** Desenha um ponto por questão, em blocos por matéria. Em tela estreita os blocos ficam deitados. */
export function criarCampo(tela: HTMLCanvasElement, aoMontar: (nomes: NomeNoCampo[]) => void) {
  const g = tela.getContext("2d");
  if (!g) return null;
  const parado = matchMedia("(prefers-reduced-motion: reduce)");
  let pontos: { x: number; y: number; tipo: "bom" | "enchimento" | "vazio"; bloco: number }[] = [];
  let blocos: [inicio: number, fim: number][] = [];
  let largura = 0;
  let altura = 0;
  let passo = 4;
  let deitado = false;
  let destino = 0;
  let avanco = 0;
  let aceso: number | null = null;
  let quadro = 0;

  function pintar() {
    if (!g) return;
    g.clearRect(0, 0, largura, altura);
    const raio = passo * 0.37;
    const limite = avanco * (deitado ? altura : largura);
    const grupos: Record<string, typeof pontos> = { [CLARO]: [], [VERMELHO]: [], [APAGADO]: [] };
    for (const q of pontos) {
      const revelado = q.tipo === "enchimento" && (deitado ? q.y : q.x) <= limite;
      grupos[q.tipo === "vazio" ? APAGADO : revelado ? VERMELHO : CLARO].push(q);
    }
    for (const [cor, lista] of Object.entries(grupos)) {
      g.fillStyle = cor;
      for (const forte of [true, false]) {
        g.globalAlpha = forte ? 1 : 0.32;
        g.beginPath();
        for (const q of lista) {
          if ((aceso === null || q.bloco === aceso) !== forte) continue;
          g.moveTo(q.x + raio, q.y);
          g.arc(q.x, q.y, raio, 0, 2 * Math.PI);
        }
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }

  function montar() {
    if (!g) return;
    ({ width: largura, height: altura } = tela.getBoundingClientRect());
    if (!largura || !altura) return;
    const densidade = Math.min(devicePixelRatio || 1, 3);
    tela.width = largura * densidade;
    tela.height = altura * densidade;
    g.setTransform(densidade, 0, 0, densidade, 0, 0);
    deitado = largura < 640;
    const comprimento = deitado ? altura : largura;
    const espessura = deitado ? largura : altura;
    const vao = deitado ? 7 : 12;
    // O maior passo em que todos os blocos cabem lado a lado
    const ocupa = (p: number) => RETRATO.reduce((soma, [, n]) => soma + Math.ceil(n / Math.floor(espessura / p)) * p, vao * (RETRATO.length - 1));
    for (passo = 9; passo > 1 && ocupa(passo) > comprimento; ) passo -= 0.02;
    const porFila = Math.floor(espessura / passo);
    let inicio = 0;
    pontos = [];
    blocos = [];
    RETRATO.forEach(([, n, enchimento, vazias], bloco) => {
      const filas = Math.ceil(n / porFila);
      for (let k = 0; k < n; k++) {
        const ao = inicio + ((k % filas) + 0.5) * passo;
        const fundo = (Math.floor(k / filas) + 0.5) * passo;
        const tipo = k < enchimento ? "enchimento" : k >= n - vazias ? "vazio" : "bom";
        pontos.push({ x: deitado ? fundo : ao, y: deitado ? ao : altura - fundo, tipo, bloco });
      }
      blocos.push([inicio, inicio + filas * passo]);
      inicio += filas * passo + vao;
    });
    // Só entra o nome que cabe embaixo do próprio bloco. O resto aparece ao passar o mouse.
    const nomes: NomeNoCampo[] = [];
    if (!deitado) {
      g.font = `16px ${getComputedStyle(tela).fontFamily}`;
      RETRATO.forEach(([nome], i) => {
        const [x, fim] = blocos[i];
        if (g.measureText(nome).width <= fim - x + 6) nomes.push({ nome, x });
      });
    }
    aoMontar(nomes);
    pintar();
  }

  const olho = new ResizeObserver(montar);
  olho.observe(tela);
  let vivo = true;
  document.fonts.ready.then(() => vivo && montar());

  return {
    revelar(achado: boolean) {
      destino = achado ? 1 : 0;
      cancelAnimationFrame(quadro);
      const origem = avanco;
      const comeco = performance.now();
      const andar = (agora: number) => {
        const u = parado.matches ? 1 : Math.min(1, Math.max(0, (agora - comeco) / 1100));
        avanco = origem + (destino - origem) * (1 - (1 - u) ** 3);
        pintar();
        if (u < 1) quadro = requestAnimationFrame(andar);
      };
      quadro = requestAnimationFrame(andar);
    },
    acender(bloco: number | null) {
      if (bloco === aceso) return;
      aceso = bloco;
      pintar();
    },
    blocoEm(clientX: number, clientY: number) {
      const r = tela.getBoundingClientRect();
      const p = deitado ? clientY - r.y : clientX - r.x;
      const i = blocos.findIndex(([a, b]) => p >= a - 6 && p <= b + 6);
      return i < 0 ? null : i;
    },
    fim() {
      vivo = false;
      olho.disconnect();
      cancelAnimationFrame(quadro);
    },
  };
}
