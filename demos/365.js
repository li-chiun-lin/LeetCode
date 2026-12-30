/**
 * Interactive obsidian atelier SVG stage for LeetCode #365: Water and Jug Problem.
 * Grounded strictly in `0/365. Water and Jug Problem.md`:
 *   - Early exits: sum == targetCapacity -> true; sum < targetCapacity -> false
 *   - Swap once if jug1Capacity > jug2Capacity
 *   - Loop: if (volume < jug1Capacity) volume += jug2Capacity; else volume -= jug1Capacity;
 *   - Return true when volume == targetCapacity, false when volume returns to 0.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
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

function renderJugSvg(snap) {
    const {
        j1,
        j2,
        target,
        volume,
        prevVolume,
        opKind,
        swapped,
        visited,
        badgeText,
        badgeTone,
        badgeIcon,
        actionText,
        actionColor,
        resultState,
        returnRight,
        returnRightColor,
        stepNum,
        maxCap,
        gVal,
    } = snap;

    const totalH = 528;
    const svg = createAtelierCanvas(920, totalH, `Water and Jug Problem: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "365. Water and Jug Problem",
        subtitle: `|  (${j1}, ${j2})  |  target = ${target}`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top row: Left Card (Two Reference Jugs) + Right Card (Combined Volume Reservoir)
    const topY = 58;
    const topH = 238;
    drawCard(svg, 32, topY, 316, topH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 50, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "JUG CAPACITIES"
        )
    );
    if (swapped) {
        drawPill(svg, 286, topY + 20, 96, 20, "SWAPPED", {
            fill: PALETTE.indigoBg,
            border: PALETTE.indigo,
            fg: PALETTE.indigo,
            fontFamily: FONT_UI,
            fontSize: 9.5,
            fontWeight: 700,
        });
    }

    // Render Jug 1 and Jug 2 side-by-side scaled to max(j1, j2, 1)
    const refMax = Math.max(j1, j2, 1);
    const jugBaseY = topY + 198;
    const jugMaxH = 128;
    const jugSpecs = [
        { label: "jug1Capacity", cap: j1, cx: 122, color: PALETTE.crimson, bg: PALETTE.crimsonBg, bright: PALETTE.crimsonBright, role: "- drain", active: opKind === "sub" },
        { label: "jug2Capacity", cap: j2, cx: 256, color: PALETTE.teal, bg: PALETTE.tealBg, bright: PALETTE.tealBright, role: "+ fill", active: opKind === "add" },
    ];

    for (const jug of jugSpecs) {
        const w = 78;
        const h = jug.cap === 0 ? 18 : Math.max(26, Math.round((jug.cap / refMax) * jugMaxH));
        const x = jug.cx - w / 2;
        const y = jugBaseY - h;

        if (jug.active) {
            svg.appendChild(
                svgEl("rect", {
                    x: x - 4,
                    y: y - 4,
                    width: w + 8,
                    height: h + 8,
                    rx: 10,
                    fill: "none",
                    stroke: jug.color,
                    "stroke-width": 2.4,
                    "stroke-opacity": 0.45,
                })
            );
        }

        // Vessel fill (visual tint when active)
        const fillH = jug.cap === 0 ? 0 : jug.active ? h - 3 : Math.round(h * 0.24);
        if (fillH > 0) {
            svg.appendChild(
                svgEl("rect", {
                    x: x + 2,
                    y: jugBaseY - fillH,
                    width: w - 4,
                    height: fillH - 1,
                    rx: 5,
                    fill: jug.bg,
                    stroke: "none",
                })
            );
            svg.appendChild(
                svgEl("line", {
                    x1: x + 4,
                    y1: jugBaseY - fillH,
                    x2: x + w - 4,
                    y2: jugBaseY - fillH,
                    stroke: jug.color,
                    "stroke-width": jug.active ? 2 : 1.2,
                    "stroke-opacity": jug.active ? 0.9 : 0.45,
                })
            );
        }

        // Open-top U-shaped jug vessel
        const dVessel = `M ${x} ${y} L ${x} ${jugBaseY - 7} Q ${x} ${jugBaseY} ${x + 7} ${jugBaseY} L ${x + w - 7} ${jugBaseY} Q ${x + w} ${jugBaseY} ${x + w} ${jugBaseY - 7} L ${x + w} ${y}`;
        svg.appendChild(
            svgEl("path", {
                d: dVessel,
                fill: "none",
                stroke: jug.active ? jug.bright : PALETTE.borderStrong,
                "stroke-width": jug.active ? 2.4 : 1.8,
                "stroke-linecap": "round",
            })
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: jug.cx,
                    y: jugBaseY - h / 2,
                    fill: jug.active ? jug.bright : PALETTE.text,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(String(jug.cap), w - 14, 20, 12, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(jug.cap)
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: jug.cx,
                    y: jugBaseY + 14,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                jug.label
            )
        );
        drawPill(svg, jug.cx, jugBaseY + 30, 74, 18, jug.role, {
            fill: jug.active ? jug.bg : PALETTE.cardInner,
            border: jug.active ? jug.color : PALETTE.border,
            fg: jug.active ? jug.bright : PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 9.5,
            fontWeight: 700,
        });
    }

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 190,
                y: topY + 46,
                fill: PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": 10.5,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            `gcd(${j1}, ${j2}) = ${gVal}  |  sum = ${maxCap}`
        )
    );

    // Right Card: Combined Volume Reservoir Tank
    const tankCardX = 368;
    const tankCardW = 520;
    const tankBorder = resultState === "found" ? PALETTE.emerald : resultState === "none" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, tankCardX, topY, tankCardW, topH, tankBorder, resultState !== "pending" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: tankCardX + 20, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "VOLUME RESERVOIR  [0 .. jug1 + jug2]"
        )
    );
    drawPill(svg, tankCardX + tankCardW - 76, topY + 20, 120, 22, `volume = ${volume}`, {
        fill: resultState === "found" ? PALETTE.emeraldBg : opKind === "add" ? PALETTE.tealBg : opKind === "sub" ? PALETTE.crimsonBg : PALETTE.brassBg,
        border: resultState === "found" ? PALETTE.emerald : opKind === "add" ? PALETTE.teal : opKind === "sub" ? PALETTE.crimson : PALETTE.brass,
        fg: resultState === "found" ? PALETTE.emerald : opKind === "add" ? PALETTE.tealBright : opKind === "sub" ? PALETTE.crimsonBright : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
    });

    const scaleMax = Math.max(maxCap, 1);
    const barX = tankCardX + 36;
    const barW = tankCardW - 72;
    const barY = topY + 114;
    const barH = 54;
    const xOf = (v) => barX + Math.max(0, Math.min(1, v / scaleMax)) * barW;

    // Tank background
    drawCard(svg, barX, barY, barW, barH, PALETTE.borderStrong, 1.5, PALETTE.cardInner, 9);

    // Current water level fill
    const fillW = volume <= 0 ? 0 : Math.max(4, Math.min(barW - 4, (volume / scaleMax) * (barW - 4)));
    if (fillW > 0) {
        const fillColor = resultState === "found" ? PALETTE.emeraldBg : PALETTE.tealBg;
        const fillStroke = resultState === "found" ? PALETTE.emerald : PALETTE.teal;
        svg.appendChild(
            svgEl("rect", {
                x: barX + 2,
                y: barY + 2,
                width: fillW,
                height: barH - 4,
                rx: 7,
                fill: fillColor,
                stroke: fillStroke,
                "stroke-width": 1.3,
            })
        );
    }

    // Threshold line at jug1Capacity (decision boundary: volume < jug1Capacity)
    if (j1 > 0 && j1 < maxCap) {
        const j1x = xOf(j1);
        svg.appendChild(
            svgEl("line", {
                x1: j1x,
                y1: barY - 12,
                x2: j1x,
                y2: barY + barH + 12,
                stroke: PALETTE.brass,
                "stroke-width": 1.5,
                "stroke-dasharray": "4 3",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: j1x, y: barY + barH + 25, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" },
                `j1 = ${j1}`
            )
        );
    }

    // Target gauge line
    if (target >= 0 && target <= maxCap) {
        const tx = xOf(target);
        const hit = volume === target;
        svg.appendChild(
            svgEl("line", {
                x1: tx,
                y1: barY - 26,
                x2: tx,
                y2: barY + barH + 6,
                stroke: hit ? PALETTE.emerald : PALETTE.brassBright,
                "stroke-width": hit ? 2.6 : 1.8,
                "stroke-dasharray": hit ? null : "5 3",
            })
        );
        drawPill(svg, Math.max(barX + 46, Math.min(barX + barW - 46, tx)), barY - 36, 90, 20, `target = ${target}`, {
            fill: hit ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: hit ? PALETTE.emerald : PALETTE.brass,
            fg: hit ? PALETTE.emerald : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    } else if (target > maxCap) {
        drawPill(svg, tankCardX + tankCardW / 2, barY - 34, 198, 22, `target ${target} > sum ${maxCap}`, {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
        });
    }

    // Endpoints
    svg.appendChild(svgEl("text", { x: barX, y: barY + barH + 25, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "start", "dominant-baseline": "central" }, "0"));
    svg.appendChild(svgEl("text", { x: barX + barW, y: barY + barH + 25, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, String(maxCap)));

    // Transition arc from prevVolume to volume
    if (prevVolume !== null && prevVolume !== volume && (opKind === "add" || opKind === "sub")) {
        const p0 = [xOf(prevVolume), barY + barH / 2];
        const p2 = [xOf(volume), barY + barH / 2];
        const ctrlY = opKind === "add" ? barY - 62 : barY + barH + 58;
        const p1 = [(p0[0] + p2[0]) / 2, ctrlY];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arcColor = opKind === "add" ? PALETTE.teal : PALETTE.crimson;
        const arcGlow = opKind === "add" ? PALETTE.tealGlow : PALETTE.crimsonGlow;
        const arcLabel = opKind === "add" ? `+${j2} (${prevVolume} -> ${volume})` : `-${j1} (${prevVolume} -> ${volume})`;

        svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.2, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, arcColor, 8, 4.4);
        svg.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.8, fill: arcColor }));
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        const pillW = Math.max(96, Math.min(180, Math.ceil(estTextWidth(arcLabel, 10, true) + 20)));
        const pillX = Math.max(tankCardX + 18 + pillW / 2, Math.min(tankCardX + tankCardW - 18 - pillW / 2, apex[0]));
        const pillY = opKind === "add" ? Math.max(topY + 46, apex[1]) : Math.min(topY + topH - 22, apex[1]);
        drawPill(svg, pillX, pillY, pillW, 19, arcLabel, {
            fill: opKind === "add" ? PALETTE.tealBg : PALETTE.crimsonBg,
            border: arcColor,
            fg: opKind === "add" ? PALETTE.tealBright : PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    }

    // Rule hint inside reservoir card
    const ruleText = volume < j1
        ? `Branch: volume (${volume}) < jug1 (${j1})  ->  add jug2 (${j2})`
        : `Branch: volume (${volume}) >= jug1 (${j1})  ->  subtract jug1 (${j1})`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: tankCardX + tankCardW / 2,
                y: topY + topH - 18,
                fill: resultState === "pending" ? PALETTE.textMuted : actionColor,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(resultState === "pending" ? ruleText : actionText, tankCardW - 36, 11, 9, true),
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            resultState === "pending" ? ruleText : actionText
        )
    );

    // Middle Card: Visited Volume Sequence
    const seqY = 308;
    const seqH = 114;
    drawCard(svg, 32, seqY, 856, seqH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: seqY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "VOLUME TRANSITION SEQUENCE"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: seqY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" },
            `iteration ${stepNum}  |  states seen = ${visited.length}`
        )
    );

    // Window the visited sequence to fit cleanly up to 11 tiles
    const MAX_VIS = 11;
    const startIdx = visited.length > MAX_VIS ? visited.length - MAX_VIS : 0;
    const slice = visited.slice(startIdx);
    const hiddenCount = startIdx;
    const tileW = 58;
    const tileH = 42;
    const gap = 16;
    const extraOffset = hiddenCount > 0 ? 48 : 0;
    const rowStartX = 52 + extraOffset;
    const tileY = seqY + 46;

    if (hiddenCount > 0) {
        drawPill(svg, 72, tileY + tileH / 2, 42, 24, `+${hiddenCount}`, {
            fill: PALETTE.cardInner,
            border: PALETTE.border,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 10,
        });
    }

    slice.forEach((entry, idx) => {
        const tx = rowStartX + idx * (tileW + gap);
        const isLast = idx === slice.length - 1;
        const isHit = entry.val === target && isLast && resultState === "found";
        const isZeroFail = entry.val === 0 && isLast && resultState === "none";

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        if (isHit) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (isZeroFail) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        } else if (isLast) {
            const t = TONES[entry.op === "add" ? "teal" : entry.op === "sub" ? "crimson" : "brass"];
            fill = t.fill;
            border = t.border;
            fg = t.fg;
        }

        drawCard(svg, tx, tileY, tileW, tileH, border, isLast ? 2.0 : 1.3, fill, 8);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tx + tileW / 2,
                    y: tileY + tileH / 2,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(String(entry.val), tileW - 10, 15, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(entry.val)
            )
        );

        if (entry.opLabel) {
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: tx + tileW / 2,
                        y: tileY + tileH + 14,
                        fill: entry.op === "add" ? PALETTE.tealBright : entry.op === "sub" ? PALETTE.crimsonBright : PALETTE.textSubtle,
                        "font-family": FONT_MONO,
                        "font-size": 9.5,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    entry.opLabel
                )
            );
        }

        if (idx < slice.length - 1) {
            drawVectorIcon(svg, tx + tileW + gap / 2, tileY + tileH / 2, "right", PALETTE.borderStrong, 0.72);
        }
    });

    // Bottom Card: RETURN
    const retY = 438;
    const retCy = retY + 34;
    const retOutline = resultState === "found" ? PALETTE.emerald : resultState === "none" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 68, retOutline, resultState !== "pending" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(`canMeasureWater(${j1}, ${j2}, ${target})`, 240, 11.5, 9, true), "dominant-baseline": "central" }, `canMeasureWater(${j1}, ${j2}, ${target})`)
    );

    if (resultState === "found") {
        drawPill(svg, 428, retCy, 134, 38, "true", {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, icon: "check", iconScale: 0.95, strokeWidth: 1.6,
        });
    } else if (resultState === "none") {
        drawPill(svg, 428, retCy, 134, 38, "false", {
            fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 17, fontWeight: 700, icon: "cross", iconScale: 0.9, strokeWidth: 1.6,
        });
    } else {
        drawPill(svg, 428, retCy, 134, 36, "pending", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, strokeWidth: 1.4,
        });
    }

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: returnRightColor, "font-family": FONT_MONO, "font-size": fitFontSize(returnRight, 340, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, returnRight)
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
                    host.appendChild(renderJugSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 365,
    title: "365. Water and Jug Problem — Volume Cycle Simulation",
    subtitle:
        "Normalizes `jug1Capacity <= jug2Capacity` and steps `volume` by `+jug2Capacity` or `-jug1Capacity` until hitting `targetCapacity` or returning to `0`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (True)", input: { jug1Capacity: 3, jug2Capacity: 5, targetCapacity: 4 } },
        { name: "Example 2 (False)", input: { jug1Capacity: 2, jug2Capacity: 6, targetCapacity: 5 } },
        { name: "Swap Needed", input: { jug1Capacity: 7, jug2Capacity: 4, targetCapacity: 2 } },
        { name: "Exceeds Sum", input: { jug1Capacity: 3, jug2Capacity: 4, targetCapacity: 9 } },
    ],
    fields: [
        { key: "jug1Capacity", label: "jug1Capacity", type: "number", min: 0, max: 100, placeholder: "3" },
        { key: "jug2Capacity", label: "jug2Capacity", type: "number", min: 0, max: 100, placeholder: "5" },
        { key: "targetCapacity", label: "targetCapacity", type: "number", min: 0, max: 200, placeholder: "4" },
    ],
    code: [
        "bool canMeasureWater(int jug1Capacity, int jug2Capacity, int targetCapacity) {",
        "    if (jug1Capacity + jug2Capacity == targetCapacity) return true;",
        "    if (jug1Capacity + jug2Capacity < targetCapacity) return false;",
        "    if (jug1Capacity > jug2Capacity)",
        "        return canMeasureWater(jug2Capacity, jug1Capacity, targetCapacity);",
        "",
        "    int volume = 0;",
        "    while (true) {",
        "        if (volume < jug1Capacity) volume += jug2Capacity;",
        "        else volume -= jug1Capacity;",
        "",
        "        if (volume == targetCapacity) return true;",
        "        if (volume == 0) return false;",
        "    }",
        "}",
    ],
    randomInput() {
        const j1 = 2 + Math.floor(Math.random() * 9);
        const j2 = 2 + Math.floor(Math.random() * 11);
        const sum = j1 + j2;
        const target = Math.floor(Math.random() * (sum + 2));
        return { jug1Capacity: j1, jug2Capacity: j2, targetCapacity: target };
    },
    trace(input) {
        let j1 = Number(input?.jug1Capacity);
        let j2 = Number(input?.jug2Capacity);
        const target = Number(input?.targetCapacity);

        if (!Number.isInteger(j1) || !Number.isInteger(j2) || !Number.isInteger(target) || j1 < 0 || j2 < 0 || target < 0) {
            throw new Error("jug1Capacity, jug2Capacity, and targetCapacity must be non-negative integers.");
        }

        const maxCap = j1 + j2;
        const gVal = gcd(j1, j2);
        const steps = [];

        if (maxCap === target) {
            steps.push(
                makeStep(
                    "Exact sum match: return true",
                    `${j1} + ${j2} == ${target}, so filling both jugs measures the target immediately.`,
                    {
                        j1, j2, target, volume: target, prevVolume: null, opKind: "init", swapped: false,
                        visited: [{ val: target, op: "init", opLabel: "j1+j2" }],
                        badgeText: "EXACT SUM", badgeTone: "emerald", badgeIcon: "check",
                        actionText: `jug1Capacity + jug2Capacity == ${target} -> return true`, actionColor: PALETTE.emerald,
                        resultState: "found", returnRight: `Both jugs full = ${maxCap}`, returnRightColor: PALETTE.emerald,
                        stepNum: 0, maxCap, gVal,
                    }
                )
            );
            Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
            return steps;
        }

        if (maxCap < target) {
            steps.push(
                makeStep(
                    "Exceeds combined capacity: return false",
                    `${j1} + ${j2} = ${maxCap} < ${target}, so target cannot fit in both jugs.`,
                    {
                        j1, j2, target, volume: 0, prevVolume: null, opKind: "init", swapped: false,
                        visited: [{ val: 0, op: "init", opLabel: "start" }],
                        badgeText: "IMPOSSIBLE", badgeTone: "crimson", badgeIcon: "cross",
                        actionText: `${maxCap} < ${target} -> return false`, actionColor: PALETTE.crimsonBright,
                        resultState: "none", returnRight: `Max capacity is ${maxCap}`, returnRightColor: PALETTE.crimsonBright,
                        stepNum: 0, maxCap, gVal,
                    }
                )
            );
            Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
            return steps;
        }

        let swapped = false;
        if (j1 > j2) {
            swapped = true;
            const origJ1 = j1;
            const origJ2 = j2;
            [j1, j2] = [j2, j1];
            steps.push(
                makeStep(
                    `Swap jugs: (${origJ1}, ${origJ2}) -> (${j1}, ${j2})`,
                    `Since ${origJ1} > ${origJ2}, call canMeasureWater(${j1}, ${j2}, ${target}) so jug1Capacity <= jug2Capacity.`,
                    {
                        j1, j2, target, volume: 0, prevVolume: null, opKind: "init", swapped,
                        visited: [{ val: 0, op: "init", opLabel: "swap" }],
                        badgeText: "NORMALIZE", badgeTone: "indigo", badgeIcon: null,
                        actionText: `Swapped so ${j1} <= ${j2}`, actionColor: PALETTE.indigo,
                        resultState: "pending", returnRight: `gcd(${j1}, ${j2}) = ${gVal}`, returnRightColor: PALETTE.textSubtle,
                        stepNum: 0, maxCap, gVal,
                    }
                )
            );
        } else {
            steps.push(
                makeStep(
                    "Initialize volume = 0",
                    `Begin cycling through reachable multiples of gcd(${j1}, ${j2}) = ${gVal}.`,
                    {
                        j1, j2, target, volume: 0, prevVolume: null, opKind: "init", swapped: false,
                        visited: [{ val: 0, op: "init", opLabel: "start" }],
                        badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                        actionText: "volume = 0  |  enter while (true)", actionColor: PALETTE.textMuted,
                        resultState: "pending", returnRight: `gcd(${j1}, ${j2}) = ${gVal}`, returnRightColor: PALETTE.textSubtle,
                        stepNum: 0, maxCap, gVal,
                    }
                )
            );
        }

        let volume = 0;
        const visited = [{ val: 0, op: "init", opLabel: "start" }];
        const MAX_STEPS = 175;

        for (let iter = 1; iter <= MAX_STEPS; iter += 1) {
            const prevVolume = volume;
            let opKind = "sub";
            let opLabel = `-${j1}`;
            if (volume < j1) {
                volume += j2;
                opKind = "add";
                opLabel = `+${j2}`;
            } else {
                volume -= j1;
                opKind = "sub";
                opLabel = `-${j1}`;
            }
            visited.push({ val: volume, op: opKind, opLabel });

            if (volume === target) {
                steps.push(
                    makeStep(
                        `Step ${iter}: volume = ${volume} == target (return true)`,
                        `${prevVolume} ${opKind === "add" ? `+ ${j2}` : `- ${j1}`} = ${volume}, matching targetCapacity = ${target}.`,
                        {
                            j1, j2, target, volume, prevVolume, opKind, swapped,
                            visited: visited.slice(),
                            badgeText: "MEASURED", badgeTone: "emerald", badgeIcon: "check",
                            actionText: `volume == ${target} -> return true`, actionColor: PALETTE.emerald,
                            resultState: "found", returnRight: `Reached ${target} in ${iter} step${iter === 1 ? "" : "s"}`, returnRightColor: PALETTE.emerald,
                            stepNum: iter, maxCap, gVal,
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
                return steps;
            }

            if (volume === 0) {
                steps.push(
                    makeStep(
                        `Step ${iter}: cycle closed at 0 (return false)`,
                        `Returned to volume = 0 without reaching targetCapacity = ${target}.`,
                        {
                            j1, j2, target, volume, prevVolume, opKind, swapped,
                            visited: visited.slice(),
                            badgeText: "CYCLE CLOSED", badgeTone: "crimson", badgeIcon: "cross",
                            actionText: `volume == 0 -> return false (${target} unreachable)`, actionColor: PALETTE.crimsonBright,
                            resultState: "none", returnRight: `Closed loop in ${iter} steps`, returnRightColor: PALETTE.crimsonBright,
                            stepNum: iter, maxCap, gVal,
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                return steps;
            }

            steps.push(
                makeStep(
                    `Step ${iter}: ${prevVolume} ${opKind === "add" ? `+ ${j2}` : `- ${j1}`} = ${volume}`,
                    opKind === "add"
                        ? `volume (${prevVolume}) < jug1Capacity (${j1}), so add jug2Capacity (${j2}).`
                        : `volume (${prevVolume}) >= jug1Capacity (${j1}), so subtract jug1Capacity (${j1}).`,
                    {
                        j1, j2, target, volume, prevVolume, opKind, swapped,
                        visited: visited.slice(),
                        badgeText: opKind === "add" ? `ADD +${j2}` : `SUB -${j1}`,
                        badgeTone: opKind === "add" ? "teal" : "brass",
                        badgeIcon: opKind === "add" ? "right" : "left",
                        actionText: `volume = ${volume}  (target = ${target})`,
                        actionColor: opKind === "add" ? PALETTE.tealBright : PALETTE.brassBright,
                        resultState: "pending", returnRight: `gcd(${j1}, ${j2}) = ${gVal}  |  rem = ${volume % gVal}`, returnRightColor: PALETTE.textSubtle,
                        stepNum: iter, maxCap, gVal,
                    }
                )
            );
        }

        // Guard cap if a user enters huge coprime capacities
        const reachable = target % gVal === 0;
        steps.push(
            makeStep(
                `Trace capped at ${MAX_STEPS} iterations`,
                `By Bezout's identity, ${target} ${reachable ? "is" : "is not"} a multiple of gcd(${j1}, ${j2}) = ${gVal}.`,
                {
                    j1, j2, target, volume, prevVolume: null, opKind: "init", swapped,
                    visited: visited.slice(),
                    badgeText: "CAPPED", badgeTone: reachable ? "emerald" : "crimson", badgeIcon: reachable ? "check" : "cross",
                    actionText: `Cycle exceeds ${MAX_STEPS} steps; final verdict by gcd`, actionColor: reachable ? PALETTE.emerald : PALETTE.crimsonBright,
                    resultState: reachable ? "found" : "none",
                    returnRight: `${target} % ${gVal} = ${target % gVal}`,
                    returnRightColor: reachable ? PALETTE.emerald : PALETTE.crimsonBright,
                    stepNum: MAX_STEPS, maxCap, gVal,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: reachable, computationComplete: true, playbackTruncated: true });
        return steps;
    },
};
