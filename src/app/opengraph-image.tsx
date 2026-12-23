import { SITE_NAME } from "@/lib/site";
import { ImageResponse } from "next/og";

export const alt = `${SITE_NAME} - Chess opening repertoire builder`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SQUARES = Array.from({ length: 64 }, (_, i) => i);

const Image = () =>
    new ImageResponse(
        <div
            style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 80px",
                background: "#0a0a0b",
                color: "#f4f4f5",
            }}
        >
            <div
                style={{ display: "flex", flexDirection: "column", width: 560 }}
            >
                <div style={{ fontSize: 76 }}>{SITE_NAME}</div>
                <div style={{ fontSize: 34, color: "#a1a1aa", marginTop: 20 }}>
                    Build your chess openings, find the gaps, and drill them.
                </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", width: 400 }}>
                {SQUARES.map((i) => {
                    const isDark = (Math.floor(i / 8) + i) % 2 === 1;
                    return (
                        <div
                            key={i}
                            style={{
                                width: 50,
                                height: 50,
                                background: isDark ? "#27272a" : "#71717a",
                            }}
                        />
                    );
                })}
            </div>
        </div>,
        size
    );

export default Image;
