import RegistrationForm from "@/components/auth-forms/RegistrationForm";
import { auth } from "@/lib/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
    title: "Create an account",
    alternates: { canonical: "/register" },
};

const Page = async () => {
    const session = await auth();
    if (session?.user) redirect("/repertoire");

    return <RegistrationForm />;
};

export default Page;
