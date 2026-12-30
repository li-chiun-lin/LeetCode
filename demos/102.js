/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #102:
 * Binary Tree Level Order Traversal.
 * Grounded strictly in `0/102. Binary Tree Level Order Traversal.md`:
 *   - queue<TreeNode*> nodeQueue;
 *   - while (levelSize = nodeQueue.size())
 *   - result.push_back({});
 *   - while (--levelSize >= 0) pop front, append val, push left, push right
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
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) return { root: null, nodes: [] };
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error("Please enter at most 31 level-order tokens for clear rendering.");
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid tree value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals[0] === null) return { root: null, nodes: [] };

    let nextId = 0;
    const nodes = [];
    const makeNode = (val, depth) => {
        const node = { id: nextId++, val, depth, left: null, right: null };
        nodes.push(node);
        return node;
    };
    const root = makeNode(vals[0], 0);
    const q = [root];
    let idx = 1;
    while (q.length > 0 && idx < vals.length) {
        const cur = q.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx], cur.depth + 1);
                q.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx], cur.depth + 1);
                q.push(cur.right);
            }
            idx += 1;
        }
    }
    return { root, nodes };
}

function layoutInorderTree(root, nodes, areaX, areaY, areaW, areaH) {
    const pos = new Map();
    if (!root) return { pos, maxDepth: 0, levelGap: 0, topY: areaY + areaH / 2, baseR: 20 };
    const maxDepth = nodes.reduce((m, n) => Math.max(m, n.depth), 0);
    const levelGap = maxDepth === 0 ? 0 : Math.min(68, Math.floor((areaH - 50) / maxDepth));
    const topY = areaY + (maxDepth === 0 ? areaH / 2 : 34);
    const baseR = nodes.length <= 7 ? 21 : nodes.length <= 15 ? 17 : 13;

    let cursor = 0;
    const order = new Map();
    function inorder(n) {
        if (!n) return;
        inorder(n.left);
        order.set(n.id, cursor++);
        inorder(n.right);
    }
    inorder(root);

    const nCount = Math.max(1, nodes.length);
    const usableW = areaW - 96;
    for (const node of nodes) {
        const rank = order.get(node.id);
        const cx = nCount === 1 ? areaX + areaW / 2 : areaX + 64 + (rank / (nCount - 1)) * usableW;
        const cy = topY + node.depth * levelGap;
        pos.set(node.id, { cx, cy, r: baseR });
    }
    return { pos, maxDepth, levelGap, topY, baseR };
}

