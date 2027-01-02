/**
 * Light/dark theme state and highlight.js stylesheet switching.
 */

import { dom } from "./state.js?v=02cfe96363";

export function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.dataset.theme = theme;
    dom.themeToggle.textContent = isDark ? "☀️" : "🌙";
    if (dom.hljsLight && dom.hljsDark) {
        dom.hljsLight.disabled = isDark;
        dom.hljsDark.disabled = !isDark;
    }
}

export function initTheme() {
    const saved = localStorage.getItem("lc-theme");
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (prefersDark ? "dark" : "light"));

    dom.themeToggle.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        localStorage.setItem("lc-theme", next);
        applyTheme(next);
    });
}
