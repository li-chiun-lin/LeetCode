/**
 * Contextual Algorithms sidebar panel: search, level filter, written-only toggle,
 * and collapsible family hierarchy tree. Must NOT import algo_view.js.
 */

import { buildFamilyTree } from "./algo_manifest.js?v=80e3bd9ea4";
import { ALGORITHM_FAMILIES } from "./families.js?v=45809f20bb";
import { setSidebarOpen } from "./sidebar.js?v=f376fd8e42";
import { dom, isMobileViewport, state } from "./state.js?v=26c2e1187b";

let onFilterChangeCb = null;
let onRetryCb = null;
let controlsMounted = false;
let levelBtns = [];
let writtenBtn = null;
let countEl = null;
let treeHostEl = null;

function ensureControls() {
    if (controlsMounted || !dom.sidebarAlgorithmsPanel) return;
    controlsMounted = true;

    const panel = dom.sidebarAlgorithmsPanel;
    panel.innerHTML = "";

    const controls = document.createElement("div");
    controls.className = "sidebar-controls algo-sidebar-controls";

    const label = document.createElement("label");
    label.htmlFor = "algo-search-input";
    label.className = "sr-only";
    label.textContent = "Search algorithm guides";
    controls.appendChild(label);

    const searchInput = document.createElement("input");
    searchInput.id = "algo-search-input";
    searchInput.className = "search-input";
    searchInput.type = "search";
    searchInput.placeholder = "Search algorithms…";
    searchInput.autocomplete = "off";
    searchInput.value = state.algo.filters.query;
    let debounce = null;
    searchInput.addEventListener("input", () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            state.algo.filters.query = searchInput.value;
            renderAlgoSidebarTree();
            onFilterChangeCb?.();
        }, 120);
    });
    controls.appendChild(searchInput);
    dom.algoSearchInput = searchInput;

    const levelGroup = document.createElement("div");
    levelGroup.className = "filter-group";
    levelGroup.setAttribute("role", "group");
    levelGroup.setAttribute("aria-label", "Filter guides by level");
    levelBtns = [];
    for (const [val, text] of [
        ["all", "All"],
        ["beginner", "Beginner"],
        ["intermediate", "Interm."],
        ["advanced", "Adv."],
    ]) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `filter-btn${state.algo.filters.level === val ? " is-active" : ""}`;
        btn.dataset.level = val;
        btn.setAttribute("aria-pressed", String(state.algo.filters.level === val));
        btn.textContent = text;
        btn.addEventListener("click", () => {
            state.algo.filters.level = val;
            syncAlgoSidebarControls();
            renderAlgoSidebarTree();
            onFilterChangeCb?.();
        });
        levelBtns.push(btn);
        levelGroup.appendChild(btn);
    }
    controls.appendChild(levelGroup);

    writtenBtn = document.createElement("button");
    writtenBtn.type = "button";
    writtenBtn.className = "filter-btn filter-btn-viz";
    writtenBtn.addEventListener("click", () => {
        state.algo.filters.writtenOnly = !state.algo.filters.writtenOnly;
        syncAlgoSidebarControls();
        renderAlgoSidebarTree();
        onFilterChangeCb?.();
    });
    controls.appendChild(writtenBtn);

    countEl = document.createElement("div");
    countEl.className = "result-count";
    countEl.textContent = "Loading guides…";
    controls.appendChild(countEl);

    treeHostEl = document.createElement("div");
    treeHostEl.className = "algo-sidebar-tree";

    panel.appendChild(controls);
    panel.appendChild(treeHostEl);
}

export function syncAlgoSidebarControls() {
    if (!controlsMounted) return;
    if (dom.algoSearchInput && dom.algoSearchInput.value !== state.algo.filters.query) {
        dom.algoSearchInput.value = state.algo.filters.query;
    }
    for (const btn of levelBtns) {
        const active = btn.dataset.level === state.algo.filters.level;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
    }
    if (writtenBtn) {
        const authored = state.algo.manifest?.counts?.authored;
        const active = state.algo.filters.writtenOnly;
        writtenBtn.classList.toggle("is-active", active);
        writtenBtn.setAttribute("aria-pressed", String(active));
        writtenBtn.textContent = "";
        const dot = document.createElement("span");
        dot.className = "filter-btn-dot";
        dot.setAttribute("aria-hidden", "true");
        const span = document.createElement("span");
        span.textContent = authored != null ? `Written guides only (${authored})` : "Written guides only";
        writtenBtn.appendChild(dot);
        writtenBtn.appendChild(span);
    }
}

function renderSidebarTreeNode(entry, depth) {
    const wrap = document.createElement("div");
    wrap.className = "algo-sb-node";

    const link = document.createElement("a");
    const isCurrent = entry.node.slug === state.algo.activeSlug;
    link.className = `problem-item algo-sb-item${isCurrent ? " is-active" : ""}${entry.contextOnly ? " is-context" : ""}`;
    link.href = `#/algo/${entry.node.slug}`;
    link.dataset.slug = entry.node.slug;
    link.style.paddingLeft = `${9 + depth * 12}px`;
    if (isCurrent) link.setAttribute("aria-current", "page");

    const titleWrap = document.createElement("span");
    titleWrap.className = "algo-sb-title-wrap";
    const statusDot = document.createElement("span");
    statusDot.className = `algo-status-dot ${entry.node.authored ? "is-authored" : "is-pending"}`;
    statusDot.setAttribute("aria-hidden", "true");
    titleWrap.appendChild(statusDot);

    const titleEl = document.createElement("span");
    titleEl.className = "problem-item-title";
    titleEl.textContent = entry.node.title;
    titleWrap.appendChild(titleEl);
    const statusSr = document.createElement("span");
    statusSr.className = "sr-only";
    statusSr.textContent = entry.node.authored ? " (written guide)" : " (coming soon)";
    titleWrap.appendChild(statusSr);
    link.appendChild(titleWrap);

    if (!entry.node.authored) {
        link.title = `${entry.node.title} (Coming soon)`;
    }

    link.addEventListener("click", () => {
        if (isMobileViewport()) setSidebarOpen(false, { restoreFocus: false });
    });
    wrap.appendChild(link);

    if (entry.children.length > 0) {
        const kidBox = document.createElement("div");
        kidBox.className = "algo-sb-children";
        for (const child of entry.children) {
            kidBox.appendChild(renderSidebarTreeNode(child, depth + 1));
        }
        wrap.appendChild(kidBox);
    }
    return wrap;
}

