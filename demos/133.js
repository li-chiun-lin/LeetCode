/**
 * Interactive atelier SVG visualization for LeetCode #133: Clone Graph.
 * Grounded strictly in `0/133. Clone Graph.md`:
 *   - map<Node*, Node*> clones;
 *   - if (!node) return NULL;
 *   - if (clones[node]) return clones[node];
 *   - Node* copy = new Node(node->val, node->neighbors);
 *   - clones[node] = copy;
 *   - for (int i = 0; i < node->neighbors.size(); ++i)
 *       copy->neighbors[i] = dfsClone(node->neighbors[i], clones);
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function parseAdjList(raw) {
    const text = String(raw ?? "").trim();
    if (!text || text === "[]" || text === "empty") return [];

    // Support JSON-style [[2,4],[1,3],[2,4],[1,3]]
    if (text.startsWith("[")) {
        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch {
            throw new Error("Invalid adjacency list format. Use e.g. [[2,4],[1,3],[2,4],[1,3]].");
        }
        if (!Array.isArray(parsed)) {
            throw new Error("adjList must be an array of neighbor arrays.");
        }
        return validateAdjList(parsed);
    }

    // Support semicolon-separated format: "2,4; 1,3; 2,4; 1,3"
    const groups = text.split(";").map((part) => {
        const trimmed = part.trim();
        if (!trimmed) return [];
        return trimmed.split(",").map((tok) => {
            const num = Number(tok.trim());
            if (!Number.isInteger(num)) {
                throw new Error(`Invalid node value "${tok.trim()}" in adjList.`);
            }
            return num;
        });
    });
    return validateAdjList(groups);
}

function validateAdjList(adj) {
    const v = adj.length;
    if (v > 8) {
        throw new Error("Please use at most 8 nodes for clear side-by-side graph visualization.");
    }
    for (let i = 0; i < v; i += 1) {
        if (!Array.isArray(adj[i])) {
            throw new Error("Each adjacency entry must be a list of neighbor node indices.");
        }
        const seen = new Set();
        for (const nb of adj[i]) {
            if (!Number.isInteger(nb) || nb < 1 || nb > v) {
                throw new Error(`Neighbor ${nb} for node ${i + 1} is out of range 1..${v}.`);
            }
            if (nb === i + 1) {
                throw new Error(`Self-loop on node ${i + 1} is not allowed.`);
            }
            if (seen.has(nb)) {
                throw new Error(`Duplicate neighbor ${nb} on node ${i + 1}.`);
            }
            seen.add(nb);
        }
    }
    // Enforce undirected symmetry
    for (let i = 0; i < v; i += 1) {
        for (const nb of adj[i]) {
            if (!adj[nb - 1].includes(i + 1)) {
                throw new Error(`Graph must be undirected: node ${i + 1} lists ${nb}, but ${nb} does not list ${i + 1}.`);
            }
        }
    }
    return adj;
}

function nodePositions(v, cx, cy, radius) {
    const pos = {};
    if (v === 1) {
        pos[1] = [cx, cy];
        return pos;
    }
    if (v === 2) {
        pos[1] = [cx - radius * 0.65, cy];
        pos[2] = [cx + radius * 0.65, cy];
        return pos;
    }
    const startAngle = -Math.PI * 0.75; // Top-left for node 1
    for (let i = 0; i < v; i += 1) {
        const ang = startAngle + (2 * Math.PI * i) / v;
        pos[i + 1] = [cx + radius * Math.cos(ang), cy + radius * Math.sin(ang)];
    }
    return pos;
}

function renderCloneGraphSvg(snap) {
    const { v, adj, clonedSet, wiredEdges, activeNode, activeEdge, hitEdge, callStack, actionText, phase } = snap;
    const totalH = 508;
    const svg = createAtelierCanvas(920, totalH, `Clone Graph: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "133. Clone Graph",
        subtitle: `|  V = ${v}  |  DFS + clones map`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    const cardY = 60;
    const cardH = 304;
    const leftX = 32;
    const rightX = 484;
    const cardW = 404;

    drawCard(svg, leftX, cardY, cardW, cardH);
    drawCard(svg, rightX, cardY, cardW, cardH, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: leftX + 20, y: cardY + 20, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 12, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "ORIGINAL GRAPH"));
    svg.appendChild(svgEl("text", { x: rightX + 20, y: cardY + 20, fill: PALETTE.tealBright, "font-family": FONT_UI, "font-size": 12, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "CLONED GRAPH (new Node)"));

    const leftCenter = [leftX + cardW / 2, cardY + 168];
    const rightCenter = [rightX + cardW / 2, cardY + 168];
    const radius = v <= 4 ? 92 : v <= 6 ? 102 : 108;
    const origPos = nodePositions(v, leftCenter[0], leftCenter[1], radius);
    const clonePos = nodePositions(v, rightCenter[0], rightCenter[1], radius);

    if (v === 0) {
        svg.appendChild(svgEl("text", { x: leftCenter[0], y: leftCenter[1], fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "text-anchor": "middle", "dominant-baseline": "central" }, "node == NULL"));
        svg.appendChild(svgEl("text", { x: rightCenter[0], y: rightCenter[1], fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 14, "text-anchor": "middle", "dominant-baseline": "central" }, "return NULL"));
    } else {
        const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
        const drawnUndir = new Set();

        // Original undirected edges
        for (let i = 0; i < v; i += 1) {
            const u = i + 1;
            for (const w of adj[i]) {
                const k = edgeKey(u, w);
                if (drawnUndir.has(k)) continue;
                drawnUndir.add(k);
                const p0 = origPos[u];
                const p1 = origPos[w];
                const isActive = activeEdge && edgeKey(activeEdge[0], activeEdge[1]) === k;
                const isHit = hitEdge && edgeKey(hitEdge[0], hitEdge[1]) === k;
                svg.appendChild(svgEl("line", {
                    x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1],
                    stroke: isHit ? PALETTE.emerald : isActive ? PALETTE.brassBright : PALETTE.borderStrong,
                    "stroke-width": isActive || isHit ? 3.2 : 2.0,
                    "stroke-linecap": "round",
                }));
            }
        }

        // Cloned edges (ghost first, then wired)
        drawnUndir.clear();
        for (let i = 0; i < v; i += 1) {
            const u = i + 1;
            for (const w of adj[i]) {
                const k = edgeKey(u, w);
                if (drawnUndir.has(k)) continue;
                drawnUndir.add(k);
                const p0 = clonePos[u];
                const p1 = clonePos[w];
                const dirUW = wiredEdges.has(`${u}->${w}`);
                const dirWU = wiredEdges.has(`${w}->${u}`);
                const anyWired = dirUW || dirWU;
                const bothWired = dirUW && dirWU;
                svg.appendChild(svgEl("line", {
                    x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1],
                    stroke: bothWired ? PALETTE.emerald : anyWired ? PALETTE.teal : "#1f2b3a",
                    "stroke-width": bothWired ? 2.6 : anyWired ? 2.1 : 1.4,
                    "stroke-dasharray": anyWired ? null : "4 5",
                    "stroke-linecap": "round",
                }));
            }
        }

        // Original nodes
        const rNode = v <= 6 ? 21 : 18;
        for (let id = 1; id <= v; id += 1) {
            const [x, y] = origPos[id];
            const isActive = activeNode === id;
            const isCloned = clonedSet.has(id);
            const isHitTarget = hitEdge && hitEdge[1] === id;

            if (isActive || isHitTarget) {
                svg.appendChild(svgEl("circle", { cx: x, cy: y, r: rNode + 5, fill: "none", stroke: isHitTarget ? PALETTE.emeraldGlow : PALETTE.brassGlow, "stroke-width": 4 }));
            }
            svg.appendChild(svgEl("circle", {
                cx: x, cy: y, r: rNode,
                fill: isHitTarget ? PALETTE.emeraldBg : isActive ? PALETTE.brassBg : isCloned ? PALETTE.indigoBg : PALETTE.cardInner,
                stroke: isHitTarget ? PALETTE.emerald : isActive ? PALETTE.brassBright : isCloned ? PALETTE.indigo : PALETTE.borderStrong,
                "stroke-width": isActive || isHitTarget ? 2.4 : 1.7,
            }));
            svg.appendChild(svgEl("text", { x, y, fill: isHitTarget ? PALETTE.emerald : isActive ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${id}`));
        }

        // Cloned nodes
        for (let id = 1; id <= v; id += 1) {
            const [x, y] = clonePos[id];
            const isCloned = clonedSet.has(id);
            const isActive = activeNode === id && isCloned;
            const isHitTarget = hitEdge && hitEdge[1] === id;

            if (isCloned) {
                if (isActive || isHitTarget) {
                    svg.appendChild(svgEl("circle", { cx: x, cy: y, r: rNode + 5, fill: "none", stroke: isHitTarget ? PALETTE.emeraldGlow : PALETTE.tealGlow, "stroke-width": 4 }));
                }
                svg.appendChild(svgEl("circle", {
                    cx: x, cy: y, r: rNode,
                    fill: isHitTarget || phase === "done" ? PALETTE.emeraldBg : PALETTE.tealBg,
                    stroke: isHitTarget || phase === "done" ? PALETTE.emerald : PALETTE.tealBright,
                    "stroke-width": isActive || isHitTarget ? 2.4 : 1.8,
                }));
                svg.appendChild(svgEl("text", { x, y, fill: isHitTarget || phase === "done" ? PALETTE.emerald : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${id}'`));
            } else {
                svg.appendChild(svgEl("circle", { cx: x, cy: y, r: rNode, fill: "#0b1118", stroke: PALETTE.border, "stroke-width": 1.3, "stroke-dasharray": "4 4" }));
                svg.appendChild(svgEl("text", { x, y, fill: PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, `${id}'`));
            }
        }

        // Center bridge arrow showing live clones[node] mapping
        if (activeNode !== null && clonedSet.has(activeNode) && (phase === "alloc" || phase === "hit")) {
            const p0 = [origPos[activeNode][0] + rNode + 2, origPos[activeNode][1]];
            const p2 = [clonePos[activeNode][0] - rNode - 2, clonePos[activeNode][1]];
            const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 - 22];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            const beamCol = phase === "hit" ? PALETTE.emerald : PALETTE.tealBright;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: beamCol, "stroke-width": 2.2, "stroke-dasharray": phase === "hit" ? "6 4" : null, "stroke-linecap": "round" }));
            const mid = quadBezierPoint(p0, p1, p2, 0.5);
            drawPill(svg, mid[0], mid[1], 76, 18, phase === "hit" ? "REUSE" : "new Node", {
                fill: phase === "hit" ? PALETTE.emeraldBg : PALETTE.tealBg,
                border: beamCol,
                fg: beamCol,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
            });
        } else {
            drawVectorIcon(svg, 460, cardY + cardH / 2, "right", PALETTE.textSubtle, 1.3);
        }

        // Active DFS directional arrow inside original graph
        if (activeEdge) {
            const [u, w] = activeEdge;
            drawArrowSegment(svg, origPos[u], origPos[w], hitEdge ? PALETTE.emerald : PALETTE.brassBright, { width: 2.2, headLen: 7.5, headHalfW: 4.2 });
        }
    }

    // Bottom Panel: clones map + call stack + return action
    const botY = 378;
    drawCard(svg, 32, botY, 856, 108, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: 52, y: botY + 22, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "clones"));
    svg.appendChild(svgEl("text", { x: 112, y: botY + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `(size = ${clonedSet.size} / ${v})`));

    let px = 224;
    for (let id = 1; id <= v; id += 1) {
        if (!clonedSet.has(id)) continue;
        const lbl = `${id}→${id}'`;
        const pw = 60;
        drawPill(svg, px + pw / 2, botY + 22, pw, 22, lbl, {
            fill: activeNode === id ? PALETTE.tealBg : PALETTE.cardInner,
            border: activeNode === id ? PALETTE.tealBright : PALETTE.emerald,
            fg: activeNode === id ? PALETTE.tealBright : PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });
        px += pw + 8;
        if (px + pw > 868) break;
    }

    const stackText = callStack.length ? `Call stack: ${callStack.map((x) => `dfsClone(${x})`).join(" → ")}` : "Call stack: (empty)";
    svg.appendChild(svgEl("text", { x: 52, y: botY + 56, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(stackText, 816, 11.5, 9, true), "dominant-baseline": "central" }, stackText));

    const actCol = phase === "done" || phase === "hit" ? PALETTE.emerald : phase === "alloc" || phase === "wire" ? PALETTE.tealBright : PALETTE.brassBright;
    svg.appendChild(svgEl("text", { x: 52, y: botY + 84, fill: actCol, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 816, 12, 9.2, true), "font-weight": 700, "dominant-baseline": "central" }, actionText));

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
                    host.appendChild(renderCloneGraphSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 133,
    title: "133. Clone Graph — DFS + Clone Map",
    subtitle: "Registers `clones[node] = copy` before recursing into neighbors so cycles reuse the existing clone.",
    stageOnly: true,
    presets: [
        { name: "4-Cycle", input: { adjList: "[[2,4],[1,3],[2,4],[1,3]]" } },
        { name: "Triangle + Tail", input: { adjList: "[[2,3],[1,3,4],[1,2],[2]]" } },
        { name: "Single Node", input: { adjList: "[[]]" } },
        { name: "Empty Graph", input: { adjList: "" } },
    ],
    fields: [
        { key: "adjList", label: "adjList (JSON or semicolon-separated)", type: "text", placeholder: "[[2,4],[1,3],[2,4],[1,3]]" },
    ],
    code: [
        "Node* dfsClone(Node* node, map<Node*, Node*> &clones) {",
        "    if (!node) return NULL;",
        "    if (clones[node]) return clones[node];",
        "    Node* copy = new Node(node->val, node->neighbors);",
        "    clones[node] = copy;",
        "    for (int i = 0; i < node->neighbors.size(); ++i)",
        "        copy->neighbors[i] = dfsClone(node->neighbors[i], clones);",
        "    return copy;",
        "}",
    ],
    randomInput() {
        const v = 3 + Math.floor(Math.random() * 4); // 3..6 connected undirected graph
        const adj = Array.from({ length: v }, () => new Set());
        // Start with a random spanning tree so the graph is connected
        for (let u = 2; u <= v; u += 1) {
            const p = 1 + Math.floor(Math.random() * (u - 1));
            adj[u - 1].add(p);
            adj[p - 1].add(u);
        }
        // Add 1-3 extra cycle edges
        const extra = 1 + Math.floor(Math.random() * Math.min(3, v));
        for (let k = 0; k < extra; k += 1) {
            const a = 1 + Math.floor(Math.random() * v);
            const b = 1 + Math.floor(Math.random() * v);
            if (a !== b) {
                adj[a - 1].add(b);
                adj[b - 1].add(a);
            }
        }
        const arr = adj.map((s) => [...s].sort((x, y) => x - y));
        return { adjList: JSON.stringify(arr) };
    },
    trace(input) {
        const adj = parseAdjList(input?.adjList);
        const v = adj.length;
        const steps = [];

        if (v === 0) {
            steps.push(
                makeStep("Empty graph: return NULL", "`if (!node) return NULL;` handles an empty input immediately.", {
                    v: 0, adj, clonedSet: new Set(), wiredEdges: new Set(),
                    activeNode: null, activeEdge: null, hitEdge: null, callStack: [],
                    actionText: "if (!node) return NULL;", phase: "done",
                    badgeText: "NULL", badgeTone: "crimson", badgeIcon: "cross",
                })
            );
            Object.assign(steps.at(-1), { result: [], computationComplete: true, playbackTruncated: false });
            return steps;
        }

        const clonedSet = new Set();
        const wiredEdges = new Set();
        const callStack = [];
        const MAX_STEPS = 175;

        steps.push(
            makeStep("Initialize empty `clones` map", `Call dfsClone(node 1, clones) on a ${v}-node undirected graph.`, {
                v, adj, clonedSet: new Set(clonedSet), wiredEdges: new Set(wiredEdges),
                activeNode: 1, activeEdge: null, hitEdge: null, callStack: [],
                actionText: "map<Node*, Node*> clones;  ->  return dfsClone(1, clones);", phase: "init",
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
            })
        );

        function dfsClone(nodeVal, parentVal) {
            if (steps.length >= MAX_STEPS) return;
            callStack.push(nodeVal);

            if (clonedSet.has(nodeVal)) {
                steps.push(
                    makeStep(`Cache hit: clones[${nodeVal}] already exists`, `Return cloned node ${nodeVal}' immediately to break the cycle.`, {
                        v, adj, clonedSet: new Set(clonedSet), wiredEdges: new Set(wiredEdges),
                        activeNode: nodeVal, activeEdge: parentVal ? [parentVal, nodeVal] : null,
                        hitEdge: parentVal ? [parentVal, nodeVal] : null, callStack: callStack.slice(),
                        actionText: `if (clones[${nodeVal}]) return clones[${nodeVal}];  (cycle avoided)`, phase: "hit",
                        badgeText: "CACHE HIT", badgeTone: "emerald", badgeIcon: "check",
                    })
                );
                callStack.pop();
                return;
            }

            clonedSet.add(nodeVal);
            steps.push(
                makeStep(`Clone node ${nodeVal} -> ${nodeVal}' and register in map`, `clones[${nodeVal}] = new Node(${nodeVal}) BEFORE recursing on neighbors.`, {
                    v, adj, clonedSet: new Set(clonedSet), wiredEdges: new Set(wiredEdges),
                    activeNode: nodeVal, activeEdge: parentVal ? [parentVal, nodeVal] : null,
                    hitEdge: null, callStack: callStack.slice(),
                    actionText: `copy = new Node(${nodeVal});  clones[${nodeVal}] = copy;`, phase: "alloc",
                    badgeText: `CLONE ${nodeVal}'`, badgeTone: "teal", badgeIcon: null,
                })
            );

            for (let i = 0; i < adj[nodeVal - 1].length; i += 1) {
                if (steps.length >= MAX_STEPS) break;
                const nb = adj[nodeVal - 1][i];
                dfsClone(nb, nodeVal);
                wiredEdges.add(`${nodeVal}->${nb}`);
                if (steps.length < MAX_STEPS) {
                    steps.push(
                        makeStep(`Wire ${nodeVal}'->neighbors[${i}] = ${nb}'`, `Assigned returned clone ${nb}' into node ${nodeVal}' neighbor list.`, {
                            v, adj, clonedSet: new Set(clonedSet), wiredEdges: new Set(wiredEdges),
                            activeNode: nodeVal, activeEdge: [nodeVal, nb], hitEdge: null,
                            callStack: callStack.slice(),
                            actionText: `${nodeVal}'->neighbors[${i}] = ${nb}';`, phase: "wire",
                            badgeText: `WIRE ${nodeVal}'→${nb}'`, badgeTone: "indigo", badgeIcon: "right",
                        })
                    );
                }
            }

            callStack.pop();
        }

        dfsClone(1, null);

        steps.push(
            makeStep("Complete: return cloned node 1'", `All ${v} nodes cloned and all ${wiredEdges.size} directed neighbor pointers wired.`, {
                v, adj, clonedSet: new Set(clonedSet), wiredEdges: new Set(wiredEdges),
                activeNode: 1, activeEdge: null, hitEdge: null, callStack: [],
                actionText: "return clones[1];  (deep copy complete)", phase: "done",
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            })
        );

        Object.assign(steps.at(-1), { result: adj.map((neighbors) => neighbors.slice()), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
