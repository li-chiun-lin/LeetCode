/**
 * Overview landing page rendering, daily mottos, Atelier hero layer, and paginated grids.
 */

import { resolveCanonicalSlug } from "./algo_manifest.js?v=4736871f6b";
import { ALGORITHM_FAMILIES, getFamiliesForTags, getFamilyForTag } from "./families.js?v=45809f20bb";
import {
    applyFilters,
    clearTagGroup,
    describeActiveFilters,
    hasActiveFilters,
    populateTagFilter,
    resetAllFilters,
    updateDemoFilterButton,
} from "./filters.js?v=d3b1a8a2b8";
import { updateActiveSidebarItem } from "./sidebar.js?v=93a2c10d48";
import { diffBadgeClass, dom, setFooterVisible, state } from "./state.js?v=02cfe96363";

const OVERVIEW_PAGE_SIZE = 120;

const HERO_MOTTOS = [
    "In an age of effortless code, the craft lies in knowing why it holds.",
    "AI can generate the answer; algorithms teach you which answer deserves to exist.",
    "Code is abundant. Clear reasoning is not.",
    "Prompts fade; complexity never negotiates.",
    "AI writes code. Algorithms teach you what is worth writing.",
    "In the era of AI, learning algorithms is no longer about memorizing solutions—it is about sharpening the judgment to frame, question, and verify them.",
    "AI compresses the distance from idea to implementation; algorithms decide whether the idea itself stands.",
    "The faster code is generated, the more costly a flawed mental model becomes.",
    "Automation can build the bridge; algorithms still govern whether it bears the load.",
    "Generated code is a draft; proof and complexity are the signature.",
    "When every answer is a second away, the rarest skill is spotting the wrong one.",
    "An algorithm is a thought distilled tightly enough to survive changing tools.",
    "AI widens what you can build; algorithms deepen what you can trust.",
    "Learn the syntax to finish today; learn the invariant to stay sharp for decades.",
    "Scale exposes what convenience hides.",
    "Models answer what you ask; algorithms teach you what to ask.",
    "Tools age in months; good mental models compound for life.",
    "The machine finishes the line; you decide the direction.",
    "When answers become abundant, the ability to judge them becomes invaluable.",
    "Learning algorithms teaches you how to think when the solution is not yet obvious.",
    "The easier it becomes to generate code, the more important it becomes to recognize bad code.",
    "An algorithm is a way of thinking that happens to be executable.",
    "The true value of solving a problem yourself is discovering what you would otherwise fail to question.",
    "You cannot meaningfully supervise intelligence in a domain you do not understand.",
    "In the age of AI, understanding complexity may matter more than remembering syntax.",
];

export function getDailyHeroMotto(now = new Date()) {
    const dayNumber = Math.floor(
        Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
    );
    const index = ((dayNumber % HERO_MOTTOS.length) + HERO_MOTTOS.length) % HERO_MOTTOS.length;
    return HERO_MOTTOS[index];
}