export function renderAlgoSidebarTree() {
    ensureControls();
    syncAlgoSidebarControls();
    if (!treeHostEl || !countEl) return;

    treeHostEl.innerHTML = "";

    const hubLink = document.createElement("a");
    hubLink.className = `problem-item algo-sb-hub-link${state.algo.activeSlug === null && state.mode === "algorithms" ? " is-active" : ""}`;
    hubLink.href = "#/algo";
    hubLink.textContent = "All Algorithm Guides (Hub)";
    hubLink.addEventListener("click", () => {
        if (isMobileViewport()) setSidebarOpen(false, { restoreFocus: false });
    });
    treeHostEl.appendChild(hubLink);

    if (state.algo.status === "idle" || state.algo.status === "loading") {
        countEl.textContent = "Loading guides…";
        const loading = document.createElement("div");
        loading.className = "algo-sb-note";
        loading.textContent = "Loading algorithm hierarchy…";
        treeHostEl.appendChild(loading);
        return;
    }

    if (state.algo.status === "failed" || !state.algo.manifest) {
        countEl.textContent = "Guides unavailable";
        const err = document.createElement("div");
        err.className = "algo-sb-note";
        err.textContent = state.algo.error || "Could not load algorithm metadata.";
        treeHostEl.appendChild(err);
        if (onRetryCb) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "action-btn algo-sb-retry";
            btn.textContent = "Retry";
            btn.addEventListener("click", () => onRetryCb());
            treeHostEl.appendChild(btn);
        }
        return;
    }

    const total = state.algo.manifest.counts.canonical;
    const filtersActive =
        state.algo.filters.query.trim().length > 0 || state.algo.filters.level !== "all";
    let matchedTotal = 0;

    for (const fam of ALGORITHM_FAMILIES) {
        const { roots, matchCount } = buildFamilyTree(fam.id, state.algo, { applyFilters: true });
        if (roots.length === 0) continue;
        matchedTotal += matchCount;

        const details = document.createElement("details");
        details.className = "algo-sb-family";
        const hasActive = Boolean(
            state.algo.activeSlug &&
                state.algo.nodesBySlug.get(state.algo.activeSlug)?.family === fam.id
        );
        details.open = state.algo.treeOpenState.has(fam.id)
            ? state.algo.treeOpenState.get(fam.id)
            : filtersActive || hasActive || state.algo.filters.writtenOnly;
        details.addEventListener("toggle", () => {
            state.algo.treeOpenState.set(fam.id, details.open);
        });

        const summary = document.createElement("summary");
        summary.className = "algo-sb-family-summary";
        const name = document.createElement("span");
        name.textContent = fam.label;
        const cnt = document.createElement("span");
        cnt.className = "algo-sb-family-count";
        cnt.textContent = String(matchCount);
        summary.appendChild(name);
        summary.appendChild(cnt);
        details.appendChild(summary);

        const body = document.createElement("div");
        body.className = "algo-sb-family-body";
        for (const root of roots) {
            body.appendChild(renderSidebarTreeNode(root, 0));
        }
        details.appendChild(body);
        treeHostEl.appendChild(details);
    }

    countEl.textContent = `Showing ${matchedTotal} of ${total} concepts`;
    if (matchedTotal === 0) {
        const empty = document.createElement("div");
        empty.className = "algo-sb-note";
        empty.textContent = "No concepts match the current filters.";
        treeHostEl.appendChild(empty);
    }
}

export function updateActiveAlgoSidebarItem(slug) {
    if (!treeHostEl) return;
    treeHostEl.querySelectorAll(".algo-sb-item.is-active, .algo-sb-hub-link.is-active, [aria-current]").forEach((el) => {
        el.classList.remove("is-active");
        el.removeAttribute("aria-current");
    });
    if (slug == null) {
        const hub = treeHostEl.querySelector(".algo-sb-hub-link");
        if (hub && state.mode === "algorithms") {
            hub.classList.add("is-active");
            hub.setAttribute("aria-current", "page");
        }
        return;
    }
    const target = treeHostEl.querySelector(`.algo-sb-item[data-slug="${slug}"]`);
    if (target) {
        const parentFam = target.closest("details.algo-sb-family");
        if (parentFam) parentFam.open = true;
        target.classList.add("is-active");
        target.setAttribute("aria-current", "page");
        target.scrollIntoView({ block: "nearest" });
    }
}

export function initAlgoSidebar({ onFilterChange, onRetry } = {}) {
    onFilterChangeCb = typeof onFilterChange === "function" ? onFilterChange : null;
    onRetryCb = typeof onRetry === "function" ? onRetry : null;
    ensureControls();
    renderAlgoSidebarTree();
}
