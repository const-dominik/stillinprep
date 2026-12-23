import Image from "next/image";

/** The king of the side a repertoire is for. */
const ColorPiece = ({ color }: { color: "white" | "black" }) => (
    <Image
        src={color === "white" ? "/pieces/wK.svg" : "/pieces/bK.svg"}
        alt={color === "white" ? "White" : "Black"}
        width={22}
        height={22}
    />
);

export default ColorPiece;
