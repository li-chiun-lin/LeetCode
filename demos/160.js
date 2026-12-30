/**
 * Interactive obsidian atelier SVG visualization for LeetCode #160:
 * Intersection of Two Linked Lists.
 * Grounded strictly in `0/160. Intersection of Two Linked Lists.md`:
 *   - if (headA == nullptr || headB == nullptr) return nullptr;
 *   - ListNode *ptrA = headA; ListNode *ptrB = headB;
 *   - while (ptrA != ptrB) { ptrA = ptrA ? ptrA->next : headB; ptrB = ptrB ? ptrB->next : headA; }
 *   - return ptrA;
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
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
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
                    host.appendChild(renderIntersectionSvg(snap));
                },
            },
        ],
    };
}

function buildGraph(prefixA, prefixB, shared) {
    const nodes = [];
    const idsA = [];
    const idsB = [];
    const idsShared = [];

    prefixA.forEach((val, idx) => {
        const id = `A${idx}`;
        idsA.push(id);
        nodes.push({ id, val, group: "A", idx });
    });
    prefixB.forEach((val, idx) => {
        const id = `B${idx}`;
        idsB.push(id);
        nodes.push({ id, val, group: "B", idx });
    });
    shared.forEach((val, idx) => {
        const id = `S${idx}`;
        idsShared.push(id);
        nodes.push({ id, val, group: "S", idx });
    });

    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    const nextMap = new Map();

    for (let i = 0; i < idsA.length; i += 1) {
        nextMap.set(idsA[i], i + 1 < idsA.length ? idsA[i + 1] : idsShared[0] ?? null);
    }
    for (let i = 0; i < idsB.length; i += 1) {
        nextMap.set(idsB[i], i + 1 < idsB.length ? idsB[i + 1] : idsShared[0] ?? null);
    }
    for (let i = 0; i < idsShared.length; i += 1) {
        nextMap.set(idsShared[i], i + 1 < idsShared.length ? idsShared[i + 1] : null);
    }

    const headA = idsA[0] ?? idsShared[0] ?? null;
    const headB = idsB[0] ?? idsShared[0] ?? null;
    const lenA = idsA.length + idsShared.length;
    const lenB = idsB.length + idsShared.length;
    return { nodes, nodeById, nextMap, idsA, idsB, idsShared, headA, headB, lenA, lenB };
}

function layoutGraph(graph, cardX, cardY, cardW, cardH) {
    const { idsA, idsB, idsShared } = graph;
    const hasShared = idsShared.length > 0;
    const leftPad = 108;
    const rightPad = 42;
    const nullW = 54;

    const maxPrefix = Math.max(idsA.length, idsB.length, 1);
    const sharedSlots = hasShared ? idsShared.length : 0;
    const totalCols = hasShared ? maxPrefix + sharedSlots + 1 : maxPrefix + 1;

    const usableW = cardW - leftPad - rightPad - nullW;
    const pitch = totalCols > 1 ? Math.min(82, usableW / Math.max(1, totalCols - 0.3)) : 82;
    const nodeW = Math.max(36, Math.min(54, pitch - 22));
    const nodeH = 38;

    const yA = cardY + 76;
    const yB = cardY + cardH - 64;
    const yMid = (yA + yB) / 2;

    const pos = new Map();
    const startX = cardX + leftPad;

    const aOffset = hasShared ? Math.max(0, maxPrefix - idsA.length) : 0;
    const bOffset = hasShared ? Math.max(0, maxPrefix - idsB.length) : 0;

    idsA.forEach((id, i) => {
        const cx = startX + (aOffset + i) * pitch + nodeW / 2;
        pos.set(id, { cx, cy: yA, w: nodeW, h: nodeH, label: String(graph.nodeById.get(id).val) });
    });

    idsB.forEach((id, i) => {
        const cx = startX + (bOffset + i) * pitch + nodeW / 2;
        pos.set(id, { cx, cy: yB, w: nodeW, h: nodeH, label: String(graph.nodeById.get(id).val) });
    });

    let nullAPos;
    let nullBPos;

    if (hasShared) {
        const sharedStartX = startX + maxPrefix * pitch;
        idsShared.forEach((id, i) => {
            const cx = sharedStartX + i * pitch + nodeW / 2;
            pos.set(id, { cx, cy: yMid, w: nodeW, h: nodeH, label: String(graph.nodeById.get(id).val) });
        });
        const nullCx = sharedStartX + idsShared.length * pitch + nullW / 2 - 4;
        nullAPos = { cx: nullCx, cy: yMid, w: nullW, h: 30, label: "null" };
        nullBPos = nullAPos;
    } else {
        const nullACx = startX + idsA.length * pitch + nullW / 2 - 4;
        const nullBCx = startX + idsB.length * pitch + nullW / 2 - 4;
        nullAPos = { cx: nullACx, cy: yA, w: nullW, h: 30, label: "null" };
        nullBPos = { cx: nullBCx, cy: yB, w: nullW, h: 30, label: "null" };
    }

    return { pos, nullAPos, nullBPos, yA, yB, yMid, nodeW, nodeH };
}

function pointerAnchor(id, track, layout) {
    if (id !== null) return layout.pos.get(id);
    return track === "A" ? layout.nullAPos : layout.nullBPos;
}

function renderIntersectionSvg(snap) {
    const { graph, ptrA, ptrB, trackA, trackB, stepsA, stepsB, switchedA, switchedB } = snap;
    const width = 920;
    const listCardY = 60;
    const listCardH = 248;
    const midY = listCardY + listCardH + 14;
    const midH = 166;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Intersection of Two Linked Lists: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "160. Intersection of Two Linked Lists",
        subtitle: `|  lenA=${graph.lenA}, lenB=${graph.lenB}, shared=${graph.idsShared.length}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Y-shaped linked list diagram
    drawCard(svg, 32, listCardY, 856, listCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: listCardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "LINKED STRUCTURE (read-only)")
    );
    const legendX = 638;
    drawPill(svg, legendX, listCardY + 20, 74, 20, "ptrA", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10 });
    drawPill(svg, legendX + 86, listCardY + 20, 74, 20, "ptrB", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 10 });
    drawPill(svg, legendX + 186, listCardY + 20, 98, 20, "shared tail", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 9.5 });

    const layout = layoutGraph(graph, 32, listCardY, 856, listCardH);

    // Row labels
    svg.appendChild(svgEl("text", { x: 52, y: layout.yA, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "headA"));
    svg.appendChild(svgEl("text", { x: 52, y: layout.yB, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "headB"));

    // Draw edges
    const drawEdgeBetween = (fromPos, toPos, color, dashed = null) => {
        const p0 = [fromPos.cx + fromPos.w / 2 + 2, fromPos.cy];
        const p1 = [toPos.cx - toPos.w / 2 - 3, toPos.cy];
        drawArrowSegment(svg, p0, p1, color, { width: 1.9, headLen: 7, headHalfW: 3.8, dashed });
    };

    if (graph.idsA.length === 0 && graph.headA !== null) {
        drawArrowSegment(svg, [96, layout.yA], [layout.pos.get(graph.headA).cx - layout.nodeW / 2 - 3, layout.pos.get(graph.headA).cy], PALETTE.brass, { width: 1.6, headLen: 6.5, headHalfW: 3.6 });
    } else if (graph.idsA.length === 0) {
        drawArrowSegment(svg, [96, layout.yA], [layout.nullAPos.cx - layout.nullAPos.w / 2 - 3, layout.nullAPos.cy], PALETTE.borderStrong, { width: 1.6, headLen: 6.5, headHalfW: 3.6, dashed: "4 3" });
    }

    if (graph.idsB.length === 0 && graph.headB !== null) {
        drawArrowSegment(svg, [96, layout.yB], [layout.pos.get(graph.headB).cx - layout.nodeW / 2 - 3, layout.pos.get(graph.headB).cy], PALETTE.teal, { width: 1.6, headLen: 6.5, headHalfW: 3.6 });
    } else if (graph.idsB.length === 0) {
        drawArrowSegment(svg, [96, layout.yB], [layout.nullBPos.cx - layout.nullBPos.w / 2 - 3, layout.nullBPos.cy], PALETTE.borderStrong, { width: 1.6, headLen: 6.5, headHalfW: 3.6, dashed: "4 3" });
    }

    graph.idsA.forEach((id) => {
        const nxt = graph.nextMap.get(id);
        const target = nxt ? layout.pos.get(nxt) : layout.nullAPos;
        drawEdgeBetween(layout.pos.get(id), target, PALETTE.brass);
    });
    graph.idsB.forEach((id) => {
        const nxt = graph.nextMap.get(id);
        const target = nxt ? layout.pos.get(nxt) : layout.nullBPos;
        drawEdgeBetween(layout.pos.get(id), target, PALETTE.teal);
    });
    graph.idsShared.forEach((id) => {
        const nxt = graph.nextMap.get(id);
        const target = nxt ? layout.pos.get(nxt) : layout.nullAPos;
        drawEdgeBetween(layout.pos.get(id), target, PALETTE.indigo);
    });

    // Draw nodes
    const meeting = snap.done && ptrA !== null && ptrA === ptrB;
    const drawNodeBox = (p, group, id) => {
        const isA = ptrA === id;
        const isB = ptrB === id;
        const isInter = id === graph.idsShared[0];

        let fill = PALETTE.cardInner;
        let border = group === "S" ? PALETTE.indigo : group === "A" ? PALETTE.brass : PALETTE.teal;
        let fg = PALETTE.text;
        let bw = 1.6;

        if (meeting && isA && isB) {
            svg.appendChild(svgEl("rect", { x: p.cx - p.w / 2 - 5, y: p.cy - p.h / 2 - 5, width: p.w + 10, height: p.h + 10, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.4;
        } else if (isA && isB) {
            svg.appendChild(svgEl("rect", { x: p.cx - p.w / 2 - 4, y: p.cy - p.h / 2 - 4, width: p.w + 8, height: p.h + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isA) {
            fill = PALETTE.brassBg;
            border = PALETTE.brassBright;
            fg = PALETTE.brassBright;
            bw = 2.2;
        } else if (isB) {
            fill = PALETTE.tealBg;
            border = PALETTE.tealBright;
            fg = PALETTE.tealBright;
            bw = 2.2;
        } else if (group === "S") {
            fill = PALETTE.indigoBg;
        }

        svg.appendChild(svgEl("rect", { x: p.cx - p.w / 2, y: p.cy - p.h / 2, width: p.w, height: p.h, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(p.label, p.w - 10, 15, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, p.label)
        );
        if (isInter && !(meeting && isA)) {
            svg.appendChild(svgEl("text", { x: p.cx, y: p.cy + p.h / 2 + 12, fill: PALETTE.indigo, "font-family": FONT_UI, "font-size": 8.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "merge"));
        }
    };

    graph.nodes.forEach((n) => drawNodeBox(layout.pos.get(n.id), n.group, n.id));

    const drawNullBox = (p, activeA, activeB) => {
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textSubtle;
        if (activeA && activeB) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        } else if (activeA) {
            fill = PALETTE.brassBg;
            border = PALETTE.brassBright;
            fg = PALETTE.brassBright;
        } else if (activeB) {
            fill = PALETTE.tealBg;
            border = PALETTE.tealBright;
            fg = PALETTE.tealBright;
        }
        svg.appendChild(svgEl("rect", { x: p.cx - p.w / 2, y: p.cy - p.h / 2, width: p.w, height: p.h, rx: 7, fill, stroke: border, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
        svg.appendChild(svgEl("text", { x: p.cx, y: p.cy, fill: fg, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "null"));
    };

    const sharedNull = graph.idsShared.length > 0;
    if (sharedNull) {
        drawNullBox(layout.nullAPos, ptrA === null && !snap.earlyReturn, ptrB === null && !snap.earlyReturn);
    } else {
        drawNullBox(layout.nullAPos, ptrA === null && trackA === "A", ptrB === null && trackB === "A");
        drawNullBox(layout.nullBPos, ptrA === null && trackA === "B", ptrB === null && trackB === "B");
    }

    // Switch beams (top layer inside card) when a pointer redirects to the other head
    if (snap.justSwitchedA && graph.headB !== null) {
        const p0 = [layout.nullAPos.cx, layout.nullAPos.cy - 16];
        const dest = layout.pos.get(graph.headB);
        const p2 = [dest.cx, dest.cy - dest.h / 2 - 4];
        const p1 = [(p0[0] + p2[0]) / 2, listCardY + 34];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.brassBright, "stroke-width": 2.2, "stroke-dasharray": "6 4", "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.88), p2, PALETTE.brassBright, 8.5, 4.4);
        const midPt = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, midPt[0], Math.max(listCardY + 46, midPt[1]), 116, 18, "ptrA -> headB", { fill: PALETTE.brassBg, border: PALETTE.brassBright, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.5 });
    }
    if (snap.justSwitchedB && graph.headA !== null) {
        const p0 = [layout.nullBPos.cx, layout.nullBPos.cy + 16];
        const dest = layout.pos.get(graph.headA);
        const p2 = [dest.cx, dest.cy + dest.h / 2 + 4];
        const p1 = [(p0[0] + p2[0]) / 2, listCardY + listCardH - 18];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.tealBright, "stroke-width": 2.2, "stroke-dasharray": "6 4", "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.88), p2, PALETTE.tealBright, 8.5, 4.4);
        const midPt = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, midPt[0], Math.min(listCardY + listCardH - 22, midPt[1]), 116, 18, "ptrB -> headA", { fill: PALETTE.tealBg, border: PALETTE.tealBright, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9.5 });
    }

    // Pointer pills above/below active nodes
    if (!snap.earlyReturn) {
        const aAnchor = pointerAnchor(ptrA, trackA, layout);
        const bAnchor = pointerAnchor(ptrB, trackB, layout);
        if (aAnchor) {
            const topY = aAnchor.cy - aAnchor.h / 2 - 24;
            drawPill(svg, aAnchor.cx, topY, 54, 19, switchedA ? "ptrA*" : "ptrA", {
                fill: PALETTE.brassBg, border: PALETTE.brassBright, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10,
            });
            drawArrowSegment(svg, [aAnchor.cx, topY + 10], [aAnchor.cx, aAnchor.cy - aAnchor.h / 2 - 2], PALETTE.brassBright, { width: 1.6, headLen: 5.5, headHalfW: 3.3 });
        }
        if (bAnchor) {
            const botY = bAnchor.cy + bAnchor.h / 2 + 24;
            drawPill(svg, bAnchor.cx, botY, 54, 19, switchedB ? "ptrB*" : "ptrB", {
                fill: PALETTE.tealBg, border: PALETTE.tealBright, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 10,
            });
            drawArrowSegment(svg, [bAnchor.cx, botY - 10], [bAnchor.cx, bAnchor.cy + bAnchor.h / 2 + 2], PALETTE.tealBright, { width: 1.6, headLen: 5.5, headHalfW: 3.3 });
        }
    }

    // Middle Left Card: Pointer State & Rules
    drawCard(svg, 32, midY, 412, midH, meeting ? PALETTE.emerald : PALETTE.border, meeting ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "POINTER TRANSITIONS"));

    const fmtPtr = (id) => (id === null ? "nullptr" : `node(${graph.nodeById.get(id).val}) [${id}]`);
    drawCard(svg, 50, midY + 40, 376, 36, PALETTE.brass, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 64, y: midY + 58, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, `ptrA = ${fmtPtr(ptrA)}`));
    svg.appendChild(svgEl("text", { x: 412, y: midY + 58, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `list ${trackA}${switchedA ? " (switched)" : ""}`));

    drawCard(svg, 50, midY + 84, 376, 36, PALETTE.teal, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 64, y: midY + 102, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, `ptrB = ${fmtPtr(ptrB)}`));
    svg.appendChild(svgEl("text", { x: 412, y: midY + 102, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `list ${trackB}${switchedB ? " (switched)" : ""}`));

    svg.appendChild(svgEl("text", { x: 52, y: midY + 142, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 372, 11, 8.5, true), "dominant-baseline": "central" }, snap.actionText));

    // Middle Right Card: Distance Equalization Track
    drawCard(svg, 464, midY, 424, midH);
    svg.appendChild(svgEl("text", { x: 484, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "EQUALIZED DISTANCE"));
    svg.appendChild(svgEl("text", { x: 868, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `steps = ${stepsA}`));

    const totalWalk = Math.max(1, graph.lenA + graph.lenB);
    const barX = 484;
    const barW = 384;
    const barH = 22;

    const drawWalkBar = (y, label, seg1Len, seg1Color, seg2Len, seg2Color, currentSteps, markerColor) => {
        svg.appendChild(svgEl("text", { x: barX, y: y - 11, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, label));
        drawCard(svg, barX, y, barW, barH, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 6);
        const w1 = (seg1Len / totalWalk) * barW;
        const w2 = (seg2Len / totalWalk) * barW;
        if (w1 > 0) svg.appendChild(svgEl("rect", { x: barX + 1, y: y + 1, width: Math.max(2, w1 - 1), height: barH - 2, rx: 5, fill: seg1Color, opacity: 0.42 }));
        if (w2 > 0) svg.appendChild(svgEl("rect", { x: barX + w1, y: y + 1, width: Math.max(2, w2 - 1), height: barH - 2, rx: 5, fill: seg2Color, opacity: 0.42 }));
        const ratio = Math.min(1, currentSteps / totalWalk);
        const mx = barX + ratio * barW;
        svg.appendChild(svgEl("rect", { x: barX, y, width: Math.max(0, ratio * barW), height: barH, rx: 6, fill: "none", stroke: markerColor, "stroke-width": 2 }));
        svg.appendChild(svgEl("circle", { cx: mx, cy: y + barH / 2, r: 5.5, fill: markerColor, stroke: PALETTE.bg, "stroke-width": 1.5 }));
    };

    drawWalkBar(midY + 56, `ptrA: A (${graph.lenA}) -> null -> B (${graph.lenB})`, graph.lenA, PALETTE.brass, graph.lenB, PALETTE.teal, stepsA, PALETTE.brassBright);
    drawWalkBar(midY + 106, `ptrB: B (${graph.lenB}) -> null -> A (${graph.lenA})`, graph.lenB, PALETTE.teal, graph.lenA, PALETTE.brass, stepsB, PALETTE.tealBright);

    const aLen = graph.idsA.length;
    const bLen = graph.idsB.length;
    const cLen = graph.idsShared.length;
    const eqText = cLen > 0 ? `a + c + b = ${aLen} + ${cLen} + ${bLen} = ${aLen + cLen + bLen}  |  b + c + a = ${bLen} + ${cLen} + ${aLen}` : `Disjoint: both reach nullptr at step ${graph.lenA + graph.lenB}`;
    svg.appendChild(svgEl("text", { x: 484, y: midY + 146, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(eqText, 384, 10, 8.2, true), "dominant-baseline": "central" }, eqText));

    // Bottom Return Card
    const retCy = retY + 33;
    const retOutline = meeting ? PALETTE.emerald : snap.done ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 66, retOutline, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "getIntersectionNode(headA, headB)"));

    const pillTxt = !snap.done ? "pending" : ptrA !== null ? `node(${graph.nodeById.get(ptrA).val})` : "nullptr";
    const pillTone = meeting ? { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check" } : snap.done ? { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, icon: "cross" } : { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, icon: null };
    const pillW = Math.max(132, Math.ceil(estTextWidth(pillTxt, 15, true) + 52));
    drawPill(svg, 466, retCy, pillW, 36, pillTxt, { ...pillTone, fontFamily: FONT_MONO, fontSize: 15, strokeWidth: 1.6 });
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.returnRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.returnRight, 310, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.returnRight));

    return svg;
}

export default {
    id: 160,
    title: "160. Intersection of Two Linked Lists — Two Pointers",
    subtitle: "Redirects `ptrA` to `headB` and `ptrB` to `headA` on `nullptr` so both traverse equal distance $m + n$.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { prefixA: [4, 1], prefixB: [5, 6, 1], shared: [8, 4, 5] } },
        { name: "Example 2", input: { prefixA: [1, 9, 1], prefixB: [3], shared: [2, 4] } },
        { name: "No Intersection", input: { prefixA: [2, 6, 4], prefixB: [1, 5], shared: [] } },
        { name: "Empty List A", input: { prefixA: [], prefixB: [3, 7], shared: [] } },
    ],
    fields: [
        { key: "prefixA", label: "List A prefix (before merge)", type: "array", placeholder: "4, 1" },
        { key: "prefixB", label: "List B prefix (before merge)", type: "array", placeholder: "5, 6, 1" },
        { key: "shared", label: "Shared tail (empty = no intersection)", type: "array", placeholder: "8, 4, 5" },
    ],
    code: [
        "if (headA == nullptr || headB == nullptr)",
        "    return nullptr;",
        "",
        "ListNode *ptrA = headA;",
        "ListNode *ptrB = headB;",
        "",
        "while (ptrA != ptrB) {",
        "    ptrA = ptrA ? ptrA->next : headB;",
        "    ptrB = ptrB ? ptrB->next : headA;",
        "}",
        "",
        "return ptrA;",
    ],
    randomInput() {
        const intersect = Math.random() < 0.7;
        const pA = Array.from({ length: randInt(1, 4) }, () => randInt(1, 15));
        const pB = Array.from({ length: randInt(1, 4) }, () => randInt(1, 15));
        const shared = intersect ? Array.from({ length: randInt(1, 3) }, () => randInt(1, 15)) : [];
        return { prefixA: pA, prefixB: pB, shared };
    },
    trace(input) {
        const prefixA = input?.prefixA ?? [];
        const prefixB = input?.prefixB ?? [];
        const shared = input?.shared ?? [];

        for (const [name, arr] of [["prefixA", prefixA], ["prefixB", prefixB], ["shared", shared]]) {
            if (!Array.isArray(arr) || !arr.every((v) => Number.isInteger(v))) {
                throw new Error(`${name} must be a comma-separated list of integers.`);
            }
        }
        if (prefixA.length > 6 || prefixB.length > 6 || shared.length > 5) {
            throw new Error("Keep prefixA <= 6, prefixB <= 6, and shared <= 5 for clear layout.");
        }

        const graph = buildGraph(prefixA, prefixB, shared);
        const steps = [];

        if (graph.headA === null || graph.headB === null) {
            steps.push(
                makeStep(
                    "Empty input list: return nullptr",
                    "Guard `headA == nullptr || headB == nullptr` triggers immediately.",
                    {
                        graph, ptrA: graph.headA, ptrB: graph.headB,
                        trackA: "A", trackB: "B", stepsA: 0, stepsB: 0,
                        switchedA: false, switchedB: false, justSwitchedA: false, justSwitchedB: false,
                        earlyReturn: true, done: true,
                        badgeText: "EARLY RETURN", badgeTone: "crimson", badgeIcon: "cross",
                        actionText: "One head is nullptr -> return nullptr", actionColor: PALETTE.crimsonBright,
                        returnRight: "O(1) time | empty list", returnRightColor: PALETTE.crimsonBright,
                    }
                )
            );
            Object.assign(steps.at(-1), { result: null, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        let ptrA = graph.headA;
        let ptrB = graph.headB;
        let trackA = "A";
        let trackB = "B";
        let switchedA = false;
        let switchedB = false;
        let stepsA = 0;
        let stepsB = 0;

        steps.push(
            makeStep(
                "Initialize `ptrA = headA`, `ptrB = headB`",
                "Both pointers begin at their respective heads before entering `while (ptrA != ptrB)`.",
                {
                    graph, ptrA, ptrB, trackA, trackB, stepsA, stepsB,
                    switchedA, switchedB, justSwitchedA: false, justSwitchedB: false,
                    earlyReturn: false, done: false,
                    badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                    actionText: "Ready: advance together until ptrA == ptrB", actionColor: PALETTE.textMuted,
                    returnRight: "O(m + n) time  |  O(1) space", returnRightColor: PALETTE.textSubtle,
                }
            )
        );

        let guard = 0;
        while (ptrA !== ptrB && guard < 120) {
            guard += 1;
            const prevA = ptrA;
            const prevB = ptrB;
            let justSwitchedA = false;
            let justSwitchedB = false;

            if (ptrA !== null) {
                ptrA = graph.nextMap.get(ptrA) ?? null;
            } else {
                ptrA = graph.headB;
                trackA = "B";
                switchedA = true;
                justSwitchedA = true;
            }
            if (ptrB !== null) {
                ptrB = graph.nextMap.get(ptrB) ?? null;
            } else {
                ptrB = graph.headA;
                trackB = "A";
                switchedB = true;
                justSwitchedB = true;
            }

            stepsA += 1;
            stepsB += 1;

            const descA = justSwitchedA ? "ptrA = headB" : `ptrA = ${prevA}->next`;
            const descB = justSwitchedB ? "ptrB = headA" : `ptrB = ${prevB}->next`;
            const actionText = `${descA}   |   ${descB}`;

            const badgeText = justSwitchedA || justSwitchedB ? "SWITCH HEAD" : "ADVANCE";
            const badgeTone = justSwitchedA || justSwitchedB ? "brass" : "teal";

            if (ptrA !== ptrB) {
                steps.push(
                    makeStep(
                        `Step ${stepsA}: ${actionText}`,
                        justSwitchedA || justSwitchedB
                            ? "Redirecting from `nullptr` to the opposite head equalizes path length."
                            : "`ptrA != ptrB`, so both move forward one link.",
                        {
                            graph, ptrA, ptrB, trackA, trackB, stepsA, stepsB,
                            switchedA, switchedB, justSwitchedA, justSwitchedB,
                            earlyReturn: false, done: false,
                            badgeText, badgeTone, badgeIcon: "right",
                            actionText, actionColor: badgeTone === "brass" ? PALETTE.brassBright : PALETTE.tealBright,
                            returnRight: `step ${stepsA} | ptrA != ptrB`, returnRightColor: PALETTE.textSubtle,
                        }
                    )
                );
            } else {
                const isHit = ptrA !== null;
                steps.push(
                    makeStep(
                        isHit ? `Intersection found at node ${graph.nodeById.get(ptrA).val}` : "Both reached nullptr: no intersection",
                        isHit
                            ? `After ${stepsA} steps both pointers meet at the first shared node (${ptrA}).`
                            : `After ${stepsA} steps (${graph.lenA} + ${graph.lenB}) both pointers are nullptr simultaneously.`,
                        {
                            graph, ptrA, ptrB, trackA, trackB, stepsA, stepsB,
                            switchedA, switchedB, justSwitchedA, justSwitchedB,
                            earlyReturn: false, done: true,
                            badgeText: isHit ? "INTERSECTION" : "NO INTERSECTION",
                            badgeTone: isHit ? "emerald" : "crimson",
                            badgeIcon: isHit ? "check" : "cross",
                            actionText: `Loop exits: ptrA == ptrB (${isHit ? graph.nodeById.get(ptrA).val : "nullptr"})`,
                            actionColor: isHit ? PALETTE.emerald : PALETTE.crimsonBright,
                            returnRight: isHit ? `met in ${stepsA} steps` : `ended in ${stepsA} steps`,
                            returnRightColor: isHit ? PALETTE.emerald : PALETTE.crimsonBright,
                        }
                    )
                );
            }
        }

        if (steps.length === 1 && ptrA === ptrB) {
            const isHit = ptrA !== null;
            steps.push(
                makeStep(
                    isHit ? `Immediate match at head (${graph.nodeById.get(ptrA).val})` : "Both heads are nullptr",
                    "`ptrA == ptrB` right after initialization, so the loop executes zero times.",
                    {
                        graph, ptrA, ptrB, trackA, trackB, stepsA, stepsB,
                        switchedA, switchedB, justSwitchedA: false, justSwitchedB: false,
                        earlyReturn: false, done: true,
                        badgeText: isHit ? "INTERSECTION" : "NO INTERSECTION",
                        badgeTone: isHit ? "emerald" : "crimson",
                        badgeIcon: isHit ? "check" : "cross",
                        actionText: "headA == headB -> return ptrA immediately",
                        actionColor: isHit ? PALETTE.emerald : PALETTE.crimsonBright,
                        returnRight: "0 loop iterations",
                        returnRightColor: isHit ? PALETTE.emerald : PALETTE.crimsonBright,
                    }
                )
            );
        }

        Object.assign(steps.at(-1), { result: ptrA === null ? null : graph.nodeById.get(ptrA).val, computationComplete: ptrA === ptrB, playbackTruncated: ptrA !== ptrB });
        return steps;
    },
};
