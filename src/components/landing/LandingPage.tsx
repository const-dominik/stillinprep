import Logo from "@/components/ui/Logo";
import ThemeButton from "@/components/ui/ThemeButton";
import ui from "@/components/ui/ui.module.scss";
import Link from "next/link";
import Demo from "./Demo";
import styles from "./LandingPage.module.scss";

const LandingPage = () => {
    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <Logo />
                <div className={styles.account}>
                    <ThemeButton />
                    <Link href="/login" className={ui.button} prefetch={true}>
                        Log in
                    </Link>
                </div>
            </header>
            <main>
                <Demo>
                    <div className={styles.pitch}>
                        <h1>
                            Find the holes in your chess openings before your
                            opponents do
                        </h1>
                        <p>
                            Still in Prep is a free chess opening trainer. Save
                            the lines you play, and it shows which common
                            replies you have no answer to, then drills you on
                            the ones you do.
                        </p>
                        <Link
                            href="/register"
                            className={`${ui.button} ${ui.primary} ${styles.start}`}
                            prefetch={true}
                        >
                            Create an account
                        </Link>
                    </div>
                </Demo>
                <dl className={styles.questions}>
                    <div>
                        <dt>What is an opening repertoire?</dt>
                        <dd>
                            The moves you plan to play at the start of a chess
                            game, with an answer ready for what your opponent
                            might do. You keep one for each opening, as White or
                            as Black.
                        </dd>
                    </div>
                    <div>
                        <dt>How does it find the holes?</dt>
                        <dd>
                            It compares your saved lines with games played on
                            Lichess, at the ratings and time controls you
                            choose, and lists the most common replies you
                            haven&apos;t prepared for.
                        </dd>
                    </div>
                </dl>
            </main>
            <footer className={styles.footer}>
                <p>
                    Game data from the{" "}
                    <a href="https://lichess.org/analysis#explorer">
                        Lichess opening explorer
                    </a>
                </p>
                <Link href="/privacy">Privacy policy</Link>
            </footer>
        </div>
    );
};

export default LandingPage;
