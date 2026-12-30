/**
 * Interactive obsidian atelier SVG visualization for LeetCode #108:
 * Convert Sorted Array to Binary Search Tree.
 * Grounded strictly in `0/108. Convert Sorted Array to Binary Search Tree.md`:
 *   - buildBalancedBST(nums, left, right)
 *   - if (left > right) return NULL;
 *   - int mid = left + (right - left) / 2;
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

function renderSvg(snap) {
    const { nums } = snap;
    const n = nums.length;
    const W = 920;

    const topY = 58;
    const topH = 148;
    const midY = topY + topH + 12;
    const maxDepth = Math.max(0, snap.maxPossibleDepth);
    const midH = Math.max(256, Math.min(340, 92 + (maxDepth + 1) * 58));
    const botY = midY + midH + 12;
    const botH = 62;
    const H = botY + botH + 20;

    const svg = createAtelierCanvas(W, H, `Sorted Array to BST state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "108. Sorted Array to BST",
        subtitle: "|  mid = left + (right - left) / 2  |  Height-Balanced",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width: W,
    });

    // Top Card: Sorted array with [left..right] highlight & mid pointer
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums (sorted)"));
    drawPill(svg, 782, topY + 20, 166, 22, snap.left !== null ? `range = [${snap.left}, ${snap.right}]` : "range = done", {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5,
    });

    const gap = n <= 7 ? 12 : n <= 11 ? 8 : 5;
    const tileW = Math.max(36, Math.min(78, Math.floor((760 - (n - 1) * gap) / Math.max(1, n))));
    const tileH = 44;
    const totalW = n * tileW + Math.max(0, n - 1) * gap;
    const startX = (W - totalW) / 2;
    const tileY = topY + 62;
    const tileCx = (i) => startX + i * (tileW + gap) + tileW / 2;

    if (snap.left !== null && snap.right !== null && snap.left <= snap.right) {
        const bx = startX + snap.left * (tileW + gap) - 6;
        const bw = (snap.right - snap.left + 1) * tileW + (snap.right - snap.left) * gap + 12;
        svg.appendChild(svgEl("rect", { x: bx, y: tileY - 6, width: bw, height: tileH + 12, rx: 11, fill: "none", stroke: PALETTE.brass, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
    }

    for (let i = 0; i < n; i += 1) {
        const x = startX + i * (tileW + gap);
        const cx = x + tileW / 2;
        const isPlaced = snap.placedIdx.has(i);
        const isMid = snap.mid === i;
        const inRange = snap.left !== null && snap.right !== null && i >= snap.left && i <= snap.right;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isMid) {
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: tileY - 3.5, width: tileW + 7, height: tileH + 7, rx: 11, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.2;
        } else if (isPlaced) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.5;
        } else if (inRange && snap.mid !== null && i < snap.mid) {
            fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 1.6;
        } else if (inRange && snap.mid !== null && i > snap.mid) {
            fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.indigo; bw = 1.6;
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 8, fill, stroke: border, "stroke-width": bw }));
        const valStr = String(nums[i]);
        svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, tileW - 10, 15.5, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH + 14, fill: isMid ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));

        if (isMid) {
            drawPill(svg, cx, tileY - 22, 66, 18, `mid = ${i}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.8 });
            drawVectorIcon(svg, cx, tileY - 8, "down", PALETTE.brass, 0.72);
        }
    }

    // Middle Left Card: Constructed Balanced BST (aligned horizontally by array index)
    const treeX = 32;
    const treeW = 564;
    drawCard(svg, treeX, midY, treeW, midH);
    svg.appendChild(svgEl("text", { x: treeX + 20, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "HEIGHT-BALANCED BST"));
    drawPill(svg, treeX + treeW - 64, midY + 20, 96, 20, `${snap.nodes.length} / ${n} nodes`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    const nodeR = n <= 7 ? 21 : n <= 11 ? 18 : 14.5;
    const colX = (idx) => (n === 1 ? treeX + treeW / 2 : treeX + 42 + (idx / (n - 1)) * (treeW - 84));
    const levelGap = maxDepth === 0 ? 0 : Math.min(58, (midH - 96) / Math.max(1, maxDepth));
    const rowY = (d) => (maxDepth === 0 ? midY + midH / 2 + 12 : midY + 64 + d * levelGap);

    const nodePos = new Map();
    for (const nd of snap.nodes) {
        nodePos.set(nd.idx, { ...nd, x: colX(nd.idx), y: rowY(nd.depth) });
    }

    // Subtle projection line from active mid in array down to new node
    if (snap.mid !== null && nodePos.has(snap.mid)) {
        const targetNode = nodePos.get(snap.mid);
        svg.appendChild(svgEl("line", {
            x1: tileCx(snap.mid), y1: topY + topH + 2,
            x2: targetNode.x, y2: targetNode.y - nodeR - 4,
            stroke: PALETTE.brass, "stroke-width": 1.3, "stroke-dasharray": "4 4", opacity: 0.55,
        }));
    }

    // Edges
    for (const nd of nodePos.values()) {
        if (nd.parentIdx !== null && nodePos.has(nd.parentIdx)) {
            const p = nodePos.get(nd.parentIdx);
            svg.appendChild(svgEl("line", {
                x1: p.x, y1: p.y, x2: nd.x, y2: nd.y,
                stroke: snap.phase === "done" ? PALETTE.emerald : nd.idx === snap.mid ? PALETTE.brass : PALETTE.borderStrong,
                "stroke-width": nd.idx === snap.mid ? 2.4 : 1.7,
            }));
        }
    }

    // Nodes
    for (const nd of nodePos.values()) {
        const isActive = nd.idx === snap.mid;
        const isDone = snap.phase === "done";
        const fill = isDone ? PALETTE.emeraldBg : isActive ? PALETTE.brassBg : PALETTE.tealBg;
        const border = isDone ? PALETTE.emerald : isActive ? PALETTE.brass : PALETTE.teal;
        const fg = isDone ? PALETTE.emerald : isActive ? PALETTE.brassBright : PALETTE.text;
        if (isActive) {
            svg.appendChild(svgEl("circle", { cx: nd.x, cy: nd.y, r: nodeR + 5, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4.5 }));
        }
        svg.appendChild(svgEl("circle", { cx: nd.x, cy: nd.y, r: nodeR, fill, stroke: border, "stroke-width": isActive ? 2.2 : 1.5 }));
        const valStr = String(nd.val);
        svg.appendChild(svgEl("text", { x: nd.x, y: nd.y, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, nodeR * 1.6, 13, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
    }

    // Middle Right Card: Active Frame & Stack
    const sideX = 608;
    const sideW = 280;
    drawCard(svg, sideX, midY, sideW, midH);
    svg.appendChild(svgEl("text", { x: sideX + 18, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "MIDPOINT & CALL STACK"));

    const formulaText = snap.mid !== null ? `${snap.left} + (${snap.right} - ${snap.left}) / 2 = ${snap.mid}` : snap.phase === "null" ? `left (${snap.left}) > right (${snap.right}) -> NULL` : "buildBalancedBST done";
    drawCard(svg, sideX + 14, midY + 40, sideW - 28, 36, snap.phase === "null" ? PALETTE.borderStrong : PALETTE.brass, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: sideX + sideW / 2, y: midY + 58, fill: snap.phase === "null" ? PALETTE.textMuted : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(formulaText, sideW - 44, 11.5, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, formulaText));

    const stackFrames = snap.stack.slice(-5);
    stackFrames.forEach((f, i) => {
        const fy = midY + 90 + i * 28;
        const isTop = i === stackFrames.length - 1;
        drawCard(svg, sideX + 14, fy, sideW - 28, 23, isTop ? PALETTE.teal : PALETTE.border, isTop ? 1.4 : 1, isTop ? PALETTE.tealBg : PALETTE.cardInner, 6);
        const lbl = `[${f.left}, ${f.right}]  ->  mid = ${f.mid}`;
        svg.appendChild(svgEl("text", { x: sideX + 24, y: fy + 11.5, fill: isTop ? PALETTE.tealBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": isTop ? 700 : 500, "dominant-baseline": "central" }, lbl));
    });

    // Bottom Summary Card
    drawCard(svg, 32, botY, 856, botH, snap.phase === "done" ? PALETTE.emerald : PALETTE.border, snap.phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: botY + botH / 2, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STATUS"));
    drawPill(svg, 210, botY + botH / 2, 184, 30, snap.phase === "done" ? "BALANCED BST READY" : `HEIGHT <= ${maxDepth + 1}`, {
        fill: snap.phase === "done" ? PALETTE.emeraldBg : PALETTE.tealBg,
        border: snap.phase === "done" ? PALETTE.emerald : PALETTE.teal,
        fg: snap.phase === "done" ? PALETTE.emerald : PALETTE.tealBright,
        icon: snap.phase === "done" ? "check" : null, fontSize: 10.5,
    });
    svg.appendChild(svgEl("text", { x: 868, y: botY + botH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(log n) stack"));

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
    id: 108,
    title: "108. Convert Sorted Array to Binary Search Tree",
    subtitle: "Picks the overflow-safe midpoint `mid = left + (right - left) / 2` as root for every subarray.",
    stageOnly: true,
    presets: [
        { name: "LeetCode Example", input: { nums: [-10, -3, 0, 5, 9] } },
        { name: "Even Length (6)", input: { nums: [1, 2, 3, 4, 5, 6] } },
        { name: "Perfect Tree (7)", input: { nums: [-7, -3, 0, 2, 5, 8, 12] } },
        { name: "Two Elements", input: { nums: [1, 3] } },
    ],
    fields: [
        { key: "nums", label: "nums (sorted ascending)", type: "array", placeholder: "-10, -3, 0, 5, 9" },
    ],
    code: [
        "TreeNode* buildBalancedBST(vector<int>& nums, int left, int right) {",
        "    if (left > right)",
        "        return NULL;",
        "",
        "    int mid = left + (right - left) / 2;",
        "    return new TreeNode(",
        "        nums[mid],",
        "        buildBalancedBST(nums, left, mid - 1),",
        "        buildBalancedBST(nums, mid + 1, right)",
        "    );",
        "}",
    ],
    randomInput() {
        const count = 4 + Math.floor(Math.random() * 8);
        const nums = [];
        let cur = -12 + Math.floor(Math.random() * 8);
        for (let i = 0; i < count; i += 1) {
            cur += 1 + Math.floor(Math.random() * 5);
            nums.push(cur);
        }
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 15) {
            throw new Error("Please enter at most 15 elements for clear visualization.");
        }
        if (!nums.every(Number.isInteger)) {
            throw new Error("All elements in nums must be integers.");
        }
        for (let i = 1; i < nums.length; i += 1) {
            if (nums[i] < nums[i - 1]) {
                throw new Error("nums must be sorted in ascending order.");
            }
        }

        const maxPossibleDepth = Math.floor(Math.log2(nums.length));
        const steps = [];
        const nodes = [];
        const placedIdx = new Set();
        const stack = [];

        const cloneNodes = () => nodes.map((nd) => ({ ...nd }));
        const cloneStack = () => stack.map((f) => ({ ...f }));

        steps.push(
            makeStep(
                `Start buildBalancedBST(0, ${nums.length - 1})`,
                "Repeatedly split the sorted range at its midpoint to guarantee height balance.",
                {
                    nums, badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                    phase: "init", left: 0, right: nums.length - 1, mid: null,
                    nodes: [], placedIdx: new Set(), stack: [], maxPossibleDepth,
                }
            )
        );

        function build(left, right, parentIdx, depth) {
            if (left > right) {
                steps.push(
                    makeStep(
                        `Base case: left (${left}) > right (${right})`,
                        "Empty range returns NULL.",
                        {
                            nums, badgeText: "RETURN NULL", badgeTone: "neutral", badgeIcon: null,
                            phase: "null", left, right, mid: null,
                            nodes: cloneNodes(), placedIdx: new Set(placedIdx), stack: cloneStack(), maxPossibleDepth,
                        }
                    )
                );
                return;
            }
            const mid = left + Math.floor((right - left) / 2);
            stack.push({ left, right, mid });
            nodes.push({ idx: mid, val: nums[mid], parentIdx, depth });
            placedIdx.add(mid);

            steps.push(
                makeStep(
                    `Create node ${nums[mid]} at mid = ${mid}`,
                    `Range [${left}, ${right}] splits into [${left}, ${mid - 1}] and [${mid + 1}, ${right}].`,
                    {
                        nums, badgeText: `MID = ${mid}`, badgeTone: "brass", badgeIcon: null,
                        phase: "create", left, right, mid,
                        nodes: cloneNodes(), placedIdx: new Set(placedIdx), stack: cloneStack(), maxPossibleDepth,
                    }
                )
            );

            build(left, mid - 1, mid, depth + 1);
            build(mid + 1, right, mid, depth + 1);
            stack.pop();
        }

        build(0, nums.length - 1, null, 0);

        steps.push(
            makeStep(
                "Complete: height-balanced BST built",
                `Placed all ${nums.length} sorted elements into a BST of height ${maxPossibleDepth + 1}.`,
                {
                    nums, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    phase: "done", left: null, right: null, mid: null,
                    nodes: cloneNodes(), placedIdx: new Set(placedIdx), stack: [], maxPossibleDepth,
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
