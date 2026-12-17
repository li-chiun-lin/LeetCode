const SPEED_OPTIONS = [
    { label: "0.5x", ms: 1600 },
    { label: "1x", ms: 850 },
    { label: "2x", ms: 425 },
    { label: "4x", ms: 200 },
];

const VALID_STATES = new Set(["default", "active", "highlight", "found", "muted", "removed"]);

const mountedPlayers = new Set();
let focusedPlayerRoot = null;

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function renderRichInline(text) {
    const str = String(text ?? "");
    const tokenRe = /`([^`]+)`|\$([^\n$]+?)\$/g;
    let out = "";
    let lastIdx = 0;
    let match;

    while ((match = tokenRe.exec(str)) !== null) {
        if (match.index > lastIdx) {
            out += escapeHtml(str.slice(lastIdx, match.index));
        }
        if (match[1] !== undefined) {
            out += `<code class="md-var">${escapeHtml(match[1])}</code>`;
        } else if (match[2] !== undefined) {
            const expr = match[2].trim();
            if (window.katex) {
                const rendered = window.katex.renderToString(expr, {
                    displayMode: false,
                    throwOnError: false,
                });
                out += `<span class="md-math">${rendered}</span>`;
            } else {
                out += `<code class="md-var">${escapeHtml(expr)}</code>`;
            }
        }
        lastIdx = tokenRe.lastIndex;
    }

    if (lastIdx < str.length) {
        out += escapeHtml(str.slice(lastIdx));
    }
    return out;
}

function normalizeState(state) {
    return VALID_STATES.has(state) ? state : "default";
}

function formatFieldValue(field, value) {
    if (field.type === "array") {
        return Array.isArray(value) ? value.join(", ") : String(value ?? "");
    }
    return value ?? "";
}

function parseFieldValue(field, raw) {
    if (field.type === "number") {
        const num = Number(raw);
        if (raw === "" || Number.isNaN(num)) {
            throw new Error(`${field.label} must be a valid number.`);
        }
        if (field.min !== undefined && num < field.min) {
            throw new Error(`${field.label} must be at least ${field.min}.`);
        }
        if (field.max !== undefined && num > field.max) {
            throw new Error(`${field.label} must be at most ${field.max}.`);
        }
        return num;
    }

    if (field.type === "array") {
        const parts = String(raw)
            .split(",")
            .map((s) => s.trim())
            .filter((s) => s.length > 0);
        if (parts.length === 0) return [];
        const allNumeric = parts.every((p) => !Number.isNaN(Number(p)));
        return allNumeric ? parts.map((p) => Number(p)) : parts;
    }

    return String(raw ?? "");
}

function renderArrayView(view) {
    const wrap = el("div", "pv-view pv-view-array");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));

    const items = Array.isArray(view.items) ? view.items : [];
    const pointers = Array.isArray(view.pointers) ? view.pointers : [];
    const topByIdx = new Map();
    const bottomByIdx = new Map();

    for (const ptr of pointers) {
        const bucket = ptr.position === "bottom" ? bottomByIdx : topByIdx;
        if (!bucket.has(ptr.index)) bucket.set(ptr.index, []);
        bucket.get(ptr.index).push(ptr);
    }

    const row = el("div", "pv-array-row");
    items.forEach((rawItem, idx) => {
        const item = rawItem && typeof rawItem === "object" ? rawItem : { value: rawItem };
        const col = el("div", "pv-array-col");

        const topLane = el("div", "pv-ptr-lane pv-ptr-top");
        for (const ptr of topByIdx.get(idx) || []) {
            const badge = el("span", "pv-ptr", `${ptr.name} ↓`);
            if (ptr.color) badge.style.setProperty("--ptr-color", ptr.color);
            topLane.appendChild(badge);
        }
        col.appendChild(topLane);

        const cell = el("div", `pv-cell pv-state-${normalizeState(item.state)}`, item.value);
        col.appendChild(cell);
        col.appendChild(el("div", "pv-idx", idx));

        const bottomLane = el("div", "pv-ptr-lane pv-ptr-bottom");
        for (const ptr of bottomByIdx.get(idx) || []) {
            const badge = el("span", "pv-ptr", `↑ ${ptr.name}`);
            if (ptr.color) badge.style.setProperty("--ptr-color", ptr.color);
            bottomLane.appendChild(badge);
        }
        col.appendChild(bottomLane);

        row.appendChild(col);
    });

    wrap.appendChild(row);
    return wrap;
}

function renderQueueView(view) {
    const wrap = el("div", "pv-view pv-view-queue");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));

    const laneWrap = el("div", "pv-queue-wrap");
    laneWrap.appendChild(el("span", "pv-queue-end", view.frontLabel ?? "Front"));

    const lane = el("div", "pv-queue-lane");
    const items = Array.isArray(view.items) ? view.items : [];
    if (items.length === 0) {
        lane.appendChild(el("span", "pv-queue-empty", view.emptyText ?? "Empty"));
    } else {
        for (const rawItem of items) {
            const item = rawItem && typeof rawItem === "object" ? rawItem : { value: rawItem };
            const node = el("div", `pv-queue-item pv-state-${normalizeState(item.state)}`);
            node.appendChild(el("span", "pv-queue-val", item.value));
            if (item.tag) {
                node.appendChild(el("span", "pv-queue-tag", item.tag));
            }
            lane.appendChild(node);
        }
    }

    laneWrap.appendChild(lane);
    laneWrap.appendChild(el("span", "pv-queue-end", view.backLabel ?? "Back"));
    wrap.appendChild(laneWrap);
    return wrap;
}

function renderGridView(view) {
    const wrap = el("div", "pv-view pv-view-grid");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));

    const table = el("table", "pv-grid-table");
    const rows = Array.isArray(view.rows) ? view.rows : [];
    const states = Array.isArray(view.states) ? view.states : [];

    if (Array.isArray(view.colHeaders) && view.colHeaders.length > 0) {
        const thead = el("thead");
        const tr = el("tr");
        if (Array.isArray(view.rowHeaders)) tr.appendChild(el("th", "pv-grid-corner", ""));
        for (const h of view.colHeaders) tr.appendChild(el("th", "pv-grid-col-hdr", h));
        thead.appendChild(tr);
        table.appendChild(thead);
    }

    const tbody = el("tbody");
    rows.forEach((r, ri) => {
        const tr = el("tr");
        if (Array.isArray(view.rowHeaders)) {
            tr.appendChild(el("th", "pv-grid-row-hdr", view.rowHeaders[ri] ?? ri));
        }
        (Array.isArray(r) ? r : []).forEach((val, ci) => {
            const cellState = normalizeState(states[ri]?.[ci]);
            tr.appendChild(el("td", `pv-grid-cell pv-state-${cellState}`, val));
        });
        tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    const scroller = el("div", "pv-grid-scroll");
    scroller.appendChild(table);
    wrap.appendChild(scroller);
    return wrap;
}

function renderMapView(view) {
    const wrap = el("div", "pv-view pv-view-map");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));

    const entries = Array.isArray(view.entries) ? view.entries : [];
    const list = el("div", "pv-map-list");
    if (entries.length === 0) {
        list.appendChild(el("span", "pv-queue-empty", view.emptyText ?? "Empty"));
    } else {
        for (const entry of entries) {
            const chip = el("div", `pv-map-entry pv-state-${normalizeState(entry.state)}`);
            chip.appendChild(el("span", "pv-map-key", entry.key));
            chip.appendChild(el("span", "pv-map-arrow", "→"));
            chip.appendChild(el("span", "pv-map-val", entry.value));
            list.appendChild(chip);
        }
    }
    wrap.appendChild(list);
    return wrap;
}

function renderKvView(view) {
    const wrap = el("div", "pv-view pv-view-kv");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));

    const grid = el("div", "pv-kv-grid");
    for (const item of view.items || []) {
        const card = el("div", `pv-kv-card${item.accent ? " pv-kv-accent" : ""}`);
        card.appendChild(el("div", "pv-kv-label", item.label));
        card.appendChild(el("div", "pv-kv-value", item.value));
        grid.appendChild(card);
    }
    wrap.appendChild(grid);
    return wrap;
}

function renderCustomView(view) {
    const wrap = el("div", "pv-view pv-view-custom");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));
    const host = el("div", "pv-custom-host");
    if (typeof view.render === "function") {
        view.render(host);
    }
    wrap.appendChild(host);
    return wrap;
}

const VIEW_RENDERERS = {
    array: renderArrayView,
    queue: renderQueueView,
    grid: renderGridView,
    map: renderMapView,
    kv: renderKvView,
    custom: renderCustomView,
};

/**
 * Mount the shared interactive trace player into container for a given demo definition.
 * @param {HTMLElement} container
 * @param {object} demo
 * @returns {{ destroy: () => void }}
 */
export function mountPlayer(container, demo) {
    container.innerHTML = "";

    const approaches =
        Array.isArray(demo.approaches) && demo.approaches.length > 0
            ? demo.approaches
            : [{ name: null, subtitle: demo.subtitle, code: demo.code, trace: demo.trace }];

    const root = el("div", "pv-player");
    root.tabIndex = 0;
    mountedPlayers.add(root);
    if (mountedPlayers.size === 1) {
        focusedPlayerRoot = root;
    }
    const markFocused = () => {
        focusedPlayerRoot = root;
    };
    root.addEventListener("pointerdown", markFocused);
    root.addEventListener("focusin", markFocused);

    let steps = [];
    let currentIdx = 0;
    let timerId = null;
    let speedMs = SPEED_OPTIONS[1].ms;
    let activePresetIdx = 0;
    let activeApproachIdx = 0;
    let lastParsedInput = null;

    // Header + presets
    const header = el("div", "pv-header");
    const titleWrap = el("div", "pv-title-wrap");
    titleWrap.appendChild(el("h3", "pv-title", demo.title || `Problem ${demo.id} Demo`));
    const subEl = el("p", "pv-subtitle");
    titleWrap.appendChild(subEl);
    header.appendChild(titleWrap);

    const presetRow = el("div", "pv-presets");
    const presetButtons = [];
    demo.presets.forEach((preset, idx) => {
        const btn = el("button", "pv-preset-btn", preset.name);
        btn.type = "button";
        btn.addEventListener("click", () => applyPreset(idx));
        presetRow.appendChild(btn);
        presetButtons.push(btn);
    });
    if (presetButtons.length > 0) header.appendChild(presetRow);
    root.appendChild(header);

    const approachButtons = [];
    if (approaches.length > 1) {
        const approachBar = el("div", "pv-approach-bar");
        approaches.forEach((app, idx) => {
            const btn = el("button", "pv-approach-btn", app.name || `Approach ${idx + 1}`);
            btn.type = "button";
            btn.classList.toggle("is-active", idx === activeApproachIdx);
            btn.addEventListener("click", () => selectApproach(idx));
            approachBar.appendChild(btn);
            approachButtons.push(btn);
        });
        root.appendChild(approachBar);
    }

    // Input form
    const form = el("form", "pv-form");
    const fieldInputs = new Map();
    for (const field of demo.fields) {
        const group = el("label", "pv-field");
        group.appendChild(el("span", "pv-field-label", field.label));
        const input = el("input", "pv-field-input");
        input.type = field.type === "number" ? "number" : "text";
        if (field.min !== undefined) input.min = String(field.min);
        if (field.max !== undefined) input.max = String(field.max);
        if (field.placeholder) input.placeholder = field.placeholder;
        group.appendChild(input);
        form.appendChild(group);
        fieldInputs.set(field.key, { field, input });
    }

    const runBtn = el("button", "pv-run-btn", "Run");
    runBtn.type = "submit";
    form.appendChild(runBtn);
    root.appendChild(form);

    const errorBox = el("div", "pv-error hidden");
    root.appendChild(errorBox);

    // Playback toolbar
    const controls = el("div", "pv-controls");
    const btnGroup = el("div", "pv-ctrl-buttons");
    const resetBtn = el("button", "pv-ctrl-btn", "⏮ Reset");
    const prevBtn = el("button", "pv-ctrl-btn", "◀ Prev");
    const playBtn = el("button", "pv-ctrl-btn pv-ctrl-primary", "▶ Play");
    const nextBtn = el("button", "pv-ctrl-btn", "Next ▶");
    [resetBtn, prevBtn, playBtn, nextBtn].forEach((b) => {
        b.type = "button";
        btnGroup.appendChild(b);
    });
    controls.appendChild(btnGroup);

    const sliderWrap = el("div", "pv-slider-wrap");
    const slider = el("input", "pv-slider");
    slider.type = "range";
    slider.min = "0";
    slider.max = "0";
    slider.value = "0";
    const stepLabel = el("span", "pv-step-counter", "Step 0 / 0");
    sliderWrap.appendChild(slider);
    sliderWrap.appendChild(stepLabel);
    controls.appendChild(sliderWrap);

    const speedSelect = el("select", "pv-speed-select");
    speedSelect.ariaLabel = "Playback speed";
    SPEED_OPTIONS.forEach((opt) => {
        const option = el("option", "", opt.label);
        option.value = String(opt.ms);
        if (opt.ms === speedMs) option.selected = true;
        speedSelect.appendChild(option);
    });
    controls.appendChild(speedSelect);
    root.appendChild(controls);

    // Main stage: step narrative + views + optional code trace
    const stage = el("div", "pv-stage");
    const visualPane = el("div", "pv-visual-pane");

    const stepBox = el("div", "pv-step-box");
    const stepTitle = el("div", "pv-step-title");
    const stepNote = el("div", "pv-step-note");
    const varsRow = el("div", "pv-vars-row");
    stepBox.appendChild(stepTitle);
    stepBox.appendChild(stepNote);
    stepBox.appendChild(varsRow);

    const viewsHost = el("div", "pv-views-host");
    visualPane.appendChild(stepBox);
    visualPane.appendChild(viewsHost);
    stage.appendChild(visualPane);

    const codePane = el("div", "pv-code-pane");
    codePane.appendChild(el("div", "pv-view-label", "Algorithm Trace"));
    const codePre = el("pre", "pv-code-list");
    codePane.appendChild(codePre);
    stage.appendChild(codePane);

    let codeLines = [];

    function renderApproachChrome() {
        const active = approaches[activeApproachIdx];
        const subtitle = active.subtitle ?? demo.subtitle ?? "";
        subEl.innerHTML = subtitle ? renderRichInline(subtitle) : "";
        subEl.classList.toggle("hidden", !subtitle);

        const codeArr = Array.isArray(active.code) ? active.code : [];
        const hasCode = codeArr.length > 0;
        stage.classList.toggle("pv-has-code", hasCode);
        codePane.classList.toggle("hidden", !hasCode);
        codePre.innerHTML = "";
        codeLines = [];
        codeArr.forEach((lineText, idx) => {
            const lineEl = el("div", "pv-code-line");
            lineEl.appendChild(el("span", "pv-code-num", idx + 1));
            lineEl.appendChild(el("span", "pv-code-text", lineText));
            codePre.appendChild(lineEl);
            codeLines.push(lineEl);
        });
    }

    renderApproachChrome();

    root.appendChild(stage);
    container.appendChild(root);

    function stopPlay() {
        if (timerId !== null) {
            clearInterval(timerId);
            timerId = null;
        }
        playBtn.textContent = "▶ Play";
    }

    function startPlay() {
        if (steps.length <= 1) return;
        if (currentIdx >= steps.length - 1) currentIdx = 0;
        stopPlay();
        playBtn.textContent = "⏸ Pause";
        timerId = setInterval(() => {
            if (currentIdx < steps.length - 1) {
                currentIdx += 1;
                renderStep();
            } else {
                stopPlay();
            }
        }, speedMs);
    }

    function togglePlay() {
        if (timerId !== null) stopPlay();
        else startPlay();
    }

    function renderStep() {
        const total = steps.length;
        slider.max = String(Math.max(0, total - 1));
        slider.value = String(currentIdx);
        stepLabel.textContent = total ? `Step ${currentIdx + 1} / ${total}` : "Step 0 / 0";
        prevBtn.disabled = currentIdx <= 0;
        resetBtn.disabled = currentIdx <= 0;
        nextBtn.disabled = currentIdx >= total - 1;
        playBtn.disabled = total <= 1;

        const step = steps[currentIdx];
        if (!step) return;

        stepTitle.innerHTML = renderRichInline(step.title || `Step ${currentIdx + 1}`);
        stepNote.innerHTML = step.note ? renderRichInline(step.note) : "";
        stepNote.classList.toggle("hidden", !step.note);

        varsRow.innerHTML = "";
        const vars = step.vars && typeof step.vars === "object" ? Object.entries(step.vars) : [];
        varsRow.classList.toggle("hidden", vars.length === 0);
        for (const [k, v] of vars) {
            const chip = el("span", "pv-var-chip");
            chip.appendChild(el("span", "pv-var-key", `${k}: `));
            chip.appendChild(el("span", "pv-var-val", v));
            varsRow.appendChild(chip);
        }

        viewsHost.innerHTML = "";
        for (const view of step.views || []) {
            const renderer = VIEW_RENDERERS[view.type];
            if (renderer) {
                viewsHost.appendChild(renderer(view));
            }
        }

        codeLines.forEach((lineEl, idx) => {
            lineEl.classList.toggle("pv-code-active", step.activeLine === idx);
        });
    }

    function runTrace(inputObj) {
        stopPlay();
        lastParsedInput = structuredClone(inputObj);
        errorBox.classList.add("hidden");
        errorBox.textContent = "";
        try {
            const result = approaches[activeApproachIdx].trace(inputObj);
            if (!Array.isArray(result) || result.length === 0) {
                throw new Error("trace() did not produce any steps.");
            }
            steps = result;
            currentIdx = 0;
            renderStep();
        } catch (err) {
            errorBox.textContent = err instanceof Error ? err.message : String(err);
            errorBox.classList.remove("hidden");
        }
    }

    function selectApproach(idx) {
        if (idx === activeApproachIdx || idx < 0 || idx >= approaches.length) return;
        activeApproachIdx = idx;
        approachButtons.forEach((b, i) => b.classList.toggle("is-active", i === idx));
        renderApproachChrome();
        if (lastParsedInput !== null) {
            runTrace(lastParsedInput);
        }
    }

    function applyPreset(idx) {
        const preset = demo.presets[idx];
        if (!preset) return;
        activePresetIdx = idx;
        presetButtons.forEach((b, i) => b.classList.toggle("is-active", i === idx));
        for (const [key, { field, input }] of fieldInputs.entries()) {
            input.value = formatFieldValue(field, preset.input?.[key]);
        }
        runTrace(structuredClone(preset.input));
    }

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        activePresetIdx = -1;
        presetButtons.forEach((b) => b.classList.remove("is-active"));
        try {
            const parsed = {};
            for (const [key, { field, input }] of fieldInputs.entries()) {
                parsed[key] = parseFieldValue(field, input.value);
            }
            runTrace(parsed);
        } catch (err) {
            errorBox.textContent = err instanceof Error ? err.message : String(err);
            errorBox.classList.remove("hidden");
        }
    });

    resetBtn.addEventListener("click", () => {
        stopPlay();
        currentIdx = 0;
        renderStep();
    });
    prevBtn.addEventListener("click", () => {
        stopPlay();
        if (currentIdx > 0) {
            currentIdx -= 1;
            renderStep();
        }
    });
    nextBtn.addEventListener("click", () => {
        stopPlay();
        if (currentIdx < steps.length - 1) {
            currentIdx += 1;
            renderStep();
        }
    });
    playBtn.addEventListener("click", togglePlay);
    slider.addEventListener("input", () => {
        stopPlay();
        currentIdx = Number(slider.value) || 0;
        renderStep();
    });
    speedSelect.addEventListener("change", () => {
        speedMs = Number(speedSelect.value) || SPEED_OPTIONS[1].ms;
        if (timerId !== null) startPlay();
    });

    function isActivePlayer() {
        if (mountedPlayers.size <= 1) return true;
        const activeEl = document.activeElement;
        if (activeEl && root.contains(activeEl)) return true;
        if (activeEl && activeEl.closest && activeEl.closest(".pv-player")) return false;
        return focusedPlayerRoot === root;
    }

    function onKeyDown(e) {
        if (!isActivePlayer()) return;
        const tag = document.activeElement?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (e.key === "ArrowLeft") {
            e.preventDefault();
            prevBtn.click();
        } else if (e.key === "ArrowRight") {
            e.preventDefault();
            nextBtn.click();
        } else if (e.key === " ") {
            e.preventDefault();
            togglePlay();
        }
    }
    document.addEventListener("keydown", onKeyDown);

    if (demo.presets.length > 0) {
        applyPreset(activePresetIdx);
    }

    return {
        destroy() {
            stopPlay();
            document.removeEventListener("keydown", onKeyDown);
            root.removeEventListener("pointerdown", markFocused);
            root.removeEventListener("focusin", markFocused);
            mountedPlayers.delete(root);
            if (focusedPlayerRoot === root) {
                focusedPlayerRoot = mountedPlayers.values().next().value ?? null;
            }
            container.innerHTML = "";
        },
    };
}
