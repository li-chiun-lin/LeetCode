/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #232: Implement Queue using Stacks.
 * Grounded strictly in `0/232. Implement Queue using Stacks.md`:
 *   - stack<int> pushStack;
 *   - stack<int> popStack;
 *   - void moveToPopStack() { while (!pushStack.empty()) { popStack.push(pushStack.top()); pushStack.pop(); } }
 *   - void push(int x) { pushStack.push(x); }
 *   - int pop() { if (popStack.empty()) moveToPopStack(); int frontVal = popStack.top(); popStack.pop(); return frontVal; }
 *   - int peek() { if (popStack.empty()) moveToPopStack(); return popStack.top(); }
 *   - bool empty() { return popStack.empty() && pushStack.empty(); }
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function parseOps(raw) {
    const text = String(raw ?? "").trim();
    if (!text) throw new Error("Enter at least one operation (e.g., push 1, push 2, peek, pop, empty).");
    const parts = text.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 14) throw new Error("Please enter at most 14 operations for clear visualization.");

    const ops = [];
    for (const part of parts) {
        const pushMatch = /^push\s+(-?\d+)$/i.exec(part);
        if (pushMatch) {
            const val = Number(pushMatch[1]);
            if (!Number.isSafeInteger(val)) throw new Error(`Invalid push value in "${part}".`);
            ops.push({ kind: "push", val, label: `push(${val})` });
            continue;
        }
        const lower = part.toLowerCase();
        if (lower === "pop" || lower === "pop()") {
            ops.push({ kind: "pop", label: "pop()" });
        } else if (lower === "peek" || lower === "peek()") {
            ops.push({ kind: "peek", label: "peek()" });
        } else if (lower === "empty" || lower === "empty()") {
            ops.push({ kind: "empty", label: "empty()" });
        } else {
            throw new Error(`Unrecognized operation "${part}". Use: push X, pop, peek, or empty.`);
        }
    }
    return ops;
}

