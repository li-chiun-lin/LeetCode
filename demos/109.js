/**
 * Interactive obsidian atelier SVG visualization for LeetCode #109:
 * Convert Sorted List to Binary Search Tree.
 * Grounded strictly in `0/109. Convert Sorted List to Binary Search Tree.md`:
 *   - Fast/slow pointer scan: fast = fast->next->next, prevSlow = slow, slow = slow->next
 *   - Sever link in-place: if (prevSlow) prevSlow->next = NULL
 *   - Recurse on sortedListToBST(head) and sortedListToBST(slow->next)
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderSvg(snap) {
    const { values } = snap;
    const n = values.length;
    const W = 920;

    const topY = 58;
    const topH = 162;
    const midY = topY + topH + 12;
    const maxDepth = Math.max(0, snap.maxPossibleDepth);
    const midH = Math.max(248, Math.min(330, 90 + (maxDepth + 1) * 56));
    const botY = midY + midH + 12;
    const botH = 62;
    const H = botY + botH + 20;

    const svg = createAtelierCanvas(W, H, `Sorted List to BST state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "109. Sorted List to BST",
        subtitle: "|  Fast / Slow Midpoint  |  Sever prevSlow->next",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Top Card: Singly linked list with live pointers and cut edges
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "head -> ... -> NULL"));
    drawPill(svg, 608, topY + 20, 88, 18, "fast (+2)", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontSize: 9.2 });
    drawPill(svg, 706, topY + 20, 88, 18, "slow (+1)", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 9.2 });
    drawPill(svg, 808, topY + 20, 96, 18, "prevSlow", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontSize: 9.2 });

    const nodeW = n <= 6 ? 70 : n <= 9 ? 54 : 42;
    const arrowGap = n <= 6 ? 32 : n <= 9 ? 24 : 18;
    const nodeH = 40;
    const totalListW = n * nodeW + Math.max(0, n - 1) * arrowGap;
    const startX = (W - totalListW) / 2;
    const listY = topY + 66;
    const cellX = (i) => startX + i * (nodeW + arrowGap);

    if (n === 0) {
        svg.appendChild(svgEl("text", { x: W / 2, y: listY + nodeH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "head == NULL  ->  return NULL"));
    } else {
        // Active sublist frame
        if (snap.subLo !== null && snap.subHi !== null) {
            const fx = cellX(snap.subLo) - 6;
            const fw = cellX(snap.subHi) + nodeW - cellX(snap.subLo) + 12;
            svg.appendChild(svgEl("rect", { x: fx, y: listY - 6, width: fw, height: nodeH + 12, rx: 10, fill: "none", stroke: PALETTE.brass, "stroke-width": 1.3, "stroke-dasharray": "4 3", opacity: 0.8 }));
        }

        // Links between adjacent list nodes
        for (let i = 0; i < n - 1; i += 1) {
            const x1 = cellX(i) + nodeW + 2;
            const x2 = cellX(i + 1) - 2;
            const cy = listY + nodeH / 2;
            const isCut = snap.cuts.has(i);
            const isJustCut = snap.justCutIdx === i;
            if (isCut) {
                svg.appendChild(svgEl("line", { x1, y1: cy, x2, y2: cy, stroke: PALETTE.crimson, "stroke-width": 1.6, "stroke-dasharray": "3 3", opacity: isJustCut ? 1 : 0.65 }));
                drawVectorIcon(svg, (x1 + x2) / 2, cy, "cross", PALETTE.crimsonBright, isJustCut ? 1.0 : 0.78);
            } else {
                drawArrowSegment(svg, [x1, cy], [x2, cy], PALETTE.borderStrong, { width: 1.8, headLen: 6.5, headHalfW: 3.6 });
            }
        }

        // List nodes
        for (let i = 0; i < n; i += 1) {
            const x = cellX(i);
            const cx = x + nodeW / 2;
            const isBuilt = snap.builtIdx.has(i);
            const isSlow = snap.slow === i;
            const isPrev = snap.prevSlow === i;
            const isFast = snap.fast === i;
            const inSub = snap.subLo !== null && snap.subHi !== null && i >= snap.subLo && i <= snap.subHi;

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let bw = 1.2;

            if (isBuilt) {
                fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.5;
            } else if (isSlow) {
                svg.appendChild(svgEl("rect", { x: x - 3, y: listY - 3, width: nodeW + 6, height: nodeH + 6, rx: 10, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
                fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.1;
            } else if (isPrev) {
                fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 1.7;
            } else if (isFast) {
                fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.indigo; bw = 1.7;
            } else if (inSub) {
                fill = PALETTE.card; border = PALETTE.borderStrong; fg = PALETTE.text; bw = 1.4;
            }

            svg.appendChild(svgEl("rect", { x, y: listY, width: nodeW, height: nodeH, rx: 8, fill, stroke: border, "stroke-width": bw }));
            const valStr = String(values[i]);
            svg.appendChild(svgEl("text", { x: cx, y: listY + nodeH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, nodeW - 8, 14, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));

            // Top pointer tags (fast / slow)
            const topTags = [];
            if (isSlow) topTags.push({ text: "slow", bg: PALETTE.brassBg, bd: PALETTE.brass, fg: PALETTE.brassBright });
            if (isFast) topTags.push({ text: "fast", bg: PALETTE.indigoBg, bd: PALETTE.indigo, fg: PALETTE.indigo });
            if (topTags.length === 1) {
                const tg = topTags[0];
                drawPill(svg, cx, listY - 19, 44, 16, tg.text, { fill: tg.bg, border: tg.bd, fg: tg.fg, fontFamily: FONT_MONO, fontSize: 9.2 });
            } else if (topTags.length === 2) {
                drawPill(svg, cx, listY - 17, 46, 15, "s / f", { fill: PALETTE.brassBg, border: PALETTE.indigo, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 8.8 });
            }

            // Bottom pointer tag (prevSlow)
            if (isPrev) {
                drawPill(svg, cx, listY + nodeH + 18, 60, 16, "prevSlow", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 8.8 });
            }
        }
    }

    // Middle Left Card: Constructed BST
    const treeX = 32;
    const treeW = 556;
    drawCard(svg, treeX, midY, treeW, midH);
    svg.appendChild(svgEl("text", { x: treeX + 20, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "HEIGHT-BALANCED BST"));
    drawPill(svg, treeX + treeW - 64, midY + 20, 96, 20, `${snap.nodes.length} / ${n} nodes`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    if (snap.nodes.length > 0) {
        const nodeR = n <= 7 ? 20 : n <= 10 ? 17 : 14;
        const colX = (idx) => (n === 1 ? treeX + treeW / 2 : treeX + 42 + (idx / (n - 1)) * (treeW - 84));
        const levelGap = maxDepth === 0 ? 0 : Math.min(56, (midH - 96) / Math.max(1, maxDepth));
        const rowY = (d) => (maxDepth === 0 ? midY + midH / 2 + 12 : midY + 64 + d * levelGap);
        const pos = new Map();
        for (const nd of snap.nodes) pos.set(nd.idx, { ...nd, x: colX(nd.idx), y: rowY(nd.depth) });

        for (const nd of pos.values()) {
            if (nd.parentIdx !== null && pos.has(nd.parentIdx)) {
                const p = pos.get(nd.parentIdx);
                svg.appendChild(svgEl("line", {
                    x1: p.x, y1: p.y, x2: nd.x, y2: nd.y,
                    stroke: snap.phase === "done" ? PALETTE.emerald : nd.idx === snap.activeTreeIdx ? PALETTE.brass : PALETTE.borderStrong,
                    "stroke-width": nd.idx === snap.activeTreeIdx ? 2.4 : 1.7,
                }));
            }
        }
        for (const nd of pos.values()) {
            const isAct = nd.idx === snap.activeTreeIdx;
            const isDone = snap.phase === "done";
            if (isAct) svg.appendChild(svgEl("circle", { cx: nd.x, cy: nd.y, r: nodeR + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4.5 }));
            svg.appendChild(svgEl("circle", { cx: nd.x, cy: nd.y, r: nodeR, fill: isDone ? PALETTE.emeraldBg : isAct ? PALETTE.brassBg : PALETTE.tealBg, stroke: isDone ? PALETTE.emerald : isAct ? PALETTE.brass : PALETTE.teal, "stroke-width": isAct ? 2.2 : 1.5 }));
            svg.appendChild(svgEl("text", { x: nd.x, y: nd.y, fill: isDone ? PALETTE.emerald : isAct ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(String(nd.val), nodeR * 1.6, 12.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nd.val)));
        }
    } else {
        svg.appendChild(svgEl("text", { x: treeX + treeW / 2, y: midY + midH / 2 + 10, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "Scanning for midpoint node..."));
    }

    // Middle Right Card: Pointer state & cuts summary
    const sideX = 600;
    const sideW = 288;
    drawCard(svg, sideX, midY, sideW, midH);
    svg.appendChild(svgEl("text", { x: sideX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "POINTER & SPLIT STATE"));

    const rows = [
        ["sublist", snap.subLo !== null ? `${values[snap.subLo]} .. ${values[snap.subHi]}` : "-"],
        ["fast", snap.fast !== null ? `${values[snap.fast]} (idx ${snap.fast})` : "NULL"],
        ["slow", snap.slow !== null ? `${values[snap.slow]} (idx ${snap.slow})` : "NULL"],
        ["prevSlow", snap.prevSlow !== null ? `${values[snap.prevSlow]} (idx ${snap.prevSlow})` : "NULL"],
        ["links severed", String(snap.cuts.size)],
    ];
    rows.forEach(([k, v], i) => {
        const y = midY + 42 + i * 32;
        drawCard(svg, sideX + 14, y, sideW - 28, 26, PALETTE.border, 1, PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: sideX + 24, y: y + 13, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, k));
        svg.appendChild(svgEl("text", { x: sideX + sideW - 24, y: y + 13, fill: k === "links severed" && snap.justCutIdx !== null ? PALETTE.crimsonBright : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, v));
    });

    // Bottom Card
    drawCard(svg, 32, botY, 856, botH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + botH / 2, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTION"));
    svg.appendChild(svgEl("text", { x: 118, y: botY + botH / 2, fill: snap.phase === "cut" ? PALETTE.crimsonBright : snap.phase === "done" ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerText, 530, 12, 9, true), "font-weight": 600, "dominant-baseline": "central" }, snap.footerText));
    svg.appendChild(svgEl("text", { x: 868, y: botY + botH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(n log n) time  |  O(log n) stack"));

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
    id: 109,
    title: "109. Convert Sorted List to Binary Search Tree",
    subtitle: "Finds the middle node using `fast` / `slow`, severs `prevSlow->next = NULL`, and builds left & right BST subtrees.",
    stageOnly: true,
    presets: [
        { name: "LeetCode Example", input: { values: [-10, -3, 0, 5, 9] } },
        { name: "Six Nodes", input: { values: [1, 2, 3, 4, 5, 6] } },
        { name: "Seven Nodes", input: { values: [-6, -2, 0, 3, 7, 11, 15] } },
        { name: "Two Nodes", input: { values: [2, 7] } },
    ],
    fields: [
        { key: "values", label: "Sorted linked list values", type: "array", placeholder: "-10, -3, 0, 5, 9" },
    ],
    code: [
        "TreeNode* sortedListToBST(ListNode* head) {",
        "    if (!head) return NULL;",
        "    if (!head->next) return new TreeNode(head->val);",
        "",
        "    ListNode* fast = head;",
        "    ListNode* slow = head;",
        "    ListNode* prevSlow = NULL;",
        "    while (fast && fast->next) {",
        "        fast = fast->next->next;",
        "        prevSlow = slow;",
        "        slow = slow->next;",
        "    }",
        "    if (prevSlow) prevSlow->next = NULL;",
        "    return new TreeNode(slow->val,",
        "        sortedListToBST(head), sortedListToBST(slow->next));",
        "}",
    ],
    randomInput() {
        const count = 3 + Math.floor(Math.random() * 7);
        const values = [];
        let cur = -10 + Math.floor(Math.random() * 6);
        for (let i = 0; i < count; i += 1) {
            cur += 1 + Math.floor(Math.random() * 5);
            values.push(cur);
        }
        return { values };
    },
    trace(input) {
        const values = input?.values;
        if (!Array.isArray(values)) throw new Error("values must be an array of integers.");
        if (values.length > 13) throw new Error("Please enter at most 13 list nodes for clear visualization.");
        if (!values.every(Number.isInteger)) throw new Error("All list values must be integers.");
        for (let i = 1; i < values.length; i += 1) {
            if (values[i] < values[i - 1]) throw new Error("Linked list values must be sorted in ascending order.");
        }

        const n = values.length;
        const maxPossibleDepth = n > 0 ? Math.floor(Math.log2(n)) : 0;
        const steps = [];
        const nodes = [];
        const builtIdx = new Set();
        const cuts = new Set();
        const cloneNodes = () => nodes.map((nd) => ({ ...nd }));

        if (n === 0) {
            steps.push(
                makeStep(
                    "head == NULL -> return NULL",
                    "Empty linked list yields an empty BST.",
                    {
                        values, badgeText: "EMPTY", badgeTone: "neutral", badgeIcon: null,
                        phase: "done", subLo: null, subHi: null, fast: null, slow: null, prevSlow: null,
                        cuts: new Set(), justCutIdx: null, builtIdx: new Set(), nodes: [], activeTreeIdx: null,
                        footerText: "return NULL", maxPossibleDepth: 0,
                    }
                )
            );
            Object.assign(steps.at(-1), { result: [], computationComplete: true, playbackTruncated: false });
            return steps;
        }

        function solve(lo, hi, parentIdx, depth) {
            if (lo > hi) return;
            if (lo === hi) {
                nodes.push({ idx: lo, val: values[lo], parentIdx, depth });
                builtIdx.add(lo);
                steps.push(
                    makeStep(
                        `Single node base case: ${values[lo]}`,
                        `!head->next is true, so return new TreeNode(${values[lo]}).`,
                        {
                            values, badgeText: "SINGLE NODE", badgeTone: "emerald", badgeIcon: "check",
                            phase: "leaf", subLo: lo, subHi: hi, fast: lo, slow: lo, prevSlow: null,
                            cuts: new Set(cuts), justCutIdx: null, builtIdx: new Set(builtIdx),
                            nodes: cloneNodes(), activeTreeIdx: lo,
                            footerText: `new TreeNode(${values[lo]})`, maxPossibleDepth,
                        }
                    )
                );
                return;
            }

            let fast = lo;
            let slow = lo;
            let prevSlow = null;

            steps.push(
                makeStep(
                    `Start scan on [${values[lo]} .. ${values[hi]}]`,
                    `Initialized fast = slow = ${values[lo]}, prevSlow = NULL.`,
                    {
                        values, badgeText: "SCAN INIT", badgeTone: "indigo", badgeIcon: null,
                        phase: "scan", subLo: lo, subHi: hi, fast, slow, prevSlow,
                        cuts: new Set(cuts), justCutIdx: null, builtIdx: new Set(builtIdx),
                        nodes: cloneNodes(), activeTreeIdx: null,
                        footerText: `while (fast && fast->next) on sublist [${values[lo]}..${values[hi]}]`, maxPossibleDepth,
                    }
                )
            );

            while (fast <= hi && fast + 1 <= hi) {
                fast = fast + 2 <= hi ? fast + 2 : null;
                prevSlow = slow;
                slow += 1;
                steps.push(
                    makeStep(
                        `Advance: slow -> ${values[slow]}`,
                        `Moved fast by 2 (${fast !== null ? values[fast] : "NULL"}), prevSlow = ${values[prevSlow]}, slow = ${values[slow]}.`,
                        {
                            values, badgeText: "ADVANCE", badgeTone: "brass", badgeIcon: null,
                            phase: "scan", subLo: lo, subHi: hi, fast, slow, prevSlow,
                            cuts: new Set(cuts), justCutIdx: null, builtIdx: new Set(builtIdx),
                            nodes: cloneNodes(), activeTreeIdx: null,
                            footerText: `fast=${fast !== null ? values[fast] : "NULL"}, prevSlow=${values[prevSlow]}, slow=${values[slow]}`, maxPossibleDepth,
                        }
                    )
                );
                if (fast === null) break;
            }

            let justCutIdx = null;
            if (prevSlow !== null) {
                cuts.add(prevSlow);
                justCutIdx = prevSlow;
            }
            nodes.push({ idx: slow, val: values[slow], parentIdx, depth });
            builtIdx.add(slow);

            steps.push(
                makeStep(
                    `Sever before ${values[slow]} & create BST node`,
                    `Set prevSlow->next = NULL (cutting after ${values[prevSlow]}), then create TreeNode(${values[slow]}).`,
                    {
                        values, badgeText: "CUT & SPLIT", badgeTone: "crimson", badgeIcon: "cross",
                        phase: "cut", subLo: lo, subHi: hi, fast, slow, prevSlow,
                        cuts: new Set(cuts), justCutIdx, builtIdx: new Set(builtIdx),
                        nodes: cloneNodes(), activeTreeIdx: slow,
                        footerText: `prevSlow->next = NULL  |  new TreeNode(${values[slow]})`, maxPossibleDepth,
                    }
                )
            );

            solve(lo, slow - 1, slow, depth + 1);
            solve(slow + 1, hi, slow, depth + 1);
        }

        solve(0, n - 1, null, 0);

        steps.push(
            makeStep(
                "Complete: balanced BST built from list",
                `Created all ${n} BST nodes using ${cuts.size} in-place link cuts.`,
                {
                    values, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    phase: "done", subLo: null, subHi: null, fast: null, slow: null, prevSlow: null,
                    cuts: new Set(cuts), justCutIdx: null, builtIdx: new Set(builtIdx),
                    nodes: cloneNodes(), activeTreeIdx: null,
                    footerText: `return balanced BST root (${n} nodes, ${cuts.size} cuts)`, maxPossibleDepth,
                }
            )
        );

        const playbackTruncated = steps.length > 180;
        if (playbackTruncated) steps.length = 180;
        // Inorder indices distinguish left and right children even for equal values.
        const byIndex = new Map(nodes.map(node => [node.idx, node]));
        for (const node of nodes) {
            if (node.parentIdx === null) continue;
            const parent = byIndex.get(node.parentIdx);
            parent[node.idx < node.parentIdx ? "left" : "right"] = node;
        }
        const result = [];
        const queue = [nodes[0]];
        for (const node of queue) {
            result.push(node?.val ?? null);
            if (node) queue.push(node.left, node.right);
        }
        while (result.at(-1) === null) result.pop();
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
