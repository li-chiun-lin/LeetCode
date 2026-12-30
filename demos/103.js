/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #103:
 * Binary Tree Zigzag Level Order Traversal.
 * Grounded strictly in `0/103. Binary Tree Zigzag Level Order Traversal.md`:
 *   - deque<TreeNode*> dequeNodes; int level = 0;
 *   - Even level (level % 2 == 0): pop_front, push_back(left), push_back(right)
 *   - Odd level  (level % 2 == 1): pop_back,  push_front(right), push_front(left)
 *   - level = 1 - level;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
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
    const baseR = nodes.length <= 7 ? 21 : nodes.length <= 15 ? 16 : 13;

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
    const usableW = areaW - 114;
    for (const node of nodes) {
        const rank = order.get(node.id);
        const cx = nCount === 1 ? areaX + areaW / 2 : areaX + 78 + (rank / (nCount - 1)) * usableW;
        const cy = topY + node.depth * levelGap;
        pos.set(node.id, { cx, cy, r: baseR });
    }
    return { pos, maxDepth, levelGap, topY, baseR };
}

function renderZigzagSvg(snap) {
    const { root, nodes } = snap;
    const maxD = nodes.reduce((m, n) => Math.max(m, n.depth), 0);
    const treeCardY = 58;
    const treeCardH = root ? Math.max(222, Math.min(330, 96 + (maxD + 1) * 62)) : 180;
    const midY = treeCardY + treeCardH + 12;
    const midH = Math.max(186, 56 + Math.min(Math.max(1, snap.result.length), 6) * 28);
    const returnY = midY + midH + 12;
    const totalH = returnY + 62 + 22;

    const svg = createAtelierCanvas(920, totalH, `Zigzag Level Order state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "103. Zigzag Level Order",
        subtitle: "|  Alternating deque (front/back) BFS",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main Tree Card
    drawCard(svg, 32, treeCardY, 856, treeCardH);
    svg.appendChild(svgEl("text", { x: 52, y: treeCardY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ZIGZAG LAYERS"));

    const dirLabel = snap.parity === 1 ? "level = 1  (R -> L)" : "level = 0  (L -> R)";
    drawPill(svg, 780, treeCardY + 18, 162, 22, dirLabel, {
        fill: snap.parity === 1 ? PALETTE.brassBg : PALETTE.tealBg,
        border: snap.parity === 1 ? PALETTE.brass : PALETTE.teal,
        fg: snap.parity === 1 ? PALETTE.brassBright : PALETTE.tealBright,
        fontFamily: FONT_MONO, fontSize: 10,
        icon: snap.parity === 1 ? "left" : "right", iconScale: 0.78,
    });

    if (!root) {
        svg.appendChild(svgEl("text", { x: 460, y: treeCardY + treeCardH / 2 + 8, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 15, "text-anchor": "middle", "dominant-baseline": "central" }, "root == nullptr  ->  return {}"));
    } else {
        const layout = layoutInorderTree(root, nodes, 44, treeCardY + 34, 832, treeCardH - 46);

        // Alternating directional level bands
        for (let d = 0; d <= layout.maxDepth; d += 1) {
            const bandCy = layout.topY + d * layout.levelGap;
            const bandH = Math.max(layout.baseR * 2 + 12, Math.min(54, layout.levelGap ? layout.levelGap - 4 : 52));
            const isOdd = d % 2 === 1;
            const isAct = snap.activeDepth === d;
            svg.appendChild(svgEl("rect", {
                x: 46, y: bandCy - bandH / 2, width: 828, height: bandH, rx: 8,
                fill: isAct ? (isOdd ? PALETTE.brassBg : PALETTE.tealBg) : PALETTE.cardInner,
                opacity: isAct ? "0.52" : "0.4",
                stroke: isAct ? (isOdd ? PALETTE.brass : PALETTE.teal) : "none",
                "stroke-width": isAct ? 1.2 : 0,
            }));
            svg.appendChild(svgEl("text", {
                x: 58, y: bandCy, fill: isAct ? (isOdd ? PALETTE.brassBright : PALETTE.tealBright) : PALETTE.textSubtle,
                "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "dominant-baseline": "central",
            }, `L${d}`));
            drawVectorIcon(svg, 86, bandCy, isOdd ? "left" : "right", isOdd ? PALETTE.brass : PALETTE.teal, 0.78);
        }

        // Tree structural edges
        for (const node of nodes) {
            const p = layout.pos.get(node.id);
            for (const child of [node.left, node.right]) {
                if (!child) continue;
                const c = layout.pos.get(child.id);
                const isPushEdge = snap.pushedEdge && snap.pushedEdge[0] === node.id && snap.pushedEdge[1] === child.id;
                const visitedBoth = snap.visitedIds.has(node.id) && snap.visitedIds.has(child.id);
                svg.appendChild(svgEl("line", {
                    x1: p.cx, y1: p.cy, x2: c.cx, y2: c.cy,
                    stroke: isPushEdge ? PALETTE.indigo : visitedBoth ? PALETTE.emerald : PALETTE.borderStrong,
                    "stroke-width": isPushEdge ? 2.5 : visitedBoth ? 1.9 : 1.4,
                    "stroke-linecap": "round",
                }));
            }
        }

        // Subtle zigzag visit arrows within each completed/partial level
        for (const [d, seq] of snap.levelVisitIds.entries()) {
            const arrowColor = d % 2 === 1 ? PALETTE.brass : PALETTE.teal;
            for (let i = 0; i < seq.length - 1; i += 1) {
                const a = layout.pos.get(seq[i]);
                const b = layout.pos.get(seq[i + 1]);
                if (!a || !b) continue;
                const dx = b.cx - a.cx;
                const dir = dx >= 0 ? 1 : -1;
                drawArrowSegment(svg, [a.cx + dir * (a.r + 3), a.cy], [b.cx - dir * (b.r + 3), b.cy], arrowColor, {
                    width: 1.5, headLen: 6.2, headHalfW: 3.4, dashed: "3 3",
                });
            }
        }

        // Nodes
        for (const node of nodes) {
            const p = layout.pos.get(node.id);
            const isCur = snap.currentId === node.id;
            const isPushed = snap.pushedId === node.id;
            const isQueued = snap.dequeIds.has(node.id);
            const isVisited = snap.visitedIds.has(node.id);
            const odd = node.depth % 2 === 1;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.textMuted;
            let bw = 1.5;
            let glow = null;

            if (isCur) {
                const t = odd ? TONES.brass : TONES.teal;
                fill = t.fill; border = t.border; fg = t.fg; bw = 2.4; glow = t.glow;
            } else if (isPushed) {
                fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.indigo; bw = 2.2; glow = PALETTE.indigoGlow;
            } else if (isVisited) {
                fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.8;
            } else if (isQueued) {
                fill = odd ? PALETTE.brassBg : PALETTE.tealBg;
                border = odd ? PALETTE.brass : PALETTE.teal;
                fg = PALETTE.text; bw = 1.6;
            }

            if (glow) {
                svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r + 4.5, fill: "none", stroke: glow, "stroke-width": 4 }));
            }
            svg.appendChild(svgEl("circle", { cx: p.cx, cy: p.cy, r: p.r, fill, stroke: border, "stroke-width": bw }));

            const valStr = String(node.val);
            svg.appendChild(svgEl("text", {
                x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO,
                "font-size": fitFontSize(valStr, p.r * 1.45, p.r >= 18 ? 13 : 10, 8, true),
                "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
            }, valStr));
        }
    }

    // Middle Left Card: dequeNodes
    drawCard(svg, 32, midY, 420, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "dequeNodes (double-ended)"));
    drawPill(svg, 390, midY + 18, 86, 20, `size = ${snap.dequeVals.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    const dBarY = midY + 54;
    const dBarH = 54;
    drawCard(svg, 50, dBarY, 384, dBarH, snap.parity === 1 ? PALETTE.brass : PALETTE.teal, 1.4, PALETTE.cardInner, 9);

    const leftCapText = snap.parity === 1 ? "FRONT (push R, L)" : "FRONT (pop)";
    const rightCapText = snap.parity === 1 ? "BACK (pop)" : "BACK (push L, R)";
    svg.appendChild(svgEl("text", { x: 54, y: dBarY - 10, fill: snap.parity === 1 ? PALETTE.indigo : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "dominant-baseline": "central" }, leftCapText));
    svg.appendChild(svgEl("text", { x: 430, y: dBarY - 10, fill: snap.parity === 1 ? PALETTE.brassBright : PALETTE.indigo, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, rightCapText));

    if (snap.dequeVals.length === 0) {
        svg.appendChild(svgEl("text", { x: 242, y: dBarY + dBarH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty deque)"));
    } else {
        const maxChips = 7;
        const shown = snap.dequeVals.length > maxChips ? snap.dequeVals.slice(0, maxChips) : snap.dequeVals;
        const hidden = snap.dequeVals.length - shown.length;
        const slotCount = shown.length + (hidden > 0 ? 1 : 0);
        const gap = 6;
        const chipW = Math.min(46, Math.floor((364 - (slotCount - 1) * gap) / slotCount));
        const totalW = slotCount * chipW + (slotCount - 1) * gap;
        const startX = 242 - totalW / 2;

        shown.forEach((item, idx) => {
            const cx = startX + idx * (chipW + gap) + chipW / 2;
            const isNew = item.id === snap.pushedId;
            const isPopEnd = (snap.parity === 0 && idx === 0) || (snap.parity === 1 && idx === shown.length - 1 && hidden === 0);
            const tone = isNew ? TONES.indigo : isPopEnd ? (snap.parity === 1 ? TONES.brass : TONES.teal) : TONES.neutral;
            drawCard(svg, cx - chipW / 2, dBarY + 10, chipW, 34, tone.border, isNew || isPopEnd ? 1.6 : 1.2, isNew || isPopEnd ? tone.fill : PALETTE.card, 7);
            svg.appendChild(svgEl("text", {
                x: cx, y: dBarY + 27, fill: isNew || isPopEnd ? tone.fg : PALETTE.text,
                "font-family": FONT_MONO, "font-size": fitFontSize(String(item.val), chipW - 8, 12.5, 8.8, true),
                "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
            }, String(item.val)));
        });
        if (hidden > 0) {
            const cx = startX + shown.length * (chipW + gap) + chipW / 2;
            svg.appendChild(svgEl("text", { x: cx, y: dBarY + 27, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `+${hidden}`));
        }
    }

    drawCard(svg, 50, midY + 122, 384, 48, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 64, y: midY + 137, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "dominant-baseline": "central" }, `level = ${snap.parity}   levelSize = ${snap.levelSize}   current = ${snap.currentLabel}`));
    svg.appendChild(svgEl("text", { x: 64, y: midY + 156, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 356, 10.6, 8.5, true), "font-weight": 600, "dominant-baseline": "central" }, snap.actionText));

    // Middle Right Card: result matrix
    drawCard(svg, 468, midY, 420, midH);
    svg.appendChild(svgEl("text", { x: 488, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "result (zigzag order)"));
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
            const odd = lvl % 2 === 1;
            const ry = midY + 40 + offset * 28;
            drawCard(svg, 488, ry, 380, 23, odd ? PALETTE.brass : PALETTE.teal, 1.2, odd ? PALETTE.brassBg : PALETTE.tealBg, 6);
            svg.appendChild(svgEl("text", { x: 500, y: ry + 11.5, fill: odd ? PALETTE.brassBright : PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "dominant-baseline": "central" }, `L${lvl}`));
            drawVectorIcon(svg, 524, ry + 11.5, odd ? "left" : "right", odd ? PALETTE.brassBright : PALETTE.tealBright, 0.72);
            const rowTxt = `[ ${row.join(", ")} ]`;
            svg.appendChild(svgEl("text", { x: 540, y: ry + 11.5, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(rowTxt, 318, 11, 8.5, true), "font-weight": 600, "dominant-baseline": "central" }, rowTxt));
        });
    }

    // Bottom Return Card
    const retCy = returnY + 31;
    drawCard(svg, 32, returnY, 856, 62, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    const serialized = `[${snap.result.map((r) => `[${r.join(",")}]`).join(", ")}]`;
    drawPill(svg, 368, retCy, Math.max(150, Math.min(430, Math.ceil(estTextWidth(serialized, 11.8, true) + 28))), 32, serialized, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO, fontSize: 11.8,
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
                    host.appendChild(renderZigzagSvg(snap));
                },
            },
        ],
    };
}

