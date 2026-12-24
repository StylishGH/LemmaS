/**
 * Cliente utilitário de alta performance para inferência com Google Gemini API.
 * Utiliza o endpoint REST oficial v1beta com cascata resiliente de modelos leves.
 * Diretrizes: Latência < 2.5s, suporte a JSON estruturado e Visão Multimodal (OCR).
 */

const GEMINI_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
  "gemini-3-flash-preview",
];

export interface GeminiContentOptions {
  prompt: string;
  systemInstruction?: string;
  jsonOutput?: boolean;
  inlineImage?: {
    mimeType: string;
    base64Data: string;
  };
  /** Figura da questão, separada da foto do caderno. */
  figura?: { mimeType: string; base64Data: string };
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  /** Tempo total para a cascata. Texto longo (explicação, comparação) não cabe nos cortes curtos de timeoutMs. */
  prazoMs?: number;
  /** Questão sem gabarito para conferir, ou com figura: começa pelo modelo mais forte e deixa pensar antes de responder. */
  pensar?: boolean;
}

/** O que mais acertou nas questões sem gabarito, medido em 22/12/2026. */
const MODELO_QUE_PENSA = "gemini-3-flash-preview";

export interface GeminiResponse {
  text: string;
  model: string;
  tokens?: {
    prompt: number;
    completion: number;
    total: number;
  };
}

export async function generateGeminiContent(
  options: GeminiContentOptions
): Promise<GeminiResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY não configurada no ambiente.");
  }

  const {
    prompt,
    systemInstruction,
    jsonOutput = false,
    inlineImage,
    figura,
    temperature = 0.2,
    maxTokens = 2048,
    timeoutMs = 10000,
    prazoMs,
    pensar = false,
  } = options;

  const effectiveMaxTokens = jsonOutput ? Math.max(maxTokens, 1536) : maxTokens;
  const modelos = pensar ? [MODELO_QUE_PENSA, ...GEMINI_MODELS.filter((m) => m !== MODELO_QUE_PENSA)] : GEMINI_MODELS;

  const inicio = Date.now();
  // Com prazo, o primeiro modelo pode usar até 65% dele; os outros ficam com o que sobrar
  const limiteDoModelo = (idx: number) => {
    if (!prazoMs) return idx === 0 ? Math.min(timeoutMs, 5500) : Math.min(timeoutMs, 4000);
    const resta = prazoMs - (Date.now() - inicio);
    return Math.round(idx === 0 ? resta * 0.65 : resta);
  };

  let lastError: Error | null = null;
  const falhas: string[] = [];

  for (let idx = 0; idx < modelos.length; idx++) {
    const model = modelos[idx];
    const perModelTimeoutMs = limiteDoModelo(idx);
    if (idx > 0 && prazoMs && perModelTimeoutMs < prazoMs * 0.1) break;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const parts: any[] = [];
      if (inlineImage && inlineImage.base64Data) {
        parts.push({
          inlineData: {
            mimeType: inlineImage.mimeType || "image/png",
            data: inlineImage.base64Data,
          },
        });
      }
      if (figura) parts.push({ text: "Figura da questão:" }, { inlineData: { mimeType: figura.mimeType, data: figura.base64Data } });
      parts.push({ text: prompt });

      const payload: any = {
        contents: [{ parts }],
        generationConfig: {
          temperature,
          // O raciocínio também gasta deste limite
          maxOutputTokens: pensar ? effectiveMaxTokens + 6144 : effectiveMaxTokens,
          ...(jsonOutput ? { response_mime_type: "application/json" } : {}),
          ...(pensar || model.includes("gemini-3")
            ? { thinkingConfig: pensar ? { thinkingLevel: "low" } : { thinkingLevel: "minimal" } }
            : {}),
        },
      };

      if (systemInstruction) {
        payload.system_instruction = {
          parts: [{ text: systemInstruction }],
        };
      }

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(perModelTimeoutMs),
        cache: "no-store",
      });

      if (!res.ok) {
        const errorText = await res.text();
        // Se 400/404/429/503, tenta o próximo modelo na cascata
        if ([400, 404, 429, 503].includes(res.status)) {
          lastError = new Error(`Gemini HTTP ${res.status}: ${errorText.slice(0, 200)}`);
          falhas.push(`${model} HTTP ${res.status}`);
          continue;
        }
        throw new Error(`Gemini falhou com status ${res.status}: ${errorText.slice(0, 300)}`);
      }

      const data = await res.json();
      const candidate = data.candidates?.[0];
      const candidateParts = candidate?.content?.parts || [];
      const textPart = candidateParts.find((p: any) => p.text && !p.thought) || candidateParts[0];
      const text = textPart?.text || "";

      if (!text) {
        throw new Error("Gemini retornou conteúdo vazio.");
      }

      const usage = data.usageMetadata;
      return {
        text: text.trim(),
        model,
        tokens: usage
          ? {
              prompt: usage.promptTokenCount || 0,
              completion: usage.candidatesTokenCount || 0,
              total: usage.totalTokenCount || 0,
            }
          : undefined,
      };
    } catch (err: any) {
      lastError = err;
      if (err.name === "TimeoutError" || err.name === "AbortError") {
        lastError = new Error(`Timeout de inferência no modelo ${model} (${perModelTimeoutMs}ms)`);
      }
      falhas.push(`${model} ${lastError?.message ?? "erro"}`);
      // Continua para o próximo modelo na cascata
    }
  }

  // O registro precisa mostrar por que cada modelo falhou, não só o último
  throw lastError ? new Error(falhas.join(" | ")) : new Error("Falha em todos os modelos da cascata Gemini.");
}
