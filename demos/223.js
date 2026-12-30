/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #223: Rectangle Area.
 * Grounded strictly in `0/223. Rectangle Area.md`:
 *   - int overlap(int a1, int a2, int b1, int b2) { return min(a2, b2) - max(a1, b1); }
 *   - int overlapWidth = max(overlap(ax1, ax2, bx1, bx2), 0);
 *   - int overlapHeight = max(overlap(ay1, ay2, by1, by2), 0);
 *   - int overlapArea = overlapWidth * overlapHeight;
 *   - return (ax2 - ax1) * (ay2 - ay1) + (bx2 - bx1) * (by2 - by1) - overlapArea;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderRectAreaSvg(snap) {
    const {
        ax1, ay1, ax2, ay2, bx1, by1, bx2, by2,
        rawX, rawY, overlapWidth, overlapHeight, overlapArea,
        areaA, areaB, totalArea, stage, badgeText, badgeTone, badgeIcon,
    } = snap;

    const totalH = 492;
    const svg = createAtelierCanvas(920, totalH, `Rectangle Area: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "223. Rectangle Area",
        subtitle: "|  2D Cartesian plane  |  Inclusion-exclusion",
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Left Card: Coordinate Plane
    const plane = { x: 32, y: 58, w: 530, h: 410 };
    drawCard(svg, plane.x, plane.y, plane.w, plane.h, stage >= 6 ? PALETTE.emerald : PALETTE.border, stage >= 6 ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: plane.x + 20, y: plane.y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "2D COORDINATE PLANE"));

    drawPill(svg, plane.x + plane.w - 140, plane.y + 20, 74, 20, "Rect A", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10 });
    drawPill(svg, plane.x + plane.w - 58, plane.y + 20, 74, 20, "Rect B", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10 });

    const plotX = plane.x + 56;
    const plotY = plane.y + 44;
    const plotW = plane.w - 86;
    const plotH = plane.h - 106;

    const minX = Math.min(ax1, bx1, 0) - 1;
    const maxX = Math.max(ax2, bx2, 0) + 1;
    const minY = Math.min(ay1, by1, 0) - 1;
    const maxY = Math.max(ay2, by2, 0) + 1;
    const spanX = Math.max(2, maxX - minX);
    const spanY = Math.max(2, maxY - minY);
    const scale = Math.min(plotW / spanX, plotH / spanY);
    const drawnW = spanX * scale;
    const drawnH = spanY * scale;
    const ox = plotX + (plotW - drawnW) / 2;
    const oy = plotY + (plotH - drawnH) / 2;

    const mapX = (x) => ox + (x - minX) * scale;
    const mapY = (y) => oy + (maxY - y) * scale;

    // Plot background
    svg.appendChild(svgEl("rect", { x: ox, y: oy, width: drawnW, height: drawnH, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1 }));

    // Grid lines
    const tickStepX = spanX <= 16 ? 1 : spanX <= 40 ? 5 : Math.ceil(spanX / 10);
    const tickStepY = spanY <= 16 ? 1 : spanY <= 40 ? 5 : Math.ceil(spanY / 10);
    for (let gx = Math.ceil(minX / tickStepX) * tickStepX; gx <= maxX; gx += tickStepX) {
        const px = mapX(gx);
        svg.appendChild(svgEl("line", { x1: px, y1: oy, x2: px, y2: oy + drawnH, stroke: gx === 0 ? PALETTE.borderStrong : "#182330", "stroke-width": gx === 0 ? 1.6 : 1 }));
    }
    for (let gy = Math.ceil(minY / tickStepY) * tickStepY; gy <= maxY; gy += tickStepY) {
        const py = mapY(gy);
        svg.appendChild(svgEl("line", { x1: ox, y1: py, x2: ox + drawnW, y2: py, stroke: gy === 0 ? PALETTE.borderStrong : "#182330", "stroke-width": gy === 0 ? 1.6 : 1 }));
    }

    // Rect A (brass)
    const rxA = mapX(ax1);
    const ryA = mapY(ay2);
    const rwA = (ax2 - ax1) * scale;
    const rhA = (ay2 - ay1) * scale;
    svg.appendChild(svgEl("rect", { x: rxA, y: ryA, width: rwA, height: rhA, fill: "#d9a04e", "fill-opacity": "0.24", stroke: PALETTE.brass, "stroke-width": 2.2 }));
    svg.appendChild(svgEl("text", { x: rxA + rwA / 2, y: ryA + rhA / 2, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "A"));

    // Rect B (indigo)
    const rxB = mapX(bx1);
    const ryB = mapY(by2);
    const rwB = (bx2 - bx1) * scale;
    const rhB = (by2 - by1) * scale;
    svg.appendChild(svgEl("rect", { x: rxB, y: ryB, width: rwB, height: rhB, fill: "#7c9eda", "fill-opacity": "0.24", stroke: PALETTE.indigo, "stroke-width": 2.2 }));
    svg.appendChild(svgEl("text", { x: rxB + rwB / 2, y: ryB + rhB / 2, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "B"));

    // X-axis projection bars
    if (stage >= 2) {
        const yBar = oy + drawnH + 16;
        svg.appendChild(svgEl("line", { x1: mapX(ax1), y1: yBar, x2: mapX(ax2), y2: yBar, stroke: PALETTE.brass, "stroke-width": 4, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("line", { x1: mapX(bx1), y1: yBar + 9, x2: mapX(bx2), y2: yBar + 9, stroke: PALETTE.indigo, "stroke-width": 4, "stroke-linecap": "round" }));
        const ix1 = Math.max(ax1, bx1);
        const ix2 = Math.min(ax2, bx2);
        if (overlapWidth > 0) {
            svg.appendChild(svgEl("line", { x1: mapX(ix1), y1: yBar + 4.5, x2: mapX(ix2), y2: yBar + 4.5, stroke: PALETTE.emerald, "stroke-width": 4.5, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("text", { x: (mapX(ix1) + mapX(ix2)) / 2, y: yBar + 24, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `w = ${overlapWidth}`));
        } else {
            svg.appendChild(svgEl("text", { x: ox + drawnW / 2, y: yBar + 24, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `rawX = ${rawX} -> w = 0`));
        }
    }

    // Y-axis projection bars
    if (stage >= 3) {
        const xBar = ox - 16;
        svg.appendChild(svgEl("line", { x1: xBar, y1: mapY(ay1), x2: xBar, y2: mapY(ay2), stroke: PALETTE.brass, "stroke-width": 4, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("line", { x1: xBar - 9, y1: mapY(by1), x2: xBar - 9, y2: mapY(by2), stroke: PALETTE.indigo, "stroke-width": 4, "stroke-linecap": "round" }));
        const iy1 = Math.max(ay1, by1);
        const iy2 = Math.min(ay2, by2);
        if (overlapHeight > 0) {
            svg.appendChild(svgEl("line", { x1: xBar - 4.5, y1: mapY(iy1), x2: xBar - 4.5, y2: mapY(iy2), stroke: PALETTE.tealBright, "stroke-width": 4.5, "stroke-linecap": "round" }));
            svg.appendChild(svgEl("text", { x: xBar - 22, y: (mapY(iy1) + mapY(iy2)) / 2, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 10.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `h=${overlapHeight}`));
        } else {
            svg.appendChild(svgEl("text", { x: xBar - 22, y: oy + drawnH / 2, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "h=0"));
        }
    }

    // Overlap region highlight
    if (stage >= 4 && overlapArea > 0) {
        const ix1 = Math.max(ax1, bx1);
        const ix2 = Math.min(ax2, bx2);
        const iy1 = Math.max(ay1, by1);
        const iy2 = Math.min(ay2, by2);
        const oxr = mapX(ix1);
        const oyr = mapY(iy2);
        const owr = (ix2 - ix1) * scale;
        const ohr = (iy2 - iy1) * scale;
        svg.appendChild(svgEl("rect", { x: oxr, y: oyr, width: owr, height: ohr, fill: "#66d48f", "fill-opacity": "0.34", stroke: PALETTE.emerald, "stroke-width": 2.4 }));
        svg.appendChild(svgEl("text", { x: oxr + owr / 2, y: oyr + ohr / 2, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": fitFontSize(`${overlapArea}`, owr - 6, 12, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${overlapArea}`));
    }

    // Corner coordinate labels for A & B
    svg.appendChild(svgEl("text", { x: rxA, y: ryA + rhA + 10, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "start", "dominant-baseline": "central" }, `(${ax1},${ay1})`));
    svg.appendChild(svgEl("text", { x: rxA + rwA, y: ryA - 9, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "end", "dominant-baseline": "central" }, `(${ax2},${ay2})`));
    svg.appendChild(svgEl("text", { x: rxB, y: ryB + rhB + 10, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "start", "dominant-baseline": "central" }, `(${bx1},${by1})`));
    svg.appendChild(svgEl("text", { x: rxB + rwB, y: ryB - 9, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "end", "dominant-baseline": "central" }, `(${bx2},${by2})`));

    // Right Column: 3 Step Cards
    const rx = 578;
    const rw = 310;

    // Card 1: 1D Overlaps
    drawCard(svg, rx, 58, rw, 140, stage === 2 || stage === 3 ? PALETTE.teal : PALETTE.border, stage === 2 || stage === 3 ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: rx + 18, y: 78, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.6, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "1. 1D OVERLAP HELPERS"));

    const xStr = stage >= 2 ? `min(${ax2},${bx2}) - max(${ax1},${bx1}) = ${rawX}` : "overlap(ax1, ax2, bx1, bx2)";
    const xClamp = stage >= 2 ? `overlapWidth = max(${rawX}, 0) = ${overlapWidth}` : "overlapWidth = ?";
    drawCard(svg, rx + 16, 94, rw - 32, 42, stage >= 2 ? (overlapWidth > 0 ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, 1.2, PALETTE.cardInner, 7);
    svg.appendChild(svgEl("text", { x: rx + rw / 2, y: 108, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(xStr, rw - 46, 10.2, 8.2, true), "text-anchor": "middle", "dominant-baseline": "central" }, xStr));
    svg.appendChild(svgEl("text", { x: rx + rw / 2, y: 124, fill: stage >= 2 ? (overlapWidth > 0 ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(xClamp, rw - 46, 10.8, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, xClamp));

    const yStr = stage >= 3 ? `min(${ay2},${by2}) - max(${ay1},${by1}) = ${rawY}` : "overlap(ay1, ay2, by1, by2)";
    const yClamp = stage >= 3 ? `overlapHeight = max(${rawY}, 0) = ${overlapHeight}` : "overlapHeight = ?";
    drawCard(svg, rx + 16, 144, rw - 32, 42, stage >= 3 ? (overlapHeight > 0 ? PALETTE.teal : PALETTE.crimson) : PALETTE.border, 1.2, PALETTE.cardInner, 7);
    svg.appendChild(svgEl("text", { x: rx + rw / 2, y: 158, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(yStr, rw - 46, 10.2, 8.2, true), "text-anchor": "middle", "dominant-baseline": "central" }, yStr));
    svg.appendChild(svgEl("text", { x: rx + rw / 2, y: 174, fill: stage >= 3 ? (overlapHeight > 0 ? PALETTE.tealBright : PALETTE.crimsonBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(yClamp, rw - 46, 10.8, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, yClamp));

    // Card 2: Individual & Overlap Areas
    drawCard(svg, rx, 212, rw, 130, stage === 4 || stage === 5 ? PALETTE.brass : PALETTE.border, stage === 4 || stage === 5 ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: rx + 18, y: 232, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.6, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "2. AREAS"));

    const areaRows = [
        { lbl: `overlapArea = ${stage >= 4 ? `${overlapWidth} * ${overlapHeight} = ${overlapArea}` : "?"}`, fg: stage >= 4 ? (overlapArea > 0 ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle },
        { lbl: `areaA = ${stage >= 5 ? `${ax2 - ax1} * ${ay2 - ay1} = ${areaA}` : "?"}`, fg: stage >= 5 ? PALETTE.brassBright : PALETTE.textSubtle },
        { lbl: `areaB = ${stage >= 5 ? `${bx2 - bx1} * ${by2 - by1} = ${areaB}` : "?"}`, fg: stage >= 5 ? PALETTE.indigo : PALETTE.textSubtle },
    ];
    areaRows.forEach((row, idx) => {
        const y = 248 + idx * 30;
        drawCard(svg, rx + 16, y, rw - 32, 24, PALETTE.border, 1.0, PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: rx + rw / 2, y: y + 12, fill: row.fg, "font-family": FONT_MONO, "font-size": fitFontSize(row.lbl, rw - 46, 11.2, 8.6, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, row.lbl));
    });

    // Card 3: Inclusion-Exclusion Return
    drawCard(svg, rx, 356, rw, 112, stage >= 6 ? PALETTE.emerald : PALETTE.border, stage >= 6 ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: rx + 18, y: 376, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.6, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "3. TOTAL UNION AREA"));
    const eqTxt = stage >= 6 ? `${areaA} + ${areaB} - ${overlapArea} = ${totalArea}` : "areaA + areaB - overlapArea";
    svg.appendChild(svgEl("text", { x: rx + rw / 2, y: 404, fill: stage >= 6 ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(eqTxt, rw - 32, 12.2, 9.0, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, eqTxt));
    drawPill(svg, rx + rw / 2, 439, 180, 32, stage >= 6 ? `return ${totalArea}` : "pending", {
        fill: stage >= 6 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: stage >= 6 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: stage >= 6 ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 13,
        fontWeight: 700,
        icon: stage >= 6 ? "check" : null,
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
                    host.appendChild(renderRectAreaSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 223,
    title: "223. Rectangle Area — Inclusion-Exclusion Geometry",
    subtitle: "Projects both rectangles onto the x- and y-axes to measure overlap, then returns `areaA + areaB - overlapArea`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (overlap = 6)", input: { ax1: -3, ay1: 0, ax2: 3, ay2: 4, bx1: 0, by1: -1, bx2: 9, by2: 2 } },
        { name: "Contained Inside", input: { ax1: -4, ay1: -3, ax2: 4, ay2: 3, bx1: -2, by1: -1, bx2: 2, by2: 1 } },
        { name: "Disjoint (overlap = 0)", input: { ax1: -6, ay1: -1, ax2: -2, ay2: 3, bx1: 1, by1: -2, bx2: 5, by2: 2 } },
        { name: "Identical (Example 2)", input: { ax1: -2, ay1: -2, ax2: 2, ay2: 2, bx1: -2, by1: -2, bx2: 2, by2: 2 } },
    ],
    fields: [
        { key: "ax1", label: "ax1 (A left)", type: "number", placeholder: "-3" },
        { key: "ay1", label: "ay1 (A bottom)", type: "number", placeholder: "0" },
        { key: "ax2", label: "ax2 (A right)", type: "number", placeholder: "3" },
        { key: "ay2", label: "ay2 (A top)", type: "number", placeholder: "4" },
        { key: "bx1", label: "bx1 (B left)", type: "number", placeholder: "0" },
        { key: "by1", label: "by1 (B bottom)", type: "number", placeholder: "-1" },
        { key: "bx2", label: "bx2 (B right)", type: "number", placeholder: "9" },
        { key: "by2", label: "by2 (B top)", type: "number", placeholder: "2" },
    ],
    code: [
        "int overlap(int a1, int a2, int b1, int b2) {",
        "    return min(a2, b2) - max(a1, b1);",
        "}",
        "",
        "int computeArea(int ax1, int ay1, int ax2, int ay2, int bx1, int by1, int bx2, int by2) {",
        "    int overlapWidth = max(overlap(ax1, ax2, bx1, bx2), 0);",
        "    int overlapHeight = max(overlap(ay1, ay2, by1, by2), 0);",
        "    int overlapArea = overlapWidth * overlapHeight;",
        "",
        "    return (ax2 - ax1) * (ay2 - ay1) + (bx2 - bx1) * (by2 - by1) - overlapArea;",
        "}",
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const ax1 = randInt(-7, 2);
        const ay1 = randInt(-6, 2);
        const ax2 = ax1 + randInt(2, 6);
        const ay2 = ay1 + randInt(2, 6);
        const bx1 = randInt(-5, 4);
        const by1 = randInt(-5, 3);
        const bx2 = bx1 + randInt(2, 6);
        const by2 = by1 + randInt(2, 6);
        return { ax1, ay1, ax2, ay2, bx1, by1, bx2, by2 };
    },
    trace(input) {
        const keys = ["ax1", "ay1", "ax2", "ay2", "bx1", "by1", "bx2", "by2"];
        const vals = {};
        for (const k of keys) {
            const v = Number(input?.[k]);
            if (!Number.isInteger(v) || v < -1000 || v > 1000) {
                throw new Error(`${k} must be an integer in [-1000, 1000].`);
            }
            vals[k] = v;
        }
        const { ax1, ay1, ax2, ay2, bx1, by1, bx2, by2 } = vals;
        if (ax1 >= ax2 || ay1 >= ay2) {
            throw new Error("Rectangle A requires ax1 < ax2 and ay1 < ay2.");
        }
        if (bx1 >= bx2 || by1 >= by2) {
            throw new Error("Rectangle B requires bx1 < bx2 and by1 < by2.");
        }

        const rawX = Math.min(ax2, bx2) - Math.max(ax1, bx1);
        const rawY = Math.min(ay2, by2) - Math.max(ay1, by1);
        const overlapWidth = Math.max(rawX, 0);
        const overlapHeight = Math.max(rawY, 0);
        const overlapArea = overlapWidth * overlapHeight;
        const areaA = (ax2 - ax1) * (ay2 - ay1);
        const areaB = (bx2 - bx1) * (by2 - by1);
        const totalArea = areaA + areaB - overlapArea;

        const base = {
            ax1, ay1, ax2, ay2, bx1, by1, bx2, by2,
            rawX, rawY, overlapWidth, overlapHeight, overlapArea,
            areaA, areaB, totalArea,
        };

        const steps = [
            makeStep(
                "Plot Rectangle A and Rectangle B",
                `A spans [${ax1}, ${ax2}] x [${ay1}, ${ay2}], and B spans [${bx1}, ${bx2}] x [${by1}, ${by2}].`,
                { ...base, stage: 1, badgeText: "PLOT", badgeTone: "neutral", badgeIcon: null }
            ),
            makeStep(
                `Compute horizontal overlap: overlapWidth = ${overlapWidth}`,
                `overlap(${ax1}, ${ax2}, ${bx1}, ${bx2}) = min(${ax2}, ${bx2}) - max(${ax1}, ${bx1}) = ${rawX}; clamped to ${overlapWidth}.`,
                { ...base, stage: 2, badgeText: "X OVERLAP", badgeTone: overlapWidth > 0 ? "emerald" : "crimson", badgeIcon: overlapWidth > 0 ? null : "cross" }
            ),
            makeStep(
                `Compute vertical overlap: overlapHeight = ${overlapHeight}`,
                `overlap(${ay1}, ${ay2}, ${by1}, ${by2}) = min(${ay2}, ${by2}) - max(${ay1}, ${by1}) = ${rawY}; clamped to ${overlapHeight}.`,
                { ...base, stage: 3, badgeText: "Y OVERLAP", badgeTone: overlapHeight > 0 ? "teal" : "crimson", badgeIcon: overlapHeight > 0 ? null : "cross" }
            ),
            makeStep(
                `Compute intersection area: overlapArea = ${overlapArea}`,
                overlapArea > 0
                    ? `Both axes overlap, so the intersection rectangle has area ${overlapWidth} * ${overlapHeight} = ${overlapArea}.`
                    : "At least one axis has zero overlap, so the rectangles do not share positive area.",
                { ...base, stage: 4, badgeText: overlapArea > 0 ? "INTERSECTION" : "DISJOINT", badgeTone: overlapArea > 0 ? "emerald" : "crimson", badgeIcon: overlapArea > 0 ? "check" : "cross" }
            ),
            makeStep(
                `Compute individual areas: A = ${areaA}, B = ${areaB}`,
                `areaA = (${ax2} - ${ax1}) * (${ay2} - ${ay1}) = ${areaA}; areaB = (${bx2} - ${bx1}) * (${by2} - ${by1}) = ${areaB}.`,
                { ...base, stage: 5, badgeText: "AREAS", badgeTone: "brass", badgeIcon: null }
            ),
            makeStep(
                `Complete: return ${areaA} + ${areaB} - ${overlapArea} = ${totalArea}`,
                "Subtracting overlapArea once removes double-counting of the shared region.",
                { ...base, stage: 6, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check" }
            ),
        ];

        Object.assign(steps.at(-1), { result: totalArea, computationComplete: true });
        return steps;
    },
};