function renderLevelOrderSvg(snap) {
    const { root, nodes } = snap;
    const maxD = nodes.reduce((m, n) => Math.max(m, n.depth), 0);
    const treeCardY = 58;
    const treeCardH = root ? Math.max(220, Math.min(324, 96 + (maxD + 1) * 62)) : 180;
    const midY = treeCardY + treeCardH + 12;
    const resultRows = Math.max(1, snap.result.length);
    const midH = Math.max(182, 54 + Math.min(resultRows, 6) * 28);
    const returnY = midY + midH + 12;
    const totalH = returnY + 62 + 22;

    const svg = createAtelierCanvas(920, totalH, `Level Order Traversal state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "102. Level Order Traversal",
        subtitle: "|  FIFO queue BFS with per-level snapshot",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main Tree Card
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(svgEl("text", { x: 52, y: treeCardY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TREE LEVELS"));

    const levelPill = snap.activeLevel !== null ? `level = ${snap.activeLevel}  |  levelSize = ${snap.levelSize}` : "BFS Queue";
    drawPill(svg, 780, treeCardY + 18, Math.max(120, Math.ceil(estTextWidth(levelPill, 10.5, true) + 24)), 21, levelPill, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.2,
    });

    if (!root) {
        svg.appendChild(svgEl("text", { x: 460, y: treeCardY + treeCardH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 15, "text-anchor": "middle", "dominant-baseline": "central" }, "root == nullptr  ->  return {}"));
    } else {
        const layout = layoutInorderTree(root, nodes, 44, treeCardY + 34, 832, treeCardH - 46);

        // Horizontal level band stripes
        for (let d = 0; d <= layout.maxDepth; d += 1) {
            const bandCy = layout.topY + d * layout.levelGap;
            const bandH = Math.max(layout.baseR * 2 + 12, Math.min(54, layout.levelGap ? layout.levelGap - 4 : 52));
            const isAct = snap.activeLevel === d;
            svg.appendChild(svgEl("rect", {
                x: 46, y: bandCy - bandH / 2, width: 828, height: bandH, rx: 8,
                fill: isAct ? PALETTE.brassBg : PALETTE.cardInner,
                opacity: isAct ? "0.52" : "0.42",
                stroke: isAct ? PALETTE.brass : "none",
                "stroke-width": isAct ? 1.1 : 0,
            }));
            svg.appendChild(svgEl("text", {
                x: 60, y: bandCy, fill: isAct ? PALETTE.brassBright : PALETTE.textSubtle,
                "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central",
            }, `L${d}`));
        }

        // Edges
        for (const node of nodes) {
            const p = layout.pos.get(node.id);
            for (const child of [node.left, node.right]) {
                if (!child) continue;
                const c = layout.pos.get(child.id);
                const isPushEdge = snap.pushedEdge && snap.pushedEdge[0] === node.id && snap.pushedEdge[1] === child.id;
                const visitedBoth = snap.visitedIds.has(node.id) && snap.visitedIds.has(child.id);
                svg.appendChild(svgEl("line", {
                    x1: p.cx, y1: p.cy, x2: c.cx, y2: c.cy,
                    stroke: isPushEdge ? PALETTE.teal : visitedBoth ? PALETTE.emerald : PALETTE.borderStrong,
                    "stroke-width": isPushEdge ? 2.6 : visitedBoth ? 2.0 : 1.5,
                    "stroke-linecap": "round",
                }));
            }
        }

        // Nodes
        for (const node of nodes) {
            const p = layout.pos.get(node.id);
            const isCur = snap.currentId === node.id;
            const isPushed = snap.pushedId === node.id;
            const isQueued = snap.queuedIds.has(node.id);
            const isVisited = snap.visitedIds.has(node.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.textMuted;
            let bw = 1.5;
            let glow = null;

            if (isCur) {
                fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.4; glow = PALETTE.brassGlow;
            } else if (isPushed) {
                fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 2.2; glow = PALETTE.tealGlow;
            } else if (isVisited) {
                fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.9;
            } else if (isQueued) {
                fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.text; bw = 1.8;
            }

            if (glow) {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r + 4.5, fill: "none", stroke: glow, "stroke-width": 4 }));
            }
            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r, fill, stroke: border, "stroke-width": bw }));

            const valStr = String(node.val);
            svg.appendChild(svgEl("text", {
                x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO,
                "font-size": fitFontSize(valStr, p.r * 1.45, p.r >= 18 ? 13.5 : 10.5, 8.2, true),
                "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
            }, valStr));

            if (isCur) {
                drawPill(svg, p.cx, p.cy - p.r - 11, 52, 16, "current", {
                    fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 8.8, strokeWidth: 1,
                });
            }
        }
    }

    // Middle Left Card: nodeQueue (FIFO)
    drawCard(svg, 32, midY, 420, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "nodeQueue (FIFO)"));
    drawPill(svg, 388, midY + 18, 92, 20, `size = ${snap.queueVals.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    const qBarY = midY + 52;
    const qBarH = 54;
    drawCard(svg, 50, qBarY, 384, qBarH, PALETTE.borderStrong, 1.3, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 54, y: qBarY - 10, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "dominant-baseline": "central" }, "FRONT (pop)"));
    svg.appendChild(svgEl("text", { x: 430, y: qBarY - 10, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, "BACK (push)"));

    if (snap.queueVals.length === 0) {
        svg.appendChild(svgEl("text", { x: 242, y: qBarY + qBarH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty queue)"));
    } else {
        const maxChips = 7;
        const shown = snap.queueVals.slice(0, maxChips);
        const hidden = snap.queueVals.length - shown.length;
        const slotCount = shown.length + (hidden > 0 ? 1 : 0);
        const gap = 6;
        const chipW = Math.min(46, Math.floor((364 - (slotCount - 1) * gap) / slotCount));
        const totalW = slotCount * chipW + (slotCount - 1) * gap;
        const startX = 242 - totalW / 2;

        shown.forEach((item, idx) => {
            const cx = startX + idx * (chipW + gap) + chipW / 2;
            const isFront = idx === 0;
            const isNew = item.id === snap.pushedId;
            const tone = isNew ? TONES.teal : isFront ? TONES.indigo : TONES.neutral;
            drawCard(svg, cx - chipW / 2, qBarY + 10, chipW, 34, tone.border, isNew || isFront ? 1.6 : 1.2, isNew ? PALETTE.tealBg : isFront ? PALETTE.indigoBg : PALETTE.card, 7);
            svg.appendChild(svgEl("text", {
                x: cx, y: qBarY + 27, fill: isNew ? PALETTE.tealBright : isFront ? PALETTE.indigo : PALETTE.text,
                "font-family": FONT_MONO, "font-size": fitFontSize(String(item.val), chipW - 8, 12.5, 8.8, true),
                "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
            }, String(item.val)));
        });
        if (hidden > 0) {
            const cx = startX + shown.length * (chipW + gap) + chipW / 2;
            svg.appendChild(svgEl("text", { x: cx, y: qBarY + 27, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `+${hidden}`));
        }
    }

    // Current state readout under queue
    drawCard(svg, 50, midY + 120, 384, 46, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 64, y: midY + 135, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, `current = ${snap.currentLabel}    levelSize remaining = ${snap.levelSize}`));
    svg.appendChild(svgEl("text", { x: 64, y: midY + 153, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 356, 10.6, 8.6, true), "font-weight": 600, "dominant-baseline": "central" }, snap.actionText));

    // Middle Right Card: result matrix
    drawCard(svg, 468, midY, 420, midH);
    svg.appendChild(svgEl("text", { x: 488, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "result (vector<vector<int>>)"));
    drawPill(svg, 830, midY + 18, 86, 20, `${snap.result.length} level${snap.result.length === 1 ? "" : "s"}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    if (snap.result.length === 0) {
        drawCard(svg, 488, midY + 42, 380, 34, PALETTE.border, 1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: 678, y: midY + 59, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "{ }"));
    } else {
        const startIdx = Math.max(0, snap.result.length - 6);
        snap.result.slice(startIdx).forEach((row, offset) => {
            const lvl = startIdx + offset;
            const ry = midY + 40 + offset * 28;
            const isAct = lvl === snap.activeLevel;
            drawCard(svg, 488, ry, 380, 23, isAct ? PALETTE.brass : PALETTE.emerald, isAct ? 1.5 : 1.1, isAct ? PALETTE.brassBg : PALETTE.emeraldBg, 6);
            svg.appendChild(svgEl("text", { x: 500, y: ry + 11.5, fill: isAct ? PALETTE.brassBright : PALETTE.emerald, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "dominant-baseline": "central" }, `L${lvl}:`));
            const rowTxt = `[ ${row.join(", ")} ]`;
            svg.appendChild(svgEl("text", { x: 534, y: ry + 11.5, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(rowTxt, 324, 11, 8.6, true), "font-weight": 600, "dominant-baseline": "central" }, rowTxt));
        });
    }

    // Bottom Return Card
    const retCy = returnY + 31;
    drawCard(svg, 32, returnY, 856, 62, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    const serialized = `[${snap.result.map((r) => `[${r.join(",")}]`).join(", ")}]`;
    drawPill(svg, 360, retCy, Math.max(150, Math.min(410, Math.ceil(estTextWidth(serialized, 12, true) + 28))), 32, serialized, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO, fontSize: 12,
    });
    if (snap.done) {
        drawVectorIcon(svg, 860, retCy, "check", PALETTE.emerald, 1.0);
    }
    svg.appendChild(svgEl("text", {
        x: snap.done ? 842 : 868, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle,
        "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central",
    }, snap.footerRight));

    return svg;
}

function makeStep(title, note, activeLine, snap) {
    return {
        title,
        note,
        activeLine,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderLevelOrderSvg(snap));
                },
            },
        ],
    };
}

function buildRandomInput() {
    const count = 4 + Math.floor(Math.random() * 8);
    const out = [1 + Math.floor(Math.random() * 29)];
    let activeParents = 1;
    while (out.length < count && activeParents > 0) {
        const nextParents = [];
        for (let c = 0; c < 2 && out.length < count; c += 1) {
            if (Math.random() < 0.72 || (c === 0 && nextParents.length === 0)) {
                out.push(1 + Math.floor(Math.random() * 29));
                nextParents.push(1);
            } else {
                out.push(null);
            }
        }
        activeParents = activeParents - 1 + nextParents.length;
    }
    while (out.length > 1 && out[out.length - 1] === null) out.pop();
    return { root: out.map((v) => (v === null ? "null" : String(v))).join(",") };
}

export default {
    id: 102,
    title: "102. Binary Tree Level Order Traversal — BFS Queue",
    subtitle: "Uses a FIFO queue and captures `levelSize = nodeQueue.size()` before each layer to group node values level by level.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { root: "3,9,20,null,null,15,7" } },
        { name: "Complete 3-level", input: { root: "1,2,3,4,5,6,7" } },
        { name: "Skewed right", input: { root: "1,null,2,null,3,null,4" } },
        { name: "Empty tree", input: { root: "" } },
    ],
    fields: [
        { key: "root", label: "root (level-order)", type: "text", placeholder: "3,9,20,null,null,15,7" },
    ],
    code: [
        "vector<vector<int>> levelOrder(TreeNode* root) {",
        "    vector<vector<int>> result;",
        "    queue<TreeNode*> nodeQueue;",
        "    if (!root) return result;",
        "    nodeQueue.push(root);",
        "    while (levelSize = nodeQueue.size()) {",
        "        result.push_back({});",
        "        while (--levelSize >= 0) {",
        "            TreeNode* current = nodeQueue.front();",
        "            nodeQueue.pop();",
        "            result.back().push_back(current->val);",
        "            if (current->left)  nodeQueue.push(current->left);",
        "            if (current->right) nodeQueue.push(current->right);",
        "        }",
        "    }",
        "    return result;",
        "}",
    ],
    randomInput() {
        return buildRandomInput();
    },
    trace(input) {
        const { root, nodes } = parseLevelOrderTree(input?.root);
        const steps = [];
        let playbackTruncated = false;
        const MAX_STEPS = 160;
        const result = [];
        const queue = [];
        const visitedIds = new Set();

        const snapshot = (overrides) => ({
            root, nodes,
            result: result.map((r) => [...r]),
            queueVals: queue.map((n) => ({ id: n.id, val: n.val })),
            queuedIds: new Set(queue.map((n) => n.id)),
            visitedIds: new Set(visitedIds),
            currentId: null, currentLabel: "null",
            pushedId: null, pushedEdge: null,
            activeLevel: null, levelSize: 0,
            badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
            actionText: "Waiting to start BFS", actionColor: PALETTE.textMuted,
            done: false, footerRight: "O(n) time  |  O(w) space",
            ...overrides,
        });

        const pushStep = (title, note, activeLine, overrides) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(makeStep(title, note, activeLine, snapshot(overrides)));
        };

        if (!root) {
            pushStep("Empty tree -> return {}", "root is null, so return an empty matrix immediately.", 3, {
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                actionText: "if (!root) return result;", actionColor: PALETTE.emerald,
                done: true, footerRight: "0 nodes visited",
            });
            Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        queue.push(root);
        pushStep(`Push root (${root.val}) to nodeQueue`, "Seed BFS with the root node.", 4, {
            badgeText: "INIT", badgeTone: "teal", badgeIcon: "right",
            pushedId: root.id, activeLevel: 0, levelSize: 1,
            actionText: `nodeQueue.push(${root.val});`, actionColor: PALETTE.tealBright,
        });

        let lvl = 0;
        while (queue.length > 0) {
            let levelSize = queue.length;
            result.push([]);
            pushStep(
                `Start level ${lvl} (levelSize = ${levelSize})`,
                `Snapshot queue size = ${levelSize} and append empty vector result[${lvl}].`,
                5,
                {
                    badgeText: `LEVEL ${lvl}`, badgeTone: "brass", badgeIcon: null,
                    activeLevel: lvl, levelSize,
                    actionText: `result.push_back({}); // ${levelSize} node(s)`, actionColor: PALETTE.brassBright,
                }
            );

            while (--levelSize >= 0) {
                const current = queue.shift();
                visitedIds.add(current.id);
                result[result.length - 1].push(current.val);
                pushStep(
                    `Pop ${current.val} -> append to L${lvl}`,
                    `Dequeue front node ${current.val} and push into result[${lvl}].`,
                    10,
                    {
                        badgeText: "VISIT", badgeTone: "brass", badgeIcon: null,
                        currentId: current.id, currentLabel: String(current.val),
                        activeLevel: lvl, levelSize,
                        actionText: `result[${lvl}].push_back(${current.val});`, actionColor: PALETTE.brassBright,
                    }
                );

                if (current.left) {
                    queue.push(current.left);
                    pushStep(
                        `Enqueue left child ${current.left.val}`,
                        `Push left child of ${current.val} to back of nodeQueue for L${lvl + 1}.`,
                        11,
                        {
                            badgeText: "ENQUEUE L", badgeTone: "teal", badgeIcon: "right",
                            currentId: current.id, currentLabel: String(current.val),
                            pushedId: current.left.id, pushedEdge: [current.id, current.left.id],
                            activeLevel: lvl, levelSize,
                            actionText: `nodeQueue.push(${current.left.val});`, actionColor: PALETTE.tealBright,
                        }
                    );
                }

                if (current.right) {
                    queue.push(current.right);
                    pushStep(
                        `Enqueue right child ${current.right.val}`,
                        `Push right child of ${current.val} to back of nodeQueue for L${lvl + 1}.`,
                        12,
                        {
                            badgeText: "ENQUEUE R", badgeTone: "teal", badgeIcon: "right",
                            currentId: current.id, currentLabel: String(current.val),
                            pushedId: current.right.id, pushedEdge: [current.id, current.right.id],
                            activeLevel: lvl, levelSize,
                            actionText: `nodeQueue.push(${current.right.val});`, actionColor: PALETTE.tealBright,
                        }
                    );
                }
            }
            lvl += 1;
        }

        pushStep(
            `Done — ${result.length} level(s) traversed`,
            "nodeQueue is empty; return the completed level order matrix.",
            15,
            {
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                actionText: "return result;", actionColor: PALETTE.emerald,
                done: true, footerRight: `${nodes.length} nodes visited`,
            }
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
