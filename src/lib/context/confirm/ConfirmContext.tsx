import ui from "@/components/ui/ui.module.scss";
import { createContext, ReactNode, useContext, useRef, useState } from "react";
import styles from "./ConfirmContext.module.scss";

type Confirm = (message: string, action: string) => Promise<boolean>;

const ConfirmContext = createContext<{ confirm: Confirm } | null>(null);

type Request = {
    message: string;
    action: string;
    resolve: (answer: boolean) => void;
};

const ConfirmDialog = ({
    message,
    action,
    onAnswer,
}: {
    message: string;
    action: string;
    onAnswer: (answer: boolean) => void;
}) => {
    const opened = useRef(false);

    return (
        <dialog
            ref={(dialog) => {
                if (!dialog || opened.current) return;
                opened.current = true;
                dialog.showModal?.();
            }}
            className={styles.modal}
            aria-labelledby="confirm-message"
            // Escape closes the dialog and counts as "Cancel"
            onClose={() => onAnswer(false)}
        >
            <p id="confirm-message" className={styles.message}>
                {message}
            </p>
            <div className={styles.actions}>
                <button
                    type="button"
                    className={ui.button}
                    onClick={() => onAnswer(false)}
                >
                    Cancel
                </button>
                <button
                    type="button"
                    className={`${ui.button} ${ui.danger}`}
                    onClick={() => onAnswer(true)}
                >
                    {action}
                </button>
            </div>
        </dialog>
    );
};

export const ConfirmProvider = ({ children }: { children: ReactNode }) => {
    const [request, setRequest] = useState<Request | null>(null);

    const confirm: Confirm = (message, action) =>
        new Promise<boolean>((resolve) => {
            setRequest({ message, action, resolve });
        });

    const handleAnswer = (answer: boolean) => {
        request?.resolve(answer);
        setRequest(null);
    };

    return (
        <ConfirmContext.Provider value={{ confirm }}>
            {children}
            {request && (
                <ConfirmDialog
                    message={request.message}
                    action={request.action}
                    onAnswer={handleAnswer}
                />
            )}
        </ConfirmContext.Provider>
    );
};

export const useConfirm = () => {
    const context = useContext(ConfirmContext);
    if (!context)
        throw new Error("useConfirm must be used within ConfirmProvider");
    return context.confirm;
};
