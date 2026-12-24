"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import g from "./geometria.module.css";

interface GeometricCompassBoardProps {
  onClose?: () => void;
  initialCommands?: string[];
  onCommandsChange?: (commands: string[]) => void;
  className?: string;
  isFocusMode?: boolean;
}

declare global {
  interface Window {
    GGBApplet?: any;
    [key: string]: any;
  }
}

const PRESET_CONSTRUCTIONS = [
  {
    nome: "Quadro em branco",
    descricao: "Comece uma nova construção euclidiana do zero com régua e compasso.",
    comandos: [],
  },
  {
    nome: "Mediatriz de um segmento",
    descricao: "Construção clássica da reta mediatriz perpendicular ao segmento AB.",
    comandos: [
      "A = (-3, 0)",
      "B = (3, 0)",
      "s = Segment(A, B)",
      "c1 = Circle(A, 4)",
      "c2 = Circle(B, 4)",
      "P = Intersect(c1, c2, 1)",
      "Q = Intersect(c1, c2, 2)",
      "mediatriz = Line(P, Q)",
      "M = Midpoint(A, B)",
    ],
  },
  {
    nome: "Triângulo 6, 8, 10 e a altura",
    descricao: "Relações métricas no triângulo retângulo e projeções ortogonais.",
    comandos: [
      "A = (0, 0)",
      "B = (8, 0)",
      "C = (0, 6)",
      "t = Polygon(A, B, C)",
      "h = PerpendicularLine(A, Line(B, C))",
      "H = Intersect(h, Line(B, C))",
      "alt = Segment(A, H)",
    ],
  },
  {
    nome: "Incentro e círculo inscrito",
    descricao: "Interseção das bissetrizes internas e circunferência inscrita.",
    comandos: [
      "A = (-4, -2)",
      "B = (4, -2)",
      "C = (0, 4)",
      "tri = Polygon(A, B, C)",
      "b1 = AngleBisector(B, A, C)",
      "b2 = AngleBisector(A, B, C)",
      "I = Intersect(b1, b2)",
      "r = PerpendicularLine(I, Line(A, B))",
      "T = Intersect(r, Line(A, B))",
      "inscribed = Circle(I, T)",
    ],
  },
  {
    nome: "Ângulo inscrito e ângulo central",
    descricao: "O ângulo central é o dobro de qualquer ângulo inscrito que subtende o mesmo arco.",
    comandos: [
      "O = (0, 0)",
      "circ = Circle(O, 4)",
      "A = Point(circ, 0.1)",
      "B = Point(circ, 0.4)",
      "P = Point(circ, 0.8)",
      "segOA = Segment(O, A)",
      "segOB = Segment(O, B)",
      "segPA = Segment(P, A)",
      "segPB = Segment(P, B)",
      "angCentral = Angle(A, O, B)",
      "angInscrito = Angle(A, P, B)",
    ],
  },
];

