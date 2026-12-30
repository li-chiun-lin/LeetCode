/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #222: Count Complete Tree Nodes.
 * Grounded strictly in `0/222. Count Complete Tree Nodes.md`:
 *   - int leftHeight(TreeNode* root) { return root ? leftHeight(root->left) + 1 : 0; }
 *   - int rightHeight(TreeNode* root) { return root ? rightHeight(root->right) + 1 : 0; }
 *   - int countNodes(TreeNode* root) {
 *       int leftH = leftHeight(root);
 *       int rightH = rightHeight(root);
 *       if (leftH == rightH) return pow(2, leftH) - 1;
 *       else return countNodes(root->left) + countNodes(root->right) + 1;
 *     }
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

function buildCompleteTree(n) {
    if (n <= 0) return { nodes: [], byId: new Map(), maxDepth: 0 };
    const nodes = [];
    const byId = new Map();
    let maxDepth = 0;

    for (let id = 1; id <= n; id += 1) {
        const depth = Math.floor(Math.log2(id));
        const posInLevel = id - (1 << depth);
        if (depth > maxDepth) maxDepth = depth;
        const node = {
            id,
            depth,
            posInLevel,
            left: id * 2 <= n ? id * 2 : null,
            right: id * 2 + 1 <= n ? id * 2 + 1 : null,
        };
        nodes.push(node);
        byId.set(id, node);
    }
    return { nodes, byId, maxDepth };
}

function getLeftSpine(byId, rootId) {
    const spine = [];
    let cur = rootId;
    while (cur !== null && byId.has(cur)) {
        spine.push(cur);
        cur = byId.get(cur).left;
    }
    return spine;
}

function getRightSpine(byId, rootId) {
    const spine = [];
    let cur = rootId;
    while (cur !== null && byId.has(cur)) {
        spine.push(cur);
        cur = byId.get(cur).right;
    }
    return spine;
}

function getSubtreeIds(byId, rootId) {
    const set = new Set();
    if (rootId === null || !byId.has(rootId)) return set;
    const stack = [rootId];
    while (stack.length > 0) {
        const id = stack.pop();
        set.add(id);
        const node = byId.get(id);
        if (node.left !== null) stack.push(node.left);
        if (node.right !== null) stack.push(node.right);
    }
    return set;
}

