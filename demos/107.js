/**
 * Interactive obsidian atelier SVG visualization for LeetCode #107:
 * Binary Tree Level Order Traversal II.
 * Grounded strictly in `0/107. Binary Tree Level Order Traversal II.md`:
 *   - collectLevelsBottomUp(queue<TreeNode*> levelQueue, vector<vector<int>>& result)
 *   - Drain levelSize nodes into currentLevel, enqueue children, recurse, then push_back on unwind.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return { nodes: [], rootId: null };
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 25) {
        throw new Error("Please enter at most 25 level-order tokens for clear visualization.");
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid tree value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals[0] === null) return { nodes: [], rootId: null };

    const nodes = [];
    const makeNode = (val, depth, parentId, side) => {
        const nd = { id: nodes.length, val, depth, parentId, side, left: null, right: null, inIdx: 0 };
        nodes.push(nd);
        return nd;
    };
    const root = makeNode(vals[0], 0, null, "root");
    const q = [root];
    let idx = 1;
    while (q.length > 0 && idx < vals.length) {
        const cur = q.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx], cur.depth + 1, cur.id, "left");
                q.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx], cur.depth + 1, cur.id, "right");
                q.push(cur.right);
            }
            idx += 1;
        }
    }

    let order = 0;
    const assignInorder = (nd) => {
        if (!nd) return;
        assignInorder(nd.left);
        nd.inIdx = order++;
        assignInorder(nd.right);
    };
    assignInorder(root);
    return { nodes, rootId: root.id };
}

function renderSvg(snap) {
    const W = 920;
    const maxDepth = snap.nodes.length > 0 ? Math.max(...snap.nodes.map((nd) => nd.depth)) : 0;
    const topY = 58;
    const treeH = Math.max(210, Math.min(290, 82 + (maxDepth + 1) * 54));
    const midY = topY + treeH + 12;
    const midH = 200;
    const botY = midY + midH + 12;
    const botH = 68;
    const H = botY + botH + 20;

    const svg = createAtelierCanvas(W, H, `Level Order II state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "107. Level Order Traversal II",
        subtitle: "|  Recursive BFS  |  Unwind Bottom-Up",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Top Card: Binary Tree with horizontal depth bands
    drawCard(svg, 32, topY, 856, treeH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BINARY TREE  (DEPTH BANDS)"));
    drawPill(svg, 804, topY + 20, 128, 20, snap.phase === "unwind" ? "UNWINDING UP" : snap.phase === "done" ? "BOTTOM-UP DONE" : "DESCENDING BFS", {
        fill: snap.phase === "unwind" || snap.phase === "done" ? PALETTE.emeraldBg : PALETTE.indigoBg,
        border: snap.phase === "unwind" || snap.phase === "done" ? PALETTE.emerald : PALETTE.indigo,
        fg: snap.phase === "unwind" || snap.phase === "done" ? PALETTE.emerald : PALETTE.indigo,
        fontSize: 9.5,
    });

    const n = snap.nodes.length;
    if (n === 0) {
        svg.appendChild(svgEl("text", { x: W / 2, y: topY + treeH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "Empty tree (root == NULL)  ->  return { }"));
    } else {
        const usableH = treeH - 64;
        const rowGap = maxDepth === 0 ? 0 : Math.min(54, usableH / (maxDepth + 0.6));
        const rowY = (d) => (maxDepth === 0 ? topY + treeH / 2 + 10 : topY + 56 + d * rowGap);
        const usableW = 730;
        const startX = 112;
        const colX = (inIdx) => (n === 1 ? startX + usableW / 2 : startX + (inIdx / (n - 1)) * usableW);

        // Horizontal depth bands
        for (let d = 0; d <= maxDepth; d += 1) {
            const cy = rowY(d);
            const isFlushed = snap.flushedDepths.has(d);
            const isActive = snap.activeDepth === d;
            const bandFill = isFlushed ? PALETTE.emeraldBg : isActive ? PALETTE.brassBg : PALETTE.cardInner;
            const bandOpacity = isFlushed ? 0.32 : isActive ? 0.45 : 0.45;
            svg.appendChild(svgEl("rect", { x: 46, y: cy - 22, width: 828, height: 44, rx: 8, fill: bandFill, opacity: bandOpacity, stroke: isActive ? PALETTE.brass : isFlushed ? PALETTE.emerald : "none", "stroke-width": isActive || isFlushed ? 1.1 : 0, "stroke-dasharray": isActive ? "4 3" : null }));
            svg.appendChild(svgEl("text", { x: 58, y: cy, fill: isFlushed ? PALETTE.emerald : isActive ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, `L${d}`));
        }

        const pos = new Map();
        for (const nd of snap.nodes) {
            pos.set(nd.id, { x: colX(nd.inIdx), y: rowY(nd.depth) });
        }

        // Edges
        for (const nd of snap.nodes) {
            if (nd.parentId !== null) {
                const p = pos.get(nd.parentId);
                const c = pos.get(nd.id);
                const isFlushed = snap.flushedDepths.has(nd.depth);
                svg.appendChild(svgEl("line", {
                    x1: p.x, y1: p.y, x2: c.x, y2: c.y,
                    stroke: isFlushed ? PALETTE.emerald : PALETTE.borderStrong,
                    "stroke-width": isFlushed ? 2 : 1.6,
                }));
            }
        }

        const radius = n <= 9 ? 18 : 15;
        for (const nd of snap.nodes) {
            const p = pos.get(nd.id);
            const isCur = nd.id === snap.curNodeId;
            const isQueued = snap.queuedIds.has(nd.id);
            const isFlushed = snap.flushedDepths.has(nd.depth);
            const isWaiting = snap.waitingIds.has(nd.id);

            let fill = PALETTE.card;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.textMuted;
            let bw = 1.4;

            if (isFlushed) {
                fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.8;
            } else if (isCur) {
                svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: radius + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4.5 }));
                fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.2;
            } else if (isQueued) {
                fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.indigo; bw = 1.7;
            } else if (isWaiting) {
                fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 1.6;
            }

            svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: radius, fill, stroke: border, "stroke-width": bw }));
            const valStr = String(nd.val);
            svg.appendChild(svgEl("text", { x: p.x, y: p.y, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, radius * 1.6, 12.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        }
    }

    // Middle Left Card: levelQueue FIFO & currentLevel
    drawCard(svg, 32, midY, 444, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "QUEUE & CURRENT LEVEL"));
    drawPill(svg, 412, midY + 20, 96, 20, `levelSize = ${snap.levelSize}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10,
    });

    // levelQueue strip
    svg.appendChild(svgEl("text", { x: 52, y: midY + 52, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "dominant-baseline": "central" }, "levelQueue (front -> back)"));
    drawCard(svg, 50, midY + 64, 408, 44, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    if (snap.queueVals.length === 0) {
        svg.appendChild(svgEl("text", { x: 254, y: midY + 86, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "[ empty ]"));
    } else {
        const shown = snap.queueVals.slice(0, 9);
        const bw = 38;
        const gap = 5;
        shown.forEach((v, i) => {
            const x = 60 + i * (bw + gap);
            const isFront = i === 0;
            drawCard(svg, x, midY + 72, bw, 28, isFront ? PALETTE.brass : PALETTE.indigo, isFront ? 1.6 : 1.2, isFront ? PALETTE.brassBg : PALETTE.indigoBg, 6);
            svg.appendChild(svgEl("text", { x: x + bw / 2, y: midY + 86, fill: isFront ? PALETTE.brassBright : PALETTE.indigo, "font-family": FONT_MONO, "font-size": fitFontSize(String(v), bw - 6, 11.5, 8.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(v)));
        });
        if (snap.queueVals.length > 9) {
            svg.appendChild(svgEl("text", { x: 444, y: midY + 86, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `+${snap.queueVals.length - 9}`));
        }
    }

    // currentLevel strip
    svg.appendChild(svgEl("text", { x: 52, y: midY + 128, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "dominant-baseline": "central" }, "currentLevel (saved in this call frame)"));
    drawCard(svg, 50, midY + 140, 408, 42, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    if (snap.currentLevel.length === 0) {
        svg.appendChild(svgEl("text", { x: 254, y: midY + 161, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "[ ]"));
    } else {
        const curTxt = `[ ${snap.currentLevel.join(", ")} ]`;
        svg.appendChild(svgEl("text", { x: 254, y: midY + 161, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(curTxt, 386, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, curTxt));
    }

    // Middle Right Card: Recursion Call Stack
    drawCard(svg, 488, midY, 400, midH);
    svg.appendChild(svgEl("text", { x: 508, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK  (UNWINDS BOTTOM-UP)"));
    if (snap.stackFrames.length === 0) {
        svg.appendChild(svgEl("text", { x: 688, y: midY + midH / 2 + 12, fill: snap.phase === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, snap.phase === "done" ? "All frames unwound into result" : "No active frames"));
    } else {
        const maxFrames = 5;
        const frames = snap.stackFrames.slice(-maxFrames);
        frames.forEach((fr, idx) => {
            const fy = midY + 42 + idx * 30;
            const isTop = idx === frames.length - 1;
            const isUnwinding = snap.phase === "unwind" && isTop;
            drawCard(
                svg, 504, fy, 368, 25,
                isUnwinding ? PALETTE.emerald : isTop ? PALETTE.teal : PALETTE.border,
                isTop ? 1.5 : 1,
                isUnwinding ? PALETTE.emeraldBg : isTop ? PALETTE.tealBg : PALETTE.cardInner,
                6
            );
            const fLbl = `depth ${fr.depth}:  [ ${fr.vals.join(", ")} ]`;
            svg.appendChild(svgEl("text", {
                x: 516, y: fy + 12.5,
                fill: isUnwinding ? PALETTE.emerald : isTop ? PALETTE.tealBright : PALETTE.textMuted,
                "font-family": FONT_MONO, "font-size": fitFontSize(fLbl, 344, 11, 8.8, true),
                "font-weight": isTop ? 700 : 500, "dominant-baseline": "central",
            }, fLbl));
        });
    }

    // Bottom Card: result (bottom-up levels)
    drawCard(svg, 32, botY, 856, botH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + botH / 2, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULT"));
    const resStr = `[ ${snap.result.map((lvl) => `[${lvl.join(",")}]`).join(", ")} ]`;
    svg.appendChild(svgEl("text", { x: 118, y: botY + botH / 2, fill: snap.result.length > 0 ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(resStr, 590, 14, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, resStr));
    svg.appendChild(svgEl("text", { x: 868, y: botY + botH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(n) space"));

    return svg;
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [{ type: "custom", frameless: true, render(host) { host.appendChild(renderSvg(snap)); } }],
    };
}

export default {
    id: 107,
    title: "107. Binary Tree Level Order Traversal II",
    subtitle: "Processes each BFS level recursively and executes `result.push_back(currentLevel)` while unwinding.",
    stageOnly: true,
    presets: [
        { name: "LeetCode Example", input: { tree: "3,9,20,null,null,15,7" } },
        { name: "Full 3 Levels", input: { tree: "1,2,3,4,5,6,7" } },
        { name: "Zigzag Shape", input: { tree: "10,5,15,2,null,null,20,1" } },
        { name: "Single Node", input: { tree: "1" } },
    ],
    fields: [
        { key: "tree", label: "Binary tree (level-order)", type: "text", placeholder: "3,9,20,null,null,15,7" },
    ],
    code: [
        "void collectLevelsBottomUp(queue<TreeNode*> levelQueue, vector<vector<int>>& result) {",
        "    int levelSize = levelQueue.size();",
        "    if (levelSize == 0) return;",
        "",
        "    vector<int> currentLevel;",
        "    while (--levelSize >= 0) {",
        "        TreeNode* cur = levelQueue.front(); levelQueue.pop();",
        "        currentLevel.push_back(cur->val);",
        "        if (cur->left)  levelQueue.push(cur->left);",
        "        if (cur->right) levelQueue.push(cur->right);",
        "    }",
        "    collectLevelsBottomUp(levelQueue, result);",
        "    result.push_back(currentLevel);",
        "}",
    ],
    randomInput() {
        const count = 4 + Math.floor(Math.random() * 6);
        const vals = Array.from({ length: count }, (_, i) => i + 1 + Math.floor(Math.random() * 3));
        const out = [String(vals[0])];
        let used = 1;
        let activeParents = 1;
        while (used < count && activeParents > 0) {
            let nextParents = 0;
            for (let p = 0; p < activeParents && used < count; p += 1) {
                for (let side = 0; side < 2; side += 1) {
                    if (used < count && (Math.random() < 0.72 || (p === activeParents - 1 && side === 1 && nextParents === 0))) {
                        out.push(String(vals[used++]));
                        nextParents += 1;
                    } else if (used < count) {
                        out.push("null");
                    }
                }
            }
            activeParents = nextParents;
        }
        while (out.length > 0 && out[out.length - 1] === "null") out.pop();
        return { tree: out.join(",") };
    },
    trace(input) {
        const { nodes, rootId } = parseLevelOrderTree(input?.tree);
        const nodeById = new Map(nodes.map((nd) => [nd.id, nd]));
        const steps = [];
        const result = [];
        const stackFrames = [];
        const flushedDepths = new Set();
        const waitingIds = new Set();

        const snapFrames = () => stackFrames.map((f) => ({ depth: f.depth, vals: [...f.vals] }));
        const snapRes = () => result.map((r) => [...r]);

        const startQueue = rootId !== null ? [rootId] : [];
        steps.push(
            makeStep(
                rootId !== null ? "Initialize levelQueue with root" : "Empty tree: queue is empty",
                rootId !== null ? `Pushed root ${nodeById.get(rootId).val} into levelQueue.` : "root == NULL so levelQueue starts empty.",
                {
                    nodes, badgeText: "INIT", badgeTone: "indigo", badgeIcon: null,
                    phase: "descend", activeDepth: rootId !== null ? 0 : null,
                    curNodeId: null, queuedIds: new Set(startQueue), waitingIds: new Set(),
                    flushedDepths: new Set(), levelSize: startQueue.length,
                    queueVals: startQueue.map((id) => nodeById.get(id).val),
                    currentLevel: [], stackFrames: [], result: [],
                }
            )
        );

        function collectLevelsBottomUp(levelQueue, depth) {
            let levelSize = levelQueue.length;
            if (levelSize === 0) {
                steps.push(
                    makeStep(
                        "Base case: levelSize == 0",
                        "No more nodes remain; begin unwinding the call stack to append deepest levels first.",
                        {
                            nodes, badgeText: "BASE CASE", badgeTone: "neutral", badgeIcon: null,
                            phase: "descend", activeDepth: null,
                            curNodeId: null, queuedIds: new Set(), waitingIds: new Set(waitingIds),
                            flushedDepths: new Set(flushedDepths), levelSize: 0,
                            queueVals: [], currentLevel: [],
                            stackFrames: snapFrames(), result: snapRes(),
                        }
                    )
                );
                return;
            }

            const q = [...levelQueue];
            const currentLevel = [];
            while (levelSize > 0) {
                levelSize -= 1;
                const curId = q.shift();
                const cur = nodeById.get(curId);
                currentLevel.push(cur.val);
                waitingIds.add(curId);
                if (cur.left) q.push(cur.left.id);
                if (cur.right) q.push(cur.right.id);

                steps.push(
                    makeStep(
                        `L${depth}: pop ${cur.val} (remaining ${levelSize})`,
                        `Added ${cur.val} to currentLevel and enqueued its non-null children.`,
                        {
                            nodes, badgeText: `DEPTH ${depth}`, badgeTone: "brass", badgeIcon: null,
                            phase: "descend", activeDepth: depth,
                            curNodeId: curId, queuedIds: new Set(q), waitingIds: new Set(waitingIds),
                            flushedDepths: new Set(flushedDepths), levelSize,
                            queueVals: q.map((id) => nodeById.get(id).val),
                            currentLevel: [...currentLevel],
                            stackFrames: snapFrames(), result: snapRes(),
                        }
                    )
                );
            }

            stackFrames.push({ depth, vals: [...currentLevel] });
            collectLevelsBottomUp(q, depth + 1);

            result.push([...currentLevel]);
            flushedDepths.add(depth);
            steps.push(
                makeStep(
                    `Unwind L${depth}: push [${currentLevel.join(", ")}]`,
                    `After deeper levels returned, appended level ${depth} to result.`,
                    {
                        nodes, badgeText: `PUSH L${depth}`, badgeTone: "emerald", badgeIcon: "check",
                        phase: "unwind", activeDepth: depth,
                        curNodeId: null, queuedIds: new Set(), waitingIds: new Set(waitingIds),
                        flushedDepths: new Set(flushedDepths), levelSize: 0,
                        queueVals: [], currentLevel: [...currentLevel],
                        stackFrames: snapFrames(), result: snapRes(),
                    }
                )
            );
            stackFrames.pop();
        }

        collectLevelsBottomUp(startQueue, 0);

        steps.push(
            makeStep(
                "Complete: bottom-up traversal ready",
                `Returned ${result.length} level${result.length === 1 ? "" : "s"} from bottom to top.`,
                {
                    nodes, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    phase: "done", activeDepth: null,
                    curNodeId: null, queuedIds: new Set(), waitingIds: new Set(),
                    flushedDepths: new Set(flushedDepths), levelSize: 0,
                    queueVals: [], currentLevel: [],
                    stackFrames: [], result: snapRes(),
                }
            )
        );

        const playbackTruncated = steps.length > 180;
        if (playbackTruncated) steps.length = 180;
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
