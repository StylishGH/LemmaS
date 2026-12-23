import { MathText } from "@/components/math/MathDisplay";
import s from "./resolver/resolver.module.css";

interface Props {
  alternativas: Record<string, string>;
  comImagens?: boolean;
  /** A letra marcada. */
  resposta?: string;
  /** Só existe depois de conferir ou de abrir o gabarito. */
  letraCerta?: string;
  /** A resposta marcada já foi conferida. */
  conferida?: boolean;
  travada?: boolean;
  aoMarcar: (letra: string) => void;
}

/** As alternativas de uma questão de marcar, iguais no banco e na tela de resolver. */
export function Alternativas({ alternativas, comImagens, resposta, letraCerta, conferida, travada, aoMarcar }: Props) {
  return (
    <div className={s.alternativas} data-imagens={comImagens || undefined} role="group" aria-label="Alternativas">
      {Object.entries(alternativas).map(([letra, texto]) => {
        const escolhida = resposta === letra;
        const certa = letraCerta === letra;
        return (
          <button
            key={letra}
            type="button"
            aria-pressed={escolhida}
            data-escolhida={(escolhida && !conferida) || undefined}
            data-errada={(escolhida && conferida && !certa) || undefined}
            data-certa={certa || undefined}
            disabled={travada}
            onClick={() => aoMarcar(letra)}
          >
            <i>{letra}</i>
            <MathText text={texto} />
            {letraCerta && (certa || escolhida) && <em>{certa ? (escolhida ? "você acertou" : "gabarito") : "sua resposta"}</em>}
          </button>
        );
      })}
    </div>
  );
}
