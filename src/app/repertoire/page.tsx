import RepertoireList from "@/components/repertoires-management/RepertoireList";
import { SmallInfoPage } from "@/components/utils/Utils";
import { getRepertoires } from "@/lib/actions/repertoire";
import { protectRoute } from "@/lib/auth";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Repertoires" };

const Page = async () => {
    const user = await protectRoute();
    const response = await getRepertoires();

    if (!user || !response.success || !response.value) {
        return (
            <SmallInfoPage title="Your repertoires didn't load">
                Reload the page to try again.
            </SmallInfoPage>
        );
    }

    return <RepertoireList allRepertoires={response.value} user={user} />;
};

export default Page;
