"use client";

import ui from "@/components/ui/ui.module.scss";
import styles from "@/components/utils/styles/formStyling.module.scss";
import { completeProfile } from "@/lib/actions/completeProfile";
import { nicknameRegex } from "@/lib/validation";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { FormStatus, LogOut, SmallPage, UseFormInput } from "../utils/Utils";

type CompleteProfileData = {
    nickname: string;
};

const CompleteProfileForm = () => {
    const router = useRouter();
    const {
        register,
        formState: { errors },
        handleSubmit,
    } = useForm<CompleteProfileData>({
        mode: "onChange",
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [awaiting, setAwaiting] = useState(false);

    const onSubmit = useCallback(
        async (data: CompleteProfileData) => {
            setError("");
            setSuccess("");

            setAwaiting(true);
            const response = await completeProfile(data.nickname);

            setAwaiting(false);

            if (!response.success) {
                setError(response.error!);
            } else {
                setSuccess("Nickname saved.");
                router.replace("/repertoire");
            }
        },
        [router]
    );

    const nickInput = register("nickname", {
        required: "Nickname is required.",
        pattern: {
            value: nicknameRegex,
            message: "Use only letters, numbers and underscores.",
        },
        minLength: {
            value: 3,
            message: "Use at least 3 characters.",
        },
        maxLength: {
            value: 20,
            message: "Use at most 20 characters.",
        },
    });

    return (
        <SmallPage title="Choose a nickname">
            <FormStatus error={error} success={success} />
            <form
                className={styles.form}
                onSubmit={handleSubmit(onSubmit)}
                noValidate
            >
                <UseFormInput
                    label="Nickname"
                    settings={nickInput}
                    error={errors["nickname"]}
                    autoComplete="username"
                />
                <button
                    type="submit"
                    className={`${ui.button} ${ui.primary}`}
                    disabled={awaiting}
                >
                    {awaiting ? "Saving..." : "Save nickname"}
                </button>
            </form>
            <LogOut />
        </SmallPage>
    );
};

export default CompleteProfileForm;
