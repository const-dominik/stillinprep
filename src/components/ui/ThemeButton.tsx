"use client";

import { useTheme } from "@/lib/hooks/useTheme";
import { LuMoon, LuSun } from "react-icons/lu";
import ui from "./ui.module.scss";

const ThemeButton = () => {
    const { theme, toggle } = useTheme();
    const isDark = theme === "dark";
    const label = isDark ? "Switch to light mode" : "Switch to dark mode";
    const Icon = isDark ? LuSun : LuMoon;

    return (
        <button
            type="button"
            className={ui["icon-button"]}
            aria-label={label}
            title={label}
            onClick={toggle}
        >
            {theme && <Icon aria-hidden="true" />}
        </button>
    );
};

export default ThemeButton;
