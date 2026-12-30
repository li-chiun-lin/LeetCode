/**
 * Interactive obsidian atelier SVG stage for LeetCode #114: Flatten Binary Tree to Linked List.
 * Grounded strictly in `0/114. Flatten Binary Tree to Linked List.md`:
 *   - void flatten(TreeNode* root)
 *   - if (!root) return;
 *   - if (root->left) {
 *       TreeNode* leftTail = root->left;
 *       while (leftTail && leftTail->right) leftTail = leftTail->right;
 *       leftTail->right = root->right;
 *       root->right = root->left;
 *       root->left = NULL;
 *     }
 *   - flatten(root->right);
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 175;
const MAX_TOKENS = 25;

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

function cloneTree(node) {
    if (!node) return null;
    return {
        id: node.id,
        val: node.val,
        left: cloneTree(node.left),
        right: cloneTree(node.right),
    };
}

function getPreorder(node, out = []) {
    if (!node) return out;
    out.push(node.val);
    getPreorder(node.left, out);
    getPreorder(node.right, out);
    return out;
}

function getRightChain(root) {
    const out = [];
    let cur = root;
    const seen = new Set();
    while (cur && !seen.has(cur.id)) {
        seen.add(cur.id);
        out.push({ id: cur.id, val: cur.val, hasLeft: Boolean(cur.left) });
        cur = cur.right;
    }
    return out;
}

function isPureRightChain(root) {
    let cur = root;
    while (cur) {
        if (cur.left) return false;
        cur = cur.right;
    }
    return true;
}

function measureTreeDepth(node) {
    if (!node) return 0;
    return 1 + Math.max(measureTreeDepth(node.left), measureTreeDepth(node.right));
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
        if (node.left) edges.push({ from: node, to: node.left, side: "left" });
        if (node.right) edges.push({ from: node, to: node.right, side: "right" });
        dfsAssign(node.right, depth + 1);
    }

    dfsAssign(root, 0);
    const nCols = Math.max(1, inOrderX);
    const nRows = maxDepth + 1;
    const padX = 56;
    const padTop = 36;
    const padBottom = 36;
    const usableW = Math.max(120, boxW - padX * 2);
    const usableH = Math.max(90, boxH - padTop - padBottom);
    const radius = Math.max(14, Math.min(22, Math.floor(Math.min(usableW / Math.max(3, nCols * 2.1), usableH / Math.max(2.2, nRows * 2.1)))));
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

function randomInput() {
    const targetCount = 4 + Math.floor(Math.random() * 6);
    const vals = [1];
    const open = [{ depth: 0 }];
    let created = 1;
    let qPos = 0;

    while (created < targetCount && qPos < open.length) {
        const cur = open[qPos++];
        const allow = cur.depth < 3;
        for (let side = 0; side < 2; side += 1) {
            if (created < targetCount && allow && (created === 1 || Math.random() < 0.65)) {
                created += 1;
                vals.push(created);
                open.push({ depth: cur.depth + 1 });
            } else {
                vals.push(null);
            }
        }
    }
    while (vals.length > 0 && vals[vals.length - 1] === null) vals.pop();
    return { tree: vals.map((v) => (v === null ? "null" : String(v))).join(",") };
}

function renderFlattenSvg(snap) {
    const pureChain = snap.treeSnapshot && isPureRightChain(snap.treeSnapshot);
    const treeHeight = snap.treeSnapshot ? measureTreeDepth(snap.treeSnapshot) : 0;
    const treeCardY = 58;
    const treeCardH = !snap.treeSnapshot ? 172 : pureChain ? 196 : Math.max(226, Math.min(340, 96 + treeHeight * 48));
    const midY = treeCardY + treeCardH + 14;
    const midH = 166;
    const retY = midY + midH + 14;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Flatten Binary Tree to Linked List: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "114. Flatten Binary Tree to Linked List",
        subtitle: "|  In-place right-chain splice",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Live Tree Structure (or crisp horizontal chain when flattened)
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: treeCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, pureChain ? "Flattened Right Chain" : "Current Tree Structure")
    );
    drawPill(svg, 614, treeCardY + 19, 86, 20, "root", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.6 });
    drawPill(svg, 712, treeCardY + 19, 92, 20, "leftTail", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9.6 });
    drawPill(svg, 816, treeCardY + 19, 94, 20, "flattened", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontSize: 9.5 });

    if (!snap.treeSnapshot) {
        drawCard(svg, 300, treeCardY + 58, 320, 72, PALETTE.borderStrong, 1.4, PALETTE.cardInner, 10);
        svg.appendChild(svgEl("text", { x: 460, y: treeCardY + 94, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "!root  ->  already flat"));
    } else if (pureChain) {
        const chain = getRightChain(snap.treeSnapshot);
        const n = chain.length;
        const maxPerRow = 8;
        const rows = n <= maxPerRow ? [chain] : [chain.slice(0, Math.ceil(n / 2)), chain.slice(Math.ceil(n / 2))];
        const radius = n <= 8 ? 22 : 18;
        const gap = n <= 6 ? 48 : 34;

        rows.forEach((row, rIdx) => {
            const totalW = row.length * (radius * 2) + (row.length - 1) * gap;
            const startX = 460 - totalW / 2 + radius;
            const cy = rows.length === 1 ? treeCardY + 106 : treeCardY + 76 + rIdx * 68;

            row.forEach((node, idx) => {
                const cx = startX + idx * (radius * 2 + gap);
                const isRoot = snap.rootId === node.id;
                const isDone = snap.done || snap.flattenedIds.includes(node.id);
                const fill = isDone ? PALETTE.emeraldBg : isRoot ? PALETTE.brassBg : PALETTE.cardInner;
                const border = isDone ? PALETTE.emerald : isRoot ? PALETTE.brass : PALETTE.borderStrong;
                const fg = isDone ? PALETTE.emerald : isRoot ? PALETTE.brassBright : PALETTE.text;

                if (idx < row.length - 1) {
                    drawArrowSegment(svg, [cx + radius + 2, cy], [cx + radius + gap - 2, cy], isDone ? PALETTE.emerald : PALETTE.teal, { width: 2.2, headLen: 7.5, headHalfW: 4 });
                }
                if (isDone) {
                    svg.appendChild(svgEl("circle", { cx, cy, r: radius + 4, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
                }
                svg.appendChild(svgEl("circle", { cx, cy, r: radius, fill, stroke: border, "stroke-width": 2.1 }));
                svg.appendChild(svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(node.val)));
                if (isRoot && !snap.done) {
                    drawPill(svg, cx, cy - radius - 12, 46, 17, "root", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.2 });
                }
                svg.appendChild(svgEl("text", { x: cx, y: cy + radius + 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.4, "text-anchor": "middle", "dominant-baseline": "central" }, "L=null"));
            });
            if (rIdx === 0 && rows.length === 2) {
                svg.appendChild(svgEl("text", { x: 868, y: cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, "-> next row"));
            }
        });
    } else {
        const { pos, radius, nodes, edges } = layoutBinaryTree(snap.treeSnapshot, 44, treeCardY + 34, 832, treeCardH - 42);
        const flatSet = new Set(snap.flattenedIds || []);
        const walkEdges = new Set(snap.walkEdgeKeys || []);

        for (const edge of edges) {
            const p0 = pos.get(edge.from.id);
            const p1 = pos.get(edge.to.id);
            const key = `${edge.from.id}->${edge.to.id}`;
            const isCutLeft = snap.splicePreview && edge.from.id === snap.rootId && edge.side === "left";
            const isWalk = walkEdges.has(key);
            const isFlatEdge = flatSet.has(edge.from.id) && edge.side === "right";

            if (isCutLeft) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.crimson, "stroke-width": 2.2, "stroke-dasharray": "5 4" }));
                drawVectorIcon(svg, (p0.cx + p1.cx) / 2, (p0.cy + p1.cy) / 2, "cross", PALETTE.crimsonBright, 0.9);
            } else if (isWalk) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.teal, "stroke-width": 2.5, "stroke-linecap": "round" }));
            } else if (isFlatEdge) {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.emeraldGlow, "stroke-width": 6, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.emerald, "stroke-width": 2.5, "stroke-linecap": "round" }));
            } else {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: edge.side === "left" ? PALETTE.indigo : PALETTE.borderStrong, "stroke-width": 1.6, "stroke-linecap": "round" }));
            }
        }

        for (const node of nodes) {
            const p = pos.get(node.id);
            const isRoot = snap.rootId === node.id;
            const isTail = snap.tailId === node.id;
            const isFlat = flatSet.has(node.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.6;

            if (isRoot) {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius + 4.5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.3;
            } else if (isTail) {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius + 4.5, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 4 }));
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 2.3;
            } else if (isFlat) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.9;
            }

            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: radius, fill, stroke: border, "stroke-width": bw }));
            const vs = String(node.val);
            svg.appendChild(svgEl("text", { x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vs, radius * 1.55, 13.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vs));

            if (isRoot) {
                drawPill(svg, p.cx, p.cy - radius - 11, 46, 17, "root", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.2 });
            } else if (isTail) {
                drawPill(svg, p.cx, p.cy + radius + 12, 58, 17, "leftTail", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9 });
            }
        }

        // Top-layer splice beams before pointer rewiring
        if (snap.splicePreview) {
            const rp = pos.get(snap.rootId);
            const tp = pos.get(snap.tailId);
            const oldRp = snap.oldRightId !== null ? pos.get(snap.oldRightId) : null;
            const oldLp = snap.oldLeftId !== null ? pos.get(snap.oldLeftId) : null;
            const g = svgEl("g", { class: "pv-atelier-beam" });

            if (tp && oldRp) {
                const p0 = [tp.cx + radius * 0.7, tp.cy - radius * 0.4];
                const p2 = [oldRp.cx - radius * 0.7, oldRp.cy + radius * 0.5];
                const p1 = [(p0[0] + p2[0]) / 2, Math.max(p0[1], p2[1]) + 28];
                const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
                g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 6, "stroke-linecap": "round" }));
                g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealBright, "stroke-width": 2.4, "stroke-dasharray": "6 4", "stroke-linecap": "round" }));
                drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.tealBright, 8.5, 4.6);
            }
            if (rp && oldLp) {
                const p0 = [rp.cx, rp.cy + radius];
                const p2 = [oldLp.cx, oldLp.cy - radius];
                const p1 = [p0[0] + 24, (p0[1] + p2[1]) / 2];
                const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
                g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brass, "stroke-width": 2.4, "stroke-linecap": "round" }));
                drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.brassBright, 8.2, 4.4);
            }
            svg.appendChild(g);
        }
    }

    // 2. Middle Card: Pointer Rewiring Steps + Right Spine Preview
    drawCard(svg, 32, midY, 856, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "POINTER REWIRING & PRE-ORDER TARGET"));

    const ops = [
        { k: "tail", txt: snap.opTailText || "leftTail->right = root->right;" },
        { k: "move", txt: snap.opMoveText || "root->right = root->left;" },
        { k: "null", txt: snap.opNullText || "root->left = NULL;" },
    ];
    ops.forEach((op, idx) => {
        const oy = midY + 38 + idx * 30;
        const active = snap.highlightOp === op.k || snap.highlightOp === "all";
        const tone = op.k === "tail" ? TONES.teal : op.k === "move" ? TONES.brass : TONES.crimson;
        drawCard(svg, 52, oy, 420, 24, active ? tone.border : PALETTE.border, active ? 1.5 : 1, active ? tone.fill : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: 64, y: oy + 12, fill: active ? tone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(op.txt, 396, 11, 8.8, true), "font-weight": active ? 700 : 400, "dominant-baseline": "central" }, op.txt));
    });

    // Right half: Target preorder sequence vs current right-spine
    drawCard(svg, 492, midY + 38, 376, 84, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 508, y: midY + 58, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "TARGET PRE-ORDER"));
    svg.appendChild(svgEl("text", { x: 508, y: midY + 76, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": fitFontSize(snap.preorder.join(" -> ") || "empty", 344, 11.4, 8.8, true), "font-weight": 600, "dominant-baseline": "central" }, snap.preorder.join(" -> ") || "empty"));

    svg.appendChild(svgEl("text", { x: 508, y: midY + 98, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "CURRENT RIGHT SPINE FROM ORIGINAL ROOT"));
    const spineStr = snap.rightSpine.length > 0 ? snap.rightSpine.join(" -> ") : "empty";
    svg.appendChild(svgEl("text", { x: 508, y: midY + 114, fill: snap.done ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(spineStr, 344, 11.2, 8.8, true), "dominant-baseline": "central" }, spineStr));

    svg.appendChild(svgEl("text", { x: 52, y: midY + 146, fill: snap.noteColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.statusLine, 816, 11.2, 8.8, true), "dominant-baseline": "central" }, snap.statusLine));

    // 3. Bottom Status Bar
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STATE"));

    if (snap.done) {
        drawPill(svg, 224, retCy, 220, 34, "All left == NULL", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 12.5, fontWeight: 700, icon: "check", iconScale: 0.9 });
    } else {
        drawPill(svg, 224, retCy, 220, 34, `flattened: ${snap.flattenedIds.length} / ${snap.nodeCount}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 12 });
    }

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(h) stack space"));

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
                    host.appendChild(renderFlattenSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 114,
    title: "114. Flatten Binary Tree to Linked List — In-Place Splice",
    subtitle: "Splices each node's right subtree onto the rightmost node (`leftTail`) of its left subtree, then shifts left to right.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (1,2,5...)", input: { tree: "1,2,5,3,4,null,6" } },
        { name: "Left-Heavy (1..4)", input: { tree: "1,2,null,3,null,4" } },
        { name: "Balanced 7 Nodes", input: { tree: "4,2,6,1,3,5,7" } },
        { name: "Already Flat", input: { tree: "1,null,2,null,3" } },
    ],
    fields: [
        { key: "tree", label: "root (level-order)", type: "text", placeholder: "1,2,5,3,4,null,6" },
    ],
    code: [
        "void flatten(TreeNode* root) {",
        "    if (!root) return;",
        "    if (root->left) {",
        "        TreeNode* leftTail = root->left;",
        "        while (leftTail && leftTail->right)",
        "            leftTail = leftTail->right;",
        "        leftTail->right = root->right;",
        "        root->right = root->left;",
        "        root->left = NULL;",
        "    }",
        "    flatten(root->right);",
        "}",
    ],
    randomInput,
    trace(input) {
        const { root: head, count } = parseLevelOrderTree(input?.tree);
        const preorder = getPreorder(head);
        const steps = [];
        let playbackTruncated = false;
        const flattenedIds = [];

        const pushStep = (title, note, activeLine, partial) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, activeLine, {
                    treeSnapshot: cloneTree(head),
                    nodeCount: count,
                    preorder,
                    rightSpine: getRightChain(head).map((x) => x.val),
                    flattenedIds: [...flattenedIds],
                    rootId: null,
                    tailId: null,
                    oldRightId: null,
                    oldLeftId: null,
                    walkEdgeKeys: [],
                    splicePreview: false,
                    highlightOp: null,
                    opTailText: null,
                    opMoveText: null,
                    opNullText: null,
                    done: false,
                    ...partial,
                })
            );
        };

        if (!head) {
            pushStep("Empty tree: return", "`!root` returns immediately; nothing to flatten.", 1, {
                badgeText: "EMPTY",
                badgeTone: "neutral",
                badgeIcon: null,
                statusLine: "Empty tree is already flattened",
                noteColor: PALETTE.textMuted,
                done: true,
            });
            Object.assign(steps.at(-1), { result: [], computationComplete: true, playbackTruncated: false });
            return steps;
        }

        pushStep("Initial tree state", `Target pre-order linked list: ${preorder.join(" -> ")}.`, 0, {
            badgeText: "START",
            badgeTone: "neutral",
            badgeIcon: null,
            rootId: head.id,
            statusLine: `Start at flatten(${head.val})`,
            noteColor: PALETTE.textMuted,
        });

        let cur = head;
        while (cur) {
            if (cur.left) {
                let leftTail = cur.left;
                const walkEdges = [`${cur.id}->${leftTail.id}`];

                pushStep(`Node ${cur.val}: has left child ${cur.left.val}`, `Initialize leftTail = root->left (${leftTail.val}) and walk right to find the pre-order tail.`, 3, {
                    badgeText: "FIND TAIL",
                    badgeTone: "teal",
                    badgeIcon: "down",
                    rootId: cur.id,
                    tailId: leftTail.id,
                    walkEdgeKeys: [...walkEdges],
                    statusLine: `leftTail = ${leftTail.val} (checking leftTail->right)`,
                    noteColor: PALETTE.tealBright,
                });

                while (leftTail && leftTail.right) {
                    const prev = leftTail;
                    leftTail = leftTail.right;
                    walkEdges.push(`${prev.id}->${leftTail.id}`);
                    pushStep(`Walk leftTail -> ${leftTail.val}`, `Move right from ${prev.val} to ${leftTail.val}.`, 5, {
                        badgeText: "WALK RIGHT",
                        badgeTone: "teal",
                        badgeIcon: "right",
                        rootId: cur.id,
                        tailId: leftTail.id,
                        walkEdgeKeys: [...walkEdges],
                        statusLine: `leftTail advanced to ${leftTail.val}`,
                        noteColor: PALETTE.tealBright,
                    });
                }

                const rightLabel = cur.right ? String(cur.right.val) : "NULL";
                const leftLabel = String(cur.left.val);
                const oldRightId = cur.right ? cur.right.id : null;
                const oldLeftId = cur.left.id;

                pushStep(`Splice subtrees at root = ${cur.val}`, `Attach ${rightLabel} to leftTail (${leftTail.val})->right, move ${leftLabel} to root->right, clear root->left.`, 6, {
                    badgeText: "SPLICE",
                    badgeTone: "brass",
                    badgeIcon: "right",
                    rootId: cur.id,
                    tailId: leftTail.id,
                    oldRightId,
                    oldLeftId,
                    walkEdgeKeys: [...walkEdges],
                    splicePreview: true,
                    highlightOp: "all",
                    opTailText: `node(${leftTail.val})->right = ${rightLabel};`,
                    opMoveText: `node(${cur.val})->right = node(${leftLabel});`,
                    opNullText: `node(${cur.val})->left = NULL;`,
                    statusLine: `Ready to rewire pointers at node ${cur.val}`,
                    noteColor: PALETTE.brassBright,
                });

                leftTail.right = cur.right;
                cur.right = cur.left;
                cur.left = null;
                flattenedIds.push(cur.id);

                pushStep(`Rewired node ${cur.val}`, `node(${cur.val})->left is now NULL; right chain continues at ${cur.right ? cur.right.val : "NULL"}.`, 8, {
                    badgeText: "REWIRED",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    rootId: cur.id,
                    tailId: leftTail.id,
                    opTailText: `node(${leftTail.val})->right = ${rightLabel};  // done`,
                    opMoveText: `node(${cur.val})->right = node(${leftLabel});  // done`,
                    opNullText: `node(${cur.val})->left = NULL;  // done`,
                    statusLine: `Advance to flatten(${cur.right ? cur.right.val : "NULL"})`,
                    noteColor: PALETTE.emerald,
                });
            } else {
                flattenedIds.push(cur.id);
                pushStep(`Node ${cur.val}: no left child`, `root->left is already NULL; advance to flatten(${cur.right ? cur.right.val : "NULL"}).`, 10, {
                    badgeText: "ADVANCE",
                    badgeTone: "indigo",
                    badgeIcon: "right",
                    rootId: cur.id,
                    statusLine: `node(${cur.val})->left == NULL; move right`,
                    noteColor: PALETTE.indigo,
                });
            }

            cur = cur.right;
        }

        pushStep("Complete: flattened in pre-order", `All ${count} nodes form a right-child-only linked list matching [${preorder.join(", ")}].`, 1, {
            badgeText: "COMPLETE",
            badgeTone: "emerald",
            badgeIcon: "check",
            statusLine: `Pre-order verified: ${preorder.join(" -> ")}`,
            noteColor: PALETTE.emerald,
            done: true,
        });

        const result = [];
        const queue = [head];
        for (const node of queue) {
            result.push(node?.val ?? null);
            if (node) queue.push(node.left, node.right);
        }
        while (result.at(-1) === null) result.pop();
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
