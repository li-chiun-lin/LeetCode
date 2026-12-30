/**
 * Interactive atelier SVG visualization for LeetCode #391: Perfect Rectangle.
 * Grounded strictly in `0/391. Perfect Rectangle.md`:
 *   - Track minX, minY, maxX, maxY, totalArea, and map<pair<int,int>, bool> cornerParity.
 *   - For each rect: expand bbox, add area, toggle all 4 corner parities.
 *   - Check totalArea == (long long)(maxX - minX) * (maxY - minY).
 *   - Verify every cornerParity entry has isOdd == isOuterCorner.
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

function keyOf(x, y) {
    return `${x},${y}`;
}

function parseRectangles(raw) {
    const str = String(raw ?? "").trim();
    if (!str) {
        throw new Error("rectangles cannot be empty.");
    }
    const groups = str
        .split(";")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    if (groups.length === 0 || groups.length > 24) {
        throw new Error("Provide between 1 and 24 rectangles separated by semicolons.");
    }
    return groups.map((g, idx) => {
        const parts = g.split(",").map((p) => Number(p.trim()));
        if (parts.length !== 4 || parts.some((v) => !Number.isInteger(v))) {
            throw new Error(`Rectangle ${idx + 1} ("${g}") must be 4 comma-separated integers: x1,y1,x2,y2.`);
        }
        const [x1, y1, x2, y2] = parts;
        if (x1 >= x2 || y1 >= y2) {
            throw new Error(`Rectangle ${idx + 1} must satisfy x1 < x2 and y1 < y2.`);
        }
        return [x1, y1, x2, y2];
    });
}

function renderRectangleSvg(snap) {
    const totalH = 528;
    const svg = createAtelierCanvas(920, totalH, `Perfect Rectangle state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "391. Perfect Rectangle",
        subtitle: `|  ${snap.rects.length} rectangles  |  Area match + corner parity`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Left Card: Coordinate Plane
    const planeX = 32;
    const planeY = 60;
    const planeW = 520;
    const planeH = 382;
    drawCard(svg, planeX, planeY, planeW, planeH, snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, snap.done ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: planeX + 20, y: planeY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "COORDINATE PLANE")
    );

    const gMinX = snap.globalBox.minX;
    const gMinY = snap.globalBox.minY;
    const gMaxX = snap.globalBox.maxX;
    const gMaxY = snap.globalBox.maxY;
    const spanX = Math.max(1, gMaxX - gMinX);
    const spanY = Math.max(1, gMaxY - gMinY);

    const padL = 46;
    const padR = 30;
    const padT = 44;
    const padB = 34;
    const drawW = planeW - padL - padR;
    const drawH = planeH - padT - padB;
    const scale = Math.min(drawW / spanX, drawH / spanY);
    const offsetX = planeX + padL + (drawW - spanX * scale) / 2;
    const offsetY = planeY + padT + (drawH - spanY * scale) / 2;

    const toPx = (x, y) => [offsetX + (x - gMinX) * scale, offsetY + (gMaxY - y) * scale];

    // Subtle gridlines when span is modest
    const stepGridX = spanX <= 12 ? 1 : Math.ceil(spanX / 8);
    const stepGridY = spanY <= 12 ? 1 : Math.ceil(spanY / 8);
    for (let x = gMinX; x <= gMaxX; x += stepGridX) {
        const [px] = toPx(x, gMinY);
        const [, pyBot] = toPx(x, gMinY);
        const [, pyTop] = toPx(x, gMaxY);
        svg.appendChild(svgEl("line", { x1: px, y1: pyTop, x2: px, y2: pyBot, stroke: PALETTE.border, "stroke-width": 0.9, "stroke-opacity": 0.5 }));
        svg.appendChild(svgEl("text", { x: px, y: pyBot + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(x)));
    }
    for (let y = gMinY; y <= gMaxY; y += stepGridY) {
        const [pxL, py] = toPx(gMinX, y);
        const [pxR] = toPx(gMaxX, y);
        svg.appendChild(svgEl("line", { x1: pxL, y1: py, x2: pxR, y2: py, stroke: PALETTE.border, "stroke-width": 0.9, "stroke-opacity": 0.5 }));
        svg.appendChild(svgEl("text", { x: pxL - 14, y: py, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central" }, String(y)));
    }

    // Draw processed + active rectangles
    const rectColors = [
        { fill: "#4db8ac", stroke: "#5ed2c5" },
        { fill: "#7c9eda", stroke: "#7c9eda" },
        { fill: "#66d48f", stroke: "#66d48f" },
        { fill: "#d9a04e", stroke: "#f2c472" },
    ];
    snap.rects.forEach((r, idx) => {
        if (idx > snap.processedIdx) return;
        const [x1, y1, x2, y2] = r;
        const [px1, py2] = toPx(x1, y2);
        const [px2, py1] = toPx(x2, y1);
        const isCurrent = idx === snap.activeRectIdx;
        const pal = rectColors[idx % rectColors.length];
        svg.appendChild(
            svgEl("rect", {
                x: px1,
                y: py2,
                width: Math.max(1, px2 - px1),
                height: Math.max(1, py1 - py2),
                fill: isCurrent ? PALETTE.brass : pal.fill,
                "fill-opacity": isCurrent ? 0.34 : 0.22,
                stroke: isCurrent ? PALETTE.brassBright : pal.stroke,
                "stroke-width": isCurrent ? 2.4 : 1.4,
            })
        );
        const cx = (px1 + px2) / 2;
        const cy = (py1 + py2) / 2;
        if (px2 - px1 >= 24 && py1 - py2 >= 20) {
            svg.appendChild(
                svgEl(
                    "text",
                    { x: cx, y: cy, fill: isCurrent ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    `R${idx}`
                )
            );
        }
    });

    // Global bounding box overlay so far
    if (snap.bbox) {
        const [bx1, by2] = toPx(snap.bbox.minX, snap.bbox.maxY);
        const [bx2, by1] = toPx(snap.bbox.maxX, snap.bbox.minY);
        svg.appendChild(
            svgEl("rect", {
                x: bx1,
                y: by2,
                width: Math.max(1, bx2 - bx1),
                height: Math.max(1, by1 - by2),
                fill: "none",
                stroke: snap.areaMismatch ? PALETTE.crimson : PALETTE.textMuted,
                "stroke-width": 1.8,
                "stroke-dasharray": "6 4",
            })
        );
    }

    // Corner parity markers on top layer
    const outerSet = new Set(
        snap.bbox
            ? [
                  keyOf(snap.bbox.minX, snap.bbox.minY),
                  keyOf(snap.bbox.minX, snap.bbox.maxY),
                  keyOf(snap.bbox.maxX, snap.bbox.minY),
                  keyOf(snap.bbox.maxX, snap.bbox.maxY),
              ]
            : []
    );

    snap.corners.forEach((c) => {
        const [px, py] = toPx(c.x, c.y);
        const isChecked = snap.checkedCornerKey === c.key;
        const isOuter = outerSet.has(c.key);
        const isBad = snap.badCornerKey === c.key;

        if (isChecked || isBad) {
            svg.appendChild(
                svgEl("circle", {
                    cx: px,
                    cy: py,
                    r: 10.5,
                    fill: isBad ? PALETTE.crimsonGlow : PALETTE.emeraldGlow,
                    stroke: isBad ? PALETTE.crimson : PALETTE.emerald,
                    "stroke-width": 2,
                })
            );
        }

        if (c.isOdd) {
            const s = 5.4;
            const pts = `${px},${py - s} ${px + s},${py} ${px},${py + s} ${px - s},${py}`;
            const fill = isBad ? PALETTE.crimsonBright : isOuter && snap.phase === "verify" ? PALETTE.emerald : PALETTE.brassBright;
            const stroke = isBad ? PALETTE.crimson : isOuter && snap.phase === "verify" ? PALETTE.emerald : PALETTE.brass;
            svg.appendChild(svgEl("polygon", { points: pts, fill, stroke, "stroke-width": 1.4 }));
        } else {
            svg.appendChild(
                svgEl("circle", {
                    cx: px,
                    cy: py,
                    r: 3.1,
                    fill: PALETTE.card,
                    stroke: PALETTE.textSubtle,
                    "stroke-width": 1.2,
                })
            );
        }
    });

    // Right Top Card: Area Check
    const rx = 568;
    const rw = 320;
    const areaY = 60;
    const areaH = 148;
    drawCard(svg, rx, areaY, rw, areaH, snap.areaMismatch ? PALETTE.crimson : snap.areaOk ? PALETTE.emerald : PALETTE.border, 1.5);
    svg.appendChild(
        svgEl("text", { x: rx + 18, y: areaY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "AREA COMPARISON")
    );

    const maxArea = Math.max(1, snap.totalArea, snap.bboxArea);
    const barMaxW = rw - 36;
    const bar1Y = areaY + 42;
    const bar2Y = areaY + 86;

    svg.appendChild(svgEl("text", { x: rx + 18, y: bar1Y, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `totalArea = ${snap.totalArea}`));
    svg.appendChild(svgEl("rect", { x: rx + 18, y: bar1Y + 12, width: barMaxW, height: 14, rx: 4, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(
        svgEl("rect", {
            x: rx + 18,
            y: bar1Y + 12,
            width: Math.max(snap.totalArea > 0 ? 4 : 0, (snap.totalArea / maxArea) * barMaxW),
            height: 14,
            rx: 4,
            fill: snap.areaMismatch ? PALETTE.crimson : PALETTE.teal,
        })
    );

    svg.appendChild(svgEl("text", { x: rx + 18, y: bar2Y, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `boundingArea = ${snap.bboxArea}`));
    svg.appendChild(svgEl("rect", { x: rx + 18, y: bar2Y + 12, width: barMaxW, height: 14, rx: 4, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(
        svgEl("rect", {
            x: rx + 18,
            y: bar2Y + 12,
            width: Math.max(snap.bboxArea > 0 ? 4 : 0, (snap.bboxArea / maxArea) * barMaxW),
            height: 14,
            rx: 4,
            fill: snap.areaOk ? PALETTE.emerald : PALETTE.brass,
        })
    );

    const areaBadge = snap.areaMismatch ? "MISMATCH" : snap.areaOk ? "EXACT MATCH" : "ACCUMULATING";
    drawPill(svg, rx + rw - 76, areaY + 19, 114, 21, areaBadge, {
        fill: snap.areaMismatch ? PALETTE.crimsonBg : snap.areaOk ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.areaMismatch ? PALETTE.crimson : snap.areaOk ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.areaMismatch ? PALETTE.crimsonBright : snap.areaOk ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_UI,
        fontSize: 9.2,
    });

    // Right Bottom Card: Corner Parity Map
    const mapY = 220;
    const mapH = 222;
    drawCard(svg, rx, mapY, rw, mapH, snap.badCornerKey ? PALETTE.crimson : PALETTE.border, 1.4);
    const oddCount = snap.corners.filter((c) => c.isOdd).length;
    svg.appendChild(
        svgEl("text", { x: rx + 18, y: mapY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CORNER PARITY")
    );
    drawPill(svg, rx + rw - 66, mapY + 19, 96, 20, `odd = ${oddCount}`, {
        fill: oddCount === 4 && snap.phase !== "build" ? PALETTE.emeraldBg : PALETTE.brassBg,
        border: oddCount === 4 && snap.phase !== "build" ? PALETTE.emerald : PALETTE.brass,
        fg: oddCount === 4 && snap.phase !== "build" ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
    });

    // Show prioritized corners (bad / checked / odd first, capped at 7 rows)
    const prioritized = [...snap.corners].sort((a, b) => {
        const pa = (a.key === snap.badCornerKey ? 4 : 0) + (a.key === snap.checkedCornerKey ? 3 : 0) + (a.isOdd ? 2 : 0);
        const pb = (b.key === snap.badCornerKey ? 4 : 0) + (b.key === snap.checkedCornerKey ? 3 : 0) + (b.isOdd ? 2 : 0);
        if (pb !== pa) return pb - pa;
        return a.x !== b.x ? a.x - b.x : a.y - b.y;
    });
    const shown = prioritized.slice(0, 6);
    if (shown.length === 0) {
        svg.appendChild(svgEl("text", { x: rx + rw / 2, y: mapY + 114, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "cornerParity map is empty"));
    } else {
        shown.forEach((c, i) => {
            const ry = mapY + 38 + i * 28;
            const isOuter = outerSet.has(c.key);
            const isBad = snap.badCornerKey === c.key;
            const isChk = snap.checkedCornerKey === c.key;
            drawCard(
                svg,
                rx + 16,
                ry,
                rw - 32,
                24,
                isBad ? PALETTE.crimson : isChk ? PALETTE.emerald : c.isOdd ? PALETTE.brass : PALETTE.border,
                isBad || isChk ? 1.5 : 1.0,
                isBad ? PALETTE.crimsonBg : isChk ? PALETTE.emeraldBg : PALETTE.cardInner,
                6
            );
            svg.appendChild(
                svgEl("text", { x: rx + 26, y: ry + 12, fill: isBad ? PALETTE.crimsonBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "dominant-baseline": "central" }, `(${c.x}, ${c.y})`)
            );
            svg.appendChild(
                svgEl("text", { x: rx + 162, y: ry + 12, fill: isOuter ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, isOuter ? "outer" : "inner")
            );
            svg.appendChild(
                svgEl(
                    "text",
                    { x: rx + rw - 26, y: ry + 12, fill: isBad ? PALETTE.crimsonBright : c.isOdd ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" },
                    c.isOdd ? "true (odd)" : "false (even)"
                )
            );
        });
        if (prioritized.length > 6) {
            svg.appendChild(
                svgEl("text", { x: rx + rw / 2, y: mapY + 210, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `+ ${prioritized.length - 6} more corners`)
            );
        }
    }

    // Bottom Card: Return
    const retY = 454;
    const retCy = retY + 30;
    drawCard(svg, 32, retY, 856, 60, snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));

    if (snap.done) {
        drawPill(svg, 212, retCy, 132, 34, snap.result ? "true" : "false", {
            fill: snap.result ? PALETTE.emeraldBg : PALETTE.crimsonBg,
            border: snap.result ? PALETTE.emerald : PALETTE.crimson,
            fg: snap.result ? PALETTE.emerald : PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 700,
            icon: snap.result ? "check" : "cross",
            iconScale: 0.92,
        });
    } else {
        drawPill(svg, 212, retCy, 132, 32, "checking...", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 12,
        });
    }

    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerText, 540, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" },
            snap.footerText
        )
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
                    host.appendChild(renderRectangleSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 391,
    title: "391. Perfect Rectangle — Area & Corner Parity",
    subtitle:
        "Combines exact bounding-box area equality with a toggled `cornerParity` map so only the 4 outer corners have odd count.",
    stageOnly: true,
    presets: [
        { name: "Exact Cover (true)", input: { rectangles: "1,1,3,3; 3,1,4,2; 3,2,4,4; 1,3,2,4; 2,3,3,4" } },
        { name: "Gap Inside (false)", input: { rectangles: "1,1,2,3; 1,3,2,4; 3,1,4,2; 3,2,4,4" } },
        { name: "Overlap (false)", input: { rectangles: "1,1,3,3; 3,1,4,2; 1,3,2,4; 2,2,4,4" } },
        { name: "Same-Area Trap (false)", input: { rectangles: "0,0,2,2; 0,0,1,4" } },
    ],
    fields: [
        {
            key: "rectangles",
            label: "rectangles (x1,y1,x2,y2 separated by ;)",
            type: "text",
            placeholder: "1,1,3,3; 3,1,4,2; 3,2,4,4; 1,3,2,4; 2,3,3,4",
        },
    ],
    code: [
        "int minX = INT_MAX, minY = INT_MAX;",
        "int maxX = INT_MIN, maxY = INT_MIN;",
        "map<pair<int, int>, bool> cornerParity;",
        "long long totalArea = 0;",
        "",
        "for (auto& rect : rectangles) {",
        "    minX = min(minX, rect[0]); minY = min(minY, rect[1]);",
        "    maxX = max(maxX, rect[2]); maxY = max(maxY, rect[3]);",
        "    totalArea += (long long)(rect[2] - rect[0]) * (rect[3] - rect[1]);",
        "    cornerParity[{rect[0], rect[1]}] = !cornerParity[{rect[0], rect[1]}];",
        "    cornerParity[{rect[0], rect[3]}] = !cornerParity[{rect[0], rect[3]}];",
        "    cornerParity[{rect[2], rect[1]}] = !cornerParity[{rect[2], rect[1]}];",
        "    cornerParity[{rect[2], rect[3]}] = !cornerParity[{rect[2], rect[3]}];",
        "}",
        "",
        "if (totalArea != (long long)(maxX - minX) * (maxY - minY))",
        "    return false;",
        "",
        "for (auto& entry : cornerParity) {",
        "    bool isOuter = (entry.first == bottomLeft || entry.first == topLeft ||",
        "                    entry.first == bottomRight || entry.first == topRight);",
        "    if (isOuter != entry.second) return false;",
        "}",
        "return true;",
    ],
    randomInput() {
        const w = 3 + Math.floor(Math.random() * 3);
        const h = 3 + Math.floor(Math.random() * 3);
        const rects = [[0, 0, w, h]];
        const splits = 2 + Math.floor(Math.random() * 3);
        for (let s = 0; s < splits; s += 1) {
            const idx = Math.floor(Math.random() * rects.length);
            const [x1, y1, x2, y2] = rects[idx];
            const canX = x2 - x1 >= 2;
            const canY = y2 - y1 >= 2;
            if (!canX && !canY) continue;
            const splitVert = canX && (!canY || Math.random() < 0.5);
            if (splitVert) {
                const mx = x1 + 1 + Math.floor(Math.random() * (x2 - x1 - 1));
                rects.splice(idx, 1, [x1, y1, mx, y2], [mx, y1, x2, y2]);
            } else {
                const my = y1 + 1 + Math.floor(Math.random() * (y2 - y1 - 1));
                rects.splice(idx, 1, [x1, y1, x2, my], [x1, my, x2, y2]);
            }
        }
        // 35% chance to drop one rectangle to create a gap
        if (rects.length >= 3 && Math.random() < 0.35) {
            rects.splice(Math.floor(Math.random() * rects.length), 1);
        }
        return { rectangles: rects.map((r) => r.join(",")).join("; ") };
    },
    trace(input) {
        const rects = parseRectangles(input?.rectangles);
        let gMinX = Infinity;
        let gMinY = Infinity;
        let gMaxX = -Infinity;
        let gMaxY = -Infinity;
        for (const [x1, y1, x2, y2] of rects) {
            gMinX = Math.min(gMinX, x1);
            gMinY = Math.min(gMinY, y1);
            gMaxX = Math.max(gMaxX, x2);
            gMaxY = Math.max(gMaxY, y2);
        }
        const globalBox = { minX: gMinX, minY: gMinY, maxX: gMaxX, maxY: gMaxY };

        const cornerMap = new Map();
        const snapshotCorners = () =>
            [...cornerMap.entries()]
                .map(([k, v]) => ({ key: k, x: v.x, y: v.y, isOdd: v.isOdd }))
                .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));

        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        let totalArea = 0;
        const steps = [];

        steps.push(
            makeStep(
                "Initialize bounding box, totalArea, and cornerParity",
                "Ready to process all rectangles and track vertex parity.",
                { totalArea: 0, rects: rects.length },
                {
                    rects,
                    globalBox,
                    bbox: null,
                    processedIdx: -1,
                    activeRectIdx: -1,
                    totalArea: 0,
                    bboxArea: 0,
                    corners: [],
                    phase: "build",
                    areaOk: false,
                    areaMismatch: false,
                    checkedCornerKey: null,
                    badCornerKey: null,
                    done: false,
                    result: false,
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    footerText: "Accumulating areas and toggling 4 corners per rectangle",
                }
            )
        );

        rects.forEach((r, idx) => {
            const [x1, y1, x2, y2] = r;
            minX = Math.min(minX, x1);
            minY = Math.min(minY, y1);
            maxX = Math.max(maxX, x2);
            maxY = Math.max(maxY, y2);
            const rArea = (x2 - x1) * (y2 - y1);
            totalArea += rArea;

            const pts = [
                [x1, y1],
                [x1, y2],
                [x2, y1],
                [x2, y2],
            ];
            pts.forEach(([cx, cy]) => {
                const k = keyOf(cx, cy);
                const prev = cornerMap.get(k);
                cornerMap.set(k, { x: cx, y: cy, isOdd: prev ? !prev.isOdd : true });
            });

            const bboxArea = (maxX - minX) * (maxY - minY);
            steps.push(
                makeStep(
                    `Process R${idx} = [${x1},${y1},${x2},${y2}] (+${rArea} area)`,
                    `Updated bbox to [${minX},${minY},${maxX},${maxY}], totalArea=${totalArea}, toggled 4 corners.`,
                    { idx, totalArea, bboxArea, minX, minY, maxX, maxY },
                    {
                        rects,
                        globalBox,
                        bbox: { minX, minY, maxX, maxY },
                        processedIdx: idx,
                        activeRectIdx: idx,
                        totalArea,
                        bboxArea,
                        corners: snapshotCorners(),
                        phase: "build",
                        areaOk: false,
                        areaMismatch: false,
                        checkedCornerKey: null,
                        badCornerKey: null,
                        done: false,
                        result: false,
                        badgeText: `RECT ${idx + 1}/${rects.length}`,
                        badgeTone: "brass",
                        badgeIcon: null,
                        footerText: `totalArea = ${totalArea}  |  bboxArea = ${bboxArea}`,
                    }
                )
            );
        });

        const bboxArea = (maxX - minX) * (maxY - minY);
        const bbox = { minX, minY, maxX, maxY };
        const allCorners = snapshotCorners();

        if (totalArea !== bboxArea) {
            steps.push(
                makeStep(
                    `Area mismatch: ${totalArea} != ${bboxArea} -> return false`,
                    `Sum of rectangle areas (${totalArea}) does not match bounding box area (${bboxArea}).`,
                    { totalArea, bboxArea, result: false },
                    {
                        rects,
                        globalBox,
                        bbox,
                        processedIdx: rects.length - 1,
                        activeRectIdx: -1,
                        totalArea,
                        bboxArea,
                        corners: allCorners,
                        phase: "area",
                        areaOk: false,
                        areaMismatch: true,
                        checkedCornerKey: null,
                        badCornerKey: null,
                        done: true,
                        result: false,
                        badgeText: "AREA MISMATCH",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        footerText: `totalArea (${totalArea}) != boundingArea (${bboxArea})`,
                    }
                )
            );
            Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
            return steps;
        }

        steps.push(
            makeStep(
                `Area check passed: ${totalArea} == ${bboxArea}`,
                "Now verify every vertex in cornerParity: only the 4 outer corners may be odd (true).",
                { totalArea, bboxArea },
                {
                    rects,
                    globalBox,
                    bbox,
                    processedIdx: rects.length - 1,
                    activeRectIdx: -1,
                    totalArea,
                    bboxArea,
                    corners: allCorners,
                    phase: "verify",
                    areaOk: true,
                    areaMismatch: false,
                    checkedCornerKey: null,
                    badCornerKey: null,
                    done: false,
                    result: false,
                    badgeText: "AREA MATCH",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    footerText: `Checking ${allCorners.length} unique vertices in cornerParity`,
                }
            )
        );

        const outerSet = new Set([
            keyOf(minX, minY),
            keyOf(minX, maxY),
            keyOf(maxX, minY),
            keyOf(maxX, maxY),
        ]);

        for (const c of allCorners) {
            const isOuter = outerSet.has(c.key);
            if (isOuter !== c.isOdd) {
                const reason = isOuter
                    ? `Outer corner (${c.x}, ${c.y}) has even parity (false)`
                    : `Inner corner (${c.x}, ${c.y}) has odd parity (true)`;
                steps.push(
                    makeStep(
                        `Invalid corner (${c.x}, ${c.y}) -> return false`,
                        `${reason}. Overlapping or gapped geometry detected.`,
                        { corner: `(${c.x},${c.y})`, isOuter, isOdd: c.isOdd, result: false },
                        {
                            rects,
                            globalBox,
                            bbox,
                            processedIdx: rects.length - 1,
                            activeRectIdx: -1,
                            totalArea,
                            bboxArea,
                            corners: allCorners,
                            phase: "verify",
                            areaOk: true,
                            areaMismatch: false,
                            checkedCornerKey: c.key,
                            badCornerKey: c.key,
                            done: true,
                            result: false,
                            badgeText: "BAD CORNER",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            footerText: reason,
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                return steps;
            }
            if (steps.length < 165) {
                steps.push(
                    makeStep(
                        `Verify (${c.x}, ${c.y}): isOuter=${isOuter}, parity=${c.isOdd}`,
                        `Matches expected parity for an ${isOuter ? "outer" : "interior"} corner.`,
                        { corner: `(${c.x},${c.y})`, isOuter, isOdd: c.isOdd },
                        {
                            rects,
                            globalBox,
                            bbox,
                            processedIdx: rects.length - 1,
                            activeRectIdx: -1,
                            totalArea,
                            bboxArea,
                            corners: allCorners,
                            phase: "verify",
                            areaOk: true,
                            areaMismatch: false,
                            checkedCornerKey: c.key,
                            badCornerKey: null,
                            done: false,
                            result: false,
                            badgeText: "VERIFYING",
                            badgeTone: "teal",
                            badgeIcon: null,
                            footerText: `Corner (${c.x}, ${c.y}) ok (${isOuter ? "outer odd" : "inner even"})`,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                "All checks passed -> return true",
                "Exact area match and only the 4 bounding corners remain odd. Exact rectangular cover confirmed.",
                { totalArea, bboxArea, result: true },
                {
                    rects,
                    globalBox,
                    bbox,
                    processedIdx: rects.length - 1,
                    activeRectIdx: -1,
                    totalArea,
                    bboxArea,
                    corners: allCorners,
                    phase: "verify",
                    areaOk: true,
                    areaMismatch: false,
                    checkedCornerKey: null,
                    badCornerKey: null,
                    done: true,
                    result: true,
                    badgeText: "EXACT COVER",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    footerText: `totalArea == ${bboxArea} and all ${allCorners.length} corners valid`,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
        return steps;
    },
};
