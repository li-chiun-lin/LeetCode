/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #225: Implement Stack using Queues.
 * Grounded strictly in `0/225. Implement Stack using Queues.md`:
 *   - queue<int> q;
 *   - push(x): int prevSize = q.size(); q.push(x); while (--prevSize >= 0) { q.push(q.front()); q.pop(); }
 *   - pop(): int topValue = q.front(); q.pop(); return topValue;
 *   - top(): return q.front();
 *   - empty(): return q.empty();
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
    if (!text) throw new Error("Enter at least one operation (e.g., push 1, push 2, top, pop, empty).");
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
        } else if (lower === "top" || lower === "top()") {
            ops.push({ kind: "top", label: "top()" });
        } else if (lower === "empty" || lower === "empty()") {
            ops.push({ kind: "empty", label: "empty()" });
        } else {
            throw new Error(`Unrecognized operation "${part}". Use: push X, pop, top, or empty.`);
        }
    }
    return ops;
}

function renderQueueStackSvg(snap) {
    const {
        ops, activeOpIdx, queue, outputs, rotating, rotatedVal,
        highlightFront, highlightBack, prevSize, actionText, actionColor,
        done, badgeText, badgeTone, badgeIcon,
    } = snap;

    const perRow = ops.length > 7 ? Math.ceil(ops.length / 2) : Math.max(1, ops.length);
    const ribRows = ops.length > 7 ? 2 : 1;
    const ribY = 58;
    const ribH = ribRows === 1 ? 82 : 114;
    const midY = ribY + ribH + 12;
    const midH = 266;
    const outY = midY + midH + 12;
    const outH = 66;
    const totalH = outY + outH + 22;

    const svg = createAtelierCanvas(920, totalH, `Implement Stack using Queues: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "225. Implement Stack using Queues",
        subtitle: "|  Single FIFO queue q  |  Rotate on push(x)",
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top Card: Operation Sequence Ribbon
    drawCard(svg, 32, ribY, 856, ribH);
    svg.appendChild(svgEl("text", { x: 52, y: ribY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATION SEQUENCE"));
    svg.appendChild(svgEl("text", { x: 868, y: ribY + 19, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `q.size() = ${queue.length}  |  op ${activeOpIdx === null ? 0 : activeOpIdx + 1} / ${ops.length}`));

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
                else if (op.kind === "top") { fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; }
                else { fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; }
            }
            drawPill(svg, sx + (idx - sIdx) * (chipW + chipGap) + chipW / 2, cy, chipW, 24, op.label, {
                fill, border, fg, fontFamily: FONT_MONO, fontSize: 10.2, fontWeight: isCur ? 700 : 600, strokeWidth: isCur ? 1.8 : 1.1,
            });
        }
    }

    // Middle Left Card: Single FIFO Queue q
    drawCard(svg, 32, midY, 566, midH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "q"));
    svg.appendChild(svgEl("text", { x: 70, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(single queue<int>: front = stack top)"));

    if (prevSize !== null) {
        drawPill(svg, 514, midY + 20, 128, 22, `prevSize = ${prevSize}`, {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.2, fontWeight: 700,
        });
    }

    // Queue track channel
    const trackX = 62;
    const trackY = midY + 112;
    const trackW = 506;
    const trackH = 74;
    svg.appendChild(svgEl("line", { x1: trackX, y1: trackY, x2: trackX + trackW, y2: trackY, stroke: PALETTE.borderStrong, "stroke-width": 1.6 }));
    svg.appendChild(svgEl("line", { x1: trackX, y1: trackY + trackH, x2: trackX + trackW, y2: trackY + trackH, stroke: PALETTE.borderStrong, "stroke-width": 1.6 }));
    svg.appendChild(svgEl("text", { x: trackX + 2, y: trackY + trackH + 16, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "dominant-baseline": "central" }, "FRONT (pop / top)"));
    svg.appendChild(svgEl("text", { x: trackX + trackW - 2, y: trackY + trackH + 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, "BACK (push)"));

    const tileCoords = [];
    if (queue.length === 0) {
        svg.appendChild(svgEl("text", { x: trackX + trackW / 2, y: trackY + trackH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "queue is empty"));
    } else {
        const gap = 8;
        const maxPerTile = 68;
        const tileW = Math.min(maxPerTile, Math.floor((trackW - 20 - (queue.length - 1) * gap) / queue.length));
        const tileH = 52;
        const totalW = queue.length * tileW + (queue.length - 1) * gap;
        const startX = trackX + (trackW - totalW) / 2;
        const ty = trackY + (trackH - tileH) / 2;

        for (let i = 0; i < queue.length; i += 1) {
            const x = startX + i * (tileW + gap);
            const cx = x + tileW / 2;
            const cy = ty + tileH / 2;
            tileCoords.push({ cx, cy, y: ty, h: tileH });

            const isFront = i === 0;
            const isBack = i === queue.length - 1;
            let fill = PALETTE.indigoBg;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.4;

            if (isFront && highlightFront) {
                fill = highlightFront === "crimson" ? PALETTE.crimsonBg : PALETTE.tealBg;
                border = highlightFront === "crimson" ? PALETTE.crimson : PALETTE.teal;
                fg = highlightFront === "crimson" ? PALETTE.crimsonBright : PALETTE.tealBright;
                bw = 2.2;
            } else if (isBack && highlightBack) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.2;
            } else if (isFront && !rotating) {
                border = PALETTE.teal;
            }

            svg.appendChild(svgEl("rect", { x, y: ty, width: tileW, height: tileH, rx: 8, fill, stroke: border, "stroke-width": bw }));
            const valStr = String(queue[i]);
            svg.appendChild(svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, tileW - 10, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr));
        }
    }

    // Rotation arc from FRONT looping to BACK
    if (rotating && tileCoords.length >= 2) {
        const first = tileCoords[0];
        const last = tileCoords[tileCoords.length - 1];
        const p0 = [first.cx, trackY - 4];
        const p2 = [last.cx, trackY - 4];
        const p1 = [(p0[0] + p2[0]) / 2, midY + 34];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 7, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassBright, "stroke-width": 2.4, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.86), p2, PALETTE.brassBright, 8.5, 4.5);
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, apex[0], apex[1] + 2, 148, 22, `rotate ${rotatedVal} -> back`, {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
        });
    }

    // Action line inside queue card
    drawCard(svg, 52, midY + 216, 526, 32, PALETTE.border, 1.1, PALETTE.cardInner, 7);
    svg.appendChild(svgEl("text", { x: 315, y: midY + 232, fill: actionColor || PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 502, 11.4, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, actionText));

    // Middle Right Card: Logical LIFO Stack Mirror
    drawCard(svg, 614, midY, 274, midH);
    svg.appendChild(svgEl("text", { x: 634, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.6, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LOGICAL STACK (LIFO)"));

    const stackBaseY = midY + midH - 22;
    svg.appendChild(svgEl("line", { x1: 656, y1: stackBaseY, x2: 846, y2: stackBaseY, stroke: PALETTE.borderStrong, "stroke-width": 2 }));

    if (queue.length === 0) {
        svg.appendChild(svgEl("text", { x: 751, y: midY + 136, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty stack"));
    } else {
        const shown = queue.slice(0, 6);
        const sH = 29;
        const sGap = 5;
        // queue[0] is stack TOP, so draw bottom-to-top reversed
        const reversed = shown.slice().reverse();
        for (let i = 0; i < reversed.length; i += 1) {
            const val = reversed[i];
            const isTop = i === reversed.length - 1;
            const y = stackBaseY - 6 - (i + 1) * sH - i * sGap;
            drawCard(svg, 676, y, 150, sH, isTop ? PALETTE.teal : PALETTE.borderStrong, isTop ? 1.8 : 1.2, isTop ? PALETTE.tealBg : PALETTE.cardInner, 7);
            svg.appendChild(svgEl("text", { x: 751, y: y + sH / 2, fill: isTop ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
            if (isTop) {
                svg.appendChild(svgEl("text", { x: 668, y: y + sH / 2, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 8.8, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, "TOP"));
            }
        }
        if (queue.length > 6) {
            svg.appendChild(svgEl("text", { x: 751, y: stackBaseY + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, `+${queue.length - 6} below`));
        }
    }

    // Bottom Card: Returned Outputs
    drawCard(svg, 32, outY, 856, outH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    const outCy = outY + outH / 2;
    svg.appendChild(svgEl("text", { x: 52, y: outCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.6, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OUTPUT LOG"));
    const outStr = outputs.length > 0 ? `[ ${outputs.join(", ")} ]` : "[ ]";
    svg.appendChild(svgEl("text", { x: 158, y: outCy, fill: outputs.length > 0 ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(outStr, 540, 13.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, outStr));
    svg.appendChild(svgEl("text", { x: 866, y: outCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "push: O(n) | pop/top/empty: O(1)"));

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
                    host.appendChild(renderQueueStackSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 225,
    title: "225. Implement Stack using Queues — Single-Queue Rotation",
    subtitle: "Rotates all `prevSize` earlier elements behind each newly pushed `x` so `q.front()` is always the stack top.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { ops: "push 1, push 2, top, pop, empty" } },
        { name: "3-Element Rotation", input: { ops: "push 10, push 20, push 30, top, pop, pop" } },
        { name: "Interleaved Ops", input: { ops: "push 4, push 7, pop, push 9, top, pop, pop, empty" } },
        { name: "Empty Checks", input: { ops: "empty, push 5, empty, pop, empty" } },
    ],
    fields: [
        {
            key: "ops",
            label: "Operations (push X, pop, top, empty)",
            type: "text",
            placeholder: "push 1, push 2, top, pop, empty",
        },
    ],
    code: [
        "class MyStack {",
        "    queue<int> q;",
        "public:",
        "    void push(int x) {",
        "        int prevSize = q.size();",
        "        q.push(x);",
        "        while (--prevSize >= 0) {",
        "            q.push(q.front());",
        "            q.pop();",
        "        }",
        "    }",
        "",
        "    int pop() {",
        "        int topValue = q.front();",
        "        q.pop();",
        "        return topValue;",
        "    }",
        "",
        "    int top() { return q.front(); }",
        "    bool empty() { return q.empty(); }",
        "};",
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const ops = [];
        let sz = 0;
        const count = randInt(5, 8);
        for (let i = 0; i < count; i += 1) {
            const roll = Math.random();
            if (sz === 0 || (sz < 5 && roll < 0.52)) {
                ops.push(`push ${randInt(1, 30)}`);
                sz += 1;
            } else if (roll < 0.72) {
                ops.push("top");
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
        const queue = [];
        const outputs = [];
        const result = [];
        const steps = [];

        steps.push(
            makeStep(
                "Initialize empty MyStack (single queue q)",
                "Invariant: q.front() always holds the top of the logical LIFO stack.",
                {
                    ops,
                    activeOpIdx: null,
                    queue: [],
                    outputs: [],
                    rotating: false,
                    rotatedVal: null,
                    highlightFront: null,
                    highlightBack: false,
                    prevSize: null,
                    actionText: "Ready to execute operation sequence",
                    actionColor: PALETTE.textMuted,
                    done: false,
                    badgeText: "INIT",
                    badgeTone: "neutral",
                    badgeIcon: null,
                }
            )
        );

        for (let idx = 0; idx < ops.length; idx += 1) {
            const op = ops[idx];
            if (op.kind === "push") {
                result.push(null);
                let prevSize = queue.length;
                queue.push(op.val);
                steps.push(
                    makeStep(
                        `${op.label}: enqueue ${op.val} at back (prevSize = ${prevSize})`,
                        prevSize === 0
                            ? "Queue was empty, so no rotations are needed — x is already at q.front()."
                            : `Appended ${op.val} at the back. Now rotate the ${prevSize} older element(s) behind it.`,
                        {
                            ops,
                            activeOpIdx: idx,
                            queue: queue.slice(),
                            outputs: outputs.slice(),
                            rotating: false,
                            rotatedVal: null,
                            highlightFront: null,
                            highlightBack: true,
                            prevSize,
                            actionText: `prevSize = ${prevSize}; q.push(${op.val});`,
                            actionColor: PALETTE.brassBright,
                            done: false,
                            badgeText: "PUSH",
                            badgeTone: "brass",
                            badgeIcon: null,
                        }
                    )
                );

                while (prevSize - 1 >= 0) {
                    prevSize -= 1;
                    const frontVal = queue.shift();
                    queue.push(frontVal);
                    steps.push(
                        makeStep(
                            `Rotate ${frontVal} from front to back (prevSize = ${prevSize})`,
                            `q.push(q.front()) and q.pop() move ${frontVal} behind ${op.val}.`,
                            {
                                ops,
                                activeOpIdx: idx,
                                queue: queue.slice(),
                                outputs: outputs.slice(),
                                rotating: true,
                                rotatedVal: frontVal,
                                highlightFront: null,
                                highlightBack: true,
                                prevSize,
                                actionText: `q.push(${frontVal}); q.pop();  // remaining: ${prevSize}`,
                                actionColor: PALETTE.brassBright,
                                done: false,
                                badgeText: "ROTATE",
                                badgeTone: "brass",
                                badgeIcon: "right",
                            }
                        )
                    );
                }
            } else if (op.kind === "pop") {
                if (queue.length === 0) {
                    throw new Error(`Cannot execute pop() at operation #${idx + 1}: stack is empty.`);
                }
                const topValue = queue.shift();
                result.push(topValue);
                outputs.push(String(topValue));
                steps.push(
                    makeStep(
                        `pop() -> return ${topValue}`,
                        `Removed q.front() (${topValue}) in O(1) time.`,
                        {
                            ops,
                            activeOpIdx: idx,
                            queue: queue.slice(),
                            outputs: outputs.slice(),
                            rotating: false,
                            rotatedVal: null,
                            highlightFront: queue.length > 0 ? "teal" : null,
                            highlightBack: false,
                            prevSize: null,
                            actionText: `topValue = ${topValue}; q.pop(); return ${topValue};`,
                            actionColor: PALETTE.crimsonBright,
                            done: false,
                            badgeText: "POP",
                            badgeTone: "crimson",
                            badgeIcon: null,
                        }
                    )
                );
            } else if (op.kind === "top") {
                if (queue.length === 0) {
                    throw new Error(`Cannot execute top() at operation #${idx + 1}: stack is empty.`);
                }
                const val = queue[0];
                result.push(val);
                outputs.push(String(val));
                steps.push(
                    makeStep(
                        `top() -> return ${val}`,
                        `Read q.front() (${val}) in O(1) time without modifying q.`,
                        {
                            ops,
                            activeOpIdx: idx,
                            queue: queue.slice(),
                            outputs: outputs.slice(),
                            rotating: false,
                            rotatedVal: null,
                            highlightFront: "teal",
                            highlightBack: false,
                            prevSize: null,
                            actionText: `return q.front() = ${val};`,
                            actionColor: PALETTE.tealBright,
                            done: false,
                            badgeText: "TOP",
                            badgeTone: "teal",
                            badgeIcon: null,
                        }
                    )
                );
            } else {
                const isEmpty = queue.length === 0;
                result.push(isEmpty);
                outputs.push(String(isEmpty));
                steps.push(
                    makeStep(
                        `empty() -> return ${isEmpty}`,
                        isEmpty ? "q has 0 elements, so empty() returns true." : `q has ${queue.length} element(s), so empty() returns false.`,
                        {
                            ops,
                            activeOpIdx: idx,
                            queue: queue.slice(),
                            outputs: outputs.slice(),
                            rotating: false,
                            rotatedVal: null,
                            highlightFront: null,
                            highlightBack: false,
                            prevSize: null,
                            actionText: `return q.empty() = ${isEmpty};`,
                            actionColor: PALETTE.emerald,
                            done: false,
                            badgeText: "EMPTY?",
                            badgeTone: "emerald",
                            badgeIcon: null,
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
                    ops,
                    activeOpIdx: null,
                    queue: queue.slice(),
                    outputs: outputs.slice(),
                    rotating: false,
                    rotatedVal: null,
                    highlightFront: queue.length > 0 ? "teal" : null,
                    highlightBack: false,
                    prevSize: null,
                    actionText: `Finished — final stack size = ${queue.length}`,
                    actionColor: PALETTE.emerald,
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            )
        );

        Object.assign(steps.at(-1), { result, computationComplete: true });
        return steps;
    },
};
