/**
 * Interactive obsidian atelier SVG stage for LeetCode #112: Path Sum.
 * Grounded strictly in `0/112. Path Sum.md`:
 *   - bool hasPathSum(TreeNode* root, int targetSum)
 *   - if (!root) return false;
 *   - if (!root->left && !root->right && root->val == targetSum) return true;
 *   - targetSum -= root->val;
 *   - return hasPathSum(root->left, targetSum) || hasPathSum(root->right, targetSum);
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 175;
const MAX_TOKENS = 31;

function parseLevelOrderTree(raw) {
    const cleaned = String(raw ?? "").trim().replace(/^\[|\]$/g, "").trim();
    if (!cleaned) return { root: null, count: 0 };
    const tokens = cleaned.split(",").map((t) => t.trim()).filter((_, idx, arr) => !(arr.length === 1 && arr[0] === ""));
    if (tokens.length > MAX_TOKENS) {
        throw new Error(`Please enter at most ${MAX_TOKENS} level-order tokens.`);
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid tree value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals.length === 0 || vals[0] === null) return { root: null, count: 0 };

    let nextId = 0;
    const makeNode = (val) => ({ id: nextId++, val, left: null, right: null });
    const root = makeNode(vals[0]);
    const queue = [root];
    let idx = 1;
    while (queue.length > 0 && idx < vals.length) {
        const cur = queue.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.left = makeNode(vals[idx]);
                queue.push(cur.left);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                cur.right = makeNode(vals[idx]);
                queue.push(cur.right);
            }
            idx += 1;
        }
    }
    return { root, count: nextId };
}

function layoutBinaryTree(root, boxX, boxY, boxW, boxH) {
    const pos = new Map();
    if (!root) return { pos, radius: 22, nodes: [], edges: [] };
    const nodes = [];
    const edges = [];
    let maxDepth = 0;
    let inOrderX = 0;
    const rawCoords = new Map();

    function dfsAssign(node, depth) {
        if (!node) return;
        maxDepth = Math.max(maxDepth, depth);
        dfsAssign(node.left, depth + 1);
        rawCoords.set(node.id, { ox: inOrderX++, oy: depth });
        nodes.push(node);
        if (node.left) edges.push({ from: node, to: node.left });
        if (node.right) edges.push({ from: node, to: node.right });
        dfsAssign(node.right, depth + 1);
    }

    dfsAssign(root, 0);
    const nCols = Math.max(1, inOrderX);
    const nRows = maxDepth + 1;
    const padX = 56;
    const padTop = 34;
    const padBottom = 38;
    const usableW = Math.max(120, boxW - padX * 2);
    const usableH = Math.max(80, boxH - padTop - padBottom);
    const radius = Math.max(14, Math.min(23, Math.floor(Math.min(usableW / Math.max(3, nCols * 2.1), usableH / Math.max(2.2, nRows * 2.2)))));
    const xStep = nCols === 1 ? 0 : usableW / (nCols - 1);
    const yStep = nRows === 1 ? 0 : usableH / (nRows - 1);

    for (const node of nodes) {
        const raw = rawCoords.get(node.id);
        pos.set(node.id, {
            cx: nCols === 1 ? boxX + boxW / 2 : boxX + padX + raw.ox * xStep,
            cy: nRows === 1 ? boxY + boxH / 2 : boxY + padTop + raw.oy * yStep,
        });
    }
    return { pos, radius, nodes, edges };
}

function measureTreeDepth(node) {
    if (!node) return 0;
    return 1 + Math.max(measureTreeDepth(node.left), measureTreeDepth(node.right));
}

function collectLeafSums(node, running, out) {
    if (!node) return;
    const next = running + node.val;
    if (!node.left && !node.right) {
        out.push(next);
        return;
    }
    collectLeafSums(node.left, next, out);
    collectLeafSums(node.right, next, out);
}

function randomInput() {
    const targetCount = 5 + Math.floor(Math.random() * 6);
    const vals = [Math.floor(Math.random() * 9) + 1];
    const open = [{ depth: 0 }];
    let created = 1;
    let qPos = 0;

    while (created < targetCount && qPos < open.length) {
        const cur = open[qPos++];
        const allow = cur.depth < 3;
        for (let side = 0; side < 2; side += 1) {
            if (created < targetCount && allow && Math.random() < 0.68) {
                vals.push(Math.floor(Math.random() * 11) - 2);
                open.push({ depth: cur.depth + 1 });
                created += 1;
            } else {
                vals.push(null);
            }
        }
    }
    while (vals.length > 0 && vals[vals.length - 1] === null) vals.pop();
    const tree = vals.map((v) => (v === null ? "null" : String(v))).join(",");
    const parsed = parseLevelOrderTree(tree);
    const leafSums = [];
    collectLeafSums(parsed.root, 0, leafSums);
    const hit = leafSums.length > 0 && Math.random() < 0.7;
    const targetSum = hit
        ? leafSums[Math.floor(Math.random() * leafSums.length)]
        : (leafSums[0] ?? 0) + (Math.random() < 0.5 ? 3 : -2);
    return { tree, targetSum };
}

function renderPathSumSvg(snap) {
    const treeHeight = measureTreeDepth(snap.root);
    const treeCardY = 58;
    const treeCardH = snap.root ? Math.max(220, Math.min(340, 96 + treeHeight * 54)) : 184;
    const midY = treeCardY + treeCardH + 14;
    const midH = 186;
    const retY = midY + midH + 14;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Path Sum: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "112. Path Sum",
        subtitle: `|  targetSum = ${snap.initialTarget}  |  DFS subtraction`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Binary Tree
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(svgEl("text", { x: 52, y: treeCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "Binary Tree"));
    drawPill(svg, 212, treeCardY + 19, 118, 20, `target = ${snap.initialTarget}`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.2,
    });

    drawPill(svg, 614, treeCardY + 19, 86, 20, "Active", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 9.5 });
    drawPill(svg, 712, treeCardY + 19, 88, 20, "Miss", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontSize: 9.5 });
    drawPill(svg, 814, treeCardY + 19, 98, 20, "Match", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontSize: 9.5 });

    if (!snap.root) {
        drawCard(svg, 300, treeCardY + 64, 320, 74, PALETTE.crimson, 1.5, PALETTE.crimsonBg, 10);
        svg.appendChild(
            svgEl("text", { x: 460, y: treeCardY + 101, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 15.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "!root  ->  return false")
        );
    } else {
        const { pos, radius, nodes, edges } = layoutBinaryTree(snap.root, 44, treeCardY + 34, 832, treeCardH - 42);
        const pathEdges = new Set(snap.pathEdgeKeys || []);
        const winEdges = new Set(snap.winEdgeKeys || []);
        const winNodes = new Set(snap.winNodeIds || []);
        const failedLeaves = new Set(snap.failedLeafIds || []);
        const visitedSet = new Set(snap.visitedIds || []);
        const skippedSet = new Set(snap.skippedIds || []);
        const remMap = snap.remMap || new Map();

        for (const edge of edges) {
            const p0 = pos.get(edge.from.id);
            const p1 = pos.get(edge.to.id);
            const key = `${edge.from.id}->${edge.to.id}`;
            if (winEdges.has(key)) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.emerald, "stroke-width": 2.8, "stroke-linecap": "round" }));
            } else if (pathEdges.has(key)) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.brassGlow, "stroke-width": 5.5, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.brass, "stroke-width": 2.4, "stroke-linecap": "round" }));
            } else if (skippedSet.has(edge.to.id)) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.border, "stroke-width": 1.4, "stroke-dasharray": "4 4" }));
            } else {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.borderStrong, "stroke-width": 1.6, "stroke-linecap": "round" }));
            }
        }

        for (const node of nodes) {
            const p = pos.get(node.id);
            const isWin = winNodes.has(node.id);
            const isActive = snap.activeId === node.id;
            const isFailLeaf = failedLeaves.has(node.id);
            const isSkipped = skippedSet.has(node.id);
            const isVisited = visitedSet.has(node.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.6;

            if (isWin) {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius + 4.5, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.4;
            } else if (isActive) {
                const tone = TONES[snap.activeTone] || TONES.brass;
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius + 4.5, fill: "none", stroke: tone.glow, "stroke-width": 4 }));
                fill = tone.fill;
                border = tone.border;
                fg = tone.fg;
                bw = 2.3;
            } else if (isFailLeaf) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 1.8;
            } else if (isSkipped) {
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
                bw = 1.2;
            } else if (isVisited) {
                fill = PALETTE.indigoBg;
                border = PALETTE.borderStrong;
            }

            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": isSkipped ? "3 2" : null }));
            const valStr = String(node.val);
            svg.appendChild(svgEl("text", { x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, radius * 1.55, 13.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));

            if (remMap.has(node.id) && (isActive || isWin || snap.activePathIds.includes(node.id))) {
                const remVal = remMap.get(node.id);
                drawPill(svg, p.cx, p.cy - radius - 11, 56, 17, `rem=${remVal}`, {
                    fill: isWin ? PALETTE.emeraldBg : isFailLeaf ? PALETTE.crimsonBg : PALETTE.brassBg,
                    border: isWin ? PALETTE.emerald : isFailLeaf ? PALETTE.crimson : PALETTE.brass,
                    fg: isWin ? PALETTE.emerald : isFailLeaf ? PALETTE.crimsonBright : PALETTE.brassBright,
                    fontFamily: FONT_MONO,
                    fontSize: 8.8,
                });
            } else if (isSkipped) {
                svg.appendChild(svgEl("text", { x: p.cx, y: p.cy + radius + 10, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 8.4, "text-anchor": "middle", "dominant-baseline": "central" }, "skipped"));
            } else if (isFailLeaf) {
                drawVectorIcon(svg, p.cx + radius - 2, p.cy - radius + 2, "cross", PALETTE.crimsonBright, 0.72);
            }
        }
    }

    // 2. Middle Left: Call Stack
    drawCard(svg, 32, midY, 356, midH);
    svg.appendChild(svgEl("text", { x: 50, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK"));
    drawPill(svg, 330, midY + 18, 78, 20, `depth = ${snap.stack.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 9.8 });

    const visibleStack = snap.stack.slice(-4);
    const hidden = snap.stack.length - visibleStack.length;
    if (visibleStack.length === 0) {
        drawCard(svg, 50, midY + 52, 320, 36, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 210, y: midY + 70, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "stack empty"));
    } else {
        if (hidden > 0) {
            svg.appendChild(svgEl("text", { x: 210, y: midY + 38, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${hidden} outer frame(s) ...`));
        }
        visibleStack.forEach((f, i) => {
            const isTop = i === visibleStack.length - 1;
            const fy = midY + 48 + i * 32;
            drawCard(svg, 50, fy, 320, 26, isTop ? PALETTE.brass : PALETTE.borderStrong, isTop ? 1.5 : 1.1, isTop ? PALETTE.brassBg : PALETTE.cardInner, 7);
            const label = `hasPathSum(${f.val}, ${f.target})`;
            svg.appendChild(svgEl("text", { x: 64, y: fy + 13, fill: isTop ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(label, 224, 11.2, 9, true), "font-weight": isTop ? 700 : 500, "dominant-baseline": "central" }, label));
            svg.appendChild(svgEl("text", { x: 356, y: fy + 13, fill: isTop ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central" }, f.tag));
        });
    }

    // 3. Middle Right: Active Check & Subtraction
    const chkTone = TONES[snap.checkTone] || TONES.neutral;
    drawCard(svg, 404, midY, 484, midH, snap.checkTone === "emerald" ? PALETTE.emerald : PALETTE.border, snap.checkTone === "emerald" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 424, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE CHECK & SUBTRACTION"));

    drawCard(svg, 422, midY + 40, 218, 36, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 8);
    drawCard(svg, 650, midY + 40, 220, 36, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 531, y: midY + 58, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.nodeValText));
    svg.appendChild(svgEl("text", { x: 760, y: midY + 58, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.remText));

    drawCard(svg, 422, midY + 86, 448, 38, chkTone.border, 1.4, chkTone.fill, 8);
    svg.appendChild(svgEl("text", { x: 646, y: midY + 105, fill: chkTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.checkLine, 424, 12.2, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.checkLine));

    drawCard(svg, 422, midY + 134, 448, 36, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 646, y: midY + 152, fill: snap.actionColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionLine, 424, 11.4, 8.8, true), "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, snap.actionLine));

    // 4. Bottom Return Bar
    const retCy = retY + 33;
    const retBorder = snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border;
    drawCard(svg, 32, retY, 856, 66, retBorder, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 116, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `hasPathSum(root, ${snap.initialTarget})`));

    if (snap.done && snap.result) {
        drawPill(svg, 376, retCy, 134, 38, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "check", iconScale: 0.96, strokeWidth: 1.6 });
    } else if (snap.done && !snap.result) {
        drawPill(svg, 376, retCy, 134, 38, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "cross", iconScale: 0.9, strokeWidth: 1.6 });
    } else {
        drawPill(svg, 376, retCy, 134, 36, "pending", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 14, fontWeight: 600 });
    }

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 396, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight));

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
                    host.appendChild(renderPathSumSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 112,
    title: "112. Path Sum — Recursive Remaining Target",
    subtitle: "Subtracts each node's value from `targetSum` down the tree and checks `root->val == targetSum` only at leaves.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (Match: 22)", input: { tree: "5,4,8,11,null,13,4,7,2,null,null,null,1", targetSum: 22 } },
        { name: "No Valid Path (5)", input: { tree: "1,2,3", targetSum: 5 } },
        { name: "Internal Node Trap (1)", input: { tree: "1,2", targetSum: 1 } },
        { name: "Negative Values (-5)", input: { tree: "-2,null,-3", targetSum: -5 } },
    ],
    fields: [
        { key: "tree", label: "root (level-order)", type: "text", placeholder: "5,4,8,11,null,13,4,7,2,null,null,null,1" },
        { key: "targetSum", label: "targetSum", type: "number", placeholder: "22" },
    ],
    code: [
        "bool hasPathSum(TreeNode* root, int targetSum) {",
        "    if (!root)",
        "        return false;",
        "",
        "    if (!root->left && !root->right &&",
        "        root->val == targetSum)",
        "        return true;",
        "",
        "    targetSum -= root->val;",
        "",
        "    return hasPathSum(root->left, targetSum) ||",
        "           hasPathSum(root->right, targetSum);",
        "}",
    ],
    randomInput,
    trace(input) {
        const { root, count } = parseLevelOrderTree(input?.tree);
        const initialTarget = input?.targetSum;
        if (!Number.isInteger(initialTarget)) {
            throw new Error("targetSum must be an integer.");
        }

        const steps = [];
        let playbackTruncated = false;
        const stack = [];
        const activePathIds = [];
        const activeEdges = [];
        const visitedIds = new Set();
        const failedLeafIds = new Set();
        const remMap = new Map();
        const allIds = [];

        function gatherIds(n) {
            if (!n) return;
            allIds.push(n.id);
            gatherIds(n.left);
            gatherIds(n.right);
        }
        gatherIds(root);

        const pushStep = (title, note, activeLine, partial) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, activeLine, {
                    root,
                    nodeCount: count,
                    initialTarget,
                    stack: stack.map((f) => ({ ...f })),
                    activePathIds: [...activePathIds],
                    pathEdgeKeys: [...activeEdges],
                    visitedIds: [...visitedIds],
                    failedLeafIds: [...failedLeafIds],
                    remMap: new Map(remMap),
                    winNodeIds: [],
                    winEdgeKeys: [],
                    skippedIds: [],
                    done: false,
                    result: false,
                    footerRight: "O(n) time  |  O(h) space",
                    ...partial,
                })
            );
        };

        if (!root) {
            pushStep("Empty tree: return false", "`!root` triggers immediately and returns `false`.", 2, {
                badgeText: "FALSE",
                badgeTone: "crimson",
                badgeIcon: "cross",
                activeId: null,
                activeTone: "crimson",
                checkTone: "crimson",
                nodeValText: "root = NULL",
                remText: `targetSum = ${initialTarget}`,
                checkLine: "if (!root) -> return false",
                actionLine: "No root-to-leaf path exists in an empty tree",
                actionColor: PALETTE.crimsonBright,
                done: true,
                result: false,
                footerRight: "Empty tree  |  return false",
            });
            Object.assign(steps.at(-1), { result: false, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        let winningPath = null;
        let winningEdges = null;
        let winningVals = null;

        function solve(node, targetSum, parentId, pathVals) {
            if (!node) return false;
            const edgeKey = parentId === null ? null : `${parentId}->${node.id}`;
            if (edgeKey) activeEdges.push(edgeKey);
            activePathIds.push(node.id);
            pathVals.push(node.val);
            visitedIds.add(node.id);
            remMap.set(node.id, targetSum);
            stack.push({ id: node.id, val: node.val, target: targetSum, tag: "check" });

            const isLeaf = !node.left && !node.right;
            if (isLeaf) {
                if (node.val === targetSum) {
                    winningPath = [...activePathIds];
                    winningEdges = [...activeEdges];
                    winningVals = [...pathVals];
                    stack[stack.length - 1].tag = "TRUE";
                    pushStep(`Leaf ${node.val}: MATCH!`, `Leaf value ${node.val} equals remaining targetSum ${targetSum}.`, 6, {
                        badgeText: "LEAF HIT",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        activeId: node.id,
                        activeTone: "emerald",
                        checkTone: "emerald",
                        nodeValText: `root->val = ${node.val}`,
                        remText: `targetSum = ${targetSum}`,
                        checkLine: `isLeaf && ${node.val} == ${targetSum}  ->  true`,
                        actionLine: `Short-circuit return true (${pathVals.join(" + ")} = ${initialTarget})`,
                        actionColor: PALETTE.emerald,
                        winNodeIds: [...activePathIds],
                        winEdgeKeys: [...activeEdges],
                    });
                    stack.pop();
                    activePathIds.pop();
                    pathVals.pop();
                    if (edgeKey) activeEdges.pop();
                    return true;
                }

                failedLeafIds.add(node.id);
                stack[stack.length - 1].tag = "false";
                pushStep(`Leaf ${node.val}: mismatch (${targetSum})`, `Leaf value ${node.val} != remaining targetSum ${targetSum}; return false.`, 6, {
                    badgeText: "LEAF MISS",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    activeId: node.id,
                    activeTone: "crimson",
                    checkTone: "crimson",
                    nodeValText: `root->val = ${node.val}`,
                    remText: `targetSum = ${targetSum}`,
                    checkLine: `isLeaf && ${node.val} != ${targetSum}  ->  false`,
                    actionLine: "Backtrack to parent and check next branch",
                    actionColor: PALETTE.crimsonBright,
                });
                stack.pop();
                activePathIds.pop();
                pathVals.pop();
                if (edgeKey) activeEdges.pop();
                return false;
            }

            const nextTarget = targetSum - node.val;
            stack[stack.length - 1].tag = `next=${nextTarget}`;
            pushStep(`Node ${node.val}: subtract -> ${nextTarget}`, `Not a leaf. Compute targetSum -= ${node.val} (${targetSum} - ${node.val} = ${nextTarget}).`, 8, {
                badgeText: "DESCEND",
                badgeTone: "brass",
                badgeIcon: "down",
                activeId: node.id,
                activeTone: "brass",
                checkTone: "brass",
                nodeValText: `root->val = ${node.val}`,
                remText: `targetSum = ${targetSum}`,
                checkLine: `targetSum -= ${node.val}  ->  ${nextTarget}`,
                actionLine: `Recurse: hasPathSum(left, ${nextTarget}) || hasPathSum(right, ${nextTarget})`,
                actionColor: PALETTE.brassBright,
            });

            const foundLeft = solve(node.left, nextTarget, node.id, pathVals);
            if (foundLeft) {
                stack.pop();
                activePathIds.pop();
                pathVals.pop();
                if (edgeKey) activeEdges.pop();
                return true;
            }

            const foundRight = solve(node.right, nextTarget, node.id, pathVals);
            stack.pop();
            activePathIds.pop();
            pathVals.pop();
            if (edgeKey) activeEdges.pop();
            return foundRight;
        }

        const found = solve(root, initialTarget, null, []);
        const skippedIds = found ? allIds.filter((id) => !visitedIds.has(id)) : [];

        steps.push(
            makeStep(
                found ? "Complete: return true" : "Complete: return false",
                found
                    ? `Matching path: ${winningVals.join(" + ")} = ${initialTarget}. Unvisited branches skipped by ||.`
                    : `Explored all root-to-leaf paths; none sum to ${initialTarget}.`,
                found ? 10 : 11,
                {
                    root,
                    nodeCount: count,
                    initialTarget,
                    stack: [],
                    activePathIds: [],
                    pathEdgeKeys: [],
                    visitedIds: [...visitedIds],
                    failedLeafIds: [...failedLeafIds],
                    remMap: new Map(remMap),
                    winNodeIds: found ? winningPath : [],
                    winEdgeKeys: found ? winningEdges : [],
                    skippedIds,
                    badgeText: found ? "COMPLETE: TRUE" : "COMPLETE: FALSE",
                    badgeTone: found ? "emerald" : "crimson",
                    badgeIcon: found ? "check" : "cross",
                    activeId: null,
                    activeTone: found ? "emerald" : "crimson",
                    checkTone: found ? "emerald" : "crimson",
                    nodeValText: found ? `path len = ${winningVals.length}` : "all leaves checked",
                    remText: `targetSum = ${initialTarget}`,
                    checkLine: found ? `${winningVals.join(" + ")} == ${initialTarget}` : `no leaf path sums to ${initialTarget}`,
                    actionLine: found ? (skippedIds.length > 0 ? `Short-circuit skipped ${skippedIds.length} unvisited node(s)` : "Returned true immediately at match") : "Returning false",
                    actionColor: found ? PALETTE.emerald : PALETTE.crimsonBright,
                    done: true,
                    result: found,
                    footerRight: found ? `Path: ${winningVals.join(" -> ")}` : `No path equals ${initialTarget}`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: found, computationComplete: true, playbackTruncated });
        return steps;
    },
};
