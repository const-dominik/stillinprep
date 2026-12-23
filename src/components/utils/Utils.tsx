"use client";

import Logo from "@/components/ui/Logo";
import ui from "@/components/ui/ui.module.scss";
import { DbRepertoires } from "@/lib/types/backend-types";
import { MyOption } from "@/lib/types/types";
import { signIn, signOut } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import {
    ComponentProps,
    Dispatch,
    ReactNode,
    SetStateAction,
    useId,
} from "react";
import { type FieldError, type UseFormRegisterReturn } from "react-hook-form";
import { FaGithub } from "react-icons/fa6";
import formStyles from "./styles/formStyling.module.scss";
import styles from "./Utils.module.scss";

/** A single sheet on a striped ground: sign-in, password and email pages. */
export const SmallPage = ({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) => (
    <div className={styles.ground}>
        <main className={styles.page}>
            <Logo />
            <h1 className={styles.title}>{title}</h1>
            {children}
        </main>
    </div>
);

/** For people whose account isn't finished, who don't see the app header. */
export const LogOut = () => (
    <button
        type="button"
        className={formStyles.link}
        onClick={() => signOut({ redirectTo: "/" })}
    >
        Log out
    </button>
);

export const SmallInfoPage = ({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) => (
    <SmallPage title={title}>
        <p className={styles.info}>{children}</p>
        <Link href="/" className={ui.button}>
            Go to the start page
        </Link>
    </SmallPage>
);

export const Field = ({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: (props: {
        id: string;
        "aria-invalid": boolean;
        "aria-describedby"?: string;
    }) => ReactNode;
}) => {
    const id = useId();
    const errorId = `${id}-error`;

    return (
        <div className={styles.field}>
            <label htmlFor={id}>{label}</label>
            {children({
                id,
                "aria-invalid": Boolean(error),
                "aria-describedby": error ? errorId : undefined,
            })}
            {error && (
                <p id={errorId} className={styles["error-message"]}>
                    {error}
                </p>
            )}
        </div>
    );
};

export const UseFormInput = ({
    settings,
    label,
    error,
    ...inputProps
}: {
    label: string;
    settings: UseFormRegisterReturn;
    error?: FieldError;
} & Pick<ComponentProps<"input">, "type" | "autoComplete">) => (
    <Field label={label} error={error?.message}>
        {(fieldProps) => (
            <input
                type="text"
                {...inputProps}
                {...settings}
                {...fieldProps}
                className={
                    error ? `${ui.input} ${ui["input-error"]}` : ui.input
                }
            />
        )}
    </Field>
);

/** What a form says after or while it is sent. */
export const FormStatus = ({
    error,
    success,
}: {
    error?: string;
    success?: string;
}) => (
    <>
        {error && (
            <p role="alert" className={styles.error}>
                {error}
            </p>
        )}
        {success && (
            <p role="status" className={styles.success}>
                {success}
            </p>
        )}
    </>
);

const providers = {
    google: {
        name: "Google",
        icon: <Image src="/auth/google.svg" alt="" width={16} height={16} />,
    },
    github: { name: "GitHub", icon: <FaGithub aria-hidden="true" /> },
};

export const LoginWith = ({ provider }: { provider: "google" | "github" }) => (
    <button
        type="button"
        className={ui.button}
        onClick={() => signIn(provider)}
    >
        {providers[provider].icon}
        Continue with {providers[provider].name}
    </button>
);

export const SelectRepertoire = ({
    repertoires,
    setRepertoire,
    chosenRepertoire,
}: {
    repertoires: DbRepertoires["owned"];
    setRepertoire: Dispatch<SetStateAction<MyOption | null>>;
    chosenRepertoire: MyOption | null;
}) => (
    <select
        className={ui.input}
        aria-label="Repertoire to practice"
        value={chosenRepertoire?.value ?? ""}
        onChange={({ target }) => {
            const chosen = repertoires.find(({ id }) => id === target.value);
            setRepertoire(
                chosen ? { value: chosen.id, label: chosen.name } : null
            );
        }}
    >
        <option value="" disabled>
            Choose a repertoire
        </option>
        {repertoires.map(({ id, name }) => (
            <option key={id} value={id}>
                {name}
            </option>
        ))}
    </select>
);
