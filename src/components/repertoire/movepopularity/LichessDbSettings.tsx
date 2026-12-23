import { updateRepertoireField } from "@/lib/actions/repertoire";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import useChange from "@/lib/hooks/useChange";
import {
    LiDbAvgRating,
    MovePopualritySettings,
    TimeControl,
} from "@/lib/types/types";
import { liRatingsAvgs, liTimeControls, toggleArrayItem } from "@/lib/utils";
import { Dispatch, SetStateAction } from "react";
import styles from "./styles/LichessDbSettings.module.scss";

type LichessDbSettingsProps = {
    settings: MovePopualritySettings;
    setSettings: Dispatch<SetStateAction<MovePopualritySettings>>;
};

const timeControlNames: Record<TimeControl, string> = {
    ultraBullet: "UltraBullet",
    bullet: "Bullet",
    blitz: "Blitz",
    rapid: "Rapid",
    classical: "Classical",
    correspondence: "Correspondence",
};

const isSingleItem = <T,>(item: T, arr: T[]) =>
    arr.length === 1 && arr.includes(item);

const LichessDbSettings = ({
    settings,
    setSettings,
}: LichessDbSettingsProps) => {
    const { id: repertoireId } = useRepertoire();

    useChange(() => {
        updateRepertoireField(
            repertoireId,
            "timeControls",
            settings.timeControls.join(",")
        );
    }, [settings.timeControls, repertoireId]);

    useChange(() => {
        updateRepertoireField(
            repertoireId,
            "ratings",
            settings.ratings.join(",")
        );
    }, [settings.ratings, repertoireId]);

    const handleChangeTimeControls = (control: TimeControl) => {
        setSettings((prev) => {
            if (isSingleItem(control, prev.timeControls)) return prev;

            return {
                ...prev,
                timeControls: toggleArrayItem(control, prev.timeControls),
            };
        });
    };

    const handleChangeRatingsControls = (rating: LiDbAvgRating) => {
        setSettings((prev) => {
            if (isSingleItem(rating, prev.ratings)) return prev;

            return {
                ...prev,
                ratings: toggleArrayItem(rating, prev.ratings),
            };
        });
    };

    const getOptionClasses = (base: string, isActive: boolean) =>
        isActive
            ? `${styles[base]} ${styles["time-control-active"]}`
            : styles[base];

    return (
        <div className={styles["popularity-settings"]}>
            <fieldset className={styles["settings-line"]}>
                <legend className={styles["settings-line-header"]}>
                    Time controls
                </legend>
                <div className={styles["popularity-settings-options"]}>
                    {liTimeControls.map((control) => {
                        const isActive =
                            settings.timeControls.includes(control);
                        return (
                            <button
                                type="button"
                                className={getOptionClasses(
                                    "time-control",
                                    isActive
                                )}
                                aria-pressed={isActive}
                                key={control}
                                onClick={() =>
                                    handleChangeTimeControls(control)
                                }
                            >
                                {timeControlNames[control]}
                            </button>
                        );
                    })}
                </div>
            </fieldset>
            <fieldset className={styles["settings-line"]}>
                <legend className={styles["settings-line-header"]}>
                    Average rating
                </legend>
                <div className={styles["popularity-settings-options"]}>
                    {liRatingsAvgs.map((rating) => {
                        const isActive = settings.ratings.includes(rating);
                        return (
                            <button
                                type="button"
                                className={getOptionClasses(
                                    "rating-container",
                                    isActive
                                )}
                                aria-pressed={isActive}
                                key={rating}
                                onClick={() =>
                                    handleChangeRatingsControls(rating)
                                }
                            >
                                {rating === 2300 ? "2300+" : rating}
                            </button>
                        );
                    })}
                </div>
            </fieldset>
            <p className={styles.info}>
                These filters also apply to the gaps in your prep.
            </p>
        </div>
    );
};

export default LichessDbSettings;
