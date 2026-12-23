import { NextResponse } from "next/server";
import { auth, getPendingStep, isTestMode } from "./lib/auth";

/**
 * Sends visitors who can't use the app yet to the right page before anything
 * renders. Pages and server actions still check for themselves.
 */
export const proxy = auth((request) => {
    if (isTestMode()) return NextResponse.next();

    const user = request.auth?.user;
    const destination = user ? getPendingStep(user) : "/login";

    if (destination) {
        return NextResponse.redirect(new URL(destination, request.nextUrl));
    }

    return NextResponse.next();
});

export const config = {
    matcher: [
        "/mode/:path*",
        "/repertoire/:path*",
        "/puzzles/:path*",
        "/games/:path*",
    ],
};
