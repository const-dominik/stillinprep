import GamesPage from "@/components/games/GamesPage";
import { protectRoute } from "@/lib/auth";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Your games" };

const Page = async () => {
    await protectRoute();
    return <GamesPage />;
};

export default Page;
