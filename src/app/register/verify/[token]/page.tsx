import { SmallInfoPage } from "@/components/utils/Utils";
import { verifyEmail } from "@/lib/actions/register";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Verify your email",
    robots: { index: false },
    referrer: "no-referrer",
};

const Content = async ({ params }: { params: Promise<{ token: string }> }) => {
    const { token } = await params;
    const result = await verifyEmail(token);

    return result.success ? (
        <SmallInfoPage title="Email verified">
            Your account is ready.
        </SmallInfoPage>
    ) : (
        <SmallInfoPage title="This link didn't work">
            {String(result.error)}
        </SmallInfoPage>
    );
};

export default Content;