function drawVerticalStack(svg, x, y, w, h, name, roleLabel, items, highlightTopTone, accentColor) {
    drawCard(svg, x, y, w, h, accentColor || PALETTE.border, accentColor ? 1.6 : 1.3, PALETTE.cardInner, 10);
    svg.appendChild(svgEl("text", { x: x + w / 2, y: y + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, name));
    svg.appendChild(svgEl("text", { x: x + w / 2, y: y + 34, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, roleLabel));

    const floorY = y + h - 18;
    const wellX = x + 22;
    const wellW = w - 44;
    svg.appendChild(svgEl("line", { x1: wellX, y1: floorY, x2: wellX + wellW, y2: floorY, stroke: PALETTE.borderStrong, "stroke-width": 2 }));
    svg.appendChild(svgEl("line", { x1: wellX, y1: y + 48, x2: wellX, y2: floorY, stroke: PALETTE.border, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
    svg.appendChild(svgEl("line", { x1: wellX + wellW, y1: y + 48, x2: wellX + wellW, y2: floorY, stroke: PALETTE.border, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));

    if (items.length === 0) {
        svg.appendChild(svgEl("text", { x: x + w / 2, y: (y + 52 + floorY) / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "empty"));
        return { topCx: x + w / 2, topY: floorY - 36 };
    }

    const maxVis = 5;
    const hidden = Math.max(0, items.length - maxVis);
    const visible = hidden > 0 ? items.slice(hidden) : items;
    const cellH = 27;
    const gap = 5;
    let topY = floorY;

    for (let i = 0; i < visible.length; i += 1) {
        const val = visible[i];
        const isTop = i === visible.length - 1;
        const cyTop = floorY - 6 - (i + 1) * cellH - i * gap;
        topY = cyTop;

        let fill = PALETTE.indigoBg;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isTop && highlightTopTone === "brass") {
            fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.0;
        } else if (isTop && highlightTopTone === "teal") {
            fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 2.0;
        } else if (isTop && highlightTopTone === "crimson") {
            fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright; bw = 2.0;
        } else if (isTop && highlightTopTone === "emerald") {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.0;
        }

        drawCard(svg, wellX + 8, cyTop, wellW - 16, cellH, border, bw, fill, 6);
        const s = String(val);
        svg.appendChild(svgEl("text", { x: x + w / 2, y: cyTop + cellH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(s, wellW - 28, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s));
        if (isTop) {
            svg.appendChild(svgEl("text", { x: wellX + wellW - 12, y: cyTop - 7, fill: fg, "font-family": FONT_MONO, "font-size": 8.2, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, "TOP"));
        }
    }

    if (hidden > 0) {
        svg.appendChild(svgEl("text", { x: x + w / 2, y: floorY + 10, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.5, "text-anchor": "middle", "dominant-baseline": "central" }, `+${hidden} below`));
    }

    return { topCx: x + w / 2, topY };
}

function renderTwoStackQueueSvg(snap) {
    const {
        ops, activeOpIdx, pushStack, popStack, outputs, transferring, movedVal,
        pushTopTone, popTopTone, actionText, actionColor, done, badgeText, badgeTone, badgeIcon,
    } = snap;

    const perRow = ops.length > 7 ? Math.ceil(ops.length / 2) : Math.max(1, ops.length);
    const ribRows = ops.length > 7 ? 2 : 1;
    const ribY = 58;
    const ribH = ribRows === 1 ? 82 : 114;
    const midY = ribY + ribH + 12;
    const midH = 290;
    const outY = midY + midH + 12;
    const outH = 66;
    const totalH = outY + outH + 22;

    const svg = createAtelierCanvas(920, totalH, `Implement Queue using Stacks: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "232. Queue using Stacks",
        subtitle: "|  pushStack + popStack  |  Lazy transfer",
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top Card: Operation Sequence Ribbon
    drawCard(svg, 32, ribY, 856, ribH);
    svg.appendChild(svgEl("text", { x: 52, y: ribY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATION SEQUENCE"));
    const totalSz = pushStack.length + popStack.length;
    svg.appendChild(svgEl("text", { x: 868, y: ribY + 19, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `size = ${totalSz}  |  op ${activeOpIdx === null ? 0 : activeOpIdx + 1} / ${ops.length}`));

    const chipGap = 8;
    const chipW = Math.min(108, Math.floor((812 - (perRow - 1) * chipGap) / perRow));
    for (let r = 0; r < ribRows; r += 1) {
        const sIdx = r * perRow;
        const eIdx = Math.min(ops.length, sIdx + perRow);
        const count = eIdx - sIdx;
        const rowW = count * chipW + (count - 1) * chipGap;
        const sx = (920 - rowW) / 2;
        const cy = ribY + 54 + r * 32;
        for (let idx = sIdx; idx < eIdx; idx += 1) {
            const op = ops[idx];
            const isCur = idx === activeOpIdx;
            const isPast = activeOpIdx !== null && idx < activeOpIdx;
            let fill = isPast ? PALETTE.indigoBg : PALETTE.cardInner;
            let border = isPast ? PALETTE.borderStrong : PALETTE.border;
            let fg = isPast ? PALETTE.textMuted : PALETTE.textSubtle;
            if (isCur) {
                if (op.kind === "push") { fill = PALETTE.brassBg; border = PALETTE.brass; fg = PALETTE.brassBright; }
                else if (op.kind === "pop") { fill = PALETTE.crimsonBg; border = PALETTE.crimson; fg = PALETTE.crimsonBright; }
                else if (op.kind === "peek") { fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; }
                else { fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; }
            }
            drawPill(svg, sx + (idx - sIdx) * (chipW + chipGap) + chipW / 2, cy, chipW, 24, op.label, {
                fill, border, fg, fontFamily: FONT_MONO, fontSize: 10.2, fontWeight: isCur ? 700 : 600, strokeWidth: isCur ? 1.8 : 1.1,
            });
        }
    }

    // Middle Left Card: Two Stacks Stage
    drawCard(svg, 32, midY, 566, midH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TWO-STACK STORAGE"));
    svg.appendChild(svgEl("text", { x: 578, y: midY + 19, fill: transferring ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "end", "dominant-baseline": "central" }, transferring ? "moveToPopStack() active" : `push:${pushStack.length} | pop:${popStack.length}`));

    const stackY = midY + 34;
    const stackH = 198;
    const leftBox = drawVerticalStack(svg, 56, stackY, 196, stackH, "pushStack", "incoming (newest on top)", pushStack, pushTopTone, pushTopTone === "brass" || transferring ? PALETTE.brass : null);
    const rightBox = drawVerticalStack(svg, 378, stackY, 196, stackH, "popStack", "outgoing (oldest on top)", popStack, popTopTone, popTopTone === "teal" ? PALETTE.teal : popTopTone === "crimson" ? PALETTE.crimson : transferring ? PALETTE.emerald : null);

    // Center Transfer Indicator
    const midArrowX = 315;
    if (transferring) {
        const p0 = [252, Math.max(stackY + 62, leftBox.topY + 10)];
        const p2 = [378, Math.max(stackY + 62, rightBox.topY + 10)];
        const p1 = [midArrowX, stackY + 18];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassBright, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.brassBright, 8.5, 4.5);
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, apex[0], apex[1] + 2, 106, 22, `move ${movedVal}`, {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.2, fontWeight: 700,
        });
    } else {
        const ay = stackY + stackH / 2 + 10;
        svg.appendChild(svgEl("line", { x1: 266, y1: ay, x2: 364, y2: ay, stroke: PALETTE.borderStrong, "stroke-width": 1.6, "stroke-dasharray": "4 4" }));
        drawArrowhead(svg, [354, ay], [364, ay], PALETTE.borderStrong, 7, 4);
        svg.appendChild(svgEl("text", { x: midArrowX, y: ay - 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, "lazy reverse"));
        svg.appendChild(svgEl("text", { x: midArrowX, y: ay + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.6, "text-anchor": "middle", "dominant-baseline": "central" }, "when popStack empty"));
    }

    // Action Bar
    drawCard(svg, 56, midY + 244, 518, 32, PALETTE.border, 1.1, PALETTE.cardInner, 7);
    svg.appendChild(svgEl("text", { x: 315, y: midY + 260, fill: actionColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 496, 11.2, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, actionText));

    // Middle Right Card: Logical FIFO Queue Mirror
    drawCard(svg, 614, midY, 274, midH);
    svg.appendChild(svgEl("text", { x: 634, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.6, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LOGICAL QUEUE (FIFO)"));
    svg.appendChild(svgEl("text", { x: 634, y: midY + 37, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.2, "dominant-baseline": "central" }, "FRONT (pop / peek)"));

    const logicalQueue = popStack.slice().reverse().concat(pushStack);
    const listX = 638;
    const listW = 226;
    if (logicalQueue.length === 0) {
        svg.appendChild(svgEl("text", { x: 751, y: midY + 150, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty queue"));
    } else {
        const shown = logicalQueue.slice(0, 6);
        const itemH = 29;
        const itemGap = 6;
        for (let i = 0; i < shown.length; i += 1) {
            const val = shown[i];
            const isFront = i === 0;
            const fromPop = i < popStack.length;
            const iy = midY + 52 + i * (itemH + itemGap);
            drawCard(svg, listX, iy, listW, itemH, isFront ? PALETTE.teal : fromPop ? PALETTE.emerald : PALETTE.brass, isFront ? 1.8 : 1.1, isFront ? PALETTE.tealBg : PALETTE.cardInner, 7);
            const s = String(val);
            svg.appendChild(svgEl("text", { x: listX + 26, y: iy + itemH / 2, fill: isFront ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(s, 96, 12.5, 9, true), "font-weight": 700, "dominant-baseline": "central" }, s));
            svg.appendChild(svgEl("text", { x: listX + listW - 12, y: iy + itemH / 2, fill: fromPop ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "end", "dominant-baseline": "central" }, isFront ? "FRONT · " + (fromPop ? "popStack" : "pushStack") : fromPop ? "popStack" : "pushStack"));
        }
        if (logicalQueue.length > 6) {
            svg.appendChild(svgEl("text", { x: 751, y: midY + 266, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, `+${logicalQueue.length - 6} more toward back`));
        }
    }
    svg.appendChild(svgEl("text", { x: 864, y: midY + midH - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "end", "dominant-baseline": "central" }, "BACK (push)"));

    // Bottom Card: Output Log
    drawCard(svg, 32, outY, 856, outH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    const outCy = outY + outH / 2;
    svg.appendChild(svgEl("text", { x: 52, y: outCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.6, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OUTPUT LOG"));
    const outStr = outputs.length > 0 ? `[ ${outputs.join(", ")} ]` : "[ ]";
    svg.appendChild(svgEl("text", { x: 158, y: outCy, fill: outputs.length > 0 ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(outStr, 430, 13, 9.2, true), "font-weight": 700, "dominant-baseline": "central" }, outStr));
    svg.appendChild(svgEl("text", { x: 866, y: outCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "end", "dominant-baseline": "central" }, "push: O(1) | pop/peek: amortized O(1)"));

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
                    host.appendChild(renderTwoStackQueueSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 232,
    title: "232. Implement Queue using Stacks — Lazy Two-Stack Transfer",
    subtitle: "Pushes to `pushStack` in $O(1)$ and reverses into `popStack` only when `popStack` is empty, giving amortized $O(1)$ queue operations.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { ops: "push 1, push 2, peek, pop, empty" } },
        { name: "Batch Transfer", input: { ops: "push 10, push 20, push 30, pop, push 40, peek, pop, pop, pop" } },
        { name: "Interleaved Ops", input: { ops: "push 4, push 7, pop, push 9, push 12, pop, peek, empty" } },
        { name: "Empty Checks", input: { ops: "empty, push 5, empty, pop, empty" } },
    ],
    fields: [
        {
            key: "ops",
            label: "Operations (push X, pop, peek, empty)",
            type: "text",
            placeholder: "push 1, push 2, peek, pop, empty",
        },
    ],
    code: [
        "class MyQueue {",
        "public:",
        "    stack<int> pushStack;",
        "    stack<int> popStack;",
        "",
        "    void moveToPopStack() {",
        "        while (!pushStack.empty()) {",
        "            popStack.push(pushStack.top());",
        "            pushStack.pop();",
        "        }",
        "    }",
        "",
        "    void push(int x) { pushStack.push(x); }",
        "",
        "    int pop() {",
        "        if (popStack.empty()) moveToPopStack();",
        "        int frontVal = popStack.top();",
        "        popStack.pop();",
        "        return frontVal;",
        "    }",
        "",
        "    int peek() {",
        "        if (popStack.empty()) moveToPopStack();",
        "        return popStack.top();",
        "    }",
        "",
        "    bool empty() {",
        "        return popStack.empty() && pushStack.empty();",
        "    }",
        "};",
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const ops = [];
        let sz = 0;
        const count = randInt(5, 9);
        for (let i = 0; i < count; i += 1) {
            const roll = Math.random();
            if (sz === 0 || (sz < 5 && roll < 0.5)) {
                ops.push(`push ${randInt(1, 30)}`);
                sz += 1;
            } else if (roll < 0.68) {
                ops.push("peek");
            } else if (roll < 0.88) {
                ops.push("pop");
                sz -= 1;
            } else {
                ops.push("empty");
            }
        }
        return { ops: ops.join(", ") };
    },
    trace(input) {
        const ops = parseOps(input?.ops);
        const pushStack = [];
        const popStack = [];
        const outputs = [];
        const result = [];
        const steps = [];

        steps.push(
            makeStep(
                "Initialize empty MyQueue",
                "Both `pushStack` and `popStack` start empty. Elements enter `pushStack` and leave from `popStack`.",
                {
                    ops, activeOpIdx: null, pushStack: [], popStack: [], outputs: [],
                    transferring: false, movedVal: null, pushTopTone: null, popTopTone: null,
                    actionText: "Ready to execute operation sequence", actionColor: PALETTE.textMuted,
                    done: false, badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                }
            )
        );

        const moveToPopStack = (opIdx) => {
            while (pushStack.length > 0) {
                const val = pushStack.pop();
                popStack.push(val);
                steps.push(
                    makeStep(
                        `moveToPopStack(): transfer ${val}`,
                        `Popped ${val} from \`pushStack\` and pushed onto \`popStack\`. Remaining in \`pushStack\`: ${pushStack.length}.`,
                        {
                            ops, activeOpIdx: opIdx, pushStack: pushStack.slice(), popStack: popStack.slice(), outputs: outputs.slice(),
                            transferring: true, movedVal: val, pushTopTone: pushStack.length > 0 ? "brass" : null, popTopTone: "emerald",
                            actionText: `popStack.push(${val}); pushStack.pop();`, actionColor: PALETTE.brassBright,
                            done: false, badgeText: "TRANSFER", badgeTone: "brass", badgeIcon: "right",
                        }
                    )
                );
            }
        };

        for (let idx = 0; idx < ops.length; idx += 1) {
            const op = ops[idx];
            if (op.kind === "push") {
                result.push(null);
                pushStack.push(op.val);
                steps.push(
                    makeStep(
                        `push(${op.val})`,
                        `Pushed \`${op.val}\` onto \`pushStack\` in $O(1)$ time.`,
                        {
                            ops, activeOpIdx: idx, pushStack: pushStack.slice(), popStack: popStack.slice(), outputs: outputs.slice(),
                            transferring: false, movedVal: null, pushTopTone: "brass", popTopTone: null,
                            actionText: `pushStack.push(${op.val});`, actionColor: PALETTE.brassBright,
                            done: false, badgeText: "PUSH", badgeTone: "brass", badgeIcon: null,
                        }
                    )
                );
            } else if (op.kind === "pop") {
                if (popStack.length === 0 && pushStack.length === 0) {
                    throw new Error(`Cannot execute pop() at operation #${idx + 1}: queue is empty.`);
                }
                if (popStack.length === 0) {
                    moveToPopStack(idx);
                }
                const frontVal = popStack.pop();
                result.push(frontVal);
                outputs.push(String(frontVal));
                steps.push(
                    makeStep(
                        `pop() -> return ${frontVal}`,
                        `Removed oldest element \`${frontVal}\` from the top of \`popStack\`.`,
                        {
                            ops, activeOpIdx: idx, pushStack: pushStack.slice(), popStack: popStack.slice(), outputs: outputs.slice(),
                            transferring: false, movedVal: null, pushTopTone: null, popTopTone: popStack.length > 0 ? "teal" : null,
                            actionText: `frontVal = ${frontVal}; popStack.pop(); return ${frontVal};`, actionColor: PALETTE.crimsonBright,
                            done: false, badgeText: "POP", badgeTone: "crimson", badgeIcon: null,
                        }
                    )
                );
            } else if (op.kind === "peek") {
                if (popStack.length === 0 && pushStack.length === 0) {
                    throw new Error(`Cannot execute peek() at operation #${idx + 1}: queue is empty.`);
                }
                if (popStack.length === 0) {
                    moveToPopStack(idx);
                }
                const val = popStack[popStack.length - 1];
                result.push(val);
                outputs.push(String(val));
                steps.push(
                    makeStep(
                        `peek() -> return ${val}`,
                        `Read \`popStack.top()\` (${val}) without removing it.`,
                        {
                            ops, activeOpIdx: idx, pushStack: pushStack.slice(), popStack: popStack.slice(), outputs: outputs.slice(),
                            transferring: false, movedVal: null, pushTopTone: null, popTopTone: "teal",
                            actionText: `return popStack.top() = ${val};`, actionColor: PALETTE.tealBright,
                            done: false, badgeText: "PEEK", badgeTone: "teal", badgeIcon: null,
                        }
                    )
                );
            } else {
                const isEmpty = popStack.length === 0 && pushStack.length === 0;
                result.push(isEmpty);
                outputs.push(String(isEmpty));
                steps.push(
                    makeStep(
                        `empty() -> return ${isEmpty}`,
                        isEmpty
                            ? "Both `popStack` and `pushStack` are empty, so `empty()` returns `true`."
                            : `Total queued elements: ${popStack.length + pushStack.length}, so \`empty()\` returns \`false\`.`,
                        {
                            ops, activeOpIdx: idx, pushStack: pushStack.slice(), popStack: popStack.slice(), outputs: outputs.slice(),
                            transferring: false, movedVal: null, pushTopTone: null, popTopTone: null,
                            actionText: `return ${popStack.length === 0} && ${pushStack.length === 0} = ${isEmpty};`, actionColor: PALETTE.emerald,
                            done: false, badgeText: "EMPTY?", badgeTone: "emerald", badgeIcon: null,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Complete: ${ops.length} operations executed`,
                `Output log: [ ${outputs.join(", ")} ].`,
                {
                    ops, activeOpIdx: null, pushStack: pushStack.slice(), popStack: popStack.slice(), outputs: outputs.slice(),
                    transferring: false, movedVal: null, pushTopTone: null, popTopTone: popStack.length > 0 ? "teal" : null,
                    actionText: `Finished — final queue size = ${pushStack.length + popStack.length}`, actionColor: PALETTE.emerald,
                    done: true, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true });
        return steps;
    },
};
