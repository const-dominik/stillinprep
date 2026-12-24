"use client";

import ui from "@/components/ui/ui.module.scss";
import styles from "@/components/utils/styles/formStyling.module.scss";
import { emailRegex, nicknameRegex } from "@/lib/validation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { FormStatus, LoginWith, SmallPage, UseFormInput } from "../utils/Utils";
import { getErrorMessage } from "./utils";

type LoginData = {
    loginOrEmail: string;
    password: string;
};

const LoginForm = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginData>({
        mode: "onChange",
    });

    const queryError = searchParams.get("error");
    const [error, setError] = useState(
        queryError ? getErrorMessage(queryError) : ""
    );
    const [awaiting, setAwaiting] = useState(false);

    const inputs = {
        "Nickname or email": {
            attributes: { autoComplete: "username" },
            ...register("loginOrEmail", {
                required: "Nickname or email is required.",
                validate: (value) =>
                    (nicknameRegex.test(value) && value.length >= 3) ||
                    emailRegex.test(value) ||
                    "Enter a nickname of 3 or more characters, or an email address.",
            }),
        },
        Password: {
            attributes: { type: "password", autoComplete: "current-password" },
            ...register("password", {
                required: "Password is required.",
            }),
        },
    };

    const onSubmit = useCallback(
        async (data: LoginData) => {
            setError("");
            setAwaiting(true);

            const result = await signIn("credentials", {
                redirect: false,
                identifier: data.loginOrEmail,
                password: data.password,
            });

            setAwaiting(false);

            if (!result?.ok || result.error) {
                setError(getErrorMessage(result.code || ""));
            } else {
                router.replace("/repertoire");
                router.refresh();
            }
        },
        [router]
    );

    return (
        <SmallPage title="Log in">
            <FormStatus error={error} />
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
                    {awaiting ? "Logging in..." : "Log in"}
                </button>
            </form>
            <div className={styles.providers}>
                <LoginWith provider="google" />
                <LoginWith provider="github" />
            </div>
            <div className={styles.links}>
                <Link
                    href="/forgot-password"
                    className={styles.link}
                    prefetch={true}
                >
                    Forgot your password?
                </Link>
                <Link href="/register" className={styles.link} prefetch={true}>
                    Create an account
                </Link>
            </div>
        </SmallPage>
    );
};

export default LoginForm;
