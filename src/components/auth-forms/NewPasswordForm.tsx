"use client";

import ui from "@/components/ui/ui.module.scss";
import styles from "@/components/utils/styles/formStyling.module.scss";
import { changePassword } from "@/lib/actions/passwordRecovery";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { FormStatus, SmallPage, UseFormInput } from "../utils/Utils";
import { validatePassword } from "./utils";

type NewPasswordData = {
    password: string;
    confirmPassword: string;
};

const NewPassword = ({ token }: { token: string }) => {
    const {
        register,
        formState: { errors },
        handleSubmit,
        watch,
        reset,
    } = useForm<NewPasswordData>({
        mode: "onChange",
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [awaiting, setAwaiting] = useState(false);

    const onSubmit = useCallback(
        async (data: NewPasswordData) => {
            setError("");
            setSuccess("");
            setAwaiting(true);

            const response = await changePassword(token, data.password);

            setAwaiting(false);

            if (!response.success) {
                setError(response.error!);
            } else {
                setSuccess(response.message!);
                reset();
            }
        },
        [reset, token]
    );
    const password = watch("password");

    const inputs = {
        Password: {
            attributes: { type: "password", autoComplete: "new-password" },
            ...register("password", {
                required: "Password is required.",
                validate: validatePassword,
            }),
        },
        "Confirm password": {
            attributes: { type: "password", autoComplete: "new-password" },
            ...register("confirmPassword", {
                required: "Enter the password again.",
                validate: (value) =>
                    value === password || "Passwords don't match.",
            }),
        },
    };

    return (
        <SmallPage title="Set a new password">
            <FormStatus error={error} success={success} />
            <form
                className={styles.form}
                onSubmit={handleSubmit(onSubmit)}
                noValidate
            >
                {Object.entries(inputs).map(
                    ([label, { attributes, ...settings }]) => (
                        <UseFormInput
                            label={label}
                            settings={settings}
                            error={errors[settings.name]}
                            key={label}
                            {...attributes}
                        />
                    )
                )}
                <button
                    type="submit"
                    className={`${ui.button} ${ui.primary}`}
                    disabled={awaiting}
                >
                    {awaiting ? "Saving..." : "Set password"}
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

export default NewPassword;
