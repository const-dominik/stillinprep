"use client";

import ui from "@/components/ui/ui.module.scss";
import { SmallPage } from "@/components/utils/Utils";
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
        <SmallPage title="This page didn't load">
            <p>Wait a moment, then try again.</p>
            <button
                type="button"
                className={`${ui.button} ${ui.primary}`}
                onClick={reset}
            >
                Try again
            </button>
        </SmallPage>
    );
};

export default ErrorPage;
