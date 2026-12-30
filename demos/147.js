/**
 * Interactive atelier SVG visualization for LeetCode #147: Insertion Sort List.
 * Grounded strictly in `0/147. Insertion Sort List.md`:
 *   - Recursive post-order insertionSortList(head):
 *       if (!head || !head->next) return head;
 *       ListNode* sortedTail = insertionSortList(head->next);
 *       head->next = NULL;
 *       return insert(sortedTail, head);
 *   - Recursive insert(sortedHead, node):
 *       if (!sortedHead) return node;
 *       if (!node) return sortedHead;
 *       if (node->val < sortedHead->val) { node->next = sortedHead; return node; }
 *       sortedHead->next = insert(sortedHead->next, node);
 *       return sortedHead;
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function drawLinkedRow(svg, vals, cxArea, cy, maxW, opts = {}) {
    const {
        highlightIdx = -1,
        highlightTone = "brass",
        sortedPrefix = 0,
        nullTerm = true,
        labelAbove = null,
        labelAboveIdx = -1,
        floatingNode = null,
        floatingIdx = -1,
        compareText = null,
        compareTone = "brass",
    } = opts;

    if (vals.length === 0) {
        drawPill(svg, cxArea, cy, 88, 28, "NULL", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 12,
        });
        if (floatingNode !== null) {
            drawCard(svg, cxArea - 32, cy - 80, 64, 42, PALETTE.teal, 2, PALETTE.tealBg, 9);
            svg.appendChild(svgEl("text", { x: cxArea, y: cy - 59, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(floatingNode)));
            drawVectorIcon(svg, cxArea, cy - 26, "down", PALETTE.teal, 0.9);
        }
        return;
    }

    const n = vals.length;
    const gap = n <= 6 ? 26 : n <= 9 ? 18 : 12;
    const nullW = nullTerm ? 54 : 0;
    const nodeW = Math.min(68, Math.floor((maxW - nullW - (n - 1) * gap - (nullTerm ? gap : 0)) / n));
    const nodeH = 44;
    const totalW = n * nodeW + (n - 1) * gap + (nullTerm ? gap + nullW : 0);
    const x0 = cxArea - totalW / 2;

    for (let i = 0; i < n; i += 1) {
        const x = x0 + i * (nodeW + gap);
        const ncx = x + nodeW / 2;
        const isHi = i === highlightIdx;
        const isSorted = i < sortedPrefix;
        const t = TONES[highlightTone] || TONES.brass;

        if (isHi) {
            svg.appendChild(svgEl("rect", { x: x - 4, y: cy - nodeH / 2 - 4, width: nodeW + 8, height: nodeH + 8, rx: 12, fill: "none", stroke: t.glow, "stroke-width": 4 }));
        }

        const fill = isHi ? t.fill : isSorted ? PALETTE.emeraldBg : PALETTE.cardInner;
        const border = isHi ? t.border : isSorted ? PALETTE.emerald : PALETTE.borderStrong;
        const fg = isHi ? t.fg : isSorted ? PALETTE.emerald : PALETTE.text;
        drawCard(svg, x, cy - nodeH / 2, nodeW, nodeH, border, isHi ? 2.1 : 1.4, fill, 9);
        svg.appendChild(
            svgEl(
                "text",
                { x: ncx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(vals[i]), nodeW - 10, 16, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                String(vals[i])
            )
        );

        if (labelAbove && i === labelAboveIdx) {
            drawPill(svg, ncx, cy - nodeH / 2 - 21, 90, 19, labelAbove, {
                fill: t.fill,
                border: t.border,
                fg: t.fg,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
                fontWeight: 700,
            });
        }

        if (floatingNode !== null && i === floatingIdx) {
            const fy = cy - nodeH / 2 - 58;
            const ct = TONES[compareTone] || TONES.brass;
            drawCard(svg, ncx - 32, fy - 20, 64, 40, ct.border, 2, ct.fill, 9);
            svg.appendChild(svgEl("text", { x: ncx, y: fy, fill: ct.fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(floatingNode), 52, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(floatingNode)));
            drawVectorIcon(svg, ncx, cy - nodeH / 2 - 20, "down", ct.border, 0.85);
            if (compareText) {
                drawPill(svg, ncx, cy + nodeH / 2 + 20, Math.min(180, Math.max(96, compareText.length * 7.5 + 18)), 20, compareText, {
                    fill: ct.fill,
                    border: ct.border,
                    fg: ct.fg,
                    fontFamily: FONT_MONO,
                    fontSize: 10,
                    fontWeight: 700,
                });
            }
        }

        // Next pointer arrow
        if (i < n - 1) {
            drawArrowSegment(svg, [x + nodeW + 2, cy], [x + nodeW + gap - 2, cy], PALETTE.borderStrong, { width: 1.7, headLen: 6.5, headHalfW: 3.6 });
        } else if (nullTerm) {
            drawArrowSegment(svg, [x + nodeW + 2, cy], [x + nodeW + gap - 2, cy], PALETTE.borderStrong, { width: 1.6, headLen: 6, headHalfW: 3.4 });
            const nx = x + nodeW + gap;
            svg.appendChild(svgEl("rect", { x: nx, y: cy - 14, width: nullW, height: 28, rx: 7, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "4 3" }));
            svg.appendChild(svgEl("text", { x: nx + nullW / 2, y: cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "NULL"));
        }
    }
}

function renderInsertionSortListSvg(snap) {
    const width = 920;
    const totalH = 528;
    const svg = createAtelierCanvas(width, totalH, `Insertion Sort List state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "147. Insertion Sort List",
        subtitle: `|  n = ${snap.n}  |  Recursive post-order insert`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // Top Card: Unsorted prefix / recursion stack waiting for sortedTail
    drawCard(svg, 32, 58, 856, 134);
    svg.appendChild(
        svgEl("text", { x: 52, y: 78, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PENDING CALL FRAMES (insertionSortList)")
    );
    drawPill(svg, 816, 78, 108, 22, `depth = ${snap.stackDepth}`, {
        fill: PALETTE.indigoBg,
        border: PALETTE.indigo,
        fg: PALETTE.indigo,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });

    drawLinkedRow(svg, snap.pending, 460, 134, 790, {
        highlightIdx: snap.pending.length > 0 ? snap.pending.length - 1 : -1,
        highlightTone: "indigo",
        nullTerm: false,
        labelAbove: snap.pendingLabel || null,
        labelAboveIdx: snap.pending.length > 0 ? snap.pending.length - 1 : -1,
    });

    // Middle Card: Sorted suffix & recursive insert()
    const midOutline = snap.badgeTone === "emerald" ? PALETTE.emerald : snap.badgeTone === "teal" ? PALETTE.teal : PALETTE.border;
    drawCard(svg, 32, 204, 856, 212, midOutline, midOutline === PALETTE.border ? 1.4 : 1.8);
    svg.appendChild(
        svgEl("text", { x: 52, y: 224, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "sortedTail")
    );
    svg.appendChild(
        svgEl("text", { x: 146, y: 224, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, snap.midSubtitle)
    );

    drawLinkedRow(svg, snap.sorted, 460, 330, 800, {
        highlightIdx: snap.cursorIdx,
        highlightTone: snap.cursorTone || "brass",
        sortedPrefix: snap.allSorted ? snap.sorted.length : 0,
        nullTerm: true,
        floatingNode: snap.floatingNode,
        floatingIdx: snap.floatingIdx,
        compareText: snap.compareText,
        compareTone: snap.compareTone || "brass",
    });

    // Bottom Card: Active Call & Result
    drawCard(svg, 32, 428, 856, 78, snap.allSorted ? PALETTE.emerald : PALETTE.border, snap.allSorted ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: 452, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE CALL")
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: 478, fill: snap.allSorted ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.callSig, 500, 13.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, snap.callSig)
    );

    const outStr = `[ ${snap.sorted.join(" -> ")} ]`;
    drawPill(svg, 728, 467, 286, 36, snap.allSorted ? `return ${outStr}` : snap.detailText, {
        fill: snap.allSorted ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.allSorted ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.allSorted ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
        icon: snap.allSorted ? "check" : null,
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
                    host.appendChild(renderInsertionSortListSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 147,
    title: "147. Insertion Sort List — Recursive Insert",
    subtitle:
        "Unwinds `insertionSortList(head->next)` to the tail, detaches `head`, and recursively inserts it into `sortedTail`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { values: [4, 2, 1, 3] } },
        { name: "Example 2", input: { values: [-1, 5, 3, 4, 0] } },
        { name: "Reverse Sorted", input: { values: [5, 4, 3, 2, 1] } },
        { name: "Already Sorted", input: { values: [1, 2, 3, 4, 5] } },
    ],
    fields: [
        { key: "values", label: "list values (comma-separated integers, max 10)", type: "array", placeholder: "4, 2, 1, 3" },
    ],
    code: [
        "ListNode* insert(ListNode* sortedHead, ListNode* node) {",
        "    if (!sortedHead) return node;",
        "    if (!node) return sortedHead;",
        "    if (node->val < sortedHead->val) {",
        "        node->next = sortedHead;",
        "        return node;",
        "    }",
        "    sortedHead->next = insert(sortedHead->next, node);",
        "    return sortedHead;",
        "}",
        "ListNode* insertionSortList(ListNode* head) {",
        "    if (!head || !head->next) return head;",
        "    ListNode* sortedTail = insertionSortList(head->next);",
        "    head->next = NULL;",
        "    return insert(sortedTail, head);",
        "}",
    ],
    randomInput() {
        const len = 4 + Math.floor(Math.random() * 4); // 4..7
        const values = Array.from({ length: len }, () => -10 + Math.floor(Math.random() * 31));
        return { values };
    },
    trace(input) {
        const raw = Array.isArray(input?.values) ? input.values : [];
        if (raw.length > 10) {
            throw new Error("Please enter at most 10 nodes for clear recursion tracing.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All node values must be integers.");
        }
        const vals = raw.slice();
        const n = vals.length;
        const steps = [];

        if (n <= 1) {
            steps.push(
                makeStep(
                    "Base case: list has 0 or 1 nodes",
                    "Returned head directly without recursion.",
                    {
                        n,
                        pending: [],
                        sorted: vals.slice(),
                        stackDepth: 1,
                        badgeText: "BASE CASE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        midSubtitle: "already sorted",
                        cursorIdx: vals.length ? 0 : -1,
                        cursorTone: "emerald",
                        floatingNode: null,
                        floatingIdx: -1,
                        compareText: null,
                        allSorted: true,
                        callSig: `insertionSortList([${vals.join(",")}])`,
                        detailText: "base case",
                    }
                )
            );
            Object.assign(steps.at(-1), { result: vals.slice(), computationComplete: true, playbackTruncated: false });
            return steps;
        }

        // Phase 1: Unwind recursion down to the last node
        for (let i = 0; i < n - 1; i += 1) {
            const pending = vals.slice(0, i + 1);
            const rest = vals.slice(i + 1);
            steps.push(
                makeStep(
                    `Recurse on head->next (node ${vals[i]} waits)`,
                    `Push frame for node ${vals[i]} and recurse on [${rest.join(" -> ")}].`,
                    {
                        n,
                        pending,
                        pendingLabel: `head = ${vals[i]}`,
                        sorted: rest,
                        stackDepth: i + 1,
                        badgeText: "RECURSE",
                        badgeTone: "indigo",
                        badgeIcon: "down",
                        midSubtitle: "recursing down to tail",
                        cursorIdx: 0,
                        cursorTone: "indigo",
                        floatingNode: null,
                        floatingIdx: -1,
                        compareText: null,
                        allSorted: false,
                        callSig: `insertionSortList(${vals[i]}) -> call(${rest[0]})`,
                        detailText: `${rest.length} nodes remaining`,
                    }
                )
            );
        }

        // Base case at final node
        let sorted = [vals[n - 1]];
        steps.push(
            makeStep(
                `Base case: single node [${vals[n - 1]}]`,
                `head->next is NULL, so return [${vals[n - 1]}] as initial sortedTail.`,
                {
                    n,
                    pending: vals.slice(0, n - 1),
                    pendingLabel: `next: ${vals[n - 2]}`,
                    sorted: sorted.slice(),
                    stackDepth: n,
                    badgeText: "BASE CASE",
                    badgeTone: "teal",
                    badgeIcon: "check",
                    midSubtitle: "initial 1-node sortedTail",
                    cursorIdx: 0,
                    cursorTone: "teal",
                    floatingNode: null,
                    floatingIdx: -1,
                    compareText: null,
                    allSorted: false,
                    callSig: `return [${vals[n - 1]}]`,
                    detailText: "tail base case",
                }
            )
        );

        // Phase 2: Unwind and recursively insert each detached head
        for (let i = n - 2; i >= 0; i -= 1) {
            const nodeVal = vals[i];
            const pending = vals.slice(0, i);
            const depth = i + 1;

            steps.push(
                makeStep(
                    `Detach ${nodeVal} and call insert(sortedTail, ${nodeVal})`,
                    `Set head->next = NULL so node ${nodeVal} is isolated, then insert it into [${sorted.join(" -> ")}].`,
                    {
                        n,
                        pending,
                        pendingLabel: pending.length ? `waiting: ${pending[pending.length - 1]}` : null,
                        sorted: sorted.slice(),
                        stackDepth: depth,
                        badgeText: "DETACH",
                        badgeTone: "brass",
                        badgeIcon: "right",
                        midSubtitle: `inserting detached node ${nodeVal}`,
                        cursorIdx: 0,
                        cursorTone: "brass",
                        floatingNode: nodeVal,
                        floatingIdx: 0,
                        compareText: `insert(head=${sorted[0]}, ${nodeVal})`,
                        compareTone: "brass",
                        allSorted: false,
                        callSig: `head->next = NULL; insert(sortedTail, ${nodeVal})`,
                        detailText: `sorted size = ${sorted.length}`,
                    }
                )
            );

            let insertAt = sorted.length;
            for (let k = 0; k < sorted.length; k += 1) {
                const less = nodeVal < sorted[k];
                steps.push(
                    makeStep(
                        less ? `${nodeVal} < ${sorted[k]} — prepend here` : `${nodeVal} >= ${sorted[k]} — recurse next`,
                        less
                            ? `node->val (${nodeVal}) < sortedHead->val (${sorted[k]}): link node->next = sortedHead and return node.`
                            : `node->val (${nodeVal}) >= sortedHead->val (${sorted[k]}): advance to insert(sortedHead->next, ${nodeVal}).`,
                        {
                            n,
                            pending,
                            sorted: sorted.slice(),
                            stackDepth: depth + k + 1,
                            badgeText: less ? "PREPEND" : "ADVANCE",
                            badgeTone: less ? "teal" : "brass",
                            badgeIcon: less ? "check" : "right",
                            midSubtitle: "comparing inside insert(sortedHead, node)",
                            cursorIdx: k,
                            cursorTone: less ? "teal" : "brass",
                            floatingNode: nodeVal,
                            floatingIdx: k,
                            compareText: less ? `${nodeVal} < ${sorted[k]}  (YES)` : `${nodeVal} < ${sorted[k]}  (NO)`,
                            compareTone: less ? "teal" : "brass",
                            allSorted: false,
                            callSig: `insert(${sorted[k]}, ${nodeVal})`,
                            detailText: less ? "node->next = sortedHead" : "recurse sortedHead->next",
                        }
                    )
                );
                if (less) {
                    insertAt = k;
                    break;
                }
            }

            if (insertAt === sorted.length) {
                sorted = [...sorted, nodeVal];
                steps.push(
                    makeStep(
                        `Append ${nodeVal} at NULL terminator`,
                        `Reached !sortedHead base case; return node ${nodeVal} and link tail->next = ${nodeVal}.`,
                        {
                            n,
                            pending,
                            sorted: sorted.slice(),
                            stackDepth: depth + sorted.length,
                            badgeText: "APPEND",
                            badgeTone: "teal",
                            badgeIcon: "check",
                            midSubtitle: `inserted ${nodeVal} at end`,
                            cursorIdx: insertAt,
                            cursorTone: "teal",
                            floatingNode: null,
                            floatingIdx: -1,
                            compareText: null,
                            allSorted: false,
                            callSig: `if (!sortedHead) return ${nodeVal};`,
                            detailText: `sorted size = ${sorted.length}`,
                        }
                    )
                );
            } else {
                sorted = [...sorted.slice(0, insertAt), nodeVal, ...sorted.slice(insertAt)];
                steps.push(
                    makeStep(
                        `Linked ${nodeVal} at index ${insertAt}`,
                        `Returned updated chain [${sorted.join(" -> ")}] up the call stack.`,
                        {
                            n,
                            pending,
                            sorted: sorted.slice(),
                            stackDepth: depth,
                            badgeText: "LINKED",
                            badgeTone: "teal",
                            badgeIcon: "check",
                            midSubtitle: `inserted ${nodeVal} into sortedTail`,
                            cursorIdx: insertAt,
                            cursorTone: "teal",
                            floatingNode: null,
                            floatingIdx: -1,
                            compareText: null,
                            allSorted: false,
                            callSig: `return [${sorted.join(" -> ")}]`,
                            detailText: `sorted size = ${sorted.length}`,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                "List fully sorted",
                `Final sorted linked list: [${sorted.join(" -> ")} -> NULL].`,
                {
                    n,
                    pending: [],
                    sorted: sorted.slice(),
                    stackDepth: 0,
                    badgeText: "SORTED",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    midSubtitle: "complete ascending linked list",
                    cursorIdx: -1,
                    cursorTone: "emerald",
                    floatingNode: null,
                    floatingIdx: -1,
                    compareText: null,
                    allSorted: true,
                    callSig: `return [${sorted.join(" -> ")}]`,
                    detailText: "complete",
                }
            )
        );

        Object.assign(steps.at(-1), { result: sorted, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
