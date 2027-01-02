/**
 * Dedicated dynamic parametric exercises page (#/algo/<slug>/exercises).
 * Isolated from algo_view.js guide rendering, respects state.renderToken,
 * offers optional non-gating answer checking, and keeps every worked solution
 * collapsed inside a native <details> disclosure that resets closed on regeneration.
 */

import { loadAlgoManifest, resolveCanonicalSlug } from "./algo_manifest.js?v=dd24fa95d6";
import { renderAlgoSidebarTree, updateActiveAlgoSidebarItem } from "./algo_sidebar.js?v=64f9e71252";
import {
    assertValidInstance,
    extractPlainText,
    renderStructuredBlocks,
    shuffle,
} from "./exercises/helpers.js?v=65012c739a";
import { hasExercises, loadExercises } from "./exercises/registry.js?v=11c0c8f0ef";
import { ALGORITHM_FAMILIES } from "./families.js?v=45809f20bb";
import { updateActiveSidebarItem } from "./sidebar.js?v=f376fd8e42";
import { dom, escapeHtml, setFooterVisible, state } from "./state.js?v=26c2e1187b";

const SET_SIZES = [3, 5];
const DEFAULT_SET_SIZE = 3;
const MAX_UNIQUE_ATTEMPTS = 12;

function renderLoading(message) {
    dom.mainContent.innerHTML = `<div class="main-inner"><div class="loading-box" role="status">${escapeHtml(message)}</div></div>`;
}

function renderError(title, message, backHref, backLabel, onRetry = null) {
    const wrap = document.createElement("div");
    wrap.className = "main-inner";
    const card = document.createElement("div");
    card.className = "error-card";
    card.setAttribute("role", "alert");

    const h2 = document.createElement("h2");
    h2.textContent = title;
    const p = document.createElement("p");
    p.textContent = message;
    card.appendChild(h2);
    card.appendChild(p);

    const actions = document.createElement("div");
    actions.className = "algo-error-actions";
    if (typeof onRetry === "function") {
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "action-btn";
        retryBtn.textContent = "Retry";
        retryBtn.addEventListener("click", onRetry);
        actions.appendChild(retryBtn);
    }
    const back = document.createElement("a");
    back.className = "inline-reset-btn";
    back.href = backHref;
    back.textContent = backLabel;
    actions.appendChild(back);

    card.appendChild(actions);
    wrap.appendChild(card);
    dom.mainContent.innerHTML = "";
    dom.mainContent.appendChild(wrap);
}

async function ensureAlgoReady(token, onRetry) {
    if (state.algo.status === "ready") return true;
    if (state.algo.status === "failed") {
        renderError(
            "Algorithm guides could not be loaded",
            state.algo.error || "Please check your connection and try again.",
            "#/",
            "← Return to Problems",
            onRetry
        );
        return false;
    }
    renderLoading("Loading exercises…");
    try {
        await loadAlgoManifest();
        renderAlgoSidebarTree();
        return token === state.renderToken;
    } catch (err) {
        renderAlgoSidebarTree();
        if (token === state.renderToken) {
            renderError(
                "Algorithm guides could not be loaded",
                err instanceof Error ? err.message : String(err),
                "#/",
                "← Return to Problems",
                onRetry
            );
        }
        return false;
    }
}

function generateUniqueInstance(generator, avoidSigs, rng, slugLabel) {
    let firstValid = null;
    for (let attempt = 0; attempt < MAX_UNIQUE_ATTEMPTS; attempt += 1) {
        const inst = assertValidInstance(
            generator.generate(rng),
            `${slugLabel}/${generator.id}`
        );
        const sig = `${generator.id}::${extractPlainText(inst.promptBlocks)}`;
        if (!avoidSigs.has(sig)) {
            return { inst, sig };
        }
        if (firstValid === null) {
            firstValid = { inst, sig };
        }
    }
    return firstValid;
}

function buildGeneratorOrder(generators, count, rng) {
    const order = [];
    while (order.length < count) {
        const round = shuffle(rng, generators);
        for (const gen of round) {
            if (order.length < count) order.push(gen);
        }
    }
    return order;
}

