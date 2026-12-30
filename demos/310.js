/**
 * Interactive obsidian atelier SVG visualization for LeetCode #310:
 * Minimum Height Trees.
 * Grounded strictly in `0/310. Minimum Height Trees.md`:
 *   - Edge case: if (n == 1) return {0};
 *   - Build adj list and degree[]
 *   - Seed leaves queue with every node where degree[i] == 1
 *   - While (layerSize = leaves.size()): clear centroids, pop layerSize nodes,
 *     push to centroids, decrement neighbor degrees and enqueue new leaves (degree == 1)
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseEdges(raw, n) {
    if (n === 1) {
        if (!raw || !String(raw).trim() || String(raw).trim() === "[]") return [];
    }
    const text = String(raw ?? "").trim();
    if (!text || text === "[]") return [];

    // Accept formats: "3-0, 3-1" or "[3,0],[3,1]" or "[[3,0],[3,1]]"
    const pairs = [];
    const bracketRe = /\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]/g;
    let m;
    while ((m = bracketRe.exec(text)) !== null) {
        pairs.push([Number(m[1]), Number(m[2])]);
    }
    if (pairs.length === 0) {
        const tokens = text
            .split(/[,;]+/)
            .map((s) => s.trim())
            .filter(Boolean);
        for (const tok of tokens) {
            const parts = tok.split(/[-:\s]+/).filter(Boolean);
            if (parts.length !== 2) {
                throw new Error(`Invalid edge "${tok}". Use format like "3-0, 3-1" or "[3,0],[3,1]".`);
            }
            const a = Number(parts[0]);
            const b = Number(parts[1]);
            if (!Number.isInteger(a) || !Number.isInteger(b)) {
                throw new Error(`Edge "${tok}" must contain integers.`);
            }
            pairs.push([a, b]);
        }
    }
    return pairs;
}

function validateTree(n, edges) {
    if (!Number.isInteger(n) || n < 1 || n > 14) {
        throw new Error("n must be an integer between 1 and 14.");
    }
    if (edges.length !== n - 1) {
        throw new Error(`A tree with n=${n} nodes must have exactly ${n - 1} edges (got ${edges.length}).`);
    }
    const adj = Array.from({ length: n }, () => []);
    const seen = new Set();
    for (const [u, v] of edges) {
        if (!Number.isInteger(u) || !Number.isInteger(v) || u < 0 || u >= n || v < 0 || v >= n) {
            throw new Error(`Edge [${u}, ${v}] is out of range 0..${n - 1}.`);
        }
        if (u === v) {
            throw new Error(`Self-loop [${u}, ${v}] is not allowed in a tree.`);
        }
        const key = u < v ? `${u}-${v}` : `${v}-${u}`;
        if (seen.has(key)) {
            throw new Error(`Duplicate edge [${u}, ${v}] detected.`);
        }
        seen.add(key);
        adj[u].push(v);
        adj[v].push(u);
    }
    // Check connectivity via BFS
    const visited = new Set([0]);
    const q = [0];
    while (q.length > 0) {
        const cur = q.shift();
        for (const nxt of adj[cur]) {
            if (!visited.has(nxt)) {
                visited.add(nxt);
                q.push(nxt);
            }
        }
    }
    if (visited.size !== n) {
        throw new Error("Graph must be connected (a valid tree).");
    }
    return adj;
}

function computeRadialLayout(n, adj, cx, cy, rxMax, ryMax) {
    if (n === 1) {
        return [{ x: cx, y: cy }];
    }
    // Compute graph center solely for balanced concentric layout coordinates
    const deg = adj.map((list) => list.length);
    let q = [];
    for (let i = 0; i < n; i += 1) {
        if (deg[i] === 1) q.push(i);
    }
    let layer = q;
    while (q.length > 0) {
        layer = [...q];
        const next = [];
        for (const u of q) {
            for (const v of adj[u]) {
                deg[v] -= 1;
                if (deg[v] === 1) next.push(v);
            }
        }
        q = next;
    }
    const roots = layer.length > 0 ? layer : [0];
    const rootSet = new Set(roots);

    const coords = new Array(n);
    const parent = new Array(n).fill(-1);
    const dist = new Array(n).fill(-1);
    const order = [];
    const bfs = [];

    if (roots.length === 2) {
        coords[roots[0]] = { x: cx - 64, y: cy };
        coords[roots[1]] = { x: cx + 64, y: cy };
        dist[roots[0]] = 0;
        dist[roots[1]] = 0;
        bfs.push(roots[0], roots[1]);
    } else {
        coords[roots[0]] = { x: cx, y: cy };
        dist[roots[0]] = 0;
        bfs.push(roots[0]);
    }

    let head = 0;
    while (head < bfs.length) {
        const u = bfs[head++];
        order.push(u);
        for (const v of adj[u]) {
            if (dist[v] === -1) {
                dist[v] = dist[u] + 1;
                parent[v] = u;
                bfs.push(v);
            }
        }
    }

    const maxDist = Math.max(1, ...dist);
    const subtreeSize = new Array(n).fill(1);
    for (let idx = order.length - 1; idx >= 0; idx -= 1) {
        const u = order[idx];
        const p = parent[u];
        if (p !== -1) subtreeSize[p] += subtreeSize[u];
    }

    // Assign angular wedges proportional to subtree leaf weight
    const assign = (u, a0, a1) => {
        const children = adj[u].filter((v) => parent[v] === u);
        if (children.length === 0) return;
        const total = children.reduce((acc, c) => acc + subtreeSize[c], 0);
        let cur = a0;
        for (const c of children) {
            const span = ((a1 - a0) * subtreeSize[c]) / total;
            const mid = cur + span / 2;
            const rFrac = dist[c] / maxDist;
            const baseOffset = roots.length === 2 ? 0.22 : 0;
            const rNorm = Math.min(1, baseOffset + rFrac * (1 - baseOffset));
            coords[c] = {
                x: cx + Math.cos(mid) * rxMax * rNorm,
                y: cy + Math.sin(mid) * ryMax * rNorm,
            };
            assign(c, cur, cur + span);
            cur += span;
        }
    };

    if (roots.length === 2) {
        assign(roots[0], Math.PI * 0.55, Math.PI * 1.45);
        assign(roots[1], -Math.PI * 0.45, Math.PI * 0.45);
    } else {
        assign(roots[0], -Math.PI / 2, Math.PI * 1.5);
    }

    // Ensure root nodes are valid
    for (let i = 0; i < n; i += 1) {
        if (!coords[i]) coords[i] = { x: cx, y: cy };
        if (rootSet.has(i) && roots.length === 1) coords[i] = { x: cx, y: cy };
    }
    return coords;
}

function renderMhtSvg(snap) {
    const { n, edges, coords } = snap;
    const totalH = 626;
    const svg = createAtelierCanvas(920, totalH, `Minimum Height Trees state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "310. Minimum Height Trees",
        subtitle: `|  n = ${n}  |  Layer-by-layer leaf peeling`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Main Tree Graph Card
    const gX = 32;
    const gY = 58;
    const gW = 856;
    const gH = 310;
    drawCard(svg, gX, gY, gW, gH);

    // Subtle concentric guide rings around graph center
    for (const frac of [0.38, 0.72, 1.0]) {
        svg.appendChild(
            svgEl("ellipse", {
                cx: gX + gW / 2,
                cy: gY + gH / 2 + 8,
                rx: Math.round(310 * frac),
                ry: Math.round(112 * frac),
                fill: "none",
                stroke: PALETTE.border,
                "stroke-width": 0.9,
                "stroke-dasharray": "4 6",
                opacity: 0.5,
            })
        );
    }

    const roundLabel = snap.round > 0 ? `LAYER ${snap.round}  |  layerSize = ${snap.layerSize}` : "INITIAL GRAPH";
    drawPill(svg, gX + 128, gY + 22, 186, 22, roundLabel, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
        fontWeight: 600,
    });

    // Legend pills top right
    const legendItems = [
        { label: "peeling", color: PALETTE.brass },
        { label: "queued leaf", color: PALETTE.teal },
        { label: "centroid", color: PALETTE.emerald },
    ];
    let lx = gX + gW - 18;
    for (let i = legendItems.length - 1; i >= 0; i -= 1) {
        const it = legendItems[i];
        const w = estTextWidth(it.label, 9.8, false) + 22;
        lx -= w;
        svg.appendChild(svgEl("circle", { cx: lx + 6, cy: gY + 22, r: 4, fill: it.color }));
        svg.appendChild(svgEl("text", { x: lx + 15, y: gY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 9.8, "dominant-baseline": "central" }, it.label));
        lx -= 12;
    }

    // Draw edges first
    for (const [u, v] of edges) {
        const pu = coords[u];
        const pv = coords[v];
        const isActiveEdge =
            snap.activeEdge &&
            ((snap.activeEdge[0] === u && snap.activeEdge[1] === v) ||
                (snap.activeEdge[0] === v && snap.activeEdge[1] === u));
        const isPeeledEdge = snap.peeled.has(u) || snap.peeled.has(v);
        const isCentroidEdge = snap.finalCentroids && snap.finalCentroids.includes(u) && snap.finalCentroids.includes(v);

        if (isCentroidEdge) {
            svg.appendChild(svgEl("line", { x1: pu.x, y1: pu.y, x2: pv.x, y2: pv.y, stroke: PALETTE.emeraldGlow, "stroke-width": 8, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("line", { x1: pu.x, y1: pu.y, x2: pv.x, y2: pv.y, stroke: PALETTE.emerald, "stroke-width": 2.6, "stroke-linecap": "round" }));
        } else if (isActiveEdge) {
            svg.appendChild(svgEl("line", { x1: pu.x, y1: pu.y, x2: pv.x, y2: pv.y, stroke: PALETTE.brassGlow, "stroke-width": 7, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("line", { x1: pu.x, y1: pu.y, x2: pv.x, y2: pv.y, stroke: PALETTE.brass, "stroke-width": 2.4, "stroke-linecap": "round" }));
        } else {
            svg.appendChild(
                svgEl("line", {
                    x1: pu.x,
                    y1: pu.y,
                    x2: pv.x,
                    y2: pv.y,
                    stroke: isPeeledEdge ? PALETTE.border : PALETTE.borderStrong,
                    "stroke-width": isPeeledEdge ? 1.2 : 1.9,
                    "stroke-dasharray": isPeeledEdge ? "4 4" : null,
                    opacity: isPeeledEdge ? 0.5 : 0.95,
                })
            );
        }
    }

    // Draw nodes
    const nodeR = n <= 8 ? 22 : 18;
    for (let u = 0; u < n; u += 1) {
        const p = coords[u];
        const isFinal = snap.finalCentroids && snap.finalCentroids.includes(u);
        const isActive = snap.activeNode === u;
        const isUpdated = snap.updatedNeighbor === u;
        const isQueued = snap.queueSet.has(u);
        const isPeeled = snap.peeled.has(u);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.6;
        let opacity = 1;

        if (isFinal) {
            svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: nodeR + 6, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.4;
        } else if (isActive) {
            svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: nodeR + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.2;
        } else if (isUpdated) {
            svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: nodeR + 5, fill: "none", stroke: PALETTE.indigoGlow, "stroke-width": 4 }));
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 2.1;
        } else if (isQueued) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.0;
        } else if (isPeeled) {
            fill = PALETTE.cardInner;
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            opacity = 0.45;
        }

        const ng = svgEl("g", { opacity });
        ng.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: nodeR, fill, stroke: border, "stroke-width": bw }));
        ng.appendChild(
            svgEl(
                "text",
                { x: p.x, y: p.y, fill: fg, "font-family": FONT_MONO, "font-size": n <= 8 ? 14 : 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                String(u)
            )
        );

        // Degree chip perched on top-right
        if (!isPeeled || isFinal) {
            const degText = String(snap.degree[u]);
            const bx = p.x + nodeR * 0.78;
            const by = p.y - nodeR * 0.78;
            const degIsOne = snap.degree[u] === 1 && !isFinal;
            ng.appendChild(
                svgEl("circle", {
                    cx: bx,
                    cy: by,
                    r: 8.5,
                    fill: isFinal ? PALETTE.emeraldBg : degIsOne ? PALETTE.tealBg : PALETTE.card,
                    stroke: isFinal ? PALETTE.emerald : degIsOne ? PALETTE.teal : PALETTE.borderStrong,
                    "stroke-width": 1.1,
                })
            );
            ng.appendChild(
                svgEl(
                    "text",
                    { x: bx, y: by, fill: isFinal ? PALETTE.emerald : degIsOne ? PALETTE.tealBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 8.6, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    degText
                )
            );
        }
        svg.appendChild(ng);
    }

    // 2. Middle Strip: degree[] array + queue/centroids cards
    const stripY = 380;
    const stripH = 160;

    // Left card: degree[]
    drawCard(svg, 32, stripY, 428, stripH);
    svg.appendChild(svgEl("text", { x: 52, y: stripY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "degree[]"));
    svg.appendChild(svgEl("text", { x: 132, y: stripY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "degree == 1 enters leaves queue"));

    const cols = Math.min(n, 7);
    const cellGap = 8;
    const cellW = Math.min(48, Math.floor((388 - (cols - 1) * cellGap) / cols));
    const cellH = 44;
    for (let u = 0; u < n; u += 1) {
        const r = Math.floor(u / cols);
        const c = u % cols;
        const x = 52 + c * (cellW + cellGap);
        const y = stripY + 42 + r * (cellH + 14);
        const isUpd = snap.updatedNeighbor === u;
        const isAct = snap.activeNode === u;
        const isFin = snap.finalCentroids && snap.finalCentroids.includes(u);
        const isQ = snap.queueSet.has(u);
        const isP = snap.peeled.has(u);

        let border = PALETTE.borderStrong;
        let fill = PALETTE.cardInner;
        let fg = PALETTE.text;
        if (isFin) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (isAct) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        } else if (isUpd) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
        } else if (isQ) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        } else if (isP) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        drawCard(svg, x, y, cellW, cellH, border, 1.4, fill, 7);
        svg.appendChild(svgEl("text", { x: x + cellW / 2, y: y + 16, fill: fg, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(snap.degree[u])));
        svg.appendChild(svgEl("text", { x: x + cellW / 2, y: y + 33, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `v=${u}`));
    }

    // Right card: leaves queue + centroids buffer
    drawCard(svg, 474, stripY, 414, stripH);
    svg.appendChild(svgEl("text", { x: 494, y: stripY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "leaves (FIFO queue)"));
    svg.appendChild(svgEl("text", { x: 868, y: stripY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, `size = ${snap.queue.length}`));

    const qY = stripY + 50;
    if (snap.queue.length === 0) {
        svg.appendChild(svgEl("text", { x: 494, y: qY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "(empty)"));
    } else {
        const shown = snap.queue.slice(0, 9);
        shown.forEach((v, idx) => {
            const px = 494 + idx * 38;
            drawPill(svg, px + 16, qY, 32, 26, String(v), {
                fill: idx === 0 ? PALETTE.tealGlow : PALETTE.tealBg,
                border: PALETTE.teal,
                fg: PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 700,
            });
        });
        if (snap.queue.length > 9) {
            svg.appendChild(svgEl("text", { x: 842, y: qY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `+${snap.queue.length - 9}`));
        }
    }

    svg.appendChild(svgEl("line", { x1: 494, y1: stripY + 80, x2: 868, y2: stripY + 80, stroke: PALETTE.border, "stroke-width": 1.1 }));

    svg.appendChild(svgEl("text", { x: 494, y: stripY + 102, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "centroids (current layer)"));
    const cY = stripY + 132;
    if (snap.centroids.length === 0) {
        svg.appendChild(svgEl("text", { x: 494, y: cY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "(cleared)"));
    } else {
        const shown = snap.centroids.slice(0, 9);
        shown.forEach((v, idx) => {
            const px = 494 + idx * 38;
            const tone = snap.finalCentroids ? TONES.emerald : TONES.brass;
            drawPill(svg, px + 16, cY, 32, 26, String(v), {
                fill: tone.fill,
                border: tone.border,
                fg: tone.fg,
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 700,
            });
        });
    }

    // 3. Bottom Return Bar
    const retY = 552;
    const retCy = retY + 30;
    const done = Boolean(snap.finalCentroids);
    drawCard(svg, 32, retY, 856, 60, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "findMinHeightTrees(n, edges)"));

    const retText = done ? `{ ${snap.finalCentroids.join(", ")} }` : "{ ... }";
    drawPill(svg, 412, retCy, 136, 34, retText, {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: done ? "check" : null,
        iconScale: 0.9,
    });
    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 355, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" },
            snap.footerRight
        )
    );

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
                    host.appendChild(renderMhtSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 310,
    title: "310. Minimum Height Trees",
    subtitle: "Peels degree-1 leaves layer by layer via BFS until the last 1 or 2 centroid roots remain.",
    stageOnly: true,
    presets: [
        { name: "Two Centroids", input: { n: 6, edges: "3-0, 3-1, 3-2, 3-4, 5-4" } },
        { name: "Star Center", input: { n: 4, edges: "1-0, 1-2, 1-3" } },
        { name: "Path Graph", input: { n: 5, edges: "0-1, 1-2, 2-3, 3-4" } },
        { name: "Single Node", input: { n: 1, edges: "" } },
    ],
    fields: [
        { key: "n", label: "n (nodes 0..n-1, max 14)", type: "number", min: 1, max: 14, placeholder: "6" },
        { key: "edges", label: "edges (e.g. 3-0, 3-1, 3-2)", type: "text", placeholder: "3-0, 3-1, 3-2, 3-4, 5-4" },
    ],
    code: [
        "if (n == 1)",
        "    return vector<int>{0};",
        "",
        "vector<vector<int>> adj(n);",
        "vector<int> degree(n);",
        "vector<int> centroids;",
        "queue<int> leaves;",
        "int layerSize = 0;",
        "",
        "for (auto& edge : edges) {",
        "    adj[edge[0]].push_back(edge[1]);",
        "    adj[edge[1]].push_back(edge[0]);",
        "    ++degree[edge[0]]; ++degree[edge[1]];",
        "}",
        "for (int i = 0; i < n; i++)",
        "    if (degree[i] == 1) leaves.push(i);",
        "",
        "while (layerSize = leaves.size()) {",
        "    centroids.clear();",
        "    while (layerSize--) {",
        "        int u = leaves.front(); leaves.pop();",
        "        centroids.push_back(u);",
        "        for (int v : adj[u])",
        "            if (--degree[v] == 1) leaves.push(v);",
        "    }",
        "}",
        "return centroids;",
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 6); // 4..9
        const perm = Array.from({ length: n }, (_, i) => i);
        for (let i = n - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [perm[i], perm[j]] = [perm[j], perm[i]];
        }
        const pairs = [];
        for (let i = 1; i < n; i += 1) {
            const p = Math.floor(Math.random() * i);
            pairs.push(`${perm[p]}-${perm[i]}`);
        }
        return { n, edges: pairs.join(", ") };
    },
    trace(input) {
        const n = Number(input?.n);
        const edges = parseEdges(input?.edges, n);
        const adj = validateTree(n, edges);
        const coords = computeRadialLayout(n, adj, 460, 222, 310, 108);

        if (n === 1) {
            const step = makeStep(
                "Single node base case: return {0}",
                "When n == 1, there are no edges so node 0 is the unique minimum height root.",
                {
                    n,
                    edges,
                    coords,
                    degree: [0],
                    queue: [],
                    queueSet: new Set(),
                    centroids: [0],
                    peeled: new Set(),
                    activeNode: null,
                    activeEdge: null,
                    updatedNeighbor: null,
                    round: 0,
                    layerSize: 0,
                    finalCentroids: [0],
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    footerRight: "n == 1 -> immediate return {0}",
                }
            );
            return [{ ...step, result: [0], computationComplete: true }];
        }

        const degree = new Array(n).fill(0);
        for (const [u, v] of edges) {
            degree[u] += 1;
            degree[v] += 1;
        }

        const leaves = [];
        for (let i = 0; i < n; i += 1) {
            if (degree[i] === 1) leaves.push(i);
        }

        const steps = [];
        const peeled = new Set();
        let centroids = [];
        let round = 0;

        steps.push(
            makeStep(
                `Seed initial leaves: [${leaves.join(", ")}]`,
                `Built adj and degree[]. Nodes with degree 1 (${leaves.join(", ")}) enter the leaves queue.`,
                {
                    n,
                    edges,
                    coords,
                    degree: [...degree],
                    queue: [...leaves],
                    queueSet: new Set(leaves),
                    centroids: [],
                    peeled: new Set(peeled),
                    activeNode: null,
                    activeEdge: null,
                    updatedNeighbor: null,
                    round: 0,
                    layerSize: leaves.length,
                    finalCentroids: null,
                    badgeText: "SEED LEAVES",
                    badgeTone: "teal",
                    badgeIcon: "down",
                    footerRight: `${leaves.length} initial leaves queued`,
                }
            )
        );

        while (leaves.length > 0) {
            round += 1;
            let layerSize = leaves.length;
            const totalLayer = layerSize;
            centroids = [];

            steps.push(
                makeStep(
                    `Layer ${round}: clear centroids, peel ${layerSize} leaf${layerSize === 1 ? "" : "ves"}`,
                    `while (layerSize = leaves.size()) starts round ${round} with layerSize = ${layerSize}.`,
                    {
                        n,
                        edges,
                        coords,
                        degree: [...degree],
                        queue: [...leaves],
                        queueSet: new Set(leaves),
                        centroids: [],
                        peeled: new Set(peeled),
                        activeNode: null,
                        activeEdge: null,
                        updatedNeighbor: null,
                        round,
                        layerSize,
                        finalCentroids: null,
                        badgeText: `LAYER ${round}`,
                        badgeTone: "brass",
                        badgeIcon: null,
                        footerRight: `centroids.clear()  |  peeling ${totalLayer}`,
                    }
                )
            );

            while (layerSize > 0) {
                layerSize -= 1;
                const u = leaves.shift();
                centroids.push(u);
                peeled.add(u);

                steps.push(
                    makeStep(
                        `Pop leaf u = ${u} -> centroids`,
                        `Removed u = ${u} from leaves and pushed it into centroids (layer remaining: ${layerSize}).`,
                        {
                            n,
                            edges,
                            coords,
                            degree: [...degree],
                            queue: [...leaves],
                            queueSet: new Set(leaves),
                            centroids: [...centroids],
                            peeled: new Set(peeled),
                            activeNode: u,
                            activeEdge: null,
                            updatedNeighbor: null,
                            round,
                            layerSize,
                            finalCentroids: null,
                            badgeText: `PEEL u = ${u}`,
                            badgeTone: "brass",
                            badgeIcon: "right",
                            footerRight: `centroids = {${centroids.join(", ")}}`,
                        }
                    )
                );

                for (const v of adj[u]) {
                    degree[v] -= 1;
                    const becameLeaf = degree[v] === 1;
                    if (becameLeaf) leaves.push(v);
                    if (!peeled.has(v)) {
                        steps.push(
                            makeStep(
                                `Decrement degree[${v}] -> ${degree[v]}${becameLeaf ? " (enqueue)" : ""}`,
                                becameLeaf
                                    ? `Edge ${u}-${v}: degree[${v}] dropped to 1, so push ${v} to leaves.`
                                    : `Edge ${u}-${v}: degree[${v}] is now ${degree[v]}.`,
                                {
                                    n,
                                    edges,
                                    coords,
                                    degree: [...degree],
                                    queue: [...leaves],
                                    queueSet: new Set(leaves),
                                    centroids: [...centroids],
                                    peeled: new Set(peeled),
                                    activeNode: u,
                                    activeEdge: [u, v],
                                    updatedNeighbor: v,
                                    round,
                                    layerSize,
                                    finalCentroids: null,
                                    badgeText: becameLeaf ? `QUEUE ${v}` : `DEG ${v} -> ${degree[v]}`,
                                    badgeTone: becameLeaf ? "teal" : "indigo",
                                    badgeIcon: becameLeaf ? "down" : null,
                                    footerRight: becameLeaf ? `degree[${v}] == 1 -> leaves.push(${v})` : `degree[${v}] = ${degree[v]}`,
                                }
                            )
                        );
                    }
                }
            }
        }

        steps.push(
            makeStep(
                `Complete: return {${centroids.join(", ")}}`,
                `Queue is empty; the final peeled layer holds the minimum height tree root${centroids.length === 1 ? "" : "s"}.`,
                {
                    n,
                    edges,
                    coords,
                    degree: [...degree],
                    queue: [],
                    queueSet: new Set(),
                    centroids: [...centroids],
                    peeled: new Set(peeled),
                    activeNode: null,
                    activeEdge: null,
                    updatedNeighbor: null,
                    round,
                    layerSize: 0,
                    finalCentroids: [...centroids],
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    footerRight: `Finished in ${round} layer${round === 1 ? "" : "s"}  |  O(n) time`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: centroids, computationComplete: true });
        return steps;
    },
};
