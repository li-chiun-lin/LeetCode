/**
 * Interactive atelier SVG visualization for LeetCode #335: Self Crossing.
 * Grounded strictly in `0/335. Self Crossing.md`:
 *   - Sliding window a=d[i], b=d[i-1], c=d[i-2], d=d[i-3], e=d[i-4], f=d[i-5]
 *   - if (d >= b && b > 0 && (a >= c || (a >= c - e && c >= e && f >= d - b))) return true;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const DIRS = [
    [0, 1],  // N
    [-1, 0], // W
    [0, -1], // S
    [1, 0],  // E
];

function buildSegments(distance) {
    const segs = [];
    let x = 0;
    let y = 0;
    for (let i = 0; i < distance.length; i += 1) {
        const [dx, dy] = DIRS[i % 4];
        const nx = x + dx * distance[i];
        const ny = y + dy * distance[i];
        segs.push({ idx: i, len: distance[i], x1: x, y1: y, x2: nx, y2: ny, vertical: dx === 0 });
        x = nx;
        y = ny;
    }
    return segs;
}

function findIntersection(s1, s2) {
    if (!s1 || !s2) return null;
    if (s1.vertical && !s2.vertical) {
        const x = s1.x1;
        const y = s2.y1;
        const on1 = y >= Math.min(s1.y1, s1.y2) && y <= Math.max(s1.y1, s1.y2);
        const on2 = x >= Math.min(s2.x1, s2.x2) && x <= Math.max(s2.x1, s2.x2);
        if (on1 && on2) return [x, y];
    } else if (!s1.vertical && s2.vertical) {
        return findIntersection(s2, s1);
    } else if (s1.vertical && s2.vertical && s1.x1 === s2.x1) {
        const lo = Math.max(Math.min(s1.y1, s1.y2), Math.min(s2.y1, s2.y2));
        const hi = Math.min(Math.max(s1.y1, s1.y2), Math.max(s2.y1, s2.y2));
        if (lo <= hi) return [s1.x1, (lo + hi) / 2];
    } else if (!s1.vertical && !s2.vertical && s1.y1 === s2.y1) {
        const lo = Math.max(Math.min(s1.x1, s1.x2), Math.min(s2.x1, s2.x2));
        const hi = Math.min(Math.max(s1.x1, s1.x2), Math.max(s2.x1, s2.x2));
        if (lo <= hi) return [(lo + hi) / 2, s1.y1];
    }
    return null;
}

function renderSelfCrossingSvg(snap) {
    const { segs, stepIdx, win, cond, status, crossPoint, crossSegIdx } = snap;
    const midY = 58;
    const midH = 386;
    const returnY = midY + midH + 12;
    const totalH = returnY + 64 + 22;

    const svg = createAtelierCanvas(920, totalH, `Self Crossing state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "335. Self Crossing",
        subtitle: `|  CCW walk  |  6-segment sliding window`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Left Card: 2D Coordinate Plane
    const planeX = 32;
    const planeW = 472;
    drawCard(svg, planeX, midY, planeW, midH, status === "cross" ? PALETTE.crimson : status === "clear" ? PALETTE.emerald : PALETTE.border, status === "cross" || status === "clear" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: planeX + 20, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "2D PATH  (N -> W -> S -> E)"));

    let minX = 0;
    let maxX = 0;
    let minY = 0;
    let maxY = 0;
    for (const s of segs) {
        minX = Math.min(minX, s.x1, s.x2);
        maxX = Math.max(maxX, s.x1, s.x2);
        minY = Math.min(minY, s.y1, s.y2);
        maxY = Math.max(maxY, s.y1, s.y2);
    }
    const pad = 1;
    const worldW = Math.max(2, maxX - minX + pad * 2);
    const worldH = Math.max(2, maxY - minY + pad * 2);
    const plotX = planeX + 26;
    const plotY = midY + 40;
    const plotW = planeW - 52;
    const plotH = midH - 64;
    const scale = Math.min(plotW / worldW, plotH / worldH);
    const ox = plotX + (plotW - (maxX - minX) * scale) / 2 - minX * scale;
    const oy = plotY + (plotH - (maxY - minY) * scale) / 2 + maxY * scale;

    const toSvg = (wx, wy) => [ox + wx * scale, oy - wy * scale];

    // Faint grid lines when span is reasonable
    if (worldW <= 26 && worldH <= 26) {
        for (let gx = Math.floor(minX - pad); gx <= Math.ceil(maxX + pad); gx += 1) {
            const [sx] = toSvg(gx, 0);
            if (sx >= plotX && sx <= plotX + plotW) {
                svg.appendChild(svgEl("line", { x1: sx, y1: plotY, x2: sx, y2: plotY + plotH, stroke: gx === 0 ? PALETTE.borderStrong : "#162230", "stroke-width": gx === 0 ? 1.1 : 0.8 }));
            }
        }
        for (let gy = Math.floor(minY - pad); gy <= Math.ceil(maxY + pad); gy += 1) {
            const [, sy] = toSvg(0, gy);
            if (sy >= plotY && sy <= plotY + plotH) {
                svg.appendChild(svgEl("line", { x1: plotX, y1: sy, x2: plotX + plotW, y2: sy, stroke: gy === 0 ? PALETTE.borderStrong : "#162230", "stroke-width": gy === 0 ? 1.1 : 0.8 }));
            }
        }
    }

    // Draw ghost of upcoming segments
    for (let k = stepIdx + 1; k < segs.length; k += 1) {
        const s = segs[k];
        const p0 = toSvg(s.x1, s.y1);
        const p1 = toSvg(s.x2, s.y2);
        svg.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: PALETTE.border, "stroke-width": 1.2, "stroke-dasharray": "4 4", opacity: "0.45" }));
    }

    const winNames = ["a", "b", "c", "d", "e", "f"];
    const winColors = [PALETTE.brassBright, PALETTE.teal, PALETTE.indigo, PALETTE.crimsonBright, "#a38ce0", "#8292a2"];

    // Drawn segments
    for (let k = 0; k <= stepIdx; k += 1) {
        const s = segs[k];
        const p0 = toSvg(s.x1, s.y1);
        const p1 = toSvg(s.x2, s.y2);
        const age = stepIdx - k;
        const isCurrent = age === 0;
        const isHitSeg = crossSegIdx === k;

        let color = PALETTE.borderStrong;
        let width = 1.8;
        if (isHitSeg) {
            color = PALETTE.crimsonBright;
            width = 3.2;
        } else if (isCurrent && status === "cross") {
            color = PALETTE.crimsonBright;
            width = 3.4;
        } else if (age < 6) {
            color = winColors[age];
            width = isCurrent ? 3.2 : 2.3;
        }

        drawArrowSegment(svg, p0, p1, color, { width, headLen: isCurrent ? 9 : 6.5, headHalfW: isCurrent ? 4.8 : 3.5 });

        if (age < 6) {
            const mx = (p0[0] + p1[0]) / 2 + (s.vertical ? 11 : 0);
            const my = (p0[1] + p1[1]) / 2 + (s.vertical ? 0 : -10);
            const lbl = `${winNames[age]}=${s.len}`;
            svg.appendChild(svgEl("text", { x: mx, y: my, fill: isHitSeg || (isCurrent && status === "cross") ? PALETTE.crimsonBright : color, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, lbl));
        }
    }

    // Origin marker
    const [origX, origY] = toSvg(0, 0);
    svg.appendChild(svgEl("circle", { cx: origX, cy: origY, r: 4.5, fill: PALETTE.emerald }));
    svg.appendChild(svgEl("text", { x: origX - 10, y: origY + 12, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, "(0,0)"));

    // Crossing reticle
    if (crossPoint) {
        const [ix, iy] = toSvg(crossPoint[0], crossPoint[1]);
        svg.appendChild(svgEl("circle", { cx: ix, cy: iy, r: 14, fill: PALETTE.crimsonBg, stroke: PALETTE.crimson, "stroke-width": 2, opacity: "0.9" }));
        svg.appendChild(svgEl("circle", { cx: ix, cy: iy, r: 5, fill: PALETTE.crimsonBright }));
        svg.appendChild(svgEl("text", { x: ix, y: iy - 22, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `CROSS (${crossPoint[0]}, ${crossPoint[1]})`));
    }

    // 2. Right Panel: Sliding Window + Crossing Formulas
    const rightX = planeX + planeW + 16;
    const rightW = 368;
    drawCard(svg, rightX, midY, rightW, 188);
    svg.appendChild(svgEl("text", { x: rightX + 18, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "6-SEGMENT SLIDING WINDOW"));

    const tileW = 50;
    const tileGap = 7;
    const tStartX = rightX + 16;
    winNames.forEach((name, k) => {
        const tx = tStartX + k * (tileW + tileGap);
        const val = win[k];
        const col = winColors[k];
        drawCard(svg, tx, midY + 40, tileW, 56, val > 0 ? col : PALETTE.border, val > 0 ? 1.6 : 1.0, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: midY + 55, fill: val > 0 ? col : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, name));
        svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: midY + 78, fill: val > 0 ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), tileW - 8, 15, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
        svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: midY + 109, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.6, "text-anchor": "middle", "dominant-baseline": "central" }, k === 0 ? "i" : `i-${k}`));
    });

    svg.appendChild(svgEl("text", { x: rightX + 18, y: midY + 138, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "shift: f=e; e=d; d=c; c=b; b=a; a=step;"));
    svg.appendChild(svgEl("text", { x: rightX + 18, y: midY + 162, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.8, "dominant-baseline": "central" }, stepIdx >= 0 ? `step i = ${stepIdx}  (len = ${segs[stepIdx].len}, dir = ${["N", "W", "S", "E"][stepIdx % 4]})` : "ready to take first move"));

    // Condition Evaluation Card
    const condY = midY + 200;
    const condH = 186;
    drawCard(svg, rightX, condY, rightW, condH, status === "cross" ? PALETTE.crimson : PALETTE.border, status === "cross" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: rightX + 18, y: condY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CROSSING CONDITION CHECK"));

    const condRows = [
        { label: "d >= b && b > 0", detail: `${win[3]} >= ${win[1]} && ${win[1]} > 0`, ok: cond.gate },
        { label: "4-step: a >= c", detail: `${win[0]} >= ${win[2]}`, ok: cond.c4 },
        { label: "5/6-step: c >= e", detail: `${win[2]} >= ${win[4]}`, ok: cond.ce },
        { label: "  a >= c - e", detail: `${win[0]} >= ${win[2] - win[4]}`, ok: cond.ace },
        { label: "  f >= d - b", detail: `${win[5]} >= ${win[3] - win[1]}`, ok: cond.fdb },
    ];
    condRows.forEach((cr, idx) => {
        const ry = condY + 34 + idx * 29;
        const hitRow = status === "cross" && ((snap.crossKind === 4 && idx <= 1) || (snap.crossKind === 6 && idx !== 1));
        drawCard(svg, rightX + 14, ry, rightW - 28, 24, hitRow ? PALETTE.crimson : PALETTE.border, hitRow ? 1.4 : 0.9, hitRow ? PALETTE.crimsonBg : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: rightX + 24, y: ry + 12, fill: hitRow ? PALETTE.crimsonBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 10.2, "font-weight": hitRow ? 700 : 500, "dominant-baseline": "central" }, cr.label));
        svg.appendChild(svgEl("text", { x: rightX + 224, y: ry + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, cr.detail));
        drawPill(svg, rightX + rightW - 44, ry + 12, 48, 17, cr.ok ? "TRUE" : "FALSE", {
            fill: cr.ok ? (hitRow ? PALETTE.crimsonGlow : PALETTE.tealBg) : PALETTE.card,
            border: cr.ok ? (hitRow ? PALETTE.crimson : PALETTE.teal) : PALETTE.borderStrong,
            fg: cr.ok ? (hitRow ? PALETTE.crimsonBright : PALETTE.tealBright) : PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 8.6,
            fontWeight: 700,
        });
    });

    // 3. Return Card
    const retCy = returnY + 32;
    drawCard(svg, 32, returnY, 856, 64, status === "cross" ? PALETTE.crimson : status === "clear" ? PALETTE.emerald : PALETTE.border, status === "cross" || status === "clear" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "isSelfCrossing(distance)"));

    if (status === "cross") {
        drawPill(svg, 412, retCy, 134, 34, "true", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 16.5, fontWeight: 700, icon: "cross" });
    } else if (status === "clear") {
        drawPill(svg, 412, retCy, 134, 34, "false", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 16.5, fontWeight: 700, icon: "check" });
    } else {
        drawPill(svg, 412, retCy, 134, 32, "walking...", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 12 });
    }

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: status === "cross" ? PALETTE.crimsonBright : status === "clear" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 355, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight)
    );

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
                    host.appendChild(renderSelfCrossingSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 335,
    title: "335. Self Crossing — 6-Segment Sliding Window",
    subtitle:
        "Walks counter-clockwise from `(0, 0)` keeping only the last 6 lengths `(a..f)` to catch every 4-step and 5/6-step self-intersection in $O(1)$ space.",
    stageOnly: true,
    presets: [
        { name: "4-Step Cross", input: { distance: [2, 1, 1, 2] } },
        { name: "Outward Spiral", input: { distance: [1, 2, 3, 4] } },
        { name: "5-Step Overlap", input: { distance: [1, 1, 2, 1, 1] } },
        { name: "6-Step Cross", input: { distance: [3, 3, 5, 4, 3, 3] } },
    ],
    fields: [
        { key: "distance", label: "distance (positive integers)", type: "array", placeholder: "2, 1, 1, 2" },
    ],
    code: [
        "int a = 0, b = 0, c = 0, d = 0, e = 0, f = 0;",
        "",
        "for (auto step : distance) {",
        "    f = e; e = d; d = c; c = b; b = a; a = step;",
        "",
        "    if (d >= b && b > 0 && (a >= c || (a >= c - e && c >= e && f >= d - b))) {",
        "        return true;",
        "    }",
        "}",
        "",
        "return false;",
    ],
    randomInput() {
        const mode = Math.random();
        if (mode < 0.35) {
            const len = 4 + Math.floor(Math.random() * 4);
            const distance = Array.from({ length: len }, (_, i) => i + 1 + Math.floor(Math.random() * 2));
            return { distance };
        }
        const len = 4 + Math.floor(Math.random() * 5);
        const distance = Array.from({ length: len }, () => 1 + Math.floor(Math.random() * 6));
        return { distance };
    },
    trace(input) {
        const distance = input?.distance;
        if (!Array.isArray(distance) || distance.length === 0) {
            throw new Error("distance must contain at least 1 positive integer.");
        }
        if (distance.length > 24) {
            throw new Error("Please enter at most 24 moves for clear visualization.");
        }
        if (!distance.every((x) => Number.isInteger(x) && x > 0)) {
            throw new Error("All elements in distance must be positive integers (> 0).");
        }

        const segs = buildSegments(distance);
        const steps = [];
        let a = 0;
        let b = 0;
        let c = 0;
        let d = 0;
        let e = 0;
        let f = 0;

        steps.push(
            makeStep("Start at origin `(0, 0)`", "Initialize sliding window a = b = c = d = e = f = 0.", {
                segs, stepIdx: -1, win: [a, b, c, d, e, f],
                cond: { gate: false, c4: false, ce: false, ace: false, fdb: false },
                status: "walking", crossPoint: null, crossSegIdx: null, crossKind: null,
                badgeText: "START", badgeTone: "neutral", badgeIcon: null,
                footerRight: `${distance.length} moves scheduled`,
            })
        );

        for (let i = 0; i < distance.length; i += 1) {
            const step = distance[i];
            f = e;
            e = d;
            d = c;
            c = b;
            b = a;
            a = step;

            const gate = d >= b && b > 0;
            const c4 = a >= c;
            const ce = c >= e;
            const ace = a >= c - e;
            const fdb = f >= d - b;
            const c6 = ace && ce && fdb;
            const crossed = gate && (c4 || c6);
            const dirName = ["N", "W", "S", "E"][i % 4];

            if (crossed) {
                const crossKind = c4 ? 4 : 6;
                let crossSegIdx = i - (c4 ? 3 : 5);
                if (crossSegIdx < 0 || !findIntersection(segs[i], segs[crossSegIdx])) {
                    for (const off of [3, 4, 5]) {
                        if (i - off >= 0 && findIntersection(segs[i], segs[i - off])) {
                            crossSegIdx = i - off;
                            break;
                        }
                    }
                }
                const crossPoint = crossSegIdx >= 0 ? findIntersection(segs[i], segs[crossSegIdx]) : null;
                steps.push(
                    makeStep(
                        `Self-crossing detected at move ${i} (${dirName} ${step})`,
                        c4
                            ? `4-step cross: d (${d}) >= b (${b}) && a (${a}) >= c (${c}). Return true.`
                            : `5/6-step cross: d>=b, c>=e, a>=c-e (${a}>=${c - e}), f>=d-b (${f}>=${d - b}). Return true.`,
                        {
                            segs, stepIdx: i, win: [a, b, c, d, e, f],
                            cond: { gate, c4, ce, ace, fdb },
                            status: "cross", crossPoint, crossSegIdx, crossKind,
                            badgeText: c4 ? "4-STEP CROSS" : "5/6-STEP CROSS",
                            badgeTone: "crimson", badgeIcon: "cross",
                            footerRight: crossPoint ? `Intersects at (${crossPoint[0]}, ${crossPoint[1]})` : "Crossing condition met",
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
                return steps;
            }

            steps.push(
                makeStep(`Move ${i}: ${dirName} ${step} — no crossing`, `Window shifted: [a=${a}, b=${b}, c=${c}, d=${d}, e=${e}, f=${f}].`, {
                    segs, stepIdx: i, win: [a, b, c, d, e, f],
                    cond: { gate, c4, ce, ace, fdb },
                    status: "walking", crossPoint: null, crossSegIdx: null, crossKind: null,
                    badgeText: `${dirName} +${step}`, badgeTone: "brass", badgeIcon: null,
                    footerRight: `Progress: ${i + 1} / ${distance.length}`,
                })
            );
        }

        steps.push(
            makeStep("No self-crossing: return false", `Completed all ${distance.length} counter-clockwise moves without intersecting.`, {
                segs, stepIdx: distance.length - 1, win: [a, b, c, d, e, f],
                cond: { gate: d >= b && b > 0, c4: a >= c, ce: c >= e, ace: a >= c - e, fdb: f >= d - b },
                status: "clear", crossPoint: null, crossSegIdx: null, crossKind: null,
                badgeText: "NO CROSS", badgeTone: "emerald", badgeIcon: "check",
                footerRight: `All ${distance.length} moves clear`,
            })
        );
        Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
        return steps;
    },
};