function buildHeroAtelierLayer() {
    return `
        <div class="hero-atelier-bg" aria-hidden="true"></div>
        <svg class="hero-atelier-svg" viewBox="0 0 960 190" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
            <defs>
                <radialGradient id="atelier-ember-grad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#f5b454" stop-opacity="0.34"/>
                    <stop offset="50%" stop-color="#c97a24" stop-opacity="0.12"/>
                    <stop offset="100%" stop-color="#c97a24" stop-opacity="0"/>
                </radialGradient>
            </defs>

            <ellipse class="atelier-ember" cx="732" cy="88" rx="145" ry="74" fill="url(#atelier-ember-grad)"/>

            <g class="atelier-ring-outer" fill="none" stroke="var(--brass)">
                <circle cx="732" cy="88" r="68" stroke-width="0.9" stroke-dasharray="4 6" opacity="0.5"/>
                <circle cx="732" cy="88" r="82" stroke-width="0.65" opacity="0.28"/>
            </g>
            <g class="atelier-ring-inner" fill="none" stroke="var(--brass)">
                <circle cx="732" cy="88" r="46" stroke-width="1" stroke-dasharray="14 8 2 8" opacity="0.6"/>
                <path d="M732 34 L732 42 M732 134 L732 142 M678 88 L686 88 M778 88 L786 88" stroke-width="1.05" opacity="0.55"/>
            </g>

            <g fill="none" stroke="var(--brass)" stroke-linecap="round" opacity="0.32">
                <path d="M846 -6 L760 156"/>
                <path d="M846 -6 L916 144"/>
                <path d="M784 112 A 58 58 0 0 0 894 98" stroke-width="0.85" stroke-dasharray="2 4"/>
            </g>

            <path class="atelier-thread-base" d="M350 156 C 480 144, 595 148, 706 106 S 845 58, 960 40" fill="none" stroke="var(--crimson)" stroke-width="1.2" opacity="0.65"/>
            <path class="atelier-thread-pulse" pathLength="100" d="M350 156 C 480 144, 595 148, 706 106 S 845 58, 960 40" fill="none" stroke="#f6c76d" stroke-width="1.6" stroke-linecap="round"/>

            <circle class="atelier-mote" style="--d: 0s" cx="690" cy="128" r="1.8" fill="#f3c56e"/>
            <circle class="atelier-mote" style="--d: 1.6s" cx="764" cy="116" r="1.5" fill="#e9b25a"/>
            <circle class="atelier-mote" style="--d: 3.1s" cx="812" cy="74" r="1.9" fill="#f6d58f"/>
            <circle class="atelier-mote" style="--d: 0.9s" cx="642" cy="68" r="1.3" fill="#e4a951"/>
            <circle class="atelier-mote" style="--d: 2.3s" cx="876" cy="132" r="1.6" fill="#f2bf64"/>
            <circle class="atelier-mote" style="--d: 4.0s" cx="722" cy="52" r="1.4" fill="#d94b3d"/>
        </svg>
    `;
}

export function createDemoLinkCard(p, { showVizDot = false } = {}) {
    const link = document.createElement("a");
    link.className = "demo-link-card";
    link.href = `#/${p.id}`;
    const titleSpan = document.createElement("span");
    titleSpan.className = "demo-link-title";
    titleSpan.textContent = `${p.id}. ${p.title}`;
    const meta = document.createElement("span");
    meta.className = "demo-card-meta";
    if (showVizDot && p.demo) {
        const dot = document.createElement("span");
        dot.className = "viz-dot";
        dot.setAttribute("role", "img");
        dot.setAttribute("aria-label", "Has interactive visualization");
        dot.title = "Has interactive visualization";
        meta.appendChild(dot);
    }
    const diffSpan = document.createElement("span");
    diffSpan.className = diffBadgeClass(p.diff);
    diffSpan.textContent = p.diff;
    meta.appendChild(diffSpan);
    link.appendChild(titleSpan);
    link.appendChild(meta);
    return link;
}

function renderPaginatedGrid(items, { showVizDot = false } = {}) {
    const container = document.createDocumentFragment();
    const grid = document.createElement("div");
    grid.className = "demo-grid";
    container.appendChild(grid);

    let rendered = 0;
    let loadBtn = null;

    function appendBatch() {
        const slice = items.slice(rendered, rendered + OVERVIEW_PAGE_SIZE);
        const frag = document.createDocumentFragment();
        for (const p of slice) {
            frag.appendChild(createDemoLinkCard(p, { showVizDot }));
        }
        grid.appendChild(frag);
        rendered += slice.length;

        const remaining = items.length - rendered;
        if (remaining > 0) {
            if (!loadBtn) {
                loadBtn = document.createElement("button");
                loadBtn.type = "button";
                loadBtn.className = "load-more-btn overview-load-more";
                loadBtn.addEventListener("click", appendBatch);
                grid.after(loadBtn);
            }
            loadBtn.textContent = `Load more (${remaining.toLocaleString()} remaining)`;
        } else if (loadBtn) {
            loadBtn.remove();
            loadBtn = null;
        }
    }

    appendBatch();
    return container;
}

