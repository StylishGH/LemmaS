/** Desenhos das ferramentas: traço fino para o que já existe, bola cheia para os pontos. */
const F: Record<string, [string, [number, number][]?]> = {
  mover: ["M6 3l12 9-5.500 1L10 19z"],
  apagar: ["M8 19h11M4.500 14.500L13 6l6 6-6.500 6.500H8.500z"],
  ponto: ["", [[12, 12]]],
  medio: ["M4 18L20 6", [[4, 18], [12, 12], [20, 6]]],
  segmento: ["M5 18L19 6", [[5, 18], [19, 6]]],
  reta: ["M2 20.500L22 3.500", [[8, 15.400], [16, 8.600]]],
  semirreta: ["M5 18L22 3.500", [[5, 18], [14, 10.300]]],
  poligono: ["M5 18L19 16L11 5z", [[5, 18], [19, 16], [11, 5]]],
  circulo: ["M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16", [[12, 12], [17.700, 6.300]]],
  circuloRaio: ["M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16M12 12h8", [[12, 12]]],
  compasso: ["M12 5L6 20M12 5l5 13M12 5V2.500M5 13.500c4 2.500 10 2.500 14-1"],
  circulo3: ["M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16", [[12, 4], [5, 16], [19, 16]]],
  perpendicular: ["M3 18h18M12 21V3M12 14.500h3.500V18"],
  paralela: ["M3 16L17 4M7 20L21 8"],
  mediatriz: ["M4 15h16M12 3v18", [[4, 15], [20, 15]]],
  bissetriz: ["M4 19L17 3M4 19h17M4 19l17-9", [[4, 19]]],
  tangente: ["M12 9a5.500 5.500 0 1 0 0 11a5.500 5.500 0 0 0 0-11M2 9h20", [[12, 9]]],
  anguloDado: ["M4 19L16 4M4 19h17M12 19a8 8 0 0 0-3-6.200", [[4, 19]]],
  distancia: ["M4 8v8M20 8v8M4 12h16M7 9.500L4.500 12L7 14.500M17 9.500l2.500 2.500l-2.500 2.500"],
  angulo: ["M4 19L16 4M4 19h17M12 19a8 8 0 0 0-3-6.200"],
  area: ["M4 19L20 17L12 4zM9 18l5-9M13.500 17.500l3-5"],
  desfaz: ["M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H9"],
  refaz: ["M16 5l4 4l-4 4M20 9H10a5 5 0 0 0 0 10h5"],
  passos: ["M9 6h11M9 12h11M9 18h11", [[4.500, 6], [4.500, 12], [4.500, 18]]],
  cheia: ["M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"],
  menor: ["M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"],
  fecha: ["M5 5l14 14M19 5L5 19"],
  mais: ["M12 5v14M5 12h14"],
  menos: ["M5 12h14"],
  enquadra: ["M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M9 12h6M12 9v6"],
  grade: ["M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16"],
  ima: ["M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4"],
};

export function Icone({ nome }: { nome: string }) {
  const [d, bolas = []] = F[nome] ?? [""];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d && <path d={d} />}
      {bolas.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r="2.200" fill="currentColor" stroke="none" />
      ))}
    </svg>
  );
}
