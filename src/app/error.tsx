"use client";

import { useEffect } from "react";

const ErrorPage = ({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) => {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main style={{ padding: "4rem 2rem", textAlign: "center" }}>
            <h1>Something went wrong</h1>
            <p>The page couldn&apos;t be loaded.</p>
            <button type="button" onClick={reset}>
                Try again
            </button>
        </main>
    );
};

export default ErrorPage;
