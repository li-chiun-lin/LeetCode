/**
 * Shared runtime state, DOM element bindings, viewport helper, and small utilities.
 */

export const state = {
    manifest: null,
    problemsById: new Map(),
    demoCountsByTag: {},
    filtered: [],
    renderedCount: 0,
    filters: { query: "", diff: "all", tag: "all", tagGroup: null, demoOnly: false },
    overviewView: localStorage.getItem("lc-overview-view") === "family" ? "family" : "number",
    overviewTab: "visualizations",
    familyOpenState: new Map(),
    mode: "problems",
    activeId: null,
    activePlayers: [],
    renderToken: 0,
    algo: {
        status: "idle", // "idle" | "loading" | "ready" | "failed"
        error: null,
        manifest: null,
        nodesBySlug: new Map(),
        tagLabelToSlug: new Map(),
        slugToCanonical: new Map(),
        childrenBySlug: new Map(),
        activeSlug: null,
        filters: { query: "", level: "all", writtenOnly: true },
        treeOpenState: new Map(),
        mapOpenFamilies: new Set(),
    },
};

export const dom = {
    totalPill: document.getElementById("total-pill"),
    navProblems: document.getElementById("nav-problems"),
    navAlgorithms: document.getElementById("nav-algorithms"),
    themeToggle: document.getElementById("theme-toggle"),
    hljsLight: document.getElementById("hljs-light"),
    hljsDark: document.getElementById("hljs-dark"),
    menuToggle: document.getElementById("menu-toggle"),
    sidebar: document.getElementById("sidebar"),
    sidebarProblemsPanel: document.getElementById("sidebar-problems-panel"),
    sidebarAlgorithmsPanel: document.getElementById("sidebar-algorithms-panel"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    searchInput: document.getElementById("search-input"),
    algoSearchInput: null,
    demoFilterBtn: document.getElementById("demo-filter-btn"),
    tagFilter: document.getElementById("tag-filter"),
    resultCount: document.getElementById("result-count"),
    filterLiveRegion: document.getElementById("filter-live-region"),
    problemList: document.getElementById("problem-list"),
    mainPane: document.getElementById("main-pane"),
    mainContent: document.getElementById("main-content"),
    siteFooter: document.getElementById("site-footer"),
};

export function updateTopbarPill() {
    if (!dom.totalPill) return;
    if (state.mode === "algorithms") {
        const c = state.algo.manifest?.counts;
        if (c) {
            dom.totalPill.textContent = `${c.authored} / ${c.canonical} guides`;
        } else if (state.algo.status === "failed") {
            dom.totalPill.textContent = "Guides unavailable";
        } else {
            dom.totalPill.textContent = "Loading guides…";
        }
    } else if (state.manifest) {
        dom.totalPill.textContent = `${state.manifest.counts.total.toLocaleString()} problems`;
    }
}

export function setAppMode(nextMode) {
    const mode = nextMode === "algorithms" ? "algorithms" : "problems";
    const changed = state.mode !== mode;
    state.mode = mode;

    const isAlgo = mode === "algorithms";
    if (dom.navProblems) {
        dom.navProblems.classList.toggle("is-active", !isAlgo);
        if (!isAlgo) dom.navProblems.setAttribute("aria-current", "page");
        else dom.navProblems.removeAttribute("aria-current");
    }
    if (dom.navAlgorithms) {
        dom.navAlgorithms.classList.toggle("is-active", isAlgo);
        if (isAlgo) dom.navAlgorithms.setAttribute("aria-current", "page");
        else dom.navAlgorithms.removeAttribute("aria-current");
    }
    dom.sidebarProblemsPanel?.classList.toggle("hidden", isAlgo);
    dom.sidebarAlgorithmsPanel?.classList.toggle("hidden", !isAlgo);
    dom.sidebar?.setAttribute("aria-label", isAlgo ? "Algorithm guide navigation" : "Problem navigation");
    updateTopbarPill();
    return changed;
}

export const MOBILE_MQ = window.matchMedia("(max-width: 1024px)");

export function isMobileViewport() {
    return MOBILE_MQ.matches;
}

export function destroyActivePlayers() {
    while (state.activePlayers.length > 0) {
        const player = state.activePlayers.pop();
        player?.destroy();
    }
}

export function setFooterVisible(visible) {
    if (dom.siteFooter) {
        dom.siteFooter.hidden = !visible;
        dom.siteFooter.classList.toggle("hidden", !visible);
    }
    dom.mainPane?.classList.toggle("has-footer", visible);
}

export function encodePath(relPath) {
    return relPath.split("/").map((seg) => encodeURIComponent(seg)).join("/");
}

export function diffBadgeClass(diff) {
    if (diff === "Easy") return "badge badge-easy";
    if (diff === "Medium") return "badge badge-medium";
    if (diff === "Hard") return "badge badge-hard";
    return "badge badge-unknown";
}

export function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
