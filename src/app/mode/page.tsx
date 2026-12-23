import ModeChoice from "@/components/mode-choice/ModeChoice";
import { protectRoute } from "@/lib/auth";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Choose a mode",
};

const Page = async () => {
    await protectRoute();

    return <ModeChoice />;
};

export default Page;