export function updateOverviewDemos() {
    if (!state.manifest) return;
    const headingEl = document.getElementById("demo-section-heading");
    const viewToggleEl = document.getElementById("overview-view-toggle");
    const countEl = document.getElementById("demo-result-count");
    const statusEl = document.getElementById("demo-filter-status");
    const hostEl = document.getElementById("demo-grid-host");
    if (!countEl || !statusEl || !hostEl) return;

    const isTopicsTab = state.overviewTab === "topics";
    const isVizTab = state.overviewTab === "visualizations";
    const filtersActive = hasActiveFilters();

    document.querySelectorAll(".view-toggle-btn").forEach((btn) => {
        const active = btn.dataset.view === state.overviewView;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
    });
    if (viewToggleEl) {
        viewToggleEl.classList.toggle("hidden", isTopicsTab);
    }

    document.querySelectorAll(".stat-card[data-stat]").forEach((card) => {
        const active = card.dataset.stat === state.overviewTab;
        card.classList.toggle("is-active", active);
        card.setAttribute("aria-pressed", String(active));
    });

    const focusAfterClear = () =>
        resetAllFilters({ restoreFocusEl: document.getElementById("demo-section-heading") });

    statusEl.innerHTML = "";
    if (filtersActive) {
        const summary = document.createElement("span");
        summary.textContent = `Filtered by: ${describeActiveFilters().join(" · ")}`;
        statusEl.appendChild(summary);

        if (state.filters.tagGroup) {
            const clearConceptBtn = document.createElement("button");
            clearConceptBtn.type = "button";
            clearConceptBtn.className = "inline-reset-btn";
            clearConceptBtn.textContent = "Remove concept";
            clearConceptBtn.addEventListener("click", clearTagGroup);
            statusEl.appendChild(clearConceptBtn);
        }

        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "inline-reset-btn";
        clearBtn.textContent = "Clear filters";
        clearBtn.addEventListener("click", focusAfterClear);
        statusEl.appendChild(clearBtn);
        statusEl.classList.remove("hidden");
    } else {
        statusEl.classList.add("hidden");
    }

    hostEl.innerHTML = "";

    if (isTopicsTab) {
        if (headingEl) headingEl.textContent = "Topics by Algorithm Family";
        const byTag = state.manifest.counts.byTag || {};
        const totalTopics = Object.keys(byTag).length;
        const q = state.filters.query.trim().toLowerCase();
        const grouped = new Map(ALGORITHM_FAMILIES.map((f) => [f.id, []]));
        let visibleTopicCount = 0;

        for (const [tagName, solvedCount] of Object.entries(byTag)) {
            const vizCount = state.demoCountsByTag[tagName] || 0;
            if (state.filters.demoOnly && vizCount === 0) continue;
            const fam = getFamilyForTag(tagName);
            if (q && !tagName.toLowerCase().includes(q) && !fam.label.toLowerCase().includes(q)) {
                continue;
            }
            grouped.get(fam.id)?.push({ tagName, solvedCount, vizCount });
            visibleTopicCount += 1;
        }

        countEl.textContent = `Showing ${visibleTopicCount.toLocaleString()} of ${totalTopics.toLocaleString()} topics`;

        if (visibleTopicCount === 0) {
            const empty = document.createElement("div");
            empty.className = "demo-empty-state";
            const msg = document.createElement("p");
            msg.textContent = "No topics match your current sidebar filters.";
            empty.appendChild(msg);
            const resetBtn = document.createElement("button");
            resetBtn.type = "button";
            resetBtn.className = "action-btn";
            resetBtn.textContent = "Clear filters";
            resetBtn.addEventListener("click", focusAfterClear);
            empty.appendChild(resetBtn);
            hostEl.appendChild(empty);
            return;
        }

        const listEl = document.createElement("div");
        listEl.className = "topic-family-list";

        const hubCallout = document.createElement("div");
        hubCallout.className = "topics-algo-cta";
        const hubText = document.createElement("span");
        hubText.textContent = "Looking for beginner-friendly explanations and the concept hierarchy?";
        const hubLink = document.createElement("a");
        hubLink.href = "#/algo";
        hubLink.textContent = "Open Algorithm Guide →";
        hubCallout.appendChild(hubText);
        hubCallout.appendChild(hubLink);
        hostEl.appendChild(hubCallout);

        for (const fam of ALGORITHM_FAMILIES) {
            const entries = grouped.get(fam.id) || [];
            if (entries.length === 0) continue;
            entries.sort((a, b) => b.solvedCount - a.solvedCount || a.tagName.localeCompare(b.tagName));

            const card = document.createElement("div");
            card.className = "topic-family-card";

            const header = document.createElement("div");
            header.className = "topic-family-header";
            const title = document.createElement("h3");
            title.className = "topic-family-title";
            title.textContent = fam.label;
            const meta = document.createElement("span");
            meta.className = "topic-family-meta";
            meta.textContent = `${entries.length.toLocaleString()} ${entries.length === 1 ? "topic" : "topics"}`;
            header.appendChild(title);
            header.appendChild(meta);
            card.appendChild(header);

            const chipGrid = document.createElement("div");
            chipGrid.className = "topic-chip-grid";
            for (const { tagName, solvedCount, vizCount } of entries) {
                const canonicalSlug = resolveCanonicalSlug(tagName);
                const node = canonicalSlug ? state.algo.nodesBySlug.get(canonicalSlug) : null;
                let chip;
                if (canonicalSlug && node) {
                    chip = document.createElement("a");
                    chip.href = `#/algo/${canonicalSlug}`;
                    chip.className = `topic-chip${node.authored ? " is-authored-chip" : " is-pending-chip"}`;
                    chip.title = node.authored
                        ? `Read guide: ${node.title}`
                        : `${node.title} (coming soon — view hierarchy & related problems)`;
                    const statusDot = document.createElement("span");
                    statusDot.className = `algo-status-dot ${node.authored ? "is-authored" : "is-pending"}`;
                    statusDot.setAttribute("aria-hidden", "true");
                    chip.appendChild(statusDot);
                    const statusSr = document.createElement("span");
                    statusSr.className = "sr-only";
                    statusSr.textContent = node.authored ? " (written guide)" : " (coming soon)";
                    chip.appendChild(statusSr);
                } else {
                    chip = document.createElement("button");
                    chip.type = "button";
                    const isSelected = !state.filters.tagGroup && state.filters.tag === tagName;
                    chip.className = `topic-chip${isSelected ? " is-active" : ""}`;
                    chip.setAttribute("aria-pressed", String(isSelected));
                    chip.addEventListener("click", () => {
                        state.filters.tagGroup = null;
                        state.filters.tag = tagName;
                        if (dom.tagFilter) dom.tagFilter.value = tagName;
                        state.overviewTab = state.filters.demoOnly ? "visualizations" : "problems";
                        applyFilters();
                    });
                }

                const nameEl = document.createElement("span");
                nameEl.className = "topic-chip-name";
                nameEl.textContent = tagName;
                const countBadge = document.createElement("span");
                countBadge.className = "topic-chip-count";
                countBadge.textContent = solvedCount.toLocaleString();
                chip.appendChild(nameEl);
                chip.appendChild(countBadge);
                if (vizCount > 0) {
                    const vizBadge = document.createElement("span");
                    vizBadge.className = "topic-chip-viz";
                    vizBadge.textContent = `${vizCount.toLocaleString()} viz`;
                    chip.appendChild(vizBadge);
                }
                chipGrid.appendChild(chip);
            }
            card.appendChild(chipGrid);
            listEl.appendChild(card);
        }
        hostEl.appendChild(listEl);
        return;
    }

    const items = isVizTab ? state.filtered.filter((p) => p.demo) : state.filtered;
    const totalPool = isVizTab ? state.manifest.counts.demos : state.manifest.counts.total;
    const showVizDot = !isVizTab;
    const famNounSingular = isVizTab ? "visualization" : "problem";
    const famNounPlural = isVizTab ? "visualizations" : "problems";

    if (headingEl) {
        headingEl.textContent = isVizTab ? "Interactive Visualizations" : "Solved Problems";
    }
    countEl.textContent = `Showing ${items.length.toLocaleString()} of ${totalPool.toLocaleString()} ${isVizTab ? "visualizations" : "solved problems"}`;

    if (totalPool === 0) {
        const note = document.createElement("p");
        note.textContent = isVizTab
            ? "No interactive visualizations have been added yet."
            : "No solved problems found.";
        hostEl.appendChild(note);
        return;
    }

    if (items.length === 0) {
        const empty = document.createElement("div");
        empty.className = "demo-empty-state";
        const msg = document.createElement("p");
        const activeTag = state.filters.tag;
        if (isVizTab && activeTag !== "all" && (state.demoCountsByTag[activeTag] || 0) === 0) {
            msg.textContent = `No visualizations match yet — the topic “${activeTag}” currently has 0 interactive visualizations.`;
        } else if (isVizTab) {
            msg.textContent = "No interactive visualizations match your current sidebar filters.";
        } else {
            msg.textContent = "No solved problems match your current sidebar filters.";
        }
        empty.appendChild(msg);

        const resetBtn = document.createElement("button");
        resetBtn.type = "button";
        resetBtn.className = "action-btn";
        resetBtn.textContent = "Clear filters";
        resetBtn.addEventListener("click", focusAfterClear);
        empty.appendChild(resetBtn);
        hostEl.appendChild(empty);
        return;
    }

    if (state.overviewView === "number") {
        hostEl.appendChild(renderPaginatedGrid(items, { showVizDot }));
        return;
    }

    const byFamily = new Map(ALGORITHM_FAMILIES.map((f) => [f.id, []]));
    for (const p of items) {
        for (const fam of getFamiliesForTags(p.tags)) {
            byFamily.get(fam.id)?.push(p);
        }
    }
    const nonEmptyFamilies = ALGORITHM_FAMILIES.filter((f) => (byFamily.get(f.id)?.length || 0) > 0);

    const toolbar = document.createElement("div");
    toolbar.className = "family-toolbar";
    const note = document.createElement("span");
    note.className = "family-note";
    note.textContent = "Problems with multiple tags appear in each matching family.";
    toolbar.appendChild(note);

    const listEl = document.createElement("div");
    listEl.className = "family-list";
    const detailsEntries = [];

    if (nonEmptyFamilies.length > 1) {
        const actions = document.createElement("div");
        actions.className = "family-actions";
        const expandBtn = document.createElement("button");
        expandBtn.type = "button";
        expandBtn.className = "inline-reset-btn";
        expandBtn.textContent = "Expand all";
        expandBtn.addEventListener("click", () => {
            for (const { id, el } of detailsEntries) {
                el.open = true;
                state.familyOpenState.set(id, true);
            }
        });
        const collapseBtn = document.createElement("button");
        collapseBtn.type = "button";
        collapseBtn.className = "inline-reset-btn";
        collapseBtn.textContent = "Collapse all";
        collapseBtn.addEventListener("click", () => {
            for (const { id, el } of detailsEntries) {
                el.open = false;
                state.familyOpenState.set(id, false);
            }
        });
        actions.appendChild(expandBtn);
        actions.appendChild(collapseBtn);
        toolbar.appendChild(actions);
    }

    for (const fam of nonEmptyFamilies) {
        const famItems = byFamily.get(fam.id) || [];
        const details = document.createElement("details");
        details.className = "family-group";
        details.open = state.familyOpenState.has(fam.id)
            ? state.familyOpenState.get(fam.id)
            : filtersActive || nonEmptyFamilies.length === 1;
        details.addEventListener("toggle", () => {
            state.familyOpenState.set(fam.id, details.open);
        });
        detailsEntries.push({ id: fam.id, el: details });

        const summary = document.createElement("summary");
        summary.className = "family-group-summary";
        const label = document.createElement("span");
        label.className = "family-group-label";
        label.textContent = fam.label;
        const count = document.createElement("span");
        count.className = "family-group-count";
        count.textContent = `${famItems.length.toLocaleString()} ${famItems.length === 1 ? famNounSingular : famNounPlural}`;
        summary.appendChild(label);
        summary.appendChild(count);
        details.appendChild(summary);

        const bodyWrap = document.createElement("div");
        bodyWrap.className = "family-group-body";
        bodyWrap.appendChild(renderPaginatedGrid(famItems, { showVizDot }));
        details.appendChild(bodyWrap);
        listEl.appendChild(details);
    }

    hostEl.appendChild(toolbar);
    hostEl.appendChild(listEl);
}

