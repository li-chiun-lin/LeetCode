/**
 * Application bootstrapper wiring theme, sidebar, filters, manifest loading, and routing.
 */

import { applyFilters, initFilters, populateTagFilter, updateDemoFilterButton } from "./filters.js?v=850283b526";
import { loadManifest } from "./manifest.js?v=57610a9493";
import { renderOverview, updateOverviewDemos } from "./overview.js?v=50e328a68a";
import { renderProblem } from "./problem_view.js?v=815be0e8ae";
import { initRouter, isProblemHash } from "./router.js?v=9a9bf68196";
import { initSidebarDrawer } from "./sidebar.js?v=4263e9ddbb";
import { destroyActivePlayers, dom, setFooterVisible, state } from "./state.js?v=4bcbd31968";
import { initTheme } from "./theme.js?v=d03892813b";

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

async function boot() {
    initTheme();
    initSidebarDrawer();
    initFilters({ onChange: updateOverviewDemos });
    setFooterVisible(!isProblemHash(window.location.hash));

    try {
        const { manifest, problemsById, demoCountsByTag } = await loadManifest();
        state.manifest = manifest;
        state.problemsById = problemsById;
        state.demoCountsByTag = demoCountsByTag;

        dom.totalPill.textContent = `${state.manifest.counts.total.toLocaleString()} problems`;
        updateDemoFilterButton();
        populateTagFilter();
        applyFilters();
        initRouter({
            onBeforeRoute: () => {
                state.renderToken += 1;
                destroyActivePlayers();
            },
            onProblem: renderProblem,
            onOverview: renderOverview,
        });
    } catch (err) {
        showBootError(err instanceof Error ? err.message : String(err));
    }
}

boot();
