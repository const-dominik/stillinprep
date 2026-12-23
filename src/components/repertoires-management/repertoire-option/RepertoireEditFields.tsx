import ui from "@/components/ui/ui.module.scss";
import { Field } from "@/components/utils/Utils";
import { checkUserExists, deleteRepertoire } from "@/lib/actions/repertoire";
import { useConfirm } from "@/lib/context/confirm/ConfirmContext";
import { GivenAccess } from "@/lib/types/types";
import { Dispatch, KeyboardEvent, SetStateAction, useState } from "react";
import { LuX } from "react-icons/lu";
import styles from "./styles/RepertoireEditFields.module.scss";

type AccessMode = GivenAccess["mode"];

export const UserAccessFields = ({
    accesses,
    setAccesses,
    nickname,
}: {
    accesses: GivenAccess[];
    setAccesses: (accesses: GivenAccess[]) => void;
    nickname: string;
}) => {
    const [chosenMode, setChosenMode] = useState<AccessMode>("readonly");
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [isChecking, setIsChecking] = useState(false);

    const addAccess = async () => {
        if (isChecking) return;

        if (name.length < 3) {
            setError("A nickname has at least 3 characters.");
            return;
        }

        if (name === nickname) {
            setError("This is your own repertoire. Enter someone else.");
            return;
        }

        if (accesses.some((access) => access.nickname === name)) {
            setError(`${name} already has access.`);
            return;
        }

        setIsChecking(true);
        setError("");

        try {
            const userExists = await checkUserExists(name);

            if (userExists.success && !userExists.value) {
                setError(`There is no user called ${name}.`);
                return;
            }

            setAccesses([...accesses, { nickname: name, mode: chosenMode }]);
            setName("");
            setChosenMode("readonly");
        } catch {
            setError(`Couldn't check ${name}. Try again.`);
        } finally {
            setIsChecking(false);
        }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key !== "Enter") return;
        // Enter adds the person here instead of saving the whole form
        e.preventDefault();
        addAccess();
    };

    return (
        <div className={styles.access}>
            <Field label="Share with" error={error}>
                {(fieldProps) => (
                    <div className={styles.line}>
                        <input
                            {...fieldProps}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className={`${ui.input} ${styles.nickname}`}
                            type="text"
                            placeholder="Nickname"
                            autoComplete="off"
                        />
                        <select
                            className={`${ui.input} ${styles.mode}`}
                            aria-label="What they can do"
                            value={chosenMode}
                            onChange={(e) =>
                                setChosenMode(e.target.value as AccessMode)
                            }
                        >
                            <option value="readonly">Can view</option>
                            <option value="edit">Can edit</option>
                        </select>
                        <button
                            type="button"
                            className={ui.button}
                            disabled={isChecking}
                            onClick={addAccess}
                        >
                            {isChecking ? "Checking..." : "Add"}
                        </button>
                    </div>
                )}
            </Field>
            {accesses.length > 0 && (
                <ul>
                    {accesses.map((access) => (
                        <li
                            key={access.nickname}
                            className={styles["user-access-row"]}
                        >
                            <span className={styles["user-name"]}>
                                {access.nickname}
                            </span>
                            <span className={styles["user-mode"]}>
                                {access.mode === "readonly"
                                    ? "Views only"
                                    : "Edits"}
                            </span>
                            <button
                                type="button"
                                className={ui["icon-button"]}
                                aria-label={`Remove ${access.nickname}`}
                                title="Remove access"
                                onClick={() =>
                                    setAccesses(
                                        accesses.filter((a) => a !== access)
                                    )
                                }
                            >
                                <LuX aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export const RemoveButton = ({
    id,
    name,
    setEditedSettingsId,
    setRemovedRepertoires,
}: {
    id: string;
    name: string;
    setEditedSettingsId: Dispatch<SetStateAction<string>>;
    setRemovedRepertoires: Dispatch<SetStateAction<string[]>>;
}) => {
    const confirm = useConfirm();
    const [failed, setFailed] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const remove = async () => {
        const isSure = await confirm(
            `Delete ${name} and all its lines? You can't undo this.`,
            "Delete"
        );
        if (!isSure) return;

        setFailed(false);
        setIsDeleting(true);
        const response = await deleteRepertoire(id).catch(() => null);
        setIsDeleting(false);

        // gone from the list only once it is gone from the database
        if (response?.success) {
            setRemovedRepertoires((prev) => [...prev, id]);
            setEditedSettingsId("");
        } else {
            setFailed(true);
        }
    };

    return (
        <div className={styles.delete}>
            <button
                type="button"
                className={`${ui.button} ${ui.danger}`}
                disabled={isDeleting}
                onClick={remove}
            >
                {isDeleting ? "Deleting..." : "Delete repertoire"}
            </button>
            {failed && (
                <p className={ui.error} role="alert">
                    It wasn&apos;t deleted. Try again.
                </p>
            )}
        </div>
    );
};