const Icone = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function GeometricCompassBoard({
  onClose,
  initialCommands,
  onCommandsChange,
  className = "",
  isFocusMode = false,
}: GeometricCompassBoardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appletParentRef = useRef<HTMLDivElement>(null);
  const appletId = useRef(`ggb-applet-${Math.random().toString(36).substring(2, 9)}`).current;
  const initializedRef = useRef(false);
  const onCommandsChangeRef = useRef(onCommandsChange);
  const initialCommandsRef = useRef(initialCommands);

  useEffect(() => {
    onCommandsChangeRef.current = onCommandsChange;
  }, [onCommandsChange]);

  useEffect(() => {
    initialCommandsRef.current = initialCommands;
  }, [initialCommands]);

  const [appletLoaded, setAppletLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showScriptPanel, setShowScriptPanel] = useState(false);
  const [customCommand, setCustomCommand] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<number>(0);
  const [scriptLog, setScriptLog] = useState<string[]>([]);
  const [useIframeFallback, setUseIframeFallback] = useState(false);

  const isFullHeight = isFocusMode || className.includes("h-full");

  // Executa comando no GeoGebra
  const runGGBCommand = useCallback((cmd: string) => {
    if (!cmd || !cmd.trim()) return;
    const trimmed = cmd.trim();
    try {
      const ggbApplet = window[appletId];
      if (ggbApplet && typeof ggbApplet.evalCommand === "function") {
        ggbApplet.evalCommand(trimmed);
        setScriptLog((prev) => [...prev.slice(-15), `✓ ${trimmed}`]);
      } else {
        console.warn("Applet GeoGebra ainda não inicializado para executar:", trimmed);
      }
    } catch (err) {
      console.error("Erro ao executar comando GeoGebra:", err);
      setScriptLog((prev) => [...prev.slice(-15), `✗ Erro: ${trimmed}`]);
    }
  }, [appletId]);

  // Executa lote de comandos com reset prévio determinístico
  const runBatchCommands = useCallback((commands: string[]) => {
    const ggbApplet = window[appletId];
    if (ggbApplet) {
      if (typeof ggbApplet.newConstruction === "function") {
        ggbApplet.newConstruction();
      } else if (typeof ggbApplet.reset === "function") {
        ggbApplet.reset();
      }
    }
    if (!commands || commands.length === 0) {
      setScriptLog([]);
      return;
    }
    const newLogs: string[] = [];
    commands.forEach((c) => {
      if (!c || !c.trim()) return;
      const trimmed = c.trim();
      try {
        if (ggbApplet && typeof ggbApplet.evalCommand === "function") {
          ggbApplet.evalCommand(trimmed);
          newLogs.push(`✓ ${trimmed}`);
        }
      } catch (err) {
        console.error("Erro ao executar comando GeoGebra:", err);
        newLogs.push(`✗ Erro: ${trimmed}`);
      }
    });
    setScriptLog(newLogs);
  }, [appletId]);

  // Sincroniza objetos construídos diretamente no GeoGebra (via mouse / régua / compasso)
  const syncGeoGebraObjects = useCallback(() => {
    try {
      const ggbApplet = window[appletId];
      if (!ggbApplet || typeof ggbApplet.getAllObjectNames !== "function") return;
      const names: string[] = ggbApplet.getAllObjectNames();
      if (!names || names.length === 0) return;

      const extracted: string[] = [];
      for (const name of names) {
        const cmd = typeof ggbApplet.getCommandString === "function" ? ggbApplet.getCommandString(name) : "";
        const def = typeof ggbApplet.getDefinitionString === "function" ? ggbApplet.getDefinitionString(name) : "";
        const val = typeof ggbApplet.getValueString === "function" ? ggbApplet.getValueString(name) : "";

        if (cmd && cmd.trim()) {
          extracted.push(`${name} = ${cmd.trim()}`);
        } else if (def && def.trim()) {
          extracted.push(`${name} = ${def.trim()}`);
        } else if (val && val.trim()) {
          extracted.push(val.trim());
        }
      }

      if (extracted.length > 0) {
        setScriptLog((prev) => {
          const existingSet = new Set(prev);
          const newEntries = extracted
            .map((c) => `✓ ${c}`)
            .filter((item) => !existingSet.has(item));
          if (newEntries.length === 0) return prev;
          return [...prev, ...newEntries].slice(-30);
        });
      }
    } catch (err) {
      console.warn("Falha ao sincronizar objetos do GeoGebra:", err);
    }
  }, [appletId]);

  // Notifica o componente pai sobre mudanças nos comandos sem gerar ciclo
  useEffect(() => {
    if (onCommandsChangeRef.current) {
      const valid = scriptLog
        .filter((c) => c.startsWith("✓ "))
        .map((c) => c.slice(2));
      onCommandsChangeRef.current(valid);
    }
  }, [scriptLog]);

  // Inicialização do Script Oficial do GeoGebra (executa EXATAMENTE UMA VEZ no mount)
  useEffect(() => {
    let isMounted = true;

    if (initializedRef.current) return;

    // Timer de segurança: se a injeção do GeoGebra demorar mais de 12s, chaveia para iframe
    const fallbackTimer = setTimeout(() => {
      if (isMounted) {
        setUseIframeFallback((prev) => {
          if (!prev) {
            console.warn("Tempo limite de injeção GeoGebra atingido (12s). Ativando modo iframe.");
            return true;
          }
          return prev;
        });
        setAppletLoaded(true);
      }
    }, 12000);

    const initGeoGebra = () => {
      if (!isMounted) return;
      if (window.GGBApplet) {
        try {
          const container = document.getElementById(appletId);
          if (!container) return;

          initializedRef.current = true;

          // Mede o container real para abrir já com as dimensões dinâmicas corretas
          const parentRect = container.parentElement?.getBoundingClientRect();
          const targetW = parentRect?.width ? Math.floor(parentRect.width) : 800;
          const targetH = parentRect?.height ? Math.floor(parentRect.height) : 520;

          const params = {
            id: appletId,
            appName: "geometry",
            width: targetW > 100 ? targetW : 800,
            height: targetH > 100 ? targetH : 520,
            showToolBar: true,
            showAlgebraInput: true,
            showMenuBar: false,
            showResetIcon: true,
            enableLabelDrags: true,
            enableShiftDragZoom: true,
            enableRightClick: true,
            showToolBarHelp: false,
            errorDialogsActive: false,
            useBrowserForJS: true,
            allowStyleMutation: true,
            appletOnLoad: () => {
              if (isMounted) {
                clearTimeout(fallbackTimer);
                setAppletLoaded(true);

                // Força ajuste inicial ao tamanho real do container
                try {
                  const ggbApplet = window[appletId];
                  const pRect = appletParentRef.current?.getBoundingClientRect();
                  if (ggbApplet && pRect && pRect.width > 100 && pRect.height > 100 && typeof ggbApplet.setSize === "function") {
                    ggbApplet.setSize(Math.round(pRect.width), Math.round(pRect.height));
                  }
                } catch {
                  // ignore
                }

                // Conecta listener para objetos criados interativamente na tela
                try {
                  const ggbApplet = window[appletId];
                  if (ggbApplet && typeof ggbApplet.registerAddListener === "function") {
                    ggbApplet.registerAddListener((objName: string) => {
                      if (!isMounted || !objName) return;
                      try {
                        const cmd = typeof ggbApplet.getCommandString === "function" ? ggbApplet.getCommandString(objName) : "";
                        const val = typeof ggbApplet.getValueString === "function" ? ggbApplet.getValueString(objName) : "";
                        const item = cmd ? `${objName} = ${cmd}` : val || objName;
                        if (item) {
                          setScriptLog((prev) => {
                            const entry = `✓ ${item}`;
                            if (prev.includes(entry)) return prev;
                            return [...prev.slice(-25), entry];
                          });
                        }
                      } catch {
                        // ignore listener extraction errors
                      }
                    });
                  }
                } catch {
                  // ignore
                }

                // Executa comandos iniciais se houver
                const initial = initialCommandsRef.current;
                if (initial && initial.length > 0) {
                  runBatchCommands(initial);
                }
              }
            },
          };

          const applet = new window.GGBApplet(params, true);
          applet.inject(appletId);
        } catch (err) {
          console.warn("Falha na injeção do GeoGebra deployggb, usando iframe:", err);
          setUseIframeFallback(true);
          setAppletLoaded(true);
        }
      } else {
        setUseIframeFallback(true);
        setAppletLoaded(true);
      }
    };

    // Carrega o script deployggb.js de forma não-bloqueante
    if (!window.GGBApplet && !document.getElementById("ggb-script")) {
      const script = document.createElement("script");
      script.id = "ggb-script";
      script.src = "https://www.geogebra.org/apps/deployggb.js";
      script.async = true;
      script.onload = () => initGeoGebra();
      script.onerror = () => {
        console.warn("Falha ao baixar script GeoGebra CDN, ativando iframe embed seguro.");
        if (isMounted) {
          setUseIframeFallback(true);
          setAppletLoaded(true);
        }
      };
      document.body.appendChild(script);
    } else if (window.GGBApplet) {
      initGeoGebra();
    } else {
      const existing = document.getElementById("ggb-script");
      if (existing) {
        existing.addEventListener("load", () => initGeoGebra());
        existing.addEventListener("error", () => {
          if (isMounted) {
            setUseIframeFallback(true);
            setAppletLoaded(true);
          }
        });
      }
    }

    return () => {
      isMounted = false;
      clearTimeout(fallbackTimer);
      try {
        if (window[appletId]?.destroy) {
          window[appletId].destroy();
        }
        delete window[appletId];
      } catch {
        // ignore
      }
    };
  }, [appletId, runBatchCommands]);

  // Redimensionamento dinâmico e responsivo do GeoGebra via ResizeObserver
  useEffect(() => {
    if (!appletLoaded) return;
    const parentEl = appletParentRef.current;
    if (!parentEl) return;

    let timeoutId: NodeJS.Timeout;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 100 && height > 100) {
          clearTimeout(timeoutId);
          timeoutId = setTimeout(() => {
            try {
              const ggbApplet = window[appletId];
              if (ggbApplet && typeof ggbApplet.setSize === "function") {
                ggbApplet.setSize(Math.round(width), Math.round(height));
              }
            } catch {
              // Silencioso se o applet estiver desmontando
            }
          }, 80);
        }
      }
    });

    observer.observe(parentEl);
    return () => {
      clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [appletLoaded, appletId]);

  const handleApplyPreset = (index: number) => {
    setSelectedPreset(index);
    const preset = PRESET_CONSTRUCTIONS[index];
    if (preset) {
      runBatchCommands(preset.comandos);
    }
  };

  const handleReset = () => {
    const ggbApplet = window[appletId];
    if (ggbApplet) {
      if (typeof ggbApplet.newConstruction === "function") {
        ggbApplet.newConstruction();
      } else if (typeof ggbApplet.reset === "function") {
        ggbApplet.reset();
      }
    }
    setSelectedPreset(0);
    setScriptLog([]);
    if (onCommandsChangeRef.current) {
      onCommandsChangeRef.current([]);
    }
  };

  return (
    <div ref={containerRef} className={`${g.bancada} ${className}`} data-inteira={isFullHeight || undefined} data-cheia={isFullscreen || undefined}>
      <div className={g.topo}>
        <select className="at-entrada" aria-label="Construção para começar" value={selectedPreset} onChange={(e) => handleApplyPreset(Number(e.target.value))}>
          {PRESET_CONSTRUCTIONS.map((p, idx) => (
            <option key={p.nome} value={idx}>
              {p.nome}
            </option>
          ))}
        </select>
        <button type="button" className="at-texto" aria-pressed={showScriptPanel} onClick={() => setShowScriptPanel((prev) => !prev)}>
          Comandos
        </button>
        <button
          type="button"
          className="at-texto"
          aria-pressed={useIframeFallback}
          title="Se a régua e o compasso não carregarem, use a versão do site do GeoGebra. Nela a MathAI Engine não lê a construção."
          onClick={() => {
            setUseIframeFallback(!useIframeFallback);
            setAppletLoaded(true);
          }}
        >
          Versão do site
        </button>
        <div>
          <button type="button" className="at-ic" onClick={handleReset} title="Recomeçar a construção" aria-label="Recomeçar a construção">
            <Icone d="M4 5v5h5M4.500 10a8 8 0 1 1-.5 4" />
          </button>
          {!isFocusMode && (
            <button type="button" className="at-ic" onClick={() => setIsFullscreen(!isFullscreen)} title={isFullscreen ? "Diminuir" : "Ocupar a tela"} aria-label={isFullscreen ? "Diminuir" : "Ocupar a tela"}>
              <Icone d={isFullscreen ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} />
            </button>
          )}
          {onClose && (
            <button type="button" className="at-ic" onClick={onClose} title="Fechar a geometria" aria-label="Fechar a geometria">
              <Icone d="M5 5l14 14M19 5L5 19" />
            </button>
          )}
        </div>
      </div>

      <div className={g.meio}>
        <div ref={appletParentRef} className={g.quadro}>
          {useIframeFallback && (
            <iframe
              src="https://www.geogebra.org/geometry?embed"
              title="GeoGebra, régua e compasso"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={() => setAppletLoaded(true)}
            />
          )}

          <div id={appletId} className={`flex h-full w-full items-center justify-center ${useIframeFallback ? "pointer-events-none invisible" : ""}`} />

          {!appletLoaded && (
            <div className={g.espera}>
              <p role="status">Abrindo a régua e o compasso…</p>
              <button
                type="button"
                className="at-texto"
                onClick={() => {
                  setUseIframeFallback(true);
                  setAppletLoaded(true);
                }}
              >
                Demorou? Abrir a versão do site
              </button>
            </div>
          )}
        </div>

        {showScriptPanel && (
          <div className={g.comandos}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runGGBCommand(customCommand);
                setCustomCommand("");
              }}
            >
              <input type="text" className="at-entrada" aria-label="Comando do GeoGebra" value={customCommand} onChange={(e) => setCustomCommand(e.target.value)} placeholder="C = Circle((0,0), 5)" />
              <button type="submit" className="at-contorno at-curto">
                Traçar
              </button>
            </form>
            <p className="at-apoio">Outros comandos: Segment(A, B), Midpoint(A, B), PerpendicularLine(A, s), AngleBisector(A, B, C).</p>
            <button type="button" className="at-texto self-start" onClick={syncGeoGebraObjects}>
              Ler o que está no quadro
            </button>
            {scriptLog.length === 0 ? (
              <p className="at-apoio">Nada construído ainda.</p>
            ) : (
              <ul>
                {scriptLog.map((log, i) => (
                  <li key={i} data-erro={!log.startsWith("✓") || undefined}>
                    {log.startsWith("✓") ? log.slice(2) : `Não entendi: ${log.replace(/^✗ Erro: /, "")}`}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
