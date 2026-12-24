"use client";

import ui from "@/components/ui/ui.module.scss";
import styles from "@/components/utils/styles/formStyling.module.scss";
import {
    FormStatus,
    LoginWith,
    SmallPage,
    UseFormInput,
} from "@/components/utils/Utils";
import { registerUser } from "@/lib/actions/register";
import { RegistrationData } from "@/lib/types/types";
import { emailRegex, nicknameRegex } from "@/lib/validation";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { validatePassword } from "./utils";

const RegistrationForm = () => {
    const {
        register,
        handleSubmit,
        watch,
        reset,
        formState: { errors },
    } = useForm<RegistrationData>({
        mode: "onChange",
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [awaiting, setAwaiting] = useState(false);

    const password = watch("password");
    const inputs = {
        Nickname: {
            attributes: { autoComplete: "username" },
            ...register("nickname", {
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
            }),
        },
        Email: {
            attributes: { type: "email", autoComplete: "email" },
            ...register("email", {
                required: "Email is required.",
                pattern: {
                    value: emailRegex,
                    message: "Enter an email address, like name@example.com.",
                },
            }),
        },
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

    const onSubmit = useCallback(
        async (data: RegistrationData) => {
            setError("");
            setSuccess("");
            if (awaiting) return;

            setAwaiting(true);
            const res = await registerUser(data);
            setAwaiting(false);

            if (!res.success) {
                setError(String(res.error));
            } else if (res.message) {
                setSuccess(res.message);
                reset();
            }
        },
        [awaiting, reset]
    );

    return (
        <SmallPage title="Create your account">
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
                    {awaiting ? "Creating account..." : "Create account"}
                </button>
            </form>
            <div className={styles.providers}>
                <LoginWith provider="google" />
                <LoginWith provider="github" />
            </div>
            <div className={styles.links}>
                <Link href="/login" className={styles.link} prefetch={true}>
                    Already have an account? Log in
                </Link>
            </div>
        </SmallPage>
    );
};

export default RegistrationForm;
