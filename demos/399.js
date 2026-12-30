/**
 * Interactive atelier SVG visualization for LeetCode #399: Evaluate Division.
 * Grounded strictly in `0/399. Evaluate Division.md`:
 *   - map<string, vector<pair<string, double>>> adj;
 *   - Adds forward (a->b, v), inverse (b->a, 1/v), and identity (a->a, 1), (b->b, 1) edges
 *   - For each query: early exit if adj[numerator].size() == 0
 *   - BFS with map<string, bool> visited and queue<pair<string, double>> bfsQueue
 *   - Pushes {numerator, 1} without pre-marking visited[numerator]
 *   - Returns accumulated ratio current.second on match, else -1.0
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 180;

function fmtNum(val) {
    if (!Number.isFinite(val)) return String(val);
    if (Math.abs(val) < 1e-12) return "0";
    const rounded = Math.round(val * 10000) / 10000;
    if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
        return String(Math.round(rounded));
    }
    return String(Number(rounded.toFixed(4)));
}

function fmtRet(val) {
    if (val === null || val === undefined) return "?";
    if (val === -1) return "-1.0";
    const rounded = Math.round(val * 100000) / 100000;
    if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
        return `${Math.round(rounded)}.0`;
    }
    return String(Number(rounded.toFixed(4)));
}

function parseEquations(raw) {
    const str = String(raw ?? "").trim();
    if (!str) {
        throw new Error("equations must contain at least one entry like a/b=2.");
    }
    const parts = str.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length === 0) {
        throw new Error("equations must contain at least one entry like a/b=2.");
    }
    if (parts.length > 10) {
        throw new Error("Please enter at most 10 equations for clear graph layout.");
    }
    const equations = [];
    const values = [];
    const varRe = /^[A-Za-z0-9_]+$/;
    for (const part of parts) {
        const m = part.match(/^([A-Za-z0-9_]+)\s*\/\s*([A-Za-z0-9_]+)\s*=\s*(-?\d+(?:\.\d+)?)$/);
        if (!m) {
            throw new Error(`Invalid equation "${part}". Use format like a/b=2 or bc/cd=5.`);
        }
        const a = m[1];
        const b = m[2];
        const v = Number(m[3]);
        if (!varRe.test(a) || !varRe.test(b)) {
            throw new Error(`Invalid variable name in "${part}".`);
        }
        if (!Number.isFinite(v) || Math.abs(v) < 1e-12) {
            throw new Error(`Equation value in "${part}" must be a non-zero number.`);
        }
        if (a === b && Math.abs(v - 1) > 1e-9) {
            throw new Error(`Self-equation "${part}" must equal 1.`);
        }
        equations.push([a, b]);
        values.push(v);
    }
    return { equations, values };
}

function parseQueries(raw) {
    const str = String(raw ?? "").trim();
    if (!str) {
        throw new Error("queries must contain at least one entry like a/c.");
    }
    const parts = str.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length === 0) {
        throw new Error("queries must contain at least one entry like a/c.");
    }
    if (parts.length > 10) {
        throw new Error("Please enter at most 10 queries.");
    }
    const queries = [];
    for (const part of parts) {
        const m = part.match(/^([A-Za-z0-9_]+)\s*\/\s*([A-Za-z0-9_]+)$/);
        if (!m) {
            throw new Error(`Invalid query "${part}". Use format like a/c.`);
        }
        queries.push([m[1], m[2]]);
    }
    return queries;
}

function computeNodePositions(nodes, cx, cy, rx, ry) {
    const n = nodes.length;
    const pos = new Map();
    if (n === 0) return pos;
    if (n === 1) {
        pos.set(nodes[0], [cx, cy]);
        return pos;
    }
    if (n === 2) {
        pos.set(nodes[0], [cx - Math.min(rx, 180), cy]);
        pos.set(nodes[1], [cx + Math.min(rx, 180), cy]);
        return pos;
    }
    if (n === 3) {
        pos.set(nodes[0], [cx - 210, cy + 44]);
        pos.set(nodes[1], [cx, cy - 58]);
        pos.set(nodes[2], [cx + 210, cy + 44]);
        return pos;
    }
    const startAngle = -Math.PI / 2 - (n === 4 ? Math.PI / 4 : 0);
    for (let i = 0; i < n; i += 1) {
        const ang = startAngle + (2 * Math.PI * i) / n;
        pos.set(nodes[i], [cx + rx * Math.cos(ang), cy + ry * Math.sin(ang)]);
    }
    return pos;
}

function edgeCurve(p0, p1, offset) {
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;
    const mx = (p0[0] + p1[0]) / 2 + nx * offset;
    const my = (p0[1] + p1[1]) / 2 + ny * offset;
    return [mx, my];
}

function trimPoint(from, toward, radius) {
    const dx = toward[0] - from[0];
    const dy = toward[1] - from[1];
    const dist = Math.hypot(dx, dy) || 1;
    return [from[0] + (dx / dist) * radius, from[1] + (dy / dist) * radius];
}

function renderEvaluateDivisionSvg(snap) {
    const { nodes, edges, queries, results } = snap;
    const W = 920;

    const graphY = 58;
    const graphH = 264;

    const midY = graphY + graphH + 12;
    const midH = 192;

    const qCount = queries.length;
    const qPerRow = Math.min(qCount, 5);
    const qRows = Math.max(1, Math.ceil(qCount / qPerRow));
    const retY = midY + midH + 12;
    const retH = 54 + qRows * 46;
    const totalH = retY + retH + 20;

    const svg = createAtelierCanvas(W, totalH, `Evaluate Division state: ${snap.badgeText}`);

    // 1. Header
    drawAtelierHeader(svg, {
        title: "399. Evaluate Division",
        subtitle: `|  ${snap.equationCount} eq, ${queries.length} queries  |  Weighted ratio BFS`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 2. Top Card: Weighted Ratio Graph
    drawCard(svg, 32, graphY, 856, graphH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: graphY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "adj"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 86, y: graphY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" },
            `(variables = ${nodes.length}, directed edges = ${snap.directedEdgeCount})`
        )
    );

    if (snap.activeQueryIdx !== null) {
        const [qn, qd] = queries[snap.activeQueryIdx];
        const qBadge = `query[${snap.activeQueryIdx}]: ${qn} / ${qd}`;
        const qW = Math.max(138, Math.min(240, Math.ceil(estTextWidth(qBadge, 11.5, true) + 26)));
        drawPill(svg, 868 - qW / 2, graphY + 18, qW, 24, qBadge, {
            fill: snap.queryOutcome === "found" ? PALETTE.emeraldBg : snap.queryOutcome === "missing" ? PALETTE.crimsonBg : PALETTE.brassBg,
            border: snap.queryOutcome === "found" ? PALETTE.emerald : snap.queryOutcome === "missing" ? PALETTE.crimson : PALETTE.brass,
            fg: snap.queryOutcome === "found" ? PALETTE.emerald : snap.queryOutcome === "missing" ? PALETTE.crimsonBright : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 11.2,
            fontWeight: 600,
        });
    } else {
        drawPill(svg, 800, graphY + 18, 136, 24, "BUILD GRAPH", {
            fill: PALETTE.tealBg,
            border: PALETTE.teal,
            fg: PALETTE.tealBright,
            fontFamily: FONT_UI,
            fontSize: 10.5,
            fontWeight: 700,
        });
    }

    const graphCx = 460;
    const graphCy = graphY + 148;
    const rx = nodes.length <= 4 ? 250 : nodes.length <= 6 ? 290 : 330;
    const ry = nodes.length <= 4 ? 72 : 84;
    const nodeR = nodes.length <= 6 ? 24 : nodes.length <= 9 ? 21 : 18;
    const pos = computeNodePositions(nodes, graphCx, graphCy, rx, ry);

    // Subtle dot grid inside graph area
    const activeEdgeKey = snap.activeEdgeKey;
    const buildEdgeKeys = snap.buildEdgeKeys || new Set();
    const pathEdgeKeys = snap.pathEdgeKeys || new Set();

    // Non-self directed edges (grouped so reverse pairs curve smoothly on opposite sides)
    const pairCount = new Map();
    for (const e of edges) {
        if (e.from === e.to) continue;
        const pairKey = [e.from, e.to].sort().join("\u0000");
        pairCount.set(pairKey, (pairCount.get(pairKey) || 0) + 1);
    }

    const edgeDrawList = [];
    for (const e of edges) {
        if (e.from === e.to) continue;
        const pFrom = pos.get(e.from);
        const pTo = pos.get(e.to);
        if (!pFrom || !pTo) continue;

        const key = `${e.from}->${e.to}`;
        const isPath = pathEdgeKeys.has(key);
        const isActive = activeEdgeKey === key;
        const isBuild = buildEdgeKeys.has(key);

        let stroke = PALETTE.borderStrong;
        let width = 1.4;
        let labelFill = PALETTE.cardInner;
        let labelBorder = PALETTE.border;
        let labelFg = PALETTE.textMuted;
        let dashed = null;
        let z = 0;

        if (isPath) {
            stroke = PALETTE.emerald;
            width = 2.8;
            labelFill = PALETTE.emeraldBg;
            labelBorder = PALETTE.emerald;
            labelFg = PALETTE.emerald;
            z = 3;
        } else if (isActive) {
            stroke = snap.activeEdgeTone === "crimson" ? PALETTE.crimson : PALETTE.brass;
            width = 2.6;
            labelFill = snap.activeEdgeTone === "crimson" ? PALETTE.crimsonBg : PALETTE.brassBg;
            labelBorder = stroke;
            labelFg = snap.activeEdgeTone === "crimson" ? PALETTE.crimsonBright : PALETTE.brassBright;
            dashed = snap.activeEdgeTone === "crimson" ? "5 4" : null;
            z = 2;
        } else if (isBuild) {
            stroke = PALETTE.teal;
            width = 2.3;
            labelFill = PALETTE.tealBg;
            labelBorder = PALETTE.teal;
            labelFg = PALETTE.tealBright;
            z = 1;
        }

        const curveOffset = 22;
        const ctrl = edgeCurve(pFrom, pTo, curveOffset);
        const start = trimPoint(pFrom, ctrl, nodeR + 2);
        const end = trimPoint(pTo, ctrl, nodeR + 4);
        const d = `M ${start[0]} ${start[1]} Q ${ctrl[0]} ${ctrl[1]} ${end[0]} ${end[1]}`;
        const mid = quadBezierPoint(start, ctrl, end, 0.5);

        edgeDrawList.push({ z, d, start, ctrl, end, mid, stroke, width, dashed, label: fmtNum(e.weight), labelFill, labelBorder, labelFg, isPath, isActive });
    }

    edgeDrawList.sort((a, b) => a.z - b.z);

    // Draw curves + arrowheads first
    for (const item of edgeDrawList) {
        if (item.isPath) {
            svg.appendChild(svgEl("path", { d: item.d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        } else if (item.isActive) {
            svg.appendChild(svgEl("path", { d: item.d, fill: "none", stroke: item.labelBorder === PALETTE.crimson ? PALETTE.crimsonGlow : PALETTE.brassGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        }
        svg.appendChild(svgEl("path", { d: item.d, fill: "none", stroke: item.stroke, "stroke-width": item.width, "stroke-dasharray": item.dashed, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(item.start, item.ctrl, item.end, 0.84), item.end, item.stroke, item.isPath || item.isActive ? 8.5 : 6.5, item.isPath || item.isActive ? 4.4 : 3.4);
    }

    // Active self-loop arcs (when traversing x -> x or building identity)
    if (snap.selfLoopNodes && snap.selfLoopNodes.size > 0) {
        for (const node of snap.selfLoopNodes) {
            const p = pos.get(node);
            if (!p) continue;
            const isMatchedSelf = activeEdgeKey === `${node}->${node}` && snap.activeEdgeTone === "emerald";
            const isBuildSelf = buildEdgeKeys.has(`${node}->${node}`);
            const stroke = isMatchedSelf ? PALETTE.emerald : isBuildSelf ? PALETTE.teal : snap.activeEdgeTone === "crimson" ? PALETTE.crimson : PALETTE.indigo;
            const lx = p[0];
            const ly = p[1] - nodeR;
            const d = `M ${lx - 9} ${ly + 2} C ${lx - 26} ${ly - 30}, ${lx + 26} ${ly - 30}, ${lx + 9} ${ly + 2}`;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke, "stroke-width": 2, "stroke-dasharray": isBuildSelf ? null : "4 3" }));
            drawArrowhead(svg, [lx + 15, ly - 10], [lx + 9, ly + 2], stroke, 7, 3.6);
            drawPill(svg, lx, ly - 26, 36, 15, "×1", {
                fill: PALETTE.cardInner,
                border: stroke,
                fg: stroke,
                fontFamily: FONT_MONO,
                fontSize: 9,
                fontWeight: 700,
                strokeWidth: 1.1,
            });
        }
    }

    // Draw edge ratio pills on top of curves (lower clutter)
    for (const item of edgeDrawList) {
        const lw = Math.max(28, Math.min(54, Math.ceil(estTextWidth(item.label, 9.6, true) + 12)));
        drawPill(svg, item.mid[0], item.mid[1], lw, 17, item.label, {
            fill: item.labelFill,
            border: item.labelBorder,
            fg: item.labelFg,
            fontFamily: FONT_MONO,
            fontSize: 9.6,
            fontWeight: item.isPath || item.isActive ? 700 : 600,
            strokeWidth: item.isPath || item.isActive ? 1.4 : 1,
        });
    }

    // Draw nodes on top layer
    if (nodes.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                { x: graphCx, y: graphCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" },
                "empty adjacency list"
            )
        );
    }

    for (const name of nodes) {
        const [nx, ny] = pos.get(name);
        const isCurrent = snap.currentNode === name;
        const isTarget = snap.targetNode === name;
        const isSource = snap.sourceNode === name;
        const isFoundNode = isTarget && snap.queryOutcome === "found";
        const isVisited = snap.visitedSet.has(name);
        const isQueued = snap.queuedSet.has(name);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.5;

        if (isFoundNode) {
            svg.appendChild(svgEl("circle", { cx: nx, cy: ny, r: nodeR + 6, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.4;
        } else if (isCurrent) {
            svg.appendChild(svgEl("circle", { cx: nx, cy: ny, r: nodeR + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.3;
        } else if (isQueued) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.0;
        } else if (isVisited) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.7;
        } else if (isTarget && snap.activeQueryIdx !== null) {
            border = PALETTE.emerald;
            bw = 1.8;
        } else if (isSource && snap.activeQueryIdx !== null) {
            border = PALETTE.brass;
            bw = 1.8;
        }

        svg.appendChild(svgEl("circle", { cx: nx, cy: ny, r: nodeR, fill, stroke: border, "stroke-width": bw }));

        if (isFoundNode) {
            drawVectorIcon(svg, nx + nodeR - 4, ny - nodeR + 4, "check", PALETTE.emerald, 0.72);
        }

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: nx,
                    y: ny,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(name, nodeR * 1.65, 13.5, 8.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                name
            )
        );

        const prodVal = snap.nodeProducts.get(name);
        if (prodVal !== undefined) {
            const pTxt = `=${fmtNum(prodVal)}`;
            const pw = Math.max(38, Math.ceil(estTextWidth(pTxt, 9.2, true) + 12));
            drawPill(svg, nx, ny + nodeR + 12, pw, 16, pTxt, {
                fill: isFoundNode ? PALETTE.emeraldBg : isCurrent ? PALETTE.brassBg : PALETTE.card,
                border: isFoundNode ? PALETTE.emerald : isCurrent ? PALETTE.brass : isQueued ? PALETTE.teal : PALETTE.indigo,
                fg: isFoundNode ? PALETTE.emerald : isCurrent ? PALETTE.brassBright : isQueued ? PALETTE.tealBright : PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
                fontWeight: 700,
                strokeWidth: 1.1,
            });
        } else if (isTarget && snap.activeQueryIdx !== null) {
            drawPill(svg, nx, ny + nodeR + 12, 46, 15, "GOAL", {
                fill: PALETTE.card,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_UI,
                fontSize: 8.2,
                fontWeight: 700,
                strokeWidth: 1.1,
            });
        }
    }

    // Unknown numerator / denominator notice badge inside graph card
    if (snap.missingVarNote) {
        const mw = Math.max(220, Math.min(460, Math.ceil(estTextWidth(snap.missingVarNote, 11, true) + 30)));
        drawPill(svg, graphCx, graphY + graphH - 18, mw, 22, snap.missingVarNote, {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 10.6,
            fontWeight: 600,
            icon: "cross",
            iconScale: 0.78,
        });
    } else if (snap.legendNote) {
        svg.appendChild(
            svgEl(
                "text",
                { x: 52, y: graphY + graphH - 14, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.2, "dominant-baseline": "central" },
                snap.legendNote
            )
        );
    }

    // 3. Middle Left Card: Equation / Query Inspector
    const leftTone = snap.inspectorTone === "emerald" ? PALETTE.emerald : snap.inspectorTone === "crimson" ? PALETTE.crimson : snap.inspectorTone === "teal" ? PALETTE.teal : snap.inspectorTone === "brass" ? PALETTE.brass : PALETTE.border;
    drawCard(svg, 32, midY, 420, midH, leftTone, leftTone === PALETTE.border ? 1.4 : 1.7);
    svg.appendChild(
        svgEl(
            "text",
            { x: 50, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            snap.leftHeading
        )
    );

    const eqLines = snap.leftLines || [];
    const lineH = 26;
    const lineStartY = midY + 38;
    for (let i = 0; i < Math.min(5, eqLines.length); i += 1) {
        const ln = eqLines[i];
        const ly = lineStartY + i * (lineH + 5);
        const t = TONES[ln.tone] || TONES.neutral;
        const active = ln.tone && ln.tone !== "neutral";
        drawCard(svg, 48, ly, 388, lineH, active ? t.border : PALETTE.border, active ? 1.35 : 1.0, active ? t.fill : PALETTE.cardInner, 7);
        svg.appendChild(
            svgEl(
                "text",
                { x: 60, y: ly + lineH / 2, fill: active ? t.fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(ln.text, 286, 11.2, 8.8, true), "font-weight": active ? 700 : 500, "dominant-baseline": "central" },
                ln.text
            )
        );
        if (ln.tag) {
            const tw = Math.max(54, Math.min(96, Math.ceil(estTextWidth(ln.tag, 9, false) + 16)));
            drawPill(svg, 426 - tw / 2, ly + lineH / 2, tw, 18, ln.tag, {
                fill: active ? PALETTE.bg : PALETTE.card,
                border: active ? t.border : PALETTE.borderStrong,
                fg: active ? t.fg : PALETTE.textSubtle,
                fontFamily: FONT_UI,
                fontSize: 9,
                fontWeight: 700,
                strokeWidth: 1,
            });
        }
    }

    // 4. Middle Right Card: bfsQueue & visited
    drawCard(svg, 468, midY, 420, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: 486, y: midY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" },
            "bfsQueue"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 562, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" },
            "(front -> back)"
        )
    );
    drawPill(svg, 834, midY + 18, 72, 20, `size = ${snap.queueItems.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 600,
    });

    // Queue lane
    const qBoxY = midY + 38;
    const qBoxH = 66;
    drawCard(svg, 484, qBoxY, 388, qBoxH, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    if (snap.queueItems.length === 0) {
        svg.appendChild(
            svgEl(
                "text",
                { x: 678, y: qBoxY + qBoxH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" },
                "queue empty"
            )
        );
    } else {
        const maxShow = 4;
        const shown = snap.queueItems.slice(0, maxShow);
        const hidden = snap.queueItems.length - shown.length;
        const slotW = hidden > 0 ? 74 : Math.min(90, Math.floor((364 - (shown.length - 1) * 8) / shown.length));
        const totalSlots = shown.length + (hidden > 0 ? 1 : 0);
        const gap = 8;
        const rowW = totalSlots * slotW + (totalSlots - 1) * gap;
        const sx0 = 484 + (388 - rowW) / 2;
        shown.forEach((item, idx) => {
            const x = sx0 + idx * (slotW + gap);
            const isFront = idx === 0;
            const bCol = isFront ? PALETTE.brass : PALETTE.teal;
            const fCol = isFront ? PALETTE.brassBg : PALETTE.tealBg;
            const fgCol = isFront ? PALETTE.brassBright : PALETTE.tealBright;
            drawCard(svg, x, qBoxY + 10, slotW, 46, bCol, isFront ? 1.8 : 1.3, fCol, 8);
            svg.appendChild(
                svgEl("text", { x: x + slotW / 2, y: qBoxY + 25, fill: fgCol, "font-family": FONT_MONO, "font-size": fitFontSize(item.node, slotW - 10, 12.5, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, item.node)
            );
            svg.appendChild(
                svgEl("text", { x: x + slotW / 2, y: qBoxY + 43, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(fmtNum(item.val), slotW - 10, 10, 8, true), "text-anchor": "middle", "dominant-baseline": "central" }, fmtNum(item.val))
            );
            if (isFront) {
                svg.appendChild(svgEl("text", { x: x + slotW / 2, y: qBoxY + 3, fill: PALETTE.brassBright, "font-family": FONT_UI, "font-size": 7.6, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "FRONT"));
            }
        });
        if (hidden > 0) {
            const hx = sx0 + shown.length * (slotW + gap);
            drawCard(svg, hx, qBoxY + 10, slotW, 46, PALETTE.borderStrong, 1.1, PALETTE.card, 8);
            svg.appendChild(svgEl("text", { x: hx + slotW / 2, y: qBoxY + 33, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `+${hidden}`));
        }
    }

    // Visited map strip
    svg.appendChild(
        svgEl(
            "text",
            { x: 486, y: midY + 123, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.2, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "VISITED MAP"
        )
    );
    const visList = [...snap.visitedSet];
    const visBoxY = midY + 136;
    drawCard(svg, 484, visBoxY, 388, 42, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    if (visList.length === 0) {
        svg.appendChild(
            svgEl("text", { x: 678, y: visBoxY + 21, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "middle", "dominant-baseline": "central" }, "none marked yet")
        );
    } else {
        const chipW = Math.min(54, Math.floor((368 - Math.max(0, visList.length - 1) * 6) / Math.max(1, Math.min(visList.length, 7))));
        const showVis = visList.slice(0, 6);
        const extraVis = visList.length - showVis.length;
        const count = showVis.length + (extraVis > 0 ? 1 : 0);
        const totalVisW = count * chipW + (count - 1) * 6;
        const vx0 = 484 + (388 - totalVisW) / 2;
        showVis.forEach((v, idx) => {
            drawPill(svg, vx0 + idx * (chipW + 6) + chipW / 2, visBoxY + 21, chipW, 24, v, {
                fill: PALETTE.indigoBg,
                border: PALETTE.indigo,
                fg: PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 10.5,
                fontWeight: 700,
                strokeWidth: 1.2,
            });
        });
        if (extraVis > 0) {
            drawPill(svg, vx0 + showVis.length * (chipW + 6) + chipW / 2, visBoxY + 21, chipW, 24, `+${extraVis}`, {
                fill: PALETTE.card,
                border: PALETTE.borderStrong,
                fg: PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 10,
                fontWeight: 600,
                strokeWidth: 1.1,
            });
        }
    }

    // 5. Bottom Card: results array
    const doneAll = snap.doneAll;
    drawCard(svg, 32, retY, 856, retH, doneAll ? PALETTE.emerald : PALETTE.border, doneAll ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: retY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "RESULTS"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 118, y: retY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" },
            "calcEquation(equations, values, queries)"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retY + 20, fill: doneAll ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "end", "dominant-baseline": "central" },
            doneAll ? "all queries resolved" : "O((E + Q(V+E)) log V) time  |  O(V+E) space"
        )
    );

    const cardGap = 10;
    const cardW = Math.min(160, Math.floor((816 - (qPerRow - 1) * cardGap) / qPerRow));
    for (let i = 0; i < qCount; i += 1) {
        const r = Math.floor(i / qPerRow);
        const c = i % qPerRow;
        const rowCount = Math.min(qPerRow, qCount - r * qPerRow);
        const rowW = rowCount * cardW + (rowCount - 1) * cardGap;
        const x0 = (W - rowW) / 2;
        const cx = x0 + c * (cardW + cardGap);
        const cy = retY + 40 + r * 46;

        const res = results[i];
        const isActiveQ = snap.activeQueryIdx === i;
        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (res !== null && res !== undefined) {
            if (res === -1) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
            } else {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
            }
            bw = isActiveQ ? 2.1 : 1.4;
        } else if (isActiveQ) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        }

        drawCard(svg, cx, cy, cardW, 38, border, bw, fill, 8);
        const qTxt = `${queries[i][0]}/${queries[i][1]}`;
        svg.appendChild(
            svgEl(
                "text",
                { x: cx + 12, y: cy + 19, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(qTxt, cardW * 0.48, 11.2, 8.5, true), "font-weight": 600, "dominant-baseline": "central" },
                qTxt
            )
        );
        const rTxt = fmtRet(res);
        svg.appendChild(
            svgEl(
                "text",
                { x: cx + cardW - 12, y: cy + 19, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(rTxt, cardW * 0.44, 12.2, 9, true), "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" },
                rTxt
            )
        );
    }

    return svg;
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderEvaluateDivisionSvg(snap));
                },
            },
        ],
    };
}

function buildPathEdgeSet(parentMap, startNode, endNode) {
    const pathEdges = new Set();
    if (!startNode || !endNode || startNode === endNode) return pathEdges;
    let cur = endNode;
    const seen = new Set();
    while (cur && cur !== startNode && !seen.has(cur)) {
        seen.add(cur);
        const prev = parentMap.get(cur);
        if (!prev) break;
        pathEdges.add(`${prev}->${cur}`);
        cur = prev;
    }
    return pathEdges;
}

export default {
    id: 399,
    title: "399. Evaluate Division — Weighted Ratio BFS",
    subtitle:
        "Builds directed forward, inverse, and identity edges in `adj`, then runs BFS per query multiplying ratios along the path.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { equations: "a/b=2, b/c=3", queries: "a/c, b/a, a/e, a/a, x/x" } },
        { name: "Decimal Chain", input: { equations: "a/b=1.5, b/c=2.5, bc/cd=5", queries: "a/c, c/b, bc/cd, cd/bc" } },
        { name: "Disconnected", input: { equations: "a/b=2, c/d=4", queries: "a/b, c/d, a/c, b/a, z/a" } },
        { name: "Branching Graph", input: { equations: "a/b=2, b/c=3, b/d=0.5, d/e=4", queries: "a/e, c/e, e/a" } },
    ],
    fields: [
        {
            key: "equations",
            label: "equations (e.g. a/b=2, b/c=3)",
            type: "text",
            placeholder: "a/b=2, b/c=3",
        },
        {
            key: "queries",
            label: "queries (e.g. a/c, b/a, a/e)",
            type: "text",
            placeholder: "a/c, b/a, a/e, a/a, x/x",
        },
    ],
    code: [
        "map<string, vector<pair<string, double>>> adj;",
        "for (int i = 0; i < equationCount; ++i) {",
        "    adj[equations[i][0]].push_back({equations[i][1], values[i]});",
        "    adj[equations[i][1]].push_back({equations[i][0], 1.0 / values[i]});",
        "    adj[equations[i][0]].push_back({equations[i][0], 1});",
        "    adj[equations[i][1]].push_back({equations[i][1], 1});",
        "}",
        "for (int i = 0; i < queryCount; ++i) {",
        "    string numerator = queries[i][0], denominator = queries[i][1];",
        "    if (adj[numerator].size() == 0) { results[i] = -1; continue; }",
        "    map<string, bool> visited;",
        "    queue<pair<string, double>> bfsQueue;",
        "    bfsQueue.push({numerator, 1});",
        "    while (!bfsQueue.empty()) {",
        "        auto current = bfsQueue.front();",
        "        if (current.first == denominator) { results[i] = current.second; break; }",
        "        bfsQueue.pop();",
        "        for (auto edge : adj[current.first]) {",
        "            if (visited[edge.first]) continue;",
        "            visited[edge.first] = true;",
        "            bfsQueue.push({edge.first, current.second * edge.second});",
        "        }",
        "    }",
        "    if (bfsQueue.empty()) results[i] = -1.0;",
        "}",
        "return results;",
    ],
    randomInput() {
        const pool = ["a", "b", "c", "d", "e", "f"];
        const eqCount = 3 + Math.floor(Math.random() * 3);
        const used = pool.slice(0, Math.min(pool.length, eqCount + 1));
        const ratioChoices = [0.5, 1.5, 2, 2.5, 3, 4, 5];
        const eqs = [];
        for (let i = 0; i < eqCount; i += 1) {
            const disconnect = eqCount >= 4 && i === eqCount - 1 && Math.random() < 0.35;
            const a = used[i];
            const b = disconnect ? "g" : used[i + 1];
            const v = ratioChoices[Math.floor(Math.random() * ratioChoices.length)];
            eqs.push(`${a}/${b}=${v}`);
        }
        const varsInEq = [...new Set(eqs.flatMap((s) => s.split("=")[0].split("/")))];
        const qCount = 3 + Math.floor(Math.random() * 3);
        const qs = [];
        for (let i = 0; i < qCount; i += 1) {
            const r = Math.random();
            if (r < 0.18) {
                const v = varsInEq[Math.floor(Math.random() * varsInEq.length)];
                qs.push(`${v}/${v}`);
            } else if (r < 0.34) {
                const v = varsInEq[Math.floor(Math.random() * varsInEq.length)];
                qs.push(Math.random() < 0.5 ? `x/${v}` : `${v}/z`);
            } else {
                const u = varsInEq[Math.floor(Math.random() * varsInEq.length)];
                const v = varsInEq[Math.floor(Math.random() * varsInEq.length)];
                qs.push(`${u}/${v}`);
            }
        }
        return {
            equations: eqs.join(", "),
            queries: qs.join(", "),
        };
    },
    trace(input) {
        const { equations, values } = parseEquations(input?.equations);
        const queries = parseQueries(input?.queries);

        const steps = [];
        const adj = new Map();
        const nodeList = [];
        const nodeSeen = new Set();
        const displayEdges = [];
        const displayEdgeSeen = new Set();
        let directedEdgeCount = 0;
        const results = queries.map(() => null);

        const ensureNode = (name) => {
            if (!adj.has(name)) adj.set(name, []);
            if (!nodeSeen.has(name)) {
                nodeSeen.add(name);
                nodeList.push(name);
            }
        };

        const addDisplayEdge = (from, to, weight) => {
            directedEdgeCount += 1;
            const k = `${from}->${to}`;
            if (!displayEdgeSeen.has(k)) {
                displayEdgeSeen.add(k);
                displayEdges.push({ from, to, weight });
            }
        };

        let playbackTruncated = false;
        const pushStep = (title, note, snap, force = false) => {
            if (force || steps.length < MAX_STEPS - 1) {
                steps.push(makeStep(title, note, snap));
            } else {
                playbackTruncated = true;
            }
        };

        const cloneBase = () => ({
            nodes: [...nodeList],
            edges: [...displayEdges],
            queries,
            results: [...results],
            equationCount: equations.length,
            directedEdgeCount,
        });

        pushStep(
            "Initialize empty adjacency list",
            `Preparing to insert ${equations.length} equation(s) with forward, inverse, and identity edges.`,
            {
                ...cloneBase(),
                badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                activeQueryIdx: null, queryOutcome: null,
                activeEdgeKey: null, activeEdgeTone: "brass",
                buildEdgeKeys: new Set(), pathEdgeKeys: new Set(), selfLoopNodes: new Set(),
                currentNode: null, sourceNode: null, targetNode: null,
                visitedSet: new Set(), queuedSet: new Set(), nodeProducts: new Map(),
                queueItems: [], missingVarNote: null,
                legendNote: "Each equation adds forward (a/b), inverse (b/a), and identity (x/x = 1) edges.",
                inspectorTone: "neutral", leftHeading: "GRAPH CONSTRUCTION",
                leftLines: equations.slice(0, 5).map((eq, idx) => ({ text: `eq[${idx}]: ${eq[0]} / ${eq[1]} = ${fmtNum(values[idx])}`, tone: "neutral", tag: "PENDING" })),
                doneAll: false,
            }
        );

        // Phase 1: Build adj
        for (let i = 0; i < equations.length; i += 1) {
            const [a, b] = equations[i];
            const v = values[i];
            const inv = 1.0 / v;
            ensureNode(a);
            ensureNode(b);
            adj.get(a).push({ to: b, w: v });
            adj.get(b).push({ to: a, w: inv });
            adj.get(a).push({ to: a, w: 1 });
            adj.get(b).push({ to: b, w: 1 });
            addDisplayEdge(a, b, v);
            addDisplayEdge(b, a, inv);
            addDisplayEdge(a, a, 1);
            addDisplayEdge(b, b, 1);

            const buildKeys = new Set([`${a}->${b}`, `${b}->${a}`, `${a}->${a}`, `${b}->${b}`]);
            const selfLoopNodes = new Set([a, b]);
            pushStep(
                `Add equation ${a} / ${b} = ${fmtNum(v)}`,
                `Inserted ${a}->${b} (${fmtNum(v)}), ${b}->${a} (${fmtNum(inv)}), and self-identities ${a}->${a}, ${b}->${b} (1).`,
                {
                    ...cloneBase(),
                    badgeText: `BUILD ${i + 1}/${equations.length}`, badgeTone: "teal", badgeIcon: "right",
                    activeQueryIdx: null, queryOutcome: null,
                    activeEdgeKey: null, activeEdgeTone: "teal",
                    buildEdgeKeys: buildKeys, pathEdgeKeys: new Set(), selfLoopNodes,
                    currentNode: null, sourceNode: null, targetNode: null,
                    visitedSet: new Set(), queuedSet: new Set(), nodeProducts: new Map(),
                    queueItems: [], missingVarNote: null,
                    legendNote: `Added 4 directed edges for eq[${i}].`,
                    inspectorTone: "teal", leftHeading: `EQUATION [${i}] EDGES`,
                    leftLines: [
                        { text: `${a} -> ${b} : ${fmtNum(v)}`, tone: "teal", tag: "FORWARD" },
                        { text: `${b} -> ${a} : ${fmtNum(inv)}`, tone: "teal", tag: "INVERSE" },
                        { text: `${a} -> ${a} : 1`, tone: "indigo", tag: "IDENTITY" },
                        { text: `${b} -> ${b} : 1`, tone: "indigo", tag: "IDENTITY" },
                    ],
                    doneAll: false,
                }
            );
        }

        // Phase 2: Process queries using exact C++ BFS logic
        for (let qi = 0; qi < queries.length; qi += 1) {
            const [numerator, denominator] = queries[qi];
            const hasNum = adj.has(numerator) && adj.get(numerator).length > 0;
            if (!hasNum) {
                results[qi] = -1;
                pushStep(
                    `Query ${qi}: ${numerator}/${denominator} -> -1.0`,
                    `adj[${numerator}].size() == 0; "${numerator}" does not appear in any equation.`,
                    {
                        ...cloneBase(),
                        badgeText: "UNKNOWN VAR", badgeTone: "crimson", badgeIcon: "cross",
                        activeQueryIdx: qi, queryOutcome: "missing",
                        activeEdgeKey: null, activeEdgeTone: "crimson",
                        buildEdgeKeys: new Set(), pathEdgeKeys: new Set(), selfLoopNodes: new Set(),
                        currentNode: null, sourceNode: numerator, targetNode: denominator,
                        visitedSet: new Set(), queuedSet: new Set(), nodeProducts: new Map(),
                        queueItems: [],
                        missingVarNote: `adj["${numerator}"].size() == 0  ->  results[${qi}] = -1`,
                        legendNote: null,
                        inspectorTone: "crimson", leftHeading: `QUERY [${qi}] EARLY EXIT`,
                        leftLines: [
                            { text: `numerator   = "${numerator}"`, tone: "crimson", tag: "MISSING" },
                            { text: `denominator = "${denominator}"`, tone: "neutral", tag: "TARGET" },
                            { text: `adj["${numerator}"].size() == 0`, tone: "crimson", tag: "TRUE" },
                            { text: `results[${qi}] = -1`, tone: "crimson", tag: "RETURN" },
                        ],
                        doneAll: false,
                    }
                );
                continue;
            }

            const visited = new Map();
            const bfsQueue = [{ node: numerator, val: 1 }];
            const parentMap = new Map();
            const nodeProducts = new Map([[numerator, 1]]);
            const snapVisited = () => new Set([...visited.entries()].filter(([, v]) => v).map(([k]) => k));
            const snapQueued = () => new Set(bfsQueue.map((item) => item.node));

            pushStep(
                `Query ${qi}: start BFS for ${numerator}/${denominator}`,
                `Pushed {${numerator}, 1} into bfsQueue (visited[${numerator}] not pre-marked in code).`,
                {
                    ...cloneBase(),
                    badgeText: `QUERY ${qi + 1}/${queries.length}`, badgeTone: "brass", badgeIcon: "right",
                    activeQueryIdx: qi, queryOutcome: null,
                    activeEdgeKey: null, activeEdgeTone: "brass",
                    buildEdgeKeys: new Set(), pathEdgeKeys: new Set(), selfLoopNodes: new Set(),
                    currentNode: null, sourceNode: numerator, targetNode: denominator,
                    visitedSet: snapVisited(), queuedSet: snapQueued(), nodeProducts: new Map(nodeProducts),
                    queueItems: bfsQueue.map((x) => ({ ...x })),
                    missingVarNote: null,
                    legendNote: `Searching path from "${numerator}" to "${denominator}".`,
                    inspectorTone: "brass", leftHeading: `QUERY [${qi}] BFS INIT`,
                    leftLines: [
                        { text: `numerator   = "${numerator}"`, tone: "brass", tag: "START" },
                        { text: `denominator = "${denominator}"`, tone: "emerald", tag: "GOAL" },
                        { text: `bfsQueue.push({${numerator}, 1})`, tone: "teal", tag: "ENQUEUE" },
                    ],
                    doneAll: false,
                }
            );

            let found = false;
            while (bfsQueue.length > 0) {
                const current = bfsQueue[0];
                const pathEdges = buildPathEdgeSet(parentMap, numerator, current.node);

                if (current.node === denominator) {
                    results[qi] = current.val;
                    found = true;
                    pushStep(
                        `Query ${qi}: found ${numerator}/${denominator} = ${fmtRet(current.val)}`,
                        `current.first == "${denominator}" -> results[${qi}] = ${fmtRet(current.val)} and break.`,
                        {
                            ...cloneBase(),
                            badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
                            activeQueryIdx: qi, queryOutcome: "found",
                            activeEdgeKey: null, activeEdgeTone: "emerald",
                            buildEdgeKeys: new Set(), pathEdgeKeys: pathEdges, selfLoopNodes: numerator === denominator ? new Set([numerator]) : new Set(),
                            currentNode: current.node, sourceNode: numerator, targetNode: denominator,
                            visitedSet: snapVisited(), queuedSet: snapQueued(), nodeProducts: new Map(nodeProducts),
                            queueItems: bfsQueue.map((x) => ({ ...x })),
                            missingVarNote: null,
                            legendNote: `Resolved ${numerator} / ${denominator} = ${fmtRet(current.val)}.`,
                            inspectorTone: "emerald", leftHeading: `QUERY [${qi}] MATCHED`,
                            leftLines: [
                                { text: `current = (${current.node}, ${fmtNum(current.val)})`, tone: "emerald", tag: "FRONT" },
                                { text: `"${current.node}" == "${denominator}"`, tone: "emerald", tag: "TRUE" },
                                { text: `results[${qi}] = ${fmtRet(current.val)}`, tone: "emerald", tag: "STORE" },
                            ],
                            doneAll: false,
                        }
                    );
                    break;
                }

                bfsQueue.shift();
                const neighbors = adj.get(current.node) || [];
                const inspectionLines = [
                    { text: `pop current = (${current.node}, ${fmtNum(current.val)})`, tone: "brass", tag: "DEQUEUE" },
                ];

                let lastEdgeKey = null;
                let lastSelf = new Set();
                let pushedCount = 0;

                for (const edge of neighbors) {
                    if (visited.get(edge.to)) {
                        continue;
                    }
                    visited.set(edge.to, true);
                    const nextVal = current.val * edge.w;
                    bfsQueue.push({ node: edge.to, val: nextVal });
                    if (!parentMap.has(edge.to) && edge.to !== numerator) {
                        parentMap.set(edge.to, current.node);
                    }
                    if (!nodeProducts.has(edge.to)) {
                        nodeProducts.set(edge.to, nextVal);
                    }
                    lastEdgeKey = `${current.node}->${edge.to}`;
                    if (edge.to === current.node) {
                        lastSelf = new Set([current.node]);
                    }
                    pushedCount += 1;
                    if (inspectionLines.length < 5) {
                        inspectionLines.push({
                            text: `${edge.to}: ${fmtNum(current.val)} * ${fmtNum(edge.w)} = ${fmtNum(nextVal)}`,
                            tone: edge.to === denominator ? "emerald" : "teal",
                            tag: edge.to === current.node ? "SELF" : "PUSH",
                        });
                    }
                }

                if (pushedCount === 0) {
                    inspectionLines.push({ text: "all neighbors already visited", tone: "neutral", tag: "SKIP" });
                }

                pushStep(
                    `Expand ${current.node} (${fmtNum(current.val)}) -> +${pushedCount} node(s)`,
                    pushedCount > 0
                        ? `Enqueued ${pushedCount} unvisited neighbor(s) from "${current.node}" with multiplied products.`
                        : `Every neighbor of "${current.node}" was already marked visited.`,
                    {
                        ...cloneBase(),
                        badgeText: "EXPAND", badgeTone: "teal", badgeIcon: "right",
                        activeQueryIdx: qi, queryOutcome: null,
                        activeEdgeKey: lastEdgeKey, activeEdgeTone: "brass",
                        buildEdgeKeys: new Set(), pathEdgeKeys: pathEdges, selfLoopNodes: lastSelf,
                        currentNode: current.node, sourceNode: numerator, targetNode: denominator,
                        visitedSet: snapVisited(), queuedSet: snapQueued(), nodeProducts: new Map(nodeProducts),
                        queueItems: bfsQueue.map((x) => ({ ...x })),
                        missingVarNote: null,
                        legendNote: `Expanded adj["${current.node}"]: ${neighbors.length} outgoing edge(s).`,
                        inspectorTone: "brass", leftHeading: `EXPAND "${current.node}"`,
                        leftLines: inspectionLines,
                        doneAll: false,
                    }
                );
            }

            if (!found) {
                results[qi] = -1.0;
                pushStep(
                    `Query ${qi}: ${numerator}/${denominator} -> -1.0`,
                    `bfsQueue exhausted without reaching "${denominator}"; results[${qi}] = -1.0.`,
                    {
                        ...cloneBase(),
                        badgeText: "NO PATH", badgeTone: "crimson", badgeIcon: "cross",
                        activeQueryIdx: qi, queryOutcome: "missing",
                        activeEdgeKey: null, activeEdgeTone: "crimson",
                        buildEdgeKeys: new Set(), pathEdgeKeys: new Set(), selfLoopNodes: new Set(),
                        currentNode: null, sourceNode: numerator, targetNode: denominator,
                        visitedSet: snapVisited(), queuedSet: new Set(), nodeProducts: new Map(nodeProducts),
                        queueItems: [],
                        missingVarNote: `bfsQueue.empty()  ->  no path "${numerator}" -> "${denominator}" (-1.0)`,
                        legendNote: null,
                        inspectorTone: "crimson", leftHeading: `QUERY [${qi}] UNREACHABLE`,
                        leftLines: [
                            { text: `numerator   = "${numerator}"`, tone: "brass", tag: "START" },
                            { text: `denominator = "${denominator}"`, tone: "crimson", tag: "UNSEEN" },
                            { text: "bfsQueue.empty() == true", tone: "crimson", tag: "TRUE" },
                            { text: `results[${qi}] = -1.0`, tone: "crimson", tag: "RETURN" },
                        ],
                        doneAll: false,
                    }
                );
            }
        }

        // Final summary step (always emitted)
        pushStep(
            "Complete: return results",
            `Returned [${results.map((r) => fmtRet(r)).join(", ")}].`,
            {
                ...cloneBase(),
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                activeQueryIdx: null, queryOutcome: null,
                activeEdgeKey: null, activeEdgeTone: "emerald",
                buildEdgeKeys: new Set(), pathEdgeKeys: new Set(), selfLoopNodes: new Set(),
                currentNode: null, sourceNode: null, targetNode: null,
                visitedSet: new Set(), queuedSet: new Set(), nodeProducts: new Map(),
                queueItems: [], missingVarNote: null,
                legendNote: `Graph built from ${equations.length} equation(s); resolved ${queries.length} query/queries.`,
                inspectorTone: "emerald", leftHeading: "FINAL SUMMARY",
                leftLines: queries.slice(0, 5).map((q, idx) => ({
                    text: `${q[0]} / ${q[1]} = ${fmtRet(results[idx])}`,
                    tone: results[idx] === -1 ? "crimson" : "emerald",
                    tag: results[idx] === -1 ? "UNDEF" : "OK",
                })),
                doneAll: true,
            },
            true
        );

        Object.assign(steps[steps.length - 1], { result: results, computationComplete: true });
        if (playbackTruncated) steps[steps.length - 1].playbackTruncated = true;
        return steps;
    },
};
