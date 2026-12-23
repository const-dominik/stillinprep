"use client";

import { useState } from "react";

import { DbRepertoires } from "@/lib/types/backend-types";
import ListElement from "./ListElement";
import ListSection from "./ListSection";

const SharedList = ({
    sharedRepertoires,
}: {
    sharedRepertoires: DbRepertoires["shared"];
}) => {
    const [search, setSearch] = useState("");

    const filteredRepertoires = sharedRepertoires.filter(({ name }) =>
        name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <ListSection
            title="Shared with you"
            search={search}
            setSearch={setSearch}
            hasRepertoires={sharedRepertoires.length > 0}
            hasResults={filteredRepertoires.length > 0}
            emptyText="Nobody shared a repertoire with you."
        >
            <ul>
                {filteredRepertoires.map((repertoire) => (
                    <ListElement
                        name={repertoire.name}
                        owner={repertoire.owner.nickname}
                        color={repertoire.color}
                        id={repertoire.id}
                        key={repertoire.id}
                        accessMode={repertoire.accessMode}
                    />
                ))}
            </ul>
        </ListSection>
    );
};

export default SharedList;
