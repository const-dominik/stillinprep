"use client";

import { ConfirmProvider } from "@/lib/context/confirm/ConfirmContext";
import { DbRepertoires } from "@/lib/types/backend-types";
import { SessionUser } from "@/lib/types/types";
import { Back, GoToPuzzle } from "../utils/Utils";
import OwnedList from "./lists/OwnedList";
import PublicList from "./lists/PublicList";
import SharedList from "./lists/SharedList";
import styles from "./RepertoireList.module.scss";

const RepertoireList = ({
    allRepertoires,
    user,
}: {
    allRepertoires: DbRepertoires;
    user: SessionUser;
}) => {
    return (
        <ConfirmProvider>
            <div>
                <div className={styles["nav"]}>
                    <Back url="/mode" />
                    <GoToPuzzle />
                </div>
                <div className={styles["window-container"]}>
                    <PublicList
                        publicRepertoires={allRepertoires["public"]}
                        user={user}
                    />
                    <OwnedList
                        ownedRepertoires={allRepertoires["owned"]}
                        user={user}
                    />
                    <SharedList sharedRepertoires={allRepertoires["shared"]} />
                </div>
            </div>
        </ConfirmProvider>
    );
};

export default RepertoireList;
