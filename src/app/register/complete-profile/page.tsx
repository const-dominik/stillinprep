import CompleteProfileForm from "@/components/auth-forms/CompleteProfileForm";
import { auth } from "@/lib/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Choose a nickname" };

const Page = async () => {
    const session = await auth();

    if (!session?.user) redirect("/login");
    if (session.user.nickname) redirect("/repertoire");

    return <CompleteProfileForm />;
};

export default Page;
