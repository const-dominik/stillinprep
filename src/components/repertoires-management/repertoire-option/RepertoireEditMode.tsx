"use client";

import ui from "@/components/ui/ui.module.scss";
import styles from "@/components/utils/styles/formStyling.module.scss";
import { Field, FormStatus, UseFormInput } from "@/components/utils/Utils";
import { changeRepertoireSettings } from "@/lib/actions/repertoire";
import { Repertoire, RepertoireEditData } from "@/lib/types/types";
import { useRouter } from "next/navigation";
import { Dispatch, SetStateAction, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import ColorChoice from "./ColorChoice";
import { RemoveButton, UserAccessFields } from "./RepertoireEditFields";
import customStyles from "./styles/RepertoireEditMode.module.scss";

const RepertoireEditMode = ({
    editedSettingsData,
    setEditedSettingsId,
    setRemovedRepertoires,
    nickname,
}: {
    editedSettingsData: Repertoire;
    setEditedSettingsId: Dispatch<SetStateAction<string>>;
    setRemovedRepertoires: Dispatch<SetStateAction<string[]>>;
    nickname: string;
}) => {
    const { id, name, visibility, hasAccess, color } = editedSettingsData;
    const router = useRouter();
    const [error, setError] = useState("");
    const headingRef = useRef<HTMLHeadingElement>(null);

    // The settings replace the list, along with the button that had the focus
    useEffect(() => headingRef.current?.focus(), []);

    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
    } = useForm<RepertoireEditData>({
        mode: "onChange",
        defaultValues: {
            name,
            visibility,
            color,
            hasAccess,
        },
    });

    const onSubmit = async (data: RepertoireEditData) => {
        setError("");
        const result = await changeRepertoireSettings(data, id).catch(
            () => null
        );

        if (result?.success) {
            router.refresh();
            setEditedSettingsId("");
        } else {
            setError("Your changes weren't saved. Try again.");
        }
    };

    return (
        <section className={customStyles.container}>
            <h2 className={customStyles.title} ref={headingRef} tabIndex={-1}>
                Repertoire settings
            </h2>
            <form
                className={styles.form}
                onSubmit={handleSubmit(onSubmit)}
                noValidate
            >
                <UseFormInput
                    label="Name"
                    settings={register("name", {
                        required: "Repertoire needs to have a name.",
                        maxLength: {
                            value: 100,
                            message:
                                "Repertoire name can be at most 100 characters long.",
                        },
                    })}
                    error={errors.name}
                    autoComplete="off"
                />
                <Controller
                    control={control}
                    name="color"
                    render={({ field: { value, onChange } }) => (
                        <div className={customStyles.color}>
                            <p>Your color</p>
                            <ColorChoice color={value} setColor={onChange} />
                        </div>
                    )}
                />
                <Field label="Visibility" error={errors.visibility?.message}>
                    {(fieldProps) => (
                        <select
                            {...register("visibility")}
                            {...fieldProps}
                            className={ui.input}
                        >
                            <option value="private">
                                Only you and people you share with
                            </option>
                            <option value="public">Everyone can view</option>
                        </select>
                    )}
                </Field>
                <Controller
                    control={control}
                    name="hasAccess"
                    render={({ field: { value, onChange } }) => (
                        <UserAccessFields
                            accesses={value}
                            setAccesses={onChange}
                            nickname={nickname}
                        />
                    )}
                />
                <FormStatus error={error} />
                <div className={customStyles.actions}>
                    <button
                        type="submit"
                        className={`${ui.button} ${ui.primary}`}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? "Saving..." : "Save"}
                    </button>
                    <button
                        type="button"
                        className={ui.button}
                        onClick={() => setEditedSettingsId("")}
                    >
                        Cancel
                    </button>
                </div>
            </form>
            <RemoveButton
                id={id}
                name={name}
                setEditedSettingsId={setEditedSettingsId}
                setRemovedRepertoires={setRemovedRepertoires}
            />
        </section>
    );
};

export default RepertoireEditMode;
