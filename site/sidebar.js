/**
 * Sidebar drawer behavior, responsive inert/focus handling, and paginated problem list rendering.
 */

import { MOBILE_MQ, diffBadgeClass, dom, isMobileViewport, state } from "./state.js?v=02cfe96363";

const PAGE_SIZE = 150;

export function setSidebarInert(isInert) {
    dom.sidebar.inert = isInert;
    if (isInert) {
        dom.sidebar.setAttribute("aria-hidden", "true");
    } else {
        dom.sidebar.removeAttribute("aria-hidden");
    }
}

export function setSidebarOpen(open, { restoreFocus = false } = {}) {
    if (isMobileViewport()) {
        dom.sidebar.classList.toggle("is-open", open);
        dom.sidebarBackdrop.classList.toggle("hidden", !open);
        setSidebarInert(!open);
        (dom.mainPane || dom.mainContent).inert = open;
        dom.menuToggle.setAttribute("aria-expanded", String(open));
        if (open) {
            const activeSearch = state.mode === "algorithms" ? dom.algoSearchInput : dom.searchInput;
            activeSearch?.focus();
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

export function closeMobileSidebarIfOpen({ restoreFocus = false } = {}) {
    if (isMobileViewport() && dom.sidebar.classList.contains("is-open")) {
        setSidebarOpen(false, { restoreFocus });
    }
}

export function initSidebarDrawer() {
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

export function appendProblemPage() {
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

export function updateActiveSidebarItem(id) {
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
