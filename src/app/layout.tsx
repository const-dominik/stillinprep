import Statistics from "@/components/Statistics";
import { getAppUrl, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";
import "@/styles/globals.scss";
import type { Metadata } from "next";
import { Old_Standard_TT, Source_Serif_4 } from "next/font/google";

const sourceSerif = Source_Serif_4({
    variable: "--font-source-serif",
    subsets: ["latin", "latin-ext"],
});

const oldStandard = Old_Standard_TT({
    variable: "--font-old-standard",
    subsets: ["latin", "latin-ext"],
    weight: ["400", "700"],
    style: ["normal", "italic"],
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

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            className={`${sourceSerif.variable} ${oldStandard.variable}`}
            // the script below sets data-theme before React starts
            suppressHydrationWarning
        >
            <body>
                <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
                {children}
                <Statistics />
            </body>
        </html>
    );
}
