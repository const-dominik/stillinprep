import Image from "next/image";
import styles from "./styles/ColorChoice.module.scss";

const colors = [
    { value: "white", label: "White", king: "/pieces/wK.svg" },
    { value: "black", label: "Black", king: "/pieces/bK.svg" },
] as const;

const ColorChoice = ({
    color,
    setColor,
}: {
    color: "white" | "black";
    setColor: (color: "white" | "black") => void;
}) => (
    <div className={styles.choice} role="group" aria-label="Your color">
        {colors.map(({ value, label, king }) => (
            <button
                type="button"
                key={value}
                className={styles.color}
                aria-pressed={color === value}
                onClick={() => setColor(value)}
            >
                <span className={styles.king}>
                    <Image src={king} alt="" width={22} height={22} />
                </span>
                {label}
            </button>
        ))}
    </div>
);

export default ColorChoice;
