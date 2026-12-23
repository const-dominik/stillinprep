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

        <h2>2. Information We Collect</h2>
        <p>
            When you sign in using one of our supported login methods (Google,
            GitHub, or email/password), we collect:
        </p>
        <ul>
            <li>
                Your email address (stored in our database for authentication
                purposes)
            </li>
        </ul>
        <p>If you load your games from Lichess or Chess.com, we also store:</p>
        <ul>
            <li>The usernames you entered for those sites</li>
            <li>
                Which opening moves came up in more than 5 of those games, how
                often, and how you scored with them
            </li>
        </ul>
        <p>
            We don&apos;t store the games themselves, and nobody else can see
            this data in the app. Loading your games again replaces it, and
            “Forget games” in the “Your games” panel deletes it. The moves
            themselves stay in our database without any link to you.
        </p>
        <p>We do not store or process any other personal data.</p>
        <p>
            We do not access your Gmail messages, contacts, or any other data
            from your Google account.
        </p>

        <h2>3. How We Use Information</h2>
        <p>We use your email address only to:</p>
        <ul>
            <li>Authenticate your login</li>
            <li>Identify your account in our system</li>
        </ul>
        <p>
            We use the data from your games only to show you what you usually
            play in your repertoires.
        </p>

        <h2>4. Data Sharing</h2>
        <p>We do not share, sell, or rent your information to third parties.</p>
        <p>Your data is only used to provide the features of the app.</p>
        <p>
            When you load your games, your browser asks Lichess or Chess.com for
            them directly, so those sites see the username you entered and your
            IP address.
        </p>

        <h2>5. Data Security</h2>
        <p>
            We use industry-standard security measures to protect your
            information.
        </p>

        <h2>6. Your Choices</h2>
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
