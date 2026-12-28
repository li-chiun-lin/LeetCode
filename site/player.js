import { generateValidRandomInput } from "./random_inputs.js?v=25";

const SPEED_OPTIONS = [
    { label: "0.5x", ms: 1600 },
    { label: "1x", ms: 850 },
    { label: "2x", ms: 425 },
    { label: "4x", ms: 200 },
];

const VALID_STATES = new Set(["default", "active", "highlight", "found", "muted", "removed"]);
let playerUid = 0;

function stripInlineMarkup(text) {
    return String(text ?? "")
        .replace(/`/g, "")
        .replace(/\$/g, "")
        .replace(/\\to\b/g, "->")
        .replace(/\\lfloor\b/g, "floor(")
        .replace(/\\rfloor\b/g, ")")
        .replace(/\\in\b/g, "in")
        .replace(/\s+/g, " ")
        .trim();
}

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

    const hasTopPtrs = topByIdx.size > 0;
    const hasBottomPtrs = bottomByIdx.size > 0;

    const row = el("div", "pv-array-row");
    items.forEach((rawItem, idx) => {
        const item = rawItem && typeof rawItem === "object" ? rawItem : { value: rawItem };
        const col = el("div", "pv-array-col");

        if (hasTopPtrs) {
            const topLane = el("div", "pv-ptr-lane pv-ptr-top");
            for (const ptr of topByIdx.get(idx) || []) {
                const badge = el("span", "pv-ptr", `${ptr.name} ↓`);
                if (ptr.color) badge.style.setProperty("--ptr-color", mapPointerTextToken(ptr.color));
                topLane.appendChild(badge);
            }
            col.appendChild(topLane);
        }

        const cell = el("div", `pv-cell pv-state-${normalizeState(item.state)}`, item.value);
        col.appendChild(cell);
        col.appendChild(el("div", "pv-idx", idx));

        if (hasBottomPtrs) {
            const bottomLane = el("div", "pv-ptr-lane pv-ptr-bottom");
            for (const ptr of bottomByIdx.get(idx) || []) {
                const badge = el("span", "pv-ptr", `↑ ${ptr.name}`);
                if (ptr.color) badge.style.setProperty("--ptr-color", mapPointerTextToken(ptr.color));
                bottomLane.appendChild(badge);
            }
            col.appendChild(bottomLane);
        }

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
    if (view.frameless) wrap.classList.add("pv-view-frameless");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));
    const host = el("div", "pv-custom-host");
    if (typeof view.render === "function") {
        view.render(host);
    }
    wrap.appendChild(host);
    return wrap;
}

let svgUid = 0;

function svgEl(tag, attrs = {}, text = null) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
}

function measureSvgPillWidth(text, minW = 28, charW = 6.8, pad = 12) {
    return Math.max(minW, String(text ?? "").length * charW + pad);
}

function svgStateStrokeVar(state) {
    switch (normalizeState(state)) {
        case "active": return "var(--accent)";
        case "highlight": return "var(--medium)";
        case "found": return "var(--easy)";
        case "removed": return "var(--hard)";
        case "muted": return "var(--border)";
        default: return "var(--border-strong)";
    }
}

const POINTER_TEXT_MAP = {
    "#0f766e": "var(--teal)",
    "#15803d": "var(--easy)",
    "#17445b": "var(--accent)",
    "#2563eb": "var(--accent)",
    "#64748b": "var(--text-muted)",
    "#b45309": "var(--medium)",
    "#d97706": "var(--medium)",
    "#b91c1c": "var(--hard)",
    "#dc2626": "var(--hard)",
    highlight: "var(--medium)",
};

function mapPointerTextToken(color) {
    if (!color) return "var(--accent)";
    const key = String(color).trim().toLowerCase();
    return POINTER_TEXT_MAP[key] || color;
}

function normalizePointerFill(color) {
    if (!color) return "var(--accent)";
    const key = String(color).trim().toLowerCase();
    if (key === "highlight") return "var(--medium)";
    return color;
}

function pickContrastingTextColor(fill) {
    const raw = String(fill || "").trim().toLowerCase();
    if (!raw || raw === "var(--accent)") return "var(--on-accent)";
    if (raw === "var(--teal)") return "var(--on-teal)";
    if (raw === "var(--easy)" || raw === "var(--medium)" || raw === "var(--hard)") {
        return "var(--overlay-text)";
    }
    const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
    if (!hexMatch) return "#ffffff";
    let hex = hexMatch[1];
    if (hex.length === 3) {
        hex = hex.split("").map((c) => c + c).join("");
    }
    const toLin = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    return lum > 0.22 ? "#0c1219" : "#ffffff";
}

function appendSvgPointerBadge(svg, x, y, text, color, side = "top") {
    const label = String(text ?? "");
    const w = measureSvgPillWidth(label, 28, 6.2, 12);
    const h = 16;
    const fill = normalizePointerFill(color);
    const textFill = pickContrastingTextColor(fill);
    const pillY = side === "bottom" ? y + 4 : y - h - 4;
    const g = svgEl("g", { class: "pv-svg-ptr" });
    g.appendChild(svgEl("rect", {
        x: x - w / 2,
        y: pillY,
        width: w,
        height: h,
        rx: 8,
        fill,
    }));
    g.appendChild(svgEl("text", {
        x,
        y: pillY + h / 2 + 3.5,
        "text-anchor": "middle",
        fill: textFill,
        "font-size": 10,
        "font-weight": 700,
    }, label));
    if (side === "bottom") {
        g.appendChild(svgEl("polygon", {
            points: `${x - 3.5},${pillY + 1} ${x + 3.5},${pillY + 1} ${x},${pillY - 4}`,
            fill,
        }));
    } else {
        g.appendChild(svgEl("polygon", {
            points: `${x - 3.5},${pillY + h - 1} ${x + 3.5},${pillY + h - 1} ${x},${pillY + h + 4}`,
            fill,
        }));
    }
    svg.appendChild(g);
}

function addSvgArrowMarkers(svg, prefix) {
    const defs = svgEl("defs");
    const colorMap = {
        default: "var(--border-strong)",
        active: "var(--accent)",
        highlight: "var(--medium)",
        found: "var(--easy)",
        removed: "var(--hard)",
        muted: "var(--border)",
    };
    const ids = {};
    for (const [st, col] of Object.entries(colorMap)) {
        const id = `${prefix}-${st}`;
        ids[st] = id;
        const marker = svgEl("marker", {
            id,
            viewBox: "0 0 10 10",
            refX: 8.5,
            refY: 5,
            markerWidth: 6.5,
            markerHeight: 6.5,
            orient: "auto-start-reverse",
        });
        marker.appendChild(svgEl("path", { d: "M 0 1 L 10 5 L 0 9 z", fill: col }));
        defs.appendChild(marker);
    }
    svg.appendChild(defs);
    return ids;
}

function renderSingleBinaryTreeSvg(root, opts = {}) {
    if (!root) {
        return el("span", "pv-queue-empty", opts.emptyText ?? "Empty tree");
    }

    const nodes = [];
    const edges = [];
    let col = 0;
    let maxDepth = 0;
    let hasSublabels = false;
    let maxPtrCount = 0;

    function walk(node, depth) {
        if (!node) return null;
        if (depth > maxDepth) maxDepth = depth;
        const leftInfo = walk(node.left, depth + 1);
        const curCol = col++;
        const valText = String(node.val ?? "");
        const ptrs = Array.isArray(node.pointers) ? node.pointers : [];
        if (ptrs.length > maxPtrCount) maxPtrCount = ptrs.length;
        if (node.sublabel) hasSublabels = true;
        const info = {
            node,
            col: curCol,
            depth,
            valText,
            w: valText.length > 3 ? measureSvgPillWidth(valText, 40, 7.2, 16) : 36,
            h: 36,
            isPill: valText.length > 3,
            ptrs,
        };
        nodes.push(info);
        const rightInfo = walk(node.right, depth + 1);
        if (leftInfo) {
            edges.push({ from: info, to: leftInfo, state: node.leftEdgeState || leftInfo.node.edgeState || "default" });
        }
        if (rightInfo) {
            edges.push({ from: info, to: rightInfo, state: node.rightEdgeState || rightInfo.node.edgeState || "default" });
        }
        return info;
    }

    walk(root, 0);

    const xStep = opts.compact ? (hasSublabels ? 64 : 46) : (hasSublabels ? 76 : 58);
    const yStep = opts.compact ? (hasSublabels ? 64 : 52) : (hasSublabels ? 76 : 64);
    const padX = opts.compact ? 30 : 48;
    const padTop = 26 + maxPtrCount * 22;
    const padBottom = hasSublabels ? 40 : 28;
    const contentW = Math.max(1, col - 1) * xStep;
    const maxNodeW = Math.max(36, ...nodes.map((n) => n.w));
    const width = Math.max(opts.compact ? 140 : 220, contentW + padX * 2 + maxNodeW * 0.6);
    const height = maxDepth * yStep + padTop + padBottom;
    const startX = (width - contentW) / 2;

    for (const info of nodes) {
        info.x = startX + info.col * xStep;
        info.y = padTop + info.depth * yStep;
    }

    const svg = svgEl("svg", {
        class: "pv-svg pv-svg-tree",
        viewBox: `0 0 ${width} ${height}`,
        width,
        height,
        role: "img",
        "aria-label": opts.title || "Binary tree diagram",
    });

    for (const edge of edges) {
        const st = normalizeState(edge.state);
        svg.appendChild(svgEl("line", {
            class: `pv-svg-edge pv-state-${st}`,
            x1: edge.from.x,
            y1: edge.from.y,
            x2: edge.to.x,
            y2: edge.to.y,
            "stroke-dasharray": st === "removed" ? "4 3" : null,
        }));
    }

    for (const info of nodes) {
        const st = normalizeState(info.node.state);
        const g = svgEl("g", { class: `pv-svg-node pv-state-${st}` });
        if (info.isPill) {
            g.appendChild(svgEl("rect", {
                x: info.x - info.w / 2,
                y: info.y - 16,
                width: info.w,
                height: 32,
                rx: 16,
            }));
        } else {
            g.appendChild(svgEl("circle", {
                cx: info.x,
                cy: info.y,
                r: opts.compact ? 15 : 18,
            }));
        }
        g.appendChild(svgEl("text", {
            class: "pv-svg-node-text",
            x: info.x,
            y: info.y + 4.5,
            "text-anchor": "middle",
            "font-size": opts.compact ? 11.5 : 12.5,
        }, info.valText));
        svg.appendChild(g);

        if (info.node.sublabel) {
            const subW = measureSvgPillWidth(info.node.sublabel, 34, 5.7, 10);
            const subY = info.y + (opts.compact ? 19 : 23);
            svg.appendChild(svgEl("rect", {
                class: `pv-svg-sublabel-bg pv-state-${st}`,
                x: info.x - subW / 2,
                y: subY,
                width: subW,
                height: 15,
                rx: 4,
            }));
            svg.appendChild(svgEl("text", {
                class: "pv-svg-sublabel",
                x: info.x,
                y: subY + 10.5,
                "text-anchor": "middle",
                "font-size": 9.5,
            }, info.node.sublabel));
        }

        info.ptrs.forEach((ptr, idx) => {
            const pObj = ptr && typeof ptr === "object" ? ptr : { name: String(ptr) };
            appendSvgPointerBadge(svg, info.x, info.y - (opts.compact ? 16 : 19) - idx * 20, pObj.name, pObj.color, "top");
        });
    }

    return svg;
}

function renderSingleNaryTreeSvg(root, opts = {}) {
    if (!root) {
        return el("span", "pv-queue-empty", opts.emptyText ?? "Empty tree");
    }

    const hGap = 14;
    const yStep = 74;
    let maxDepth = 0;
    let maxPtrCount = 0;
    let hasSublabels = false;

    function measure(node, depth) {
        if (depth > maxDepth) maxDepth = depth;
        const valText = String(node.val ?? node.label ?? "");
        const ownW = valText.length > 3 ? measureSvgPillWidth(valText, 46, 7.2, 20) : 42;
        const ptrs = Array.isArray(node.pointers) ? node.pointers : [];
        if (ptrs.length > maxPtrCount) maxPtrCount = ptrs.length;
        if (node.sublabel) hasSublabels = true;
        const rawChildren = Array.isArray(node.children) ? node.children : [];
        const children = rawChildren.map((ch) => measure(ch, depth + 1));
        const childrenW = children.length > 0
            ? children.reduce((acc, c) => acc + c.subW, 0) + hGap * (children.length - 1)
            : 0;
        const subW = Math.max(ownW, childrenW);
        return { node, depth, valText, ownW, isPill: valText.length > 3, subW, children, ptrs };
    }

    const measuredRoot = measure(root, 0);
    const padX = 28;
    const padTop = 30 + maxPtrCount * 22;
    const padBottom = hasSublabels ? 40 : 28;
    const width = Math.max(240, measuredRoot.subW + padX * 2);
    const height = maxDepth * yStep + padTop + padBottom;

    const nodes = [];
    const edges = [];

    function place(info, leftX) {
        info.x = leftX + info.subW / 2;
        info.y = padTop + info.depth * yStep;
        nodes.push(info);
        if (info.children.length > 0) {
            const totalKidsW = info.children.reduce((a, c) => a + c.subW, 0) + hGap * (info.children.length - 1);
            let curX = info.x - totalKidsW / 2;
            for (const ch of info.children) {
                place(ch, curX);
                edges.push({
                    from: info,
                    to: ch,
                    state: ch.node.edgeState || "default",
                    label: ch.node.edgeLabel,
                });
                curX += ch.subW + hGap;
            }
        }
    }

    place(measuredRoot, padX);

    const svg = svgEl("svg", {
        class: "pv-svg pv-svg-tree",
        viewBox: `0 0 ${width} ${height}`,
        width,
        height,
        role: "img",
        "aria-label": opts.title || "Decision tree diagram",
    });

    for (const edge of edges) {
        const st = normalizeState(edge.state);
        const y1 = edge.from.y + (edge.from.isPill ? 14 : 16);
        const y2 = edge.to.y - (edge.to.isPill ? 14 : 16);
        const midY = (y1 + y2) / 2;
        svg.appendChild(svgEl("path", {
            class: `pv-svg-edge pv-state-${st}`,
            fill: "none",
            d: `M ${edge.from.x} ${y1} C ${edge.from.x} ${midY}, ${edge.to.x} ${midY}, ${edge.to.x} ${y2}`,
            "stroke-dasharray": st === "removed" ? "4 3" : null,
        }));
        if (edge.label !== undefined && edge.label !== null && String(edge.label) !== "") {
            const mx = (edge.from.x + edge.to.x) / 2;
            const my = midY;
            const lw = measureSvgPillWidth(edge.label, 20, 5.8, 8);
            svg.appendChild(svgEl("rect", {
                class: `pv-svg-edge-label-bg pv-state-${st}`,
                x: mx - lw / 2,
                y: my - 8,
                width: lw,
                height: 15,
                rx: 4,
            }));
            svg.appendChild(svgEl("text", {
                class: "pv-svg-edge-label",
                x: mx,
                y: my + 3,
                "text-anchor": "middle",
                "font-size": 9.5,
            }, edge.label));
        }
    }

    for (const info of nodes) {
        const st = normalizeState(info.node.state);
        const g = svgEl("g", { class: `pv-svg-node pv-state-${st}` });
        if (info.isPill) {
            const pillW = Math.max(40, info.valText.length * 7 + 16);
            g.appendChild(svgEl("rect", {
                x: info.x - pillW / 2,
                y: info.y - 14,
                width: pillW,
                height: 28,
                rx: 14,
            }));
        } else {
            g.appendChild(svgEl("circle", { cx: info.x, cy: info.y, r: 16 }));
        }
        g.appendChild(svgEl("text", {
            class: "pv-svg-node-text",
            x: info.x,
            y: info.y + 4,
            "text-anchor": "middle",
            "font-size": 11.5,
        }, info.valText));
        svg.appendChild(g);

        if (info.node.sublabel) {
            const subW = measureSvgPillWidth(info.node.sublabel, 30, 5.6, 8);
            const subY = info.y + (info.isPill ? 17 : 20);
            svg.appendChild(svgEl("rect", {
                class: `pv-svg-sublabel-bg pv-state-${st}`,
                x: info.x - subW / 2,
                y: subY,
                width: subW,
                height: 14,
                rx: 4,
            }));
            svg.appendChild(svgEl("text", {
                class: "pv-svg-sublabel",
                x: info.x,
                y: subY + 10,
                "text-anchor": "middle",
                "font-size": 9,
            }, info.node.sublabel));
        }

        info.ptrs.forEach((ptr, idx) => {
            const pObj = ptr && typeof ptr === "object" ? ptr : { name: String(ptr) };
            appendSvgPointerBadge(svg, info.x, info.y - 18 - idx * 20, pObj.name, pObj.color, "top");
        });
    }

    return svg;
}

function renderTreeSvg(root, opts = {}) {
    if (!root) {
        return el("span", "pv-queue-empty", opts.emptyText ?? "Empty tree");
    }
    const isNary = opts.mode === "nary" || (opts.mode !== "binary" && Array.isArray(root.children));
    return isNary ? renderSingleNaryTreeSvg(root, opts) : renderSingleBinaryTreeSvg(root, opts);
}

function renderTreeView(view) {
    const wrap = el("div", "pv-view pv-view-tree");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));

    if (Array.isArray(view.trees)) {
        const grid = el("div", "pv-tree-multi");
        const count = view.trees.length;
        if (view.columns) {
            grid.style.gridTemplateColumns = `repeat(${view.columns}, minmax(0, 1fr))`;
        } else if (count === 2) {
            grid.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
        } else {
            grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";
        }

        for (const t of view.trees) {
            const card = el("div", "pv-tree-card");
            if (t.title || t.label) {
                card.appendChild(el("div", "pv-tree-subhead", t.title || t.label));
            }
            const scroller = el("div", "pv-svg-scroll");
            scroller.appendChild(renderTreeSvg(t.root, {
                mode: t.mode ?? view.mode,
                compact: t.compact ?? (count >= 3),
                emptyText: t.emptyText ?? view.emptyText,
                title: t.title || t.label,
            }));
            card.appendChild(scroller);
            grid.appendChild(card);
        }
        wrap.appendChild(grid);
        return wrap;
    }

    const scroller = el("div", "pv-svg-scroll");
    scroller.appendChild(renderTreeSvg(view.root, {
        mode: view.mode,
        compact: view.compact,
        emptyText: view.emptyText,
        title: view.label,
    }));
    wrap.appendChild(scroller);
    return wrap;
}

function renderSingleLinkedList(spec) {
    const rawNodes = Array.isArray(spec.nodes) ? spec.nodes : [];
    if (rawNodes.length === 0) {
        return el("span", "pv-queue-empty", spec.emptyText ?? "NULL");
    }

    const nodes = rawNodes.map((n) => (n && typeof n === "object" ? n : { value: n }));
    const pointers = Array.isArray(spec.pointers) ? spec.pointers : [];
    const arcs = Array.isArray(spec.arcs) ? spec.arcs : [];
    const gap = 38;
    const nodeH = 34;

    const topPtrs = new Map();
    const botPtrs = new Map();
    let maxTopPtrs = 0;
    let maxBotPtrs = 0;
    for (const ptr of pointers) {
        const isBot = ptr.position === "bottom";
        const bucket = isBot ? botPtrs : topPtrs;
        if (!bucket.has(ptr.index)) bucket.set(ptr.index, []);
        bucket.get(ptr.index).push(ptr);
        const len = bucket.get(ptr.index).length;
        if (isBot) maxBotPtrs = Math.max(maxBotPtrs, len);
        else maxTopPtrs = Math.max(maxTopPtrs, len);
    }

    const hasTopArc = arcs.some((a) => (a.position || "top") === "top");
    const hasBotArc = arcs.some((a) => a.position === "bottom");

    const topPad = 18 + maxTopPtrs * 22 + (hasTopArc ? 38 : 0);
    const botPad = 18 + maxBotPtrs * 22 + (hasBotArc ? 38 : 0);
    const nodeY = topPad;

    const hasArcToNull = arcs.some((a) => a.to === "null");
    const lastNode = nodes[nodes.length - 1];
    const showNull = spec.showNull !== false && (lastNode.nextArrow !== "none" || hasArcToNull);

    let cursorX = 24;
    const boxes = nodes.map((node, idx) => {
        const label = String(node.value ?? node.val ?? "");
        const w = Math.max(68, label.length * 7.6 + 34);
        const box = {
            idx,
            node,
            label,
            x: cursorX,
            y: nodeY,
            w,
            h: nodeH,
            cx: cursorX + w / 2,
            ptrCx: cursorX + w - 11,
        };
        cursorX += w + gap;
        return box;
    });

    let nullBox = null;
    if (showNull) {
        nullBox = { x: cursorX, y: nodeY + 4, w: 46, h: nodeH - 8, cx: cursorX + 23 };
        cursorX += 46 + 24;
    } else {
        cursorX += 10;
    }

    const width = Math.max(200, cursorX);
    const height = topPad + nodeH + botPad;

    const svg = svgEl("svg", {
        class: "pv-svg pv-svg-ll",
        viewBox: `0 0 ${width} ${height}`,
        width,
        height,
        role: "img",
        "aria-label": spec.label || "Linked list diagram",
    });

    const markers = addSvgArrowMarkers(svg, `pv-m-${++svgUid}`);

    // Straight next arrows between consecutive boxes
    for (let i = 0; i < boxes.length; i += 1) {
        const cur = boxes[i];
        const arrowType = cur.node.nextArrow || "right";
        if (arrowType === "none") continue;
        const target = i + 1 < boxes.length ? boxes[i + 1] : nullBox;
        if (!target) continue;

        const y = nodeY + nodeH / 2;
        const st = normalizeState(cur.node.nextState || (arrowType === "broken" ? "removed" : "default"));
        if (arrowType === "left") {
            svg.appendChild(svgEl("line", {
                class: `pv-svg-edge pv-state-${st}`,
                x1: target.x - 1,
                y1: y,
                x2: cur.x + cur.w + 3,
                y2: y,
                "marker-end": `url(#${markers[st]})`,
            }));
        } else if (arrowType === "broken") {
            const x1 = cur.x + cur.w;
            const x2 = target.x - 3;
            svg.appendChild(svgEl("line", {
                class: "pv-svg-edge pv-state-removed",
                x1,
                y1: y,
                x2,
                y2: y,
                "stroke-dasharray": "4 3",
            }));
            const mx = (x1 + x2) / 2;
            svg.appendChild(svgEl("path", {
                d: `M ${mx - 4.5} ${y - 4.5} L ${mx + 4.5} ${y + 4.5} M ${mx + 4.5} ${y - 4.5} L ${mx - 4.5} ${y + 4.5}`,
                stroke: "var(--hard)",
                "stroke-width": 2,
                "stroke-linecap": "round",
            }));
        } else {
            svg.appendChild(svgEl("line", {
                class: `pv-svg-edge pv-state-${st}`,
                x1: cur.x + cur.w,
                y1: y,
                x2: target.x - 2,
                y2: y,
                "marker-end": `url(#${markers[st]})`,
            }));
        }
    }

    // Node boxes
    for (const box of boxes) {
        const st = normalizeState(box.node.state);
        const g = svgEl("g", { class: `pv-svg-node pv-state-${st}${box.node.sentinel ? " pv-svg-sentinel" : ""}` });
        g.appendChild(svgEl("rect", {
            x: box.x,
            y: box.y,
            width: box.w,
            height: box.h,
            rx: 8,
            "stroke-dasharray": box.node.sentinel ? "5 3" : null,
        }));
        const splitX = box.x + box.w - 22;
        g.appendChild(svgEl("line", {
            class: "pv-svg-ll-divider",
            x1: splitX,
            y1: box.y + 4,
            x2: splitX,
            y2: box.y + box.h - 4,
        }));
        g.appendChild(svgEl("circle", {
            class: "pv-svg-ll-dot",
            cx: box.ptrCx,
            cy: box.y + box.h / 2,
            r: 3,
        }));
        g.appendChild(svgEl("text", {
            class: "pv-svg-node-text",
            x: box.x + (box.w - 22) / 2,
            y: box.y + box.h / 2 + 4.2,
            "text-anchor": "middle",
            "font-size": 12.2,
        }, box.label));
        svg.appendChild(g);
    }

    if (nullBox) {
        const g = svgEl("g", { class: "pv-svg-null" });
        g.appendChild(svgEl("rect", {
            x: nullBox.x,
            y: nullBox.y,
            width: nullBox.w,
            height: nullBox.h,
            rx: 6,
            "stroke-dasharray": "4 3",
        }));
        g.appendChild(svgEl("text", {
            x: nullBox.cx,
            y: nullBox.y + nullBox.h / 2 + 3.8,
            "text-anchor": "middle",
            "font-size": 10.5,
            "font-weight": 700,
        }, "NULL"));
        svg.appendChild(g);
    }

    // Curved rewiring / bypass / cycle arcs
    for (const arc of arcs) {
        const fromBox = boxes[arc.from];
        const toBox = arc.to === "null" ? nullBox : boxes[arc.to];
        if (!fromBox || !toBox) continue;
        const pos = arc.position === "bottom" ? "bottom" : "top";
        const st = normalizeState(arc.state || "active");
        const x1 = fromBox.cx;
        const x2 = toBox.cx;
        const span = Math.abs(x2 - x1);
        const arcDepth = Math.min(48, Math.max(24, span * 0.18)) + (pos === "top" ? maxTopPtrs * 12 : maxBotPtrs * 12);
        const y1 = pos === "top" ? nodeY : nodeY + nodeH;
        const y2 = pos === "top" ? (arc.to === "null" ? nullBox.y : nodeY) : (arc.to === "null" ? nullBox.y + nullBox.h : nodeY + nodeH);
        const cy = pos === "top" ? y1 - arcDepth : y1 + arcDepth;
        const mx = (x1 + x2) / 2;

        svg.appendChild(svgEl("path", {
            class: `pv-svg-edge pv-svg-arc pv-state-${st}`,
            fill: "none",
            d: `M ${x1} ${y1} Q ${mx} ${cy}, ${x2} ${y2}`,
            "stroke-dasharray": arc.dashed ? "5 3" : null,
            "marker-end": `url(#${markers[st]})`,
        }));

        if (arc.label) {
            const ly = (y1 + cy) / 2 + (pos === "top" ? -3 : 6);
            const lw = measureSvgPillWidth(arc.label, 28, 5.8, 10);
            svg.appendChild(svgEl("rect", {
                class: `pv-svg-edge-label-bg pv-state-${st}`,
                x: mx - lw / 2,
                y: ly - 7,
                width: lw,
                height: 15,
                rx: 4,
            }));
            svg.appendChild(svgEl("text", {
                class: "pv-svg-edge-label",
                x: mx,
                y: ly + 3.5,
                "text-anchor": "middle",
                "font-size": 9.5,
            }, arc.label));
        }
    }

    // Pointer badges
    for (const [idx, list] of topPtrs.entries()) {
        const box = boxes[idx];
        if (!box) continue;
        list.forEach((ptr, k) => {
            appendSvgPointerBadge(svg, box.cx, nodeY - k * 21, ptr.name, ptr.color, "top");
        });
    }
    for (const [idx, list] of botPtrs.entries()) {
        const box = boxes[idx];
        if (!box) continue;
        list.forEach((ptr, k) => {
            appendSvgPointerBadge(svg, box.cx, nodeY + nodeH + k * 21, ptr.name, ptr.color, "bottom");
        });
    }

    return svg;
}

