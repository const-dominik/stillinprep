"use client";

import { ConfirmProvider } from "@/lib/context/confirm/ConfirmContext";
import { DbRepertoires } from "@/lib/types/backend-types";
import { RepertoirePreviews, SessionUser } from "@/lib/types/types";
import { useState } from "react";
import { LuPlus } from "react-icons/lu";
import AppHeader from "../ui/AppHeader";
import ui from "../ui/ui.module.scss";
import Contents from "./lists/Contents";
import { filterChapters, getChapters } from "./lists/listed";
import Preview from "./lists/Preview";
import { PreviewsContext } from "./lists/RepertoirePicture";
import GetCreateForm from "./repertoire-option/GetCreateForm";
import RepertoireEditMode from "./repertoire-option/RepertoireEditMode";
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
    const [search, setSearch] = useState("");
    const [pointedId, setPointedId] = useState("");
    const [editedId, setEditedId] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const [removedIds, setRemovedIds] = useState<string[]>([]);

    const isKept = ({ id }: { id: string }) => !removedIds.includes(id);
    const chapters = getChapters({
        owned: allRepertoires.owned.filter(isKept),
        shared: allRepertoires.shared,
        public: allRepertoires.public.filter(isKept),
    });
    const repertoires = chapters.flatMap((chapter) => chapter.repertoires);
    const found = filterChapters(chapters, search);
    const hasOwn = repertoires.some(({ isOwned }) => isOwned);

    // someone without a repertoire is here to make one
    const hasForm = isCreating || !hasOwn;

    const edited = allRepertoires.owned.find(({ id }) => id === editedId);
    const shownId = editedId || pointedId;
    const shown =
        repertoires.find(({ id }) => id === shownId) ??
        found.flatMap((chapter) => chapter.repertoires).at(0);

    return (
        <ConfirmProvider>
            <AppHeader section="repertoires" />
            <PreviewsContext value={previews}>
                <main className={styles.page}>
                    {!edited && (
                        <div className={styles.heading}>
                            <h1 className={styles.title}>Contents</h1>
                            {repertoires.length > 0 && (
                                <input
                                    type="search"
                                    placeholder="Find repertoire..."
                                    aria-label="Find repertoire"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className={`${ui.input} ${styles.search}`}
                                />
                            )}
                            {hasOwn && (
                                <button
                                    type="button"
                                    className={`${ui.button} ${ui.primary}`}
                                    aria-expanded={isCreating}
                                    onClick={() => setIsCreating(!isCreating)}
                                >
                                    <LuPlus aria-hidden="true" />
                                    New repertoire
                                </button>
                            )}
                        </div>
                    )}
                    {!edited && hasForm && (
                        <GetCreateForm
                            onCancel={
                                hasOwn ? () => setIsCreating(false) : undefined
                            }
                        />
                    )}
                    <div className={styles.layout}>
                        {edited ? (
                            <RepertoireEditMode
                                editedSettingsData={edited}
                                setEditedSettingsId={setEditedId}
                                setRemovedRepertoires={setRemovedIds}
                                nickname={user.nickname!}
                            />
                        ) : (
                            <div>
                                {found.length === 0 && (
                                    <p>
                                        No repertoire matches &quot;{search}
                                        &quot;.
                                    </p>
                                )}
                                <Contents
                                    chapters={found}
                                    shownId={shown?.id}
                                    onPoint={({ id }) => setPointedId(id)}
                                    onEdit={setEditedId}
                                />
                            </div>
                        )}
                        {shown && <Preview repertoire={shown} />}
                    </div>
                </main>
            </PreviewsContext>
        </ConfirmProvider>
    );
};

export default RepertoireList;
