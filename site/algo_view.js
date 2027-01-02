/**
 * Algorithm Guide Hub (#/algo) and Detail View (#/algo/<slug>).
 * Handles idle/loading/ready/failed states, renderToken race guards,
 * alias resolution, accessible family hierarchy trees + progressive Mermaid maps,
 * and solved-only Related Problems outside the explanatory <article>.
 */

import {
    buildFamilyTree,
    countSolvedProblemsForNode,
    getRelatedProblemsForNode,
    loadAlgoManifest,
    resolveCanonicalSlug,
} from "./algo_manifest.js?v=dd24fa95d6";
import { renderAlgoSidebarTree, syncAlgoSidebarControls, updateActiveAlgoSidebarItem } from "./algo_sidebar.js?v=64f9e71252";
import { hasExercises } from "./exercises/registry.js?v=11c0c8f0ef";
import { ALGORITHM_FAMILIES } from "./families.js?v=45809f20bb";
import { browseConceptProblems } from "./filters.js?v=4ed2c421da";
import { enhanceCodeAndDiagrams, renderMarkdownWithMath, renderMermaidInto } from "./markdown.js?v=4882303a74";
import { createDemoLinkCard, getDailyHeroMotto } from "./overview.js?v=a2e94154cf";
import { updateActiveSidebarItem } from "./sidebar.js?v=f376fd8e42";
import { dom, escapeHtml, setFooterVisible, state } from "./state.js?v=26c2e1187b";

function levelBadge(level) {
    const span = document.createElement("span");
    const safeLevel = level === "beginner" || level === "intermediate" || level === "advanced" ? level : "intermediate";
    span.className = `badge algo-level-badge is-${safeLevel}`;
    span.textContent = safeLevel.charAt(0).toUpperCase() + safeLevel.slice(1);
    return span;
}

function statusBadge(authored, readingMinutes) {
    const span = document.createElement("span");
    span.className = `badge ${authored ? "algo-status-written" : "algo-status-pending"}`;
    span.textContent = authored ? `Written · ${readingMinutes} min read` : "Coming soon";
    return span;
}

function renderLoadingState(titleText) {
    dom.mainContent.innerHTML = `<div class="main-inner"><div class="loading-box" role="status">${escapeHtml(titleText)}</div></div>`;
}

function renderErrorState(message, onRetry) {
    const wrap = document.createElement("div");
    wrap.className = "main-inner";
    const card = document.createElement("div");
    card.className = "error-card";
    card.setAttribute("role", "alert");
    const h2 = document.createElement("h2");
    h2.textContent = "Algorithm guides could not be loaded";
    const p = document.createElement("p");
    p.textContent = message || "Please check your connection and try again.";
    const actions = document.createElement("div");
    actions.className = "algo-error-actions";
    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "action-btn";
    retryBtn.textContent = "Retry loading guides";
    retryBtn.addEventListener("click", onRetry);
    const backLink = document.createElement("a");
    backLink.className = "inline-reset-btn";
    backLink.href = "#/";
    backLink.textContent = "← Return to Problems";
    actions.appendChild(retryBtn);
    actions.appendChild(backLink);
    card.appendChild(h2);
    card.appendChild(p);
    card.appendChild(actions);
    wrap.appendChild(card);
    dom.mainContent.innerHTML = "";
    dom.mainContent.appendChild(wrap);
}

async function ensureAlgoReady(token, loadingText, onRetry) {
    if (state.algo.status === "ready") return true;
    if (state.algo.status === "failed") {
        renderErrorState(state.algo.error, onRetry);
        return false;
    }
    renderLoadingState(loadingText);
    try {
        await loadAlgoManifest();
        renderAlgoSidebarTree();
        return token === state.renderToken;
    } catch (err) {
        renderAlgoSidebarTree();
        if (token === state.renderToken) {
            renderErrorState(err instanceof Error ? err.message : String(err), onRetry);
        }
        return false;
    }
}

