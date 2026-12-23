"use client";

import { DbRepertoires } from "@/lib/types/backend-types";
import { SessionUser } from "@/lib/types/types";
import Link from "next/link";
import { useState } from "react";
import FakeRepertoireOption from "../repertoire-option/FakeRepertoireOption";
import GetCreateForm from "../repertoire-option/GetCreateForm";
import RepertoireEditMode from "../repertoire-option/RepertoireEditMode";
import RepertoireOption from "../repertoire-option/RepertoireOption";
import ListSection from "./ListSection";
import styles from "./styles.module.scss";

const OwnedList = ({
    ownedRepertoires,
    user,
}: {
    ownedRepertoires: DbRepertoires["owned"];
    user: SessionUser;
}) => {
    const [search, setSearch] = useState("");
    const [editedSettingsId, setEditedSettingsId] = useState("");
    const [removedRepertoires, setRemovedRepertoires] = useState<string[]>([]);
    const [creatingRepertoire, setCreatingRepertoire] = useState("");

    const filteredRepertoires = ownedRepertoires.filter(
        ({ name, id }) =>
            name.toLowerCase().includes(search.toLowerCase()) &&
            !removedRepertoires.includes(id)
    );

    const hasRepertoires =
        ownedRepertoires.length - removedRepertoires.length > 0;

    const editedRepertoire = ownedRepertoires.find(
        ({ id }) => id === editedSettingsId
    );

    if (editedRepertoire) {
        return (
            <RepertoireEditMode
                editedSettingsData={editedRepertoire}
                setEditedSettingsId={setEditedSettingsId}
                setRemovedRepertoires={setRemovedRepertoires}
                nickname={user.nickname!}
            />
        );
    }

    const groups = [
        { title: "Playing White", color: "white" },
        { title: "Playing Black", color: "black" },
    ]
        .map(({ title, color }) => ({
            title,
            repertoires: filteredRepertoires.filter(
                (repertoire) => repertoire.color === color
            ),
        }))
        .filter(({ repertoires }) => repertoires.length > 0);

    return (
        <>
            <GetCreateForm setCreatingRepertoire={setCreatingRepertoire} />
            <ListSection
                title="Your repertoires"
                search={search}
                setSearch={setSearch}
                hasRepertoires={hasRepertoires}
                hasResults={filteredRepertoires.length > 0}
                emptyText={
                    <>
                        Create your first repertoire above, or{" "}
                        <Link href="/games">build one from your games</Link>.
                    </>
                }
            >
                {creatingRepertoire && (
                    <FakeRepertoireOption name={creatingRepertoire} />
                )}
                {groups.map(({ title, repertoires }) => (
                    <div className={styles.group} key={title}>
                        <h3>{title}</h3>
                        <ul className={styles.tiles}>
                            {repertoires.map((repertoire) => (
                                <RepertoireOption
                                    repertoire={repertoire}
                                    setEditedSettingsId={setEditedSettingsId}
                                    creatingRepertoire={creatingRepertoire}
                                    key={repertoire.id}
                                />
                            ))}
                        </ul>
                    </div>
                ))}
            </ListSection>
        </>
    );
};

export default OwnedList;
