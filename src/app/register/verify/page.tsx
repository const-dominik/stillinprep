import VerifyEmail from "@/components/auth-forms/VerifyEmailForm";
import { auth } from "@/lib/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Verify your email" };

const Page = async () => {
    const session = await auth();

    if (!session?.user) redirect("/login");
    if (session.user.isVerified) redirect("/repertoire");

    return <VerifyEmail />;
};

export default Page;
