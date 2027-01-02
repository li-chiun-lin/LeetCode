/**
 * Application bootstrapper wiring theme, sidebar, filters, manifest loading,
 * fault-isolated algorithm guide loading, and hash routing.
 */

import { renderAlgoExercises } from "./algo_exercises_view.js?v=f61b573f28";
import { loadAlgoManifest } from "./algo_manifest.js?v=dd24fa95d6";
import { initAlgoSidebar, renderAlgoSidebarTree } from "./algo_sidebar.js?v=64f9e71252";
import { renderAlgoDetail, renderAlgoHub } from "./algo_view.js?v=4e357fc6c3";
import { applyFilters, initFilters, populateTagFilter, updateDemoFilterButton } from "./filters.js?v=4ed2c421da";
import { loadManifest } from "./manifest.js?v=b25eeb3cbd";
import { refreshOverviewTopicsIfActive, renderOverview, updateOverviewDemos } from "./overview.js?v=a2e94154cf";
import { refreshActiveProblemTags, renderProblem } from "./problem_view.js?v=bdc101452e";
import { initRouter, isAlgoHash, isProblemHash, parseRoute } from "./router.js?v=ed78b7a94f";
import { closeMobileSidebarIfOpen, initSidebarDrawer } from "./sidebar.js?v=f376fd8e42";
import {
    destroyActivePlayers,
    dom,
    setAppMode,
    setFooterVisible,
    state,
    updateTopbarPill,
} from "./state.js?v=26c2e1187b";
import { initTheme } from "./theme.js?v=093e14f885";

function showBootError(message) {
    const existing = dom.mainContent.querySelector(".boot-error-banner");
    if (existing) existing.remove();
    const banner = document.createElement("div");
    banner.className = "error-card boot-error-banner";
    banner.setAttribute("role", "alert");
    const heading = document.createElement("h2");
    heading.textContent = "Initialization failed";
    const detail = document.createElement("p");
    detail.textContent = message;
    banner.appendChild(heading);
    banner.appendChild(detail);

    const inner = dom.mainContent.querySelector(".main-inner");
    if (inner) {
        inner.prepend(banner);
    } else {
        dom.mainContent.prepend(banner);
    }
}

async function initAlgorithmsInBackground(routerStarted) {
    try {
        await loadAlgoManifest();
    } catch {
        // Fault-isolated: Problems mode remains fully functional.
    }
    renderAlgoSidebarTree();
    updateTopbarPill();

    const route = parseRoute(window.location.hash);
    if (route.type === "problem") {
        // Targeted tag-badge upgrade ONLY (never restarts players or resets scroll).
        refreshActiveProblemTags();
    } else if (route.type === "overview") {
        refreshOverviewTopicsIfActive();
    } else if (!routerStarted) {
        if (route.type === "algo-index") renderAlgoHub();
        else if (route.type === "algo-exercises") renderAlgoExercises(route.slug);
        else if (route.type === "algo") renderAlgoDetail(route.slug);
    }
}

async function boot() {
    initTheme();
    initSidebarDrawer();
    initFilters({ onChange: updateOverviewDemos });
    initAlgoSidebar({
        onFilterChange: () => {
            if (parseRoute(window.location.hash).type === "algo-index") {
                renderAlgoHub();
            }
        },
        onRetry: async () => {
            try {
                await loadAlgoManifest({ retry: true });
            } catch {
                // error state preserved
            }
            renderAlgoSidebarTree();
            const route = parseRoute(window.location.hash);
            if (route.type === "algo-index") renderAlgoHub();
            else if (route.type === "algo-exercises") renderAlgoExercises(route.slug);
            else if (route.type === "algo") renderAlgoDetail(route.slug);
            else if (route.type === "problem") refreshActiveProblemTags();
            else refreshOverviewTopicsIfActive();
        },
    });

    const initialHash = window.location.hash;
    setAppMode(isAlgoHash(initialHash) ? "algorithms" : "problems");
    setFooterVisible(!isProblemHash(initialHash));

    let routerStarted = false;
    try {
        const { manifest, problemsById, demoCountsByTag } = await loadManifest();
        state.manifest = manifest;
        state.problemsById = problemsById;
        state.demoCountsByTag = demoCountsByTag;

        updateDemoFilterButton();
        populateTagFilter();
        applyFilters();
        initRouter({
            onBeforeRoute: (route) => {
                state.renderToken += 1;
                destroyActivePlayers();
                const nextMode =
                    route?.type === "algo-index" || route?.type === "algo" || route?.type === "algo-exercises"
                        ? "algorithms"
                        : "problems";
                const changed = setAppMode(nextMode);
                if (changed) {
                    state.activeId = null;
                    state.algo.activeSlug = null;
                    closeMobileSidebarIfOpen({ restoreFocus: false });
                }
            },
            onProblem: renderProblem,
            onOverview: renderOverview,
            onAlgoIndex: renderAlgoHub,
            onAlgo: renderAlgoDetail,
            onAlgoExercises: renderAlgoExercises,
        });
        routerStarted = true;
    } catch (err) {
        showBootError(err instanceof Error ? err.message : String(err));
    }

    initAlgorithmsInBackground(routerStarted);
}

boot();
