import PuzzlePage from "@/components/puzzles/PuzzlePage";
import { getSpacedRepetitionData } from "@/lib/actions/puzzles";
import { getGlobalRepertoire, getRepertoires } from "@/lib/actions/repertoire";
import { protectRoute } from "@/lib/auth";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Puzzles" };

const Page = async () => {
    await protectRoute();

    const [paths, repertoires, spacedData] = await Promise.all([
        getGlobalRepertoire(),
        getRepertoires(),
        getSpacedRepetitionData(),
    ]);

    if (
        !paths.success ||
        !paths.value ||
        !repertoires.success ||
        !repertoires.value ||
        !spacedData.success ||
        !spacedData.value
    ) {
        throw new Error("Puzzles couldn't be loaded.");
    }

    return (
        <PuzzlePage
            paths={paths.value}
            repertoires={repertoires.value.owned}
            spacedData={spacedData.value}
        />
    );
};

export default Page;