function renderLinkedListView(view) {
    const wrap = el("div", "pv-view pv-view-ll");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));

    if (Array.isArray(view.lists)) {
        const stack = el("div", "pv-ll-stack");
        for (const listSpec of view.lists) {
            const row = el("div", "pv-ll-row");
            if (listSpec.label) {
                row.appendChild(el("div", "pv-ll-row-label", listSpec.label));
            }
            const scroller = el("div", "pv-svg-scroll");
            scroller.appendChild(renderSingleLinkedList(listSpec));
            row.appendChild(scroller);
            stack.appendChild(row);
        }
        wrap.appendChild(stack);
        return wrap;
    }

    const scroller = el("div", "pv-svg-scroll");
    scroller.appendChild(renderSingleLinkedList(view));
    wrap.appendChild(scroller);
    return wrap;
}

function renderBarsView(view) {
    const wrap = el("div", "pv-view pv-view-bars");
    if (view.label) wrap.appendChild(el("div", "pv-view-label", view.label));

    const rawItems = Array.isArray(view.items) ? view.items : [];
    if (rawItems.length === 0) {
        wrap.appendChild(el("span", "pv-queue-empty", view.emptyText ?? "Empty"));
        return wrap;
    }

    const items = rawItems.map((it) => (it && typeof it === "object" ? it : { value: Number(it) || 0 }));
    const pointers = Array.isArray(view.pointers) ? view.pointers : [];
    const overlays = Array.isArray(view.overlays) ? view.overlays : [];

    const maxVal = Math.max(
        1,
        Number(view.maxValue) || 0,
        ...items.map((it) => Math.max(0, Number(it.value) || 0) + Math.max(0, Number(it.water) || 0)),
        ...overlays.map((ov) => Math.max(0, Number(ov.height) || 0))
    );

    const topPtrs = new Map();
    const botPtrs = new Map();
    let maxTopPtrs = 0;
    let maxBotPtrs = 0;
    for (const ptr of pointers) {
        const isBot = ptr.position === "bottom";
        const bucket = isBot ? botPtrs : topPtrs;
        if (!bucket.has(ptr.index)) bucket.set(ptr.index, []);
        bucket.get(ptr.index).push(ptr);
        const len = bucket.get(ptr.index).length;
        if (isBot) maxBotPtrs = Math.max(maxBotPtrs, len);
        else maxTopPtrs = Math.max(maxTopPtrs, len);
    }

    const barW = 30;
    const gap = 12;
    const padLeft = 36;
    const padRight = 20;
    const plotH = 148;
    const padTop = 26 + maxTopPtrs * 20;
    const padBottom = 34 + maxBotPtrs * 20;
    const plotW = items.length * barW + Math.max(0, items.length - 1) * gap;
    const width = Math.max(240, padLeft + plotW + padRight);
    const height = padTop + plotH + padBottom;
    const baseY = padTop + plotH;

    const yFor = (v) => baseY - (Math.max(0, Number(v) || 0) / maxVal) * plotH;
    const xFor = (idx) => padLeft + idx * (barW + gap);
    const cxFor = (idx) => xFor(idx) + barW / 2;

    const svg = svgEl("svg", {
        class: "pv-svg pv-svg-bars",
        viewBox: `0 0 ${width} ${height}`,
        width,
        height,
        role: "img",
        "aria-label": view.label || "Bar chart diagram",
    });

    // Horizontal Y-axis gridlines
    const ticks = [0, maxVal / 2, maxVal];
    ticks.forEach((tickVal, idx) => {
        const y = yFor(tickVal);
        svg.appendChild(svgEl("line", {
            class: idx === 0 ? "pv-svg-axis" : "pv-svg-gridline",
            x1: padLeft - 6,
            y1: y,
            x2: padLeft + plotW + 6,
            y2: y,
        }));
        const label = Number.isInteger(tickVal) ? String(tickVal) : tickVal.toFixed(1);
        svg.appendChild(svgEl("text", {
            class: "pv-svg-axis-label",
            x: padLeft - 10,
            y: y + 3.5,
            "text-anchor": "end",
            "font-size": 9.5,
        }, label));
    });

    // Bars + water columns
    items.forEach((item, idx) => {
        const st = normalizeState(item.state);
        const val = Math.max(0, Number(item.value) || 0);
        const water = Math.max(0, Number(item.water) || 0);
        const x = xFor(idx);
        const barH = (val / maxVal) * plotH;
        const barY = baseY - barH;

        svg.appendChild(svgEl("rect", {
            class: `pv-svg-bar pv-state-${st}`,
            x,
            y: val > 0 ? barY : baseY - 2,
            width: barW,
            height: val > 0 ? barH : 2,
            rx: 4,
        }));

        if (water > 0) {
            const wH = (water / maxVal) * plotH;
            const wY = barY - wH;
            svg.appendChild(svgEl("rect", {
                class: "pv-svg-water",
                x: x + 1,
                y: wY,
                width: barW - 2,
                height: wH,
                rx: 2,
            }));
            svg.appendChild(svgEl("line", {
                class: "pv-svg-water-top",
                x1: x + 1,
                y1: wY,
                x2: x + barW - 1,
                y2: wY,
            }));
            if (wH >= 14) {
                svg.appendChild(svgEl("text", {
                    class: "pv-svg-water-text",
                    x: cxFor(idx),
                    y: wY + wH / 2 + 3.5,
                    "text-anchor": "middle",
                    "font-size": 9.5,
                }, `+${water}`));
            }
        }

        const valLabelY = (water > 0 ? yFor(val + water) : barY) - 6;
        svg.appendChild(svgEl("text", {
            class: "pv-svg-bar-val",
            x: cxFor(idx),
            y: Math.max(12, valLabelY),
            "text-anchor": "middle",
            "font-size": 10.5,
        }, String(item.value ?? 0)));

        svg.appendChild(svgEl("text", {
            class: "pv-svg-bar-idx",
            x: cxFor(idx),
            y: baseY + 14,
            "text-anchor": "middle",
            "font-size": 10,
        }, item.label ?? idx));
    });

    // Shaded overlays (container area / active rectangle)
    for (const ov of overlays) {
        const from = Math.max(0, Math.min(items.length - 1, Number(ov.from) || 0));
        const to = Math.max(0, Math.min(items.length - 1, Number(ov.to) || 0));
        const lo = Math.min(from, to);
        const hi = Math.max(from, to);
        const ovH = Math.max(0, Number(ov.height) || 0);
        if (ovH <= 0) continue;

        const st = normalizeState(ov.state || "active");
        const mode = ov.mode === "container" ? "container" : "rect";
        const x1 = mode === "container" ? cxFor(lo) : xFor(lo);
        const x2 = mode === "container" ? cxFor(hi) : xFor(hi) + barW;
        const ovY = yFor(ovH);
        const ovPxH = Math.max(2, baseY - ovY);

        svg.appendChild(svgEl("rect", {
            class: `pv-svg-overlay pv-state-${st}`,
            x: x1,
            y: ovY,
            width: Math.max(4, x2 - x1),
            height: ovPxH,
            rx: 4,
            "stroke-dasharray": mode === "rect" ? "5 3" : null,
        }));

        if (ov.label) {
            const lw = measureSvgPillWidth(ov.label, 38, 6.2, 12);
            const rawMx = (x1 + x2) / 2;
            const mx = Math.max(padLeft + lw / 2, Math.min(padLeft + plotW - lw / 2, rawMx));
            const ly = Math.max(padTop + 10, ovY + Math.min(18, ovPxH / 2 + 4));
            svg.appendChild(svgEl("rect", {
                class: `pv-svg-overlay-pill pv-state-${st}`,
                x: mx - lw / 2,
                y: ly - 10,
                width: lw,
                height: 17,
                rx: 8,
            }));
            svg.appendChild(svgEl("text", {
                class: "pv-svg-overlay-text",
                x: mx,
                y: ly + 2,
                "text-anchor": "middle",
                "font-size": 10,
                "font-weight": 700,
            }, ov.label));
        }
    }

    // Pointers
    for (const [idx, list] of topPtrs.entries()) {
        if (idx < 0 || idx >= items.length) continue;
        list.forEach((ptr, k) => {
            appendSvgPointerBadge(svg, cxFor(idx), padTop - 2 - k * 20, ptr.name, ptr.color, "top");
        });
    }
    for (const [idx, list] of botPtrs.entries()) {
        if (idx < 0 || idx >= items.length) continue;
        list.forEach((ptr, k) => {
            appendSvgPointerBadge(svg, cxFor(idx), baseY + 18 + k * 20, ptr.name, ptr.color, "bottom");
        });
    }

    const scroller = el("div", "pv-svg-scroll");
    scroller.appendChild(svg);
    wrap.appendChild(scroller);
    return wrap;
}

