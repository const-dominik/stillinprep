import { playUciLine } from "@/components/utils/uci";
import { SITE_NAME, SITE_TITLE } from "@/lib/site";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = `${SITE_TITLE}. A board with the Caro-Kann Defense.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SQUARE = 64;
const INK = "#14110f";

// Caro-Kann, the same opening as on the landing page
const LINE = ["e2e4", "c7c6", "d2d4", "d7d5", "f2f3"];
const LAST_MOVE = ["5,5", "6,5"];

/** One entry per square: a FEN letter, or null when it's empty. */
const getSquares = () =>
    playUciLine(LINE)!
        .getFEN()
        .split(" ")[0]
        .replaceAll("/", "")
        .replace(/\d/g, (count) => ".".repeat(Number(count)))
        .split("")
        .map((letter) => (letter === "." ? null : letter));

const loadPiece = async (letter: string) => {
    const color = letter === letter.toUpperCase() ? "w" : "b";
    const file = `${color}${letter.toUpperCase()}.svg`;
    const svg = await readFile(join(process.cwd(), "public/pieces", file));
    return `data:image/svg+xml;base64,${svg.toString("base64")}`;
};

const loadFont = (file: string) =>
    readFile(join(process.cwd(), "src/assets/fonts", file));

const Image = async () => {
    const pieces = new Map(
        await Promise.all(
            [..."pnbrqkPNBRQK"].map(
                async (letter) => [letter, await loadPiece(letter)] as const
            )
        )
    );

    return new ImageResponse(
        <div
            style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 51px 0 72px",
                background: "#ffffff",
                color: INK,
                fontFamily: "Source Serif 4",
            }}
        >
            <div
                style={{ display: "flex", flexDirection: "column", width: 480 }}
            >
                <div style={{ fontFamily: "Old Standard TT", fontSize: 84 }}>
                    {SITE_NAME}
                </div>
                <div style={{ fontSize: 37, color: "#4b4843", marginTop: 20 }}>
                    Free chess opening trainer. Find the holes in your
                    repertoire before your opponents do.
                </div>
            </div>
            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    // the border counts towards the width
                    width: SQUARE * 8 + 6,
                    border: `3px solid ${INK}`,
                }}
            >
                {getSquares().map((letter, i) => {
                    const [row, column] = [Math.floor(i / 8), i % 8];
                    const isDark = (row + column) % 2 === 1;
                    const isLast = LAST_MOVE.includes(`${row},${column}`);
                    return (
                        <div
                            key={i}
                            style={{
                                display: "flex",
                                width: SQUARE,
                                height: SQUARE,
                                background: isLast
                                    ? "#ffee8c"
                                    : isDark
                                      ? "#cfd0cb"
                                      : "#ffffff",
                            }}
                        >
                            {letter && (
                                <img
                                    alt=""
                                    src={pieces.get(letter)}
                                    width={SQUARE}
                                    height={SQUARE}
                                />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>,
        {
            ...size,
            fonts: [
                {
                    name: "Source Serif 4",
                    data: await loadFont(
                        "source-serif-4-latin-400-normal.woff"
                    ),
                },
                {
                    name: "Old Standard TT",
                    data: await loadFont(
                        "old-standard-tt-latin-700-normal.woff"
                    ),
                },
            ],
        }
    );
};

export default Image;
