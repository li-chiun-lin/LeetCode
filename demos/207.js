/**
 * Interactive atelier SVG stage for LeetCode #207: Course Schedule.
 * Grounded strictly in `0/207. Course Schedule.md`:
 *   - Build adj[prereq].push_back(course) and ++inDegree[course]
 *   - Seed readyQueue with all i where inDegree[i] == 0, incrementing taken
 *   - While readyQueue non-empty: pop curr, for nextCourse in adj[curr]:
 *       if (--inDegree[nextCourse] == 0) { readyQueue.push(nextCourse); ++taken; }
 *   - return taken == numCourses
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function parsePrerequisites(raw, numCourses) {
    const cleaned = String(raw ?? "").trim();
    if (!cleaned) return [];
    const pairs = cleaned.match(/\d+\s*,\s*\d+/g);
    if (!pairs || pairs.length === 0) {
        throw new Error("prerequisites must be pairs like: 1,0; 2,0; 3,1");
    }
    const edges = [];
    const seen = new Set();
    for (const chunk of pairs) {
        const [aStr, bStr] = chunk.split(",").map((s) => s.trim());
        const course = Number(aStr);
        const prereq = Number(bStr);
        if (!Number.isInteger(course) || !Number.isInteger(prereq)) {
            throw new Error(`Invalid prerequisite pair "${chunk}".`);
        }
        if (course < 0 || course >= numCourses || prereq < 0 || prereq >= numCourses) {
            throw new Error(`Course IDs in "${chunk}" must be between 0 and ${numCourses - 1}.`);
        }
        const key = `${course},${prereq}`;
        if (!seen.has(key)) {
            seen.add(key);
            edges.push([course, prereq]);
        }
    }
    return edges;
}

function layoutGraph(n, adj, cardX, cardY, cardW, cardH) {
    // Attempt Kahn topological layering for clean DAG placement; remaining cycle nodes sit in a clean ring/column
    const deg = new Array(n).fill(0);
    for (let u = 0; u < n; u += 1) {
        for (const v of adj[u]) deg[v] += 1;
    }
    const layer = new Array(n).fill(-1);
    const q = [];
    for (let i = 0; i < n; i += 1) {
        if (deg[i] === 0) {
            layer[i] = 0;
            q.push(i);
        }
    }
    let head = 0;
    while (head < q.length) {
        const u = q[head++];
        for (const v of adj[u]) {
            deg[v] -= 1;
            if (deg[v] === 0) {
                layer[v] = layer[u] + 1;
                q.push(v);
            }
        }
    }

    const pos = new Array(n);
    const padX = 76;
    const padTop = 54;
    const padBot = 36;
    const usableW = cardW - 2 * padX;
    const usableH = cardH - padTop - padBot;

    if (q.length === n) {
        // Pure DAG layered layout
        const maxLayer = Math.max(0, ...layer);
        const groups = Array.from({ length: maxLayer + 1 }, () => []);
        for (let i = 0; i < n; i += 1) groups[layer[i]].push(i);

        for (let L = 0; L <= maxLayer; L += 1) {
            const members = groups[L];
            const cx = maxLayer === 0 ? cardX + cardW / 2 : cardX + padX + (L / maxLayer) * usableW;
            const spanH = members.length === 1 ? 0 : Math.min(usableH, (members.length - 1) * 76);
            const startY = cardY + padTop + usableH / 2 - spanH / 2;
            members.forEach((nodeId, idx) => {
                const cy = members.length === 1 ? cardY + padTop + usableH / 2 : startY + (idx / (members.length - 1)) * spanH;
                pos[nodeId] = [cx, cy];
            });
        }
        return pos;
    }

    // Mixed or pure cyclic graph: place acyclic prefix on left, cycle/blocked nodes on a crisp ellipse on the right
    const placed = [];
    const blocked = [];
    for (let i = 0; i < n; i += 1) {
        if (layer[i] >= 0) placed.push(i);
        else blocked.push(i);
    }

    if (placed.length > 0) {
        const maxLayer = Math.max(...placed.map((i) => layer[i]));
        const leftW = usableW * 0.34;
        const groups = Array.from({ length: maxLayer + 1 }, () => []);
        for (const i of placed) groups[layer[i]].push(i);
        for (let L = 0; L <= maxLayer; L += 1) {
            const members = groups[L];
            const cx = maxLayer === 0 ? cardX + padX + leftW * 0.4 : cardX + padX + (L / maxLayer) * leftW;
            const spanH = members.length === 1 ? 0 : Math.min(usableH, (members.length - 1) * 70);
            const startY = cardY + padTop + usableH / 2 - spanH / 2;
            members.forEach((nodeId, idx) => {
                const cy = members.length === 1 ? cardY + padTop + usableH / 2 : startY + (idx / (members.length - 1)) * spanH;
                pos[nodeId] = [cx, cy];
            });
        }
    }

    const ringCx = placed.length > 0 ? cardX + cardW * 0.68 : cardX + cardW / 2;
    const ringCy = cardY + padTop + usableH / 2;
    const rx = Math.min(placed.length > 0 ? 150 : 210, Math.max(72, blocked.length * 28));
    const ry = Math.min(72, Math.max(46, blocked.length * 18));
    blocked.forEach((nodeId, idx) => {
        const angle = -Math.PI / 2 + (2 * Math.PI * idx) / blocked.length;
        pos[nodeId] = [ringCx + rx * Math.cos(angle), ringCy + ry * Math.sin(angle)];
    });
    return pos;
}

function renderCourseGraphSvg(snap) {
    const { numCourses, adj, inDegree, queue, taken, nodeState, activeEdge, relaxedEdges, done, canFinish } = snap;
    const graphY = 58;
    const graphH = 266;
    const midY = graphY + graphH + 12;
    const midH = 122;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Course Schedule state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "207. Course Schedule",
        subtitle: "|  Kahn's BFS topological sort",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Graph Card
    drawCard(svg, 32, graphY, 856, graphH);
    svg.appendChild(
        svgEl("text", { x: 52, y: graphY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PREREQUISITE GRAPH  (prereq -> course)")
    );
    drawPill(svg, 804, graphY + 18, 132, 22, `taken = ${taken} / ${numCourses}`, {
        fill: canFinish && done ? PALETTE.emeraldBg : done && !canFinish ? PALETTE.crimsonBg : PALETTE.cardInner,
        border: canFinish && done ? PALETTE.emerald : done && !canFinish ? PALETTE.crimson : PALETTE.borderStrong,
        fg: canFinish && done ? PALETTE.emerald : done && !canFinish ? PALETTE.crimsonBright : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const nodePos = layoutGraph(numCourses, adj, 32, graphY, 856, graphH);
    const nodeR = numCourses <= 6 ? 24 : 20;

    // Build edge lookup for bidirectional curvature
    const edgeSet = new Set();
    for (let u = 0; u < numCourses; u += 1) {
        for (const v of adj[u]) edgeSet.add(`${u}->${v}`);
    }

    // Draw edges first
    for (let u = 0; u < numCourses; u += 1) {
        for (const v of adj[u]) {
            const pA = nodePos[u];
            const pB = nodePos[v];
            const key = `${u}->${v}`;
            const isActive = activeEdge === key;
            const isRelaxed = relaxedEdges.has(key);
            const isCycleLeftover = done && !canFinish && !isRelaxed;

            const color = isActive ? PALETTE.brassBright : isCycleLeftover ? PALETTE.crimson : isRelaxed ? PALETTE.emerald : PALETTE.borderStrong;
            const width = isActive ? 2.8 : isCycleLeftover ? 2.2 : isRelaxed ? 1.9 : 1.5;

            if (u === v) {
                // Self-loop
                const cx = pA[0];
                const cy = pA[1] - nodeR - 18;
                const d = `M ${cx - 10} ${pA[1] - nodeR + 2} C ${cx - 24} ${cy - 14}, ${cx + 24} ${cy - 14}, ${cx + 10} ${pA[1] - nodeR + 2}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": width }));
                drawArrowhead(svg, [cx + 16, cy + 4], [cx + 10, pA[1] - nodeR + 1], color, 7, 4);
                continue;
            }

            const dx = pB[0] - pA[0];
            const dy = pB[1] - pA[1];
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;
            const nx = -uy;
            const ny = ux;
            const hasReverse = edgeSet.has(`${v}->${u}`);
            const curveMag = hasReverse ? 24 : Math.abs(dy) < 12 && dist > 180 ? -18 : 0;

            const startPt = [pA[0] + ux * (nodeR + 2) + nx * (hasReverse ? 5 : 0), pA[1] + uy * (nodeR + 2) + ny * (hasReverse ? 5 : 0)];
            const endPt = [pB[0] - ux * (nodeR + 4) + nx * (hasReverse ? 5 : 0), pB[1] - uy * (nodeR + 4) + ny * (hasReverse ? 5 : 0)];
            const ctrlPt = [(startPt[0] + endPt[0]) / 2 + nx * curveMag, (startPt[1] + endPt[1]) / 2 + ny * curveMag];

            const d = `M ${startPt[0]} ${startPt[1]} Q ${ctrlPt[0]} ${ctrlPt[1]} ${endPt[0]} ${endPt[1]}`;
            if (isActive) {
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 7, "stroke-linecap": "round" }));
            }
            svg.appendChild(
                svgEl("path", {
                    d,
                    fill: "none",
                    stroke: color,
                    "stroke-width": width,
                    "stroke-dasharray": isRelaxed && !isActive ? "5 4" : null,
                    "stroke-linecap": "round",
                })
            );
            drawArrowhead(svg, quadBezierPoint(startPt, ctrlPt, endPt, 0.84), endPt, color, 8, 4.4);
        }
    }

    // Draw nodes
    for (let i = 0; i < numCourses; i += 1) {
        const [cx, cy] = nodePos[i];
        const st = nodeState[i];
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let glow = null;

        if (st === "active") {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            glow = PALETTE.tealGlow;
        } else if (st === "queued") {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            glow = PALETTE.brassGlow;
        } else if (st === "done") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (st === "blocked") {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            glow = PALETTE.crimsonGlow;
        }

        if (glow) {
            svg.appendChild(svgEl("circle", { cx, cy, r: nodeR + 4.5, fill: "none", stroke: glow, "stroke-width": 4 }));
        }
        svg.appendChild(svgEl("circle", { cx, cy, r: nodeR, fill, stroke: border, "stroke-width": st === "idle" ? 1.6 : 2.1 }));
        svg.appendChild(
            svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": numCourses <= 6 ? 15 : 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(i))
        );

        // Compact in-degree pill tucked beneath each node
        const degVal = inDegree[i];
        drawPill(svg, cx, cy + nodeR + 12, 42, 16, `in:${degVal}`, {
            fill: degVal === 0 ? PALETTE.emeraldBg : st === "blocked" ? PALETTE.crimsonBg : PALETTE.card,
            border: degVal === 0 ? PALETTE.emerald : st === "blocked" ? PALETTE.crimson : PALETTE.borderStrong,
            fg: degVal === 0 ? PALETTE.emerald : st === "blocked" ? PALETTE.crimsonBright : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 9.2,
            fontWeight: 700,
            strokeWidth: 1.0,
        });
    }

    // Legend
    const legY = graphY + graphH - 15;
    let lx = 52;
    for (const item of [
        { label: "queued", color: PALETTE.brass },
        { label: "active curr", color: PALETTE.teal },
        { label: "processed", color: PALETTE.emerald },
        { label: "cycle blocked", color: PALETTE.crimson },
    ]) {
        svg.appendChild(svgEl("circle", { cx: lx + 4, cy: legY, r: 3.8, fill: item.color }));
        svg.appendChild(svgEl("text", { x: lx + 13, y: legY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "dominant-baseline": "central" }, item.label));
        lx += estTextWidth(item.label, 10, false) + 34;
    }

    // Middle Left Card: readyQueue
    drawCard(svg, 32, midY, 376, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "READY QUEUE  (FIFO)")
    );
    svg.appendChild(
        svgEl("text", { x: 388, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `size = ${queue.length}`)
    );

    const qBoxY = midY + 42;
    drawCard(svg, 50, qBoxY, 340, 56, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    if (queue.length === 0) {
        svg.appendChild(
            svgEl("text", { x: 220, y: qBoxY + 28, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty queue")
        );
    } else {
        const chipW = Math.min(44, Math.floor((312 - (queue.length - 1) * 6) / queue.length));
        const totalQW = queue.length * chipW + (queue.length - 1) * 6;
        const qx0 = 220 - totalQW / 2;
        queue.forEach((cid, idx) => {
            const x = qx0 + idx * (chipW + 6);
            drawCard(svg, x, qBoxY + 12, chipW, 32, idx === 0 ? PALETTE.teal : PALETTE.brass, 1.5, idx === 0 ? PALETTE.tealBg : PALETTE.brassBg, 7);
            svg.appendChild(
                svgEl("text", { x: x + chipW / 2, y: qBoxY + 28, fill: idx === 0 ? PALETTE.tealBright : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(cid))
            );
        });
        svg.appendChild(svgEl("text", { x: 58, y: qBoxY + 69, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "dominant-baseline": "central" }, "front"));
        svg.appendChild(svgEl("text", { x: 382, y: qBoxY + 69, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central" }, "back"));
    }

    // Middle Right Card: inDegree array
    drawCard(svg, 424, midY, 464, midH);
    svg.appendChild(
        svgEl("text", { x: 444, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "IN-DEGREE ARRAY")
    );
    const cellGap = numCourses <= 6 ? 10 : 6;
    const cellW = Math.min(58, Math.floor((424 - (numCourses - 1) * cellGap) / numCourses));
    const totalCW = numCourses * cellW + (numCourses - 1) * cellGap;
    const cx0 = 656 - totalCW / 2;
    for (let i = 0; i < numCourses; i += 1) {
        const x = cx0 + i * (cellW + cellGap);
        const y = midY + 42;
        const val = inDegree[i];
        const isHit = snap.highlightDeg === i;
        const isBlocked = done && !canFinish && val > 0;
        const border = isHit ? PALETTE.brassBright : isBlocked ? PALETTE.crimson : val === 0 ? PALETTE.emerald : PALETTE.borderStrong;
        const fill = isHit ? PALETTE.brassBg : isBlocked ? PALETTE.crimsonBg : val === 0 ? PALETTE.emeraldBg : PALETTE.cardInner;
        const fg = isHit ? PALETTE.brassBright : isBlocked ? PALETTE.crimsonBright : val === 0 ? PALETTE.emerald : PALETTE.text;
        drawCard(svg, x, y, cellW, 44, border, isHit ? 2.0 : 1.4, fill, 8);
        svg.appendChild(
            svgEl("text", { x: x + cellW / 2, y: y + 22, fill: fg, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val))
        );
        svg.appendChild(
            svgEl("text", { x: x + cellW / 2, y: y + 58, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `c${i}`)
        );
    }

    // Bottom Return Card
    const retCy = retY + 33;
    const retBorder = done ? (canFinish ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border;
    drawCard(svg, 32, retY, 856, 66, retBorder, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `taken == numCourses  (${taken} == ${numCourses})`)
    );

    const resLabel = done ? (canFinish ? "true" : "false") : "pending";
    drawPill(svg, 466, retCy, 126, 34, resLabel, {
        fill: done ? (canFinish ? PALETTE.emeraldBg : PALETTE.crimsonBg) : PALETTE.cardInner,
        border: done ? (canFinish ? PALETTE.emerald : PALETTE.crimson) : PALETTE.borderStrong,
        fg: done ? (canFinish ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: done ? (canFinish ? "check" : "cross") : null,
        iconScale: 0.9,
    });

    const rightNote = done
        ? canFinish
            ? "All courses can be finished"
            : `Cycle blocks ${numCourses - taken} course${numCourses - taken === 1 ? "" : "s"}`
        : "O(V + E) time  |  O(V + E) space";
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: done ? (canFinish ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(rightNote, 310, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, rightNote)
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
                    host.appendChild(renderCourseGraphSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 207,
    title: "207. Course Schedule — Kahn's BFS",
    subtitle: "Detects cycles in the prerequisite graph by peeling zero-`inDegree` courses in BFS order and verifying `taken == numCourses`.",
    stageOnly: true,
    presets: [
        { name: "Diamond DAG", input: { numCourses: 4, prerequisites: "1,0; 2,0; 3,1; 3,2" } },
        { name: "Simple Cycle", input: { numCourses: 2, prerequisites: "1,0; 0,1" } },
        { name: "Partial Cycle", input: { numCourses: 5, prerequisites: "1,0; 2,1; 3,2; 1,3; 4,0" } },
        { name: "Independent", input: { numCourses: 4, prerequisites: "" } },
    ],
    fields: [
        {
            key: "numCourses",
            label: "numCourses (1–10)",
            type: "number",
            min: 1,
            max: 10,
            placeholder: "4",
        },
        {
            key: "prerequisites",
            label: "prerequisites (pairs a,b separated by ;)",
            type: "text",
            placeholder: "1,0; 2,0; 3,1; 3,2",
        },
    ],
    code: [
        "vector<vector<int>> adj(numCourses);",
        "vector<int> inDegree(numCourses);",
        "for (auto& edge : prerequisites) {",
        "    adj[edge[1]].push_back(edge[0]);",
        "    ++inDegree[edge[0]];",
        "}",
        "int taken = 0;",
        "queue<int> readyQueue;",
        "for (int i = 0; i < numCourses; ++i)",
        "    if (inDegree[i] == 0) { readyQueue.push(i); ++taken; }",
        "while (readyQueue.size()) {",
        "    int curr = readyQueue.front(); readyQueue.pop();",
        "    for (int nextCourse : adj[curr])",
        "        if (--inDegree[nextCourse] == 0) { readyQueue.push(nextCourse); ++taken; }",
        "}",
        "return taken == numCourses;",
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 4);
        const makeCycle = Math.random() < 0.4;
        const pairs = [];
        for (let b = 0; b < n; b += 1) {
            for (let a = b + 1; a < n; a += 1) {
                if (Math.random() < 0.38) pairs.push(`${a},${b}`);
            }
        }
        if (makeCycle) {
            const c0 = n - 1;
            const c1 = Math.max(0, n - 3);
            pairs.push(`${c1},${c0}`);
            if (pairs.length < 3) {
                pairs.push(`${c0},${c1}`);
            }
        } else if (pairs.length === 0) {
            pairs.push(`1,0`);
        }
        return { numCourses: n, prerequisites: [...new Set(pairs)].join("; ") };
    },
    trace(input) {
        const numCourses = Number(input?.numCourses);
        if (!Number.isInteger(numCourses) || numCourses < 1 || numCourses > 10) {
            throw new Error("numCourses must be an integer between 1 and 10.");
        }
        const edges = parsePrerequisites(input?.prerequisites, numCourses);

        const adj = Array.from({ length: numCourses }, () => []);
        const inDegree = new Array(numCourses).fill(0);
        for (const [course, prereq] of edges) {
            adj[prereq].push(course);
            inDegree[course] += 1;
        }

        const queue = [];
        const nodeState = new Array(numCourses).fill("idle");
        const relaxedEdges = new Set();
        let taken = 0;
        const steps = [];

        const snap = (overrides = {}) => ({
            numCourses,
            adj,
            inDegree: [...inDegree],
            queue: [...queue],
            taken,
            nodeState: [...nodeState],
            activeEdge: null,
            relaxedEdges: new Set(relaxedEdges),
            highlightDeg: null,
            done: false,
            canFinish: false,
            badgeText: "BUILDING",
            badgeTone: "neutral",
            badgeIcon: null,
            ...overrides,
        });

        steps.push(
            makeStep(
                "Build adj & inDegree",
                `Built ${edges.length} directed prerequisite edge${edges.length === 1 ? "" : "s"} for ${numCourses} courses.`,
                snap({ badgeText: "GRAPH READY", badgeTone: "neutral" })
            )
        );

        for (let i = 0; i < numCourses; i += 1) {
            if (inDegree[i] === 0) {
                queue.push(i);
                taken += 1;
                nodeState[i] = "queued";
                steps.push(
                    makeStep(
                        `Seed readyQueue with course ${i}`,
                        `inDegree[${i}] == 0, so enqueue ${i} and increment taken to ${taken}.`,
                        snap({ highlightDeg: i, badgeText: "SEED QUEUE", badgeTone: "brass", badgeIcon: "right" })
                    )
                );
            }
        }

        while (queue.length > 0) {
            const curr = queue.shift();
            nodeState[curr] = "active";
            steps.push(
                makeStep(
                    `Pop curr = course ${curr}`,
                    `Processing ${adj[curr].length} dependent course${adj[curr].length === 1 ? "" : "s"} unlocked by ${curr}.`,
                    snap({ badgeText: `POP ${curr}`, badgeTone: "teal", badgeIcon: "down" })
                )
            );

            for (const nextCourse of adj[curr]) {
                const edgeKey = `${curr}->${nextCourse}`;
                inDegree[nextCourse] -= 1;
                relaxedEdges.add(edgeKey);
                const unlocked = inDegree[nextCourse] === 0;
                if (unlocked) {
                    queue.push(nextCourse);
                    taken += 1;
                    nodeState[nextCourse] = "queued";
                }
                steps.push(
                    makeStep(
                        unlocked ? `Unlock & enqueue course ${nextCourse}` : `Decrement inDegree[${nextCourse}] -> ${inDegree[nextCourse]}`,
                        unlocked
                            ? `Relaxed edge ${curr} -> ${nextCourse}; inDegree[${nextCourse}] reached 0 so push to readyQueue (taken = ${taken}).`
                            : `Relaxed edge ${curr} -> ${nextCourse}; ${inDegree[nextCourse]} prerequisite(s) remain.`,
                        snap({
                            activeEdge: edgeKey,
                            highlightDeg: nextCourse,
                            badgeText: unlocked ? `UNLOCK ${nextCourse}` : "RELAX EDGE",
                            badgeTone: unlocked ? "emerald" : "brass",
                            badgeIcon: unlocked ? "check" : "right",
                        })
                    )
                );
            }

            nodeState[curr] = "done";
        }

        const canFinish = taken === numCourses;
        if (!canFinish) {
            for (let i = 0; i < numCourses; i += 1) {
                if (nodeState[i] !== "done") nodeState[i] = "blocked";
            }
        }

        steps.push(
            makeStep(
                `Return ${canFinish}`,
                canFinish
                    ? `All ${numCourses} courses reached inDegree == 0 and were taken.`
                    : `Queue emptied with taken = ${taken} < ${numCourses}; remaining courses form or depend on a cycle.`,
                snap({
                    done: true,
                    canFinish,
                    badgeText: canFinish ? "CAN FINISH" : "CYCLE BLOCKED",
                    badgeTone: canFinish ? "emerald" : "crimson",
                    badgeIcon: canFinish ? "check" : "cross",
                })
            )
        );

        Object.assign(steps[steps.length - 1], { result: canFinish, computationComplete: true });
        return steps;
    },
};
