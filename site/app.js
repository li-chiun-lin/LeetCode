import { loadDemo } from "../demos/registry.js?v=2";
import { mountPlayer } from "./player.js?v=2";

const PAGE_SIZE = 150;

const state = {
    manifest: null,
    problemsById: new Map(),
    filtered: [],
    renderedCount: 0,
    filters: { query: "", bucket: "all", diff: "all", status: "all" },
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

function createDemoSection(kickerText = "Interactive Demonstration", id = null) {
    const section = document.createElement("section");
    if (id) section.id = id;
    section.className = "demo-section";

    const kicker = document.createElement("div");
    kicker.className = "card-kicker";
    kicker.textContent = kickerText;
    section.appendChild(kicker);

    const host = document.createElement("div");
    host.className = "demo-host";
    host.innerHTML = `<div class="loading-box">Loading interactive demo…</div>`;
    section.appendChild(host);

    return { section, host };
}

function buildApproachDemo(demo, approach, idx) {
    return {
        id: demo.id,
        title: approach.name || `${demo.title || `Problem ${demo.id}`} — Approach ${idx + 1}`,
        subtitle: approach.subtitle ?? demo.subtitle ?? "",
        presets: approach.presets ?? demo.presets,
        fields: approach.fields ?? demo.fields,
        code: approach.code ?? demo.code,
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
    resultCount: document.getElementById("result-count"),
    problemList: document.getElementById("problem-list"),
    mainContent: document.getElementById("main-content"),
};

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

function setSidebarOpen(open) {
    dom.sidebar.classList.toggle("is-open", open);
    dom.sidebarBackdrop.classList.toggle("hidden", !open);
}

function initSidebarDrawer() {
    dom.menuToggle.addEventListener("click", () => {
        setSidebarOpen(!dom.sidebar.classList.contains("is-open"));
    });
    dom.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
}

function applyFilters() {
    if (!state.manifest) return;
    const q = state.filters.query.trim().toLowerCase();
    const { bucket, diff, status } = state.filters;

    state.filtered = state.manifest.problems.filter((p) => {
        if (bucket !== "all" && p.bucket !== bucket) return false;
        if (diff !== "all" && p.diff !== diff) return false;
        if (status === "demo" && !p.demo) return false;
        if (status === "unsolved" && p.solved) return false;
        if (q) {
            const hay = `${p.id}. ${p.title}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    dom.resultCount.textContent = `Showing ${state.filtered.length} of ${state.manifest.counts.total}`;
    state.renderedCount = 0;
    dom.problemList.innerHTML = "";
    appendProblemPage();
}

function appendProblemPage() {
    const oldBtn = dom.problemList.querySelector(".load-more-btn");
    if (oldBtn) oldBtn.remove();

    const slice = state.filtered.slice(state.renderedCount, state.renderedCount + PAGE_SIZE);
    const frag = document.createDocumentFragment();

    for (const p of slice) {
        const a = document.createElement("a");
        a.className = `problem-item${p.id === state.activeId ? " is-active" : ""}`;
        a.href = `#/${p.id}`;
        a.dataset.id = String(p.id);

        const titleSpan = document.createElement("span");
        titleSpan.className = "problem-item-title";
        titleSpan.textContent = `${p.id}. ${p.title}`;
        a.appendChild(titleSpan);

        const badges = document.createElement("span");
        badges.className = "problem-item-badges";
        if (!p.solved) {
            const ub = document.createElement("span");
            ub.className = "badge badge-unsolved";
            ub.textContent = "Todo";
            badges.appendChild(ub);
        }
        const diffEl = document.createElement("span");
        diffEl.className = diffBadgeClass(p.diff);
        diffEl.textContent = p.diff === "Medium" ? "Med" : p.diff;
        badges.appendChild(diffEl);

        a.appendChild(badges);
        a.addEventListener("click", () => setSidebarOpen(false));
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
    dom.problemList.querySelectorAll(".problem-item.is-active").forEach((el) => {
        el.classList.remove("is-active");
    });
    if (id == null) return;
    const target = dom.problemList.querySelector(`.problem-item[data-id="${id}"]`);
    if (target) {
        target.classList.add("is-active");
        target.scrollIntoView({ block: "nearest" });
    }
}

function setFilterButton(filterName, value) {
    state.filters[filterName] = value;
    document.querySelectorAll(`.filter-btn[data-filter="${filterName}"]`).forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.value === value);
    });
    applyFilters();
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

    document.querySelectorAll(".filter-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            setFilterButton(btn.dataset.filter, btn.dataset.value);
        });
    });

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
    const lines = rawMd.replace(/\r\n/g, "\n").split("\n");
    const firstNonEmptyIdx = lines.findIndex((l) => l.trim().length > 0);
    if (firstNonEmptyIdx !== -1 && /^\s*#\s*(easy|mediu+m|hard)\b/i.test(lines[firstNonEmptyIdx])) {
        lines.splice(firstNonEmptyIdx, 1);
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

function makeProblemSectionCard(kickerText, cardClass, nodes) {
    const section = document.createElement("section");
    section.className = `problem-card ${cardClass}`;

    const kicker = document.createElement("div");
    kicker.className = "card-kicker";
    kicker.textContent = kickerText;
    section.appendChild(kicker);

    const body = document.createElement("div");
    body.className = "markdown-body";
    for (const node of nodes) body.appendChild(node);
    section.appendChild(body);

    return section;
}

function splitProblemSections(parsedContainer) {
    const nodes = Array.from(parsedContainer.children);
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

        if (h3Indices.length >= 2) {
            if (h3Indices[0] > 0) {
                explanationNodes = afterSol.slice(0, h3Indices[0]);
            }
            for (let k = 0; k < h3Indices.length; k += 1) {
                const start = h3Indices[k];
                const end = k + 1 < h3Indices.length ? h3Indices[k + 1] : afterSol.length;
                const headingText = (afterSol[start].textContent || "").trim();
                const sliceNodes = afterSol.slice(start + 1, end);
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
                    group.appendChild(makeProblemSectionCard("Solution", "explanation-card", expNodes));
                }
                if (subCodeNodes.length > 0) {
                    group.appendChild(makeProblemSectionCard("Source Code", "solution-card", subCodeNodes));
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
                ? makeProblemSectionCard("Solution", "explanation-card", explanationNodes)
                : null,
        codeCard: codeNodes.length > 0 ? makeProblemSectionCard("Source Code", "solution-card", codeNodes) : null,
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
        const langLabel = LANG_LABELS[rawLang] || (rawLang ? rawLang.toUpperCase() : "Code");

        const rawText = code.textContent || "";

        if (window.hljs) {
            window.hljs.highlightElement(code);
        }

        const frame = document.createElement("div");
        frame.className = "code-frame";

        const header = document.createElement("div");
        header.className = "code-frame-header";

        const langSpan = document.createElement("span");
        langSpan.className = "code-lang";
        langSpan.textContent = langLabel;
        header.appendChild(langSpan);

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "copy-code-btn";
        copyBtn.textContent = "Copy Code";
        copyBtn.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(code.textContent || "");
                copyBtn.textContent = "Copied!";
                setTimeout(() => {
                    copyBtn.textContent = "Copy Code";
                }, 1500);
            } catch {
                copyBtn.textContent = "Failed";
            }
        });
        header.appendChild(copyBtn);

        const body = document.createElement("div");
        body.className = "code-body";
        if (rawLang !== "text") {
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

function renderOverview() {
    state.activeId = null;
    updateActiveSidebarItem(null);
    document.title = "LeetCode Practice";

    const { counts, problems } = state.manifest;
    const demoProblems = problems.filter((p) => p.demo);

    const wrap = document.createElement("div");
    wrap.className = "main-inner";

    const hero = document.createElement("section");
    hero.className = "hero-card";
    hero.innerHTML = `
        <h1>LeetCode Practice Archive</h1>
        <p>Browse ${counts.total.toLocaleString()} problem notes organized into 1,000-problem folders, with KaTeX math rendering and interactive step-by-step trace demos.</p>
    `;
    wrap.appendChild(hero);

    const stats = document.createElement("section");
    stats.className = "stats-grid";

    const statCards = [
        { label: "Total Problems", value: counts.total.toLocaleString(), action: () => setFilterButton("bucket", "all") },
        { label: "Solved Notes", value: counts.solved.toLocaleString(), action: () => setFilterButton("status", "all") },
        { label: "Unsolved / Todo", value: counts.unsolved.toLocaleString(), action: () => setFilterButton("status", "unsolved") },
        { label: "Interactive Demos", value: counts.demos.toLocaleString(), action: () => setFilterButton("status", "demo") },
    ];
    for (const [bucket, count] of Object.entries(counts.byBucket)) {
        statCards.push({
            label: `Folder ${bucket}/`,
            value: count.toLocaleString(),
            action: () => setFilterButton("bucket", bucket),
        });
    }

    for (const item of statCards) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "stat-card";
        card.innerHTML = `<div class="stat-label">${item.label}</div><div class="stat-value">${item.value}</div>`;
        card.addEventListener("click", item.action);
        stats.appendChild(card);
    }
    wrap.appendChild(stats);

    const demoSection = document.createElement("section");
    demoSection.className = "section-card";
    demoSection.innerHTML = "<h2>Interactive Demos</h2>";
    if (demoProblems.length === 0) {
        const note = document.createElement("p");
        note.textContent = "No interactive demos have been added yet. Add demos/<id>.js to enable an interactive trace player for a problem.";
        demoSection.appendChild(note);
    } else {
        const grid = document.createElement("div");
        grid.className = "demo-grid";
        for (const p of demoProblems) {
            const link = document.createElement("a");
            link.className = "demo-link-card";
            link.href = `#/${p.id}`;
            const titleSpan = document.createElement("span");
            titleSpan.textContent = `${p.id}. ${p.title}`;
            const diffSpan = document.createElement("span");
            diffSpan.className = diffBadgeClass(p.diff);
            diffSpan.textContent = p.diff;
            link.appendChild(titleSpan);
            link.appendChild(diffSpan);
            grid.appendChild(link);
        }
        demoSection.appendChild(grid);
    }
    wrap.appendChild(demoSection);

    dom.mainContent.innerHTML = "";
    dom.mainContent.appendChild(wrap);
}

async function renderProblem(probId) {
    const token = ++state.renderToken;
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

        if (!problem.solved) {
            const todoEl = document.createElement("span");
            todoEl.className = "badge badge-unsolved";
            todoEl.textContent = "No Solution Yet";
            meta.appendChild(todoEl);
        }
        left.appendChild(meta);
        header.appendChild(left);
        wrap.appendChild(header);

        const parsedContainer = renderMarkdownWithMath(mdText, problem.bucket);
        const { descCard, approachSections, explanationCard, codeCard } = splitProblemSections(parsedContainer);
        if (descCard) wrap.appendChild(descCard);
        if (explanationCard) wrap.appendChild(explanationCard);
        for (const sec of approachSections) wrap.appendChild(sec);
        if (codeCard) wrap.appendChild(codeCard);

        const approachDemoSlots = [];
        let fallbackDemoSlot = null;
        if (problem.demo) {
            if (approachSections.length >= 2) {
                for (const sec of approachSections) {
                    const slot = createDemoSection("Interactive Demonstration");
                    sec.appendChild(slot.section);
                    approachDemoSlots.push(slot);
                }
            } else {
                fallbackDemoSlot = createDemoSection("Interactive Demonstration", "demo-section");
                wrap.appendChild(fallbackDemoSlot.section);
            }
        }

        dom.mainContent.innerHTML = "";
        dom.mainContent.appendChild(wrap);
        dom.mainContent.scrollTop = 0;

        await enhanceCodeAndDiagrams(descCard);
        await enhanceCodeAndDiagrams(explanationCard);
        for (const sec of approachSections) await enhanceCodeAndDiagrams(sec);
        await enhanceCodeAndDiagrams(codeCard);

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
                            state.activePlayers.push(mountPlayer(approachDemoSlots[idx].host, demoList[idx]));
                        } else if (idx < approachDemoSlots.length) {
                            approachDemoSlots[idx].section.remove();
                        } else {
                            const extraSlot = createDemoSection("Interactive Demonstration");
                            wrap.appendChild(extraSlot.section);
                            state.activePlayers.push(mountPlayer(extraSlot.host, demoList[idx]));
                        }
                    }
                } else if (approachDemoSlots.length > 0 && demoList.length === 1) {
                    approachDemoSlots.forEach((s) => s.section.remove());
                    const singleSlot = createDemoSection("Interactive Demonstration", "demo-section");
                    wrap.appendChild(singleSlot.section);
                    state.activePlayers.push(mountPlayer(singleSlot.host, demoList[0]));
                } else if (fallbackDemoSlot) {
                    state.activePlayers.push(mountPlayer(fallbackDemoSlot.host, demoList[0]));
                    for (let idx = 1; idx < demoList.length; idx += 1) {
                        const extraSlot = createDemoSection("Interactive Demonstration");
                        wrap.appendChild(extraSlot.section);
                        state.activePlayers.push(mountPlayer(extraSlot.host, demoList[idx]));
                    }
                }
            } catch (demoErr) {
                const msg = escapeHtml(demoErr instanceof Error ? demoErr.message : String(demoErr));
                if (approachDemoSlots.length > 0) {
                    approachDemoSlots[0].host.innerHTML = `<div class="error-card">Could not load demo: ${msg}</div>`;
                    approachDemoSlots.slice(1).forEach((s) => s.section.remove());
                } else if (fallbackDemoSlot) {
                    fallbackDemoSlot.host.innerHTML = `<div class="error-card">Could not load demo: ${msg}</div>`;
                }
            }
        }
    } catch (err) {
        if (token !== state.renderToken) return;
        dom.mainContent.innerHTML = `<div class="main-inner"><div class="error-card"><h2>Failed to load problem</h2><p>${escapeHtml(err instanceof Error ? err.message : String(err))}</p></div></div>`;
    }
}

function handleRoute() {
    if (!state.manifest) return;
    destroyActivePlayers();

    const hash = window.location.hash || "#/";
    const match = hash.match(/^#\/(\d+)$/);
    if (match) {
        renderProblem(Number(match[1]));
    } else {
        renderOverview();
    }
}

async function boot() {
    initTheme();
    initSidebarDrawer();
    initFilters();

    try {
        const resp = await fetch("site/problems.json");
        if (!resp.ok) throw new Error(`HTTP ${resp.status} loading site/problems.json`);
        state.manifest = await resp.json();
        for (const p of state.manifest.problems) {
            state.problemsById.set(p.id, p);
        }
        dom.totalPill.textContent = `${state.manifest.counts.total.toLocaleString()} problems`;
        applyFilters();
        window.addEventListener("hashchange", handleRoute);
        handleRoute();
    } catch (err) {
        dom.mainContent.innerHTML = `<div class="main-inner"><div class="error-card"><h2>Initialization failed</h2><p>${err.message}</p></div></div>`;
    }
}

boot();
