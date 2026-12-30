/**
 * Interactive obsidian atelier SVG stage for LeetCode #236:
 * Lowest Common Ancestor of a Binary Tree.
 * Grounded strictly in `0/236. Lowest Common Ancestor of a Binary Tree.md`.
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
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;
const TREE_CARD_X = 32;
const TREE_CARD_Y = 58;
const TREE_CARD_W = 856;
const TREE_CARD_H = 318;

const MID_Y = 388;
const MID_H = 114;
const RET_Y = 514;
const RET_H = 56;
const STAGE_H = RET_Y + RET_H + 18;

function parseLevelOrderTree(raw) {
    const str = String(raw ?? "").trim();
    if (!str) {
        throw new Error("tree must contain at least 2 unique integer nodes.");
    }
    const tokens = str.split(",").map((t) => t.trim());
    if (tokens.length > 31) {
        throw new Error("Please enter at most 31 level-order tokens for clear layout.");
    }
    const vals = tokens.map((t) => {
        if (t.toLowerCase() === "null" || t === "") return null;
        const num = Number(t);
        if (!Number.isInteger(num)) {
            throw new Error(`Invalid tree value "${t}". Use integers or "null".`);
        }
        return num;
    });
    if (vals[0] === null) {
        throw new Error("Root node cannot be null.");
    }

    let nextId = 0;
    const seenVals = new Set();
    const byVal = new Map();
    const nodes = [];
    const makeNode = (val) => {
        if (seenVals.has(val)) {
            throw new Error(`All node values must be unique (duplicate: ${val}).`);
        }
        seenVals.add(val);
        const node = { id: nextId++, val, left: null, right: null, parent: null, depth: 0 };
        byVal.set(val, node);
        nodes.push(node);
        return node;
    };

    const root = makeNode(vals[0]);
    const queue = [root];
    let idx = 1;
    while (queue.length > 0 && idx < vals.length) {
        const cur = queue.shift();
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                const leftNode = makeNode(vals[idx]);
                leftNode.parent = cur;
                leftNode.depth = cur.depth + 1;
                cur.left = leftNode;
                queue.push(leftNode);
            }
            idx += 1;
        }
        if (idx < vals.length) {
            if (vals[idx] !== null) {
                const rightNode = makeNode(vals[idx]);
                rightNode.parent = cur;
                rightNode.depth = cur.depth + 1;
                cur.right = rightNode;
                queue.push(rightNode);
            }
            idx += 1;
        }
    }

    if (nodes.length < 2) {
        throw new Error("tree must contain at least 2 nodes.");
    }
    return { root, byVal, nodes };
}

function layoutTree(root, nodes) {
    // Assign inorder x slots so subtrees never overlap regardless of shape.
    let order = 0;
    let maxDepth = 0;
    const rawPos = new Map();

    function inorder(node) {
        if (!node) return;
        inorder(node.left);
        rawPos.set(node.id, { gx: order, gy: node.depth });
        order += 1;
        if (node.depth > maxDepth) maxDepth = node.depth;
        inorder(node.right);
    }
    inorder(root);

    const padX = 56;
    const padTop = 58;
    const padBottom = 38;
    const availW = TREE_CARD_W - padX * 2;
    const availH = TREE_CARD_H - padTop - padBottom;
    const cols = Math.max(1, order - 1);
    const rows = Math.max(1, maxDepth);

    const minSpacingX = order > 1 ? availW / cols : availW;
    const radius = Math.max(14, Math.min(24, Math.floor(Math.min(minSpacingX * 0.42, availH / (rows + 1) * 0.36))));

    const pos = new Map();
    for (const n of nodes) {
        const g = rawPos.get(n.id);
        const cx = order === 1 ? TREE_CARD_X + TREE_CARD_W / 2 : TREE_CARD_X + padX + (g.gx / cols) * availW;
        const cy = maxDepth === 0 ? TREE_CARD_Y + padTop + availH / 2 : TREE_CARD_Y + padTop + (g.gy / rows) * availH;
        pos.set(n.id, { cx, cy });
    }
    return { pos, radius };
}

function drawTreeSvg(snap) {
    const { nodes, root, pVal, qVal, activeId, stackIds, returnMap, edgeHits, lcaId, beamArcs } = snap;
    const { pos, radius } = layoutTree(root, nodes);
    const svg = createAtelierCanvas(STAGE_W, STAGE_H, `Lowest Common Ancestor state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "236. Lowest Common Ancestor",
        subtitle: `|  p = ${pVal},  q = ${qVal}  |  Post-order DFS`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main Tree Card
    drawCard(svg, TREE_CARD_X, TREE_CARD_Y, TREE_CARD_W, TREE_CARD_H, lcaId !== null ? PALETTE.emerald : PALETTE.border, lcaId !== null ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: TREE_CARD_X + 20, y: TREE_CARD_Y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "BINARY TREE"
        )
    );
    drawPill(svg, TREE_CARD_X + 148, TREE_CARD_Y + 20, 66, 20, `p = ${pVal}`, {
        fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 10.5,
    });
    drawPill(svg, TREE_CARD_X + 224, TREE_CARD_Y + 20, 66, 20, `q = ${qVal}`, {
        fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10.5,
    });
    svg.appendChild(
        svgEl(
            "text",
            { x: TREE_CARD_X + TREE_CARD_W - 20, y: TREE_CARD_Y + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" },
            `nodes = ${nodes.length}`
        )
    );

    // Edges first
    for (const node of nodes) {
        const p0 = pos.get(node.id);
        for (const child of [node.left, node.right]) {
            if (!child) continue;
            const p1 = pos.get(child.id);
            const edgeKey = `${node.id}->${child.id}`;
            const onStack = stackIds.has(node.id) && stackIds.has(child.id);
            const hitKind = edgeHits.get(edgeKey);

            let stroke = PALETTE.borderStrong;
            let sw = 1.6;
            let dashed = null;
            if (hitKind === "lca") {
                svg.appendChild(svgEl("line", { x1: p0.cx, y1: p0.cy, x2: p1.cx, y2: p1.cy, stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
                stroke = PALETTE.emerald;
                sw = 3;
            } else if (hitKind === "match") {
                stroke = PALETTE.teal;
                sw = 2.6;
            } else if (onStack) {
                stroke = PALETTE.brass;
                sw = 2.6;
            } else if (hitKind === "null") {
                stroke = PALETTE.border;
                sw = 1.3;
                dashed = "4 4";
            }

            svg.appendChild(
                svgEl("line", {
                    x1: p0.cx,
                    y1: p0.cy,
                    x2: p1.cx,
                    y2: p1.cy,
                    stroke,
                    "stroke-width": sw,
                    "stroke-linecap": "round",
                    "stroke-dasharray": dashed,
                })
            );
        }
    }

    // Beam arcs returning target matches up to parent
    if (beamArcs && beamArcs.length > 0) {
        const beamGroup = svgEl("g", { class: "pv-atelier-beam" });
        for (const arc of beamArcs) {
            const from = pos.get(arc.fromId);
            const to = pos.get(arc.toId);
            if (!from || !to) continue;
            const midX = (from.cx + to.cx) / 2;
            const offset = arc.side === "left" ? -18 : 18;
            const p0 = [from.cx, from.cy - radius * 0.45];
            const p2 = [to.cx + (arc.side === "left" ? -radius * 0.65 : radius * 0.65), to.cy + radius * 0.45];
            const p1 = [midX + offset, (p0[1] + p2[1]) / 2 - 10];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            const tone = TONES[arc.tone] || TONES.emerald;
            beamGroup.appendChild(svgEl("path", { d, fill: "none", stroke: tone.glow, "stroke-width": 6, "stroke-linecap": "round" }));
            beamGroup.appendChild(svgEl("path", { d, fill: "none", stroke: tone.border, "stroke-width": 2.2, "stroke-linecap": "round" }));
            drawArrowhead(beamGroup, quadBezierPoint(p0, p1, p2, 0.8), p2, tone.border, 7.5, 4.2);
        }
        svg.appendChild(beamGroup);
    }

    // Nodes
    for (const node of nodes) {
        const { cx, cy } = pos.get(node.id);
        const isActive = activeId === node.id;
        const isLca = lcaId === node.id;
        const isP = node.val === pVal;
        const isQ = node.val === qVal;
        const retVal = returnMap.has(node.id) ? returnMap.get(node.id) : undefined;
        const onStack = stackIds.has(node.id);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.6;

        if (isLca) {
            svg.appendChild(svgEl("circle", { cx, cy, r: radius + 7, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.6;
        } else if (isActive) {
            const t = TONES[snap.activeTone] || TONES.brass;
            svg.appendChild(svgEl("circle", { cx, cy, r: radius + 6, fill: "none", stroke: t.glow, "stroke-width": 4.2 }));
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 2.4;
        } else if (retVal !== undefined && retVal !== null) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2;
        } else if (onStack) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2;
        } else if (retVal === null) {
            fill = PALETTE.cardInner;
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.2;
        }

        svg.appendChild(svgEl("circle", { cx, cy, r: radius, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(node.val);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, radius * 1.55, radius >= 20 ? 14 : 11.5, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        // Target pill marker above p / q nodes
        if (isP || isQ) {
            const tag = isP && isQ ? "p,q" : isP ? "p" : "q";
            const tagColor = isP ? PALETTE.teal : PALETTE.indigo;
            const tagBg = isP ? PALETTE.tealBg : PALETTE.indigoBg;
            drawPill(svg, cx + radius - 2, cy - radius + 2, 22, 16, tag, {
                fill: tagBg, border: tagColor, fg: tagColor, fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700,
            });
        }

        // Returned value badge below completed nodes
        if (retVal !== undefined) {
            const rLabel = retVal === null ? "NULL" : `ret ${retVal}`;
            const rTone = isLca ? TONES.emerald : retVal === null ? TONES.neutral : TONES.teal;
            const pillW = Math.max(36, Math.min(62, Math.ceil(estTextWidth(rLabel, 9, true) + 12)));
            drawPill(svg, cx, cy + radius + 11, pillW, 15, rLabel, {
                fill: rTone.fill, border: rTone.border, fg: rTone.fg, fontFamily: FONT_MONO, fontSize: 8.8, fontWeight: 700,
            });
        }
    }

    // Middle Left Card: Active Recursion Frame
    drawCard(svg, 32, MID_Y, 444, MID_H, lcaId !== null ? PALETTE.emerald : PALETTE.border, lcaId !== null ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: MID_Y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE FRAME")
    );
    drawPill(svg, 408, MID_Y + 20, 108, 22, snap.phaseLabel, {
        fill: (TONES[snap.activeTone] || TONES.brass).fill,
        border: (TONES[snap.activeTone] || TONES.brass).border,
        fg: (TONES[snap.activeTone] || TONES.brass).fg,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    const boxY = MID_Y + 40;
    const boxes = [
        { label: "root", val: snap.rootLabel, x: 50, w: 124, tone: snap.rootLabel === "NULL" ? "neutral" : "brass" },
        { label: "leftResult", val: snap.leftLabel, x: 186, w: 132, tone: snap.leftLabel === "pending" || snap.leftLabel === "-" ? "neutral" : snap.leftLabel === "NULL" ? "crimson" : "teal" },
        { label: "rightResult", val: snap.rightLabel, x: 330, w: 130, tone: snap.rightLabel === "pending" || snap.rightLabel === "-" ? "neutral" : snap.rightLabel === "NULL" ? "crimson" : "indigo" },
    ];
    for (const b of boxes) {
        const t = TONES[b.tone] || TONES.neutral;
        drawCard(svg, b.x, boxY, b.w, 48, t.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: b.x + b.w / 2, y: boxY + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, b.label));
        svg.appendChild(svgEl("text", { x: b.x + b.w / 2, y: boxY + 34, fill: t.fg, "font-family": FONT_MONO, "font-size": fitFontSize(b.val, b.w - 14, 13.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, b.val));
    }

    svg.appendChild(
        svgEl("text", { x: 52, y: MID_Y + 100, fill: snap.decisionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.decisionText, 404, 11, 8.8, true), "dominant-baseline": "central" }, snap.decisionText)
    );

    // Middle Right Card: Call Stack Trail
    drawCard(svg, 492, MID_Y, 396, MID_H, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 512, y: MID_Y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK")
    );
    drawPill(svg, 834, MID_Y + 20, 74, 20, `depth ${snap.stackPath.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    const stackShow = snap.stackPath.slice(-5);
    if (stackShow.length === 0) {
        drawCard(svg, 510, MID_Y + 42, 360, 44, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 690, y: MID_Y + 64, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "stack empty"));
    } else {
        const pillW = Math.min(64, Math.floor((360 - (stackShow.length - 1) * 12) / stackShow.length));
        const totalSW = stackShow.length * pillW + (stackShow.length - 1) * 12;
        const startSX = 690 - totalSW / 2;
        stackShow.forEach((lbl, idx) => {
            const cx = startSX + idx * (pillW + 12) + pillW / 2;
            const isTop = idx === stackShow.length - 1;
            drawPill(svg, cx, MID_Y + 64, pillW, 30, lbl, {
                fill: isTop ? PALETTE.brassBg : PALETTE.cardInner,
                border: isTop ? PALETTE.brass : PALETTE.borderStrong,
                fg: isTop ? PALETTE.brassBright : PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 12,
            });
            if (idx < stackShow.length - 1) {
                drawArrowhead(svg, [cx + pillW / 2 + 1, MID_Y + 64], [cx + pillW / 2 + 11, MID_Y + 64], PALETTE.textSubtle, 6, 3.6);
            }
        });
    }
    svg.appendChild(
        svgEl("text", { x: 512, y: MID_Y + 100, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "O(n) time  |  O(h) stack space")
    );

    // Bottom Return Card
    const retCy = RET_Y + RET_H / 2;
    const isDone = snap.finalResult !== null;
    drawCard(svg, 32, RET_Y, 856, RET_H, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, `lowestCommonAncestor(root, ${pVal}, ${qVal})`)
    );

    if (isDone) {
        drawPill(svg, 496, retCy, 152, 34, `Node(${snap.finalResult})`, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 15, icon: "check",
        });
    } else {
        drawPill(svg, 496, retCy, 132, 32, "searching...", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 12,
        });
    }
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 265, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight)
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
                    host.appendChild(drawTreeSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 236,
    title: "236. Lowest Common Ancestor of a Binary Tree",
    subtitle:
        "Post-order DFS returns `p` or `q` immediately on hit and identifies the first node where both subtrees return non-`NULL`.",
    stageOnly: true,
    presets: [
        { name: "Classic Split (5, 1)", input: { tree: "3,5,1,6,2,0,8,null,null,7,4", p: 5, q: 1 } },
        { name: "Ancestor-Descendant (5, 4)", input: { tree: "3,5,1,6,2,0,8,null,null,7,4", p: 5, q: 4 } },
        { name: "Deep Siblings (7, 4)", input: { tree: "3,5,1,6,2,0,8,null,null,7,4", p: 7, q: 4 } },
        { name: "Two Nodes (1, 2)", input: { tree: "1,2", p: 1, q: 2 } },
    ],
    fields: [
        { key: "tree", label: "tree (level-order unique ints)", type: "text", placeholder: "3,5,1,6,2,0,8,null,null,7,4" },
        { key: "p", label: "p (node value)", type: "number", placeholder: "5" },
        { key: "q", label: "q (node value)", type: "number", placeholder: "1" },
    ],
    code: [
        "TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {",
        "    if (!root || root == p || root == q)",
        "        return root;",
        "",
        "    TreeNode* leftResult = lowestCommonAncestor(root->left, p, q);",
        "    TreeNode* rightResult = lowestCommonAncestor(root->right, p, q);",
        "",
        "    if (!leftResult && !rightResult)",
        "        return NULL;",
        "",
        "    if (leftResult && rightResult)",
        "        return root;",
        "",
        "    if (leftResult)",
        "        return leftResult;",
        "",
        "    return rightResult;",
        "}",
    ],
    randomInput() {
        const count = 5 + Math.floor(Math.random() * 6);
        const pool = [];
        for (let v = 1; v <= 20; v += 1) pool.push(v);
        for (let i = pool.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        const vals = pool.slice(0, count);
        const tokens = [String(vals[0])];
        let placed = 1;
        const queueSlots = [0];
        while (placed < count && queueSlots.length > 0) {
            queueSlots.shift();
            for (let side = 0; side < 2; side += 1) {
                if (placed < count && (queueSlots.length === 0 || Math.random() < 0.78)) {
                    tokens.push(String(vals[placed]));
                    queueSlots.push(tokens.length - 1);
                    placed += 1;
                } else {
                    tokens.push("null");
                }
            }
        }
        while (tokens[tokens.length - 1] === "null") tokens.pop();
        const pi = Math.floor(Math.random() * vals.length);
        let qi = Math.floor(Math.random() * vals.length);
        while (qi === pi) qi = Math.floor(Math.random() * vals.length);
        return { tree: tokens.join(","), p: vals[pi], q: vals[qi] };
    },
    trace(input) {
        const { root, byVal, nodes } = parseLevelOrderTree(input?.tree);
        const pVal = Number(input?.p);
        const qVal = Number(input?.q);
        if (!Number.isInteger(pVal) || !byVal.has(pVal)) {
            throw new Error(`Target p = ${input?.p} is not present in the tree.`);
        }
        if (!Number.isInteger(qVal) || !byVal.has(qVal)) {
            throw new Error(`Target q = ${input?.q} is not present in the tree.`);
        }
        if (pVal === qVal) {
            throw new Error("p and q must be two distinct nodes in the tree.");
        }

        const pNode = byVal.get(pVal);
        const qNode = byVal.get(qVal);
        const steps = [];
        const returnMap = new Map();
        const edgeHits = new Map();
        const stackNodes = [];
        let lcaId = null;
        let truncated = false;
        const MAX_STEPS = 160;

        function pushStep(title, note, extra) {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    nodes,
                    root,
                    pVal,
                    qVal,
                    stackIds: new Set(stackNodes.map((n) => n.id)),
                    stackPath: stackNodes.map((n) => String(n.val)),
                    returnMap: new Map(returnMap),
                    edgeHits: new Map(edgeHits),
                    lcaId,
                    beamArcs: extra.beamArcs || [],
                    activeId: extra.activeId ?? null,
                    activeTone: extra.activeTone || "brass",
                    badgeText: extra.badgeText || "DFS VISIT",
                    badgeTone: extra.badgeTone || "brass",
                    badgeIcon: extra.badgeIcon || null,
                    phaseLabel: extra.phaseLabel || "RECURSE",
                    rootLabel: extra.rootLabel ?? "-",
                    leftLabel: extra.leftLabel ?? "-",
                    rightLabel: extra.rightLabel ?? "-",
                    decisionText: extra.decisionText || "",
                    decisionColor: extra.decisionColor || PALETTE.textMuted,
                    finalResult: extra.finalResult ?? null,
                    returnRight: extra.returnRight || "Searching subtrees...",
                })
            );
        }

        pushStep(
            `Start DFS at root = ${root.val}`,
            `Locate LCA of p = ${pVal} and q = ${qVal} via post-order traversal.`,
            {
                activeId: root.id,
                badgeText: "READY",
                badgeTone: "neutral",
                phaseLabel: "START",
                rootLabel: String(root.val),
                decisionText: "Call lowestCommonAncestor(root, p, q)",
                decisionColor: PALETTE.textMuted,
            }
        );

        function dfs(node) {
            if (!node) return null;
            stackNodes.push(node);

            if (node === pNode || node === qNode) {
                const which = node === pNode ? "p" : "q";
                returnMap.set(node.id, node.val);
                if (node.parent) {
                    edgeHits.set(`${node.parent.id}->${node.id}`, "match");
                }
                pushStep(
                    `Base case hit: root == ${which} (${node.val})`,
                    `Node ${node.val} matches ${which}, so return ${node.val} immediately without descending further.`,
                    {
                        activeId: node.id,
                        activeTone: "teal",
                        badgeText: `HIT ${which.toUpperCase()}`,
                        badgeTone: "teal",
                        badgeIcon: "check",
                        phaseLabel: "BASE CASE",
                        rootLabel: String(node.val),
                        leftLabel: "skipped",
                        rightLabel: "skipped",
                        decisionText: `root == ${which} -> return ${node.val}`,
                        decisionColor: PALETTE.tealBright,
                        beamArcs: node.parent ? [{ fromId: node.id, toId: node.parent.id, side: node.parent.left === node ? "left" : "right", tone: "teal" }] : [],
                    }
                );
                stackNodes.pop();
                return node;
            }

            pushStep(
                `Visit node ${node.val}`,
                `Not NULL, p, or q — recurse into left child first.`,
                {
                    activeId: node.id,
                    activeTone: "brass",
                    badgeText: "DFS VISIT",
                    badgeTone: "brass",
                    phaseLabel: "LEFT CALL",
                    rootLabel: String(node.val),
                    leftLabel: "pending",
                    rightLabel: "-",
                    decisionText: `Recurse left: ${node.left ? node.left.val : "NULL"}`,
                    decisionColor: PALETTE.brassBright,
                }
            );

            const leftRes = dfs(node.left);
            const leftLbl = leftRes ? String(leftRes.val) : "NULL";

            pushStep(
                `Node ${node.val}: leftResult = ${leftLbl}`,
                `Left subtree finished; now recurse into right child (${node.right ? node.right.val : "NULL"}).`,
                {
                    activeId: node.id,
                    activeTone: "brass",
                    badgeText: "RIGHT CALL",
                    badgeTone: "indigo",
                    phaseLabel: "RIGHT CALL",
                    rootLabel: String(node.val),
                    leftLabel: leftLbl,
                    rightLabel: "pending",
                    decisionText: `leftResult = ${leftLbl} -> recurse right`,
                    decisionColor: PALETTE.indigo,
                }
            );

            const rightRes = dfs(node.right);
            const rightLbl = rightRes ? String(rightRes.val) : "NULL";

            let retNode = null;
            let beamArcs = [];
            if (!leftRes && !rightRes) {
                returnMap.set(node.id, null);
                if (node.parent) edgeHits.set(`${node.parent.id}->${node.id}`, "null");
                pushStep(
                    `Node ${node.val}: return NULL`,
                    `Neither subtree contains p or q, so return NULL.`,
                    {
                        activeId: node.id,
                        activeTone: "crimson",
                        badgeText: "RETURN NULL",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        phaseLabel: "COMBINE",
                        rootLabel: String(node.val),
                        leftLabel: "NULL",
                        rightLabel: "NULL",
                        decisionText: "!leftResult && !rightResult -> return NULL",
                        decisionColor: PALETTE.crimsonBright,
                    }
                );
            } else if (leftRes && rightRes) {
                retNode = node;
                lcaId = node.id;
                returnMap.set(node.id, node.val);
                if (node.left) edgeHits.set(`${node.id}->${node.left.id}`, "lca");
                if (node.right) edgeHits.set(`${node.id}->${node.right.id}`, "lca");
                if (node.parent) edgeHits.set(`${node.parent.id}->${node.id}`, "lca");
                beamArcs = [
                    { fromId: node.left.id, toId: node.id, side: "left", tone: "emerald" },
                    { fromId: node.right.id, toId: node.id, side: "right", tone: "emerald" },
                ];
                pushStep(
                    `LCA FOUND at node ${node.val}!`,
                    `Both leftResult (${leftLbl}) and rightResult (${rightLbl}) are non-NULL, so ${node.val} is the LCA.`,
                    {
                        activeId: node.id,
                        activeTone: "emerald",
                        badgeText: "LCA FOUND",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        phaseLabel: "SPLIT POINT",
                        rootLabel: String(node.val),
                        leftLabel: leftLbl,
                        rightLabel: rightLbl,
                        decisionText: `leftResult && rightResult -> return ${node.val}`,
                        decisionColor: PALETTE.emerald,
                        beamArcs,
                        returnRight: `Split at node ${node.val}`,
                    }
                );
            } else if (leftRes) {
                retNode = leftRes;
                returnMap.set(node.id, leftRes.val);
                if (node.parent) edgeHits.set(`${node.parent.id}->${node.id}`, lcaId === leftRes.id ? "lca" : "match");
                beamArcs = [{ fromId: node.left.id, toId: node.id, side: "left", tone: lcaId === leftRes.id ? "emerald" : "teal" }];
                pushStep(
                    `Node ${node.val}: propagate left (${leftLbl})`,
                    `Only left subtree returned a non-NULL match (${leftLbl}).`,
                    {
                        activeId: node.id,
                        activeTone: "teal",
                        badgeText: "PROPAGATE",
                        badgeTone: "teal",
                        badgeIcon: "right",
                        phaseLabel: "RETURN LEFT",
                        rootLabel: String(node.val),
                        leftLabel: leftLbl,
                        rightLabel: "NULL",
                        decisionText: `if (leftResult) return ${leftLbl}`,
                        decisionColor: PALETTE.tealBright,
                        beamArcs,
                    }
                );
            } else {
                retNode = rightRes;
                returnMap.set(node.id, rightRes.val);
                if (node.parent) edgeHits.set(`${node.parent.id}->${node.id}`, lcaId === rightRes.id ? "lca" : "match");
                beamArcs = [{ fromId: node.right.id, toId: node.id, side: "right", tone: lcaId === rightRes.id ? "emerald" : "teal" }];
                pushStep(
                    `Node ${node.val}: propagate right (${rightLbl})`,
                    `Only right subtree returned a non-NULL match (${rightLbl}).`,
                    {
                        activeId: node.id,
                        activeTone: "teal",
                        badgeText: "PROPAGATE",
                        badgeTone: "teal",
                        badgeIcon: "right",
                        phaseLabel: "RETURN RIGHT",
                        rootLabel: String(node.val),
                        leftLabel: "NULL",
                        rightLabel: rightLbl,
                        decisionText: `return rightResult (${rightLbl})`,
                        decisionColor: PALETTE.tealBright,
                        beamArcs,
                    }
                );
            }

            stackNodes.pop();
            return retNode;
        }

        const answer = dfs(root);
        if (answer) lcaId = answer.id;

        pushStep(
            `Complete: LCA(${pVal}, ${qVal}) = ${answer ? answer.val : "NULL"}`,
            `Returned node ${answer ? answer.val : "NULL"} from root call.`,
            {
                activeId: answer ? answer.id : null,
                activeTone: "emerald",
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                phaseLabel: "DONE",
                rootLabel: String(root.val),
                leftLabel: "-",
                rightLabel: "-",
                decisionText: `Returned Node(${answer ? answer.val : "NULL"})`,
                decisionColor: PALETTE.emerald,
                finalResult: answer ? answer.val : null,
                returnRight: `LCA of ${pVal} and ${qVal} is ${answer ? answer.val : "NULL"}`,
            }
        );

        Object.assign(steps.at(-1), { result: answer.val, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
