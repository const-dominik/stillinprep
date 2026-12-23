import { useCallback, useEffect, useState } from "react";

export type RequestState<T> =
    | { status: "loading"; data: null }
    | { status: "success"; data: T }
    | { status: "error"; data: null };

const loading = { status: "loading", data: null } as const;

/**
 * Runs `request` after `delay` ms, and again whenever it changes, so wrap it
 * in useCallback. Earlier requests are aborted and can't overwrite later ones.
 */
export const useDebouncedRequest = <T>(
    request: (signal: AbortSignal) => Promise<T>,
    delay: number
): RequestState<T> & { retry: () => void } => {
    const [result, setResult] = useState<{
        request: unknown;
        state: RequestState<T>;
    } | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        const run = async () => {
            let state: RequestState<T>;
            try {
                state = {
                    status: "success",
                    data: await request(controller.signal),
                };
            } catch (e) {
                if (controller.signal.aborted) return;
                console.error("Request failed:", e);
                state = { status: "error", data: null };
            }
            if (!controller.signal.aborted) setResult({ request, state });
        };

        const timeout = setTimeout(run, delay);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [request, delay, attempt]);

    const retry = useCallback(() => {
        setResult(null);
        setAttempt((previous) => previous + 1);
    }, []);

    const state = result?.request === request ? result.state : loading;
    return { ...state, retry };
};
