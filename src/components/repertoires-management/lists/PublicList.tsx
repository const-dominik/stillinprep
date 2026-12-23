"use client";

import { useState } from "react";

import { DbRepertoires } from "@/lib/types/backend-types";
import ListElement from "./ListElement";
import ListSection from "./ListSection";

const PublicList = ({
    publicRepertoires,
}: {
    publicRepertoires: DbRepertoires["public"];
}) => {
    const [search, setSearch] = useState("");

    const filteredRepertoires = publicRepertoires.filter(({ name }) =>
        name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <ListSection
            title="Public repertoires"
            search={search}
            setSearch={setSearch}
            hasRepertoires={publicRepertoires.length > 0}
            hasResults={filteredRepertoires.length > 0}
            emptyText="There are no public repertoires."
        >
            <ul>
                {filteredRepertoires.map((repertoire) => (
                    <ListElement
                        name={repertoire.name}
                        owner={repertoire.owner.nickname}
                        color={repertoire.color}
                        id={repertoire.id}
                        key={repertoire.id}
                    />
                ))}
            </ul>
        </ListSection>
    );
};

export default PublicList;
