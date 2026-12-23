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
        <span className={styles.mark} aria-hidden="true" />
        <span className={compact ? styles["compact-name"] : undefined}>
            Still in Prep
        </span>
    </Link>
);

export default Logo;
