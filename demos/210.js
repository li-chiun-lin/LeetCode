/**
 * Interactive atelier SVG stage for LeetCode #210: Course Schedule II.
 * Grounded strictly in `0/210. Course Schedule II.md`:
 *   - Build adj[prereq].push_back(course) and ++inDegree[course]
 *   - Seed readyQueue with all i where inDegree[i] == 0
 *   - While readyQueue non-empty: pop curr, order.push_back(curr),
 *       for nextCourse in adj[curr]: if (--inDegree[nextCourse] == 0) readyQueue.push(nextCourse)
 *   - if (order.size() != numCourses) return {}; return order;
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
    drawVectorIcon,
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
        throw new Error("prerequisites must be pairs like: 1,0; 2,0; 3,1; 3,2");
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
    const padTop = 52;
    const padBot = 36;
    const usableW = cardW - 2 * padX;
    const usableH = cardH - padTop - padBot;

    if (q.length === n) {
        const maxLayer = Math.max(0, ...layer);
        const groups = Array.from({ length: maxLayer + 1 }, () => []);
        for (let i = 0; i < n; i += 1) groups[layer[i]].push(i);
        for (let L = 0; L <= maxLayer; L += 1) {
            const members = groups[L];
            const cx = maxLayer === 0 ? cardX + cardW / 2 : cardX + padX + (L / maxLayer) * usableW;
            const spanH = members.length === 1 ? 0 : Math.min(usableH, (members.length - 1) * 74);
            const startY = cardY + padTop + usableH / 2 - spanH / 2;
            members.forEach((nodeId, idx) => {
                const cy = members.length === 1 ? cardY + padTop + usableH / 2 : startY + (idx / (members.length - 1)) * spanH;
                pos[nodeId] = [cx, cy];
            });
        }
        return pos;
    }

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

function renderCourseOrderSvg(snap) {
    const { numCourses, adj, inDegree, queue, order, nodeState, activeEdge, relaxedEdges, done, valid } = snap;
    const graphY = 58;
    const graphH = 258;
    const midY = graphY + graphH + 12;
    const midH = 114;
    const retY = midY + midH + 12;
    const retH = 82;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Course Schedule II state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "210. Course Schedule II",
        subtitle: "|  Kahn's BFS topological order",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Graph Card
    drawCard(svg, 32, graphY, 856, graphH);
    svg.appendChild(
        svgEl("text", { x: 52, y: graphY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PREREQUISITE GRAPH  (prereq -> course)")
    );
    drawPill(svg, 804, graphY + 18, 134, 22, `placed = ${order.length} / ${numCourses}`, {
        fill: done ? (valid ? PALETTE.emeraldBg : PALETTE.crimsonBg) : PALETTE.cardInner,
        border: done ? (valid ? PALETTE.emerald : PALETTE.crimson) : PALETTE.borderStrong,
        fg: done ? (valid ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const nodePos = layoutGraph(numCourses, adj, 32, graphY, 856, graphH);
    const nodeR = numCourses <= 6 ? 23 : 19;
    const rankMap = new Map();
    order.forEach((cid, idx) => rankMap.set(cid, idx + 1));

    const edgeSet = new Set();
    for (let u = 0; u < numCourses; u += 1) {
        for (const v of adj[u]) edgeSet.add(`${u}->${v}`);
    }

    for (let u = 0; u < numCourses; u += 1) {
        for (const v of adj[u]) {
            const pA = nodePos[u];
            const pB = nodePos[v];
            const key = `${u}->${v}`;
            const isActive = activeEdge === key;
            const isRelaxed = relaxedEdges.has(key);
            const isCycleLeftover = done && !valid && !isRelaxed;

            const color = isActive ? PALETTE.brassBright : isCycleLeftover ? PALETTE.crimson : isRelaxed ? PALETTE.emerald : PALETTE.borderStrong;
            const width = isActive ? 2.8 : isCycleLeftover ? 2.2 : isRelaxed ? 1.9 : 1.5;

            if (u === v) {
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
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": width, "stroke-dasharray": isRelaxed && !isActive ? "5 4" : null, "stroke-linecap": "round" }));
            drawArrowhead(svg, quadBezierPoint(startPt, ctrlPt, endPt, 0.84), endPt, color, 8, 4.4);
        }
    }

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
        svg.appendChild(svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": numCourses <= 6 ? 15 : 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));

        // Stamp topological rank badge at top-right once added to order
        if (rankMap.has(i)) {
            const rx = cx + nodeR * 0.85;
            const ry = cy - nodeR * 0.82;
            svg.appendChild(svgEl("circle", { cx: rx, cy: ry, r: 9.5, fill: PALETTE.emerald, stroke: PALETTE.bg, "stroke-width": 1.6 }));
            svg.appendChild(svgEl("text", { x: rx, y: ry, fill: PALETTE.bg, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 800, "text-anchor": "middle", "dominant-baseline": "central" }, String(rankMap.get(i))));
        }

        const degVal = inDegree[i];
        drawPill(svg, cx, cy + nodeR + 11, 40, 15, `in:${degVal}`, {
            fill: degVal === 0 ? PALETTE.emeraldBg : st === "blocked" ? PALETTE.crimsonBg : PALETTE.card,
            border: degVal === 0 ? PALETTE.emerald : st === "blocked" ? PALETTE.crimson : PALETTE.borderStrong,
            fg: degVal === 0 ? PALETTE.emerald : st === "blocked" ? PALETTE.crimsonBright : PALETTE.textMuted,
            fontFamily: FONT_MONO,
            fontSize: 9,
            fontWeight: 700,
            strokeWidth: 1.0,
        });
    }

    // Middle Left Card: readyQueue
    drawCard(svg, 32, midY, 376, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "READY QUEUE  (FIFO)")
    );
    drawCard(svg, 50, midY + 38, 340, 56, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    if (queue.length === 0) {
        svg.appendChild(svgEl("text", { x: 220, y: midY + 66, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty queue"));
    } else {
        const chipW = Math.min(44, Math.floor((312 - (queue.length - 1) * 6) / queue.length));
        const totalQW = queue.length * chipW + (queue.length - 1) * 6;
        const qx0 = 220 - totalQW / 2;
        queue.forEach((cid, idx) => {
            const x = qx0 + idx * (chipW + 6);
            drawCard(svg, x, midY + 50, chipW, 32, idx === 0 ? PALETTE.teal : PALETTE.brass, 1.5, idx === 0 ? PALETTE.tealBg : PALETTE.brassBg, 7);
            svg.appendChild(svgEl("text", { x: x + chipW / 2, y: midY + 66, fill: idx === 0 ? PALETTE.tealBright : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(cid)));
        });
    }

    // Middle Right Card: inDegree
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
        const y = midY + 38;
        const val = inDegree[i];
        const isHit = snap.highlightDeg === i;
        const isBlocked = done && !valid && val > 0;
        const border = isHit ? PALETTE.brassBright : isBlocked ? PALETTE.crimson : val === 0 ? PALETTE.emerald : PALETTE.borderStrong;
        const fill = isHit ? PALETTE.brassBg : isBlocked ? PALETTE.crimsonBg : val === 0 ? PALETTE.emeraldBg : PALETTE.cardInner;
        const fg = isHit ? PALETTE.brassBright : isBlocked ? PALETTE.crimsonBright : val === 0 ? PALETTE.emerald : PALETTE.text;
        drawCard(svg, x, y, cellW, 42, border, isHit ? 2.0 : 1.4, fill, 8);
        svg.appendChild(svgEl("text", { x: x + cellW / 2, y: y + 21, fill: fg, "font-family": FONT_MONO, "font-size": 15.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
        svg.appendChild(svgEl("text", { x: x + cellW / 2, y: y + 55, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `c${i}`));
    }

    // Bottom Output Ribbon: topological order
    const retBorder = done ? (valid ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border;
    drawCard(svg, 32, retY, 856, retH, retBorder, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TOPOLOGICAL ORDER  (RETURN)")
    );
    const statusTxt = done
        ? valid
            ? "order.size() == numCourses"
            : `cycle detected -> return { } (${order.length} < ${numCourses})`
        : "O(V + E) time  |  O(V + E) space";
    svg.appendChild(
        svgEl("text", { x: 868, y: retY + 18, fill: done ? (valid ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(statusTxt, 380, 10.5, 8.5, true), "text-anchor": "end", "dominant-baseline": "central" }, statusTxt)
    );

    if (done && !valid) {
        drawPill(svg, 460, retY + 51, 174, 34, "{ }  (impossible)", {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 13.5,
            fontWeight: 700,
            icon: "cross",
            iconScale: 0.86,
        });
    } else {
        const slotGap = numCourses <= 7 ? 24 : 18;
        const slotW = Math.min(54, Math.floor((760 - (numCourses - 1) * slotGap) / numCourses));
        const totW = numCourses * slotW + (numCourses - 1) * slotGap;
        const ox0 = 460 - totW / 2;
        for (let i = 0; i < numCourses; i += 1) {
            const x = ox0 + i * (slotW + slotGap);
            const y = retY + 34;
            const hasVal = i < order.length;
            const isNewest = i === order.length - 1 && snap.justPushedOrder;
            drawCard(svg, x, y, slotW, 34, isNewest ? PALETTE.brassBright : hasVal ? PALETTE.emerald : PALETTE.border, isNewest ? 2.0 : 1.3, isNewest ? PALETTE.brassBg : hasVal ? PALETTE.emeraldBg : PALETTE.cardInner, 8);
            svg.appendChild(
                svgEl("text", { x: x + slotW / 2, y: y + 17, fill: isNewest ? PALETTE.brassBright : hasVal ? PALETTE.emerald : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, hasVal ? String(order[i]) : "?")
            );
            if (i < numCourses - 1) {
                drawVectorIcon(svg, x + slotW + slotGap / 2, y + 17, "right", hasVal && i + 1 < order.length ? PALETTE.emerald : PALETTE.borderStrong, 0.72);
            }
        }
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
                    host.appendChild(renderCourseOrderSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 210,
    title: "210. Course Schedule II — Topological Order",
    subtitle: "Uses Kahn's BFS to record courses into `order` as their `inDegree` hits zero; returns `{}` when a cycle prevents scheduling all courses.",
    stageOnly: true,
    presets: [
        { name: "Example 2", input: { numCourses: 4, prerequisites: "1,0; 2,0; 3,1; 3,2" } },
        { name: "Linear Chain", input: { numCourses: 4, prerequisites: "1,0; 2,1; 3,2" } },
        { name: "Cycle (Empty)", input: { numCourses: 4, prerequisites: "1,0; 2,1; 3,2; 1,3" } },
        { name: "Multi-Root DAG", input: { numCourses: 6, prerequisites: "2,0; 3,0; 3,1; 4,2; 4,3; 5,4" } },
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
        "vector<int> inDegree(numCourses);",
        "vector<vector<int>> adj(numCourses);",
        "queue<int> readyQueue;",
        "vector<int> order;",
        "for (auto& edge : prerequisites) {",
        "    adj[edge[1]].push_back(edge[0]);",
        "    ++inDegree[edge[0]];",
        "}",
        "for (int i = 0; i < numCourses; ++i)",
        "    if (inDegree[i] == 0) readyQueue.push(i);",
        "while (readyQueue.size()) {",
        "    int curr = readyQueue.front(); readyQueue.pop();",
        "    order.push_back(curr);",
        "    for (int nextCourse : adj[curr])",
        "        if (--inDegree[nextCourse] == 0) readyQueue.push(nextCourse);",
        "}",
        "if (order.size() != numCourses) return {};",
        "return order;",
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 4);
        const makeCycle = Math.random() < 0.35;
        const pairs = [];
        for (let b = 0; b < n; b += 1) {
            for (let a = b + 1; a < n; a += 1) {
                if (Math.random() < 0.36) pairs.push(`${a},${b}`);
            }
        }
        if (makeCycle) {
            const c0 = n - 1;
            const c1 = Math.max(0, n - 3);
            pairs.push(`${c1},${c0}`);
            if (pairs.length < 3) pairs.push(`${c0},${c1}`);
        } else if (pairs.length === 0) {
            pairs.push("1,0");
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
        const order = [];
        const nodeState = new Array(numCourses).fill("idle");
        const relaxedEdges = new Set();
        const steps = [];

        const snap = (overrides = {}) => ({
            numCourses,
            adj,
            inDegree: [...inDegree],
            queue: [...queue],
            order: [...order],
            nodeState: [...nodeState],
            activeEdge: null,
            relaxedEdges: new Set(relaxedEdges),
            highlightDeg: null,
            justPushedOrder: false,
            done: false,
            valid: false,
            badgeText: "BUILDING",
            badgeTone: "neutral",
            badgeIcon: null,
            ...overrides,
        });

        steps.push(
            makeStep(
                "Build adj & inDegree",
                `Constructed ${edges.length} directed edge${edges.length === 1 ? "" : "s"} across ${numCourses} courses.`,
                snap({ badgeText: "GRAPH READY" })
            )
        );

        for (let i = 0; i < numCourses; i += 1) {
            if (inDegree[i] === 0) {
                queue.push(i);
                nodeState[i] = "queued";
                steps.push(
                    makeStep(
                        `Seed readyQueue with course ${i}`,
                        `inDegree[${i}] == 0, so course ${i} can be taken immediately.`,
                        snap({ highlightDeg: i, badgeText: "SEED QUEUE", badgeTone: "brass", badgeIcon: "right" })
                    )
                );
            }
        }

        while (queue.length > 0) {
            const curr = queue.shift();
            nodeState[curr] = "active";
            order.push(curr);
            steps.push(
                makeStep(
                    `Pop ${curr} -> order.push_back(${curr})`,
                    `Placed course ${curr} at position ${order.length} in the topological order.`,
                    snap({ justPushedOrder: true, badgeText: `ORDER +${curr}`, badgeTone: "teal", badgeIcon: "check" })
                )
            );

            for (const nextCourse of adj[curr]) {
                const edgeKey = `${curr}->${nextCourse}`;
                inDegree[nextCourse] -= 1;
                relaxedEdges.add(edgeKey);
                const unlocked = inDegree[nextCourse] === 0;
                if (unlocked) {
                    queue.push(nextCourse);
                    nodeState[nextCourse] = "queued";
                }
                steps.push(
                    makeStep(
                        unlocked ? `Unlock & enqueue course ${nextCourse}` : `Decrement inDegree[${nextCourse}] -> ${inDegree[nextCourse]}`,
                        unlocked
                            ? `All prerequisites of course ${nextCourse} are complete; pushed to readyQueue.`
                            : `Course ${nextCourse} still waits on ${inDegree[nextCourse]} prerequisite(s).`,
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

        const valid = order.length === numCourses;
        if (!valid) {
            for (let i = 0; i < numCourses; i += 1) {
                if (nodeState[i] !== "done") nodeState[i] = "blocked";
            }
        }

        steps.push(
            makeStep(
                valid ? `Return order [${order.join(", ")}]` : "Cycle detected -> return {}",
                valid
                    ? `All ${numCourses} courses scheduled in a valid topological order.`
                    : `Only ${order.length} of ${numCourses} courses reached inDegree == 0; returning empty array.`,
                snap({
                    done: true,
                    valid,
                    badgeText: valid ? "COMPLETE" : "IMPOSSIBLE",
                    badgeTone: valid ? "emerald" : "crimson",
                    badgeIcon: valid ? "check" : "cross",
                })
            )
        );

        Object.assign(steps[steps.length - 1], { result: valid ? order : [], computationComplete: true });
        return steps;
    },
};
