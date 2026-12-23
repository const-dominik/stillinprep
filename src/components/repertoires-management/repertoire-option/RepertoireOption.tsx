import ui from "@/components/ui/ui.module.scss";
import { Repertoire } from "@/lib/types/types";
import Link from "next/link";
import { MouseEvent } from "react";
import { LuSettings } from "react-icons/lu";
import { RepertoireMoves, RepertoirePicture } from "../lists/RepertoirePicture";
import styles from "./styles/RepertoireOption.module.scss";

const getSharingInfo = ({ visibility, hasAccess }: Repertoire) => {
    if (visibility === "public") return "Public";
    if (hasAccess.length > 0) return `Shared with ${hasAccess.length}`;
    return "";
};

const RepertoireOption = ({
    repertoire,
    setEditedSettingsId,
    creatingRepertoire,
}: {
    repertoire: Repertoire;
    setEditedSettingsId: (id: string) => void;
    creatingRepertoire: string;
}) => {
    const { id, name, color } = repertoire;
    const sharingInfo = getSharingInfo(repertoire);

    // the page is about to move to the repertoire being created
    const handleLinkClick = (e: MouseEvent) => {
        if (creatingRepertoire) e.preventDefault();
    };

    return (
        <li className={styles.tile}>
            <div className={styles.picture}>
                <RepertoirePicture id={id} color={color} />
            </div>
            <div>
                <Link
                    href={`/repertoire/${id}`}
                    className={styles.link}
                    onClick={handleLinkClick}
                >
                    {name}
                </Link>
                <p className={styles.moves}>
                    <RepertoireMoves id={id} emptyText="No moves yet" />
                </p>
                {sharingInfo && <p className={styles.sharing}>{sharingInfo}</p>}
            </div>
            <button
                type="button"
                className={`${ui["icon-button"]} ${styles.settings}`}
                aria-label={`Settings for ${name}`}
                title="Settings"
                data-testid="settings"
                disabled={Boolean(creatingRepertoire)}
                onClick={() => setEditedSettingsId(id)}
            >
                <LuSettings aria-hidden="true" />
            </button>
        </li>
    );
};

export default RepertoireOption;
