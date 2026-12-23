import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Github from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { redirect } from "next/navigation";
import { authAdapter } from "./server/auth-adapter";
import {
    BadCredentials,
    InvalidCredentials,
    SomethingWentWrong,
} from "./server/auth-errors";
import { findSessionUser, verifyCredentials } from "./server/users";
import { SessionUser } from "./types/types";

const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

// How long a session is trusted before it's checked against the database.
// A password reset or a deleted account ends sessions within this time.
const RECHECK_AFTER_MS = 5 * 60 * 1000;

export const { handlers, auth } = NextAuth({
    adapter: authAdapter,
    session: { strategy: "jwt", maxAge: SESSION_MAX_AGE },
    pages: { signIn: "/login", error: "/login" },
    providers: [
        Google({
            profile: ({ sub, email }) => ({
                id: sub,
                email: email.toLowerCase(),
            }),
        }),
        Github({
            profile: ({ id, email }) => ({
                id: id.toString(),
                email: email?.toLowerCase(),
            }),
        }),
        Credentials({
            credentials: { identifier: {}, password: {} },
            async authorize({ identifier, password }) {
                if (
                    typeof identifier !== "string" ||
                    typeof password !== "string"
                ) {
                    throw new BadCredentials();
                }

                let user;
                try {
                    user = await verifyCredentials(identifier, password);
                } catch (e) {
                    console.error("Login failed:", e);
                    throw new SomethingWentWrong();
                }

                if (!user) throw new InvalidCredentials();
                return user;
            },
        }),
    ],
    callbacks: {
        signIn({ account, profile, user }) {
            if (account?.provider === "google" && !profile?.email_verified) {
                return false;
            }
            return Boolean(user.email);
        },

        async jwt({ token, user, trigger }) {
            const isFresh =
                !user &&
                trigger !== "update" &&
                token.isVerified &&
                token.nickname &&
                Date.now() - (token.checkedAt ?? 0) < RECHECK_AFTER_MS;

            if (isFresh) return token;

            const id = user?.id ?? token.id;
            if (!id) return null;

            let dbUser;
            try {
                dbUser = await findSessionUser(id);
            } catch (e) {
                // Don't sign everyone out because the database is unreachable
                if (user) throw e;
                console.error("Session check failed:", e);
                return token;
            }

            if (!dbUser) return null;
            if (!user && dbUser.sessionVersion !== token.sessionVersion) {
                return null;
            }

            return {
                ...token,
                id: dbUser.id,
                email: dbUser.email,
                nickname: dbUser.nickname,
                hasPassword: dbUser.hasPassword,
                isVerified: dbUser.isVerified,
                sessionVersion: dbUser.sessionVersion,
                checkedAt: Date.now(),
            };
        },

        session({ session, token }) {
            const user: SessionUser = {
                id: token.id!,
                email: token.email!,
                nickname: token.nickname ?? null,
                hasPassword: Boolean(token.hasPassword),
                isVerified: Boolean(token.isVerified),
            };
            return { ...session, user: { ...user, emailVerified: null } };
        },
    },
});

/** Lets the end-to-end tests run without a database. Never on in production. */
export const isTestMode = () =>
    process.env.NODE_ENV !== "production" && process.env.TEST_ENV === "true";

/** Path a user has to visit before they can use the app, if there is one. */
export const getPendingStep = (user: SessionUser) => {
    if (!user.isVerified) return "/register/verify";
    if (!user.nickname) return "/register/complete-profile";
    return null;
};

/** For pages: returns the user, or redirects to whatever they have to do. */
export const protectRoute = async (): Promise<SessionUser | undefined> => {
    if (isTestMode()) return;

    const session = await auth();
    if (!session?.user) redirect("/login");

    const pendingStep = getPendingStep(session.user);
    if (pendingStep) redirect(pendingStep);

    return session.user;
};

/**
 * For server actions, which can be called directly without visiting a page:
 * returns the user only if their account is fully set up.
 */
export const getActiveUser = async (): Promise<SessionUser | null> => {
    const session = await auth();
    if (!session?.user || getPendingStep(session.user)) return null;
    return session.user;
};
