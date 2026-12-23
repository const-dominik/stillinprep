import { Dispatch, FormEvent, SetStateAction, useState } from "react";

import ui from "@/components/ui/ui.module.scss";
import { createRepertoire } from "@/lib/actions/repertoire";
import { useRouter } from "next/navigation";
import ColorChoice from "./ColorChoice";
import styles from "./styles/GetCreateForm.module.scss";

const GetCreateForm = ({
    setCreatingRepertoire,
}: {
    setCreatingRepertoire?: Dispatch<SetStateAction<string>>;
}) => {
    const [name, setName] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const [failed, setFailed] = useState(false);
    const [color, setColor] = useState<"white" | "black">("white");
    const router = useRouter();

    const trimmedName = name.trim();
    const isTooLong = trimmedName.length > 100;

    const addRepertoire = async (e: FormEvent) => {
        e.preventDefault();
        if (!trimmedName || isCreating || isTooLong) return;

        setIsCreating(true);
        setFailed(false);
        setCreatingRepertoire?.(trimmedName);

        const response = await createRepertoire(trimmedName, color).catch(
            () => null
        );

        if (response?.success && response.value) {
            router.push(`/repertoire/${response.value.id}`);
        } else {
            setFailed(true);
            setCreatingRepertoire?.("");
        }

        setIsCreating(false);
    };

    return (
        <form className={styles.form} onSubmit={addRepertoire}>
            <label htmlFor="new-repertoire" className={styles.label}>
                New repertoire
            </label>
            <div className={styles.controls}>
                <input
                    id="new-repertoire"
                    type="text"
                    placeholder="Name, like Italian Game"
                    autoComplete="off"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`${ui.input} ${styles.name}`}
                />
                <ColorChoice color={color} setColor={setColor} />
                <button
                    type="submit"
                    className={`${ui.button} ${ui.primary}`}
                    disabled={!trimmedName || isCreating || isTooLong}
                >
                    Create
                </button>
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
