import { getAppUrl, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/site";
import "@/styles/globals.scss";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    metadataBase: new URL(getAppUrl()),
    title: {
        default: SITE_TITLE,
        template: `%s | ${SITE_NAME}, chess opening trainer`,
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    keywords: [
        "chess opening trainer",
        "chess opening repertoire",
        "chess openings",
        "spaced repetition",
        "Stockfish",
        "Lichess",
    ],
    // "./" is the address of the page itself
    alternates: { canonical: "./" },
    openGraph: {
        url: "./",
        type: "website",
        siteName: SITE_NAME,
        locale: "en_US",
    },
    twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
    themeColor: "#0b0c0c",
    colorScheme: "dark",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            className={`${geistSans.variable} ${geistMono.variable}`}
        >
            <body>
                {children}
                <Analytics />
                <SpeedInsights />
            </body>
        </html>
    );
}
