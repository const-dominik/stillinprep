import LandingPage from "@/components/landing/LandingPage";
import { auth, getPendingStep } from "@/lib/auth";
import { getAppUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { redirect } from "next/navigation";

/** Tells search engines what the app is, in the schema.org vocabulary. */
const getStructuredData = () => {
    const url = `${getAppUrl()}/`;

    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": `${url}#website`,
                url,
                name: SITE_NAME,
                alternateName: ["StillInPrep", "stillinprep.com"],
                description: SITE_DESCRIPTION,
                inLanguage: "en",
            },
            {
                "@type": "WebApplication",
                "@id": `${url}#app`,
                url,
                name: SITE_NAME,
                description: SITE_DESCRIPTION,
                applicationCategory: "EducationalApplication",
                applicationSubCategory: "Chess opening trainer",
                operatingSystem: "Any",
                browserRequirements: "Requires JavaScript",
                isAccessibleForFree: true,
                offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
                featureList: [
                    "Build chess opening repertoires for White and Black",
                    "Find common replies the repertoire has no answer to",
                    "See how often moves are played on Lichess, by rating and time control",
                    "Analyze positions with Stockfish in the browser",
                    "Practice saved lines as puzzles with spaced repetition",
                ],
                image: `${url}opengraph-image`,
            },
        ],
    };
};

const Home = async () => {
    const session = await auth();
    if (session?.user) {
        redirect(getPendingStep(session.user) ?? "/repertoire");
    }

    return (
        <>
            <script
                type="application/ld+json"
                // Escaped, so the text could never close the script tag
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(getStructuredData()).replaceAll(
                        "<",
                        "\\u003c"
                    ),
                }}
            />
            <LandingPage />
        </>
    );
};

export default Home;
