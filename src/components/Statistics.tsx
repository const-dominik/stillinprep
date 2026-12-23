"use client";

import { hideSecrets } from "@/lib/statistics";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

/** Vercel's statistics about visits, without the codes from emailed links. */
const Statistics = () => (
    <>
        <Analytics beforeSend={hideSecrets} />
        <SpeedInsights beforeSend={hideSecrets} />
    </>
);

export default Statistics;
