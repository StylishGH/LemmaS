/**
 * Símbolos prontos para quem não quer pôr o rosto. Cada um é uma figura da matemática
 * desenhada como as constelações do mapa: pontos ligados por traços, num quadro de 100 por 100.
 */
type Ponto = [number, number];

export interface Simbolo {
  id: string;
  nome: string;
  fundo: string;
  traco: string;
  /** Cada linha é uma sequência de pontos ligados. */
  linhas: Ponto[][];
  /** Só estes viram bolinha. */
  pontos: Ponto[];
  destaque: Ponto;
}

const TINTA = "#0b0e13";
const PAPEL = "#eef1f4";
const LARANJA = "#f5320a";
const AMARELO = "#ffc629";
const AZUL = "#1d53d8";

const arco = (n: number, f: (t: number) => Ponto): Ponto[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const volta = Math.PI * 2;
const noCirculo = (t: number, r: number): Ponto => [50 + r * Math.cos(t), 50 - r * Math.sin(t)];

const pentagono = [0, 1, 2, 3, 4].map((i) => noCirculo(volta / 4 + (i * volta) / 5, 30));

export const SIMBOLOS: Simbolo[] = [
  {
    id: "triangulo",
    nome: "Triângulo retângulo",
    fundo: TINTA,
    traco: PAPEL,
    linhas: [[[28, 24], [28, 72], [76, 72], [28, 24]]],
    pontos: [[28, 24], [76, 72]],
    destaque: [28, 72],
  },
  {
    id: "parabola",
    nome: "Parábola",
    fundo: AMARELO,
    traco: TINTA,
    linhas: [arco(24, (t) => [22 + 56 * t, 72 - 46 * (2 * t - 1) ** 2])],
    pontos: [[22, 26], [78, 26]],
    destaque: [50, 72],
  },
  {
    id: "seno",
    nome: "Onda do seno",
    fundo: AZUL,
    traco: PAPEL,
    linhas: [arco(32, (t) => [16 + 68 * t, 50 - 22 * Math.sin(volta * t)])],
    pontos: [[16, 50], [67, 72], [84, 50]],
    destaque: [33, 28],
  },
  {
    id: "circulo",
    nome: "Círculo e raio",
    fundo: PAPEL,
    traco: TINTA,
    linhas: [arco(48, (t) => noCirculo(volta * t, 30)), [[50, 50], noCirculo(Math.PI / 4, 30)]],
    pontos: [[50, 50]],
    destaque: noCirculo(Math.PI / 4, 30),
  },
  {
    id: "estrela",
    nome: "Pentagrama",
    fundo: LARANJA,
    traco: PAPEL,
    linhas: [[0, 2, 4, 1, 3, 0].map((i) => pentagono[i])],
    pontos: pentagono.slice(1),
    destaque: pentagono[0],
  },
  {
    id: "espiral",
    nome: "Espiral",
    fundo: TINTA,
    traco: AMARELO,
    linhas: [arco(60, (t) => noCirculo(volta * 2.25 * t, 2 + 31 * t))],
    pontos: [[50, 50]],
    destaque: noCirculo(volta * 2.25, 33),
  },
  {
    id: "cubo",
    nome: "Cubo",
    fundo: PAPEL,
    traco: AZUL,
    linhas: [
      [[50, 20], [76, 35], [76, 65], [50, 80], [24, 65], [24, 35], [50, 20]],
      [[24, 35], [50, 50], [76, 35]],
      [[50, 50], [50, 80]],
    ],
    pontos: [[50, 20], [76, 65], [24, 65]],
    destaque: [50, 50],
  },
  {
    id: "rede",
    nome: "Rede de pontos",
    fundo: AZUL,
    traco: AMARELO,
    linhas: [[[26, 30], [72, 26], [78, 66], [34, 76], [26, 30], [52, 50], [72, 26]], [[34, 76], [52, 50], [78, 66]]],
    pontos: [[26, 30], [72, 26], [78, 66], [34, 76]],
    destaque: [52, 50],
  },
];

/** Vira imagem no mesmo formato da foto enviada, para o site todo tratar os dois do mesmo jeito. */
export function desenharSimbolo(simbolo: Simbolo, lado = 128): string | null {
  const tela = document.createElement("canvas");
  tela.width = tela.height = lado;
  const c = tela.getContext("2d");
  if (!c) return null;
  c.scale(lado / 100, lado / 100);
  c.fillStyle = simbolo.fundo;
  c.fillRect(0, 0, 100, 100);
  c.strokeStyle = simbolo.traco;
  c.lineWidth = 4;
  c.lineJoin = c.lineCap = "round";
  for (const linha of simbolo.linhas) {
    c.beginPath();
    linha.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  const bola = ([x, y]: Ponto, raio: number, cor: string) => {
    c.beginPath();
    c.arc(x, y, raio, 0, volta);
    c.fillStyle = cor;
    c.fill();
  };
  for (const p of simbolo.pontos) bola(p, 5, simbolo.traco);
  // O ponto que a pessoa procura, como no símbolo do LemmaS
  bola(simbolo.destaque, 8, simbolo.fundo === LARANJA ? TINTA : LARANJA);
  return tela.toDataURL("image/webp", 0.9);
}