function buildRandomInput() {
    const count = 4 + Math.floor(Math.random() * 9);
    const out = [1 + Math.floor(Math.random() * 29)];
    let activeParents = 1;
    while (out.length < count && activeParents > 0) {
        const added = [];
        for (let c = 0; c < 2 && out.length < count; c += 1) {
            if (Math.random() < 0.72 || (c === 0 && added.length === 0)) {
                out.push(1 + Math.floor(Math.random() * 29));
                added.push(1);
            } else {
                out.push(null);
            }
        }
        activeParents = activeParents - 1 + added.length;
    }
    while (out.length > 1 && out[out.length - 1] === null) out.pop();
    return { root: out.map((v) => (v === null ? "null" : String(v))).join(",") };
}

export default {
    id: 103,
    title: "103. Binary Tree Zigzag Level Order — Deque BFS",
    subtitle: "Uses a double-ended queue to alternate left-to-right (even) and right-to-left (odd) without reversing vectors.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { root: "3,9,20,null,null,15,7" } },
        { name: "Complete 4-level", input: { root: "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15" } },
        { name: "Sparse zigzag", input: { root: "1,2,3,4,null,null,5,null,6,7" } },
        { name: "Single node", input: { root: "1" } },
    ],
    fields: [
        { key: "root", label: "root (level-order)", type: "text", placeholder: "3,9,20,null,null,15,7" },
    ],
    code: [
        "deque<TreeNode*> dequeNodes;",
        "int level = 0;",
        "if (root) dequeNodes.push_back(root);",
        "while (int levelSize = dequeNodes.size()) {",
        "    result.push_back({});",
        "    if (level % 2) {",
        "        while (levelSize--) {",
        "            current = dequeNodes.back(); dequeNodes.pop_back();",
        "            result.back().push_back(current->val);",
        "            if (current->right) dequeNodes.push_front(current->right);",
        "            if (current->left)  dequeNodes.push_front(current->left);",
        "        }",
        "    } else {",
        "        while (levelSize--) {",
        "            current = dequeNodes.front(); dequeNodes.pop_front();",
        "            result.back().push_back(current->val);",
        "            if (current->left)  dequeNodes.push_back(current->left);",
        "            if (current->right) dequeNodes.push_back(current->right);",
        "        }",
        "    }",
        "    level = 1 - level;",
        "}",
    ],
    randomInput() {
        return buildRandomInput();
    },
    trace(input) {
        const { root, nodes } = parseLevelOrderTree(input?.root);
        const steps = [];
        let playbackTruncated = false;
        const MAX_STEPS = 170;
        const result = [];
        const dq = [];
        const visitedIds = new Set();
        const levelVisitIds = new Map();
        let level = 0;

        const cloneVisitMap = () => {
            const m = new Map();
            for (const [k, v] of levelVisitIds.entries()) m.set(k, [...v]);
            return m;
        };

        const pushStep = (title, note, activeLine, overrides) => {
            if (steps.length >= MAX_STEPS) {
                playbackTruncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, activeLine, {
                    root, nodes,
                    result: result.map((r) => [...r]),
                    dequeVals: dq.map((n) => ({ id: n.id, val: n.val })),
                    dequeIds: new Set(dq.map((n) => n.id)),
                    visitedIds: new Set(visitedIds),
                    levelVisitIds: cloneVisitMap(),
                    parity: level,
                    activeDepth: null, levelSize: 0,
                    currentId: null, currentLabel: "null",
                    pushedId: null, pushedEdge: null,
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    actionText: "Waiting to start", actionColor: PALETTE.textMuted,
                    done: false, footerRight: "O(n) time  |  O(w) space",
                    ...overrides,
                })
            );
        };

        if (!root) {
            pushStep("Empty tree -> return {}", "root is null, so return an empty vector.", 2, {
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                actionText: "return result;", actionColor: PALETTE.emerald,
                done: true, footerRight: "0 nodes visited",
            });
            Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        dq.push(root);
        pushStep(`Push root (${root.val}) to back`, "Initialize dequeNodes with the root node and level = 0.", 2, {
            badgeText: "INIT", badgeTone: "teal", badgeIcon: "right",
            pushedId: root.id, activeDepth: 0, levelSize: 1,
            actionText: `dequeNodes.push_back(${root.val});`, actionColor: PALETTE.indigo,
        });

        let depth = 0;
        while (dq.length > 0) {
            let levelSize = dq.length;
            result.push([]);
            levelVisitIds.set(depth, []);
            const odd = level % 2 === 1;

            pushStep(
                `Start L${depth} (${odd ? "R -> L, pop back" : "L -> R, pop front"})`,
                `level = ${level}, levelSize = ${levelSize}.`,
                odd ? 5 : 12,
                {
                    badgeText: odd ? `L${depth} R->L` : `L${depth} L->R`,
                    badgeTone: odd ? "brass" : "teal",
                    badgeIcon: odd ? "left" : "right",
                    activeDepth: depth, levelSize,
                    actionText: odd ? "Odd: pop_back, push_front(right, left)" : "Even: pop_front, push_back(left, right)",
                    actionColor: odd ? PALETTE.brassBright : PALETTE.tealBright,
                }
            );

            while (levelSize-- > 0) {
                if (odd) {
                    const current = dq.pop();
                    visitedIds.add(current.id);
                    result[result.length - 1].push(current.val);
                    levelVisitIds.get(depth).push(current.id);
                    pushStep(
                        `pop_back -> ${current.val} (L${depth})`,
                        `Odd level: pop ${current.val} from back of dequeNodes.`,
                        8,
                        {
                            badgeText: "POP BACK", badgeTone: "brass", badgeIcon: "left",
                            activeDepth: depth, levelSize,
                            currentId: current.id, currentLabel: String(current.val),
                            actionText: `result[${depth}].push_back(${current.val});`, actionColor: PALETTE.brassBright,
                        }
                    );
                    if (current.right) {
                        dq.unshift(current.right);
                        pushStep(
                            `push_front(right: ${current.right.val})`,
                            "Insert right child first at the front so left ends up ahead of it.",
                            9,
                            {
                                badgeText: "PUSH FRONT", badgeTone: "indigo", badgeIcon: "left",
                                activeDepth: depth, levelSize,
                                currentId: current.id, currentLabel: String(current.val),
                                pushedId: current.right.id, pushedEdge: [current.id, current.right.id],
                                actionText: `dequeNodes.push_front(${current.right.val});`, actionColor: PALETTE.indigo,
                            }
                        );
                    }
                    if (current.left) {
                        dq.unshift(current.left);
                        pushStep(
                            `push_front(left: ${current.left.val})`,
                            "Insert left child at the front to preserve left-to-right deque order.",
                            10,
                            {
                                badgeText: "PUSH FRONT", badgeTone: "indigo", badgeIcon: "left",
                                activeDepth: depth, levelSize,
                                currentId: current.id, currentLabel: String(current.val),
                                pushedId: current.left.id, pushedEdge: [current.id, current.left.id],
                                actionText: `dequeNodes.push_front(${current.left.val});`, actionColor: PALETTE.indigo,
                            }
                        );
                    }
                } else {
                    const current = dq.shift();
                    visitedIds.add(current.id);
                    result[result.length - 1].push(current.val);
                    levelVisitIds.get(depth).push(current.id);
                    pushStep(
                        `pop_front -> ${current.val} (L${depth})`,
                        `Even level: pop ${current.val} from front of dequeNodes.`,
                        15,
                        {
                            badgeText: "POP FRONT", badgeTone: "teal", badgeIcon: "right",
                            activeDepth: depth, levelSize,
                            currentId: current.id, currentLabel: String(current.val),
                            actionText: `result[${depth}].push_back(${current.val});`, actionColor: PALETTE.tealBright,
                        }
                    );
                    if (current.left) {
                        dq.push(current.left);
                        pushStep(
                            `push_back(left: ${current.left.val})`,
                            "Append left child to the back for the next odd level.",
                            16,
                            {
                                badgeText: "PUSH BACK", badgeTone: "indigo", badgeIcon: "right",
                                activeDepth: depth, levelSize,
                                currentId: current.id, currentLabel: String(current.val),
                                pushedId: current.left.id, pushedEdge: [current.id, current.left.id],
                                actionText: `dequeNodes.push_back(${current.left.val});`, actionColor: PALETTE.indigo,
                            }
                        );
                    }
                    if (current.right) {
                        dq.push(current.right);
                        pushStep(
                            `push_back(right: ${current.right.val})`,
                            "Append right child to the back so pop_back reads it first next level.",
                            17,
                            {
                                badgeText: "PUSH BACK", badgeTone: "indigo", badgeIcon: "right",
                                activeDepth: depth, levelSize,
                                currentId: current.id, currentLabel: String(current.val),
                                pushedId: current.right.id, pushedEdge: [current.id, current.right.id],
                                actionText: `dequeNodes.push_back(${current.right.val});`, actionColor: PALETTE.indigo,
                            }
                        );
                    }
                }
            }

            level = 1 - level;
            depth += 1;
        }

        pushStep(
            `Done — ${result.length} zigzag level(s)`,
            "dequeNodes is empty; return result.",
            20,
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
