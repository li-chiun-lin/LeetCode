/**
 * Interactive atelier SVG visualization for LeetCode #149: Max Points on a Line.
 * Grounded strictly in `0/149. Max Points on a Line.md`:
 *   - computeSlope(x1, y1, x2, y2): dx = x1 - x2, dy = y1 - y2; dx==0 -> {0,0}; dy==0 -> {INT_MAX,INT_MAX};
 *     flip signs if dx < 0; return {dx / gcd, dy / gcd}
 *   - addPair: classify duplicate / horizontal / reduced slope
 *   - maxPointsFromAnchor(i): sweep j = i+1..n-1, return maxSlopeCount + duplicateCount
 *   - maxPoints: if n < 3 return n; return bestOtherCount + 1
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function gcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
        const t = x % y;
        x = y;
        y = t;
    }
    return x;
}

function parsePoints(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("Please enter at least 1 point.");
    }
    // Accept JSON style [[1,1],[2,2]] or semicolon style 1,1; 2,2
    if (text.startsWith("[")) {
        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch {
            throw new Error("Invalid point array format. Use '1,1; 2,2; 3,3' or '[[1,1],[2,2]]'.");
        }
        if (!Array.isArray(parsed) || !parsed.every((p) => Array.isArray(p) && p.length === 2 && Number.isInteger(p[0]) && Number.isInteger(p[1]))) {
            throw new Error("Each point must be a pair of integers [x, y].");
        }
        if (parsed.length > 10) {
            throw new Error("Please enter at most 10 points for a clean trace.");
        }
        return parsed.map((p) => [p[0], p[1]]);
    }
    const parts = text.split(";").map((s) => s.trim()).filter(Boolean);
    if (parts.length > 10) {
        throw new Error("Please enter at most 10 points for a clean trace.");
    }
    const pts = [];
    for (const part of parts) {
        const coords = part.replace(/[()\[\]]/g, "").split(",").map((s) => s.trim());
        if (coords.length !== 2) {
            throw new Error(`Invalid point "${part}". Use x,y separated by semicolons.`);
        }
        const x = Number(coords[0]);
        const y = Number(coords[1]);
        if (!Number.isInteger(x) || !Number.isInteger(y)) {
            throw new Error(`Coordinates in "${part}" must be integers.`);
        }
        pts.push([x, y]);
    }
    return pts;
}

function computeSlopeJs(x1, y1, x2, y2) {
    let dx = x1 - x2;
    let dy = y1 - y2;
    if (dx === 0) return { key: "(0, 0)", label: "vertical (0,0)", dx: 0, dy, divisor: Math.abs(dy), kind: "vertical" };
    if (dy === 0) return { key: "(INT_MAX, INT_MAX)", label: "horizontal", dx, dy: 0, divisor: Math.abs(dx), kind: "horizontal" };
    if (dx < 0) {
        dx = -dx;
        dy = -dy;
    }
    const divisor = gcd(dx, dy);
    const sx = dx / divisor;
    const sy = dy / divisor;
    return { key: `(${sx}, ${sy})`, label: `(${sx}, ${sy})`, dx, dy, divisor, kind: "slope" };
}

function renderMaxPointsSvg(snap) {
    const width = 920;
    const totalH = 576;
    const svg = createAtelierCanvas(width, totalH, `Max Points on a Line state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "149. Max Points on a Line",
        subtitle: `|  n = ${snap.points.length}  |  Reduced-fraction slope map`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // Left Card: 2D Cartesian Plane
    const pX = 32;
    const pY = 58;
    const pW = 496;
    const pH = 414;
    drawCard(svg, pX, pY, pW, pH);
    svg.appendChild(svgEl("text", { x: pX + 18, y: pY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "2D X-Y PLANE"));

    const pts = snap.points;
    let minX = pts.length ? Math.min(...pts.map((p) => p[0])) : 0;
    let maxX = pts.length ? Math.max(...pts.map((p) => p[0])) : 4;
    let minY = pts.length ? Math.min(...pts.map((p) => p[1])) : 0;
    let maxY = pts.length ? Math.max(...pts.map((p) => p[1])) : 4;
    minX = Math.min(minX, 0) - 1;
    maxX = Math.max(maxX, 1) + 1;
    minY = Math.min(minY, 0) - 1;
    maxY = Math.max(maxY, 1) + 1;

    const plotL = pX + 42;
    const plotR = pX + pW - 24;
    const plotT = pY + 42;
    const plotB = pY + pH - 34;
    const mapX = (x) => plotL + ((x - minX) / Math.max(1, maxX - minX)) * (plotR - plotL);
    const mapY = (y) => plotB - ((y - minY) / Math.max(1, maxY - minY)) * (plotB - plotT);

    // Subtle gridlines
    const stepX = Math.max(1, Math.ceil((maxX - minX) / 8));
    const stepY = Math.max(1, Math.ceil((maxY - minY) / 8));
    for (let x = Math.ceil(minX / stepX) * stepX; x <= maxX; x += stepX) {
        const sx = mapX(x);
        svg.appendChild(svgEl("line", { x1: sx, y1: plotT, x2: sx, y2: plotB, stroke: x === 0 ? PALETTE.borderStrong : "#192432", "stroke-width": x === 0 ? 1.5 : 1 }));
        svg.appendChild(svgEl("text", { x: sx, y: plotB + 14, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(x)));
    }
    for (let y = Math.ceil(minY / stepY) * stepY; y <= maxY; y += stepY) {
        const sy = mapY(y);
        svg.appendChild(svgEl("line", { x1: plotL, y1: sy, x2: plotR, y2: sy, stroke: y === 0 ? PALETTE.borderStrong : "#192432", "stroke-width": y === 0 ? 1.5 : 1 }));
        svg.appendChild(svgEl("text", { x: plotL - 12, y: sy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "end", "dominant-baseline": "central" }, String(y)));
    }

    // Best collinear line segment (drawn across plot bounds)
    if (snap.bestLine && snap.bestLine.length >= 2) {
        const a = pts[snap.bestLine[0]];
        const b = snap.bestLine.map((idx) => pts[idx]).find((p) => p[0] !== a[0] || p[1] !== a[1]);
        const isDone = snap.badgeTone === "emerald" && snap.badgeText === "COMPLETE";
        if (b && a[0] === b[0]) {
            const lx = mapX(a[0]);
            svg.appendChild(svgEl("line", { x1: lx, y1: plotT, x2: lx, y2: plotB, stroke: PALETTE.emerald, "stroke-width": isDone ? 2.8 : 1.6, "stroke-dasharray": isDone ? null : "6 4", opacity: isDone ? 0.95 : 0.45 }));
        } else if (b) {
            const m = (b[1] - a[1]) / (b[0] - a[0]);
            const xA = minX;
            const yA = a[1] + m * (xA - a[0]);
            const xB = maxX;
            const yB = a[1] + m * (xB - a[0]);
            const syA = Math.max(plotT, Math.min(plotB, mapY(yA)));
            const syB = Math.max(plotT, Math.min(plotB, mapY(yB)));
            const sxA = m === 0 ? plotL : mapX(a[0] + (((plotB - syA) / (plotB - plotT)) * (maxY - minY) + minY - a[1]) / m);
            const sxB = m === 0 ? plotR : mapX(a[0] + (((plotB - syB) / (plotB - plotT)) * (maxY - minY) + minY - a[1]) / m);
            svg.appendChild(svgEl("line", { x1: sxA, y1: syA, x2: sxB, y2: syB, stroke: PALETTE.emerald, "stroke-width": isDone ? 2.8 : 1.6, "stroke-dasharray": isDone ? null : "6 4", opacity: isDone ? 0.95 : 0.45 }));
        }
    }

    // Active ray (i -> j)
    if (snap.anchorIdx !== null && snap.targetIdx !== null && snap.anchorIdx !== snap.targetIdx) {
        const pa = pts[snap.anchorIdx];
        const pb = pts[snap.targetIdx];
        const tone = TONES[snap.pairTone || "brass"] || TONES.brass;
        svg.appendChild(svgEl("line", { x1: mapX(pa[0]), y1: mapY(pa[1]), x2: mapX(pb[0]), y2: mapY(pb[1]), stroke: tone.glow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("line", { x1: mapX(pa[0]), y1: mapY(pa[1]), x2: mapX(pb[0]), y2: mapY(pb[1]), stroke: tone.border, "stroke-width": 2.4, "stroke-linecap": "round" }));
    }

    // Plot points (group duplicates slightly for label clarity)
    const coordCount = new Map();
    const bestSet = new Set(snap.bestLine || []);
    pts.forEach((pt, idx) => {
        const key = `${pt[0]},${pt[1]}`;
        const dupRank = coordCount.get(key) || 0;
        coordCount.set(key, dupRank + 1);
        const sx = mapX(pt[0]);
        const sy = mapY(pt[1]);
        const isAnchor = idx === snap.anchorIdx;
        const isTarget = idx === snap.targetIdx;
        const isBest = bestSet.has(idx) && snap.badgeText === "COMPLETE";
        const color = isBest ? PALETTE.emerald : isAnchor ? PALETTE.brassBright : isTarget ? PALETTE.tealBright : PALETTE.indigo;
        const fill = isBest ? PALETTE.emeraldBg : isAnchor ? PALETTE.brassBg : isTarget ? PALETTE.tealBg : PALETTE.cardInner;

        if (isAnchor || isTarget || isBest) {
            svg.appendChild(svgEl("circle", { cx: sx, cy: sy, r: 12, fill: "none", stroke: color, "stroke-width": 1.6, opacity: 0.45 }));
        }
        svg.appendChild(svgEl("circle", { cx: sx, cy: sy, r: dupRank > 0 ? 5.5 : 7, fill, stroke: color, "stroke-width": 2.2 }));
        const lbl = dupRank > 0 ? `(${pt[0]},${pt[1]}) #${idx}` : `(${pt[0]},${pt[1]})`;
        svg.appendChild(
            svgEl("text", { x: sx + 10, y: sy - 10 + dupRank * 14, fill: color, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700 }, lbl)
        );
    });

    // Right Card: Slope Inspector & slopeCounts Map
    const rX = 544;
    const rY = 58;
    const rW = 344;
    const rH = 414;
    drawCard(svg, rX, rY, rW, rH);
    svg.appendChild(svgEl("text", { x: rX + 18, y: rY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SLOPE INSPECTOR"));

    drawCard(svg, rX + 18, rY + 38, rW - 36, 72, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: rX + rW / 2, y: rY + 58, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.pairExpr, rW - 56, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.pairExpr));
    svg.appendChild(svgEl("text", { x: rX + rW / 2, y: rY + 86, fill: (TONES[snap.pairTone || "brass"] || TONES.brass).fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.slopeExpr, rW - 56, 11.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.slopeExpr));

    // Counters strip
    const cY = rY + 124;
    const cW = 96;
    const counters = [
        ["horiz", snap.horizontalCount, PALETTE.teal],
        ["dup", snap.duplicateCount, PALETTE.indigo],
        ["maxCnt", snap.maxSlopeCount, PALETTE.brassBright],
    ];
    counters.forEach(([lbl, val, col], idx) => {
        const cx = rX + 18 + idx * (cW + 10);
        drawCard(svg, cx, cY, cW, 48, PALETTE.border, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: cx + cW / 2, y: cY + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, lbl));
        svg.appendChild(svgEl("text", { x: cx + cW / 2, y: cY + 34, fill: col, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
    });

    svg.appendChild(svgEl("text", { x: rX + 18, y: rY + 194, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "slopeCounts"));
    svg.appendChild(svgEl("text", { x: rX + rW - 18, y: rY + 194, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `${snap.mapEntries.length} keys`));

    const mY0 = rY + 212;
    const maxMapRows = 6;
    const entries = snap.mapEntries.slice(0, maxMapRows);
    if (entries.length === 0) {
        drawCard(svg, rX + 18, mY0, rW - 36, 30, PALETTE.border, 1, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: rX + rW / 2, y: mY0 + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty map"));
    } else {
        entries.forEach((e, idx) => {
            const sy = mY0 + idx * 32;
            const isActive = e.key === snap.activeSlopeKey;
            drawCard(svg, rX + 18, sy, rW - 36, 26, isActive ? PALETTE.brass : PALETTE.borderStrong, isActive ? 1.6 : 1.1, isActive ? PALETTE.brassBg : PALETTE.cardInner, 7);
            svg.appendChild(svgEl("text", { x: rX + 34, y: sy + 13, fill: isActive ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, e.key));
            drawPill(svg, rX + rW - 56, sy + 13, 56, 18, `cnt ${e.val}`, {
                fill: isActive ? PALETTE.brassGlow : PALETTE.card,
                border: isActive ? PALETTE.brass : PALETTE.borderStrong,
                fg: isActive ? PALETTE.brassBright : PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
            });
        });
    }

    // Bottom Return Bar
    const bY = 484;
    const isComplete = snap.badgeText === "COMPLETE";
    drawCard(svg, 32, bY, 856, 70, isComplete ? PALETTE.emerald : PALETTE.border, isComplete ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: bY + 35, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 124, y: bY + 35, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, "bestOtherCount + 1 ="));
    drawPill(svg, 344, bY + 35, 92, 36, String(snap.bestAnswer), {
        fill: isComplete ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isComplete ? PALETTE.emerald : PALETTE.borderStrong,
        fg: isComplete ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 18,
        fontWeight: 700,
        icon: isComplete ? "check" : null,
    });
    svg.appendChild(svgEl("text", { x: 868, y: bY + 35, fill: isComplete ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerNote, 430, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerNote));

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
                    host.appendChild(renderMaxPointsSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 149,
    title: "149. Max Points on a Line — Reduced Slope Map",
    subtitle:
        "Anchors at each point `i`, normalizes slopes via `gcd(dx, dy)` with `dx > 0`, and tracks `horizontalCount` and `duplicateCount`.",
    stageOnly: true,
    presets: [
        { name: "Example 2", input: { points: "1,1; 3,2; 5,3; 4,1; 2,3; 1,4" } },
        { name: "Example 1", input: { points: "1,1; 2,2; 3,3" } },
        { name: "Vertical & Horizontal", input: { points: "0,0; 0,2; 0,5; 0,-1; 2,2; 4,2" } },
        { name: "With Duplicates", input: { points: "1,1; 1,1; 2,2; 3,3; 3,1" } },
    ],
    fields: [
        { key: "points", label: "points (x,y separated by semicolons, max 10)", type: "text", placeholder: "1,1; 3,2; 5,3; 4,1; 2,3; 1,4" },
    ],
    code: [
        "pair<int, int> computeSlope(int x1, int y1, int x2, int y2) {",
        "    int dx = x1 - x2; int dy = y1 - y2;",
        "    if (dx == 0) return {0, 0};",
        "    if (dy == 0) return {INT_MAX, INT_MAX};",
        "    if (dx < 0) { dx = -dx; dy = -dy; }",
        "    int divisor = gcd(dx, dy);",
        "    return {dx / divisor, dy / divisor};",
        "}",
        "int maxPointsFromAnchor(int i, int n, vector<vector<int>>& points) {",
        "    map<pair<int, int>, int> slopeCounts;",
        "    int horizontalCount = 0, maxSlopeCount = 0, duplicateCount = 0;",
        "    for (int j = i + 1; j < n; ++j) {",
        "        // classify duplicate, horizontal, or slopeCounts[slope]++",
        "    }",
        "    return maxSlopeCount + duplicateCount;",
        "}",
        "int maxPoints(vector<vector<int>>& points) {",
        "    int n = points.size();",
        "    if (n < 3) return n;",
        "    int bestOtherCount = 0;",
        "    for (int i = 0; i < n; ++i)",
        "        bestOtherCount = max(bestOtherCount, maxPointsFromAnchor(i, n, points));",
        "    return bestOtherCount + 1;",
        "}",
    ],
    randomInput() {
        const n = 5 + Math.floor(Math.random() * 2); // 5..6 points
        const pts = [];
        const baseX = Math.floor(Math.random() * 3);
        const baseY = Math.floor(Math.random() * 3);
        const dx = 1 + Math.floor(Math.random() * 2);
        const dy = -1 + Math.floor(Math.random() * 3);
        // Seed 3 collinear points so result is interesting
        for (let k = 0; k < 3; k += 1) {
            pts.push([baseX + k * dx, baseY + k * dy]);
        }
        while (pts.length < n) {
            pts.push([-1 + Math.floor(Math.random() * 7), -1 + Math.floor(Math.random() * 7)]);
        }
        return { points: pts.map((p) => `${p[0]},${p[1]}`).join("; ") };
    },
    trace(input) {
        const points = parsePoints(input?.points);
        const n = points.length;
        const steps = [];

        if (n < 3) {
            steps.push(
                makeStep(
                    `n = ${n} < 3: return ${n}`,
                    "Any 0, 1, or 2 points are trivially collinear.",
                    {
                        points,
                        anchorIdx: n > 0 ? 0 : null,
                        targetIdx: n > 1 ? 1 : null,
                        pairTone: "emerald",
                        badgeText: "COMPLETE",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        pairExpr: `n = ${n}`,
                        slopeExpr: "trivially collinear",
                        horizontalCount: 0,
                        duplicateCount: 0,
                        maxSlopeCount: 0,
                        mapEntries: [],
                        activeSlopeKey: null,
                        bestLine: points.map((_, idx) => idx),
                        bestAnswer: n,
                        footerNote: "if (n < 3) return n;",
                    }
                )
            );
            Object.assign(steps.at(-1), { result: n, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        let bestOtherCount = 0;
        let bestLine = [0, 1];

        for (let i = 0; i < n; i += 1) {
            const slopeCounts = new Map();
            const slopeMembers = new Map();
            const horizMembers = [i];
            const dupMembers = [];
            let horizontalCount = 0;
            let maxSlopeCount = 0;
            let duplicateCount = 0;

            for (let j = i + 1; j < n; j += 1) {
                const [x1, y1] = points[i];
                const [x2, y2] = points[j];
                let badgeText = "SLOPE";
                let badgeTone = "brass";
                let pairTone = "brass";
                let activeSlopeKey = null;
                let slopeExpr = "";

                if (x1 === x2 && y1 === y2) {
                    duplicateCount += 1;
                    dupMembers.push(j);
                    badgeText = "DUPLICATE";
                    badgeTone = "indigo";
                    pairTone = "indigo";
                    slopeExpr = "same point -> ++duplicateCount";
                } else if (y1 === y2) {
                    horizontalCount += 1;
                    horizMembers.push(j);
                    maxSlopeCount = Math.max(maxSlopeCount, horizontalCount);
                    badgeText = "HORIZONTAL";
                    badgeTone = "teal";
                    pairTone = "teal";
                    slopeExpr = "dy == 0 -> ++horizontalCount";
                } else {
                    const s = computeSlopeJs(x1, y1, x2, y2);
                    const nextCnt = (slopeCounts.get(s.key) || 0) + 1;
                    slopeCounts.set(s.key, nextCnt);
                    if (!slopeMembers.has(s.key)) slopeMembers.set(s.key, [i]);
                    slopeMembers.get(s.key).push(j);
                    maxSlopeCount = Math.max(maxSlopeCount, nextCnt);
                    activeSlopeKey = s.key;
                    badgeText = s.kind === "vertical" ? "VERTICAL" : "SLOPE";
                    badgeTone = "brass";
                    pairTone = "brass";
                    slopeExpr = s.kind === "vertical" ? "dx == 0 -> key (0, 0)" : `gcd(${s.dx},${s.dy})=${s.divisor} -> key ${s.key}`;
                }

                const totalHere = maxSlopeCount + duplicateCount;
                if (totalHere > bestOtherCount) {
                    bestOtherCount = totalHere;
                    if (y1 === y2 && !(x1 === x2 && y1 === y2)) {
                        bestLine = [...horizMembers, ...dupMembers];
                    } else if (activeSlopeKey) {
                        bestLine = [...(slopeMembers.get(activeSlopeKey) || [i, j]), ...dupMembers];
                    } else {
                        bestLine = [i, ...dupMembers];
                    }
                    badgeText = "NEW BEST";
                    badgeTone = "emerald";
                    pairTone = "emerald";
                }

                steps.push(
                    makeStep(
                        `Anchor i=${i} (${x1},${y1}) -> j=${j} (${x2},${y2})`,
                        slopeExpr,
                        {
                            points,
                            anchorIdx: i,
                            targetIdx: j,
                            pairTone,
                            badgeText,
                            badgeTone,
                            badgeIcon: badgeTone === "emerald" ? "check" : "right",
                            pairExpr: `(${x1},${y1}) -> (${x2},${y2})`,
                            slopeExpr,
                            horizontalCount,
                            duplicateCount,
                            maxSlopeCount,
                            mapEntries: [...slopeCounts.entries()].map(([key, val]) => ({ key, val })),
                            activeSlopeKey,
                            bestLine: bestLine.slice(),
                            bestAnswer: bestOtherCount + 1,
                            footerNote: `anchor ${i} total = ${totalHere + 1}`,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Maximum collinear points: ${bestOtherCount + 1}`,
                `Return bestOtherCount (${bestOtherCount}) + 1 = ${bestOtherCount + 1}.`,
                {
                    points,
                    anchorIdx: null,
                    targetIdx: null,
                    pairTone: "emerald",
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    pairExpr: `bestOtherCount = ${bestOtherCount}`,
                    slopeExpr: `return ${bestOtherCount} + 1 = ${bestOtherCount + 1}`,
                    horizontalCount: 0,
                    duplicateCount: 0,
                    maxSlopeCount: bestOtherCount,
                    mapEntries: [],
                    activeSlopeKey: null,
                    bestLine: bestLine.slice(),
                    bestAnswer: bestOtherCount + 1,
                    footerNote: `${bestOtherCount + 1} points on winning line`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: bestOtherCount + 1, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
