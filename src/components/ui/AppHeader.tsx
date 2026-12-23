"use client";

import { signOut } from "next-auth/react";
import Link from "next/link";
import styles from "./AppHeader.module.scss";
import Logo from "./Logo";
import ThemeButton from "./ThemeButton";

const sections = [
    { id: "repertoires", href: "/repertoire", label: "Repertoires" },
    { id: "puzzles", href: "/puzzles", label: "Puzzles" },
] as const;

const AppHeader = ({
    section,
    title,
}: {
    section: (typeof sections)[number]["id"];
    title?: string;
}) => (
    <header className={styles.header}>
        <Logo href="/repertoire" compact />
        <nav className={styles.nav} aria-label="Main">
            {sections.map(({ id, href, label }) => (
                <Link
                    key={id}
                    href={href}
                    className={styles["nav-link"]}
                    aria-current={id === section ? "true" : undefined}
                    prefetch={true}
                >
                    {label}
                </Link>
            ))}
        </nav>
        {title && <h1 className={styles.title}>{title}</h1>}
        <div className={styles.account}>
            <ThemeButton />
            <button
                type="button"
                className={styles["log-out"]}
                onClick={() => signOut({ redirectTo: "/" })}
            >
                Log out
            </button>
        </div>
    </header>
);

export default AppHeader;
