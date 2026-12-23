"use client";

import { useState } from "react";
import { MathText } from "@/components/math/MathDisplay";
import s from "@/components/atlas/opinioes.module.css";

interface AIModelOpinion {
  name: string;
  role: string;
  content: string;
}

const EXEMPLO = "Dado um triângulo retângulo ABC com catetos de medidas 6 cm e 8 cm, determine o raio da circunferência inscrita (incentro).";

export default function OpinioesPage() {
  const [problemText, setProblemText] = useState<string>(EXEMPLO);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  /** Enunciado que gerou os dois caminhos na tela. Nulo enquanto é o exemplo. */
  const [comparado, setComparado] = useState<string | null>(null);

  const [modelA, setModelA] = useState<AIModelOpinion>({
    name: "Rigor",
    role: "Demonstração",
    content:
      "### Parta das áreas\nLigue o incentro $I$ aos três vértices. O triângulo se divide em $AIB$, $BIC$ e $CIA$, todos com altura $r$:\n$$S = \\frac{a r}{2} + \\frac{b r}{2} + \\frac{c r}{2} = p \\cdot r$$\nonde $p$ é o semiperímetro. Logo $r = \\frac{S}{p}$.\n\n### Meça o triângulo\n- Hipotenusa, por Pitágoras: $\\sqrt{6^2 + 8^2} = 10\\text{ cm}$.\n- Área: $S = \\frac{6 \\cdot 8}{2} = 24\\text{ cm}^2$.\n- Semiperímetro: $p = \\frac{6 + 8 + 10}{2} = 12\\text{ cm}$.\n\n### Conclua\n$$r = \\frac{24}{12} = 2\\text{ cm}$$\nO ângulo reto só serviu para medir os lados e a área. A relação $S = p \\cdot r$ vale para qualquer polígono que tenha circunferência inscrita.",
  });

  const [modelB, setModelB] = useState<AIModelOpinion>({
    name: "Atalho",
    role: "Prova com tempo",
    content:
      "### Reconheça a escala\nCatetos $6$ e $8$ são o dobro de $3$ e $4$. No triângulo $3$, $4$, $5$ o raio inscrito é $1$, então aqui ele dobra:\n$$r = 2 \\cdot 1 = 2\\text{ cm}$$\n\n### Se não reconhecer\nNo ângulo reto, os dois raios formam um quadrado de lado $r$. O que sobra dos catetos se encaixa na hipotenusa:\n$$(6 - r) + (8 - r) = 10$$\nDaí sai a conta que vale para todo triângulo retângulo:\n$$r = \\frac{b + c - a}{2} = \\frac{6 + 8 - 10}{2} = 2\\text{ cm}$$",
  });

  const [sintese, setSintese] = useState<string>(
    "O primeiro caminho explica por que o raio existe e serve para qualquer polígono com circunferência inscrita. O segundo só vale para triângulo retângulo, mas resolve em uma linha. Na prova, use o atalho; para saber quando ele falha, entenda o primeiro."
  );

  async function handleCompare() {
    if (!problemText.trim()) return;
    setErrorMsg(null);
    setLoading(true);

    // Timeout próprio: sem ele, um serviço cognitivo lento deixa a página
    // esperando até a função da Vercel morrer sem resposta, e o usuário só
    // via o erro genérico de conexão. Com 40s, o erro passa a ser explícito.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 40000);

    try {
      const res = await fetch("/api/ai/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enunciado: problemText }),
        signal: controller.signal,
      });

      const text = await res.text();
      let data: any = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      if (res.ok && data) {
        if (data.model_a) setModelA(data.model_a);
        if (data.model_b) setModelB(data.model_b);
        if (data.sintese) setSintese(data.sintese);
        setComparado(problemText);
      } else if (res.status === 503) {
        setErrorMsg(
          data?.error ||
            "A segunda opinião está fora do ar agora. Tente de novo em alguns minutos."
        );
      } else {
        setErrorMsg(data?.error || "Não deu para comparar agora. Tente de novo.");
      }
    } catch (err: any) {
      if (err?.name === "AbortError") {
        setErrorMsg(
          "Demorou demais e a comparação parou. Tente de novo."
        );
      } else {
        setErrorMsg("Sem conexão com o servidor. Confira a internet e tente de novo.");
      }
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  return (
    <div className="at-pagina">
      <h1 className="at-titulo">Dois caminhos para a mesma questão</h1>
      <p className="mt-4 max-w-[62ch]">Escreva um enunciado e veja a IA resolver de dois jeitos: demonstrando cada passo e cortando caminho.</p>

      <div className="mt-7 max-w-3xl">
        <label className="at-campo">
          Enunciado
          <textarea className="at-entrada" rows={3} value={problemText} onChange={(e) => setProblemText(e.target.value)} />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={handleCompare}
            disabled={loading || !problemText.trim()}
            className="at-botao disabled:cursor-not-allowed"
          >
            {loading ? "Resolvendo dos dois jeitos…" : "Comparar"}
          </button>
          <span role="status">{loading && "Costuma levar alguns segundos."}</span>
        </div>
        {errorMsg && (
          <p role="alert" data-erro className="at-aviso mt-4">
            {errorMsg}
          </p>
        )}
      </div>

      <section className={s.resposta} aria-busy={loading}>
        <div className={s.origem}>
          <p>{comparado === null ? "Exemplo escrito por nós" : "Escrito pela IA, pode ter erro. Confira as contas."}</p>
          <p className="font-medium">
            <MathText text={comparado ?? EXEMPLO} />
          </p>
        </div>
        <div className={s.lados}>
          <article>
            <h2>Demonstrando</h2>
            <div className={s.texto}>
              <MathText text={modelA.content} />
            </div>
          </article>
          <article>
            <h2>Cortando caminho</h2>
            <div className={s.texto}>
              <MathText text={modelB.content} />
            </div>
          </article>
        </div>
        {sintese && (
          <div className={s.sintese}>
            <h2>Qual usar</h2>
            <div className="mt-2 max-w-[65ch]">
              <MathText text={sintese} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