export function refreshOverviewTopicsIfActive() {
    if (state.mode === "problems" && state.activeId === null && state.overviewTab === "topics") {
        updateOverviewDemos();
    }
}

export function renderOverview() {
    state.renderToken += 1;
    state.activeId = null;
    updateActiveSidebarItem(null);
    setFooterVisible(true);
    document.title = "LeetCode Practice";

    const { counts } = state.manifest;

    const wrap = document.createElement("div");
    wrap.className = "main-inner";

    const hero = document.createElement("section");
    hero.className = "hero-card";
    hero.innerHTML = `
        ${buildHeroAtelierLayer()}
        <div class="hero-content">
            <h1>LeetCode Practice</h1>
            <p class="hero-motto"></p>
        </div>
    `;
    const mottoEl = hero.querySelector(".hero-motto");
    if (mottoEl) mottoEl.textContent = getDailyHeroMotto();
    wrap.appendChild(hero);

    const demoSection = document.createElement("section");
    demoSection.className = "section-card";

    const demoHeader = document.createElement("div");
    demoHeader.className = "demo-section-header";
    const titleGroup = document.createElement("div");
    titleGroup.className = "demo-section-title-group";
    const heading = document.createElement("h2");
    heading.id = "demo-section-heading";
    heading.tabIndex = -1;
    heading.textContent = "Interactive Visualizations";
    const demoCount = document.createElement("div");
    demoCount.id = "demo-result-count";
    demoCount.className = "result-count";
    titleGroup.appendChild(heading);
    titleGroup.appendChild(demoCount);
    demoHeader.appendChild(titleGroup);

    const viewToggle = document.createElement("div");
    viewToggle.id = "overview-view-toggle";
    viewToggle.className = "view-toggle";
    viewToggle.setAttribute("role", "group");
    viewToggle.setAttribute("aria-label", "Overview layout");
    for (const [view, label] of [
        ["number", "By number"],
        ["family", "By algorithm family"],
    ]) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `view-toggle-btn${state.overviewView === view ? " is-active" : ""}`;
        btn.dataset.view = view;
        btn.setAttribute("aria-pressed", String(state.overviewView === view));
        btn.textContent = label;
        btn.addEventListener("click", () => {
            if (state.overviewView === view) return;
            state.overviewView = view;
            localStorage.setItem("lc-overview-view", view);
            updateOverviewDemos();
        });
        viewToggle.appendChild(btn);
    }
    demoHeader.appendChild(viewToggle);
    demoSection.appendChild(demoHeader);

    const filterStatus = document.createElement("div");
    filterStatus.id = "demo-filter-status";
    filterStatus.className = "demo-filter-status hidden";
    demoSection.appendChild(filterStatus);

    const gridHost = document.createElement("div");
    gridHost.id = "demo-grid-host";
    demoSection.appendChild(gridHost);

    const stats = document.createElement("section");
    stats.className = "stats-grid stats-grid-primary";
    stats.setAttribute("aria-label", "Overview views");

    const statCards = [
        {
            key: "problems",
            label: "Solved Problems",
            value: counts.total.toLocaleString(),
            action: () => {
                state.overviewTab = "problems";
                if (state.filters.demoOnly) {
                    state.filters.demoOnly = false;
                    updateDemoFilterButton();
                    populateTagFilter();
                    applyFilters();
                } else {
                    updateOverviewDemos();
                }
            },
        },
        {
            key: "visualizations",
            label: "Visualizations",
            value: counts.demos.toLocaleString(),
            action: () => {
                state.overviewTab = "visualizations";
                updateOverviewDemos();
            },
        },
        {
            key: "topics",
            label: "Topics",
            value: Object.keys(counts.byTag).length.toLocaleString(),
            action: () => {
                state.overviewTab = "topics";
                updateOverviewDemos();
            },
        },
    ];

    for (const item of statCards) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "stat-card";
        card.dataset.stat = item.key;
        card.setAttribute("aria-pressed", "false");
        card.addEventListener("click", item.action);
        const labelEl = document.createElement("div");
        labelEl.className = "stat-label";
        labelEl.textContent = item.label;
        const valueEl = document.createElement("div");
        valueEl.className = "stat-value";
        valueEl.textContent = item.value;
        card.appendChild(labelEl);
        card.appendChild(valueEl);
        stats.appendChild(card);
    }
    wrap.appendChild(stats);
    wrap.appendChild(demoSection);

    dom.mainContent.innerHTML = "";
    dom.mainContent.appendChild(wrap);
    updateOverviewDemos();
}
