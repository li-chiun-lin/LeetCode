/**
 * Interactive obsidian atelier SVG visualization for LeetCode #145: Binary Tree Postorder Traversal.
 * Grounded strictly in `0/145. Binary Tree Postorder Traversal.md`:
 *   - postorder(TreeNode *node, vector<int> &result):
 *       if (!node) return;
 *       postorder(node->left, result);
 *       postorder(node->right, result);
 *       result.push_back(node->val);
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseTreeInput(text) {
    const raw = String(text ?? "").trim();
    if (!raw) return null;
    const tokens = raw.split(",").map((t) => t.trim()).filter((t) => t.length > 0);
    if (tokens.length === 0) return null;
    if (tokens.length > 25) {
        throw new Error("Please enter at most 25 level-order tokens for clear visualization.");
    }
    const vals = tokens.map((tok) => {
        if (tok.toLowerCase() === "null" || tok === "#") return null;
        if (!/^-?\d+$/.test(tok)) {
            throw new Error(`Invalid tree token "${tok}". Use integers or "null".`);
        }
        return Number(tok);
    });
    if (vals[0] === null) return null;

    let idSeq = 0;
    const makeNode = (val) => ({ id: idSeq++, val, left: null, right: null });
    const root = makeNode(vals[0]);
    const queue = [root];
    let i = 1;
    while (i < vals.length && queue.length > 0) {
        const cur = queue.shift();
        if (i < vals.length) {
            if (vals[i] !== null) {
                cur.left = makeNode(vals[i]);
                queue.push(cur.left);
            }
            i += 1;
        }
        if (i < vals.length) {
            if (vals[i] !== null) {
                cur.right = makeNode(vals[i]);
                queue.push(cur.right);
            }
            i += 1;
        }
    }
    return root;
}

function layoutTree(root, xMin, xMax, topY, levelH) {
    const nodes = [];
    const edges = [];
    if (!root) return { nodes, edges, depth: 0 };

    let orderIdx = 0;
    let maxDepth = 0;

    function inorderAssign(node, depth) {
        if (!node) return;
        maxDepth = Math.max(maxDepth, depth);
        inorderAssign(node.left, depth + 1);
        nodes.push({ id: node.id, val: node.val, depth, rank: orderIdx, leftId: node.left?.id ?? null, rightId: node.right?.id ?? null });
        orderIdx += 1;
        inorderAssign(node.right, depth + 1);
    }

    inorderAssign(root, 0);
    const total = nodes.length;
    const span = xMax - xMin;
    const byId = new Map();

    nodes.forEach((nd) => {
        nd.cx = total === 1 ? (xMin + xMax) / 2 : xMin + ((nd.rank + 0.5) / total) * span;
        nd.cy = topY + nd.depth * levelH;
        byId.set(nd.id, nd);
    });

    nodes.forEach((nd) => {
        if (nd.leftId !== null) edges.push({ from: nd, to: byId.get(nd.leftId), side: "left" });
        if (nd.rightId !== null) edges.push({ from: nd, to: byId.get(nd.rightId), side: "right" });
    });

    return { nodes, edges, byId, depth: maxDepth + 1 };
}

function renderPostorderSvg(snap) {
    const { root, activeId, nullSide, nullParentId, visitOrder, waitingSet, stack, phaseTag, result, done } = snap;
    const hasNodes = Boolean(root);
    const previewLayout = layoutTree(root, 68, 852, 108, 56);
    const depth = Math.max(1, previewLayout.depth);
    const levelH = depth <= 3 ? 62 : depth === 4 ? 54 : 46;
    const treeCardY = 58;
    const treeCardH = hasNodes ? Math.max(194, Math.min(310, 82 + depth * levelH)) : 140;
    const nodeR = previewLayout.nodes.length > 13 ? 16 : previewLayout.nodes.length > 8 ? 19 : 22;
    const layout = layoutTree(root, 72, 848, treeCardY + 62, levelH);

    const midY = treeCardY + treeCardH + 14;
    const midH = 178;
    const resY = midY + midH + 14;
    const totalH = resY + 72 + 22;

    const svg = createAtelierCanvas(920, totalH, `Binary Tree Postorder Traversal: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "145. Binary Tree Postorder",
        subtitle: "|  Left -> Right -> Root  |  Recursive DFS",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Tree Stage
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(svgEl("text", { x: 52, y: treeCardY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BINARY TREE"));

    const orderRules = [
        { key: "left", lbl: "1. Left" },
        { key: "right", lbl: "2. Right" },
        { key: "root", lbl: "3. Root" },
    ];
    orderRules.forEach((r, idx) => {
        const px = 628 + idx * 88;
        const isAct = phaseTag === r.key;
        drawPill(svg, px, treeCardY + 19, 78, 22, r.lbl, {
            fill: isAct ? (r.key === "root" ? PALETTE.emeraldBg : PALETTE.indigoBg) : PALETTE.cardInner,
            border: isAct ? (r.key === "root" ? PALETTE.emerald : PALETTE.indigo) : PALETTE.border,
            fg: isAct ? (r.key === "root" ? PALETTE.emerald : PALETTE.indigo) : PALETTE.textSubtle,
            fontFamily: FONT_UI,
            fontSize: 10,
            fontWeight: 700,
        });
    });

    if (!hasNodes) {
        svg.appendChild(svgEl("text", { x: 460, y: treeCardY + treeCardH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 15, "text-anchor": "middle", "dominant-baseline": "central" }, "root = NULL  (empty tree)"));
    } else {
        for (const e of layout.edges) {
            const emitted = visitOrder.has(e.to.id);
            const isAct = e.from.id === activeId && e.side === phaseTag;
            svg.appendChild(
                svgEl("line", {
                    x1: e.from.cx,
                    y1: e.from.cy,
                    x2: e.to.cx,
                    y2: e.to.cy,
                    stroke: isAct ? PALETTE.indigo : emitted ? PALETTE.emerald : PALETTE.borderStrong,
                    "stroke-width": isAct ? 2.8 : emitted ? 2.0 : 1.5,
                })
            );
        }

        if (nullParentId !== null && nullSide) {
            const parent = layout.byId.get(nullParentId);
            if (parent) {
                const dx = nullSide === "left" ? -32 : 32;
                const nx = Math.max(56, Math.min(864, parent.cx + dx));
                const ny = Math.min(treeCardY + treeCardH - 22, parent.cy + levelH * 0.72);
                svg.appendChild(svgEl("line", { x1: parent.cx, y1: parent.cy, x2: nx, y2: ny, stroke: PALETTE.crimson, "stroke-width": 1.6, "stroke-dasharray": "4 3" }));
                drawPill(svg, nx, ny, 44, 18, "NULL", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 8.8, fontWeight: 700 });
            }
        }

        for (const nd of layout.nodes) {
            const isAct = nd.id === activeId;
            const vNum = visitOrder.get(nd.id);
            const isWaiting = waitingSet.has(nd.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.6;

            if (isAct && phaseTag === "root") {
                svg.appendChild(svgEl("circle", { cx: nd.cx, cy: nd.cy, r: nodeR + 5, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 5 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.5;
            } else if (isAct) {
                svg.appendChild(svgEl("circle", { cx: nd.cx, cy: nd.cy, r: nodeR + 4.5, fill: "none", stroke: PALETTE.indigoGlow, "stroke-width": 4.5 }));
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 2.4;
            } else if (vNum !== undefined) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.8;
            } else if (isWaiting) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 1.8;
            }

            svg.appendChild(svgEl("circle", { cx: nd.cx, cy: nd.cy, r: nodeR, fill, stroke: border, "stroke-width": bw }));
            const valStr = String(nd.val);
            svg.appendChild(svgEl("text", { x: nd.cx, y: nd.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, nodeR * 1.6, 14, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));

            if (vNum !== undefined) {
                const bx = nd.cx + nodeR * 0.72;
                const by = nd.cy - nodeR * 0.72;
                svg.appendChild(svgEl("circle", { cx: bx, cy: by, r: 9, fill: PALETTE.emeraldBg, stroke: PALETTE.emerald, "stroke-width": 1.2 }));
                svg.appendChild(svgEl("text", { x: bx, y: by, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 8.4, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${vNum}`));
            } else if (isWaiting) {
                const bx = nd.cx + nodeR * 0.72;
                const by = nd.cy - nodeR * 0.72;
                svg.appendChild(svgEl("circle", { cx: bx, cy: by, r: 5, fill: PALETTE.brass }));
            }
        }
    }

    // 2. Middle Left Card: Recursion Call Stack
    drawCard(svg, 32, midY, 418, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK"));
    drawPill(svg, 384, midY + 19, 94, 22, `depth = ${stack.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.2,
    });

    const maxFrames = 5;
    const shown = stack.slice(-maxFrames).reverse();
    for (let i = 0; i < maxFrames; i += 1) {
        const fy = midY + 40 + i * 26;
        const fr = shown[i];
        if (fr) {
            const isTop = i === 0;
            const fBorder = isTop ? (fr.isNull ? PALETTE.crimson : fr.step === "push val" ? PALETTE.emerald : PALETTE.indigo) : PALETTE.borderStrong;
            const fFill = isTop ? (fr.isNull ? PALETTE.crimsonBg : fr.step === "push val" ? PALETTE.emeraldBg : PALETTE.indigoBg) : PALETTE.cardInner;
            drawCard(svg, 50, fy, 382, 22, fBorder, isTop ? 1.4 : 1, fFill, 6);
            svg.appendChild(svgEl("text", { x: 62, y: fy + 11, fill: isTop ? (fr.isNull ? PALETTE.crimsonBright : fr.step === "push val" ? PALETTE.emerald : PALETTE.indigo) : PALETTE.text, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": isTop ? 700 : 500, "dominant-baseline": "central" }, `postorder(${fr.label})`));
            svg.appendChild(svgEl("text", { x: 420, y: fy + 11, fill: isTop ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, fr.step));
        } else {
            drawCard(svg, 50, fy, 382, 22, PALETTE.border, 1, PALETTE.cardInner, 6);
            if (i === 0 && stack.length === 0) {
                svg.appendChild(svgEl("text", { x: 241, y: fy + 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "middle", "dominant-baseline": "central" }, "stack empty"));
            }
        }
    }

    // 3. Middle Right Card: Active Operation
    drawCard(svg, 470, midY, 418, midH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 490, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE OPERATION"));

    drawCard(svg, 488, midY + 42, 382, 46, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 679, y: midY + 65, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionCode, 356, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.actionCode));

    svg.appendChild(svgEl("text", { x: 490, y: midY + 114, fill: PALETTE.text, "font-family": FONT_UI, "font-size": fitFontSize(snap.actionDesc, 378, 12.2, 9.5, false), "dominant-baseline": "central" }, snap.actionDesc));
    svg.appendChild(svgEl("text", { x: 490, y: midY + 148, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "dominant-baseline": "central" }, "Order: amber dot = waiting on children before push"));

    // 4. Bottom Card: result vector
    const resCy = resY + 36;
    drawCard(svg, 32, resY, 856, 72, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: resCy, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "result"));

    if (result.length === 0) {
        svg.appendChild(svgEl("text", { x: 132, y: resCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "dominant-baseline": "central" }, "[ ]"));
    } else {
        const maxTiles = Math.min(result.length, 15);
        const tGap = 6;
        const tW = Math.min(44, Math.floor((660 - (maxTiles - 1) * tGap) / maxTiles));
        for (let i = 0; i < maxTiles; i += 1) {
            const tx = 122 + i * (tW + tGap);
            const isNewest = i === result.length - 1 && phaseTag === "root";
            drawCard(svg, tx, resCy - 18, tW, 36, PALETTE.emerald, isNewest ? 2.0 : 1.3, PALETTE.emeraldBg, 7);
            const vStr = String(result[i]);
            svg.appendChild(svgEl("text", { x: tx + tW / 2, y: resCy, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": fitFontSize(vStr, tW - 6, 13, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vStr));
        }
        if (result.length > maxTiles) {
            svg.appendChild(svgEl("text", { x: 122 + maxTiles * (tW + tGap) + 4, y: resCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `+${result.length - maxTiles}`));
        }
    }

    if (done) {
        drawVectorIcon(svg, 858, resCy, "check", PALETTE.emerald, 1.0);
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
                    host.appendChild(renderPostorderSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 145,
    title: "145. Binary Tree Postorder Traversal — Recursive DFS",
    subtitle: "Recurses into `node->left` and `node->right` first, then appends `node->val` on unwind (Left → Right → Root).",
    stageOnly: true,
    presets: [
        { name: "Balanced Tree", input: { tree: "1, 2, 3, 4, 5, 6, 7" } },
        { name: "Example 1", input: { tree: "1, null, 2, 3" } },
        { name: "Asymmetric Tree", input: { tree: "8, 4, 12, 2, 6, null, 14" } },
        { name: "Right-Skewed", input: { tree: "1, null, 2, null, 3, null, 4" } },
    ],
    fields: [
        { key: "tree", label: "tree (level-order, e.g. 1, null, 2, 3)", type: "text", placeholder: "1, 2, 3, 4, 5, 6, 7" },
    ],
    code: [
        "void postorder(TreeNode *node, vector<int> &result) {",
        "    if (!node)",
        "        return;",
        "",
        "    postorder(node->left, result);",
        "    postorder(node->right, result);",
        "    result.push_back(node->val);",
        "}",
        "",
        "vector<int> postorderTraversal(TreeNode *root) {",
        "    vector<int> result;",
        "    postorder(root, result);",
        "    return result;",
        "}",
    ],
    randomInput() {
        const count = 4 + Math.floor(Math.random() * 6);
        const vals = [Math.floor(Math.random() * 20) + 1];
        const q = [0];
        let made = 1;
        let idx = 1;
        while (q.length > 0 && made < count && idx < 18) {
            q.shift();
            for (let c = 0; c < 2; c += 1) {
                if (made < count && (Math.random() < 0.72 || q.length === 0)) {
                    vals.push(Math.floor(Math.random() * 25) + 1);
                    q.push(idx);
                    made += 1;
                } else {
                    vals.push(null);
                }
                idx += 1;
            }
        }
        while (vals.length > 0 && vals[vals.length - 1] === null) vals.pop();
        return { tree: vals.map((v) => (v === null ? "null" : String(v))).join(", ") };
    },
    trace(input) {
        const root = parseTreeInput(input?.tree);
        const steps = [];
        const result = [];
        const visitOrder = new Map();
        const waitingSet = new Set();
        const stack = [];
        const MAX_STEPS = 175;
        let truncated = false;

        const snap = (title, note, extra) => {
            if (steps.length >= MAX_STEPS && !extra.done) {
                truncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    root,
                    visitOrder: new Map(visitOrder),
                    waitingSet: new Set(waitingSet),
                    stack: stack.map((f) => ({ ...f })),
                    result: [...result],
                    ...extra,
                })
            );
        };

        if (!root) {
            snap("Empty tree: return {}", "root is NULL, so postorder returns immediately.", {
                activeId: null, nullParentId: null, nullSide: null, phaseTag: "done", done: true,
                badgeText: "EMPTY", badgeTone: "neutral", badgeIcon: "check",
                actionCode: "if (!node) return;",
                actionDesc: "No nodes to visit; return empty vector.",
                actionColor: PALETTE.textMuted,
            });
            Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: truncated });
            return steps;
        }

        function postorder(node, parentId = null, side = null) {
            if (!node) {
                stack.push({ label: "NULL", step: "return", isNull: true });
                snap("Base case: !node", `Hit NULL ${side} child; return to parent.`, {
                    activeId: parentId, nullParentId: parentId, nullSide: side, phaseTag: side, done: false,
                    badgeText: "BASE CASE", badgeTone: "crimson", badgeIcon: null,
                    actionCode: "if (!node) return;",
                    actionDesc: `Missing ${side} child; unwind back to parent.`,
                    actionColor: PALETTE.crimsonBright,
                });
                stack.pop();
                return;
            }

            waitingSet.add(node.id);
            stack.push({ label: String(node.val), step: "call left", isNull: false });
            snap(`Enter node ${node.val}: defer push`, `Defer recording ${node.val} until both subtrees finish.`, {
                activeId: node.id, nullParentId: null, nullSide: null, phaseTag: "left", done: false,
                badgeText: `ENTER ${node.val}`, badgeTone: "indigo", badgeIcon: "down",
                actionCode: `postorder(${node.val}->left, result);`,
                actionDesc: `Explore left subtree before touching node ${node.val}.`,
                actionColor: PALETTE.indigo,
            });

            postorder(node.left, node.id, "left");

            stack[stack.length - 1].step = "call right";
            postorder(node.right, node.id, "right");

            waitingSet.delete(node.id);
            stack[stack.length - 1].step = "push val";
            result.push(node.val);
            visitOrder.set(node.id, result.length);

            snap(`Record node ${node.val} (Root)`, `Both subtrees returned; push ${node.val} as visit #${result.length}.`, {
                activeId: node.id, nullParentId: null, nullSide: null, phaseTag: "root", done: false,
                badgeText: `PUSH ${node.val}`, badgeTone: "emerald", badgeIcon: "check",
                actionCode: `result.push_back(${node.val});`,
                actionDesc: `Left and right subtrees finished; emit ${node.val} (#${result.length}).`,
                actionColor: PALETTE.emerald,
            });

            stack.pop();
        }

        postorder(root);

        snap("Postorder traversal complete", `Collected [${result.join(", ")}] in Left -> Right -> Root order.`, {
            activeId: null, nullParentId: null, nullSide: null, phaseTag: "done", done: true,
            badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            actionCode: `return { ${result.join(", ")} };`,
            actionDesc: `Visited all ${result.length} nodes in O(n) time.`,
            actionColor: PALETTE.emerald,
        });

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
