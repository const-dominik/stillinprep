import ui from "@/components/ui/ui.module.scss";
import { createRepertoire } from "@/lib/actions/repertoire";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import ColorChoice from "./ColorChoice";
import styles from "./styles/GetCreateForm.module.scss";

const GetCreateForm = ({ onCancel }: { onCancel?: () => void }) => {
    const [name, setName] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const [failed, setFailed] = useState(false);
    const [color, setColor] = useState<"white" | "black">("white");
    const router = useRouter();
    const nameRef = useRef<HTMLInputElement>(null);
    const isOpen = useRef(false);

    useEffect(() => {
        isOpen.current = true;
        return () => {
            isOpen.current = false;
        };
    }, []);

    // Only when it was opened with a button, not when the page starts with it
    const isOpened = Boolean(onCancel);
    useEffect(() => {
        if (isOpened) nameRef.current?.focus();
    }, [isOpened]);

    const trimmedName = name.trim();
    const isTooLong = trimmedName.length > 100;

    const addRepertoire = async (e: FormEvent) => {
        e.preventDefault();
        if (!trimmedName || isCreating || isTooLong) return;

        setIsCreating(true);
        setFailed(false);

        const response = await createRepertoire(trimmedName, color).catch(
            () => null
        );

        if (response?.success && response.value) {
            // unless they went to another page in the meantime
            if (isOpen.current) {
                router.push(`/repertoire/${response.value.id}`);
            }
        } else {
            setFailed(true);
        }

        setIsCreating(false);
    };

    return (
        <form
            className={styles.form}
            aria-labelledby="new-repertoire-title"
            onSubmit={addRepertoire}
        >
            <div className={styles.intro}>
                <h2 id="new-repertoire-title" className={styles.title}>
                    Start a new repertoire
                </h2>
                <p>
                    A repertoire holds the moves you plan to play in one
                    opening, from one side of the board. You add the moves on
                    the next page.
                </p>
            </div>
            <div className={styles.field}>
                <label htmlFor="new-repertoire">
                    Name it after the opening
                </label>
                <input
                    id="new-repertoire"
                    ref={nameRef}
                    type="text"
                    placeholder="Italian Game"
                    autoComplete="off"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={ui.input}
                />
            </div>
            <div className={styles.field}>
                <p>Which side do you play?</p>
                <ColorChoice color={color} setColor={setColor} />
            </div>
            <div className={styles.actions}>
                <button
                    type="submit"
                    className={`${ui.button} ${ui.primary}`}
                    disabled={!trimmedName || isCreating || isTooLong}
                >
                    {isCreating ? "Creating..." : "Create repertoire"}
                </button>
                {onCancel && (
                    <button
                        type="button"
                        className={ui.button}
                        onClick={onCancel}
                    >
                        Cancel
                    </button>
                )}
            </div>
            {isTooLong && (
                <p className={ui.error} role="alert">
                    Repertoire name can be at most 100 characters long.
                </p>
            )}
            {failed && (
                <p className={ui.error} role="alert">
                    The repertoire wasn&apos;t created. Check your connection
                    and try again.
                </p>
            )}
        </form>
    );
};

export default GetCreateForm;
