import Repertoire from "@/components/repertoire/Repertoire";
import { SmallInfoPage } from "@/components/utils/Utils";
import { getRepertoire } from "@/lib/actions/repertoire";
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
    const response = await loadRepertoire(id);

    if (!response.success || !response.value) {
        return (
            <SmallInfoPage>
                Page doesn&apos;t exist or you&apos;re unauthorized.
            </SmallInfoPage>
        );
    }

    return (
        <Repertoire
            repertoireId={id}
            repertoireData={response.value}
            isPublic={!response.value.canEdit}
        />
    );
};

export default Page;
