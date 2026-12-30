/**
 * Interactive atelier SVG visualization for LeetCode #155: Min Stack.
 * Grounded strictly in `0/155. Min Stack.md`:
 *   - stack<pair<int, int>> entries;  // {value, minSoFar}
 *   - push(val): empty ? {val, val} : {val, min(val, entries.top().second)}
 *   - pop(): entries.pop()
 *   - top(): entries.top().first
 *   - getMin(): entries.top().second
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function parseOperations(raw) {
    const text = String(raw ?? "").trim();
    if (!text) throw new Error("Please enter at least one operation (e.g., push -2, getMin).");
    const parts = text.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 16) throw new Error("Please enter at most 16 operations for clear visualization.");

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
        } else if (lower === "getmin" || lower === "getmin()") {
            ops.push({ kind: "getMin", label: "getMin()" });
        } else {
            throw new Error(`Unrecognized operation "${part}". Use: push X, pop, top, or getMin.`);
        }
    }
    return ops;
}

function renderMinStackSvg(snap) {
    const { ops, activeOpIdx, entries, poppedGhost, outputs, badgeText, badgeTone, badgeIcon } = snap;
    const perRow = ops.length > 8 ? Math.ceil(ops.length / 2) : ops.length;
    const ribbonRows = ops.length > 8 ? 2 : 1;
    const ribY = 58;
    const ribH = ribbonRows === 1 ? 82 : 114;

    const midY = ribY + ribH + 14;
    const midH = 338;
    const retY = midY + midH + 14;
    const retH = 62;
    const totalH = retY + retH + 20;

    const svg = createAtelierCanvas(920, totalH, `Min Stack: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "155. Min Stack",
        subtitle: "|  Paired {val, minSoFar} stack for O(1) getMin()",
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top Card: Operation Ribbon
    drawCard(svg, 32, ribY, 856, ribH);
    svg.appendChild(svgEl("text", { x: 52, y: ribY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATION SEQUENCE"));
    svg.appendChild(svgEl("text", { x: 868, y: ribY + 19, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "end", "dominant-baseline": "central" }, `depth = ${entries.length}  |  op ${Math.max(0, activeOpIdx + 1)} / ${ops.length}`));

    const chipGap = 8;
    const chipW = Math.min(108, Math.floor((812 - (perRow - 1) * chipGap) / Math.max(1, perRow)));
    for (let r = 0; r < ribbonRows; r += 1) {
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

    // Middle Left Card: Paired Stack Tower
    drawCard(svg, 32, midY, 444, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "entries"));
    svg.appendChild(svgEl("text", { x: 118, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "dominant-baseline": "central" }, "(stack<pair<int,int>>)"));

    // Column headers
    svg.appendChild(svgEl("text", { x: 184, y: midY + 46, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ".first (val)"));
    svg.appendChild(svgEl("text", { x: 344, y: midY + 46, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ".second (minSoFar)"));

    // Stack frame baseplate
    const baseY = midY + midH - 28;
    svg.appendChild(svgEl("line", { x1: 78, y1: baseY, x2: 430, y2: baseY, stroke: PALETTE.borderStrong, "stroke-width": 2.4, "stroke-linecap": "round" }));
    svg.appendChild(svgEl("text", { x: 254, y: baseY + 13, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "letter-spacing": "0.08em", "text-anchor": "middle", "dominant-baseline": "central" }, "STACK BOTTOM"));

    const maxVis = 6;
    const visStart = Math.max(0, entries.length - maxVis);
    const visible = entries.slice(visStart);
    const slotH = 28;
    const slotGap = 6;

    if (visStart > 0) {
        svg.appendChild(svgEl("text", { x: 430, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "end", "dominant-baseline": "central" }, `+${visStart} below`));
    }

    if (visible.length === 0 && !poppedGhost) {
        drawCard(svg, 98, baseY - 56, 312, 46, PALETTE.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 254, y: baseY - 33, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "empty stack"));
    } else {
        visible.forEach((pair, idx) => {
            const isTop = idx === visible.length - 1;
            const sy = baseY - (idx + 1) * (slotH + slotGap);
            const isNewMin = pair.isNewMin && isTop && snap.activeKind === "push";

            const rowBord = isTop
                ? (snap.activeKind === "getMin" ? PALETTE.emerald : snap.activeKind === "top" ? PALETTE.teal : isNewMin ? PALETTE.emerald : PALETTE.brass)
                : PALETTE.borderStrong;
            const rowFill = isTop
                ? (snap.activeKind === "getMin" ? PALETTE.emeraldBg : snap.activeKind === "top" ? PALETTE.tealBg : PALETTE.brassBg)
                : PALETTE.cardInner;

            drawCard(svg, 98, sy, 312, slotH, rowBord, isTop ? 1.8 : 1.2, rowFill, 7);
            svg.appendChild(svgEl("line", { x1: 258, y1: sy + 4, x2: 258, y2: sy + slotH - 4, stroke: PALETTE.borderStrong, "stroke-width": 1.1 }));

            svg.appendChild(svgEl("text", {
                x: 178, y: sy + slotH / 2,
                fill: isTop ? PALETTE.text : PALETTE.textMuted,
                "font-family": FONT_MONO, "font-size": fitFontSize(String(pair.val), 120, 14, 9.5, true),
                "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
            }, String(pair.val)));

            svg.appendChild(svgEl("text", {
                x: 334, y: sy + slotH / 2,
                fill: pair.isNewMin ? PALETTE.emerald : PALETTE.textMuted,
                "font-family": FONT_MONO, "font-size": fitFontSize(String(pair.minSoFar), 120, 14, 9.5, true),
                "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
            }, String(pair.minSoFar)));

            if (isTop) {
                drawPill(svg, 68, sy + slotH / 2, 46, 19, "TOP", {
                    fill: rowFill, border: rowBord, fg: rowBord, fontFamily: FONT_UI, fontSize: 9, fontWeight: 700,
                });
            }
        });

        // Ghost slot if just popped
        if (poppedGhost) {
            const ghostY = baseY - (visible.length + 1) * (slotH + slotGap);
            svg.appendChild(svgEl("rect", {
                x: 98, y: ghostY, width: 312, height: slotH, rx: 7,
                fill: PALETTE.crimsonBg, stroke: PALETTE.crimson, "stroke-width": 1.5, "stroke-dasharray": "5 4",
            }));
            svg.appendChild(svgEl("text", {
                x: 254, y: ghostY + slotH / 2, fill: PALETTE.crimsonBright,
                "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
            }, `popped { ${poppedGhost.val}, ${poppedGhost.minSoFar} }`));
        }
    }

    // Middle Right Card: O(1) Readouts + Output Log
    drawCard(svg, 492, midY, 396, midH);
    svg.appendChild(svgEl("text", { x: 512, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "O(1) READOUTS"));

    const topPair = entries.length > 0 ? entries[entries.length - 1] : null;
    drawCard(svg, 512, midY + 38, 170, 68, snap.activeKind === "top" ? PALETTE.teal : PALETTE.border, snap.activeKind === "top" ? 1.9 : 1.2, snap.activeKind === "top" ? PALETTE.tealBg : PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 597, y: midY + 56, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "top()"));
    const topStr = topPair ? String(topPair.val) : "-";
    svg.appendChild(svgEl("text", { x: 597, y: midY + 84, fill: topPair ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(topStr, 140, 22, 12, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, topStr));

    drawCard(svg, 698, midY + 38, 170, 68, snap.activeKind === "getMin" ? PALETTE.emerald : PALETTE.border, snap.activeKind === "getMin" ? 1.9 : 1.2, snap.activeKind === "getMin" ? PALETTE.emeraldBg : PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: 783, y: midY + 56, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "getMin()"));
    const minStr = topPair ? String(topPair.minSoFar) : "-";
    svg.appendChild(svgEl("text", { x: 783, y: midY + 84, fill: topPair ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(minStr, 140, 22, 12, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, minStr));

    // Active expression box
    drawCard(svg, 512, midY + 118, 356, 36, PALETTE.border, 1.1, PALETTE.cardInner, 7);
    svg.appendChild(svgEl("text", {
        x: 690, y: midY + 136,
        fill: snap.exprColor || PALETTE.textMuted,
        "font-family": FONT_MONO, "font-size": fitFontSize(snap.exprText, 336, 11.2, 8.8, true),
        "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
    }, snap.exprText));

    // Output log
    svg.appendChild(svgEl("text", { x: 512, y: midY + 174, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "QUERY OUTPUT LOG"));
    drawCard(svg, 512, midY + 188, 356, 96, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    if (outputs.length === 0) {
        svg.appendChild(svgEl("text", { x: 690, y: midY + 236, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "no top() / getMin() calls yet"));
    } else {
        const show = outputs.slice(-4);
        show.forEach((out, idx) => {
            const oy = midY + 204 + idx * 21;
            const color = out.kind === "getMin" ? PALETTE.emerald : PALETTE.tealBright;
            svg.appendChild(svgEl("text", { x: 528, y: oy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.8, "dominant-baseline": "central" }, `#${out.opNum}  ${out.call}`));
            svg.appendChild(svgEl("text", { x: 852, y: oy, fill: color, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, `-> ${out.val}`));
        });
    }

    // Bottom Summary Card
    const retCy = retY + retH / 2;
    drawCard(svg, 32, retY, 856, retH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STATUS"));
    svg.appendChild(svgEl("text", {
        x: 118, y: retCy,
        fill: snap.summaryColor || PALETTE.text,
        "font-family": FONT_MONO, "font-size": fitFontSize(snap.summaryText, 520, 12.2, 9.2, true),
        "font-weight": 700, "dominant-baseline": "central",
    }, snap.summaryText));
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(1) per op  |  O(n) space"));

    if (snap.done) {
        drawVectorIcon(svg, 670, retCy, "check", PALETTE.emerald, 0.92);
    }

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
                    host.appendChild(renderMinStackSvg(snap));
                },
            },
        ],
    };
}

function randomInput() {
    const ops = [];
    let depth = 0;
    const targetLen = 6 + Math.floor(Math.random() * 5);
    for (let i = 0; i < targetLen; i += 1) {
        if (depth === 0) {
            const v = Math.floor(Math.random() * 15) - 5;
            ops.push(`push ${v}`);
            depth += 1;
        } else {
            const r = Math.random();
            if (r < 0.45) {
                const v = Math.floor(Math.random() * 15) - 5;
                ops.push(`push ${v}`);
                depth += 1;
            } else if (r < 0.68) {
                ops.push("getMin");
            } else if (r < 0.84) {
                ops.push("top");
            } else {
                ops.push("pop");
                depth -= 1;
            }
        }
    }
    if (depth > 0 && !ops.some((o) => o === "getMin")) ops.push("getMin");
    return { ops: ops.join(", ") };
}

export default {
    id: 155,
    title: "155. Min Stack",
    subtitle: "Stores `{val, minSoFar}` pairs in `entries` so `push`, `pop`, `top`, and `getMin` all run in $O(1)$ time.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { ops: "push -2, push 0, push -3, getMin, pop, top, getMin" } },
        { name: "Duplicate Mins", input: { ops: "push 3, push 1, push 1, push 2, getMin, pop, pop, getMin, pop, getMin" } },
        { name: "Descending", input: { ops: "push 5, push 4, push 3, push 2, getMin, pop, getMin, pop, getMin" } },
        { name: "Ascending", input: { ops: "push 1, push 4, push 7, top, getMin, pop, top, getMin" } },
    ],
    fields: [
        {
            key: "ops",
            label: "ops (comma-separated: push X, pop, top, getMin)",
            type: "text",
            placeholder: "push -2, push 0, push -3, getMin, pop, top, getMin",
        },
    ],
    code: [
        "stack<pair<int, int>> entries;",
        "",
        "void push(int val) {",
        "    if (entries.empty())",
        "        entries.push(make_pair(val, val));",
        "    else",
        "        entries.push(make_pair(val, min(val, entries.top().second)));",
        "}",
        "void pop()    { entries.pop(); }",
        "int top()     { return entries.top().first; }",
        "int getMin()  { return entries.top().second; }",
    ],
    randomInput,
    trace(input) {
        const ops = parseOperations(input?.ops);
        const entries = [];
        const outputs = [];
        const result = Array(ops.length).fill(null);
        const steps = [];

        steps.push(makeStep("Initialize empty MinStack", "Each pushed pair stores {value, minimum up to this slot}.", {
            ops, activeOpIdx: null, activeKind: "init",
            entries: [], poppedGhost: null, outputs: [],
            badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
            exprText: "entries = empty", exprColor: PALETTE.textMuted,
            summaryText: "Ready to execute operations", summaryColor: PALETTE.textMuted,
            done: false,
        }));

        ops.forEach((op, idx) => {
            if (op.kind === "push") {
                const isEmpty = entries.length === 0;
                const prevMin = isEmpty ? null : entries[entries.length - 1].minSoFar;
                const minSoFar = isEmpty ? op.val : Math.min(op.val, prevMin);
                const isNewMin = isEmpty || op.val <= prevMin;
                entries.push({ val: op.val, minSoFar, isNewMin });

                const exprText = isEmpty
                    ? `empty -> push({${op.val}, ${op.val}})`
                    : `min(${op.val}, ${prevMin}) = ${minSoFar} -> push({${op.val}, ${minSoFar}})`;
                steps.push(makeStep(`push(${op.val}) -> {${op.val}, ${minSoFar}}`,
                    isEmpty ? "Stack was empty, so minSoFar equals val." : `minSoFar = min(${op.val}, ${prevMin}) = ${minSoFar}.`,
                    {
                        ops, activeOpIdx: idx, activeKind: "push",
                        entries: entries.map((e) => ({ ...e })), poppedGhost: null, outputs: [...outputs],
                        badgeText: isNewMin ? "NEW MIN" : "PUSH",
                        badgeTone: isNewMin ? "emerald" : "brass",
                        badgeIcon: "right",
                        exprText, exprColor: isNewMin ? PALETTE.emerald : PALETTE.brassBright,
                        summaryText: `entries.push({${op.val}, ${minSoFar}})`, summaryColor: PALETTE.brassBright,
                        done: false,
                    }
                ));
            } else if (op.kind === "pop") {
                if (entries.length === 0) throw new Error(`Cannot pop() on an empty stack (operation #${idx + 1}).`);
                const popped = entries.pop();
                const restored = entries.length > 0 ? `min restored to ${entries[entries.length - 1].minSoFar}` : "stack is now empty";
                steps.push(makeStep(`pop() removed {${popped.val}, ${popped.minSoFar}}`, `Popped top entry; ${restored}.`, {
                    ops, activeOpIdx: idx, activeKind: "pop",
                    entries: entries.map((e) => ({ ...e })), poppedGhost: popped, outputs: [...outputs],
                    badgeText: "POP", badgeTone: "crimson", badgeIcon: "cross",
                    exprText: "entries.pop()", exprColor: PALETTE.crimsonBright,
                    summaryText: `Removed {${popped.val}, ${popped.minSoFar}}; ${restored}`, summaryColor: PALETTE.crimsonBright,
                    done: false,
                }));
            } else if (op.kind === "top") {
                if (entries.length === 0) throw new Error(`Cannot call top() on an empty stack (operation #${idx + 1}).`);
                const val = entries[entries.length - 1].val;
                result[idx] = val;
                outputs.push({ opNum: idx + 1, kind: "top", call: "top()", val });
                steps.push(makeStep(`top() -> ${val}`, `Returned entries.top().first = ${val} in O(1) time.`, {
                    ops, activeOpIdx: idx, activeKind: "top",
                    entries: entries.map((e) => ({ ...e })), poppedGhost: null, outputs: [...outputs],
                    badgeText: "TOP", badgeTone: "teal", badgeIcon: "check",
                    exprText: `entries.top().first -> ${val}`, exprColor: PALETTE.tealBright,
                    summaryText: `top() returned ${val}`, summaryColor: PALETTE.tealBright,
                    done: false,
                }));
            } else if (op.kind === "getMin") {
                if (entries.length === 0) throw new Error(`Cannot call getMin() on an empty stack (operation #${idx + 1}).`);
                const val = entries[entries.length - 1].minSoFar;
                result[idx] = val;
                outputs.push({ opNum: idx + 1, kind: "getMin", call: "getMin()", val });
                steps.push(makeStep(`getMin() -> ${val}`, `Returned entries.top().second = ${val} in O(1) time.`, {
                    ops, activeOpIdx: idx, activeKind: "getMin",
                    entries: entries.map((e) => ({ ...e })), poppedGhost: null, outputs: [...outputs],
                    badgeText: "GET MIN", badgeTone: "emerald", badgeIcon: "check",
                    exprText: `entries.top().second -> ${val}`, exprColor: PALETTE.emerald,
                    summaryText: `getMin() returned ${val}`, summaryColor: PALETTE.emerald,
                    done: false,
                }));
            }
        });

        steps.push(makeStep("Sequence complete", `Executed ${ops.length} operation(s); ${outputs.length} query result(s) logged.`, {
            ops, activeOpIdx: ops.length, activeKind: "done",
            entries: entries.map((e) => ({ ...e })), poppedGhost: null, outputs: [...outputs],
            badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            exprText: `final depth = ${entries.length}`, exprColor: PALETTE.emerald,
            summaryText: `All ${ops.length} operations executed cleanly`, summaryColor: PALETTE.emerald,
            done: true,
        }));

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