function populateExerciseCard(card, index, generator, inst, onRegenerate) {
    card.innerHTML = "";

    const head = document.createElement("div");
    head.className = "algo-exercise-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "algo-exercise-title-wrap";
    const numBadge = document.createElement("span");
    numBadge.className = "badge algo-exercise-num";
    numBadge.textContent = `Exercise ${index + 1}`;
    const labelEl = document.createElement("span");
    labelEl.className = "algo-exercise-label";
    labelEl.textContent = generator.label;
    titleWrap.appendChild(numBadge);
    titleWrap.appendChild(labelEl);

    const regenBtn = document.createElement("button");
    regenBtn.type = "button";
    regenBtn.className = "inline-reset-btn algo-exercise-regen";
    regenBtn.textContent = "New instance";
    regenBtn.addEventListener("click", onRegenerate);

    head.appendChild(titleWrap);
    head.appendChild(regenBtn);
    card.appendChild(head);

    const promptWrap = document.createElement("div");
    promptWrap.className = "algo-exercise-prompt";
    promptWrap.appendChild(renderStructuredBlocks(inst.promptBlocks));
    card.appendChild(promptWrap);

    if (inst.input && typeof inst.input.check === "function") {
        const form = document.createElement("form");
        form.className = "algo-exercise-check-row";
        form.noValidate = true;

        const inputId = `algo-ex-input-${index}-${Math.random().toString(36).slice(2, 7)}`;
        const srLabel = document.createElement("label");
        srLabel.className = "sr-only";
        srLabel.htmlFor = inputId;
        srLabel.textContent = `Your answer for exercise ${index + 1} (${generator.label})`;
        form.appendChild(srLabel);

        const inputEl = document.createElement("input");
        inputEl.id = inputId;
        inputEl.type = "text";
        inputEl.className = "algo-exercise-input";
        inputEl.autocomplete = "off";
        inputEl.spellcheck = false;
        inputEl.placeholder = inst.input.placeholder || "Optional: enter your answer";
        form.appendChild(inputEl);

        const checkBtn = document.createElement("button");
        checkBtn.type = "submit";
        checkBtn.className = "action-btn algo-exercise-check-btn";
        checkBtn.textContent = "Check";
        form.appendChild(checkBtn);

        if (inst.input.hint) {
            const hint = document.createElement("span");
            hint.className = "algo-exercise-hint";
            hint.textContent = inst.input.hint;
            form.appendChild(hint);
        }

        const feedback = document.createElement("div");
        feedback.className = "algo-exercise-feedback hidden";
        feedback.setAttribute("aria-live", "polite");

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            let result;
            try {
                result = inst.input.check(inputEl.value);
            } catch (err) {
                result = {
                    status: "invalid",
                    message: err instanceof Error ? err.message : "Could not evaluate answer.",
                };
            }
            const status =
                result?.status === "correct" || result?.status === "incorrect"
                    ? result.status
                    : "invalid";
            feedback.className = `algo-exercise-feedback is-${status}`;
            feedback.textContent = result?.message || "";
        });

        card.appendChild(form);
        card.appendChild(feedback);
    }

    const details = document.createElement("details");
    details.className = "algo-exercise-answer";
    details.open = false;

    const summary = document.createElement("summary");
    summary.textContent = "Show answer & worked steps";
    details.appendChild(summary);

    const body = document.createElement("div");
    body.className = "algo-exercise-answer-body";
    const ansLine = document.createElement("p");
    ansLine.className = "algo-exercise-answer-summary";
    const strong = document.createElement("strong");
    strong.textContent = "Answer: ";
    ansLine.appendChild(strong);
    ansLine.appendChild(document.createTextNode(inst.answerSummary));
    body.appendChild(ansLine);
    body.appendChild(renderStructuredBlocks(inst.explanationBlocks));
    details.appendChild(body);

    card.appendChild(details);
}

