/**
 * Individual problem detail view, related visualizations, and interactive demo mounting.
 */

import { loadDemo } from "../demos/registry.js?v=39dc143e16";
import { getFamiliesForTags } from "./families.js?v=45809f20bb";
import { setTagFilter } from "./filters.js?v=850283b526";
import { enhanceCodeAndDiagrams, renderMarkdownWithMath, splitProblemSections } from "./markdown.js?v=0316b4b63f";
import { createDemoLinkCard } from "./overview.js?v=50e328a68a";
import { mountPlayer } from "./player.js?v=7a7143a5cf";
import { updateActiveSidebarItem } from "./sidebar.js?v=4263e9ddbb";
import {
    destroyActivePlayers,
    diffBadgeClass,
    dom,
    encodePath,
    escapeHtml,
    setFooterVisible,
    state,
} from "./state.js?v=4bcbd31968";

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

export async function renderProblem(probId, initialPlayerState = null) {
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
