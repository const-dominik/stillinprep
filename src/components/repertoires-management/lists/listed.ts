import { DbRepertoires } from "@/lib/types/backend-types";

/** What the contents page needs to know about any repertoire on it. */
export type ListedRepertoire = {
    id: string;
    name: string;
    color: "white" | "black";
    /** Whose it is, or who can see it */
    note: string;
    isOwned: boolean;
};

export type Chapter = {
    title: string;
    /** Shown instead of the list. Without it, an empty chapter is left out. */
    emptyText?: string;
    repertoires: ListedRepertoire[];
};

const getSharingNote = ({
    visibility,
    hasAccess,
}: DbRepertoires["owned"][number]) => {
    if (visibility === "public") return "Public";
    if (hasAccess.length > 0) return `Shared with ${hasAccess.length}`;
    return "Private";
};

export const getChapters = ({
    owned,
    shared,
    public: publicOnes,
}: DbRepertoires): Chapter[] => {
    const own = owned.map((repertoire) => ({
        ...repertoire,
        note: getSharingNote(repertoire),
        isOwned: true,
    }));

    return [
        {
            title: "Playing White",
            repertoires: own.filter(({ color }) => color === "white"),
        },
        {
            title: "Playing Black",
            repertoires: own.filter(({ color }) => color === "black"),
        },
        {
            title: "Shared with you",
            emptyText: "Nobody shared a repertoire with you.",
            repertoires: shared.map((repertoire) => ({
                ...repertoire,
                note: `${repertoire.owner.nickname}, ${
                    repertoire.accessMode === "readonly"
                        ? "view only"
                        : "can edit"
                }`,
                isOwned: false,
            })),
        },
        {
            title: "Public repertoires",
            emptyText: "There are no public repertoires.",
            repertoires: publicOnes.map((repertoire) => ({
                ...repertoire,
                note: repertoire.owner.nickname,
                isOwned: false,
            })),
        },
    ];
};

export const filterChapters = (chapters: Chapter[], search: string) => {
    const query = search.trim().toLowerCase();
    if (!query) {
        return chapters.filter(
            ({ repertoires, emptyText }) => repertoires.length > 0 || emptyText
        );
    }
    return chapters
        .map((chapter) => ({
            ...chapter,
            repertoires: chapter.repertoires.filter(({ name }) =>
                name.toLowerCase().includes(query)
            ),
        }))
        .filter(({ repertoires }) => repertoires.length > 0);
};
