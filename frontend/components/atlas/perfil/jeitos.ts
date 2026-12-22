export type Jeito = "conceitual" | "rigor_formal" | "aplicado_ml" | "competitivo";

/** Como cada objetivo do motor pedagógico entra na frase "Estudo para…". */
export const OBJETIVO: Record<string, string> = {
  enem_vestibulares: "o ENEM e vestibulares",
  concursos_publicos: "concursos públicos",
  concursos_militares: "concursos militares",
  superior_docencia: "a faculdade e a sala de aula",
  data_science_ml: "trabalhar com dados",
  olimpiadas_mat: "olimpíadas de matemática",
  fundamentos_logica_intuicao: "aprender de verdade",
};

export const JEITOS: { id: Jeito; frase: string; dica: string; explica: string }[] = [
  {
    id: "conceitual",
    frase: "que explica o porquê",
    dica: "Fique parado em um vértice. Para quais outros vértices você consegue traçar uma diagonal, e por que não para os vizinhos?",
    explica: "Começa pela figura ou por um caso pequeno. A fórmula vem depois, quando já faz sentido.",
  },
  {
    id: "rigor_formal",
    frase: "que demonstra cada passo",
    dica: "Uma diagonal une dois vértices não consecutivos. Quantos pares de vértices existem, e quantos deles são lados?",
    explica: "Parte das definições e das hipóteses, e cada passo diz qual lema está usando.",
  },
  {
    id: "aplicado_ml",
    frase: "ligada a dados",
    dica: "Monte uma matriz $n \\times n$ que vale $1$ onde há diagonal entre os vértices $i$ e $j$. Por que a simetria conta cada diagonal duas vezes?",
    explica: "Liga o conteúdo a matrizes, probabilidade e modelos, para quem vai usar isso no trabalho.",
  },
  {
    id: "competitivo",
    frase: "que corta caminho",
    dica: "São $\\binom{n}{2}$ ligações no total, menos os $n$ lados. Dá para fechar em uma linha.",
    explica: "Mostra o atalho, o padrão da banca e o que dá para eliminar antes de fazer conta.",
  },
];
