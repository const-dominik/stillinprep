import ForgotPassword from "@/components/auth-forms/ForgotPasswordForm";
import { auth } from "@/lib/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
    title: "Reset your password",
    alternates: { canonical: "/forgot-password" },
};

const Page = async () => {
    const session = await auth();
    if (session?.user) redirect("/repertoire");

    return <ForgotPassword />;
};

export default Page;
