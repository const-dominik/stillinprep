"use client";

import ui from "@/components/ui/ui.module.scss";
import styles from "@/components/utils/styles/formStyling.module.scss";
import { resetPassword } from "@/lib/actions/passwordRecovery";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { FormStatus, SmallPage, UseFormInput } from "../utils/Utils";

type ForgotData = {
    identifier: string;
};

const ForgotPassword = () => {
    const {
        register,
        formState: { errors },
        handleSubmit,
    } = useForm<ForgotData>();

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [awaiting, setAwaiting] = useState(false);

    const onSubmit = useCallback(async (data: ForgotData) => {
        setError("");
        setSuccess("");
        setAwaiting(true);

        const response = await resetPassword(data.identifier);

        setAwaiting(false);

        if (!response.success) {
            setError(response.error!);
            return false;
        } else {
            setSuccess(response.message!);
        }
    }, []);

    return (
        <SmallPage title="Reset your password">
            <FormStatus error={error} success={success} />
            <form
                className={styles.form}
                onSubmit={handleSubmit(onSubmit)}
                noValidate
            >
                <UseFormInput
                    label="Nickname or email"
                    settings={register("identifier", {
                        required: "Enter your nickname or email.",
                    })}
                    error={errors["identifier"]}
                    autoComplete="username"
                />
                <button
                    type="submit"
                    className={`${ui.button} ${ui.primary}`}
                    disabled={awaiting}
                >
                    {awaiting ? "Sending..." : "Send reset link"}
                </button>
            </form>
            <div className={styles.links}>
                <Link href="/login" className={styles.link} prefetch={true}>
                    Back to log in
                </Link>
            </div>
        </SmallPage>
    );
};

export default ForgotPassword;
