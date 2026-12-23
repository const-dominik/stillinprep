import Repertoire from "@/components/repertoire/Repertoire";
import { SmallInfoPage } from "@/components/utils/Utils";
import { getRepertoire } from "@/lib/actions/repertoire";
import { protectRoute } from "@/lib/auth";
import { PositionParams } from "@/lib/schema";
import type { Metadata } from "next";
import { cache } from "react";

type Props = {
    params: Promise<{ id: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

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

const Page = async ({ params, searchParams }: Props) => {
    await protectRoute();

    const { id } = await params;
    const response = await loadRepertoire(id);

    if (!response.success || !response.value) {
        return (
            <SmallInfoPage title="You can't open this repertoire">
                It was deleted, or its owner hasn&apos;t shared it with you.
            </SmallInfoPage>
        );
    }

    const { line, reply } = PositionParams.parse(await searchParams);

    return (
        <Repertoire
            startLine={line}
            reply={reply}
            repertoireId={id}
            repertoireData={response.value}
            isPublic={!response.value.canEdit}
        />
    );
};

export default Page;
