/**
 * Interactive obsidian atelier SVG stage for LeetCode #111: Minimum Depth of Binary Tree.
 * Grounded strictly in `0/111. Minimum Depth of Binary Tree.md`:
 *   - int minDepth(TreeNode* root)
 *   - if (root == NULL) return 0;
 *   - else if (root->left == NULL && root->right == NULL) return 1;
 *   - else if (root->left == NULL) return minDepth(root->right) + 1;
 *   - else if (root->right == NULL) return minDepth(root->left) + 1;
 *   - else { int leftDepth = minDepth(root->left); int rightDepth = minDepth(root->right);
 *            return leftDepth < rightDepth ? leftDepth + 1 : rightDepth + 1; }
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
    if (!root) return { pos, radius: 22, maxDepth: 0, nodes: [], edges: [] };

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
        if (node.left) edges.push({ from: node, to: node.left, side: "left" });
        if (node.right) edges.push({ from: node, to: node.right, side: "right" });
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
        const cx = nCols === 1 ? boxX + boxW / 2 : boxX + padX + raw.ox * xStep;
        const cy = nRows === 1 ? boxY + boxH / 2 : boxY + padTop + raw.oy * yStep;
        pos.set(node.id, { cx, cy });
    }

    return { pos, radius, maxDepth, nodes, edges };
}

function measureTreeDepth(node) {
    if (!node) return 0;
    return 1 + Math.max(measureTreeDepth(node.left), measureTreeDepth(node.right));
}

function randomTreeInput() {
    const targetCount = 5 + Math.floor(Math.random() * 6);
    const vals = [];
    const rootVal = Math.floor(Math.random() * 19) + 1;
    vals.push(rootVal);
    const open = [{ depth: 0, idx: 0 }];
    let created = 1;
    let qPos = 0;

    while (created < targetCount && qPos < open.length) {
        const cur = open[qPos++];
        const canBranch = cur.depth < 4;
        const leftProb = canBranch ? (created === 1 ? 0.8 : 0.62) : 0;
        const rightProb = canBranch ? (created === 1 ? 0.8 : 0.62) : 0;

        if (created < targetCount && Math.random() < leftProb) {
            vals.push(Math.floor(Math.random() * 25) + 1);
            open.push({ depth: cur.depth + 1, idx: vals.length - 1 });
            created += 1;
        } else {
            vals.push(null);
        }

        if (created < targetCount && Math.random() < rightProb) {
            vals.push(Math.floor(Math.random() * 25) + 1);
            open.push({ depth: cur.depth + 1, idx: vals.length - 1 });
            created += 1;
        } else {
            vals.push(null);
        }
    }

    while (vals.length > 0 && vals[vals.length - 1] === null) vals.pop();
    return { tree: vals.map((v) => (v === null ? "null" : String(v))).join(",") };
}

function renderMinDepthSvg(snap) {
    const treeHeight = measureTreeDepth(snap.root);
    const treeCardY = 58;
    const treeCardH = snap.root ? Math.max(220, Math.min(340, 96 + treeHeight * 54)) : 184;
    const midY = treeCardY + treeCardH + 14;
    const midH = 186;
    const retY = midY + midH + 14;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Minimum Depth of Binary Tree: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "111. Minimum Depth of Binary Tree",
        subtitle: "|  Leaf-aware recursive DFS",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Binary Tree
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: treeCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "Binary Tree")
    );
    svg.appendChild(
        svgEl("text", { x: 158, y: treeCardY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(${snap.nodeCount} ${snap.nodeCount === 1 ? "node" : "nodes"})`)
    );

    // Compact legend pills
    drawPill(svg, 608, treeCardY + 19, 86, 20, "Active", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 9.5 });
    drawPill(svg, 706, treeCardY + 19, 92, 20, "Computed", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontSize: 9.5 });
    drawPill(svg, 814, treeCardY + 19, 102, 20, "Min Path", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontSize: 9.5 });

    if (!snap.root) {
        drawCard(svg, 310, treeCardY + 64, 300, 74, PALETTE.crimson, 1.5, PALETTE.crimsonBg, 10);
        svg.appendChild(
            svgEl("text", { x: 460, y: treeCardY + 101, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "root == NULL  ->  0")
        );
    } else {
        const layout = layoutBinaryTree(snap.root, 44, treeCardY + 34, 832, treeCardH - 42);
        const { pos, radius, nodes, edges } = layout;
        const winEdges = new Set(snap.winEdgeKeys || []);
        const activeEdges = new Set(snap.activeEdgeKeys || []);
        const winNodes = new Set(snap.winNodeIds || []);
        const computed = snap.computed || new Map();

        // Draw edges first
        for (const edge of edges) {
            const p0 = pos.get(edge.from.id);
            const p1 = pos.get(edge.to.id);
            const key = `${edge.from.id}->${edge.to.id}`;
            if (winEdges.has(key)) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.emerald, "stroke-width": 2.8, "stroke-linecap": "round" }));
            } else if (activeEdges.has(key)) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.brassGlow, "stroke-width": 5.5, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.brass, "stroke-width": 2.4, "stroke-linecap": "round" }));
            } else if (computed.has(edge.to.id)) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.teal, "stroke-width": 1.8, "stroke-linecap": "round", opacity: "0.75" }));
            } else {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.borderStrong, "stroke-width": 1.6, "stroke-linecap": "round" }));
            }
        }

        // Single-child NULL stub indicator on active node
        if (snap.activeId !== null && snap.nullStubSide) {
            const ap = pos.get(snap.activeId);
            if (ap) {
                const dx = snap.nullStubSide === "left" ? -36 : 36;
                const dy = 34;
                const sx = ap.cx + dx;
                const sy = ap.cy + dy;
                svg.appendChild(svgEl("line", { x1: ap.cx, y1: ap.cy, x2: sx, y2: sy, stroke: PALETTE.crimson, "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
                drawPill(svg, sx, sy + 6, 44, 18, "NULL", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 9.2 });
            }
        }

        // Draw nodes
        for (const node of nodes) {
            const p = pos.get(node.id);
            const isWin = winNodes.has(node.id);
            const isActive = snap.activeId === node.id;
            const hasVal = computed.has(node.id);
            const isLeaf = !node.left && !node.right;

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
            } else if (hasVal) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.9;
            }

            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius, fill, stroke: border, "stroke-width": bw }));

            const valStr = String(node.val);
            svg.appendChild(
                svgEl("text", { x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, radius * 1.55, 13.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
            );

            // Computed depth pill badge
            if (hasVal) {
                const dVal = computed.get(node.id);
                const badgeY = p.cy - radius - 11;
                drawPill(svg, p.cx, badgeY, 44, 17, `d=${dVal}`, {
                    fill: isWin ? PALETTE.emeraldBg : PALETTE.tealBg,
                    border: isWin ? PALETTE.emerald : PALETTE.teal,
                    fg: isWin ? PALETTE.emerald : PALETTE.tealBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                    fontWeight: 700,
                });
            } else if (isActive) {
                drawPill(svg, p.cx, p.cy - radius - 11, 46, 17, "root", {
                    fill: PALETTE.brassBg,
                    border: PALETTE.brass,
                    fg: PALETTE.brassBright,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                    fontWeight: 700,
                });
            }

            if (isLeaf && !hasVal) {
                svg.appendChild(
                    svgEl("text", { x: p.cx, y: p.cy + radius + 11, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 8.8, "text-anchor": "middle", "dominant-baseline": "central" }, "leaf")
                );
            }
        }

        // Top-layer curved return beam when combining children
        if (snap.returnBeam) {
            const fp = pos.get(snap.returnBeam.fromId);
            const tp = pos.get(snap.returnBeam.toId);
            if (fp && tp) {
                const dx = fp.cx < tp.cx ? -22 : 22;
                const p0 = [fp.cx, fp.cy - radius];
                const p2 = [tp.cx + (dx > 0 ? radius : -radius), tp.cy + 4];
                const p1 = [(p0[0] + p2[0]) / 2 + dx, Math.min(p0[1], p2[1]) - 18];
                const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
                const g = svgEl("g", { class: "pv-atelier-beam" });
                g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6, "stroke-linecap": "round" }));
                g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.3, "stroke-linecap": "round" }));
                drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.emerald, 8, 4.4);
                svg.appendChild(g);
            }
        }
    }

    // 2. Middle Left: Call Stack
    drawCard(svg, 32, midY, 336, midH);
    svg.appendChild(svgEl("text", { x: 50, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK"));
    drawPill(svg, 314, midY + 18, 76, 20, `depth = ${snap.stack.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 9.8 });

    const visibleStack = snap.stack.slice(-4);
    const hiddenFrames = snap.stack.length - visibleStack.length;
    if (visibleStack.length === 0) {
        drawCard(svg, 50, midY + 46, 300, 36, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 200, y: midY + 64, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "stack empty"));
    } else {
        if (hiddenFrames > 0) {
            svg.appendChild(svgEl("text", { x: 200, y: midY + 38, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `... ${hiddenFrames} deeper outer frame(s) ...`));
        }
        visibleStack.forEach((frame, i) => {
            const isTop = i === visibleStack.length - 1;
            const fy = midY + 48 + i * 32;
            drawCard(svg, 50, fy, 300, 26, isTop ? PALETTE.brass : PALETTE.borderStrong, isTop ? 1.5 : 1.1, isTop ? PALETTE.brassBg : PALETTE.cardInner, 7);
            const label = `minDepth(${frame.val})`;
            svg.appendChild(svgEl("text", { x: 64, y: fy + 13, fill: isTop ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(label, 178, 11.5, 9.2, true), "font-weight": isTop ? 700 : 500, "dominant-baseline": "central" }, label));
            svg.appendChild(svgEl("text", { x: 336, y: fy + 13, fill: isTop ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, frame.phase));
        });
    }

    // 3. Middle Right: Active Branch & Formula
    const brTone = TONES[snap.branchTone] || TONES.neutral;
    drawCard(svg, 384, midY, 504, midH, snap.branchTone === "emerald" ? PALETTE.emerald : PALETTE.border, snap.branchTone === "emerald" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 404, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE BRANCH & FORMULA"));

    const branches = [
        { key: "null", text: "if (root == NULL)  return 0;" },
        { key: "leaf", text: "else if (!left && !right)  return 1;" },
        { key: "onlyRight", text: "else if (!left)  return minDepth(right) + 1;" },
        { key: "onlyLeft", text: "else if (!right)  return minDepth(left) + 1;" },
        { key: "both", text: "else  return min(leftDepth, rightDepth) + 1;" },
    ];
    branches.forEach((b, idx) => {
        const by = midY + 38 + idx * 24;
        const on = snap.activeBranch === b.key;
        drawCard(svg, 402, by, 468, 20, on ? brTone.border : PALETTE.border, on ? 1.4 : 0.9, on ? brTone.fill : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: 414, y: by + 10, fill: on ? brTone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(b.text, 444, 10.6, 8.8, true), "font-weight": on ? 700 : 400, "dominant-baseline": "central" }, b.text));
    });

    svg.appendChild(
        svgEl("text", { x: 404, y: midY + 168, fill: snap.formulaColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 464, 11.4, 8.8, true), "font-weight": 700, "dominant-baseline": "central" }, snap.formulaText)
    );

    // 4. Bottom Return Bar
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "minDepth(root)"));

    if (snap.done) {
        drawPill(svg, 344, retCy, 126, 38, String(snap.result), {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 20, fontWeight: 700, icon: "check", iconScale: 0.94, strokeWidth: 1.6,
        });
    } else {
        drawPill(svg, 344, retCy, 114, 36, "?", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700,
        });
    }

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 420, 11.8, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight)
    );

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
                    host.appendChild(renderMinDepthSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 111,
    title: "111. Minimum Depth of Binary Tree — Leaf-Aware DFS",
    subtitle: "Finds the shortest root-to-leaf path; skips missing single children so internal nodes are never mistaken for leaves.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (3,9,20...)", input: { tree: "3,9,20,null,null,15,7" } },
        { name: "Right-Skewed (2..6)", input: { tree: "2,null,3,null,4,null,5,null,6" } },
        { name: "Single-Child Trap", input: { tree: "1,2,null,3,null,4" } },
        { name: "Balanced Tree", input: { tree: "1,2,3,4,5,6,7" } },
    ],
    fields: [
        { key: "tree", label: "root (level-order)", type: "text", placeholder: "3,9,20,null,null,15,7" },
    ],
    code: [
        "int minDepth(TreeNode* root) {",
        "    if (root == NULL)",
        "        return 0;",
        "    else if (root->left == NULL && root->right == NULL)",
        "        return 1;",
        "    else if (root->left == NULL)",
        "        return minDepth(root->right) + 1;",
        "    else if (root->right == NULL)",
        "        return minDepth(root->left) + 1;",
        "    else {",
        "        int leftDepth = minDepth(root->left);",
        "        int rightDepth = minDepth(root->right);",
        "        return leftDepth < rightDepth ? leftDepth + 1 : rightDepth + 1;",
        "    }",
        "}",
    ],
    randomInput() {
        return randomTreeInput();
    },
    trace(input) {
        const { root, count } = parseLevelOrderTree(input?.tree);
        const steps = [];
        let playbackTruncated = false;
        const computed = new Map();
        const winChoice = new Map();
        const stack = [];
        const activeEdges = [];

        const pushStep = (title, note, activeLine, partial) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, activeLine, {
                    root,
                    nodeCount: count,
                    computed: new Map(computed),
                    stack: stack.map((f) => ({ ...f })),
                    activeEdgeKeys: [...activeEdges],
                    winNodeIds: [],
                    winEdgeKeys: [],
                    nullStubSide: null,
                    returnBeam: null,
                    done: false,
                    result: null,
                    footerRight: "O(n) time  |  O(h) space",
                    ...partial,
                })
            );
        };

        if (!root) {
            pushStep("Empty tree: return 0", "Base case `root == NULL` returns depth 0.", 2, {
                badgeText: "EMPTY TREE",
                badgeTone: "crimson",
                badgeIcon: "cross",
                activeId: null,
                activeTone: "crimson",
                activeBranch: "null",
                branchTone: "crimson",
                formulaText: "root == NULL  ->  return 0",
                formulaColor: PALETTE.crimsonBright,
                done: true,
                result: 0,
                footerRight: "No nodes in tree  |  depth = 0",
            });
            Object.assign(steps.at(-1), { result: 0, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        function solve(node, parentId) {
            const edgeKey = parentId === null ? null : `${parentId}->${node.id}`;
            if (edgeKey) activeEdges.push(edgeKey);
            stack.push({ id: node.id, val: node.val, phase: "enter" });

            if (!node.left && !node.right) {
                computed.set(node.id, 1);
                stack[stack.length - 1].phase = "-> 1";
                pushStep(`Leaf ${node.val}: return 1`, `Node ${node.val} has no children, so its minimum depth is 1.`, 4, {
                    badgeText: "LEAF = 1",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeId: node.id,
                    activeTone: "emerald",
                    activeBranch: "leaf",
                    branchTone: "emerald",
                    formulaText: `leaf(${node.val})  ->  return 1`,
                    formulaColor: PALETTE.emerald,
                });
                stack.pop();
                if (edgeKey) activeEdges.pop();
                return 1;
            }

            if (!node.left) {
                stack[stack.length - 1].phase = "go right";
                pushStep(`Node ${node.val}: only right child`, `root->left == NULL, so follow right child (${node.right.val}) instead of stopping here.`, 5, {
                    badgeText: "ONE CHILD",
                    badgeTone: "indigo",
                    badgeIcon: "right",
                    activeId: node.id,
                    activeTone: "indigo",
                    activeBranch: "onlyRight",
                    branchTone: "indigo",
                    nullStubSide: "left",
                    formulaText: `left is NULL  ->  minDepth(${node.right.val}) + 1`,
                    formulaColor: PALETTE.indigo,
                });
                const rDepth = solve(node.right, node.id);
                const ans = rDepth + 1;
                computed.set(node.id, ans);
                winChoice.set(node.id, node.right);
                pushStep(`Node ${node.val}: return ${ans}`, `Single right child returned ${rDepth}; add 1 for node ${node.val}.`, 6, {
                    badgeText: `RETURN ${ans}`,
                    badgeTone: "teal",
                    badgeIcon: "up_right",
                    activeId: node.id,
                    activeTone: "teal",
                    activeBranch: "onlyRight",
                    branchTone: "teal",
                    returnBeam: { fromId: node.right.id, toId: node.id },
                    formulaText: `minDepth(${node.right.val}) + 1 = ${rDepth} + 1 = ${ans}`,
                    formulaColor: PALETTE.tealBright,
                });
                stack.pop();
                if (edgeKey) activeEdges.pop();
                return ans;
            }

            if (!node.right) {
                stack[stack.length - 1].phase = "go left";
                pushStep(`Node ${node.val}: only left child`, `root->right == NULL, so follow left child (${node.left.val}) instead of stopping here.`, 7, {
                    badgeText: "ONE CHILD",
                    badgeTone: "indigo",
                    badgeIcon: "left",
                    activeId: node.id,
                    activeTone: "indigo",
                    activeBranch: "onlyLeft",
                    branchTone: "indigo",
                    nullStubSide: "right",
                    formulaText: `right is NULL  ->  minDepth(${node.left.val}) + 1`,
                    formulaColor: PALETTE.indigo,
                });
                const lDepth = solve(node.left, node.id);
                const ans = lDepth + 1;
                computed.set(node.id, ans);
                winChoice.set(node.id, node.left);
                pushStep(`Node ${node.val}: return ${ans}`, `Single left child returned ${lDepth}; add 1 for node ${node.val}.`, 8, {
                    badgeText: `RETURN ${ans}`,
                    badgeTone: "teal",
                    badgeIcon: "up_right",
                    activeId: node.id,
                    activeTone: "teal",
                    activeBranch: "onlyLeft",
                    branchTone: "teal",
                    returnBeam: { fromId: node.left.id, toId: node.id },
                    formulaText: `minDepth(${node.left.val}) + 1 = ${lDepth} + 1 = ${ans}`,
                    formulaColor: PALETTE.tealBright,
                });
                stack.pop();
                if (edgeKey) activeEdges.pop();
                return ans;
            }

            stack[stack.length - 1].phase = "left first";
            pushStep(`Node ${node.val}: explore both children`, `Compute leftDepth = minDepth(${node.left.val}) and rightDepth = minDepth(${node.right.val}).`, 10, {
                badgeText: "BOTH CHILDREN",
                badgeTone: "brass",
                badgeIcon: "down",
                activeId: node.id,
                activeTone: "brass",
                activeBranch: "both",
                branchTone: "brass",
                formulaText: `leftDepth = minDepth(${node.left.val}),  rightDepth = minDepth(${node.right.val})`,
                formulaColor: PALETTE.brassBright,
            });

            const leftDepth = solve(node.left, node.id);
            stack[stack.length - 1].phase = `L=${leftDepth}, go R`;
            pushStep(`Node ${node.val}: leftDepth = ${leftDepth}`, `Left subtree finished with depth ${leftDepth}. Now compute rightDepth = minDepth(${node.right.val}).`, 11, {
                badgeText: "RIGHT SUBTREE",
                badgeTone: "brass",
                badgeIcon: "right",
                activeId: node.id,
                activeTone: "brass",
                activeBranch: "both",
                branchTone: "brass",
                formulaText: `leftDepth = ${leftDepth},  now compute minDepth(${node.right.val})`,
                formulaColor: PALETTE.brassBright,
            });

            const rightDepth = solve(node.right, node.id);
            const pickLeft = leftDepth < rightDepth;
            const ans = (pickLeft ? leftDepth : rightDepth) + 1;
            const chosenChild = pickLeft ? node.left : node.right;
            computed.set(node.id, ans);
            winChoice.set(node.id, chosenChild);

            pushStep(
                `Node ${node.val}: return ${ans}`,
                `Compare leftDepth (${leftDepth}) and rightDepth (${rightDepth}); shorter side + 1 = ${ans}.`,
                12,
                {
                    badgeText: `MERGE -> ${ans}`,
                    badgeTone: "teal",
                    badgeIcon: "check",
                    activeId: node.id,
                    activeTone: "teal",
                    activeBranch: "both",
                    branchTone: "emerald",
                    returnBeam: { fromId: chosenChild.id, toId: node.id },
                    formulaText: `min(${leftDepth}, ${rightDepth}) + 1 = ${ans}  (${pickLeft ? "left" : "right"} branch shorter)`,
                    formulaColor: PALETTE.emerald,
                }
            );

            stack.pop();
            if (edgeKey) activeEdges.pop();
            return ans;
        }

        const answer = solve(root, null);

        // Reconstruct winning shortest root-to-leaf path
        const winNodeIds = [];
        const winEdgeKeys = [];
        let cur = root;
        while (cur) {
            winNodeIds.push(cur.id);
            const nxt = winChoice.get(cur.id) || null;
            if (nxt) winEdgeKeys.push(`${cur.id}->${nxt.id}`);
            cur = nxt;
        }
        const pathVals = [];
        cur = root;
        while (cur) {
            pathVals.push(cur.val);
            cur = winChoice.get(cur.id) || null;
        }

        steps.push(
            makeStep(
                `Complete: minDepth = ${answer}`,
                `Shortest root-to-leaf path: ${pathVals.join(" -> ")} (${answer} nodes).`,
                12,
                {
                    root,
                    nodeCount: count,
                    computed: new Map(computed),
                    stack: [],
                    activeEdgeKeys: [],
                    winNodeIds,
                    winEdgeKeys,
                    nullStubSide: null,
                    returnBeam: null,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeId: null,
                    activeTone: "emerald",
                    activeBranch: answer === 1 ? "leaf" : "both",
                    branchTone: "emerald",
                    formulaText: `Shortest path: ${pathVals.join(" -> ")}  (length ${answer})`,
                    formulaColor: PALETTE.emerald,
                    done: true,
                    result: answer,
                    footerRight: `Path: ${pathVals.join(" -> ")}  |  O(n) time`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: answer, computationComplete: true, playbackTruncated });
        return steps;
    },
};