function escapeMermaidLabel(label) {
    return String(label)
        .replace(/\\/g, " ")
        .replace(/"/g, "'")
        .replace(/[<>{}[\]|]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function buildFamilyMapContainer(familyId, famNodes, nodesBySlug) {
    const box = document.createElement("div");
    box.className = "algo-dag-wrap";

    const idMap = new Map();
    const sorted = [...famNodes].sort((a, b) => a.slug.localeCompare(b.slug));
    const famSlugSet = new Set(sorted.map((n) => n.slug));
    const lines = ["flowchart TD"];
    const edges = [];

    sorted.forEach((node, idx) => {
        const nid = `n${idx}`;
        idMap.set(node.slug, nid);
        const labelText = node.authored ? node.title : `○ ${node.title}`;
        lines.push(`    ${nid}["${escapeMermaidLabel(labelText)}"]`);
        lines.push(node.authored ? `    style ${nid} stroke-width:2px` : `    style ${nid} stroke-dasharray: 4 3`);
    });

    let crossIdx = 0;
    const crossIdMap = new Map();
    for (const node of sorted) {
        for (const pSlug of node.parents || []) {
            let pId = idMap.get(pSlug);
            if (!pId && !famSlugSet.has(pSlug)) {
                if (!crossIdMap.has(pSlug)) {
                    const pNode = nodesBySlug.get(pSlug);
                    const cid = `x${crossIdx++}`;
                    crossIdMap.set(pSlug, cid);
                    lines.push(`    ${cid}["${escapeMermaidLabel(`${pNode ? pNode.title : pSlug} (other family)`)}"]`);
                    lines.push(`    style ${cid} stroke-dasharray: 5 5`);
                }
                pId = crossIdMap.get(pSlug);
            }
            if (pId) {
                lines.push(`    ${pId} --> ${idMap.get(node.slug)}`);
                edges.push([pSlug, node.slug]);
            }
        }
    }

    const mermaidHost = document.createElement("div");
    mermaidHost.className = "algo-dag-chart";
    mermaidHost.textContent = "Loading diagram…";
    box.appendChild(mermaidHost);

    // Accessible keyboard-navigable concept links + textual edge-list fallback (always present).
    const linksSection = document.createElement("div");
    linksSection.className = "algo-dag-links";
    const linksTitle = document.createElement("div");
    linksTitle.className = "algo-dag-links-title";
    linksTitle.textContent = "Concepts in this map (keyboard-accessible links):";
    linksSection.appendChild(linksTitle);
    const chipRow = document.createElement("div");
    chipRow.className = "algo-chip-row";
    for (const node of sorted) {
        const a = document.createElement("a");
        a.className = "badge badge-tag";
        a.href = `#/algo/${node.slug}`;
        const sym = document.createElement("span");
        sym.setAttribute("aria-hidden", "true");
        sym.textContent = node.authored ? "● " : "○ ";
        a.appendChild(sym);
        a.appendChild(document.createTextNode(node.title));
        const sr = document.createElement("span");
        sr.className = "sr-only";
        sr.textContent = node.authored ? " (written guide)" : " (coming soon)";
        a.appendChild(sr);
        chipRow.appendChild(a);
    }
    linksSection.appendChild(chipRow);

    const edgeNote = document.createElement("p");
    edgeNote.className = "algo-dag-edges-text";
    edgeNote.textContent =
        edges.length > 0
            ? `Hierarchy edges: ${edges.map(([p, c]) => `${nodesBySlug.get(p)?.title || p} → ${nodesBySlug.get(c)?.title || c}`).join("; ")}.`
            : "All concepts in this shelf are top-level roots with no parent specialization edges.";
    linksSection.appendChild(edgeNote);
    box.appendChild(linksSection);

    const source = lines.join("\n");
    renderMermaidInto(mermaidHost, source, `algo-map-${familyId}`).catch(() => {
        delete mermaidHost.dataset.mermaidSource;
        if (mermaidHost.isConnected) {
            mermaidHost.className = "algo-dag-fallback";
            mermaidHost.textContent = "Diagram preview unavailable offline. Use the accessible concept links and edge list below.";
        }
    });

    return box;
}

function renderHubTreeNode(entry, depth, nodesBySlug, problems) {
    const li = document.createElement("div");
    li.className = `algo-tree-node${depth > 0 ? " is-nested" : ""}`;

    const card = document.createElement("a");
    card.className = `algo-node-card${entry.node.authored ? " is-authored" : " is-pending"}${entry.contextOnly ? " is-context" : ""}`;
    card.href = `#/algo/${entry.node.slug}`;

    const top = document.createElement("div");
    top.className = "algo-node-top";
    const titleWrap = document.createElement("div");
    titleWrap.className = "algo-node-title-wrap";
    const dot = document.createElement("span");
    dot.className = `algo-status-dot ${entry.node.authored ? "is-authored" : "is-pending"}`;
    dot.setAttribute("aria-hidden", "true");
    titleWrap.appendChild(dot);

    const title = document.createElement("span");
    title.className = "algo-node-title";
    title.textContent = entry.node.title;
    titleWrap.appendChild(title);
    top.appendChild(titleWrap);

    const badges = document.createElement("div");
    badges.className = "algo-node-badges";
    badges.appendChild(levelBadge(entry.node.level));
    badges.appendChild(statusBadge(entry.node.authored, entry.node.readingMinutes));
    if (problems) {
        const solvedCnt = countSolvedProblemsForNode(entry.node, problems);
        if (solvedCnt > 0) {
            const cntBadge = document.createElement("span");
            cntBadge.className = "badge algo-prob-count";
            cntBadge.textContent = `${solvedCnt} ${solvedCnt === 1 ? "problem" : "problems"}`;
            badges.appendChild(cntBadge);
        }
    }
    top.appendChild(badges);
    card.appendChild(top);

    const summary = document.createElement("p");
    summary.className = "algo-node-summary";
    summary.textContent = entry.node.summary;
    card.appendChild(summary);

    const metaNotes = [];
    for (const ep of entry.extraParents) {
        metaNotes.push(`also under ${ep.title}`);
    }
    for (const cp of entry.crossParents) {
        metaNotes.push(`subtopic of ${cp.title}`);
    }
    if (entry.node.appliesTo?.length > 0) {
        const names = entry.node.appliesTo.map((s) => nodesBySlug.get(s)?.title || s).join(", ");
        metaNotes.push(`applies to: ${names}`);
    }
    if (entry.node.learnFirst?.length > 0) {
        const names = entry.node.learnFirst.map((s) => nodesBySlug.get(s)?.title || s).join(", ");
        metaNotes.push(`learn first: ${names}`);
    }
    if (entry.node.aliases?.length > 0) {
        metaNotes.push(`also known as: ${entry.node.aliases.join(", ")}`);
    }
    if (metaNotes.length > 0) {
        const noteEl = document.createElement("div");
        noteEl.className = "algo-node-meta";
        noteEl.textContent = metaNotes.join(" · ");
        card.appendChild(noteEl);
    }

    li.appendChild(card);

    if (entry.children.length > 0) {
        const kids = document.createElement("div");
        kids.className = "algo-tree-children";
        for (const child of entry.children) {
            kids.appendChild(renderHubTreeNode(child, depth + 1, nodesBySlug, problems));
        }
        li.appendChild(kids);
    }
    return li;
}

export async function renderAlgoHub() {
    const token = ++state.renderToken;
    state.activeId = null;
    state.algo.activeSlug = null;
    updateActiveSidebarItem(null);
    updateActiveAlgoSidebarItem(null);
    setFooterVisible(true);
    document.title = "Algorithm Guide — LeetCode Practice";

    const ok = await ensureAlgoReady(token, "Loading algorithm guide…", async () => {
        try {
            await loadAlgoManifest({ retry: true });
        } catch {
            // handled below only if this route is still active
        }
        renderAlgoSidebarTree();
        if (token === state.renderToken) {
            renderAlgoHub();
        }
    });
    if (!ok || token !== state.renderToken) return;

    const { counts } = state.algo.manifest;
    const nodesBySlug = state.algo.nodesBySlug;
    const problems = state.manifest?.problems || null;

    const wrap = document.createElement("div");
    wrap.className = "main-inner";

    const hero = document.createElement("section");
    hero.className = "hero-card algo-hero";
    hero.innerHTML = `
        <div class="hero-atelier-bg" aria-hidden="true"></div>
        <div class="hero-content">
            <h1>Algorithm Guide</h1>
            <p class="hero-motto"></p>
        </div>
    `;
    const mottoEl = hero.querySelector(".hero-motto");
    if (mottoEl) mottoEl.textContent = getDailyHeroMotto();
    wrap.appendChild(hero);

    // Main hierarchy section
    const mainCard = document.createElement("section");
    mainCard.className = "section-card";

    const statusLine = document.createElement("div");
    statusLine.className = "algo-hub-status";
    const shelvesHost = document.createElement("div");
    shelvesHost.className = "family-list";

    const refreshShelves = () => {
        shelvesHost.innerHTML = "";
        let totalMatched = 0;
        let shelvesRendered = 0;
        const detailsList = [];

        for (const fam of ALGORITHM_FAMILIES) {
            const { roots, matchCount, totalInFamily } = buildFamilyTree(fam.id, state.algo, { applyFilters: true });
            if (roots.length === 0) continue;
            totalMatched += matchCount;
            shelvesRendered += 1;

            const details = document.createElement("details");
            details.className = "family-group algo-family-shelf";
            details.open = true;
            detailsList.push(details);

            const summary = document.createElement("summary");
            summary.className = "family-group-summary";
            const label = document.createElement("span");
            label.className = "family-group-label";
            label.textContent = fam.label;
            const rightMeta = document.createElement("span");
            rightMeta.className = "family-group-count";
            rightMeta.textContent = `${matchCount} of ${totalInFamily} shown`;
            summary.appendChild(label);
            summary.appendChild(rightMeta);
            details.appendChild(summary);

            const body = document.createElement("div");
            body.className = "family-group-body";

            const shelfBar = document.createElement("div");
            shelfBar.className = "algo-shelf-bar";
            const mapOpen = state.algo.mapOpenFamilies.has(fam.id);
            const mapBtn = document.createElement("button");
            mapBtn.type = "button";
            mapBtn.className = `inline-reset-btn algo-map-toggle${mapOpen ? " is-active" : ""}`;
            mapBtn.setAttribute("aria-pressed", String(mapOpen));
            mapBtn.textContent = mapOpen ? "Hide Hierarchy Map" : "View Hierarchy Map";
            const treeWrap = document.createElement("div");
            treeWrap.className = "algo-tree";
            const mapSlot = document.createElement("div");

            const mountMapIfOpen = () => {
                mapSlot.innerHTML = "";
                if (state.algo.mapOpenFamilies.has(fam.id)) {
                    const famNodes = state.algo.manifest.nodes.filter((n) => n.family === fam.id);
                    mapSlot.appendChild(buildFamilyMapContainer(fam.id, famNodes, nodesBySlug));
                }
            };
            mapBtn.addEventListener("click", () => {
                if (state.algo.mapOpenFamilies.has(fam.id)) {
                    state.algo.mapOpenFamilies.delete(fam.id);
                    mapBtn.classList.remove("is-active");
                    mapBtn.setAttribute("aria-pressed", "false");
                    mapBtn.textContent = "View Hierarchy Map";
                } else {
                    state.algo.mapOpenFamilies.add(fam.id);
                    mapBtn.classList.add("is-active");
                    mapBtn.setAttribute("aria-pressed", "true");
                    mapBtn.textContent = "Hide Hierarchy Map";
                }
                mountMapIfOpen();
            });
            shelfBar.appendChild(mapBtn);
            body.appendChild(shelfBar);
            body.appendChild(mapSlot);
            mountMapIfOpen();

            for (const root of roots) {
                treeWrap.appendChild(renderHubTreeNode(root, 0, nodesBySlug, problems));
            }
            body.appendChild(treeWrap);
            details.appendChild(body);
            shelvesHost.appendChild(details);
        }

        statusLine.innerHTML = "";
        const countSpan = document.createElement("span");
        countSpan.className = "result-count";
        countSpan.textContent = `Showing ${totalMatched} of ${counts.canonical} concepts across ${shelvesRendered} ${shelvesRendered === 1 ? "family" : "families"}`;
        statusLine.appendChild(countSpan);

        if (detailsList.length > 1) {
            const btns = document.createElement("div");
            btns.className = "family-actions";
            const exp = document.createElement("button");
            exp.type = "button";
            exp.className = "inline-reset-btn";
            exp.textContent = "Expand all";
            exp.addEventListener("click", () => detailsList.forEach((d) => { d.open = true; }));
            const col = document.createElement("button");
            col.type = "button";
            col.className = "inline-reset-btn";
            col.textContent = "Collapse all";
            col.addEventListener("click", () => detailsList.forEach((d) => { d.open = false; }));
            btns.appendChild(exp);
            btns.appendChild(col);
            statusLine.appendChild(btns);
        }

        if (totalMatched === 0) {
            const empty = document.createElement("div");
            empty.className = "demo-empty-state";
            const p = document.createElement("p");
            p.textContent = state.algo.filters.writtenOnly
                ? "No written guides match your filter. Try toggling off 'Showing written only' to browse all 170 concepts."
                : "No concepts match your current search or level filter.";
            empty.appendChild(p);
            const resetBtn = document.createElement("button");
            resetBtn.type = "button";
            resetBtn.className = "action-btn";
            resetBtn.textContent = "Show all concepts";
            resetBtn.addEventListener("click", () => {
                state.algo.filters.query = "";
                state.algo.filters.level = "all";
                state.algo.filters.writtenOnly = false;
                syncAlgoSidebarControls();
                renderAlgoSidebarTree();
                refreshShelves();
            });
            empty.appendChild(resetBtn);
            shelvesHost.appendChild(empty);
        }
    };

    mainCard.appendChild(statusLine);
    mainCard.appendChild(shelvesHost);
    wrap.appendChild(mainCard);

    dom.mainContent.innerHTML = "";
    dom.mainContent.appendChild(wrap);
    (dom.mainPane || dom.mainContent).scrollTop = 0;
    refreshShelves();
}

function buildRelationRow(label, slugs, nodesBySlug) {
    if (!Array.isArray(slugs) || slugs.length === 0) return null;
    const row = document.createElement("div");
    row.className = "algo-rel-row";
    const lbl = document.createElement("span");
    lbl.className = "algo-rel-label";
    lbl.textContent = label;
    row.appendChild(lbl);
    const chips = document.createElement("div");
    chips.className = "algo-chip-row";
    for (const s of slugs) {
        const target = nodesBySlug.get(s);
        if (!target) continue;
        const a = document.createElement("a");
        a.className = `topic-chip${target.authored ? " is-authored-chip" : " is-pending-chip"}`;
        a.href = `#/algo/${target.slug}`;
        const dot = document.createElement("span");
        dot.className = `algo-status-dot ${target.authored ? "is-authored" : "is-pending"}`;
        dot.setAttribute("aria-hidden", "true");
        a.appendChild(dot);
        const statusSr = document.createElement("span");
        statusSr.className = "sr-only";
        statusSr.textContent = target.authored ? " (written guide)" : " (coming soon)";
        a.appendChild(statusSr);
        const name = document.createElement("span");
        name.className = "topic-chip-name";
        name.textContent = target.title;
        a.appendChild(name);
        chips.appendChild(a);
    }
    row.appendChild(chips);
    return row;
}

function enhanceDetailsInlineMarkdown(root) {
    root.querySelectorAll("details").forEach((details) => {
        const walker = document.createTreeWalker(details, NodeFilter.SHOW_TEXT, {
            acceptNode: (node) => {
                const parent = node.parentElement;
                if (!parent || parent.closest(".katex, .md-math, code, pre")) {
                    return NodeFilter.FILTER_REJECT;
                }
                const val = node.nodeValue || "";
                return val.includes("`") || val.includes("**")
                    ? NodeFilter.FILTER_ACCEPT
                    : NodeFilter.FILTER_SKIP;
            },
        });
        const targets = [];
        let n;
        while ((n = walker.nextNode())) targets.push(n);

        for (const textNode of targets) {
            const raw = textNode.nodeValue || "";
            const frag = document.createDocumentFragment();
            const tokenRe = /`([^`]+)`|\*\*([^*]+)\*\*/g;
            let last = 0;
            let m;
            while ((m = tokenRe.exec(raw)) !== null) {
                if (m.index > last) {
                    frag.appendChild(document.createTextNode(raw.slice(last, m.index)));
                }
                if (m[1] !== undefined) {
                    const code = document.createElement("code");
                    code.textContent = m[1];
                    frag.appendChild(code);
                } else if (m[2] !== undefined) {
                    const strong = document.createElement("strong");
                    strong.textContent = m[2];
                    frag.appendChild(strong);
                }
                last = m.index + m[0].length;
            }
            if (last < raw.length) {
                frag.appendChild(document.createTextNode(raw.slice(last)));
            }
            textNode.replaceWith(frag);
        }
    });
}

function wrapAlgoSections(parsedContainer) {
    const article = document.createElement("article");
    article.className = "algo-article";
    const children = Array.from(parsedContainer.children);
    let currentCard = null;
    let currentBody = null;

    const flush = () => {
        if (currentCard) {
            article.appendChild(currentCard);
            currentCard = null;
            currentBody = null;
        }
    };

    for (const el of children) {
        if (el.tagName === "H2") {
            flush();
            currentCard = document.createElement("section");
            currentCard.className = "problem-card algo-section-card";
            const h2 = document.createElement("h2");
            h2.className = "algo-section-heading";
            h2.textContent = el.textContent || "";
            currentBody = document.createElement("div");
            currentBody.className = "markdown-body";
            currentCard.appendChild(h2);
            currentCard.appendChild(currentBody);
        } else {
            if (!currentCard) {
                currentCard = document.createElement("section");
                currentCard.className = "problem-card algo-section-card";
                currentBody = document.createElement("div");
                currentBody.className = "markdown-body";
                currentCard.appendChild(currentBody);
            }
            currentBody.appendChild(el);
        }
    }
    flush();
    return article;
}

export async function renderAlgoDetail(rawSlug) {
    const token = ++state.renderToken;
    state.activeId = null;
    updateActiveSidebarItem(null);
    setFooterVisible(true);

    const ok = await ensureAlgoReady(token, "Loading algorithm guide…", async () => {
        try {
            await loadAlgoManifest({ retry: true });
        } catch {
            // handled below only if this route is still active
        }
        renderAlgoSidebarTree();
        if (token === state.renderToken) {
            renderAlgoDetail(rawSlug);
        }
    });
    if (!ok || token !== state.renderToken) return;

    const canonicalSlug = resolveCanonicalSlug(rawSlug);
    if (!canonicalSlug) {
        state.algo.activeSlug = null;
        updateActiveAlgoSidebarItem(null);
        dom.mainContent.innerHTML = `<div class="main-inner"><div class="error-card"><h2>Concept “${escapeHtml(rawSlug)}” not found</h2><p><a href="#/algo">Browse all algorithm concepts →</a></p></div></div>`;
        return;
    }

    const aliasedFrom = rawSlug !== canonicalSlug ? rawSlug : null;
    if (aliasedFrom) {
        window.history.replaceState(null, "", `#/algo/${canonicalSlug}`);
    }

    const node = state.algo.nodesBySlug.get(canonicalSlug);
    state.algo.activeSlug = canonicalSlug;
    updateActiveAlgoSidebarItem(canonicalSlug);
    document.title = `${node.title} — Algorithm Guide`;

    const fam = ALGORITHM_FAMILIES.find((f) => f.id === node.family);
    const wrap = document.createElement("div");
    wrap.className = "main-inner";

    const crumb = document.createElement("nav");
    crumb.className = "algo-breadcrumb";
    crumb.setAttribute("aria-label", "Breadcrumb");
    crumb.innerHTML = `<a href="#/algo">Algorithm Guide</a> <span aria-hidden="true">/</span> <span>${escapeHtml(fam?.label || node.family)}</span> <span aria-hidden="true">/</span> <span>${escapeHtml(node.title)}</span>`;
    wrap.appendChild(crumb);

    if (aliasedFrom) {
        const notice = document.createElement("div");
        notice.className = "algo-alias-notice";
        notice.textContent = `Showing canonical guide for “${aliasedFrom}” → ${node.title}.`;
        wrap.appendChild(notice);
    }

    const headerCard = document.createElement("section");
    headerCard.className = "section-card algo-detail-header";
    const h1 = document.createElement("h1");
    h1.textContent = node.title;
    headerCard.appendChild(h1);

    const meta = document.createElement("div");
    meta.className = "problem-meta";
    meta.appendChild(levelBadge(node.level));
    const famBadge = document.createElement("span");
    famBadge.className = "badge badge-tag";
    famBadge.textContent = fam?.label || node.family;
    meta.appendChild(famBadge);
    meta.appendChild(statusBadge(node.authored, node.readingMinutes));
    if (node.aliases?.length > 0) {
        const al = document.createElement("span");
        al.className = "badge badge-tag";
        al.textContent = `Also known as: ${node.aliases.map((a) => a.replace(/-/g, " ")).join(", ")}`;
        meta.appendChild(al);
    }
    headerCard.appendChild(meta);

    const summaryP = document.createElement("p");
    summaryP.className = "algo-detail-summary";
    summaryP.textContent = node.summary;
    headerCard.appendChild(summaryP);

    const relGrid = document.createElement("div");
    relGrid.className = "algo-relations-grid";
    for (const row of [
        buildRelationRow("Broader:", node.parents, state.algo.nodesBySlug),
        buildRelationRow("Subtopics:", node.children, state.algo.nodesBySlug),
        buildRelationRow("Applies to:", node.appliesTo, state.algo.nodesBySlug),
        buildRelationRow("Learn first:", node.learnFirst, state.algo.nodesBySlug),
        buildRelationRow("Related:", node.related, state.algo.nodesBySlug),
    ]) {
        if (row) relGrid.appendChild(row);
    }
    if (relGrid.childElementCount > 0) {
        headerCard.appendChild(relGrid);
    }
    wrap.appendChild(headerCard);

    const bodySlot = document.createElement("div");
    if (node.authored) {
        bodySlot.innerHTML = `<div class="loading-box" role="status">Loading explanation…</div>`;
    } else {
        const pendingCard = document.createElement("section");
        pendingCard.className = "section-card algo-coming-soon";
        const ph = document.createElement("h2");
        ph.textContent = "Explanation Coming Soon";
        const pp = document.createElement("p");
        pp.textContent =
            "This concept is already mapped into the hierarchy so you can see how it connects to broader topics, prerequisites, and related concepts. The full standalone beginner guide has not been written yet.";
        pendingCard.appendChild(ph);
        pendingCard.appendChild(pp);
        if (node.learnFirst?.length > 0 || node.parents?.length > 0) {
            const tip = document.createElement("p");
            tip.className = "algo-coming-tip";
            tip.textContent = "Tip: start with the Broader or Learn first links above while this guide is on the writing queue.";
            pendingCard.appendChild(tip);
        }
        bodySlot.appendChild(pendingCard);
    }
    wrap.appendChild(bodySlot);

    if (node.authored && hasExercises(canonicalSlug)) {
        const practiceCard = document.createElement("section");
        practiceCard.className = "section-card algo-practice-cta";
        practiceCard.setAttribute("aria-label", "Practice exercises");
        const ph = document.createElement("h2");
        ph.textContent = "Practice Exercises";
        const psub = document.createElement("p");
        psub.className = "algo-section-sub";
        psub.textContent = "Generate fresh random exercises for this topic with worked answers hidden by default.";
        const link = document.createElement("a");
        link.className = "action-btn algo-practice-link";
        link.href = `#/algo/${canonicalSlug}/exercises`;
        link.textContent = "Open dynamic exercises →";
        practiceCard.appendChild(ph);
        practiceCard.appendChild(psub);
        practiceCard.appendChild(link);
        wrap.appendChild(practiceCard);
    }

    // Related Problems section strictly outside the explanatory <article>.
    if (state.manifest?.problems) {
        const matched = getRelatedProblemsForNode(node, state.manifest.problems);
        if (matched.length > 0) {
            const relSec = document.createElement("section");
            relSec.className = "section-card related-section algo-related-section";
            relSec.setAttribute("aria-label", "Related problems");
            const rh = document.createElement("h2");
            rh.textContent = `Related Problems (${matched.length.toLocaleString()})`;
            const rsub = document.createElement("p");
            rsub.className = "algo-section-sub";
            rsub.textContent =
                "The explanation above is general and independent of any problem set. Practice below starts with Easy and visualized problems.";
            const grid = document.createElement("div");
            grid.className = "demo-grid";
            for (const p of matched.slice(0, 12)) {
                grid.appendChild(createDemoLinkCard(p, { showVizDot: true }));
            }
            const browseBtn = document.createElement("button");
            browseBtn.type = "button";
            browseBtn.className = "action-btn algo-browse-btn";
            browseBtn.textContent = `Browse all ${matched.length.toLocaleString()} problems tagged ${node.title} →`;
            browseBtn.addEventListener("click", () => {
                browseConceptProblems(node.tags, node.title);
            });
            relSec.appendChild(rh);
            relSec.appendChild(rsub);
            relSec.appendChild(grid);
            relSec.appendChild(browseBtn);
            wrap.appendChild(relSec);
        }
    }

    dom.mainContent.innerHTML = "";
    dom.mainContent.appendChild(wrap);
    (dom.mainPane || dom.mainContent).scrollTop = 0;

    if (!node.authored) return;

    try {
        const resp = await fetch(`${node.path}?v=${node.hash}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} while loading ${node.path}`);
        const mdText = await resp.text();
        if (token !== state.renderToken) return;

        const parsed = renderMarkdownWithMath(mdText, "algorithms");
        enhanceDetailsInlineMarkdown(parsed);
        parsed.querySelectorAll("table").forEach((tbl) => {
            if (tbl.parentElement?.classList.contains("table-wrap")) return;
            const wrapEl = document.createElement("div");
            wrapEl.className = "table-wrap";
            tbl.replaceWith(wrapEl);
            wrapEl.appendChild(tbl);
        });
        const articleEl = wrapAlgoSections(parsed);
        bodySlot.innerHTML = "";
        bodySlot.appendChild(articleEl);
        await enhanceCodeAndDiagrams(articleEl);
    } catch (err) {
        if (token !== state.renderToken) return;
        const msg = escapeHtml(err instanceof Error ? err.message : String(err));
        bodySlot.innerHTML = `<div class="error-card"><h2>Could not load guide content</h2><p>${msg}</p><p><a href="#/algo">← Back to Algorithm Guide</a></p></div>`;
    }
}
