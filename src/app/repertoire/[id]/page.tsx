import Repertoire from "@/components/repertoire/Repertoire";
import { SmallInfoPage } from "@/components/utils/Utils";
import { getRepertoire } from "@/lib/actions/repertoire";
import { getGameStats } from "@/lib/actions/yourGames";
import { protectRoute } from "@/lib/auth";
import type { Metadata } from "next";
import { cache } from "react";

type Props = { params: Promise<{ id: string }> };

const loadRepertoire = cache(getRepertoire);

export const generateMetadata = async ({
    params,
}: Props): Promise<Metadata> => {
    const { id } = await params;
    const response = await loadRepertoire(id);

    return {
        title: (response.success && response.value?.name) || "Repertoire",
    };
};

const Page = async ({ params }: Props) => {
    await protectRoute();

    const { id } = await params;
    const [response, gameStats] = await Promise.all([
        loadRepertoire(id),
        getGameStats(),
    ]);

    if (!response.success || !response.value) {
        return (
            <SmallInfoPage title="You can't open this repertoire">
                It was deleted, or its owner hasn&apos;t shared it with you.
            </SmallInfoPage>
        );
    }

    return (
        <Repertoire
            repertoireId={id}
            repertoireData={response.value}
            // the repertoire is still useful when these don't load
            gameStats={(gameStats.success && gameStats.value) || null}
            isPublic={!response.value.canEdit}
        />
    );
};

export default Page;
