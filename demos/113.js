/**
 * Interactive obsidian atelier SVG stage for LeetCode #113: Path Sum II.
 * Grounded strictly in `0/113. Path Sum II.md`:
 *   - void dfs(TreeNode* node, int remainingSum, vector<int>& currentPath, vector<vector<int>>& result)
 *   - if (!node) return;
 *   - remainingSum -= node->val; currentPath.push_back(node->val);
 *   - if (remainingSum == 0 && !node->left && !node->right) result.push_back(currentPath);
 *   - else { dfs(node->left, ...); dfs(node->right, ...); }
 *   - currentPath.pop_back();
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
    const padBottom = 36;
    const usableW = Math.max(120, boxW - padX * 2);
    const usableH = Math.max(80, boxH - padTop - padBottom);
    const radius = Math.max(14, Math.min(22, Math.floor(Math.min(usableW / Math.max(3, nCols * 2.1), usableH / Math.max(2.2, nRows * 2.2)))));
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
    const vals = [Math.floor(Math.random() * 6) + 1];
    const open = [{ depth: 0 }];
    let created = 1;
    let qPos = 0;

    while (created < targetCount && qPos < open.length) {
        const cur = open[qPos++];
        const allow = cur.depth < 3;
        for (let side = 0; side < 2; side += 1) {
            if (created < targetCount && allow && Math.random() < 0.7) {
                vals.push(Math.floor(Math.random() * 7) - 1);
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
    const sums = [];
    collectLeafSums(parsed.root, 0, sums);
    const targetSum = sums.length > 0 ? sums[Math.floor(Math.random() * sums.length)] : 0;
    return { tree, targetSum };
}

function layoutResultPills(results, maxWidth) {
    const rows = [];
    let cur = [];
    let curW = 0;
    const gap = 10;
    for (const path of results) {
        const label = `[${path.join(", ")}]`;
        const w = Math.max(76, Math.min(240, Math.ceil(estTextWidth(label, 11.2, true) + 28)));
        if (cur.length > 0 && curW + gap + w > maxWidth) {
            rows.push(cur);
            cur = [];
            curW = 0;
        }
        cur.push({ label, w });
        curW += (cur.length > 1 ? gap : 0) + w;
    }
    if (cur.length > 0) rows.push(cur);
    return rows;
}

function renderPathSumIISvg(snap) {
    const treeHeight = measureTreeDepth(snap.root);
    const treeCardY = 58;
    const treeCardH = snap.root ? Math.max(216, Math.min(328, 92 + treeHeight * 52)) : 172;
    const midY = treeCardY + treeCardH + 14;
    const midH = 128;

    const pillRows = layoutResultPills(snap.results, 816);
    const resRows = Math.max(1, Math.min(3, pillRows.length));
    const retY = midY + midH + 14;
    const retH = 54 + resRows * 34;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Path Sum II: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "113. Path Sum II",
        subtitle: `|  targetSum = ${snap.initialTarget}  |  DFS backtracking`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Binary Tree
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(svgEl("text", { x: 52, y: treeCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "Binary Tree"));
    drawPill(svg, 212, treeCardY + 19, 118, 20, `target = ${snap.initialTarget}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.2 });

    drawPill(svg, 608, treeCardY + 19, 94, 20, "In Path", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 9.5 });
    drawPill(svg, 714, treeCardY + 19, 92, 20, "Recorded", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontSize: 9.5 });
    drawPill(svg, 818, treeCardY + 19, 86, 20, "Popped", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontSize: 9.5 });

    if (!snap.root) {
        drawCard(svg, 300, treeCardY + 58, 320, 72, PALETTE.borderStrong, 1.4, PALETTE.cardInner, 10);
        svg.appendChild(svgEl("text", { x: 460, y: treeCardY + 94, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "!root  ->  result = []"));
    } else {
        const { pos, radius, nodes, edges } = layoutBinaryTree(snap.root, 44, treeCardY + 34, 832, treeCardH - 42);
        const pathEdges = new Set(snap.pathEdgeKeys || []);
        const pathIds = new Set(snap.pathNodeIds || []);
        const matchedLeaves = new Set(snap.matchedLeafIds || []);

        for (const edge of edges) {
            const p0 = pos.get(edge.from.id);
            const p1 = pos.get(edge.to.id);
            const key = `${edge.from.id}->${edge.to.id}`;
            if (pathEdges.has(key)) {
                const isRec = snap.phase === "record";
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: isRec ? PALETTE.emeraldGlow : PALETTE.brassGlow, "stroke-width": 6.5, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: isRec ? PALETTE.emerald : PALETTE.brass, "stroke-width": 2.6, "stroke-linecap": "round" }));
            } else {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.borderStrong, "stroke-width": 1.6, "stroke-linecap": "round" }));
            }
        }

        for (const node of nodes) {
            const p = pos.get(node.id);
            const isMatchedLeaf = matchedLeaves.has(node.id);
            const isActive = snap.activeId === node.id;
            const isInPath = pathIds.has(node.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.6;

            if (isActive && snap.phase === "record") {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius + 4.5, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.4;
            } else if (isActive && snap.phase === "pop") {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius + 4, fill: "none", stroke: PALETTE.indigoGlow, "stroke-width": 3.5 }));
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 2.2;
            } else if (isActive && snap.phase === "miss") {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 2.1;
            } else if (isInPath) {
                fill = snap.phase === "record" ? PALETTE.emeraldBg : PALETTE.brassBg;
                border = snap.phase === "record" ? PALETTE.emerald : PALETTE.brass;
                fg = snap.phase === "record" ? PALETTE.emerald : PALETTE.brassBright;
                bw = 2.1;
            } else if (isMatchedLeaf) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.8;
            }

            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius, fill, stroke: border, "stroke-width": bw }));
            const valStr = String(node.val);
            svg.appendChild(svgEl("text", { x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, radius * 1.55, 13.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));

            if (isMatchedLeaf) {
                svg.appendChild(svgEl("circle", { cx: p.cx + radius - 2, cy: p.cy - radius + 2, r: 4.5, fill: PALETTE.emerald }));
            }
            if (isActive && snap.phase === "pop") {
                drawPill(svg, p.cx, p.cy - radius - 11, 48, 17, "pop", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 9.2 });
            } else if (isActive && snap.phase === "record") {
                drawPill(svg, p.cx, p.cy - radius - 11, 56, 17, "rem=0", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 9.2 });
            }
        }
    }

    // 2. Middle Split: currentPath + active operation
    drawCard(svg, 32, midY, 476, midH);
    svg.appendChild(svgEl("text", { x: 50, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "currentPath"));
    const remTone = snap.remainingSum === 0 && snap.phase === "record" ? TONES.emerald : TONES.brass;
    drawPill(svg, 412, midY + 19, 148, 22, `remainingSum = ${snap.remainingSum}`, {
        fill: remTone.fill, border: remTone.border, fg: remTone.fg, fontFamily: FONT_MONO, fontSize: 10.2,
    });

    if (snap.currentPath.length === 0) {
        drawCard(svg, 50, midY + 46, 440, 44, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 270, y: midY + 68, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "[ ]   (empty path)"));
    } else {
        const nP = snap.currentPath.length;
        const gap = 16;
        const chipW = Math.min(54, Math.floor((436 - (nP - 1) * gap) / Math.max(1, nP)));
        const totalW = nP * chipW + (nP - 1) * gap;
        const startX = 270 - totalW / 2;
        const cy = midY + 68;
        snap.currentPath.forEach((v, i) => {
            const x = startX + i * (chipW + gap);
            const isLast = i === nP - 1;
            const cTone = isLast ? (snap.phase === "record" ? TONES.emerald : snap.phase === "miss" ? TONES.crimson : TONES.brass) : TONES.neutral;
            drawCard(svg, x, cy - 18, chipW, 36, cTone.border, isLast ? 1.8 : 1.2, cTone.fill, 8);
            const vs = String(v);
            svg.appendChild(svgEl("text", { x: x + chipW / 2, y: cy, fill: isLast ? cTone.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(vs, chipW - 8, 13.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vs));
            if (i < nP - 1) {
                drawVectorIcon(svg, x + chipW + gap / 2, cy, "right", PALETTE.textSubtle, 0.72);
            }
        });
    }
    const pathSum = snap.currentPath.reduce((acc, v) => acc + v, 0);
    svg.appendChild(svgEl("text", { x: 50, y: midY + 110, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.6, "dominant-baseline": "central" }, `sum = ${pathSum}  |  size = ${snap.currentPath.length}`));

    // Middle Right: Active Step
    const opTone = TONES[snap.opTone] || TONES.neutral;
    drawCard(svg, 524, midY, 364, midH, opTone.border, 1.4);
    svg.appendChild(svgEl("text", { x: 542, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE OPERATION"));
    drawCard(svg, 542, midY + 38, 328, 34, opTone.border, 1.3, opTone.fill, 8);
    svg.appendChild(svgEl("text", { x: 706, y: midY + 55, fill: opTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.opPrimary, 306, 12.2, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.opPrimary));
    svg.appendChild(svgEl("text", { x: 542, y: midY + 96, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.opDetail, 328, 10.8, 8.6, true), "dominant-baseline": "central" }, snap.opDetail));

    // 3. Bottom Card: Collected result paths
    drawCard(svg, 32, retY, 856, retH, snap.done && snap.results.length > 0 ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 21, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULT PATHS"));
    drawPill(svg, 212, retY + 21, 108, 20, `result.size() = ${snap.results.length}`, {
        fill: snap.results.length > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.results.length > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.results.length > 0 ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 9.6,
    });
    svg.appendChild(svgEl("text", { x: 868, y: retY + 21, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, snap.done ? "COMPLETE  |  O(n^2) worst time" : "O(h) stack + currentPath"));

    if (snap.results.length === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: retY + 56, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, snap.done ? "[ ]  (no matching root-to-leaf paths)" : "[ ]  (none recorded yet)"));
    } else {
        const displayRows = pillRows.slice(0, 3);
        displayRows.forEach((row, rIdx) => {
            const ry = retY + 52 + rIdx * 34;
            let cx = 52;
            row.forEach((p) => {
                drawPill(svg, cx + p.w / 2, ry, p.w, 26, p.label, {
                    fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 11.2, fontWeight: 700,
                });
                cx += p.w + 10;
            });
        });
        if (pillRows.length > 3) {
            svg.appendChild(svgEl("text", { x: 868, y: retY + retH - 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `+${pillRows.length - 3} more row(s)`));
        }
    }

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
                    host.appendChild(renderPathSumIISvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 113,
    title: "113. Path Sum II — DFS Backtracking",
    subtitle: "Maintains a shared `currentPath` with `push_back` and `pop_back`, copying it into `result` at every matching leaf.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (2 Paths)", input: { tree: "5,4,8,11,null,13,4,7,2,null,null,5,1", targetSum: 22 } },
        { name: "No Matches", input: { tree: "1,2,3", targetSum: 5 } },
        { name: "Negative Balance", input: { tree: "1,-2,-3,1,3,-2,null,-1", targetSum: -1 } },
        { name: "Four Equal Paths", input: { tree: "2,3,3,1,1,1,1", targetSum: 6 } },
    ],
    fields: [
        { key: "tree", label: "root (level-order)", type: "text", placeholder: "5,4,8,11,null,13,4,7,2,null,null,5,1" },
        { key: "targetSum", label: "targetSum", type: "number", placeholder: "22" },
    ],
    code: [
        "void dfs(TreeNode* node, int remainingSum,",
        "         vector<int>& currentPath, vector<vector<int>>& result) {",
        "    if (!node) return;",
        "    remainingSum -= node->val;",
        "    currentPath.push_back(node->val);",
        "    if (remainingSum == 0 && !node->left && !node->right) {",
        "        result.push_back(currentPath);",
        "    } else {",
        "        dfs(node->left, remainingSum, currentPath, result);",
        "        dfs(node->right, remainingSum, currentPath, result);",
        "    }",
        "    currentPath.pop_back();",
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
        const currentPath = [];
        const pathNodeIds = [];
        const pathEdgeKeys = [];
        const matchedLeafIds = new Set();
        const results = [];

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
                    currentPath: [...currentPath],
                    pathNodeIds: [...pathNodeIds],
                    pathEdgeKeys: [...pathEdgeKeys],
                    matchedLeafIds: [...matchedLeafIds],
                    results: results.map((r) => [...r]),
                    done: false,
                    ...partial,
                })
            );
        };

        if (!root) {
            pushStep("Empty tree: return []", "Base case `!node` returns immediately; `result` stays empty.", 2, {
                badgeText: "EMPTY",
                badgeTone: "neutral",
                badgeIcon: null,
                activeId: null,
                phase: "idle",
                remainingSum: initialTarget,
                opTone: "neutral",
                opPrimary: "if (!node) return;",
                opDetail: "No paths to collect",
                done: true,
            });
            Object.assign(steps.at(-1), { result: results, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        function dfs(node, remainingSum, parentId) {
            if (!node) return;
            const edgeKey = parentId === null ? null : `${parentId}->${node.id}`;
            if (edgeKey) pathEdgeKeys.push(edgeKey);
            const prevRem = remainingSum;
            remainingSum -= node.val;
            currentPath.push(node.val);
            pathNodeIds.push(node.id);

            const isLeaf = !node.left && !node.right;
            pushStep(`Push ${node.val} (rem = ${remainingSum})`, `Deduct ${node.val} from ${prevRem} and append ${node.val} to currentPath.`, 4, {
                badgeText: "PUSH",
                badgeTone: "brass",
                badgeIcon: "down",
                activeId: node.id,
                phase: "push",
                remainingSum,
                opTone: "brass",
                opPrimary: `currentPath.push_back(${node.val})`,
                opDetail: `remainingSum = ${prevRem} - ${node.val} = ${remainingSum}`,
            });

            if (remainingSum === 0 && isLeaf) {
                results.push([...currentPath]);
                matchedLeafIds.add(node.id);
                pushStep(`Record [${currentPath.join(", ")}]`, `Leaf ${node.val} has remainingSum == 0; copy currentPath into result.`, 6, {
                    badgeText: "RECORD PATH",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeId: node.id,
                    phase: "record",
                    remainingSum,
                    opTone: "emerald",
                    opPrimary: "result.push_back(currentPath)",
                    opDetail: `Path #${results.length}: [${currentPath.join(", ")}]`,
                });
            } else if (isLeaf) {
                pushStep(`Leaf ${node.val}: skip (rem = ${remainingSum})`, `Leaf node does not hit remainingSum == 0.`, 5, {
                    badgeText: "LEAF MISS",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    activeId: node.id,
                    phase: "miss",
                    remainingSum,
                    opTone: "crimson",
                    opPrimary: `remainingSum (${remainingSum}) != 0`,
                    opDetail: "Leaf does not match target; skip recording",
                });
            } else {
                dfs(node.left, remainingSum, node.id);
                dfs(node.right, remainingSum, node.id);
            }

            const popped = node.val;
            pushStep(`Pop ${popped} (backtrack)`, `Finished node ${popped}; call currentPath.pop_back() before returning.`, 11, {
                badgeText: "BACKTRACK",
                badgeTone: "indigo",
                badgeIcon: "up_right",
                activeId: node.id,
                phase: "pop",
                remainingSum,
                opTone: "indigo",
                opPrimary: `currentPath.pop_back()  // ${popped}`,
                opDetail: `Restoring path for parent frame`,
            });

            currentPath.pop();
            pathNodeIds.pop();
            if (edgeKey) pathEdgeKeys.pop();
        }

        dfs(root, initialTarget, null);

        steps.push(
            makeStep(
                `Complete: ${results.length} matching ${results.length === 1 ? "path" : "paths"}`,
                results.length > 0 ? `Collected all ${results.length} root-to-leaf paths summing to ${initialTarget}.` : `No root-to-leaf path sums to ${initialTarget}.`,
                12,
                {
                    root,
                    nodeCount: count,
                    initialTarget,
                    currentPath: [],
                    pathNodeIds: [],
                    pathEdgeKeys: [],
                    matchedLeafIds: [...matchedLeafIds],
                    results: results.map((r) => [...r]),
                    badgeText: "COMPLETE",
                    badgeTone: results.length > 0 ? "emerald" : "neutral",
                    badgeIcon: results.length > 0 ? "check" : null,
                    activeId: null,
                    phase: "done",
                    remainingSum: initialTarget,
                    opTone: results.length > 0 ? "emerald" : "neutral",
                    opPrimary: `return result;  // size = ${results.length}`,
                    opDetail: `DFS backtracking finished across ${count} node(s)`,
                    done: true,
                }
            )
        );

        Object.assign(steps.at(-1), { result: results, computationComplete: true, playbackTruncated });
        return steps;
    },
};
