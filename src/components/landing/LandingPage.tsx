import Logo from "@/components/ui/Logo";
import ui from "@/components/ui/ui.module.scss";
import Link from "next/link";
import EditorExample from "./EditorExample";
import styles from "./LandingPage.module.scss";

const LandingPage = () => {
    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <Logo />
                <Link href="/login" className={ui.button} prefetch={true}>
                    Log in
                </Link>
            </header>
            <main>
                <div className={styles.hero}>
                    <div className={styles.pitch}>
                        <h1>
                            Find the holes in your openings before your
                            opponents do
                        </h1>
                        <p>
                            Save the lines you play. Still in Prep shows which
                            common replies you have no answer to, then drills
                            you on the ones you do. It&apos;s free.
                        </p>
                        <Link
                            href="/register"
                            className={`${ui.button} ${ui.primary} ${styles.start}`}
                            prefetch={true}
                        >
                            Create an account
                        </Link>
                    </div>
                    <EditorExample />
                </div>
                <dl className={styles.features}>
                    <div>
                        <dt>Games at your level</dt>
                        <dd>
                            See what people play in every position and how it
                            scores, filtered by rating and time control. Or
                            switch to master games.
                        </dd>
                    </div>
                    <div>
                        <dt>Stockfish in the browser</dt>
                        <dd>
                            The engine&apos;s three best moves for the position
                            on the board, at the depth you set.
                        </dd>
                    </div>
                    <div>
                        <dt>Puzzles from your own lines</dt>
                        <dd>
                            Play the move you prepared. Spaced repetition brings
                            back the ones you missed.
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
