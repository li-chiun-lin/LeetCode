import { loadDemo } from "../demos/registry.js?v=44";
import { ALGORITHM_FAMILIES, getFamiliesForTags, getFamilyForTag } from "./families.js?v=34";
import { mountPlayer } from "./player.js?v=35";

const PAGE_SIZE = 150;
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

function getDailyHeroMotto(now = new Date()) {
    const dayNumber = Math.floor(
        Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
    );
    const index = ((dayNumber % HERO_MOTTOS.length) + HERO_MOTTOS.length) % HERO_MOTTOS.length;
    return HERO_MOTTOS[index];
}

const state = {
    manifest: null,
    problemsById: new Map(),
    demoCountsByTag: {},
    filtered: [],
    renderedCount: 0,
    filters: { query: "", diff: "all", tag: "all", demoOnly: false },
    overviewView: localStorage.getItem("lc-overview-view") === "family" ? "family" : "number",
    overviewTab: "visualizations",
    familyOpenState: new Map(),
    activeId: null,
    activePlayers: [],
    renderToken: 0,
};

function destroyActivePlayers() {
    while (state.activePlayers.length > 0) {
        const player = state.activePlayers.pop();
        player?.destroy();
    }
}

function createDemoSection(kickerText = "Interactive Visualization", id = null) {
    const section = document.createElement("section");
    if (id) section.id = id;
    section.className = "demo-section";

    const kicker = document.createElement("div");
    kicker.className = "card-kicker";
    kicker.textContent = kickerText;
    section.appendChild(kicker);

    const host = document.createElement("div");
    host.className = "demo-host";
    host.innerHTML = `<div class="loading-box">Loading interactive visualization…</div>`;
    section.appendChild(host);

    return { section, host };
}

function buildApproachDemo(demo, approach, idx) {
    return {
        id: demo.id,
        title: approach.name || `Approach ${idx + 1}`,
        subtitle: approach.subtitle ?? demo.subtitle ?? "",
        stageOnly: approach.stageOnly ?? demo.stageOnly,
        presets: approach.presets ?? demo.presets,
        fields: approach.fields ?? demo.fields,
        code: approach.code ?? demo.code,
        randomInput: approach.randomInput ?? demo.randomInput,
        trace: approach.trace,
    };
}

const dom = {
    totalPill: document.getElementById("total-pill"),
    themeToggle: document.getElementById("theme-toggle"),
    hljsLight: document.getElementById("hljs-light"),
    hljsDark: document.getElementById("hljs-dark"),
    menuToggle: document.getElementById("menu-toggle"),
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    searchInput: document.getElementById("search-input"),
    demoFilterBtn: document.getElementById("demo-filter-btn"),
    tagFilter: document.getElementById("tag-filter"),
    resultCount: document.getElementById("result-count"),
    filterLiveRegion: document.getElementById("filter-live-region"),
    problemList: document.getElementById("problem-list"),
    mainPane: document.getElementById("main-pane"),
    mainContent: document.getElementById("main-content"),
    siteFooter: document.getElementById("site-footer"),
};

function setFooterVisible(visible) {
    if (dom.siteFooter) {
        dom.siteFooter.hidden = !visible;
        dom.siteFooter.classList.toggle("hidden", !visible);
    }
    dom.mainPane?.classList.toggle("has-footer", visible);
}

function encodePath(relPath) {
    return relPath.split("/").map((seg) => encodeURIComponent(seg)).join("/");
}

function diffBadgeClass(diff) {
    if (diff === "Easy") return "badge badge-easy";
    if (diff === "Medium") return "badge badge-medium";
    if (diff === "Hard") return "badge badge-hard";
    return "badge badge-unknown";
}

function initTheme() {
    const saved = localStorage.getItem("lc-theme");
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (prefersDark ? "dark" : "light"));

    dom.themeToggle.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        localStorage.setItem("lc-theme", next);
        applyTheme(next);
    });
}

function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.dataset.theme = theme;
    dom.themeToggle.textContent = isDark ? "☀️" : "🌙";
    if (dom.hljsLight && dom.hljsDark) {
        dom.hljsLight.disabled = isDark;
        dom.hljsDark.disabled = !isDark;
    }
}

const MOBILE_MQ = window.matchMedia("(max-width: 1024px)");

function isMobileViewport() {
    return MOBILE_MQ.matches;
}

function setSidebarInert(isInert) {
    dom.sidebar.inert = isInert;
    if (isInert) {
        dom.sidebar.setAttribute("aria-hidden", "true");
    } else {
        dom.sidebar.removeAttribute("aria-hidden");
    }
}

function setSidebarOpen(open, { restoreFocus = false } = {}) {
    if (isMobileViewport()) {
        dom.sidebar.classList.toggle("is-open", open);
        dom.sidebarBackdrop.classList.toggle("hidden", !open);
        setSidebarInert(!open);
        (dom.mainPane || dom.mainContent).inert = open;
        dom.menuToggle.setAttribute("aria-expanded", String(open));
        if (open) {
            dom.searchInput?.focus();
        } else if (restoreFocus) {
            dom.menuToggle?.focus();
        }
    } else {
        dom.sidebar.classList.remove("is-open");
        dom.sidebarBackdrop.classList.add("hidden");
        dom.sidebar.classList.toggle("is-collapsed", !open);
        setSidebarInert(!open);
        (dom.mainPane || dom.mainContent).inert = false;
        localStorage.setItem("lc-sidebar-collapsed", open ? "0" : "1");
        dom.menuToggle.setAttribute("aria-expanded", String(open));
        if (!open && restoreFocus) {
            dom.menuToggle?.focus();
        }
    }
}

