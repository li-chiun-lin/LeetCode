/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #203: Remove Linked List Elements.
 * Grounded strictly in `0/203. Remove Linked List Elements.md`:
 *   if (!head) return head;
 *   ListNode* filteredNext = removeElements(head->next, val);
 *   if (head->val == val) return filteredNext;
 *   else { head->next = filteredNext; return head; }
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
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

function validateInput(input) {
    const list = input?.list;
    const val = input?.val;
    if (!Array.isArray(list) || list.length > 12) {
        throw new Error("list must contain 0 to 12 integers.");
    }
    if (!list.every((x) => Number.isInteger(x))) {
        throw new Error("All list node values must be integers.");
    }
    if (!Number.isInteger(val)) {
        throw new Error("val must be an integer.");
    }
    return { list, val };
}

function renderRemoveElementsSvg(snap) {
    const {
        list,
        val,
        phase,
        activeIdx,
        nodeStates,
        stackFrames,
        activeReturn,
        bypassArc,
        badgeText,
        badgeTone,
        badgeIcon,
        actionText,
        actionColor,
        resultList,
    } = snap;

    const totalH = 524;
    const svg = createAtelierCanvas(920, totalH, `Remove Linked List Elements state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "203. Remove Linked List Elements",
        subtitle: `|  remove val = ${val}  |  Recursive post-order relink`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Top Card: Linked List
    const listY = 62;
    const listH = 180;
    drawCard(svg, 32, listY, 856, listH, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: listY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LINKED LIST")
    );
    drawPill(svg, 814, listY + 20, 114, 22, `val = ${val}`, {
        fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 700,
    });

    const n = list.length;
    const totalSlots = n + 1; // +1 for null sentinel
    const boxW = totalSlots <= 6 ? 78 : totalSlots <= 9 ? 62 : 48;
    const boxH = 44;
    const gap = totalSlots <= 6 ? 34 : totalSlots <= 9 ? 24 : 16;
    const totalW = totalSlots * boxW + (totalSlots - 1) * gap;
    const startX = (920 - totalW) / 2;
    const boxY = listY + 78;

    const rects = [];
    for (let i = 0; i <= n; i += 1) {
        const x = startX + i * (boxW + gap);
        rects.push({ x, y: boxY, w: boxW, h: boxH, cx: x + boxW / 2, cy: boxY + boxH / 2, isNull: i === n });
    }

    // Arrows between nodes
    for (let i = 0; i < n; i += 1) {
        const a = rects[i];
        const b = rects[i + 1];
        const nextRemoved = nodeStates[i] === "removed";
        const edgeColor = nextRemoved ? PALETTE.border : nodeStates[i] === "kept" ? PALETTE.emerald : PALETTE.borderStrong;
        drawArrowSegment(svg, [a.x + a.w + 2, a.cy], [b.x - 2, b.cy], edgeColor, {
            width: nextRemoved ? 1.2 : 1.8,
            dashed: nextRemoved ? "4 3" : null,
            headLen: 6.5,
            headHalfW: 3.8,
        });
    }

    // Draw nodes
    for (let i = 0; i <= n; i += 1) {
        const r = rects[i];
        if (r.isNull) {
            const isActiveNull = activeIdx === n;
            drawCard(svg, r.x, r.y, r.w, r.h, isActiveNull ? PALETTE.brass : PALETTE.borderStrong, isActiveNull ? 2 : 1.3, isActiveNull ? PALETTE.brassBg : PALETTE.cardInner, 9);
            svg.appendChild(
                svgEl("text", { x: r.cx, y: r.cy, fill: isActiveNull ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "null")
            );
            continue;
        }

        const st = nodeStates[i];
        const isActive = i === activeIdx;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (st === "removed") {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.6;
        } else if (st === "kept") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.8;
        } else if (st === "waiting") {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.5;
        }

        if (isActive) {
            const glow = st === "removed" ? PALETTE.crimsonGlow : st === "kept" ? PALETTE.emeraldGlow : PALETTE.brassGlow;
            svg.appendChild(svgEl("rect", { x: r.x - 4, y: r.y - 4, width: r.w + 8, height: r.h + 8, rx: 12, fill: "none", stroke: glow, "stroke-width": 4 }));
            if (st === "default" || st === "waiting") {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
            }
            bw = 2.2;
        }

        drawCard(svg, r.x, r.y, r.w, r.h, border, bw, fill, 9);
        const valStr = String(list[i]);
        svg.appendChild(
            svgEl("text", { x: r.cx, y: r.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, r.w - 10, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
        );

        // Strike-through line for removed nodes
        if (st === "removed") {
            svg.appendChild(svgEl("line", { x1: r.x + 8, y1: r.y + r.h - 8, x2: r.x + r.w - 8, y2: r.y + 8, stroke: PALETTE.crimson, "stroke-width": 1.6, "stroke-opacity": 0.65 }));
        }

        const tag = st === "removed" ? "skip" : st === "kept" ? "keep" : `#${i}`;
        svg.appendChild(
            svgEl("text", { x: r.cx, y: r.y + r.h + 15, fill: st === "removed" ? PALETTE.crimsonBright : st === "kept" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, tag)
        );

        if (isActive) {
            drawPill(svg, r.cx, r.y - 22, 56, 18, "head", {
                fill: st === "removed" ? PALETTE.crimsonBg : st === "kept" ? PALETTE.emeraldBg : PALETTE.brassBg,
                border: st === "removed" ? PALETTE.crimson : st === "kept" ? PALETTE.emerald : PALETTE.brass,
                fg: st === "removed" ? PALETTE.crimsonBright : st === "kept" ? PALETTE.emerald : PALETTE.brassBright,
                fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
            });
        }
    }

    // Active null head pill
    if (activeIdx === n) {
        const nr = rects[n];
        drawPill(svg, nr.cx, nr.y - 22, 56, 18, "head", {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
        });
    }

    // Bypass / relink arc on unwind
    if (bypassArc) {
        const fromR = rects[bypassArc.from];
        const toR = rects[bypassArc.to];
        const isSkip = bypassArc.kind === "skip";
        const color = isSkip ? PALETTE.crimson : PALETTE.emerald;
        const glow = isSkip ? PALETTE.crimsonGlow : PALETTE.emeraldGlow;
        const p0 = [fromR.cx, fromR.y + fromR.h + 4];
        const p2 = [toR.cx, toR.y + toR.h + 4];
        const p1 = [(p0[0] + p2[0]) / 2, listY + listH - 6];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: glow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.2, "stroke-dasharray": isSkip ? "5 4" : null, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, color, 8, 4.4);
    }

    // 2. Middle Card: Recursion Call Stack
    const midY = 256;
    const midH = 168;
    drawCard(svg, 32, midY, 856, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURSION CALL STACK")
    );
    drawPill(svg, 816, midY + 20, 110, 22, `depth = ${stackFrames.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600,
    });

    if (stackFrames.length === 0) {
        drawCard(svg, 52, midY + 42, 816, 78, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(
            svgEl("text", { x: 460, y: midY + 81, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, phase === "done" ? "call stack unwound completely" : "call stack ready")
        );
    } else {
        const frameMax = 10;
        const fOffset = Math.max(0, stackFrames.length - frameMax);
        const fVis = stackFrames.slice(fOffset);
        const fw = Math.min(118, Math.floor((816 - (fVis.length - 1) * 10) / fVis.length));
        const fh = 76;
        const fx0 = 52;
        const fy = midY + 42;
        for (let i = 0; i < fVis.length; i += 1) {
            const fr = fVis[i];
            const fx = fx0 + i * (fw + 10);
            const isTop = i === fVis.length - 1;
            const tone = fr.status === "skip" ? TONES.crimson : fr.status === "keep" ? TONES.emerald : isTop ? TONES.brass : TONES.indigo;
            drawCard(svg, fx, fy, fw, fh, tone.border, isTop ? 2 : 1.3, tone.fill, 8);
            svg.appendChild(
                svgEl("text", { x: fx + fw / 2, y: fy + 22, fill: tone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(fr.title, fw - 12, 11.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, fr.title)
            );
            svg.appendChild(
                svgEl("text", { x: fx + fw / 2, y: fy + 44, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(fr.sub, fw - 12, 9.8, 8, true), "text-anchor": "middle", "dominant-baseline": "central" }, fr.sub)
            );
            svg.appendChild(
                svgEl("text", { x: fx + fw / 2, y: fy + 62, fill: tone.fg, "font-family": FONT_UI, "font-size": 8.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, fr.state)
            );
        }
    }

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 144, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 816, 11.5, 9, true), "dominant-baseline": "central" }, actionText)
    );

    // 3. Bottom Card: RETURN
    const retY = 438;
    const retCy = retY + 32;
    drawCard(svg, 32, retY, 856, 64, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    const retText = phase === "done"
        ? (resultList.length ? `[${resultList.join(" -> ")} -> null]` : "null (empty list)")
        : activeReturn !== null ? activeReturn : "unwinding...";
    const pillW = Math.max(156, Math.min(480, retText.length * 9 + 44));
    drawPill(svg, 134 + pillW / 2, retCy, pillW, 34, retText, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700,
        icon: phase === "done" ? "check" : null,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time | O(n) stack")
    );

    return svg;
}

function makeStep(title, note, vars, snap) {
    return {
        title,
        note,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderRemoveElementsSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 203,
    title: "203. Remove Linked List Elements",
    subtitle: "Recursively filters `head->next` first, then either skips `head` (`head->val == val`) or rewires `head->next = filteredNext`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 ([1,2,6,3,4,5,6], 6)", input: { list: [1, 2, 6, 3, 4, 5, 6], val: 6 } },
        { name: "All Removed ([7,7,7,7], 7)", input: { list: [7, 7, 7, 7], val: 7 } },
        { name: "Head Removed ([6,1,2,3], 6)", input: { list: [6, 1, 2, 3], val: 6 } },
        { name: "Empty List ([], 1)", input: { list: [], val: 1 } },
    ],
    fields: [
        {
            key: "list",
            label: "list (0..12 comma-separated integers)",
            type: "array",
            placeholder: "1, 2, 6, 3, 4, 5, 6",
        },
        {
            key: "val",
            label: "val (value to remove)",
            type: "number",
            placeholder: "6",
        },
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 6);
        const val = 1 + Math.floor(Math.random() * 5);
        const list = Array.from({ length: len }, () => (Math.random() < 0.35 ? val : 1 + Math.floor(Math.random() * 9)));
        return { list, val };
    },
    code: [
        "ListNode* removeElements(ListNode* head, int val) {",
        "    if (!head) return head;",
        "",
        "    ListNode* filteredNext = removeElements(head->next, val);",
        "",
        "    if (head->val == val) {",
        "        return filteredNext;",
        "    } else {",
        "        head->next = filteredNext;",
        "        return head;",
        "    }",
        "}",
    ],
    trace(input) {
        const { list, val } = validateInput(input);
        const n = list.length;
        const steps = [];
        const nodeStates = Array(n).fill("default");
        const stackFrames = [];

        const headLabel = (idx) => (idx >= n ? "null" : `${list[idx]}`);

        // Descend
        for (let i = 0; i < n; i += 1) {
            nodeStates[i] = "waiting";
            stackFrames.push({
                title: `node(${list[i]})`,
                sub: `idx ${i}`,
                state: "DESCEND",
                status: "waiting",
            });
            steps.push(
                makeStep(
                    `Call removeElements(${list[i]}, ${val})`,
                    `Node \`${list[i]}\` is non-null; recurse into \`head->next\` (${headLabel(i + 1)}).`,
                    { head: list[i], idx: i, depth: stackFrames.length, val },
                    {
                        list, val, phase: "descend", activeIdx: i,
                        nodeStates: [...nodeStates], stackFrames: stackFrames.map((f) => ({ ...f })),
                        activeReturn: null, bypassArc: null,
                        badgeText: `DEPTH ${stackFrames.length}`, badgeTone: "brass", badgeIcon: "down",
                        actionText: `filteredNext = removeElements(head->next, ${val});`,
                        actionColor: PALETTE.brassBright, resultList: [],
                    }
                )
            );
        }

        // Base case (!head)
        stackFrames.push({
            title: "node(null)",
            sub: `idx ${n}`,
            state: "BASE CASE",
            status: "waiting",
        });
        steps.push(
            makeStep(
                "Base case: head == null",
                "Reached end of list (`!head`). Return `nullptr` to begin unwinding.",
                { head: "null", depth: stackFrames.length, val },
                {
                    list, val, phase: "base", activeIdx: n,
                    nodeStates: [...nodeStates], stackFrames: stackFrames.map((f) => ({ ...f })),
                    activeReturn: "nullptr", bypassArc: null,
                    badgeText: "BASE CASE", badgeTone: "indigo", badgeIcon: null,
                    actionText: "if (!head) return head;  // returns nullptr",
                    actionColor: PALETTE.indigo, resultList: [],
                }
            )
        );
        stackFrames.pop();

        // Unwind
        let filteredNextIdx = n;
        const keptIndices = [];

        for (let i = n - 1; i >= 0; i -= 1) {
            const isRemove = list[i] === val;
            const prevFrame = stackFrames[stackFrames.length - 1];
            const nxtLbl = headLabel(filteredNextIdx);

            if (isRemove) {
                nodeStates[i] = "removed";
                prevFrame.state = "RETURN nxt";
                prevFrame.sub = `-> ${nxtLbl}`;
                prevFrame.status = "skip";
                steps.push(
                    makeStep(
                        `Unwind node(${list[i]}): remove (== ${val})`,
                        `\`head->val == ${val}\`, so skip \`${list[i]}\` and return \`filteredNext\` (${nxtLbl}).`,
                        { head: list[i], filteredNext: nxtLbl, action: "skip" },
                        {
                            list, val, phase: "unwind", activeIdx: i,
                            nodeStates: [...nodeStates], stackFrames: stackFrames.map((f) => ({ ...f })),
                            activeReturn: `return ${nxtLbl}`,
                            bypassArc: { from: i, to: filteredNextIdx, kind: "skip" },
                            badgeText: "REMOVE", badgeTone: "crimson", badgeIcon: "cross",
                            actionText: `head->val (${list[i]}) == ${val}  ->  return filteredNext (${nxtLbl})`,
                            actionColor: PALETTE.crimsonBright, resultList: [],
                        }
                    )
                );
            } else {
                nodeStates[i] = "kept";
                prevFrame.state = "KEEP & LINK";
                prevFrame.sub = `next -> ${nxtLbl}`;
                prevFrame.status = "keep";
                keptIndices.unshift(i);
                const arcNeeded = filteredNextIdx !== i + 1;
                steps.push(
                    makeStep(
                        `Unwind node(${list[i]}): keep & link -> ${nxtLbl}`,
                        `\`head->val != ${val}\`, so set \`head->next = ${nxtLbl}\` and return node \`${list[i]}\`.`,
                        { head: list[i], filteredNext: nxtLbl, action: "keep" },
                        {
                            list, val, phase: "unwind", activeIdx: i,
                            nodeStates: [...nodeStates], stackFrames: stackFrames.map((f) => ({ ...f })),
                            activeReturn: `return node(${list[i]})`,
                            bypassArc: arcNeeded ? { from: i, to: filteredNextIdx, kind: "keep" } : null,
                            badgeText: "KEEP", badgeTone: "emerald", badgeIcon: "check",
                            actionText: `head->next = ${nxtLbl};  return head (${list[i]});`,
                            actionColor: PALETTE.emerald, resultList: [],
                        }
                    )
                );
                filteredNextIdx = i;
            }
            stackFrames.pop();
        }

        const resultList = keptIndices.map((idx) => list[idx]);
        steps.push(
            makeStep(
                `Done: ${resultList.length} node${resultList.length === 1 ? "" : "s"} remain`,
                resultList.length
                    ? `Returned new head \`${resultList[0]}\` with list \`[${resultList.join(" -> ")}]\`.`
                    : "All nodes matched `val`; returned `nullptr`.",
                { removedCount: n - resultList.length, keptCount: resultList.length },
                {
                    list, val, phase: "done", activeIdx: filteredNextIdx < n ? filteredNextIdx : -1,
                    nodeStates: [...nodeStates], stackFrames: [],
                    activeReturn: resultList.length ? `${resultList[0]}` : "null", bypassArc: null,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `Filtered ${n - resultList.length} matching node${n - resultList.length === 1 ? "" : "s"}.`,
                    actionColor: PALETTE.emerald, resultList,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: resultList, computationComplete: true });
        return steps;
    },
};