const COMPACT_VIEW_TYPES = new Set(["kv", "map", "queue"]);

const VIEW_RENDERERS = {
    array: renderArrayView,
    queue: renderQueueView,
    grid: renderGridView,
    map: renderMapView,
    kv: renderKvView,
    tree: renderTreeView,
    "linked-list": renderLinkedListView,
    bars: renderBarsView,
    custom: renderCustomView,
};

/**
 * Mount the shared interactive trace player into container for a given demo definition.
 * @param {HTMLElement} container
 * @param {object} demo
 * @param {object} [options]
 * @returns {{ destroy: () => void }}
 */
export function mountPlayer(container, demo, options = {}) {
    container.innerHTML = "";
    const uid = ++playerUid;
    const isStageOnly = Boolean(demo.stageOnly);
    const problemTitle = options.problemTitle ?? demo.problemTitle ?? "";

    const approaches =
        Array.isArray(demo.approaches) && demo.approaches.length > 0
            ? demo.approaches
            : [{ name: null, subtitle: demo.subtitle, code: demo.code, trace: demo.trace }];

    const root = el("div", "pv-player");
    root.tabIndex = 0;
    root.setAttribute("role", "region");
    const ariaSubject = problemTitle || demo.title || `Problem ${demo.id}`;
    root.setAttribute("aria-label", `${ariaSubject} interactive visualization`);

    let steps = [];
    let currentIdx = 0;
    let timerId = null;
    let speedMs = SPEED_OPTIONS[1].ms;
    let activePresetIdx = 0;
    let activeApproachIdx = 0;
    let lastParsedInput = null;
    let resizeObserver = null;

    // Header + presets
    const header = el("div", "pv-header");
    const titleWrap = el("div", "pv-title-wrap");
    const subEl = el("p", "pv-subtitle");
    titleWrap.appendChild(subEl);
    header.appendChild(titleWrap);

    const headerRight = el("div", "pv-header-right");
    const statusPill = el("span", "pv-status-pill", "READY");
    statusPill.classList.toggle("hidden", isStageOnly);
    headerRight.appendChild(statusPill);

    const presetRow = el("div", "pv-presets");
    presetRow.setAttribute("role", "group");
    presetRow.setAttribute("aria-label", "Preset examples");
    const presetButtons = [];
    demo.presets.forEach((preset, idx) => {
        const btn = el("button", "pv-preset-btn", preset.name ?? preset.label ?? `Preset ${idx + 1}`);
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(idx === activePresetIdx));
        btn.addEventListener("click", () => applyPreset(idx));
        presetRow.appendChild(btn);
        presetButtons.push(btn);
    });
    if (presetButtons.length > 0) headerRight.appendChild(presetRow);
    header.appendChild(headerRight);
    root.appendChild(header);

    const approachButtons = [];
    if (approaches.length > 1) {
        const approachBar = el("div", "pv-approach-bar");
        approachBar.setAttribute("role", "group");
        approachBar.setAttribute("aria-label", "Solution approach");
        approaches.forEach((app, idx) => {
            const btn = el("button", "pv-approach-btn", app.name || `Approach ${idx + 1}`);
            btn.type = "button";
            btn.classList.toggle("is-active", idx === activeApproachIdx);
            btn.setAttribute("aria-pressed", String(idx === activeApproachIdx));
            btn.addEventListener("click", () => selectApproach(idx));
            approachBar.appendChild(btn);
            approachButtons.push(btn);
        });
        root.appendChild(approachBar);
    }

    // Input form
    const form = el("form", "pv-form");
    form.id = `pv-form-${uid}`;
    const fieldInputs = new Map();
    for (const field of demo.fields) {
        const fieldKey = field.key ?? field.name;
        const group = el("label", "pv-field");
        group.appendChild(el("span", "pv-field-label", field.label));
        const input = el("input", "pv-field-input");
        input.type = field.type === "number" ? "number" : "text";
        if (field.min !== undefined) input.min = String(field.min);
        if (field.max !== undefined) input.max = String(field.max);
        if (field.placeholder) input.placeholder = field.placeholder;
        group.appendChild(input);
        form.appendChild(group);
        fieldInputs.set(fieldKey, { field, input });
    }

    const formActions = el("div", "pv-form-actions");
    const runBtn = el("button", "pv-run-btn", "Run");
    runBtn.type = "submit";
    formActions.appendChild(runBtn);

    const randomBtn = el("button", "pv-ctrl-btn pv-random-btn", "🎲 Random");
    randomBtn.type = "button";
    randomBtn.title = "Generate a random visualization example";
    formActions.appendChild(randomBtn);
    form.appendChild(formActions);
    root.appendChild(form);

    const errorBox = el("div", "pv-error hidden");
    errorBox.id = `pv-err-${uid}`;
    errorBox.setAttribute("role", "alert");
    errorBox.setAttribute("aria-live", "assertive");
    root.appendChild(errorBox);

    // Playback toolbar
    const controls = el("div", "pv-controls");
    const primaryRow = el("div", "pv-controls-primary");
    const prevBtn = el("button", "pv-ctrl-btn pv-btn-prev");
    prevBtn.setAttribute("aria-label", "Previous step");
    prevBtn.appendChild(document.createTextNode("◀"));
    prevBtn.appendChild(el("span", "pv-btn-label", " Prev"));

    const playBtn = el("button", "pv-ctrl-btn pv-ctrl-primary pv-btn-play");
    playBtn.setAttribute("aria-label", "Play");
    const playIcon = el("span", "pv-play-icon", "▶");
    const playText = el("span", "pv-btn-label", " Play");
    playBtn.appendChild(playIcon);
    playBtn.appendChild(playText);

    const nextBtn = el("button", "pv-ctrl-btn pv-btn-next");
    nextBtn.setAttribute("aria-label", "Next step");
    nextBtn.appendChild(el("span", "pv-btn-label", "Next "));
    nextBtn.appendChild(document.createTextNode("▶"));

    const stepLabel = el("span", "pv-step-counter", "0 / 0");

    const moreBtn = el("button", "pv-ctrl-btn pv-more-btn", "⚙");
    moreBtn.type = "button";
    moreBtn.setAttribute("aria-expanded", "false");
    moreBtn.setAttribute("aria-controls", `pv-more-${uid}`);
    moreBtn.setAttribute("aria-label", "More playback settings");
    moreBtn.title = "Playback settings";
    moreBtn.addEventListener("click", () => {
        const open = controls.classList.toggle("is-more-open");
        moreBtn.setAttribute("aria-expanded", String(open));
    });

    [prevBtn, playBtn, nextBtn].forEach((b) => {
        b.type = "button";
        primaryRow.appendChild(b);
    });
    primaryRow.appendChild(stepLabel);
    primaryRow.appendChild(moreBtn);
    controls.appendChild(primaryRow);

    const secondaryRow = el("div", "pv-controls-secondary");
    secondaryRow.id = `pv-more-${uid}`;

    const resetBtn = el("button", "pv-ctrl-btn", "⏮ Reset");
    resetBtn.type = "button";
    secondaryRow.appendChild(resetBtn);

    const sliderWrap = el("div", "pv-slider-wrap");
    const slider = el("input", "pv-slider");
    slider.type = "range";
    slider.min = "0";
    slider.max = "0";
    slider.value = "0";
    slider.setAttribute("aria-label", "Visualization step");
    sliderWrap.appendChild(slider);
    secondaryRow.appendChild(sliderWrap);

    const speedSelect = el("select", "pv-speed-select");
    speedSelect.ariaLabel = "Playback speed";
    SPEED_OPTIONS.forEach((opt) => {
        const option = el("option", "", opt.label);
        option.value = String(opt.ms);
        if (opt.ms === speedMs) option.selected = true;
        speedSelect.appendChild(option);
    });
    secondaryRow.appendChild(speedSelect);

    let isCssFullscreen = false;
    let inputsCollapsed = false;

    let inputsToggleBtn = null;
    function setInputsCollapsed(collapsed) {
        inputsCollapsed = Boolean(collapsed);
        form.classList.toggle("is-collapsed", inputsCollapsed);
        if (inputsToggleBtn) {
            inputsToggleBtn.setAttribute("aria-expanded", String(!inputsCollapsed));
            inputsToggleBtn.textContent = inputsCollapsed ? "Inputs ▸" : "Inputs ▾";
        }
    }

    if (demo.fields.length > 0) {
        inputsToggleBtn = el("button", "pv-ctrl-btn pv-inputs-toggle", "Inputs ▾");
        inputsToggleBtn.type = "button";
        inputsToggleBtn.setAttribute("aria-expanded", "true");
        inputsToggleBtn.setAttribute("aria-controls", form.id);
        inputsToggleBtn.title = "Show or hide input fields";
        inputsToggleBtn.addEventListener("click", () => setInputsCollapsed(!inputsCollapsed));
        secondaryRow.appendChild(inputsToggleBtn);
    }

    const fsBtn = el("button", "pv-ctrl-btn pv-fullscreen-btn", "⛶ Fullscreen");
    fsBtn.type = "button";
    fsBtn.setAttribute("aria-pressed", "false");
    fsBtn.title = "Toggle fullscreen visualization";
    secondaryRow.appendChild(fsBtn);

    const shareBtn = el("button", "pv-ctrl-btn pv-share-btn", "🔗 Share");
    shareBtn.type = "button";
    shareBtn.title = "Copy link to this step";
    shareBtn.addEventListener("click", async () => {
        const params = new URLSearchParams();
        const appIdx = options.approachIndex ?? activeApproachIdx;
        if (appIdx > 0) params.set("approach", String(appIdx));
        if (activePresetIdx >= 0) {
            params.set("preset", String(activePresetIdx));
        } else if (lastParsedInput !== null) {
            try {
                params.set("in", JSON.stringify(lastParsedInput));
            } catch {
                // Skip non-serializable input
            }
        }
        params.set("step", String(currentIdx));
        const base = `${window.location.origin}${window.location.pathname}`;
        const url = `${base}#/${demo.id}?${params.toString()}`;
        try {
            await navigator.clipboard.writeText(url);
            shareBtn.textContent = "Copied!";
        } catch {
            shareBtn.textContent = "Failed";
        }
        setTimeout(() => {
            shareBtn.textContent = "🔗 Share";
        }, 1500);
    });
    secondaryRow.appendChild(shareBtn);

    const kbdHint = el("span", "pv-kbd-hint", "Focus player: ←/→ step · Space play");
    secondaryRow.appendChild(kbdHint);
    controls.appendChild(secondaryRow);
    root.appendChild(controls);

    // Main stage: full-width atelier canvas (views + accessible step summary)
    const stage = el("div", "pv-stage");
    stage.classList.toggle("pv-stage-canvas", isStageOnly);

    const staleBanner = el("div", "pv-stale-banner hidden", "Showing previous valid run — fix input above to update");
    staleBanner.setAttribute("role", "status");
    stage.appendChild(staleBanner);

    const stepBox = el("div", isStageOnly ? "pv-step-box pv-step-box-sr" : "pv-step-box");
    stepBox.id = `pv-summary-${uid}`;
    const stepTitle = el("div", "pv-step-title");
    const stepNote = el("div", "pv-step-note");
    const varsRow = el("div", "pv-vars-row");
    stepBox.appendChild(stepTitle);
    stepBox.appendChild(stepNote);
    stepBox.appendChild(varsRow);

    const liveAnnouncer = el("div", "sr-only");
    liveAnnouncer.setAttribute("aria-live", "polite");
    liveAnnouncer.setAttribute("aria-atomic", "true");
    root.appendChild(liveAnnouncer);

    const viewsHost = el("div", "pv-views-host");
    viewsHost.setAttribute("role", "region");
    viewsHost.setAttribute("aria-label", "Interactive visualization stage");
    stage.appendChild(viewsHost);
    const panHint = el("div", "pv-pan-hint", "Scroll horizontally (or focus stage and press ←/→) to pan");
    if (isStageOnly) {
        stage.appendChild(panHint);
    }
    stage.appendChild(stepBox);

    function renderApproachChrome() {
        const active = approaches[activeApproachIdx];
        const subtitle = active.subtitle ?? demo.subtitle ?? "";
        subEl.innerHTML = subtitle ? renderRichInline(subtitle) : "";
        subEl.classList.toggle("hidden", !subtitle);
        titleWrap.classList.toggle("hidden", !subtitle);
    }

    renderApproachChrome();

    root.appendChild(stage);
    container.appendChild(root);

    function syncScrollableState() {
        if (!isStageOnly) return;
        const isOverflow = viewsHost.scrollWidth > viewsHost.clientWidth + 2;
        stage.classList.toggle("is-scrollable", isOverflow);
        viewsHost.tabIndex = isOverflow ? 0 : -1;
    }

    function isFullscreenActive() {
        return document.fullscreenElement === root || isCssFullscreen;
    }

    function syncFullscreenUi() {
        const active = isFullscreenActive();
        root.classList.toggle("is-fullscreen", active);
        container.classList.toggle("has-fullscreen-player", active);
        fsBtn.setAttribute("aria-pressed", String(active));
        fsBtn.textContent = active ? "✕ Exit" : "⛶ Fullscreen";
        if (active) setInputsCollapsed(true);
        requestAnimationFrame(onViewportLayoutChange);
    }

    fsBtn.addEventListener("click", () => {
        if (isFullscreenActive()) {
            if (document.fullscreenElement === root && typeof document.exitFullscreen === "function") {
                document.exitFullscreen().catch(() => {
                    isCssFullscreen = false;
                    syncFullscreenUi();
                });
            } else {
                isCssFullscreen = false;
                syncFullscreenUi();
            }
        } else if (typeof root.requestFullscreen === "function") {
            root.requestFullscreen().catch(() => {
                isCssFullscreen = true;
                syncFullscreenUi();
            });
        } else {
            isCssFullscreen = true;
            syncFullscreenUi();
        }
    });
    document.addEventListener("fullscreenchange", syncFullscreenUi);

    function scrollActiveItemsIntoView() {
        const scrollers = viewsHost.querySelectorAll(
            ".pv-queue-lane, .pv-queue-wrap, .pv-grid-scroll, .pv-array-row, .pv-svg-scroll"
        );
        for (const scroller of scrollers) {
            if (scroller.scrollWidth <= scroller.clientWidth + 2) continue;
            const activeMatches = scroller.querySelectorAll(".pv-state-active");
            const fallbackMatches =
                activeMatches.length > 0
                    ? activeMatches
                    : scroller.querySelectorAll(".pv-state-highlight, .pv-state-found");
            if (fallbackMatches.length === 0) continue;
            const target = fallbackMatches[fallbackMatches.length - 1];
            const sRect = scroller.getBoundingClientRect();
            const tRect = target.getBoundingClientRect();
            const offsetLeft = tRect.left - sRect.left + scroller.scrollLeft;
            const centeredLeft = offsetLeft - (scroller.clientWidth - tRect.width) / 2;
            const rightSafeLeft = offsetLeft + tRect.width + 12 - scroller.clientWidth;
            const desiredLeft = Math.max(centeredLeft, rightSafeLeft);
            const clampedLeft = Math.max(0, Math.min(desiredLeft, scroller.scrollWidth - scroller.clientWidth));
            scroller.scrollLeft = clampedLeft;
        }
    }

    function onViewportLayoutChange() {
        if (isStageOnly) syncScrollableState();
        else scrollActiveItemsIntoView();
    }

    if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(onViewportLayoutChange);
        resizeObserver.observe(viewsHost);
    }
    window.addEventListener("resize", onViewportLayoutChange);

    function plainStepSummary(step) {
        if (!step) return "";
        const title = stripInlineMarkup(step.title || `Step ${currentIdx + 1}`);
        const note = step.note ? stripInlineMarkup(step.note) : "";
        const total = steps.length;
        return `Step ${currentIdx + 1} of ${total}: ${title}${note ? ". " + note : ""}`;
    }

    function announceStep() {
        const step = steps[currentIdx];
        if (!step) return;
        liveAnnouncer.textContent = plainStepSummary(step);
    }

    function clearFieldErrors() {
        for (const { input } of fieldInputs.values()) {
            input.removeAttribute("aria-invalid");
            input.removeAttribute("aria-describedby");
        }
    }

    function stopPlay() {
        if (timerId !== null) {
            clearInterval(timerId);
            timerId = null;
        }
        playIcon.textContent = "▶";
        playText.textContent = " Play";
        playBtn.setAttribute("aria-label", "Play");
    }

    function startPlay() {
        if (steps.length <= 1) return;
        stopPlay();
        if (currentIdx >= steps.length - 1) {
            currentIdx = 0;
            renderStep();
        }
        playIcon.textContent = "⏸";
        playText.textContent = " Pause";
        playBtn.setAttribute("aria-label", "Pause");
        timerId = setInterval(() => {
            if (currentIdx < steps.length - 1) {
                currentIdx += 1;
                renderStep();
                if (currentIdx >= steps.length - 1) {
                    stopPlay();
                    announceStep();
                }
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
        slider.setAttribute("aria-valuetext", total ? `Step ${currentIdx + 1} of ${total}` : "No steps");
        stepLabel.textContent = total ? `${currentIdx + 1} / ${total}` : "0 / 0";
        prevBtn.disabled = currentIdx <= 0;
        resetBtn.disabled = currentIdx <= 0;
        nextBtn.disabled = currentIdx >= total - 1;
        playBtn.disabled = total <= 1;

        const isComplete = total > 1 && currentIdx === total - 1;
        stepBox.classList.toggle("is-complete", isComplete);
        statusPill.classList.remove("is-active", "is-complete");
        if (total === 0) {
            statusPill.textContent = "READY";
        } else if (isComplete) {
            statusPill.textContent = "COMPLETE ✓";
            statusPill.classList.add("is-complete");
        } else {
            statusPill.textContent = currentIdx === 0 ? "INTRO" : "IN PROGRESS";
            statusPill.classList.add("is-active");
        }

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
        const views = Array.isArray(step.views) ? step.views : [];
        if (isStageOnly) {
            for (const view of views) {
                const renderer = VIEW_RENDERERS[view.type];
                if (renderer) viewsHost.appendChild(renderer(view));
            }
            const svg = viewsHost.querySelector("svg");
            if (svg) {
                svg.setAttribute("aria-label", plainStepSummary(step));
                svg.setAttribute("aria-describedby", stepBox.id);
            }
            requestAnimationFrame(syncScrollableState);
            return;
        }
        const shortArrays = [];
        const primary = [];
        const compact = [];
        for (const view of views) {
            const renderer = VIEW_RENDERERS[view.type];
            if (!renderer) continue;
            const node = renderer(view);
            const isShortArray =
                view.type === "array" && Array.isArray(view.items) && view.items.length <= 10;
            if (isShortArray) shortArrays.push(node);
            else if (COMPACT_VIEW_TYPES.has(view.type)) compact.push(node);
            else primary.push(node);
        }
        const shortPairCount = shortArrays.length - (shortArrays.length % 2);
        shortArrays.forEach((node, idx) => {
            node.classList.add(idx < shortPairCount ? "pv-view-pair" : "pv-view-full");
            viewsHost.appendChild(node);
        });
        for (const node of primary) {
            node.classList.add("pv-view-full");
            viewsHost.appendChild(node);
        }
        const pairCount = compact.length - (compact.length % 2);
        compact.forEach((node, idx) => {
            node.classList.add(idx < pairCount ? "pv-view-pair" : "pv-view-full");
            viewsHost.appendChild(node);
        });
        requestAnimationFrame(onViewportLayoutChange);
    }

    function runTrace(inputObj, { precomputedSteps = null, announce = false } = {}) {
        stopPlay();
        errorBox.classList.add("hidden");
        errorBox.textContent = "";
        try {
            const result = precomputedSteps ?? approaches[activeApproachIdx].trace(inputObj);
            if (!Array.isArray(result) || result.length === 0) {
                throw new Error("trace() did not produce any steps.");
            }
            lastParsedInput = structuredClone(inputObj);
            stage.classList.remove("is-stale");
            staleBanner.classList.add("hidden");
            steps = result;
            currentIdx = 0;
            renderStep();
            if (announce) announceStep();
        } catch (err) {
            setInputsCollapsed(false);
            errorBox.textContent = err instanceof Error ? err.message : String(err);
            errorBox.classList.remove("hidden");
            if (steps.length > 0) {
                stage.classList.add("is-stale");
                staleBanner.classList.remove("hidden");
            }
        }
    }

    function selectApproach(idx) {
        if (idx === activeApproachIdx || idx < 0 || idx >= approaches.length) return;
        activeApproachIdx = idx;
        approachButtons.forEach((b, i) => {
            const active = i === idx;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
        });
        renderApproachChrome();
        if (lastParsedInput !== null) {
            runTrace(lastParsedInput, { announce: true });
        }
    }

    function applyPreset(idx, { announce = false } = {}) {
        const preset = demo.presets[idx];
        if (!preset) return;
        activePresetIdx = idx;
        presetButtons.forEach((b, i) => {
            const active = i === idx;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
        });
        clearFieldErrors();
        for (const [key, { field, input }] of fieldInputs.entries()) {
            input.value = formatFieldValue(field, preset.input?.[key]);
        }
        runTrace(structuredClone(preset.input), { announce });
    }

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        stopPlay();
        activePresetIdx = -1;
        presetButtons.forEach((b) => {
            b.classList.remove("is-active");
            b.setAttribute("aria-pressed", "false");
        });
        clearFieldErrors();
        let invalidInput = null;
        try {
            const parsed = {};
            for (const [key, { field, input }] of fieldInputs.entries()) {
                invalidInput = input;
                parsed[key] = parseFieldValue(field, input.value);
            }
            invalidInput = null;
            runTrace(parsed, { announce: true });
            if (
                errorBox.classList.contains("hidden") &&
                window.matchMedia &&
                window.matchMedia("(max-width: 640px)").matches
            ) {
                setInputsCollapsed(true);
            }
        } catch (err) {
            setInputsCollapsed(false);
            errorBox.textContent = err instanceof Error ? err.message : String(err);
            errorBox.classList.remove("hidden");
            if (invalidInput) {
                invalidInput.setAttribute("aria-invalid", "true");
                invalidInput.setAttribute("aria-describedby", errorBox.id);
                invalidInput.focus();
            }
            if (steps.length > 0) {
                stage.classList.add("is-stale");
                staleBanner.classList.remove("hidden");
            }
        }
    });

    randomBtn.addEventListener("click", () => {
        stopPlay();
        activePresetIdx = -1;
        presetButtons.forEach((b) => {
            b.classList.remove("is-active");
            b.setAttribute("aria-pressed", "false");
        });
        clearFieldErrors();
        const { input: nextInput, steps: precomputed } = generateValidRandomInput({
            demo,
            approach: approaches[activeApproachIdx],
            fields: demo.fields,
            presets: demo.presets,
            lastInput: lastParsedInput,
        });
        for (const [key, { field, input }] of fieldInputs.entries()) {
            input.value = formatFieldValue(field, nextInput?.[key]);
        }
        runTrace(nextInput, { precomputedSteps: precomputed, announce: true });
    });

    resetBtn.addEventListener("click", () => {
        stopPlay();
        currentIdx = 0;
        renderStep();
        announceStep();
    });
    prevBtn.addEventListener("click", () => {
        stopPlay();
        if (currentIdx > 0) {
            currentIdx -= 1;
            renderStep();
            announceStep();
        }
    });
    nextBtn.addEventListener("click", () => {
        stopPlay();
        if (currentIdx < steps.length - 1) {
            currentIdx += 1;
            renderStep();
            announceStep();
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

    function onKeyDown(e) {
        if (e.key === "Escape" && isCssFullscreen) {
            e.preventDefault();
            isCssFullscreen = false;
            syncFullscreenUi();
            return;
        }
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
        const target = e.target;
        if (target && target.closest && target.closest('INPUT, TEXTAREA, SELECT, BUTTON, A, [contenteditable="true"]')) {
            return;
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            const scroller = target && target.closest ? target.closest(".pv-views-host, .pv-svg-scroll, .pv-grid-scroll, .pv-queue-wrap") : null;
            if (scroller && scroller.scrollWidth > scroller.clientWidth + 2) {
                return;
            }
            e.preventDefault();
            if (e.key === "ArrowLeft") prevBtn.click();
            else nextBtn.click();
        } else if (e.key === " ") {
            e.preventDefault();
            togglePlay();
        }
    }
    root.addEventListener("keydown", onKeyDown);

    const initState = options.initialState;
    const initApplies =
        initState &&
        (initState.approach === null ||
            options.approachIndex === undefined ||
            approaches.length > 1 ||
            initState.approach === options.approachIndex);

    if (initApplies && initState.approach !== null && initState.approach < approaches.length) {
        activeApproachIdx = initState.approach;
        approachButtons.forEach((b, i) => {
            const active = i === activeApproachIdx;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
        });
        renderApproachChrome();
    }

    let initialized = false;
    if (initApplies && initState.inputsJson) {
        try {
            const parsedInit = JSON.parse(initState.inputsJson);
            if (parsedInit && typeof parsedInit === "object") {
                activePresetIdx = -1;
                presetButtons.forEach((b) => {
                    b.classList.remove("is-active");
                    b.setAttribute("aria-pressed", "false");
                });
                for (const [key, { field, input }] of fieldInputs.entries()) {
                    input.value = formatFieldValue(field, parsedInit[key]);
                }
                runTrace(parsedInit);
                if (steps.length > 0 && errorBox.classList.contains("hidden")) {
                    initialized = true;
                }
            }
        } catch {
            // Fall back to preset below
        }
    }

    if (!initialized && demo.presets.length > 0) {
        const startPreset =
            initApplies && initState.preset !== null && initState.preset < demo.presets.length
                ? initState.preset
                : activePresetIdx;
        applyPreset(startPreset);
    }

    if (initApplies && initState.step !== null && steps.length > 0) {
        currentIdx = Math.max(0, Math.min(initState.step, steps.length - 1));
        renderStep();
    }

    return {
        destroy() {
            stopPlay();
            root.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("resize", onViewportLayoutChange);
            document.removeEventListener("fullscreenchange", syncFullscreenUi);
            if (isCssFullscreen) {
                isCssFullscreen = false;
                root.classList.remove("is-fullscreen");
                container.classList.remove("has-fullscreen-player");
            }
            if (resizeObserver) {
                resizeObserver.disconnect();
                resizeObserver = null;
            }
            container.innerHTML = "";
        },
    };
}