function initSidebarDrawer() {
    const syncViewport = () => {
        if (isMobileViewport()) {
            dom.sidebar.classList.remove("is-collapsed");
            dom.sidebar.classList.remove("is-open");
            dom.sidebarBackdrop.classList.add("hidden");
            setSidebarInert(true);
            (dom.mainPane || dom.mainContent).inert = false;
            dom.menuToggle.setAttribute("aria-expanded", "false");
        } else {
            const collapsed = localStorage.getItem("lc-sidebar-collapsed") !== "0";
            dom.sidebar.classList.remove("is-open");
            dom.sidebarBackdrop.classList.add("hidden");
            dom.sidebar.classList.toggle("is-collapsed", collapsed);
            setSidebarInert(collapsed);
            (dom.mainPane || dom.mainContent).inert = false;
            dom.menuToggle.setAttribute("aria-expanded", String(!collapsed));
        }
    };

    syncViewport();
    if (typeof MOBILE_MQ.addEventListener === "function") {
        MOBILE_MQ.addEventListener("change", syncViewport);
    }

    dom.menuToggle.addEventListener("click", () => {
        if (isMobileViewport()) {
            setSidebarOpen(!dom.sidebar.classList.contains("is-open"), { restoreFocus: true });
        } else {
            setSidebarOpen(dom.sidebar.classList.contains("is-collapsed"));
        }
    });
    dom.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false, { restoreFocus: true }));

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && isMobileViewport() && dom.sidebar.classList.contains("is-open")) {
            e.preventDefault();
            setSidebarOpen(false, { restoreFocus: true });
        }
    });
}

function hasActiveFilters() {
    return (
        state.filters.query.trim().length > 0 ||
        state.filters.diff !== "all" ||
        state.filters.tag !== "all" ||
        state.filters.demoOnly
    );
}

function describeActiveFilters() {
    const parts = [];
    const q = state.filters.query.trim();
    if (q) parts.push(`Search: “${q}”`);
    if (state.filters.diff !== "all") parts.push(state.filters.diff);
    if (state.filters.tag !== "all") parts.push(state.filters.tag);
    if (state.filters.demoOnly) parts.push("Has visualization");
    return parts;
}

