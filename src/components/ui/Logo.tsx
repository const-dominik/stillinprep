import { Pieces } from "@/lib/types/types";
import { pieceAssets } from "@/lib/utils";
import Link from "next/link";
import styles from "./Logo.module.scss";

const Logo = ({
    href = "/",
    compact = false,
}: {
    href?: string;
    compact?: boolean;
}) => (
    <Link href={href} className={styles.logo} prefetch={true}>
        <span className={styles.mark}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG, nothing to optimize */}
            <img src={pieceAssets[Pieces.BLACK_KNIGHT]} alt="" />
        </span>
        <span
            className={`${styles.name} ${compact ? styles["compact-name"] : ""}`}
        >
            Still in Prep
        </span>
    </Link>
);

export default Logo;
