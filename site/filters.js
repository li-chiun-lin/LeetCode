/**
 * Search, difficulty, visualization, and topic tag filter state and controls.
 */

import { ALGORITHM_FAMILIES, getFamilyForTag } from "./families.js?v=45809f20bb";
import { appendProblemPage, setSidebarOpen } from "./sidebar.js?v=93a2c10d48";
import { dom, isMobileViewport, state } from "./state.js?v=02cfe96363";

let onFiltersChange = null;

export function hasActiveFilters() {
    return (
        state.filters.query.trim().length > 0 ||
        state.filters.diff !== "all" ||
        state.filters.tag !== "all" ||
        state.filters.tagGroup !== null ||
        state.filters.demoOnly
    );
}

export function describeActiveFilters() {
    const parts = [];
    const q = state.filters.query.trim();
    if (q) parts.push(`Search: “${q}”`);
    if (state.filters.diff !== "all") parts.push(state.filters.diff);
    if (state.filters.tagGroup) {
        const joined = state.filters.tagGroup.tags.join(" + ");
        parts.push(`Concept: ${state.filters.tagGroup.label} (${joined})`);
    } else if (state.filters.tag !== "all") {
        parts.push(state.filters.tag);
    }
    if (state.filters.demoOnly) parts.push("Has visualization");
    return parts;
}

export function syncFilterControls() {
    if (dom.searchInput && dom.searchInput.value !== state.filters.query) {
        dom.searchInput.value = state.filters.query;
    }
    document.querySelectorAll(`.filter-btn[data-filter="diff"]`).forEach((btn) => {
        const active = btn.dataset.value === state.filters.diff;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
    });
    updateDemoFilterButton();
    populateTagFilter();
    if (dom.tagFilter) {
        dom.tagFilter.value = state.filters.tagGroup ? "all" : state.filters.tag || "all";
    }
}

export function updateDemoFilterButton() {
    if (!dom.demoFilterBtn) return;
    const active = state.filters.demoOnly;
    dom.demoFilterBtn.classList.toggle("is-active", active);
    dom.demoFilterBtn.setAttribute("aria-pressed", String(active));
    const count = state.manifest?.counts?.demos;
    const text = count != null ? `Has visualization (${count.toLocaleString()})` : "Has visualization";
    dom.demoFilterBtn.textContent = "";
    const dot = document.createElement("span");
    dot.className = "filter-btn-dot";
    dot.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.textContent = text;
    dom.demoFilterBtn.appendChild(dot);
    dom.demoFilterBtn.appendChild(label);
}

export function populateTagFilter() {
    if (!dom.tagFilter || !state.manifest?.counts?.byTag) return;
    const byTag = state.manifest.counts.byTag;
    const demoOnly = state.filters.demoOnly;
    const currentValue = state.filters.tag || "all";

    dom.tagFilter.innerHTML = "";
    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = "All Topics";
    dom.tagFilter.appendChild(allOpt);

    const grouped = new Map(ALGORITHM_FAMILIES.map((f) => [f.id, []]));
    for (const [tagName, totalCount] of Object.entries(byTag)) {
        const fam = getFamilyForTag(tagName);
        const displayCount = demoOnly ? state.demoCountsByTag[tagName] || 0 : totalCount;
        if (demoOnly && displayCount === 0 && tagName !== currentValue) continue;
        grouped.get(fam.id)?.push({ tagName, displayCount });
    }

    for (const fam of ALGORITHM_FAMILIES) {
        const entries = grouped.get(fam.id) || [];
        if (entries.length === 0) continue;
        entries.sort((a, b) => a.tagName.localeCompare(b.tagName));
        const optgroup = document.createElement("optgroup");
        optgroup.label = fam.label;
        for (const { tagName, displayCount } of entries) {
            const opt = document.createElement("option");
            opt.value = tagName;
            opt.textContent = demoOnly
                ? `${tagName} (${displayCount} viz)`
                : `${tagName} (${displayCount})`;
            optgroup.appendChild(opt);
        }
        dom.tagFilter.appendChild(optgroup);
    }

    dom.tagFilter.value = currentValue;
}

