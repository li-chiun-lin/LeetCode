/**
 * Interactive obsidian atelier SVG visualization for LeetCode #110:
 * Balanced Binary Tree.
 * Grounded strictly in `0/110. Balanced Binary Tree.md`:
 *   - int checkHeight(TreeNode* node) returns height >= 0 or -1 sentinel immediately on imbalance
 *   - bool isBalanced(TreeNode* root) { return checkHeight(root) != -1; }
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
    const mainY = 58;
    const mainH = Math.max(320, Math.min(410, 110 + (maxDepth + 1) * 62));
    const botY = mainY + mainH + 12;
    const botH = 68;
    const H = botY + botH + 20;

    const svg = createAtelierCanvas(W, H, `Balanced Binary Tree state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "110. Balanced Binary Tree",
        subtitle: "|  Bottom-Up DFS  |  Sentinel -1 Short-Circuit",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Main Left Card: Binary tree with computed height badges
    const treeX = 32;
    const treeW = 556;
    drawCard(svg, treeX, mainY, treeW, mainH);
    svg.appendChild(svgEl("text", { x: treeX + 20, y: mainY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TREE & COMPUTED HEIGHTS"));
    drawPill(svg, treeX + treeW - 122, mainY + 20, 88, 18, "h >= 0 ok", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontSize: 9 });
    drawPill(svg, treeX + treeW - 38, mainY + 20, 68, 18, "-1 fail", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontSize: 9 });

    const n = snap.nodes.length;
    if (n === 0) {
        svg.appendChild(svgEl("text", { x: treeX + treeW / 2, y: mainY + mainH / 2 + 8, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "root == NULL  ->  checkHeight = 0  ->  true"));
    } else {
        const usableW = treeW - 92;
        const colX = (inIdx) => (n === 1 ? treeX + treeW / 2 : treeX + 46 + (inIdx / (n - 1)) * usableW);
        const levelGap = maxDepth === 0 ? 0 : Math.min(62, (mainH - 104) / Math.max(1, maxDepth));
        const rowY = (d) => (maxDepth === 0 ? mainY + mainH / 2 + 12 : mainY + 68 + d * levelGap);

        const pos = new Map();
        for (const nd of snap.nodes) pos.set(nd.id, { x: colX(nd.inIdx), y: rowY(nd.depth) });

        // Edges
        for (const nd of snap.nodes) {
            if (nd.parentId !== null) {
                const p = pos.get(nd.parentId);
                const c = pos.get(nd.id);
                const ch = snap.heights.get(nd.id);
                const isFailEdge = ch === -1;
                const isOkEdge = ch !== undefined && ch >= 0;
                const isSkipped = snap.skippedIds.has(nd.id);
                svg.appendChild(svgEl("line", {
                    x1: p.x, y1: p.y, x2: c.x, y2: c.y,
                    stroke: isFailEdge ? PALETTE.crimson : isOkEdge ? PALETTE.emerald : isSkipped ? PALETTE.border : PALETTE.borderStrong,
                    "stroke-width": isFailEdge ? 2.6 : isOkEdge ? 2.0 : 1.4,
                    "stroke-dasharray": isFailEdge || isSkipped ? "5 4" : null,
                }));
            }
        }

        const radius = n <= 9 ? 20 : 16;
        for (const nd of snap.nodes) {
            const p = pos.get(nd.id);
            const hVal = snap.heights.get(nd.id);
            const isActive = nd.id === snap.activeId;
            const isSkipped = snap.skippedIds.has(nd.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.textMuted;
            let bw = 1.4;

            if (hVal === -1) {
                svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: radius + 4.5, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 4 }));
                fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright; bw = 2.1;
            } else if (isActive) {
                svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: radius + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4.5 }));
                fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.2;
            } else if (hVal !== undefined && hVal >= 0) {
                fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.7;
            } else if (isSkipped) {
                border = PALETTE.border; fg = PALETTE.textSubtle;
            }

            svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: radius, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": isSkipped ? "3 3" : null }));
            const valStr = String(nd.val);
            svg.appendChild(svgEl("text", { x: p.x, y: p.y, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, radius * 1.6, 13, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));

            if (hVal !== undefined) {
                const badgeTxt = hVal === -1 ? "-1" : `h=${hVal}`;
                const bx = p.x + radius + 2;
                const by = p.y - radius + 4;
                drawPill(svg, bx, by, hVal === -1 ? 30 : 38, 17, badgeTxt, {
                    fill: hVal === -1 ? PALETTE.crimsonBg : PALETTE.emeraldBg,
                    border: hVal === -1 ? PALETTE.crimson : PALETTE.emerald,
                    fg: hVal === -1 ? PALETTE.crimsonBright : PALETTE.emerald,
                    fontFamily: FONT_MONO, fontSize: 9.2,
                });
            } else if (isSkipped) {
                svg.appendChild(svgEl("text", { x: p.x, y: p.y + radius + 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle" }, "skip"));
            }
        }
    }

    // Main Right Card: checkHeight(node) inspector + call stack
    const sideX = 600;
    const sideW = 288;
    drawCard(svg, sideX, mainY, sideW, mainH);
    svg.appendChild(svgEl("text", { x: sideX + 18, y: mainY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "HEIGHT CHECK INSPECTOR"));

    const diffVal = snap.leftH !== null && snap.rightH !== null && snap.leftH !== -1 && snap.rightH !== -1 ? Math.abs(snap.leftH - snap.rightH) : null;
    const rows = [
        ["active node", snap.activeLabel || "-"],
        ["leftHeight", snap.leftH !== null ? String(snap.leftH) : "-"],
        ["rightHeight", snap.rightH !== null ? String(snap.rightH) : "-"],
        ["|left - right|", diffVal !== null ? `${diffVal} ${diffVal > 1 ? "> 1 (FAIL)" : "<= 1 (OK)"}` : "-"],
        ["returns", snap.retVal !== null ? String(snap.retVal) : "-"],
    ];
    rows.forEach(([k, v], i) => {
        const y = mainY + 42 + i * 31;
        const isFailRow = (k === "returns" && snap.retVal === -1) || (k === "|left - right|" && diffVal !== null && diffVal > 1);
        drawCard(svg, sideX + 14, y, sideW - 28, 25, isFailRow ? PALETTE.crimson : PALETTE.border, isFailRow ? 1.4 : 1, isFailRow ? PALETTE.crimsonBg : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: sideX + 24, y: y + 12.5, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, k));
        svg.appendChild(svgEl("text", { x: sideX + sideW - 24, y: y + 12.5, fill: isFailRow ? PALETTE.crimsonBright : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, v));
    });

    // Active DFS stack
    svg.appendChild(svgEl("text", { x: sideX + 18, y: mainY + 212, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CALL STACK"));
    const frames = snap.stack.slice(-4);
    if (frames.length === 0) {
        svg.appendChild(svgEl("text", { x: sideX + sideW / 2, y: mainY + 248, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle" }, "(empty)"));
    } else {
        frames.forEach((lbl, idx) => {
            const fy = mainY + 228 + idx * 26;
            const isTop = idx === frames.length - 1;
            drawCard(svg, sideX + 14, fy, sideW - 28, 21, isTop ? PALETTE.teal : PALETTE.border, isTop ? 1.3 : 1, isTop ? PALETTE.tealBg : PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: sideX + 24, y: fy + 10.5, fill: isTop ? PALETTE.tealBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(lbl, sideW - 48, 10.2, 8.5, true), "dominant-baseline": "central" }, lbl));
        });
    }

    // Bottom RETURN Banner
    const doneOk = snap.phase === "done" && snap.result === true;
    const doneFail = snap.phase === "done" && snap.result === false;
    drawCard(svg, 32, botY, 856, botH, doneOk ? PALETTE.emerald : doneFail ? PALETTE.crimson : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + botH / 2, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: botY + botH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "isBalanced(root)"));

    if (doneOk) {
        drawPill(svg, 360, botY + botH / 2, 140, 34, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", fontFamily: FONT_MONO, fontSize: 16 });
    } else if (doneFail) {
        drawPill(svg, 360, botY + botH / 2, 140, 34, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, icon: "cross", fontFamily: FONT_MONO, fontSize: 16 });
    } else {
        drawPill(svg, 360, botY + botH / 2, 140, 34, "pending", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 13 });
    }

    svg.appendChild(svgEl("text", { x: 868, y: botY + botH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(h) stack"));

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
    id: 110,
    title: "110. Balanced Binary Tree",
    subtitle: "Bottom-up DFS returns each subtree's height or `-1` immediately upon finding imbalance.",
    stageOnly: true,
    presets: [
        { name: "Balanced Example", input: { tree: "3,9,20,null,null,15,7" } },
        { name: "Unbalanced (Left-Heavy)", input: { tree: "1,2,2,3,3,null,null,4,4" } },
        { name: "Early -1 Short-Circuit", input: { tree: "1,2,3,4,null,null,null,5" } },
        { name: "Empty Tree", input: { tree: "" } },
    ],
    fields: [
        { key: "tree", label: "Binary tree (level-order)", type: "text", placeholder: "3,9,20,null,null,15,7" },
    ],
    code: [
        "int checkHeight(TreeNode* node) {",
        "    if (node == NULL) return 0;",
        "",
        "    int leftHeight = checkHeight(node->left);",
        "    if (leftHeight == -1) return -1;",
        "",
        "    int rightHeight = checkHeight(node->right);",
        "    if (rightHeight == -1) return -1;",
        "",
        "    if (abs(leftHeight - rightHeight) > 1) return -1;",
        "    return leftHeight > rightHeight ? leftHeight + 1 : rightHeight + 1;",
        "}",
        "bool isBalanced(TreeNode* root) {",
        "    return checkHeight(root) != -1;",
        "}",
    ],
    randomInput() {
        const makeUnbalanced = Math.random() < 0.45;
        if (makeUnbalanced) {
            const rootVal = 1 + Math.floor(Math.random() * 5);
            return { tree: `${rootVal},${rootVal + 1},${rootVal + 2},${rootVal + 3},null,null,null,${rootVal + 4}` };
        }
        const count = 3 + Math.floor(Math.random() * 6);
        const vals = Array.from({ length: count }, (_, i) => i + 1);
        return { tree: vals.join(",") };
    },
    trace(input) {
        const { nodes, rootId } = parseLevelOrderTree(input?.tree);
        const nodeById = new Map(nodes.map((nd) => [nd.id, nd]));
        const heights = new Map();
        const visitedIds = new Set();
        const skippedIds = new Set();
        const stack = [];
        const steps = [];

        const cloneHeights = () => new Map(heights);
        const markSubtreeSkipped = (nd) => {
            if (!nd || visitedIds.has(nd.id)) return;
            skippedIds.add(nd.id);
            markSubtreeSkipped(nd.left);
            markSubtreeSkipped(nd.right);
        };

        steps.push(
            makeStep(
                "Start isBalanced(root)",
                "Call checkHeight(root); return true iff result != -1.",
                {
                    nodes, badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                    phase: "init", activeId: rootId, activeLabel: rootId !== null ? `${nodeById.get(rootId).val}` : "NULL",
                    leftH: null, rightH: null, retVal: null,
                    heights: cloneHeights(), skippedIds: new Set(), stack: [], result: null,
                }
            )
        );

        function checkHeight(nd) {
            if (!nd) return 0;
            visitedIds.add(nd.id);
            stack.push(`checkHeight(${nd.val})`);

            const leftH = checkHeight(nd.left);
            if (leftH === -1) {
                markSubtreeSkipped(nd.right);
                heights.set(nd.id, -1);
                steps.push(
                    makeStep(
                        `Node ${nd.val}: short-circuit return -1`,
                        `leftHeight returned -1, so node ${nd.val} skips its right subtree and returns -1 immediately.`,
                        {
                            nodes, badgeText: "SHORT-CIRCUIT", badgeTone: "crimson", badgeIcon: "cross",
                            phase: "fail", activeId: nd.id, activeLabel: String(nd.val),
                            leftH: -1, rightH: null, retVal: -1,
                            heights: cloneHeights(), skippedIds: new Set(skippedIds), stack: [...stack], result: false,
                        }
                    )
                );
                stack.pop();
                return -1;
            }

            const rightH = checkHeight(nd.right);
            if (rightH === -1) {
                heights.set(nd.id, -1);
                steps.push(
                    makeStep(
                        `Node ${nd.val}: propagate -1 from right`,
                        `rightHeight returned -1, so node ${nd.val} returns -1 immediately.`,
                        {
                            nodes, badgeText: "SHORT-CIRCUIT", badgeTone: "crimson", badgeIcon: "cross",
                            phase: "fail", activeId: nd.id, activeLabel: String(nd.val),
                            leftH, rightH: -1, retVal: -1,
                            heights: cloneHeights(), skippedIds: new Set(skippedIds), stack: [...stack], result: false,
                        }
                    )
                );
                stack.pop();
                return -1;
            }

            if (Math.abs(leftH - rightH) > 1) {
                heights.set(nd.id, -1);
                steps.push(
                    makeStep(
                        `Imbalance at node ${nd.val}: |${leftH} - ${rightH}| > 1`,
                        `Height difference exceeds 1, so checkHeight(${nd.val}) returns sentinel -1.`,
                        {
                            nodes, badgeText: "UNBALANCED", badgeTone: "crimson", badgeIcon: "cross",
                            phase: "fail", activeId: nd.id, activeLabel: String(nd.val),
                            leftH, rightH, retVal: -1,
                            heights: cloneHeights(), skippedIds: new Set(skippedIds), stack: [...stack], result: false,
                        }
                    )
                );
                stack.pop();
                return -1;
            }

            const h = (leftH > rightH ? leftH : rightH) + 1;
            heights.set(nd.id, h);
            steps.push(
                makeStep(
                    `Node ${nd.val}: balanced, height = ${h}`,
                    `|${leftH} - ${rightH}| <= 1; return max(${leftH}, ${rightH}) + 1 = ${h}.`,
                    {
                        nodes, badgeText: `HEIGHT = ${h}`, badgeTone: "emerald", badgeIcon: "check",
                        phase: "ok", activeId: nd.id, activeLabel: String(nd.val),
                        leftH, rightH, retVal: h,
                        heights: cloneHeights(), skippedIds: new Set(skippedIds), stack: [...stack], result: null,
                    }
                )
            );
            stack.pop();
            return h;
        }

        const rootRes = rootId !== null ? checkHeight(nodeById.get(rootId)) : 0;
        const balanced = rootRes !== -1;

        steps.push(
            makeStep(
                `Complete: isBalanced(root) = ${balanced}`,
                balanced ? `Root checkHeight returned ${rootRes} (!= -1), so the tree is height-balanced.` : "Sentinel -1 reached the root, so the tree is NOT height-balanced.",
                {
                    nodes, badgeText: balanced ? "BALANCED" : "NOT BALANCED", badgeTone: balanced ? "emerald" : "crimson", badgeIcon: balanced ? "check" : "cross",
                    phase: "done", activeId: null, activeLabel: "-",
                    leftH: null, rightH: null, retVal: rootRes,
                    heights: cloneHeights(), skippedIds: new Set(skippedIds), stack: [], result: balanced,
                }
            )
        );

        const playbackTruncated = steps.length > 180;
        if (playbackTruncated) steps.length = 180;
        Object.assign(steps.at(-1), { result: balanced, computationComplete: true, playbackTruncated });
        return steps;
    },
};
