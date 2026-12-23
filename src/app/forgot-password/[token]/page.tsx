import NewPassword from "@/components/auth-forms/NewPasswordForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Choose a new password",
    robots: { index: false },
    referrer: "no-referrer",
};

const Page = async ({ params }: { params: Promise<{ token: string }> }) => {
    const { token } = await params;
    return <NewPassword token={token} />;
};

export default Page;
