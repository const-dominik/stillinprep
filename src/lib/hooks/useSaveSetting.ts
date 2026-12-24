import { updateRepertoireField } from "@/lib/actions/repertoire";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { trySave } from "@/lib/trySave";
import { useCallback, useEffect, useRef, useState } from "react";

const names = {
    depth: "The engine depth",
    timeControls: "The time controls",
    ratings: "The ratings",
};

/** Saves a setting of the repertoire whenever it changes. */
export const useSaveSetting = (field: keyof typeof names, value: string) => {
    const { id, isOwner } = useRepertoire();
    const [error, setError] = useState<string | null>(null);

    const save = useCallback(async () => {
        // Others can change the settings too, but only for themselves
        if (!isOwner) return;

        const advice = await trySave(() =>
            updateRepertoireField(id, field, value)
        );
        const verb = field === "depth" ? "wasn't" : "weren't";
        setError(advice && `${names[field]} ${verb} saved. ${advice}`);
    }, [id, isOwner, field, value]);

    const lastValue = useRef(value);
    useEffect(() => {
        if (lastValue.current === value) return;
        lastValue.current = value;
        save();
    }, [value, save]);

    return { error, retry: save };
};
