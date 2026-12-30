/**
 * Interactive atelier SVG visualization for LeetCode #148: Sort List.
 * Grounded strictly in `0/148. Sort List.md`:
 *   - Base case: if (!head || !head->next) return head;
 *   - Midpoint split: slow = head; fast = head->next; while (fast && fast->next) ...
 *   - Sever: rightHead = slow->next; slow->next = NULL;
 *   - Recurse: leftHead = sortList(head); rightHead = sortList(rightHead);
 *   - Merge without dummy node: pick initial mergedHead/mergedTail, loop while both non-null, attach remainder.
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function drawChain(svg, vals, cx, cy, maxW, opts = {}) {
    const {
        tone = "neutral",
        highlightIdx = -1,
        highlightTone = "brass",
        slowIdx = -1,
        fastIdx = -1,
        cutAfterIdx = -1,
        showNull = true,
        label = "",
    } = opts;

    if (label) {
        svg.appendChild(
            svgEl("text", { x: cx - maxW / 2 + 8, y: cy - 34, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, label)
        );
    }

    if (vals.length === 0) {
        drawPill(svg, cx, cy, 68, 24, "NULL", {
            fill: PALETTE.cardInner,
            border: PALETTE.border,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });
        return;
    }

    const n = vals.length;
    const gap = n <= 6 ? 22 : n <= 10 ? 15 : 10;
    const nullW = showNull ? 46 : 0;
    const nodeW = Math.min(58, Math.floor((maxW - nullW - (n - 1) * gap - (showNull ? gap : 0)) / n));
    const nodeH = 38;
    const totalW = n * nodeW + (n - 1) * gap + (showNull ? gap + nullW : 0);
    const x0 = cx - totalW / 2;
    const baseT = TONES[tone] || TONES.neutral;
    const hiT = TONES[highlightTone] || TONES.brass;

    for (let i = 0; i < n; i += 1) {
        const x = x0 + i * (nodeW + gap);
        const ncx = x + nodeW / 2;
        const isHi = i === highlightIdx;
        const t = isHi ? hiT : baseT;
        if (isHi) {
            svg.appendChild(svgEl("rect", { x: x - 3, y: cy - nodeH / 2 - 3, width: nodeW + 6, height: nodeH + 6, rx: 10, fill: "none", stroke: t.glow, "stroke-width": 3.5 }));
        }
        drawCard(svg, x, cy - nodeH / 2, nodeW, nodeH, t.border, isHi ? 2 : 1.3, t.fill, 8);
        svg.appendChild(
            svgEl("text", { x: ncx, y: cy, fill: t.fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(vals[i]), nodeW - 8, 14, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(vals[i]))
        );

        if (i === slowIdx) {
            drawPill(svg, ncx, cy - nodeH / 2 - 17, 50, 17, "slow", {
                fill: PALETTE.tealBg,
                border: PALETTE.teal,
                fg: PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
                fontWeight: 700,
            });
        }
        if (i === fastIdx) {
            drawPill(svg, ncx, cy + nodeH / 2 + 17, 50, 17, "fast", {
                fill: PALETTE.brassBg,
                border: PALETTE.brass,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
                fontWeight: 700,
            });
        }

        if (i < n - 1) {
            if (i === cutAfterIdx) {
                const cutX = x + nodeW + gap / 2;
                svg.appendChild(svgEl("line", { x1: cutX, y1: cy - 30, x2: cutX, y2: cy + 30, stroke: PALETTE.crimson, "stroke-width": 2.4, "stroke-dasharray": "5 3" }));
                drawPill(svg, cutX, cy + 40, 62, 17, "CUT", {
                    fill: PALETTE.crimsonBg,
                    border: PALETTE.crimson,
                    fg: PALETTE.crimsonBright,
                    fontSize: 9,
                });
            } else {
                drawArrowSegment(svg, [x + nodeW + 2, cy], [x + nodeW + gap - 2, cy], PALETTE.borderStrong, { width: 1.5, headLen: 5.5, headHalfW: 3.2 });
            }
        } else if (showNull) {
            drawArrowSegment(svg, [x + nodeW + 2, cy], [x + nodeW + gap - 2, cy], PALETTE.borderStrong, { width: 1.4, headLen: 5, headHalfW: 3 });
            const nx = x + nodeW + gap;
            svg.appendChild(svgEl("rect", { x: nx, y: cy - 12, width: nullW, height: 24, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "3 3" }));
            svg.appendChild(svgEl("text", { x: nx + nullW / 2, y: cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, "NULL"));
        }
    }
}

function renderSortListSvg(snap) {
    const width = 920;
    const treeH = 190;
    const stageY = 58 + treeH + 12;
    const stageH = 200;
    const botY = stageY + stageH + 12;
    const totalH = botY + 68 + 20;

    const svg = createAtelierCanvas(width, totalH, `Sort List state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "148. Sort List",
        subtitle: `|  n = ${snap.n}  |  Top-down merge sort`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Recursion Tree Card
    drawCard(svg, 32, 58, 856, treeH);
    svg.appendChild(
        svgEl("text", { x: 50, y: 76, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURSION TREE (DIVIDE & CONQUER)")
    );

    const nodes = snap.treeNodes;
    const maxDepth = Math.max(0, ...nodes.map((nd) => nd.depth));
    const levelGap = maxDepth === 0 ? 40 : Math.min(44, Math.floor(134 / Math.max(1, maxDepth)));
    const topNodeY = 104;
    const byId = new Map(nodes.map((nd) => [nd.id, nd]));
    const pos = new Map();

    // Assign x by normalized [0, 1] range inside tree card
    for (const nd of nodes) {
        const px = 54 + nd.cxNorm * 812;
        const py = topNodeY + nd.depth * levelGap;
        pos.set(nd.id, [px, py]);
    }

    // Draw edges first
    for (const nd of nodes) {
        if (nd.parentId !== null && pos.has(nd.parentId)) {
            const p0 = pos.get(nd.parentId);
            const p1 = pos.get(nd.id);
            const activeEdge = nd.id === snap.activeNodeId || nd.parentId === snap.activeNodeId;
            svg.appendChild(
                svgEl("line", {
                    x1: p0[0],
                    y1: p0[1] + 11,
                    x2: p1[0],
                    y2: p1[1] - 11,
                    stroke: activeEdge ? PALETTE.brass : PALETTE.borderStrong,
                    "stroke-width": activeEdge ? 1.8 : 1.1,
                })
            );
        }
    }

    // Draw tree pills
    for (const nd of nodes) {
        const [px, py] = pos.get(nd.id);
        const label = `[${(nd.sorted ? nd.sortedVals : nd.vals).join(",")}]`;
        const maxPillW = Math.max(46, nd.spanNorm * 790);
        const pillW = Math.min(maxPillW, Math.max(42, Math.ceil(estTextWidth(label, 9.8, true) + 14)));
        const isActive = nd.id === snap.activeNodeId;
        const isDone = nd.sorted;
        const fill = isActive ? PALETTE.brassBg : isDone ? PALETTE.emeraldBg : PALETTE.cardInner;
        const border = isActive ? PALETTE.brass : isDone ? PALETTE.emerald : PALETTE.borderStrong;
        const fg = isActive ? PALETTE.brassBright : isDone ? PALETTE.emerald : PALETTE.textMuted;
        drawPill(svg, px, py, pillW, 22, label, {
            fill,
            border,
            fg,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: isActive || isDone ? 700 : 600,
            strokeWidth: isActive ? 1.8 : 1.2,
        });
    }

    // 2. Active Stage Card
    const stageOutline = snap.badgeTone === "emerald" ? PALETTE.emerald : snap.badgeTone === "teal" ? PALETTE.teal : PALETTE.border;
    drawCard(svg, 32, stageY, 856, stageH, stageOutline, stageOutline === PALETTE.border ? 1.4 : 1.7);
    svg.appendChild(
        svgEl("text", { x: 50, y: stageY + 20, fill: PALETTE.text, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, snap.stageHeading)
    );

    if (snap.mode === "merge") {
        // Left & right halves side by side on upper lane
        drawChain(svg, snap.leftVals, 250, stageY + 74, 380, {
            tone: "indigo",
            highlightIdx: snap.leftVals.length > 0 && snap.pickSide === "left" ? 0 : -1,
            highlightTone: "brass",
            showNull: false,
            label: "leftHead",
        });
        drawChain(svg, snap.rightVals, 670, stageY + 74, 380, {
            tone: "brass",
            highlightIdx: snap.rightVals.length > 0 && snap.pickSide === "right" ? 0 : -1,
            highlightTone: "teal",
            showNull: false,
            label: "rightHead",
        });
        // Merged list on lower lane
        drawChain(svg, snap.mergedVals, 460, stageY + 152, 790, {
            tone: "emerald",
            highlightIdx: snap.mergedVals.length > 0 ? snap.mergedVals.length - 1 : -1,
            highlightTone: "teal",
            showNull: snap.showMergedNull,
            label: "mergedHead -> ... -> mergedTail",
        });
    } else {
        drawChain(svg, snap.activeVals, 460, stageY + 108, 790, {
            tone: snap.mode === "sorted" ? "emerald" : "neutral",
            slowIdx: snap.slowIdx,
            fastIdx: snap.fastIdx,
            cutAfterIdx: snap.cutAfterIdx,
            showNull: true,
        });
    }

    // 3. Bottom Decision Bar
    drawCard(svg, 32, botY, 856, 68, snap.mode === "sorted" ? PALETTE.emerald : PALETTE.border, snap.mode === "sorted" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DECISION")
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 46, fill: snap.mode === "sorted" ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.decisionText, 610, 12.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, snap.decisionText)
    );
    drawPill(svg, 780, botY + 34, 178, 30, snap.rightPill, {
        fill: snap.mode === "sorted" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.mode === "sorted" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.mode === "sorted" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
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
                    host.appendChild(renderSortListSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 148,
    title: "148. Sort List — Top-Down Merge Sort",
    subtitle:
        "Splits at `slow`/`fast` midpoint, recursively sorts both halves, and merges without a dummy node in $O(n \\log n)$ time.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { values: [4, 2, 1, 3] } },
        { name: "Example 2", input: { values: [-1, 5, 3, 4, 0] } },
        { name: "Odd Length", input: { values: [7, 3, 9, 1, 5, 2, 8] } },
        { name: "Duplicates", input: { values: [3, 1, 4, 1, 5, 9, 2, 6] } },
    ],
    fields: [
        { key: "values", label: "list values (comma-separated integers, max 12)", type: "array", placeholder: "4, 2, 1, 3" },
    ],
    code: [
        "ListNode* sortList(ListNode* head) {",
        "    if (!head || !head->next) return head;",
        "    ListNode* slow = head;",
        "    ListNode* fast = head->next;",
        "    while (fast && fast->next) {",
        "        slow = slow->next;",
        "        fast = fast->next->next;",
        "    }",
        "    ListNode* rightHead = slow->next;",
        "    slow->next = NULL;",
        "    ListNode* leftHead = sortList(head);",
        "    rightHead = sortList(rightHead);",
        "    ListNode* mergedHead = NULL; ListNode* mergedTail = NULL;",
        "    if (leftHead->val < rightHead->val) { mergedHead = mergedTail = leftHead; leftHead = leftHead->next; }",
        "    else { mergedHead = mergedTail = rightHead; rightHead = rightHead->next; }",
        "    while (leftHead && rightHead) {",
        "        if (leftHead->val < rightHead->val) { mergedTail->next = leftHead; mergedTail = leftHead; leftHead = leftHead->next; }",
        "        else { mergedTail->next = rightHead; mergedTail = rightHead; rightHead = rightHead->next; }",
        "    }",
        "    if (leftHead) mergedTail->next = leftHead;",
        "    if (rightHead) mergedTail->next = rightHead;",
        "    return mergedHead;",
        "}",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 4); // 5..8
        const values = Array.from({ length: len }, () => -15 + Math.floor(Math.random() * 36));
        return { values };
    },
    trace(input) {
        const raw = Array.isArray(input?.values) ? input.values : [];
        if (raw.length > 12) {
            throw new Error("Please enter at most 12 nodes for clear merge-tree visualization.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All node values must be integers.");
        }
        const vals = raw.slice();
        const n = vals.length;
        const steps = [];
        const treeNodes = [];
        let nextId = 0;

        const cloneTree = () =>
            treeNodes.map((nd) => ({
                ...nd,
                vals: nd.vals.slice(),
                sortedVals: nd.sortedVals ? nd.sortedVals.slice() : null,
            }));

        function sortRec(segment, depth, parentId, loNorm, hiNorm) {
            const id = nextId;
            nextId += 1;
            const node = {
                id,
                parentId,
                depth,
                cxNorm: (loNorm + hiNorm) / 2,
                spanNorm: hiNorm - loNorm,
                vals: segment.slice(),
                sorted: false,
                sortedVals: null,
            };
            treeNodes.push(node);

            if (segment.length <= 1) {
                node.sorted = true;
                node.sortedVals = segment.slice();
                steps.push(
                    makeStep(
                        `Base case: [${segment.join(", ")}]`,
                        "0 or 1 node is already sorted; return head.",
                        {
                            n,
                            treeNodes: cloneTree(),
                            activeNodeId: id,
                            mode: "sorted",
                            stageHeading: "BASE CASE",
                            activeVals: segment.slice(),
                            slowIdx: -1,
                            fastIdx: -1,
                            cutAfterIdx: -1,
                            badgeText: "BASE CASE",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            decisionText: `if (!head || !head->next) return [${segment.join(",")}]`,
                            rightPill: `depth = ${depth}`,
                        }
                    )
                );
                return segment.slice();
            }

            // Find midpoint with slow = head, fast = head->next
            let slow = 0;
            let fast = 1;
            while (fast < segment.length && fast + 1 < segment.length) {
                slow += 1;
                fast += 2;
            }
            steps.push(
                makeStep(
                    `Find midpoint of [${segment.join(", ")}]`,
                    `slow stops at index ${slow} (value ${segment[slow]}); fast started one ahead at index 1.`,
                    {
                        n,
                        treeNodes: cloneTree(),
                        activeNodeId: id,
                        mode: "split",
                        stageHeading: "FIND MIDPOINT (slow / fast)",
                        activeVals: segment.slice(),
                        slowIdx: slow,
                        fastIdx: Math.min(fast, segment.length - 1),
                        cutAfterIdx: -1,
                        badgeText: "FIND MID",
                        badgeTone: "brass",
                        badgeIcon: "right",
                        decisionText: `slow = ${segment[slow]} (idx ${slow})  |  fast stopped`,
                        rightPill: `size = ${segment.length}`,
                    }
                )
            );

            const leftSeg = segment.slice(0, slow + 1);
            const rightSeg = segment.slice(slow + 1);
            steps.push(
                makeStep(
                    `Split [${segment.join(",")}] -> [${leftSeg.join(",")}] | [${rightSeg.join(",")}]`,
                    `Set rightHead = slow->next (${rightSeg[0]}) and sever slow->next = NULL.`,
                    {
                        n,
                        treeNodes: cloneTree(),
                        activeNodeId: id,
                        mode: "split",
                        stageHeading: "SEVER AT slow->next = NULL",
                        activeVals: segment.slice(),
                        slowIdx: slow,
                        fastIdx: -1,
                        cutAfterIdx: slow,
                        badgeText: "SPLIT",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        decisionText: `left = [${leftSeg.join(",")}]   |   right = [${rightSeg.join(",")}]`,
                        rightPill: `depth = ${depth}`,
                    }
                )
            );

            const midNorm = (loNorm + hiNorm) / 2;
            const leftSorted = sortRec(leftSeg, depth + 1, id, loNorm, midNorm);
            const rightSorted = sortRec(rightSeg, depth + 1, id, midNorm, hiNorm);

            // Merge without dummy node
            const leftRem = leftSorted.slice();
            const rightRem = rightSorted.slice();
            const merged = [];

            const firstSide = leftRem[0] < rightRem[0] ? "left" : "right";
            const firstVal = firstSide === "left" ? leftRem[0] : rightRem[0];
            steps.push(
                makeStep(
                    `Merge init: pick ${firstVal} from ${firstSide}Head`,
                    `${leftRem[0]} < ${rightRem[0]} is ${firstSide === "left"}; initialize mergedHead and mergedTail to ${firstVal}.`,
                    {
                        n,
                        treeNodes: cloneTree(),
                        activeNodeId: id,
                        mode: "merge",
                        stageHeading: "MERGE INIT (NO DUMMY NODE)",
                        leftVals: leftRem.slice(),
                        rightVals: rightRem.slice(),
                        mergedVals: merged.slice(),
                        pickSide: firstSide,
                        showMergedNull: false,
                        badgeText: "MERGE INIT",
                        badgeTone: "teal",
                        badgeIcon: "down",
                        decisionText: `leftHead(${leftRem[0]}) < rightHead(${rightRem[0]}) -> ${firstSide === "left" ? "true" : "false"}`,
                        rightPill: `pick ${firstVal}`,
                    }
                )
            );
            merged.push(firstSide === "left" ? leftRem.shift() : rightRem.shift());

            while (leftRem.length > 0 && rightRem.length > 0) {
                const side = leftRem[0] < rightRem[0] ? "left" : "right";
                const val = side === "left" ? leftRem[0] : rightRem[0];
                const cmp = `${leftRem[0]} < ${rightRem[0]} -> ${side === "left" ? "true" : "false"}`;
                merged.push(side === "left" ? leftRem.shift() : rightRem.shift());
                steps.push(
                    makeStep(
                        `Append ${val} from ${side}Head`,
                        `Attached ${val} to mergedTail->next.`,
                        {
                            n,
                            treeNodes: cloneTree(),
                            activeNodeId: id,
                            mode: "merge",
                            stageHeading: "MERGE LOOP (while leftHead && rightHead)",
                            leftVals: leftRem.slice(),
                            rightVals: rightRem.slice(),
                            mergedVals: merged.slice(),
                            pickSide: "",
                            showMergedNull: false,
                            badgeText: "MERGE",
                            badgeTone: "teal",
                            badgeIcon: "down",
                            decisionText: `${cmp}  =>  append ${val}`,
                            rightPill: `merged ${merged.length}/${segment.length}`,
                        }
                    )
                );
            }

            if (leftRem.length > 0 || rightRem.length > 0) {
                const tailSide = leftRem.length > 0 ? "leftHead" : "rightHead";
                const tailVals = leftRem.length > 0 ? leftRem : rightRem;
                merged.push(...tailVals);
                steps.push(
                    makeStep(
                        `Attach remaining ${tailSide}: [${tailVals.join(", ")}]`,
                        `Splice remaining sorted tail [${tailVals.join(" -> ")}] directly onto mergedTail->next.`,
                        {
                            n,
                            treeNodes: cloneTree(),
                            activeNodeId: id,
                            mode: "merge",
                            stageHeading: "ATTACH REMAINING TAIL",
                            leftVals: [],
                            rightVals: [],
                            mergedVals: merged.slice(),
                            pickSide: "",
                            showMergedNull: true,
                            badgeText: "ATTACH TAIL",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            decisionText: `mergedTail->next = ${tailSide} ([${tailVals.join(", ")}])`,
                            rightPill: `depth = ${depth}`,
                        }
                    )
                );
            }

            node.sorted = true;
            node.sortedVals = merged.slice();
            return merged;
        }

        const result = sortRec(vals, 0, null, 0.0, 1.0);

        steps.push(
            makeStep(
                "List fully sorted",
                `Final ascending list: [${result.join(" -> ")} -> NULL].`,
                {
                    n,
                    treeNodes: cloneTree(),
                    activeNodeId: 0,
                    mode: "sorted",
                    stageHeading: "FINAL SORTED LIST",
                    activeVals: result.slice(),
                    slowIdx: -1,
                    fastIdx: -1,
                    cutAfterIdx: -1,
                    badgeText: "SORTED",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    decisionText: `return [${result.join(" -> ")}]`,
                    rightPill: "O(n log n)",
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
