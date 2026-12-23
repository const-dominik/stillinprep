import ui from "@/components/ui/ui.module.scss";
import { Dispatch, ReactNode, SetStateAction } from "react";
import styles from "./styles.module.scss";

/** A titled list with its own search, shown once there is something to search. */
const ListSection = ({
    title,
    search,
    setSearch,
    hasRepertoires,
    emptyText,
    hasResults,
    children,
}: {
    title: string;
    search: string;
    setSearch: Dispatch<SetStateAction<string>>;
    hasRepertoires: boolean;
    emptyText: ReactNode;
    hasResults: boolean;
    children: ReactNode;
}) => (
    <section>
        <div className={styles.heading}>
            <h2 className={styles.title}>{title}</h2>
            {hasRepertoires && (
                <input
                    type="search"
                    placeholder="Find repertoire..."
                    aria-label={`Search: ${title}`}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className={`${ui.input} ${styles.search}`}
                />
            )}
        </div>
        {!hasRepertoires && (
            <p className={styles["no-repertoires"]}>{emptyText}</p>
        )}
        {hasRepertoires && !hasResults && (
            <p className={styles["no-repertoires"]}>
                No repertoire matches &quot;{search}&quot;.
            </p>
        )}
        {children}
    </section>
);

export default ListSection;
