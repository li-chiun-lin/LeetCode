/**
 * Interactive obsidian atelier SVG visualization for LeetCode #328: Odd Even Linked List.
 * Grounded strictly in `0/328. Odd Even Linked List.md`:
 *   - oddHead = head, oddTail = oddHead
 *   - evenHead = head->next, evenTail = evenHead
 *   - curr = head->next->next
 *   - while (curr && curr->next) rewire pairs
 *   - if (curr) attach final odd node
 *   - oddTail->next = evenHead; evenTail->next = nullptr; return oddHead;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function drawChainNode(svg, cx, cy, w, h, val, origIdx, fill, border, fg, bw = 1.6) {
    svg.appendChild(svgEl("rect", { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 10, fill, stroke: border, "stroke-width": bw }));
    svg.appendChild(
        svgEl("text", { x: cx, y: cy - 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), w - 12, 16, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val))
    );
    svg.appendChild(
        svgEl("text", { x: cx, y: cy + h / 2 + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `#${origIdx + 1}`)
    );
}

function renderOddEvenSvg(snap) {
    const { values, oddIndices, evenIndices, remIndices, currIdx, oddTailIdx, evenTailIdx, spliced, badgeText, badgeTone, badgeIcon, actionText, actionColor, isDone, highlightOdd, highlightEven } = snap;
    const n = values.length;

    const stageY = 60;
    const stageH = 326;
    const footY = 402;
    const footH = 74;
    const totalH = footY + footH + 22;

    const svg = createAtelierCanvas(920, totalH, `Odd Even Linked List: ${badgeText}`);
    drawAtelierHeader(svg, {
        title: "328. Odd Even Linked List",
        subtitle: `|  n = ${n} nodes  |  O(1) extra space pointer rewiring`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    drawCard(svg, 32, stageY, 856, stageH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);

    // Compute adaptive node geometry so chains never overflow horizontally
    const maxChain = Math.max(oddIndices.length, evenIndices.length, remIndices.length, 2);
    const leftAreaW = 490;
    const gap = n <= 6 ? 24 : n <= 9 ? 16 : 11;
    const nodeW = Math.min(62, Math.floor((leftAreaW - (Math.max(oddIndices.length, evenIndices.length, 1) - 1) * gap) / Math.max(oddIndices.length, evenIndices.length, 1)));
    const nodeH = 42;

    const oddY = stageY + 76;
    const evenY = stageY + 188;
    const remY = stageY + 286;

    // Lane labels
    svg.appendChild(svgEl("text", { x: 52, y: oddY - 38, fill: PALETTE.brassBright, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ODD CHAIN  (oddHead -> oddTail)"));
    svg.appendChild(svgEl("text", { x: 52, y: evenY - 38, fill: PALETTE.tealBright, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "EVEN CHAIN  (evenHead -> evenTail)"));
    svg.appendChild(svgEl("text", { x: 52, y: remY - 36, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "REMAINING  (starting at curr)"));

    const startX = 96;
    const posMap = new Map();

    // Draw Odd Chain
    oddIndices.forEach((origIdx, k) => {
        const cx = startX + k * (nodeW + gap);
        posMap.set(origIdx, [cx, oddY]);
        const isHl = highlightOdd === origIdx;
        drawChainNode(svg, cx, oddY, nodeW, nodeH, values[origIdx], origIdx, isHl ? PALETTE.emeraldBg : PALETTE.brassBg, isHl ? PALETTE.emerald : PALETTE.brass, isHl ? PALETTE.emerald : PALETTE.brassBright, isHl ? 2.2 : 1.6);
        if (k > 0) {
            const prevCx = startX + (k - 1) * (nodeW + gap);
            drawArrowSegment(svg, [prevCx + nodeW / 2 + 2, oddY], [cx - nodeW / 2 - 2, oddY], PALETTE.brass, { width: 2 });
        }
        if (k === 0) {
            drawPill(svg, cx, oddY - 33, 52, 16, "oddH", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 8.8 });
        }
        if (origIdx === oddTailIdx && !spliced) {
            drawPill(svg, cx, oddY + 42, 48, 16, "oddT", { fill: PALETTE.brassBg, border: PALETTE.brassBright, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 8.8 });
        }
    });

    // Draw Even Chain
    evenIndices.forEach((origIdx, k) => {
        const cx = startX + k * (nodeW + gap);
        posMap.set(origIdx, [cx, evenY]);
        const isHl = highlightEven === origIdx;
        drawChainNode(svg, cx, evenY, nodeW, nodeH, values[origIdx], origIdx, isHl ? PALETTE.emeraldBg : PALETTE.tealBg, isHl ? PALETTE.emerald : PALETTE.teal, isHl ? PALETTE.emerald : PALETTE.tealBright, isHl ? 2.2 : 1.6);
        if (k > 0) {
            const prevCx = startX + (k - 1) * (nodeW + gap);
            drawArrowSegment(svg, [prevCx + nodeW / 2 + 2, evenY], [cx - nodeW / 2 - 2, evenY], PALETTE.teal, { width: 2 });
        }
        if (k === 0) {
            drawPill(svg, cx, evenY - 33, 54, 16, "evenH", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 8.8 });
        }
        if (origIdx === evenTailIdx) {
            drawPill(svg, cx, evenY + 42, 52, 16, "evenT", { fill: PALETTE.tealBg, border: PALETTE.tealBright, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 8.8 });
        }
    });

    // Draw NULL terminator when spliced
    if (spliced && evenIndices.length > 0) {
        const lastEvenCx = startX + (evenIndices.length - 1) * (nodeW + gap);
        const nullCx = lastEvenCx + nodeW + gap + 12;
        drawArrowSegment(svg, [lastEvenCx + nodeW / 2 + 2, evenY], [nullCx - 26, evenY], PALETTE.teal, { width: 2 });
        drawPill(svg, nullCx, evenY, 50, 24, "NULL", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700 });
    }

    // Splice arc: oddTail -> evenHead
    if (spliced && oddIndices.length > 0 && evenIndices.length > 0) {
        const [ox, oy] = posMap.get(oddTailIdx);
        const [ex, ey] = posMap.get(evenIndices[0]);
        const p0 = [ox + nodeW / 2 + 2, oy];
        const p2 = [ex - nodeW / 2 - 2, ey];
        const midY = (oy + ey) / 2;
        const p1 = [Math.max(ox, ex) + 95, midY];
        const d = `M ${p0[0]} ${p0[1]} C ${p0[0] + 65} ${p0[1]}, ${p0[0] + 65} ${midY}, ${(ox + ex) / 2} ${midY} S ${p2[0] - 58} ${p2[1]}, ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(svg, [p2[0] - 18, p2[1]], p2, PALETTE.emerald, 9, 4.8);
        drawPill(svg, Math.min(790, ox + nodeW / 2 + 125), midY, 152, 22, "oddTail->next = evenHead", {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700,
        });
        void p1;
        void quadBezierPoint;
    }

    // Draw Remaining unvisited nodes
    if (remIndices.length > 0) {
        const rGap = n <= 6 ? 20 : 12;
        const rW = Math.min(58, Math.floor((760 - (remIndices.length - 1) * rGap) / remIndices.length));
        remIndices.forEach((origIdx, k) => {
            const cx = startX + k * (rW + rGap);
            const isCurr = origIdx === currIdx;
            const isNext = currIdx !== null && k === 1;
            drawChainNode(svg, cx, remY, rW, 38, values[origIdx], origIdx, isCurr ? PALETTE.indigoBg : PALETTE.cardInner, isCurr ? PALETTE.indigo : isNext ? PALETTE.teal : PALETTE.borderStrong, isCurr ? PALETTE.indigo : PALETTE.textMuted, isCurr ? 2.1 : 1.3);
            if (k > 0) {
                const prevCx = startX + (k - 1) * (rW + rGap);
                drawArrowSegment(svg, [prevCx + rW / 2 + 2, remY], [cx - rW / 2 - 2, remY], PALETTE.borderStrong, { width: 1.6 });
            }
            if (isCurr) {
                drawPill(svg, cx, remY - 30, 44, 15, "curr", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 8.8 });
            }
        });
    } else {
        svg.appendChild(svgEl("text", { x: 96, y: remY, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "curr == nullptr  (all nodes detached)"));
    }

    // Footer Card
    drawCard(svg, 32, footY, 856, footH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: footY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "POINTER ACTION & RESULT"));
    svg.appendChild(svgEl("text", { x: 52, y: footY + 49, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 560, 12, 9.2, true), "dominant-baseline": "central" }, actionText));

    const orderStr = isDone ? [...oddIndices, ...evenIndices].map((k) => values[k]).join(" → ") : `odd:${oddIndices.length}  even:${evenIndices.length}  rem:${remIndices.length}`;
    const pillW = Math.max(150, Math.min(270, Math.ceil(orderStr.length * 7.2 + 30)));
    drawPill(svg, 868 - pillW / 2, footY + footH / 2, pillW, 30, orderStr, {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.borderStrong,
        fg: isDone ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
        icon: isDone ? "check" : null,
    });

    void maxChain;
    return svg;
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderOddEvenSvg(snap)); } }],
    };
}

export default {
    id: 328,
    title: "328. Odd Even Linked List — In-Place Split & Splice",
    subtitle: "Separates odd- and even-indexed nodes in one pass using `oddTail` and `evenTail`, then splices `oddTail->next = evenHead`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (Odd len)", input: { values: [1, 2, 3, 4, 5] } },
        { name: "Example 2 (7 nodes)", input: { values: [2, 1, 3, 5, 6, 4, 7] } },
        { name: "Even Length (6 nodes)", input: { values: [10, 20, 30, 40, 50, 60] } },
        { name: "Minimal Pair", input: { values: [1, 2] } },
    ],
    fields: [
        { key: "values", label: "Node values (comma-separated integers)", type: "array", placeholder: "1, 2, 3, 4, 5" },
    ],
    code: [
        "if (!head || !head->next) return head;",
        "ListNode* oddHead = head;",
        "ListNode* oddTail = oddHead;",
        "ListNode* evenHead = head->next;",
        "ListNode* evenTail = evenHead;",
        "ListNode* curr = head->next->next;",
        "",
        "while (curr && curr->next) {",
        "    oddTail->next = curr;",
        "    evenTail->next = curr->next;",
        "    curr = curr->next->next;",
        "    oddTail = oddTail->next;",
        "    evenTail = evenTail->next;",
        "}",
        "if (curr) {",
        "    oddTail->next = curr;",
        "    oddTail = curr;",
        "}",
        "oddTail->next = evenHead;",
        "evenTail->next = nullptr;",
        "return oddHead;",
    ],
    randomInput() {
        const len = 2 + Math.floor(Math.random() * 7);
        return { values: Array.from({ length: len }, () => 1 + Math.floor(Math.random() * 50)) };
    },
    trace(input) {
        const values = input?.values;
        if (!Array.isArray(values)) {
            throw new Error("values must be an array of integers.");
        }
        if (values.length > 10) {
            throw new Error("Please enter at most 10 nodes for clear visualization.");
        }
        if (!values.every((x) => Number.isInteger(x))) {
            throw new Error("All node values must be integers.");
        }

        const n = values.length;
        if (n <= 1) {
            const step = makeStep(
                "Early return: list has <= 1 node",
                "`if (!head || !head->next) return head;` leaves the list unchanged.",
                {
                    values, oddIndices: n === 1 ? [0] : [], evenIndices: [], remIndices: [],
                    currIdx: null, oddTailIdx: n === 1 ? 0 : null, evenTailIdx: null, spliced: false,
                    badgeText: "TRIVIAL", badgeTone: "emerald", badgeIcon: "check",
                    actionText: n === 1 ? `return [${values[0]}]` : "return nullptr", actionColor: PALETTE.emerald,
                    isDone: true, highlightOdd: null, highlightEven: null,
                }
            );
            return [{ ...step, result: values.slice(), computationComplete: true }];
        }

        const oddIndices = [0];
        const evenIndices = [1];
        let curr = 2;
        const steps = [];

        steps.push(
            makeStep(
                "Initialize oddHead, evenHead, and curr",
                `Seed odd chain with node #1 (${values[0]}), even chain with node #2 (${values[1]}), and start curr at ${curr < n ? `node #${curr + 1} (${values[curr]})` : "nullptr"}.`,
                {
                    values, oddIndices: oddIndices.slice(), evenIndices: evenIndices.slice(),
                    remIndices: Array.from({ length: n - curr }, (_, k) => curr + k),
                    currIdx: curr < n ? curr : null, oddTailIdx: 0, evenTailIdx: 1, spliced: false,
                    badgeText: "INITIALIZED", badgeTone: "neutral", badgeIcon: null,
                    actionText: `oddTail=${values[0]}, evenTail=${values[1]}, curr=${curr < n ? values[curr] : "NULL"}`,
                    actionColor: PALETTE.textMuted, isDone: false, highlightOdd: 0, highlightEven: 1,
                }
            )
        );

        while (curr < n && curr + 1 < n) {
            const oddNode = curr;
            const evenNode = curr + 1;
            oddIndices.push(oddNode);
            evenIndices.push(evenNode);
            curr += 2;
            steps.push(
                makeStep(
                    `Detach pair: odd += ${values[oddNode]}, even += ${values[evenNode]}`,
                    `Link oddTail->next to #${oddNode + 1} and evenTail->next to #${evenNode + 1}, then advance curr, oddTail, and evenTail.`,
                    {
                        values, oddIndices: oddIndices.slice(), evenIndices: evenIndices.slice(),
                        remIndices: Array.from({ length: n - curr }, (_, k) => curr + k),
                        currIdx: curr < n ? curr : null, oddTailIdx: oddNode, evenTailIdx: evenNode, spliced: false,
                        badgeText: "DETACH PAIR", badgeTone: "brass", badgeIcon: "right",
                        actionText: `oddTail->next=${values[oddNode]}, evenTail->next=${values[evenNode]}`,
                        actionColor: PALETTE.brassBright, isDone: false, highlightOdd: oddNode, highlightEven: evenNode,
                    }
                )
            );
        }

        if (curr < n) {
            const lastOdd = curr;
            oddIndices.push(lastOdd);
            curr += 1;
            steps.push(
                makeStep(
                    `Attach trailing odd node #${lastOdd + 1} (${values[lastOdd]})`,
                    `List length is odd, so one node remains at curr. Append it to oddTail.`,
                    {
                        values, oddIndices: oddIndices.slice(), evenIndices: evenIndices.slice(), remIndices: [],
                        currIdx: null, oddTailIdx: lastOdd, evenTailIdx: evenIndices[evenIndices.length - 1], spliced: false,
                        badgeText: "TRAILING ODD", badgeTone: "indigo", badgeIcon: "right",
                        actionText: `if (curr): oddTail->next = ${values[lastOdd]}; oddTail = curr;`,
                        actionColor: PALETTE.indigo, isDone: false, highlightOdd: lastOdd, highlightEven: null,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                "Splice oddTail->next = evenHead and return oddHead",
                `Connect the tail of the odd chain to evenHead and terminate evenTail->next = nullptr.`,
                {
                    values, oddIndices: oddIndices.slice(), evenIndices: evenIndices.slice(), remIndices: [],
                    currIdx: null, oddTailIdx: oddIndices[oddIndices.length - 1], evenTailIdx: evenIndices[evenIndices.length - 1], spliced: true,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `oddTail->next = evenHead; evenTail->next = nullptr;`,
                    actionColor: PALETTE.emerald, isDone: true, highlightOdd: null, highlightEven: null,
                }
            )
        );

        const result = [...oddIndices, ...evenIndices].map((i) => values[i]);
        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
