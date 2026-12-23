"use client";

import { ConfirmProvider } from "@/lib/context/confirm/ConfirmContext";
import { DbRepertoires } from "@/lib/types/backend-types";
import { RepertoirePreviews, SessionUser } from "@/lib/types/types";
import AppHeader from "../ui/AppHeader";
import OwnedList from "./lists/OwnedList";
import PublicList from "./lists/PublicList";
import { PreviewsContext } from "./lists/RepertoirePicture";
import SharedList from "./lists/SharedList";
import styles from "./RepertoireList.module.scss";

const RepertoireList = ({
    allRepertoires,
    user,
    previews,
}: {
    allRepertoires: DbRepertoires;
    user: SessionUser;
    previews: Promise<RepertoirePreviews>;
}) => {
    return (
        <ConfirmProvider>
            <AppHeader section="repertoires" />
            <PreviewsContext value={previews}>
                <main className={styles.layout}>
                    <div>
                        <OwnedList
                            ownedRepertoires={allRepertoires["owned"]}
                            user={user}
                        />
                    </div>
                    <div className={styles.others}>
                        <SharedList
                            sharedRepertoires={allRepertoires["shared"]}
                        />
                        <PublicList
                            publicRepertoires={allRepertoires["public"]}
                        />
                    </div>
                </main>
            </PreviewsContext>
        </ConfirmProvider>
    );
};

export default RepertoireList;
