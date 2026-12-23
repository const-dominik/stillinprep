import Logo from "@/components/ui/Logo";
import type { Metadata } from "next";
import styles from "./privacy.module.scss";

export const metadata: Metadata = {
    title: "Privacy policy",
    description:
        "What data Still in Prep, a chess opening trainer, collects and how it is used.",
    alternates: { canonical: "/privacy" },
};

const PrivacyPolicy = () => (
    <main className={styles.page}>
        <Logo />
        <h1>Privacy Policy</h1>
        <p>Last updated: 12/23/2026</p>

        <h2>1. Introduction</h2>
        <p>
            This Privacy Policy explains how Still In Prep (“we”, “our”, or
            “us”) handles information when you use our application.
        </p>

        <h2>2. Information We Store</h2>
        <p>When you create an account, we store:</p>
        <ul>
            <li>Your email address and nickname</li>
            <li>
                If you sign up with a password, a hash of it, which we
                can&apos;t turn back into your password
            </li>
            <li>
                If you sign in with Google or GitHub, the ID of your account
                there
            </li>
            <li>
                When your email address was verified, and hashes of the links we
                email you to verify it or to reset your password
            </li>
        </ul>
        <p>When you use the app, we store:</p>
        <ul>
            <li>
                Your repertoires: their names, moves, drawings and settings, and
                who you share them with
            </li>
            <li>
                Your puzzle progress: which positions you practiced, how well
                you know them, and when to show them again
            </li>
        </ul>
        <p>If you load your games from Lichess or Chess.com, we also store:</p>
        <ul>
            <li>
                The usernames you entered for those sites, the time control you
                chose, and when you loaded the games
            </li>
            <li>
                How many games you loaded, which opening moves came up in more
                than 5 of them, how often, and how you scored with them
            </li>
        </ul>
        <p>
            We don&apos;t store the games themselves. Loading your games again
            replaces this data.
        </p>
        <p>
            We do not access your Gmail messages, contacts, or any other data
            from your Google account, apart from the basic profile that Google
            sends us when you sign in. GitHub sends us a similar profile. From
            these we only keep your email address and account ID.
        </p>
        <p>
            In your browser, we keep cookies that sign you in and keep you
            signed in for up to 30 days, your choice to hide the arrows on the
            board, and your choice of light or dark mode. We don&apos;t use
            advertising cookies.
        </p>

        <h2>3. How We Use Information</h2>
        <p>We use this information only to:</p>
        <ul>
            <li>Sign you in and identify your account</li>
            <li>Email you links to verify your account or reset a password</li>
            <li>
                Save your repertoires and puzzle progress, and show them to you
                and the people you share them with
            </li>
            <li>Show you what you usually play in your own games</li>
            <li>See which pages are visited and how fast they load</li>
        </ul>

        <h2>4. Who Can See Your Data</h2>
        <p>
            Repertoires are private unless you change that. Anyone with an
            account can open a public repertoire and see your nickname next to
            it. People you share a repertoire with can see both too. Nobody else
            can see your puzzle progress or the data from your games in the app.
        </p>
        <p>We do not sell or rent your information.</p>
        <p>These services receive data so that the app can work:</p>
        <ul>
            <li>
                <strong>Vercel</strong> hosts the app, so it handles everything
                you send us, including your IP address. It also gives us
                statistics about visits: the address of the page, the page you
                came from, your approximate location, browser, device and
                network speed, and how fast the page loaded. Vercel doesn&apos;t
                use cookies for this. It tells visits apart with an ID that
                changes every day.
            </li>
            <li>
                <strong>Our database host</strong> keeps the data listed in
                section 2.
            </li>
            <li>
                <strong>Google</strong> delivers our emails through Gmail, so it
                receives your email address and the links we send you.
            </li>
            <li>
                <strong>Google or GitHub</strong> learns that you use the app if
                you sign in with it.
            </li>
            <li>
                <strong>Lichess</strong> receives the positions we need opening
                statistics for. Our server asks for them, without saying who you
                are.
            </li>
            <li>
                <strong>Lichess or Chess.com</strong> receives the username you
                entered and your IP address if you load your games, because your
                browser asks for them directly.
            </li>
        </ul>

        <h2>5. Data Security</h2>
        <p>
            We use industry-standard security measures to protect your
            information.
        </p>

        <h2>6. Your Choices</h2>
        <p>
            You can delete a repertoire at any time. “Forget games” in the “Your
            games” panel deletes the data from your games. The chess moves
            themselves stay in our database without any link to you, as all
            users share them.
        </p>
        <p>
            To ask for a copy of your data, or to have your account and
            everything in it deleted, email us at the address below.
        </p>
        <p>
            You can revoke our access to your Google account or GitHub account
            at any time from your respective account settings:
        </p>
        <ul>
            <li>
                Google:{" "}
                <a href="https://myaccount.google.com/permissions">
                    https://myaccount.google.com/permissions
                </a>
            </li>
            <li>
                GitHub:{" "}
                <a href="https://github.com/settings/connections/applications">
                    https://github.com/settings/connections/applications
                </a>
            </li>
        </ul>

        <h2>7. Contact Us</h2>
        <p>
            If you have questions about this Privacy Policy, contact:{" "}
            <a href="mailto:stillinprep@gmail.com">stillinprep@gmail.com</a>
        </p>
    </main>
);

export default PrivacyPolicy;