function renderCompleteTreeSvg(snap) {
    const { n, nodes, byId, maxDepth } = snap;
    const treeY = 58;
    const treeH = n === 0 ? 150 : Math.max(220, Math.min(340, 88 + maxDepth * 68));
    const midY = treeY + treeH + 12;
    const midH = 192;
    const totalH = midY + midH + 22;

    const svg = createAtelierCanvas(920, totalH, `Count Complete Tree Nodes: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "222. Count Complete Tree Nodes",
        subtitle: `|  n = ${n} nodes  |  Compare outer spines`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main Tree Card
    drawCard(svg, 32, treeY, 856, treeH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: treeY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "COMPLETE BINARY TREE"));

    // Legend pills top-right
    drawPill(svg, 646, treeY + 20, 102, 21, "leftHeight", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 10 });
    drawPill(svg, 758, treeY + 20, 106, 21, "rightHeight", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10 });

    const coords = new Map();
    if (n === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: treeY + treeH / 2 + 6, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "text-anchor": "middle", "dominant-baseline": "central" }, "root = nullptr  (leftH = 0, rightH = 0 -> 2^0 - 1 = 0)"));
    } else {
        const levelGap = maxDepth === 0 ? 0 : Math.min(64, (treeH - 96) / maxDepth);
        const topY = treeY + (maxDepth === 0 ? treeH / 2 + 6 : 58);
        const usableW = 792;
        const leftX = (920 - usableW) / 2;
        const radius = maxDepth <= 2 ? 20 : maxDepth === 3 ? 17 : 13;

        for (const node of nodes) {
            const slots = 1 << node.depth;
            const cx = leftX + ((node.posInLevel + 0.5) / slots) * usableW;
            const cy = topY + node.depth * levelGap;
            coords.set(node.id, { cx, cy, r: radius });
        }

        const leftSpineSet = new Set(snap.leftSpine);
        const rightSpineSet = new Set(snap.rightSpine);
        const leftEdgeSet = new Set();
        const rightEdgeSet = new Set();
        for (let i = 0; i + 1 < snap.leftSpine.length; i += 1) {
            leftEdgeSet.add(`${snap.leftSpine[i]}->${snap.leftSpine[i + 1]}`);
        }
        for (let i = 0; i + 1 < snap.rightSpine.length; i += 1) {
            rightEdgeSet.add(`${snap.rightSpine[i]}->${snap.rightSpine[i + 1]}`);
        }

        // Draw edges first
        for (const node of nodes) {
            const p = coords.get(node.id);
            for (const childId of [node.left, node.right]) {
                if (childId === null) continue;
                const c = coords.get(childId);
                const key = `${node.id}->${childId}`;
                const isLE = leftEdgeSet.has(key);
                const isRE = rightEdgeSet.has(key);
                const bothPerf = snap.perfectNodes.has(node.id) && snap.perfectNodes.has(childId);
                let stroke = PALETTE.borderStrong;
                let width = 1.6;
                if (isLE) { stroke = PALETTE.tealBright; width = 3.2; }
                else if (isRE) { stroke = PALETTE.indigo; width = 3.2; }
                else if (bothPerf) { stroke = PALETTE.emerald; width = 2.0; }

                svg.appendChild(svgEl("line", { x1: p.cx, y1: p.cy, x2: c.cx, y2: c.cy, stroke, "stroke-width": width, "stroke-linecap": "round" }));
            }
        }

        // Draw nodes
        for (const node of nodes) {
            const { cx, cy, r } = coords.get(node.id);
            const isActive = snap.activeRoot === node.id;
            const isLeft = leftSpineSet.has(node.id);
            const isRight = rightSpineSet.has(node.id);
            const isPerf = snap.perfectNodes.has(node.id);
            const isCounted = snap.countedNodes.has(node.id);
            const isCurPerf = snap.currentPerfectNodes.has(node.id);

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;

            if (isCounted) { fill = PALETTE.card; border = PALETTE.borderStrong; fg = PALETTE.textMuted; }
            if (isPerf) { fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.7; }
            if (isLeft && !isActive) { fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 2.0; }
            if (isRight && !isActive) { fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.indigo; bw = 2.0; }
            if (isCurPerf && !isActive) { fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.0; }

            if (isActive) {
                const haloColor = snap.activeTone === "emerald" ? PALETTE.emeraldGlow : PALETTE.brassGlow;
                svg.appendChild(svgEl("circle", { cx, cy, r: r + 5, fill: "none", stroke: haloColor, "stroke-width": 4.5 }));
                fill = snap.activeTone === "emerald" ? PALETTE.emeraldBg : PALETTE.brassBg;
                border = snap.activeTone === "emerald" ? PALETTE.emerald : PALETTE.brass;
                fg = snap.activeTone === "emerald" ? PALETTE.emerald : PALETTE.brassBright;
                bw = 2.4;
            }

            svg.appendChild(svgEl("circle", { cx, cy, r, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: cx,
                        y: cy,
                        fill: fg,
                        "font-family": FONT_MONO,
                        "font-size": fitFontSize(String(node.id), r * 1.45, maxDepth <= 2 ? 13 : 10.5, 8.5, true),
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    String(node.id)
                )
            );
        }

        // Badge under active root if shortcut triggered
        if (snap.shortcutBadge && snap.activeRoot !== null && coords.has(snap.activeRoot)) {
            const p = coords.get(snap.activeRoot);
            drawPill(svg, p.cx, Math.max(treeY + 40, p.cy - p.r - 16), 132, 22, snap.shortcutBadge, {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 10.5,
                fontWeight: 700,
            });
        }
    }

    // Middle Left Card: Call Stack & Spine Comparison
    drawCard(svg, 32, midY, 444, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE CALL STACK (countNodes)"));

    const stack = snap.callStack;
    const shown = stack.slice(-5);
    if (shown.length === 0) {
        drawCard(svg, 52, midY + 46, 404, 124, PALETTE.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 254, y: midY + 108, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.done ? "Call stack unwound — result returned" : "Ready to call countNodes(root)"));
    } else {
        const startIdx = Math.max(0, stack.length - shown.length);
        for (let i = 0; i < shown.length; i += 1) {
            const frame = shown[i];
            const y = midY + 38 + i * 28;
            const isTop = i === shown.length - 1;
            drawCard(
                svg,
                52,
                y,
                404,
                24,
                isTop ? (frame.tone === "emerald" ? PALETTE.emerald : PALETTE.brass) : PALETTE.border,
                isTop ? 1.5 : 1.0,
                isTop ? (frame.tone === "emerald" ? PALETTE.emeraldBg : PALETTE.brassBg) : PALETTE.cardInner,
                6
            );
            const indent = Math.min(24, (startIdx + i) * 6);
            svg.appendChild(
                svgEl(
                    "text",
                    { x: 64 + indent, y: y + 12, fill: isTop ? PALETTE.text : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": isTop ? 700 : 500, "dominant-baseline": "central" },
                    frame.label
                )
            );
            if (frame.status) {
                svg.appendChild(
                    svgEl(
                        "text",
                        { x: 444, y: y + 12, fill: frame.tone === "emerald" ? PALETTE.emerald : frame.tone === "brass" ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" },
                        frame.status
                    )
                );
            }
        }
    }

    // Middle Right Card: Height Check & Return Formula
    drawCard(svg, 492, midY, 396, midH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 512, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "HEIGHT CHECK & RESULT"));

    drawCard(svg, 512, midY + 40, 170, 46, PALETTE.teal, 1.3, PALETTE.tealBg, 8);
    svg.appendChild(svgEl("text", { x: 597, y: midY + 54, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "leftH"));
    svg.appendChild(svgEl("text", { x: 597, y: midY + 72, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.leftH === null ? "-" : String(snap.leftH)));

    drawCard(svg, 698, midY + 40, 170, 46, PALETTE.indigo, 1.3, PALETTE.indigoBg, 8);
    svg.appendChild(svgEl("text", { x: 783, y: midY + 54, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "rightH"));
    svg.appendChild(svgEl("text", { x: 783, y: midY + 72, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.rightH === null ? "-" : String(snap.rightH)));

    drawCard(svg, 512, midY + 96, 356, 36, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 690, y: midY + 114, fill: snap.actionColor || PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 336, 12, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.actionText));

    const retLabel = snap.done ? `return ${snap.finalCount}` : `shortcuts saved: ${snap.shortcutCalls}`;
    drawPill(svg, 690, midY + 158, 224, 34, retLabel, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
    });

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
                    host.appendChild(renderCompleteTreeSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 222,
    title: "222. Count Complete Tree Nodes — Spine Height Recursion",
    subtitle: "Compares leftmost and rightmost spine heights; whenever equal, returns $2^h - 1$ without traversing interior nodes.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (n = 6)", input: { count: 6 } },
        { name: "Asymmetric (n = 12)", input: { count: 12 } },
        { name: "Perfect (n = 15)", input: { count: 15 } },
        { name: "Empty (n = 0)", input: { count: 0 } },
    ],
    fields: [
        {
            key: "count",
            label: "n (number of nodes in complete tree, 0 to 31)",
            type: "number",
            placeholder: "6",
        },
    ],
    code: [
        "int leftHeight(TreeNode* root) {",
        "    if (root)",
        "        return leftHeight(root->left) + 1;",
        "    else",
        "        return 0;",
        "}",
        "",
        "int rightHeight(TreeNode* root) {",
        "    if (root)",
        "        return rightHeight(root->right) + 1;",
        "    else",
        "        return 0;",
        "}",
        "",
        "int countNodes(TreeNode* root) {",
        "    int leftH = leftHeight(root);",
        "    int rightH = rightHeight(root);",
        "",
        "    if (leftH == rightH)",
        "        return pow(2, leftH) - 1;",
        "    else",
        "        return countNodes(root->left) + countNodes(root->right) + 1;",
        "}",
    ],
    randomInput() {
        return { count: 3 + Math.floor(Math.random() * 19) };
    },
    trace(input) {
        const n = Number(input?.count);
        if (!Number.isInteger(n) || n < 0 || n > 31) {
            throw new Error("Please enter an integer n between 0 and 31.");
        }

        const { nodes, byId, maxDepth } = buildCompleteTree(n);
        const steps = [];
        const perfectNodes = new Set();
        const countedNodes = new Set();
        const callStack = [];
        let shortcutCalls = 0;

        const base = () => ({
            n,
            nodes,
            byId,
            maxDepth,
            perfectNodes: new Set(perfectNodes),
            countedNodes: new Set(countedNodes),
            currentPerfectNodes: new Set(),
            callStack: callStack.map((f) => ({ ...f })),
            shortcutCalls,
            done: false,
            finalCount: n,
            shortcutBadge: null,
        });

        steps.push(
            makeStep(
                `Start countNodes(${n > 0 ? "node 1" : "nullptr"})`,
                "A complete binary tree is perfect whenever its leftmost and rightmost spine heights match.",
                {
                    ...base(),
                    badgeText: "START",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    activeRoot: n > 0 ? 1 : null,
                    activeTone: "brass",
                    leftSpine: [],
                    rightSpine: [],
                    leftH: null,
                    rightH: null,
                    actionText: "Measure leftHeight(root) & rightHeight(root)",
                    actionColor: PALETTE.textMuted,
                }
            )
        );

        function dfs(rootId) {
            const label = rootId === null ? "countNodes(nullptr)" : `countNodes(${rootId})`;
            callStack.push({ label, status: "measuring", tone: "brass" });

            const leftSpine = rootId === null ? [] : getLeftSpine(byId, rootId);
            const rightSpine = rootId === null ? [] : getRightSpine(byId, rootId);
            const leftH = leftSpine.length;
            const rightH = rightSpine.length;

            if (leftH === rightH) {
                const subCount = Math.pow(2, leftH) - 1;
                const subSet = rootId === null ? new Set() : getSubtreeIds(byId, rootId);
                subSet.forEach((id) => {
                    perfectNodes.add(id);
                    countedNodes.add(id);
                });
                if (leftH >= 2) shortcutCalls += 1;

                callStack[callStack.length - 1].status = `== -> ${subCount}`;
                callStack[callStack.length - 1].tone = "emerald";

                steps.push(
                    makeStep(
                        `${label}: leftH=${leftH} == rightH=${rightH} -> return ${subCount}`,
                        leftH === 0
                            ? "Empty subtree: pow(2, 0) - 1 = 0."
                            : `Perfect subtree rooted at node ${rootId}! Formula pow(2, ${leftH}) - 1 = ${subCount} skips interior traversal.`,
                        {
                            ...base(),
                            currentPerfectNodes: subSet,
                            badgeText: "PERFECT SUBTREE",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            activeRoot: rootId,
                            activeTone: "emerald",
                            leftSpine,
                            rightSpine,
                            leftH,
                            rightH,
                            shortcutBadge: leftH > 0 ? `2^${leftH} - 1 = ${subCount}` : null,
                            actionText: `pow(2, ${leftH}) - 1 = ${subCount} (shortcut!)`,
                            actionColor: PALETTE.emerald,
                        }
                    )
                );

                callStack.pop();
                return subCount;
            }

            callStack[callStack.length - 1].status = `${leftH} != ${rightH}`;
            callStack[callStack.length - 1].tone = "brass";
            const node = byId.get(rootId);

            steps.push(
                makeStep(
                    `${label}: leftH=${leftH} != rightH=${rightH} -> recurse`,
                    `Outer heights differ (${leftH} vs ${rightH}), so recurse on left (${node.left ?? "null"}) and right (${node.right ?? "null"}) plus 1.`,
                    {
                        ...base(),
                        badgeText: "RECURSE",
                        badgeTone: "brass",
                        badgeIcon: "down",
                        activeRoot: rootId,
                        activeTone: "brass",
                        leftSpine,
                        rightSpine,
                        leftH,
                        rightH,
                        actionText: `count(${node.left ?? "null"}) + count(${node.right ?? "null"}) + 1`,
                        actionColor: PALETTE.brassBright,
                    }
                )
            );

            const lc = dfs(node.left);
            const rc = dfs(node.right);
            const total = lc + rc + 1;
            countedNodes.add(rootId);

            callStack[callStack.length - 1].status = `${lc}+${rc}+1 = ${total}`;
            callStack[callStack.length - 1].tone = "emerald";

            steps.push(
                makeStep(
                    `${label} combines: ${lc} + ${rc} + 1 = ${total}`,
                    `Returned ${lc} from left child and ${rc} from right child, adding 1 for node ${rootId}.`,
                    {
                        ...base(),
                        badgeText: "COMBINE",
                        badgeTone: "teal",
                        badgeIcon: null,
                        activeRoot: rootId,
                        activeTone: "emerald",
                        leftSpine: [],
                        rightSpine: [],
                        leftH,
                        rightH,
                        actionText: `${lc} + ${rc} + 1 = ${total}`,
                        actionColor: PALETTE.tealBright,
                    }
                )
            );

            callStack.pop();
            return total;
        }

        const total = dfs(n > 0 ? 1 : null);

        steps.push(
            makeStep(
                `Complete: total nodes = ${total}`,
                `Counted all ${total} nodes in O((log n)^2) time using perfect-subtree shortcuts.`,
                {
                    ...base(),
                    done: true,
                    finalCount: total,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    activeRoot: null,
                    activeTone: "emerald",
                    leftSpine: [],
                    rightSpine: [],
                    leftH: n > 0 ? getLeftSpine(byId, 1).length : 0,
                    rightH: n > 0 ? getRightSpine(byId, 1).length : 0,
                    actionText: `return ${total}`,
                    actionColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps.at(-1), { result: total, computationComplete: true });
        return steps;
    },
};
