/**
 * Interactive obsidian atelier SVG stage for LeetCode #237:
 * Delete Node in a Linked List.
 * Grounded strictly in `0/237. Delete Node in a Linked List.md`.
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

const STAGE_W = 920;
const STAGE_H = 500;

function renderDeleteNodeSvg(snap) {
    const {
        displayVals,
        targetIdx,
        phase,
        copiedVal,
        origTargetVal,
        bypassedVal,
        badgeText,
        badgeTone,
        badgeIcon,
    } = snap;

    const svg = createAtelierCanvas(STAGE_W, STAGE_H, `Delete Node in a Linked List: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "237. Delete Node in a Linked List",
        subtitle: `|  node->val = ${origTargetVal}  |  In-place O(1) bypass`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Card 1: Linked List Chain
    const c1Y = 62;
    const c1H = 224;
    drawCard(svg, 32, c1Y, 856, c1H, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: c1Y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LINKED LIST CHAIN")
    );
    drawPill(svg, 816, c1Y + 20, 108, 22, `len = ${phase === "done" || phase === "bypass" ? displayVals.length - 1 : displayVals.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10.5,
    });

    // Layout nodes including trailing NULL sentinel
    const n = displayVals.length;
    const showSlots = phase === "done" ? n : n + 1;
    const gap = Math.max(20, Math.min(44, Math.floor(280 / Math.max(1, n))));
    const nodeW = Math.max(48, Math.min(86, Math.floor((760 - (showSlots - 1) * gap) / showSlots)));
    const nodeH = 54;
    const nullW = 54;
    const nodesList = phase === "done" ? displayVals.filter((_, i) => i !== targetIdx + 1) : displayVals;
    const totalW = nodesList.length * nodeW + (nodesList.length - 1) * gap + gap + nullW;
    const startX = (STAGE_W - totalW) / 2;
    const nodeY = c1Y + 96;
    const nodeCy = nodeY + nodeH / 2;

    const coords = [];
    for (let i = 0; i < nodesList.length; i += 1) {
        const x = startX + i * (nodeW + gap);
        coords.push({ x, y: nodeY, w: nodeW, h: nodeH, cx: x + nodeW / 2, cy: nodeCy, val: nodesList[i] });
    }
    const nullX = startX + nodesList.length * (nodeW + gap);
    const nullBox = { x: nullX, y: nodeY + 7, w: nullW, h: 40, cx: nullX + nullW / 2, cy: nodeCy };

    // Draw nodes
    for (let i = 0; i < coords.length; i += 1) {
        const c = coords[i];
        const isTarget = i === targetIdx;
        const isNext = phase !== "done" && i === targetIdx + 1;
        const isBypassed = (phase === "bypass") && isNext;
        const isBefore = i < targetIdx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.5;
        let dashed = null;

        if (isTarget) {
            if (phase === "done") {
                svg.appendChild(svgEl("rect", { x: c.x - 4, y: c.y - 4, width: c.w + 8, height: c.h + 8, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
            } else {
                svg.appendChild(svgEl("rect", { x: c.x - 4, y: c.y - 4, width: c.w + 8, height: c.h + 8, rx: 13, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
            }
            bw = 2.3;
        } else if (isBypassed) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.6;
            dashed = "5 4";
        } else if (isNext) {
            svg.appendChild(svgEl("rect", { x: c.x - 3, y: c.y - 3, width: c.w + 6, height: c.h + 6, rx: 12, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.1;
        } else if (isBefore) {
            fill = PALETTE.cardInner;
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.2;
        }

        svg.appendChild(svgEl("rect", { x: c.x, y: c.y, width: c.w, height: c.h, rx: 10, fill, stroke: border, "stroke-width": bw, "stroke-dasharray": dashed }));

        const valStr = String(c.val);
        svg.appendChild(
            svgEl("text", { x: c.cx, y: c.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, c.w - 14, 18, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
        );

        // Pointer pills above/below
        if (i === 0 && targetIdx > 0) {
            svg.appendChild(svgEl("text", { x: c.cx, y: c.y - 16, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, "head (hidden)"));
        }
        if (isTarget) {
            drawPill(svg, c.cx, c.y + c.h + 22, 58, 20, "node", {
                fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.brassBg,
                border: phase === "done" ? PALETTE.emerald : PALETTE.brass,
                fg: phase === "done" ? PALETTE.emerald : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 10.5,
            });
            if (phase !== "init" && copiedVal !== null) {
                svg.appendChild(svgEl("text", { x: c.cx, y: c.y + c.h + 44, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `was ${origTargetVal}`));
            }
        }
        if (isNext) {
            drawPill(svg, c.cx, c.y + c.h + 22, isBypassed ? 76 : 82, 20, isBypassed ? "BYPASSED" : "node->next", {
                fill: isBypassed ? PALETTE.crimsonBg : PALETTE.tealBg,
                border: isBypassed ? PALETTE.crimson : PALETTE.teal,
                fg: isBypassed ? PALETTE.crimsonBright : PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
            });
        }

        // Standard next arrows
        const skipOldEdge = phase === "bypass" && isTarget;
        if (!skipOldEdge) {
            const p0 = [c.x + c.w + 2, nodeCy];
            const p1 = i + 1 < coords.length ? [coords[i + 1].x - 3, nodeCy] : [nullBox.x - 3, nodeCy];
            const arrowColor = isBypassed ? PALETTE.crimson : isBefore ? PALETTE.borderStrong : PALETTE.textMuted;
            drawArrowSegment(svg, p0, p1, arrowColor, { width: isBypassed ? 1.4 : 1.9, headLen: 7.5, headHalfW: 4.2, dashed: isBypassed ? "4 3" : null });
        }
    }

    // NULL sentinel box
    svg.appendChild(svgEl("rect", { x: nullBox.x, y: nullBox.y, width: nullBox.w, height: nullBox.h, rx: 8, fill: PALETTE.cardInner, stroke: PALETTE.borderStrong, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
    svg.appendChild(svgEl("text", { x: nullBox.cx, y: nullBox.cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central" }, "NULL"));

    // Curved overhead COPY arc during copy phase
    if (phase === "copy") {
        const src = coords[targetIdx + 1];
        const dst = coords[targetIdx];
        const p0 = [src.cx, src.y - 4];
        const p2 = [dst.cx, dst.y - 4];
        const p1 = [(p0[0] + p2[0]) / 2, c1Y + 34];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arc = svgEl("g", { class: "pv-atelier-beam" });
        arc.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 8, "stroke-linecap": "round" }));
        arc.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealBright, "stroke-width": 2.6, "stroke-linecap": "round" }));
        drawArrowhead(arc, quadBezierPoint(p0, p1, p2, 0.84), p2, PALETTE.tealBright, 9, 4.8);
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(arc, apex[0], apex[1] - 4, 122, 22, `copy val = ${copiedVal}`, {
            fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 10.5,
        });
        svg.appendChild(arc);
    }

    // Curved overhead BYPASS arc during bypass phase
    if (phase === "bypass") {
        const src = coords[targetIdx];
        const destBox = targetIdx + 2 < coords.length ? coords[targetIdx + 2] : nullBox;
        const p0 = [src.cx, src.y - 4];
        const p2 = [destBox.cx, destBox.y - 4];
        const p1 = [(p0[0] + p2[0]) / 2, c1Y + 26];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arc = svgEl("g", { class: "pv-atelier-beam" });
        arc.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 8, "stroke-linecap": "round" }));
        arc.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.8, "stroke-linecap": "round" }));
        drawArrowhead(arc, quadBezierPoint(p0, p1, p2, 0.86), p2, PALETTE.emerald, 9, 4.8);
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(arc, apex[0], apex[1] - 4, 174, 22, `next = next->next (${bypassedVal})`, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 10.2,
        });
        svg.appendChild(arc);
    }

    // Card 2: Memory Operations
    const c2Y = 300;
    const c2H = 104;
    drawCard(svg, 32, c2Y, 856, c2H, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: c2Y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "IN-PLACE POINTER OPERATIONS")
    );

    const op1Done = phase === "copy" || phase === "bypass" || phase === "done";
    const op2Done = phase === "bypass" || phase === "done";
    const op1Tone = op1Done ? TONES.teal : TONES.neutral;
    const op2Tone = op2Done ? TONES.emerald : TONES.neutral;

    drawCard(svg, 52, c2Y + 38, 396, 48, op1Tone.border, 1.4, op1Done ? PALETTE.tealBg : PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 70, y: c2Y + 62, fill: op1Tone.fg, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "1. node->val = node->next->val;"));
    drawPill(svg, 394, c2Y + 62, 86, 22, op1Done ? "DONE" : "PENDING", {
        fill: op1Tone.fill, border: op1Tone.border, fg: op1Tone.fg, fontFamily: FONT_MONO, fontSize: 10, icon: op1Done ? "check" : null,
    });

    drawCard(svg, 472, c2Y + 38, 396, 48, op2Tone.border, 1.4, op2Done ? PALETTE.emeraldBg : PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 490, y: c2Y + 62, fill: op2Tone.fg, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "2. node->next = node->next->next;"));
    drawPill(svg, 814, c2Y + 62, 86, 22, op2Done ? "DONE" : "PENDING", {
        fill: op2Tone.fill, border: op2Tone.border, fg: op2Tone.fg, fontFamily: FONT_MONO, fontSize: 10, icon: op2Done ? "check" : null,
    });

    // Card 3: Result Summary
    const c3Y = 418;
    const c3H = 62;
    const c3Cy = c3Y + c3H / 2;
    const isDone = phase === "done";
    drawCard(svg, 32, c3Y, 856, c3H, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: c3Cy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LIST STATE"));

    const resultListText = `[ ${nodesList.join(" -> ")} -> NULL ]`;
    drawPill(svg, 412, c3Cy, Math.max(220, Math.min(420, resultListText.length * 8.2 + 28)), 34, resultListText, {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.borderStrong,
        fg: isDone ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 13,
        icon: isDone ? "check" : null,
    });
    svg.appendChild(svgEl("text", { x: 868, y: c3Cy, fill: isDone ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, "O(1) time  |  O(1) space"));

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
                    host.appendChild(renderDeleteNodeSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 237,
    title: "237. Delete Node in a Linked List",
    subtitle:
        "Copies `node->next->val` into `node` and redirects `node->next` to `node->next->next` in $O(1)$ time without needing `head`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (delete 5)", input: { values: [4, 5, 1, 9], target: 5 } },
        { name: "Example 2 (delete 1)", input: { values: [4, 5, 1, 9], target: 1 } },
        { name: "Delete Head (10)", input: { values: [10, 20, 30, 40, 50], target: 10 } },
        { name: "Two Nodes (delete 7)", input: { values: [7, 3], target: 7 } },
    ],
    fields: [
        { key: "values", label: "values (unique integers)", type: "array", placeholder: "4, 5, 1, 9" },
        { key: "target", label: "target node value (not last)", type: "number", placeholder: "5" },
    ],
    code: [
        "void deleteNode(ListNode* node) {",
        "    node->val = node->next->val;",
        "    node->next = node->next->next;",
        "}",
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 5);
        const set = new Set();
        while (set.size < len) {
            set.add(Math.floor(Math.random() * 45) - 9);
        }
        const values = [...set];
        const targetIdx = Math.floor(Math.random() * (values.length - 1));
        return { values, target: values[targetIdx] };
    },
    trace(input) {
        const values = input?.values;
        const target = input?.target;
        if (!Array.isArray(values) || values.length < 2) {
            throw new Error("values must contain at least 2 integers.");
        }
        if (values.length > 10) {
            throw new Error("Please keep values to at most 10 nodes for clear display.");
        }
        if (!values.every((v) => Number.isInteger(v))) {
            throw new Error("All list values must be integers.");
        }
        if (new Set(values).size !== values.length) {
            throw new Error("All linked list values must be unique.");
        }
        const targetIdx = values.indexOf(target);
        if (targetIdx === -1) {
            throw new Error(`target = ${target} was not found in values.`);
        }
        if (targetIdx === values.length - 1) {
            throw new Error("target cannot be the last node in the linked list.");
        }

        const nextVal = values[targetIdx + 1];
        const afterNextVal = targetIdx + 2 < values.length ? String(values[targetIdx + 2]) : "NULL";
        const copiedArr = values.slice();
        copiedArr[targetIdx] = nextVal;

        const steps = [
            makeStep(
                `Given pointer to node(${target})`,
                `We do not have head, only node(${target}). Its successor node(${nextVal}) exists.`,
                {
                    displayVals: values.slice(),
                    targetIdx,
                    phase: "init",
                    copiedVal: null,
                    origTargetVal: target,
                    bypassedVal: afterNextVal,
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                }
            ),
            makeStep(
                `Copy value: node->val = ${nextVal}`,
                `Overwrite node(${target}) with successor's value ${nextVal}. Now both adjacent nodes hold ${nextVal}.`,
                {
                    displayVals: copiedArr.slice(),
                    targetIdx,
                    phase: "copy",
                    copiedVal: nextVal,
                    origTargetVal: target,
                    bypassedVal: afterNextVal,
                    badgeText: "COPY VAL",
                    badgeTone: "teal",
                    badgeIcon: "left",
                }
            ),
            makeStep(
                `Bypass next: node->next = ${afterNextVal}`,
                `Redirect node->next over the duplicate successor node(${nextVal}) directly to ${afterNextVal}.`,
                {
                    displayVals: copiedArr.slice(),
                    targetIdx,
                    phase: "bypass",
                    copiedVal: nextVal,
                    origTargetVal: target,
                    bypassedVal: afterNextVal,
                    badgeText: "BYPASS NEXT",
                    badgeTone: "emerald",
                    badgeIcon: "right",
                }
            ),
            makeStep(
                `Complete: ${target} removed in O(1)`,
                `The list now contains ${values.length - 1} nodes with all relative order preserved.`,
                {
                    displayVals: copiedArr.slice(),
                    targetIdx,
                    phase: "done",
                    copiedVal: nextVal,
                    origTargetVal: target,
                    bypassedVal: afterNextVal,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            ),
        ];

        Object.assign(steps.at(-1), { result: values.filter((_, i) => i !== targetIdx), computationComplete: true });
        return steps;
    },
};
