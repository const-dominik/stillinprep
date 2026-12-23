import LoginForm from "@/components/auth-forms/LoginForm";
import { auth } from "@/lib/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
    title: "Log in",
    description: "Log in to your chess opening repertoires on Still in Prep.",
    alternates: { canonical: "/login" },
};

const Page = async () => {
    const session = await auth();
    if (session?.user) redirect("/repertoire");

    return <LoginForm />;
};

export default Page;
