import ui from "@/components/ui/ui.module.scss";

const colors = [
    { value: "white", label: "White" },
    { value: "black", label: "Black" },
] as const;

const ColorChoice = ({
    color,
    setColor,
}: {
    color: "white" | "black";
    setColor: (color: "white" | "black") => void;
}) => (
    <div className={ui.segments} role="group" aria-label="Your color">
        {colors.map(({ value, label }) => (
            <button
                type="button"
                key={value}
                className={ui.segment}
                aria-pressed={color === value}
                onClick={() => setColor(value)}
            >
                {label}
            </button>
        ))}
    </div>
);

export default ColorChoice;