export function applyFilters() {
    if (!state.manifest) return;
    const q = state.filters.query.trim().toLowerCase();
    const { diff, tag, tagGroup, demoOnly } = state.filters;
    const groupSet = tagGroup ? new Set(tagGroup.tags) : null;

    state.filtered = state.manifest.problems.filter((p) => {
        if (demoOnly && !p.demo) return false;
        if (diff !== "all" && p.diff !== diff) return false;
        if (groupSet) {
            if (!Array.isArray(p.tags) || !p.tags.some((t) => groupSet.has(t))) return false;
        } else if (tag !== "all" && !(Array.isArray(p.tags) && p.tags.includes(tag))) {
            return false;
        }
        if (q) {
            const hay = `${p.id}. ${p.title} ${(p.tags || []).join(" ")}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    dom.resultCount.textContent = `Showing ${state.filtered.length.toLocaleString()} of ${state.manifest.counts.total.toLocaleString()} problems`;
    if (dom.filterLiveRegion) {
        if (state.activeId === null && state.mode === "problems") {
            if (state.overviewTab === "topics") {
                const totalTopics = Object.keys(state.manifest.counts.byTag || {}).length;
                dom.filterLiveRegion.textContent = `Showing topics across ${totalTopics.toLocaleString()} tags; ${state.filtered.length.toLocaleString()} of ${state.manifest.counts.total.toLocaleString()} problems.`;
            } else if (state.overviewTab === "problems") {
                dom.filterLiveRegion.textContent = `Showing ${state.filtered.length.toLocaleString()} of ${state.manifest.counts.total.toLocaleString()} solved problems.`;
            } else {
                const vizCount = state.filtered.filter((p) => p.demo).length;
                dom.filterLiveRegion.textContent = `Showing ${vizCount.toLocaleString()} of ${state.manifest.counts.demos.toLocaleString()} visualizations; ${state.filtered.length.toLocaleString()} of ${state.manifest.counts.total.toLocaleString()} problems.`;
            }
        } else {
            dom.filterLiveRegion.textContent = `Showing ${state.filtered.length.toLocaleString()} of ${state.manifest.counts.total.toLocaleString()} problems.`;
        }
    }
    state.renderedCount = 0;
    dom.problemList.innerHTML = "";
    appendProblemPage();

    if (state.activeId === null && state.mode === "problems") {
        onFiltersChange?.();
    }
}

export function setFilterButton(filterName, value) {
    state.filters[filterName] = value;
    document.querySelectorAll(`.filter-btn[data-filter="${filterName}"]`).forEach((btn) => {
        const active = btn.dataset.value === value;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
    });
    applyFilters();
}

export function clearTagGroup() {
    state.filters.tagGroup = null;
    applyFilters();
}

export function setTagFilter(tagValue) {
    state.filters.tagGroup = null;
    state.filters.tag = tagValue || "all";
    syncFilterControls();
    if (!isMobileViewport() && dom.sidebar.classList.contains("is-collapsed")) {
        setSidebarOpen(true);
    }
    applyFilters();
}

export function browseConceptProblems(tags, label) {
    const uniqueTags = [...new Set(Array.isArray(tags) ? tags.filter(Boolean) : [])];
    state.filters.query = "";
    state.filters.diff = "all";
    state.filters.demoOnly = false;
    state.filters.tag = "all";
    state.filters.tagGroup = uniqueTags.length > 0 ? { tags: uniqueTags, label: label || uniqueTags[0] } : null;
    state.overviewTab = "problems";
    syncFilterControls();
    if (!isMobileViewport() && dom.sidebar.classList.contains("is-collapsed")) {
        setSidebarOpen(true);
    }
    if (window.location.hash !== "#/" && window.location.hash !== "") {
        window.location.hash = "#/";
    }
    applyFilters();
}

export function resetAllFilters({ restoreFocusEl = null } = {}) {
    state.filters.query = "";
    state.filters.diff = "all";
    state.filters.demoOnly = false;
    state.filters.tag = "all";
    state.filters.tagGroup = null;
    state.familyOpenState.clear();
    syncFilterControls();
    applyFilters();
    if (restoreFocusEl && typeof restoreFocusEl.focus === "function") {
        restoreFocusEl.focus();
    }
}

export function initFilters({ onChange } = {}) {
    onFiltersChange = typeof onChange === "function" ? onChange : null;

    let debounceTimer = null;
    dom.searchInput.addEventListener("input", () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            state.filters.query = dom.searchInput.value;
            applyFilters();
        }, 120);
    });

    document.querySelectorAll(`.filter-btn[data-filter="diff"]`).forEach((btn) => {
        btn.addEventListener("click", () => {
            setFilterButton(btn.dataset.filter, btn.dataset.value);
        });
    });

    if (dom.demoFilterBtn) {
        dom.demoFilterBtn.addEventListener("click", () => {
            state.filters.demoOnly = !state.filters.demoOnly;
            updateDemoFilterButton();
            populateTagFilter();
            applyFilters();
        });
    }

    if (dom.tagFilter) {
        dom.tagFilter.addEventListener("change", () => {
            state.filters.tagGroup = null;
            state.filters.tag = dom.tagFilter.value || "all";
            applyFilters();
        });
    }

    dom.problemList.addEventListener("scroll", () => {
        if (state.renderedCount >= state.filtered.length) return;
        const nearBottom =
            dom.problemList.scrollTop + dom.problemList.clientHeight >= dom.problemList.scrollHeight - 120;
        if (nearBottom) appendProblemPage();
    });
}
