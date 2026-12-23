import { MovesTreeNode } from "@/components/utils/MovesTree";
import { Analysis, Stockfish, StockfishAPI } from "@/lib/types/types";
import { MAX_DEPTH, MIN_DEPTH } from "@/lib/utils";
import { useCallback, useEffect, useRef, useState } from "react";
import { parseStockfishLine } from "./logic/stockfish";

type Engine = Awaited<Stockfish>;
type Search = { node: MovesTreeNode; depth: number };

const SCRIPT_URL = "/stockfish/stockfish.js";

const NO_LINES: Analysis = [];

let scriptPromise: Promise<void> | null = null;

const loadScript = () => {
    scriptPromise ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = SCRIPT_URL;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => {
            scriptPromise = null;
            script.remove();
            reject(new Error("Stockfish couldn't be loaded"));
        };
        document.body.appendChild(script);
    });

    return scriptPromise;
};

export const useStockfish = (
    currentNode: MovesTreeNode,
    baseDepth: number
): StockfishAPI => {
    const [depth, setRawDepth] = useState(baseDepth);
    const [result, setResult] = useState<{
        search: Search;
        lines: Analysis;
    } | null>(null);
    const [engine, setEngine] = useState<Engine | null>(null);

    // The engine reports on a stopped search until its "bestmove", so the next
    // one only starts after that. Otherwise its lines get mixed up.
    const runningRef = useRef<Search | null>(null);
    const queuedRef = useRef<Search | null>(null);
    const linesRef = useRef<Analysis>([]);

    const start = useCallback((engine: Engine, search: Search) => {
        runningRef.current = search;
        queuedRef.current = null;
        linesRef.current = [];
        engine.postMessage(`position fen ${search.node.getFEN()}`);
        engine.postMessage(`go depth ${search.depth}`);
    }, []);

    useEffect(() => {
        let isCancelled = false;
        let loadedEngine: Engine | undefined;

        const handleLine = (line: string) => {
            const search = runningRef.current;
            if (!loadedEngine || !search) return;

            if (line.startsWith("info") && line.includes("multipv")) {
                const parsed = parseStockfishLine(
                    line,
                    search.node.getCurrentPlayer()
                );
                if (parsed?.multipv && parsed.pv) {
                    linesRef.current[parsed.multipv - 1] = {
                        line: parsed,
                        nodeId: search.node.getMoveHash(),
                    };
                }
            }

            if (line.startsWith("bestmove")) {
                runningRef.current = null;
                if (queuedRef.current) {
                    start(loadedEngine, queuedRef.current);
                } else {
                    setResult({
                        search,
                        lines: linesRef.current.filter(Boolean),
                    });
                }
            }
        };

        const load = async () => {
            await loadScript();
            const instance = await window.Stockfish?.();
            if (!instance) return;

            if (isCancelled) {
                instance.terminate?.();
                return;
            }

            loadedEngine = instance;
            instance.addMessageListener(handleLine);
            instance.postMessage("uci");
            instance.postMessage("setoption name MultiPV value 3");
            setEngine(instance);
        };

        load().catch((e) => console.error("Stockfish failed to start:", e));

        return () => {
            isCancelled = true;
            loadedEngine?.terminate?.();
            loadedEngine = undefined;
            runningRef.current = null;
            queuedRef.current = null;
        };
    }, [start]);

    useEffect(() => {
        if (!engine) return;
        const search = { node: currentNode, depth };

        if (runningRef.current) {
            queuedRef.current = search;
            engine.postMessage("stop");
        } else {
            start(engine, search);
        }
    }, [engine, currentNode, depth, start]);

    const setDepth = useCallback((value: number) => {
        setRawDepth(Math.min(MAX_DEPTH, Math.max(MIN_DEPTH, value)));
    }, []);

    // Lines from an earlier position or depth are hidden while it recalculates
    const isCurrent =
        result?.search.node === currentNode && result.search.depth === depth;

    return { multiPV: isCurrent ? result.lines : NO_LINES, depth, setDepth };
};