function updateDemoFilterButton() {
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

function populateTagFilter() {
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

function applyFilters() {
    if (!state.manifest) return;
    const q = state.filters.query.trim().toLowerCase();
    const { diff, tag, demoOnly } = state.filters;

    state.filtered = state.manifest.problems.filter((p) => {
        if (demoOnly && !p.demo) return false;
        if (diff !== "all" && p.diff !== diff) return false;
        if (tag !== "all" && !(Array.isArray(p.tags) && p.tags.includes(tag))) return false;
        if (q) {
            const hay = `${p.id}. ${p.title} ${(p.tags || []).join(" ")}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    dom.resultCount.textContent = `Showing ${state.filtered.length.toLocaleString()} of ${state.manifest.counts.total.toLocaleString()} problems`;
    if (dom.filterLiveRegion) {
        if (state.activeId === null) {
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

    if (state.activeId === null) {
        updateOverviewDemos();
    }
}

function appendProblemPage() {
    const oldBtn = dom.problemList.querySelector(".load-more-btn");
    if (oldBtn) oldBtn.remove();

    const slice = state.filtered.slice(state.renderedCount, state.renderedCount + PAGE_SIZE);
    const frag = document.createDocumentFragment();

    for (const p of slice) {
        const a = document.createElement("a");
        const isCurrent = p.id === state.activeId;
        a.className = `problem-item${isCurrent ? " is-active" : ""}`;
        a.href = `#/${p.id}`;
        a.dataset.id = String(p.id);
        if (isCurrent) a.setAttribute("aria-current", "page");

        const titleSpan = document.createElement("span");
        titleSpan.className = "problem-item-title";
        titleSpan.textContent = `${p.id}. ${p.title}`;
        a.appendChild(titleSpan);

        const badges = document.createElement("span");
        badges.className = "problem-item-badges";
        if (p.demo) {
            const dot = document.createElement("span");
            dot.className = "viz-dot";
            dot.setAttribute("role", "img");
            dot.setAttribute("aria-label", "Has interactive visualization");
            dot.title = "Has interactive visualization";
            badges.appendChild(dot);
        }
        const diffEl = document.createElement("span");
        diffEl.className = diffBadgeClass(p.diff);
        diffEl.textContent = p.diff === "Medium" ? "Med" : p.diff;
        badges.appendChild(diffEl);

        a.appendChild(badges);
        a.addEventListener("click", () => {
            if (isMobileViewport()) setSidebarOpen(false, { restoreFocus: false });
        });
        frag.appendChild(a);
    }

    dom.problemList.appendChild(frag);
    state.renderedCount += slice.length;

    const remaining = state.filtered.length - state.renderedCount;
    if (remaining > 0) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "load-more-btn";
        btn.textContent = `Load more (${remaining} remaining)`;
        btn.addEventListener("click", appendProblemPage);
        dom.problemList.appendChild(btn);
    }
}

function updateActiveSidebarItem(id) {
    dom.problemList.querySelectorAll(".problem-item.is-active, .problem-item[aria-current]").forEach((el) => {
        el.classList.remove("is-active");
        el.removeAttribute("aria-current");
    });
    if (id == null) return;
    const target = dom.problemList.querySelector(`.problem-item[data-id="${id}"]`);
    if (target) {
        target.classList.add("is-active");
        target.setAttribute("aria-current", "page");
        target.scrollIntoView({ block: "nearest" });
    }
}

function setFilterButton(filterName, value) {
    state.filters[filterName] = value;
    document.querySelectorAll(`.filter-btn[data-filter="${filterName}"]`).forEach((btn) => {
        const active = btn.dataset.value === value;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
    });
    applyFilters();
}

function setTagFilter(tagValue) {
    state.filters.tag = tagValue || "all";
    if (dom.tagFilter) {
        dom.tagFilter.value = state.filters.tag;
    }
    if (!isMobileViewport() && dom.sidebar.classList.contains("is-collapsed")) {
        setSidebarOpen(true);
    }
    applyFilters();
}

function resetAllFilters({ restoreFocusEl = null } = {}) {
    state.filters.query = "";
    if (dom.searchInput) dom.searchInput.value = "";
    state.filters.diff = "all";
    document.querySelectorAll(`.filter-btn[data-filter="diff"]`).forEach((btn) => {
        const active = btn.dataset.value === "all";
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
    });
    state.filters.demoOnly = false;
    state.familyOpenState.clear();
    updateDemoFilterButton();
    state.filters.tag = "all";
    populateTagFilter();
    applyFilters();
    if (restoreFocusEl && typeof restoreFocusEl.focus === "function") {
        restoreFocusEl.focus();
    }
}

function initFilters() {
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

const PURE_IDENT_RE = /^(?:[A-Za-z][A-Za-z0-9]{1,}|[A-Za-z]{2,}(?:_[A-Za-z]{2,})+)$/;
const SIMPLE_ACCESS_RE = /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*|\[[A-Za-z0-9_.,+\-\s]+\])+$/;
const MATH_OPS = new Set([
    "log", "ln", "min", "max", "gcd", "lcm",
    "sin", "cos", "tan", "exp", "lim", "sup", "inf", "det", "dim", "mod",
]);
const LANG_LABELS = {
    cpp: "C++",
    "c++": "C++",
    c: "C",
    py: "Python",
    python: "Python",
    js: "JavaScript",
    javascript: "JavaScript",
    ts: "TypeScript",
    typescript: "TypeScript",
    java: "Java",
    sql: "SQL",
    bash: "Shell",
    sh: "Shell",
};

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function normalizeLatex(expr) {
    return expr.replace(
        /(\\(?:text|mathrm|texttt|mathbf|mathit|operatorname|begin|end)\s*\{[^}]*\}|\\[A-Za-z]+|(?<![A-Za-z0-9_])[A-Za-z]{2,}(?:_[A-Za-z]{2,})+|(?<![A-Za-z0-9_])[A-Za-z]{2,}[0-9]*)/g,
        (tok) => {
            if (tok.startsWith("\\")) return tok;
            if (tok.includes("_")) {
                return `\\mathrm{${tok.replace(/_/g, "\\_")}}`;
            }
            if (MATH_OPS.has(tok)) {
                if (tok === "lcm") return "\\operatorname{lcm}";
                if (tok === "mod") return "\\bmod";
                return `\\${tok}`;
            }
            return `\\mathrm{${tok}}`;
        }
    );
}

function renderInlineMathToken(expr) {
    if (!expr.includes("\\") && (PURE_IDENT_RE.test(expr) || SIMPLE_ACCESS_RE.test(expr))) {
        return `<code class="md-var">${escapeHtml(expr)}</code>`;
    }
    if (!window.katex) {
        return `<code class="md-var">${escapeHtml(expr)}</code>`;
    }
    const rendered = window.katex.renderToString(normalizeLatex(expr), {
        displayMode: false,
        throwOnError: false,
    });
    return `<span class="md-math">${rendered}</span>`;
}

function renderMarkdownWithMath(rawMd, bucket) {
    const strippedMd = rawMd.replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---(?:\n|$)/, "");
    const lines = strippedMd.split("\n");
    const firstNonEmptyIdx = lines.findIndex((l) => l.trim().length > 0);
    if (firstNonEmptyIdx !== -1 && /^\s*#\s*(easy|mediu+m|hard)\b/i.test(lines[firstNonEmptyIdx])) {
        lines.splice(firstNonEmptyIdx, 1);
        const nextNonEmptyIdx = lines.findIndex((l) => l.trim().length > 0);
        if (nextNonEmptyIdx !== -1 && /^\s*\*\*Tags:\*\*\s*.+$/i.test(lines[nextNonEmptyIdx])) {
            lines.splice(nextNonEmptyIdx, 1);
        }
    }

    let text = lines.join("\n");
    const codeBlocks = [];
    const inlineCodes = [];
    const mathBlocks = [];
    const mathInlines = [];

    text = text.replace(/(^|\n)(```[\s\S]*?\n```|~~~[\s\S]*?\n~~~)/g, (_, prefix, block) => {
        const token = `@@CODE_BLOCK_${codeBlocks.length}@@`;
        codeBlocks.push(block);
        return `${prefix}${token}`;
    });

    text = text.replace(/(`+)([\s\S]*?)\1/g, (full) => {
        const token = `@@CODE_INLINE_${inlineCodes.length}@@`;
        inlineCodes.push(full);
        return token;
    });

    text = text.replace(/\\\$/g, "@@ESCAPED_DOLLAR@@");

    text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
        const token = `%%MATH_BLOCK_${mathBlocks.length}%%`;
        mathBlocks.push(expr.trim());
        return token;
    });

    text = text.replace(/\$([^\n$]+?)\$/g, (_, expr) => {
        const token = `%%MATH_INLINE_${mathInlines.length}%%`;
        mathInlines.push(expr.trim());
        return token;
    });

    text = text.replace(/@@ESCAPED_DOLLAR@@/g, "\\$");
    text = text.replace(/@@CODE_INLINE_(\d+)@@/g, (_, idx) => inlineCodes[Number(idx)]);
    text = text.replace(/@@CODE_BLOCK_(\d+)@@/g, (_, idx) => codeBlocks[Number(idx)]);

    let html = window.marked ? window.marked.parse(text) : `<pre>${escapeHtml(text)}</pre>`;

    html = html.replace(/%%MATH_BLOCK_(\d+)%%/g, (_, idx) => {
        const expr = mathBlocks[Number(idx)];
        if (!window.katex) return `<pre class="math-block">${escapeHtml(expr)}</pre>`;
        const rendered = window.katex.renderToString(normalizeLatex(expr), {
            displayMode: true,
            throwOnError: false,
        });
        return `<div class="math-block">${rendered}</div>`;
    });

    html = html.replace(/%%MATH_INLINE_(\d+)%%/g, (_, idx) => renderInlineMathToken(mathInlines[Number(idx)]));

    const container = document.createElement("div");
    container.innerHTML = html;

    container.querySelectorAll("img").forEach((img) => {
        const src = img.getAttribute("src");
        if (src && src.startsWith("img/")) {
            img.setAttribute("src", `${bucket}/img/${encodePath(src.slice(4))}`);
        }
    });

    return container;
}

function makeProblemSectionCard(kickerText, cardClass, nodes, options = {}) {
    const section = document.createElement("section");
    section.className = `problem-card ${cardClass}`;

    if (options.collapsible) {
        const startCollapsed = Boolean(options.defaultCollapsed);
        section.classList.add("is-collapsible");
        if (startCollapsed) {
            section.classList.add("is-collapsed");
        }
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "card-kicker-toggle";
        toggleBtn.setAttribute("aria-expanded", String(!startCollapsed));

        const kicker = document.createElement("span");
        kicker.className = "card-kicker";
        kicker.textContent = kickerText;
        toggleBtn.appendChild(kicker);

        const indicator = document.createElement("span");
        indicator.className = "card-toggle-indicator";
        indicator.setAttribute("aria-hidden", "true");
        indicator.textContent = startCollapsed ? "Show ▸" : "Hide ▾";
        toggleBtn.appendChild(indicator);

        toggleBtn.addEventListener("click", () => {
            const collapsed = section.classList.toggle("is-collapsed");
            toggleBtn.setAttribute("aria-expanded", String(!collapsed));
            indicator.textContent = collapsed ? "Show ▸" : "Hide ▾";
        });
        section.appendChild(toggleBtn);
    } else {
        const kicker = document.createElement("div");
        kicker.className = "card-kicker";
        kicker.textContent = kickerText;
        section.appendChild(kicker);
    }

    const body = document.createElement("div");
    body.className = "markdown-body";
    for (const node of nodes) body.appendChild(node);
    section.appendChild(body);

    return section;
}

function splitProblemSections(parsedContainer) {
    const allNodes = Array.from(parsedContainer.children);
    const promptHeadIdx = allNodes.findIndex(
        (child) => child.tagName === "H2" && /^(?:ai\s+)?prompt$/i.test((child.textContent || "").trim())
    );
    const nodes = promptHeadIdx === -1 ? allNodes : allNodes.slice(0, promptHeadIdx);
    const promptNodes = promptHeadIdx === -1 ? [] : allNodes.slice(promptHeadIdx + 1);
    const solHeadIdx = nodes.findIndex((child) => {
        if (child.tagName === "H2" || child.tagName === "H3") {
            return /solution|approach|explanation/i.test(child.textContent || "");
        }
        return false;
    });

    let lastPreIdx = -1;
    nodes.forEach((child, idx) => {
        if (child.tagName === "PRE") lastPreIdx = idx;
    });

    const isCodePre = (child) => {
        if (child.tagName !== "PRE") return false;
        const code = child.querySelector("code");
        return !(code && code.classList.contains("language-text"));
    };

    let descNodes = [];
    let explanationNodes = [];
    let codeNodes = [];
    const approachSections = [];

    if (solHeadIdx !== -1) {
        descNodes = nodes.slice(0, solHeadIdx);
        const afterSol = nodes.slice(solHeadIdx + 1);
        const h3Indices = [];
        afterSol.forEach((child, idx) => {
            if (child.tagName === "H3") h3Indices.push(idx);
        });

        let codeBearingH3Count = 0;
        for (let k = 0; k < h3Indices.length; k += 1) {
            const start = h3Indices[k];
            const end = k + 1 < h3Indices.length ? h3Indices[k + 1] : afterSol.length;
            if (afterSol.slice(start + 1, end).some((child) => isCodePre(child))) {
                codeBearingH3Count += 1;
            }
        }

        if (codeBearingH3Count >= 2) {
            if (h3Indices[0] > 0) {
                explanationNodes = afterSol.slice(0, h3Indices[0]);
            }
            for (let k = 0; k < h3Indices.length; k += 1) {
                const start = h3Indices[k];
                const end = k + 1 < h3Indices.length ? h3Indices[k + 1] : afterSol.length;
                const headingText = (afterSol[start].textContent || "").trim();
                const rawSliceNodes = afterSol.slice(start + 1, end);
                const h4PromptIdx = rawSliceNodes.findIndex(
                    (child) => child.tagName === "H4" && /^(?:ai\s+)?prompt$/i.test((child.textContent || "").trim())
                );
                const sliceNodes = h4PromptIdx === -1 ? rawSliceNodes : rawSliceNodes.slice(0, h4PromptIdx);
                const subPromptNodes = h4PromptIdx === -1 ? [] : rawSliceNodes.slice(h4PromptIdx + 1);
                const codeIdx = sliceNodes.findIndex((child) => isCodePre(child));
                const expNodes = codeIdx === -1 ? sliceNodes : sliceNodes.slice(0, codeIdx);
                const subCodeNodes = codeIdx === -1 ? [] : sliceNodes.slice(codeIdx);

                const group = document.createElement("div");
                group.className = "approach-group";
                const heading = document.createElement("h2");
                heading.className = "approach-heading";
                heading.textContent = headingText;
                group.appendChild(heading);

                if (expNodes.length > 0) {
                    group.appendChild(
                        makeProblemSectionCard("Solution", "explanation-card", expNodes, {
                            collapsible: true,
                            defaultCollapsed: true,
                        })
                    );
                }
                if (subCodeNodes.length > 0) {
                    group.appendChild(
                        makeProblemSectionCard("Source Code", "solution-card", subCodeNodes, {
                            collapsible: true,
                            defaultCollapsed: true,
                        })
                    );
                }
                if (subPromptNodes.length > 0) {
                    group.appendChild(
                        makeProblemSectionCard("Prompt", "prompt-card", subPromptNodes, {
                            collapsible: true,
                            defaultCollapsed: true,
                        })
                    );
                }
                approachSections.push(group);
            }
        } else {
            const codeIdx = afterSol.findIndex((child) => isCodePre(child));
            if (codeIdx !== -1) {
                explanationNodes = afterSol.slice(0, codeIdx);
                codeNodes = afterSol.slice(codeIdx);
            } else {
                explanationNodes = afterSol;
            }
        }
    } else {
        const codeIdx =
            lastPreIdx === -1
                ? -1
                : nodes.findIndex(
                      (child, idx) =>
                          isCodePre(child) && ((child.textContent || "").includes("{") || idx === lastPreIdx)
                  );
        if (codeIdx !== -1) {
            descNodes = nodes.slice(0, codeIdx);
            codeNodes = nodes.slice(codeIdx);
        } else {
            descNodes = nodes;
        }
    }

    return {
        descCard: descNodes.length > 0 ? makeProblemSectionCard("Problem Description", "desc-card", descNodes) : null,
        approachSections,
        explanationCard:
            explanationNodes.length > 0
                ? makeProblemSectionCard("Solution", "explanation-card", explanationNodes, {
                      collapsible: true,
                      defaultCollapsed: true,
                  })
                : null,
        codeCard:
            codeNodes.length > 0
                ? makeProblemSectionCard("Source Code", "solution-card", codeNodes, {
                      collapsible: true,
                      defaultCollapsed: true,
                  })
                : null,
        promptCard:
            promptNodes.length > 0
                ? makeProblemSectionCard("Prompt", "prompt-card", promptNodes, {
                      collapsible: true,
                      defaultCollapsed: true,
                  })
                : null,
    };
}

async function enhanceCodeAndDiagrams(root) {
    if (!root) return;
    const mermaidNodes = [];
    root.querySelectorAll("pre").forEach((pre) => {
        const code = pre.querySelector("code");
        if (!code) return;

        if (code.classList.contains("language-mermaid")) {
            mermaidNodes.push({ pre, source: code.textContent || "" });
            return;
        }

        const langClass = Array.from(code.classList).find((c) => c.startsWith("language-"));
        const rawLang = langClass ? langClass.slice(9).toLowerCase() : "";
        const isPrompt =
            Boolean(pre.closest(".prompt-card")) &&
            (rawLang === "text" || rawLang === "prompt" || rawLang === "");
        const langLabel = isPrompt ? "Plain Text" : LANG_LABELS[rawLang] || (rawLang ? rawLang.toUpperCase() : "Code");
        const copyLabel = isPrompt ? "Copy Prompt" : "Copy Code";

        const rawText = code.textContent || "";

        if (!isPrompt && window.hljs) {
            window.hljs.highlightElement(code);
        }

        const frame = document.createElement("div");
        frame.className = isPrompt ? "code-frame prompt-frame" : "code-frame";

        const header = document.createElement("div");
        header.className = "code-frame-header";

        const langSpan = document.createElement("span");
        langSpan.className = "code-lang";
        langSpan.textContent = langLabel;
        header.appendChild(langSpan);

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "copy-code-btn";
        copyBtn.textContent = copyLabel;
        copyBtn.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(code.textContent || "");
                copyBtn.textContent = "Copied!";
                setTimeout(() => {
                    copyBtn.textContent = copyLabel;
                }, 1500);
            } catch {
                copyBtn.textContent = "Failed";
                setTimeout(() => {
                    copyBtn.textContent = copyLabel;
                }, 1500);
            }
        });
        header.appendChild(copyBtn);

        const body = document.createElement("div");
        body.className = "code-body";
        if (!isPrompt && rawLang !== "text") {
            const normalized = rawText.replace(/\r\n/g, "\n").replace(/\n$/, "");
            const lineCount = Math.max(1, normalized ? normalized.split("\n").length : 1);
            const gutter = document.createElement("div");
            gutter.className = "code-line-nums";
            gutter.setAttribute("aria-hidden", "true");
            gutter.textContent = Array.from({ length: lineCount }, (_, idx) => idx + 1).join("\n");
            body.appendChild(gutter);
        }

        pre.replaceWith(frame);
        frame.appendChild(header);
        body.appendChild(pre);
        frame.appendChild(body);
    });

    if (mermaidNodes.length > 0) {
        try {
            const { default: mermaid } = await import(
                "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs"
            );
            mermaid.initialize({
                startOnLoad: false,
                theme: document.documentElement.dataset.theme === "dark" ? "dark" : "default",
            });
            for (let i = 0; i < mermaidNodes.length; i += 1) {
                const { pre, source } = mermaidNodes[i];
                const wrap = document.createElement("div");
                wrap.className = "mermaid-wrap";
                const { svg } = await mermaid.render(`mermaid-svg-${Date.now()}-${i}`, source);
                wrap.innerHTML = svg;
                pre.replaceWith(wrap);
            }
        } catch (err) {
            console.warn("Mermaid rendering failed:", err);
        }
    }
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

function createDemoLinkCard(p, { showVizDot = false } = {}) {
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

function updateOverviewDemos() {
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
                const chip = document.createElement("button");
                chip.type = "button";
                const isSelected = state.filters.tag === tagName;
                chip.className = `topic-chip${isSelected ? " is-active" : ""}`;
                chip.setAttribute("aria-pressed", String(isSelected));
                chip.addEventListener("click", () => {
                    state.filters.tag = tagName;
                    if (dom.tagFilter) dom.tagFilter.value = tagName;
                    state.overviewTab = state.filters.demoOnly ? "visualizations" : "problems";
                    applyFilters();
                });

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
        const items = byFamily.get(fam.id) || [];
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
        count.textContent = `${items.length.toLocaleString()} ${items.length === 1 ? famNounSingular : famNounPlural}`;
        summary.appendChild(label);
        summary.appendChild(count);
        details.appendChild(summary);

        const bodyWrap = document.createElement("div");
        bodyWrap.className = "family-group-body";
        bodyWrap.appendChild(renderPaginatedGrid(items, { showVizDot }));
        details.appendChild(bodyWrap);
        listEl.appendChild(details);
    }

    hostEl.appendChild(toolbar);
    hostEl.appendChild(listEl);
}

function renderOverview() {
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

function findRelatedVisualizations(problem, limit = 6) {
    if (!state.manifest || !problem) return [];
    const byTag = state.manifest.counts?.byTag || {};
    const targetTags = new Set(Array.isArray(problem.tags) ? problem.tags : []);
    const targetFamilies = new Set(getFamiliesForTags(problem.tags).map((f) => f.id));
    if (targetTags.size === 0 && targetFamilies.size === 0) return [];

    const tagWeight = (tag) => 1 / Math.log2(2 + (byTag[tag] || 1));
    const scored = [];
    for (const cand of state.manifest.problems) {
        if (!cand.demo || cand.id === problem.id) continue;
        let score = 0;
        if (Array.isArray(cand.tags)) {
            for (const tag of cand.tags) {
                if (targetTags.has(tag)) score += tagWeight(tag);
            }
        }
        const candFamilies = getFamiliesForTags(cand.tags);
        for (const fam of candFamilies) {
            if (targetFamilies.has(fam.id)) score += 0.35;
        }
        if (score > 0) {
            scored.push({ cand, score, dist: Math.abs(cand.id - problem.id) });
        }
    }
    scored.sort((a, b) => b.score - a.score || a.dist - b.dist || a.cand.id - b.cand.id);
    return scored.slice(0, limit).map((x) => x.cand);
}

async function renderProblem(probId, initialPlayerState = null) {
    const token = ++state.renderToken;
    setFooterVisible(false);
    const problem = state.problemsById.get(probId);

    if (!problem) {
        dom.mainContent.innerHTML = `<div class="main-inner"><div class="error-card"><h2>Problem #${probId} not found</h2><p><a href="#/">Return to overview</a></p></div></div>`;
        return;
    }

    state.activeId = probId;
    updateActiveSidebarItem(probId);
    document.title = `${problem.id}. ${problem.title} - LeetCode`;
    dom.mainContent.innerHTML = `<div class="main-inner"><div class="loading-box">Loading #${problem.id}…</div></div>`;

    try {
        const encoded = encodePath(problem.path);
        const resp = await fetch(encoded);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} while loading ${problem.path}`);
        const mdText = await resp.text();
        if (token !== state.renderToken) return;

        const wrap = document.createElement("div");
        wrap.className = "main-inner";

        const header = document.createElement("div");
        header.className = "problem-header";

        const left = document.createElement("div");
        const h1 = document.createElement("h1");
        h1.textContent = `${problem.id}. ${problem.title}`;
        left.appendChild(h1);

        const meta = document.createElement("div");
        meta.className = "problem-meta";
        const diffEl = document.createElement("span");
        diffEl.className = diffBadgeClass(problem.diff);
        diffEl.textContent = problem.diff;
        meta.appendChild(diffEl);

        for (const tag of problem.tags || []) {
            const tagBtn = document.createElement("button");
            tagBtn.type = "button";
            tagBtn.className = "badge badge-tag";
            tagBtn.textContent = tag;
            tagBtn.title = `Filter by ${tag}`;
            tagBtn.addEventListener("click", () => setTagFilter(tag));
            meta.appendChild(tagBtn);
        }
        left.appendChild(meta);
        header.appendChild(left);
        wrap.appendChild(header);

        const parsedContainer = renderMarkdownWithMath(mdText, problem.bucket);
        const { descCard, approachSections, explanationCard, codeCard, promptCard } = splitProblemSections(parsedContainer);
        if (descCard) wrap.appendChild(descCard);
        if (explanationCard) wrap.appendChild(explanationCard);
        for (const sec of approachSections) wrap.appendChild(sec);
        if (codeCard) wrap.appendChild(codeCard);
        if (promptCard) wrap.appendChild(promptCard);

        const approachDemoSlots = [];
        let fallbackDemoSlot = null;
        if (problem.demo) {
            if (approachSections.length >= 2) {
                for (const sec of approachSections) {
                    const slot = createDemoSection("Interactive Visualization");
                    sec.appendChild(slot.section);
                    approachDemoSlots.push(slot);
                }
            } else {
                fallbackDemoSlot = createDemoSection("Interactive Visualization", "demo-section");
                wrap.appendChild(fallbackDemoSlot.section);
            }
        }

        const related = findRelatedVisualizations(problem, 6);
        let relatedSection = null;
        if (related.length > 0) {
            relatedSection = document.createElement("section");
            relatedSection.className = "section-card related-section";
            const relHeading = document.createElement("h2");
            relHeading.textContent = "Related Visualizations";
            relatedSection.appendChild(relHeading);
            const relGrid = document.createElement("div");
            relGrid.className = "demo-grid";
            for (const relProb of related) {
                relGrid.appendChild(createDemoLinkCard(relProb));
            }
            relatedSection.appendChild(relGrid);
            wrap.appendChild(relatedSection);
        }

        const appendBeforeRelated = (el) => {
            if (relatedSection && relatedSection.parentNode === wrap) {
                wrap.insertBefore(el, relatedSection);
            } else {
                wrap.appendChild(el);
            }
        };

        dom.mainContent.innerHTML = "";
        dom.mainContent.appendChild(wrap);
        (dom.mainPane || dom.mainContent).scrollTop = 0;

        await enhanceCodeAndDiagrams(descCard);
        await enhanceCodeAndDiagrams(explanationCard);
        for (const sec of approachSections) await enhanceCodeAndDiagrams(sec);
        await enhanceCodeAndDiagrams(codeCard);
        await enhanceCodeAndDiagrams(promptCard);

        if (problem.demo && token === state.renderToken) {
            try {
                const demo = await loadDemo(problem.id);
                if (token !== state.renderToken) return;
                destroyActivePlayers();

                const demoList =
                    Array.isArray(demo.approaches) && demo.approaches.length > 0
                        ? demo.approaches.map((app, idx) => buildApproachDemo(demo, app, idx))
                        : [demo];

                if (approachDemoSlots.length > 0 && demoList.length > 1) {
                    const total = Math.max(approachDemoSlots.length, demoList.length);
                    for (let idx = 0; idx < total; idx += 1) {
                        if (idx < approachDemoSlots.length && idx < demoList.length) {
                            state.activePlayers.push(
                                mountPlayer(approachDemoSlots[idx].host, demoList[idx], {
                                    problemTitle: problem.title,
                                    initialState: initialPlayerState,
                                    approachIndex: idx,
                                })
                            );
                        } else if (idx < approachDemoSlots.length) {
                            approachDemoSlots[idx].section.remove();
                        } else {
                            const extraSlot = createDemoSection("Interactive Visualization");
                            appendBeforeRelated(extraSlot.section);
                            state.activePlayers.push(
                                mountPlayer(extraSlot.host, demoList[idx], {
                                    problemTitle: problem.title,
                                    initialState: initialPlayerState,
                                    approachIndex: idx,
                                })
                            );
                        }
                    }
                } else if (approachDemoSlots.length > 0 && demoList.length === 1) {
                    approachDemoSlots.forEach((s) => s.section.remove());
                    const singleSlot = createDemoSection("Interactive Visualization", "demo-section");
                    appendBeforeRelated(singleSlot.section);
                    state.activePlayers.push(
                        mountPlayer(singleSlot.host, demoList[0], {
                            problemTitle: problem.title,
                            initialState: initialPlayerState,
                            approachIndex: 0,
                        })
                    );
                } else if (fallbackDemoSlot) {
                    state.activePlayers.push(
                        mountPlayer(fallbackDemoSlot.host, demoList[0], {
                            problemTitle: problem.title,
                            initialState: initialPlayerState,
                            approachIndex: 0,
                        })
                    );
                    for (let idx = 1; idx < demoList.length; idx += 1) {
                        const extraSlot = createDemoSection("Interactive Visualization");
                        appendBeforeRelated(extraSlot.section);
                        state.activePlayers.push(
                            mountPlayer(extraSlot.host, demoList[idx], {
                                problemTitle: problem.title,
                                initialState: initialPlayerState,
                                approachIndex: idx,
                            })
                        );
                    }
                }
            } catch (demoErr) {
                const msg = escapeHtml(demoErr instanceof Error ? demoErr.message : String(demoErr));
                if (approachDemoSlots.length > 0) {
                    approachDemoSlots[0].host.innerHTML = `<div class="error-card">Could not load visualization: ${msg}</div>`;
                    approachDemoSlots.slice(1).forEach((s) => s.section.remove());
                } else if (fallbackDemoSlot) {
                    fallbackDemoSlot.host.innerHTML = `<div class="error-card">Could not load visualization: ${msg}</div>`;
                }
            }
        }

        if (relatedSection && wrap.lastElementChild !== relatedSection) {
            wrap.appendChild(relatedSection);
        }
    } catch (err) {
        if (token !== state.renderToken) return;
        dom.mainContent.innerHTML = `<div class="main-inner"><div class="error-card"><h2>Failed to load problem</h2><p>${escapeHtml(err instanceof Error ? err.message : String(err))}</p></div></div>`;
    }
}

function handleRoute() {
    if (!state.manifest) return;
    state.renderToken += 1;
    destroyActivePlayers();

    const hash = window.location.hash || "#/";
    const match = hash.match(/^#\/(\d+)(?:\?(.*))?$/);
    if (match) {
        let initialPlayerState = null;
        if (match[2]) {
            const params = new URLSearchParams(match[2]);
            const parseNonNegInt = (key) => {
                const raw = params.get(key);
                if (raw === null || !/^\d+$/.test(raw)) return null;
                return Number(raw);
            };
            initialPlayerState = {
                approach: parseNonNegInt("approach"),
                preset: parseNonNegInt("preset"),
                step: parseNonNegInt("step"),
                inputsJson: params.get("in"),
            };
        }
        renderProblem(Number(match[1]), initialPlayerState);
    } else {
        renderOverview();
    }
}

async function boot() {
    initTheme();
    initSidebarDrawer();
    initFilters();
    setFooterVisible(!/^#\/\d+(?:\?.*)?$/.test(window.location.hash || ""));

    try {
        const resp = await fetch("site/problems.json");
        if (!resp.ok) throw new Error(`HTTP ${resp.status} loading site/problems.json`);
        const rawManifest = await resp.json();
        const solvedProblems = rawManifest.problems.filter((p) => p.solved);
        const byBucket = {};
        for (const bucket of Object.keys(rawManifest.counts?.byBucket || {})) {
            byBucket[bucket] = 0;
        }
        const byTagMap = new Map();
        let demoCount = 0;
        for (const p of solvedProblems) {
            state.problemsById.set(p.id, p);
            byBucket[p.bucket] = (byBucket[p.bucket] || 0) + 1;
            if (p.demo) demoCount += 1;
            if (Array.isArray(p.tags)) {
                for (const tag of p.tags) {
                    byTagMap.set(tag, (byTagMap.get(tag) || 0) + 1);
                    if (p.demo) {
                        state.demoCountsByTag[tag] = (state.demoCountsByTag[tag] || 0) + 1;
                    }
                }
            }
        }
        const byTag = Object.fromEntries(
            [...byTagMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))
        );
        state.manifest = {
            counts: {
                total: solvedProblems.length,
                solved: solvedProblems.length,
                unsolved: 0,
                demos: demoCount,
                byBucket,
                byTag,
            },
            problems: solvedProblems,
        };
        dom.totalPill.textContent = `${state.manifest.counts.total.toLocaleString()} problems`;
        updateDemoFilterButton();
        populateTagFilter();
        applyFilters();
        window.addEventListener("hashchange", handleRoute);
        handleRoute();
    } catch (err) {
        dom.mainContent.innerHTML = `<div class="main-inner"><div class="error-card"><h2>Initialization failed</h2><p>${err.message}</p></div></div>`;
    }
}

boot();
