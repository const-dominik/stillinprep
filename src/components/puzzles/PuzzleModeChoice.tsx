import { DbRepertoires } from "@/lib/types/backend-types";
import { MyOption, PuzzleMode } from "@/lib/types/types";
import { Dispatch, SetStateAction } from "react";
import ui from "../ui/ui.module.scss";
import { SelectRepertoire } from "../utils/Utils";
import styles from "./styles/PuzzleModeChoice.module.scss";

const PuzzleModeChoice = ({
    mode,
    setMode,
    repertoires,
    repertoire,
    setRepertoire,
    spacedPuzzlesAmount,
}: {
    mode: PuzzleMode;
    repertoires: DbRepertoires["owned"];
    repertoire: MyOption | null;
    setMode: Dispatch<SetStateAction<PuzzleMode>>;
    setRepertoire: Dispatch<SetStateAction<MyOption | null>>;
    spacedPuzzlesAmount: number;
}) => {
    const options: { value: PuzzleMode; label: string }[] = [
        { value: "global", label: "All repertoires, random order" },
        { value: "repertoire", label: "One repertoire" },
        { value: "spaced", label: "Spaced repetition" },
    ];

    return (
        <fieldset className={`${ui.panel} ${styles.container}`}>
            <legend className={`${ui["panel-header"]} ${styles.header}`}>
                <span className={ui["panel-title"]}>Practice from</span>
            </legend>
            {options.map(({ value, label }) => (
                <label key={value} className={styles.option}>
                    <input
                        type="radio"
                        name="puzzle-mode"
                        value={value}
                        checked={mode === value}
                        disabled={
                            value === "spaced" && spacedPuzzlesAmount === 0
                        }
                        onChange={() => setMode(value)}
                    />
                    <span>{label}</span>
                    {value === "spaced" && (
                        <span className={styles["spaced-amount"]}>
                            {spacedPuzzlesAmount} due
                        </span>
                    )}
                </label>
            ))}
            {mode === "repertoire" && (
                <div className={styles.choice}>
                    <SelectRepertoire
                        repertoires={repertoires}
                        setRepertoire={setRepertoire}
                        chosenRepertoire={repertoire}
                    />
                </div>
            )}
        </fieldset>
    );
};

export default PuzzleModeChoice;