export async function renderAlgoExercises(rawSlug) {
    const token = ++state.renderToken;
    state.activeId = null;
    updateActiveSidebarItem(null);
    setFooterVisible(true);

    const retry = async () => {
        try {
            await loadAlgoManifest({ retry: true });
        } catch {
            // error state preserved below if still active
        }
        renderAlgoSidebarTree();
        if (token === state.renderToken) {
            renderAlgoExercises(rawSlug);
        }
    };

    const ok = await ensureAlgoReady(token, retry);
    if (!ok || token !== state.renderToken) return;

    const canonicalSlug = resolveCanonicalSlug(rawSlug);
    if (!canonicalSlug) {
        state.algo.activeSlug = null;
        updateActiveAlgoSidebarItem(null);
        renderError(
            `Concept “${rawSlug}” not found`,
            "We could not find an algorithm guide matching that URL.",
            "#/algo",
            "← Browse all algorithm concepts"
        );
        return;
    }

    if (rawSlug !== canonicalSlug) {
        window.history.replaceState(null, "", `#/algo/${canonicalSlug}/exercises`);
    }

    const node = state.algo.nodesBySlug.get(canonicalSlug);
    state.algo.activeSlug = canonicalSlug;
    updateActiveAlgoSidebarItem(canonicalSlug);
    document.title = `${node.title} Exercises — Algorithm Guide`;

    const fam = ALGORITHM_FAMILIES.find((f) => f.id === node.family);
    const guideHref = `#/algo/${canonicalSlug}`;

    if (!hasExercises(canonicalSlug)) {
        const wrap = document.createElement("div");
        wrap.className = "main-inner";

        const crumb = document.createElement("nav");
        crumb.className = "algo-breadcrumb";
        crumb.setAttribute("aria-label", "Breadcrumb");
        crumb.innerHTML = `<a href="#/algo">Algorithm Guide</a> <span aria-hidden="true">/</span> <span>${escapeHtml(fam?.label || node.family)}</span> <span aria-hidden="true">/</span> <a href="${escapeHtml(guideHref)}">${escapeHtml(node.title)}</a> <span aria-hidden="true">/</span> <span>Exercises</span>`;
        wrap.appendChild(crumb);

        const card = document.createElement("section");
        card.className = "section-card algo-coming-soon";
        const h1 = document.createElement("h1");
        h1.textContent = `${node.title} — Exercises`;
        const p = document.createElement("p");
        p.textContent = "No dynamic parametric exercise generator has been added for this guide yet.";
        const back = document.createElement("a");
        back.className = "action-btn";
        back.href = guideHref;
        back.textContent = `← Back to ${node.title} guide`;
        card.appendChild(h1);
        card.appendChild(p);
        card.appendChild(back);
        wrap.appendChild(card);

        dom.mainContent.innerHTML = "";
        dom.mainContent.appendChild(wrap);
        (dom.mainPane || dom.mainContent).scrollTop = 0;
        return;
    }

    renderLoading(`Loading ${node.title} exercises…`);

    let spec;
    try {
        spec = await loadExercises(canonicalSlug);
    } catch (err) {
        if (token !== state.renderToken) return;
        renderError(
            "Could not load dynamic exercises",
            err instanceof Error ? err.message : String(err),
            guideHref,
            `← Back to ${node.title} guide`,
            () => renderAlgoExercises(canonicalSlug)
        );
        return;
    }
    if (token !== state.renderToken) return;

    const wrap = document.createElement("div");
    wrap.className = "main-inner";

    const crumb = document.createElement("nav");
    crumb.className = "algo-breadcrumb";
    crumb.setAttribute("aria-label", "Breadcrumb");
    crumb.innerHTML = `<a href="#/algo">Algorithm Guide</a> <span aria-hidden="true">/</span> <span>${escapeHtml(fam?.label || node.family)}</span> <span aria-hidden="true">/</span> <a href="${escapeHtml(guideHref)}">${escapeHtml(node.title)}</a> <span aria-hidden="true">/</span> <span>Exercises</span>`;
    wrap.appendChild(crumb);

    const headerCard = document.createElement("section");
    headerCard.className = "section-card algo-exercises-header";

    const h1 = document.createElement("h1");
    h1.textContent = `${node.title} — Practice Exercises`;
    headerCard.appendChild(h1);

    const sub = document.createElement("p");
    sub.className = "algo-exercises-sub";
    sub.textContent =
        "Each exercise is generated fresh on demand. Answer checking is optional; reveal any worked solution whenever you want.";
    headerCard.appendChild(sub);

    const toolbar = document.createElement("div");
    toolbar.className = "algo-exercises-toolbar";

    const backLink = document.createElement("a");
    backLink.className = "inline-reset-btn";
    backLink.href = guideHref;
    backLink.textContent = `← Back to ${node.title} guide`;
    toolbar.appendChild(backLink);

    const controls = document.createElement("div");
    controls.className = "algo-exercises-controls";

    let setSize = DEFAULT_SET_SIZE;
    const sizeGroup = document.createElement("div");
    sizeGroup.className = "view-toggle";
    sizeGroup.setAttribute("role", "group");
    sizeGroup.setAttribute("aria-label", "Exercises per set");

    const sizeBtns = SET_SIZES.map((size) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `view-toggle-btn${size === setSize ? " is-active" : ""}`;
        btn.setAttribute("aria-pressed", String(size === setSize));
        btn.textContent = `${size}`;
        btn.addEventListener("click", () => {
            if (setSize === size) return;
            setSize = size;
            sizeBtns.forEach((b, idx) => {
                const active = SET_SIZES[idx] === setSize;
                b.classList.toggle("is-active", active);
                b.setAttribute("aria-pressed", String(active));
            });
            renderSet();
        });
        sizeGroup.appendChild(btn);
        return btn;
    });
    controls.appendChild(sizeGroup);

    const newSetBtn = document.createElement("button");
    newSetBtn.type = "button";
    newSetBtn.className = "action-btn";
    newSetBtn.textContent = "New random set";
    controls.appendChild(newSetBtn);

    toolbar.appendChild(controls);
    headerCard.appendChild(toolbar);
    wrap.appendChild(headerCard);

    const listHost = document.createElement("div");
    listHost.className = "algo-exercises-list";
    wrap.appendChild(listHost);

    const renderSet = () => {
        if (token !== state.renderToken) return;
        listHost.innerHTML = "";
        const usedSigs = new Set();
        const cardSigs = [];
        const chosenGenerators = buildGeneratorOrder(spec.generators, setSize, Math.random);

        try {
            chosenGenerators.forEach((generator, idx) => {
                const card = document.createElement("article");
                card.className = "section-card algo-exercise-card";

                const { inst, sig } = generateUniqueInstance(
                    generator,
                    usedSigs,
                    Math.random,
                    canonicalSlug
                );
                usedSigs.add(sig);
                cardSigs[idx] = sig;

                const regenerateOne = () => {
                    try {
                        const prevSig = cardSigs[idx];
                        const avoid = new Set(usedSigs);
                        const next = generateUniqueInstance(
                            generator,
                            avoid,
                            Math.random,
                            canonicalSlug
                        );
                        usedSigs.delete(prevSig);
                        usedSigs.add(next.sig);
                        cardSigs[idx] = next.sig;
                        populateExerciseCard(card, idx, generator, next.inst, regenerateOne);
                    } catch (err) {
                        const errNote = document.createElement("p");
                        errNote.className = "algo-exercise-feedback is-invalid";
                        errNote.textContent = `Could not generate a new instance: ${err instanceof Error ? err.message : String(err)}`;
                        card.appendChild(errNote);
                    }
                };

                populateExerciseCard(card, idx, generator, inst, regenerateOne);
                listHost.appendChild(card);
            });
        } catch (err) {
            listHost.innerHTML = "";
            const errCard = document.createElement("div");
            errCard.className = "error-card";
            errCard.setAttribute("role", "alert");
            const h2 = document.createElement("h2");
            h2.textContent = "Could not generate exercise set";
            const p = document.createElement("p");
            p.textContent = err instanceof Error ? err.message : String(err);
            errCard.appendChild(h2);
            errCard.appendChild(p);
            listHost.appendChild(errCard);
        }
    };

    newSetBtn.addEventListener("click", renderSet);

    dom.mainContent.innerHTML = "";
    dom.mainContent.appendChild(wrap);
    (dom.mainPane || dom.mainContent).scrollTop = 0;
    renderSet();
}
