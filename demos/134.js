/**
 * Interactive atelier SVG visualization for LeetCode #134: Gas Station.
 * Grounded strictly in `0/134. Gas Station.md`:
 *   - diff[i] = gas[i] - cost[i]; totalDiff += diff[i];
 *   - if (totalDiff < 0) return -1;
 *   - Circular sliding window: start = 0, end = 0, len = 0, tank = diff[start]
 *   - while (len < n) {
 *       if (tank < 0) { tank -= diff[start]; ++start; start %= n; --len; }
 *       else { ++end; end %= n; ++len; tank += diff[end]; }
 *     }
 *   - return start;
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

function polar(cx, cy, r, angleRad) {
    return [cx + r * Math.cos(angleRad), cy + r * Math.sin(angleRad)];
}

function renderGasStationSvg(snap) {
    const { gas, cost, diff, totalDiff, start, end, len, tank, phase, actionText } = snap;
    const n = gas.length;
    const totalH = 516;
    const svg = createAtelierCanvas(920, totalH, `Gas Station: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "134. Gas Station",
        subtitle: `|  n = ${n}  |  totalDiff = ${totalDiff >= 0 ? `+${totalDiff}` : totalDiff}  |  Circular sliding window`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Left Card: Circular Route Track
    const trackX = 32;
    const trackY = 60;
    const trackW = 432;
    const trackH = 352;
    drawCard(svg, trackX, trackY, trackW, trackH, phase === "done" ? PALETTE.emerald : phase === "impossible" ? PALETTE.crimson : PALETTE.border, phase === "done" || phase === "impossible" ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: trackX + 20, y: trackY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CIRCULAR ROUTE (CLOCKWISE)"));

    const cx = trackX + trackW / 2;
    const cy = trackY + 190;
    const ringR = 112;

    svg.appendChild(svgEl("circle", { cx, cy, r: ringR, fill: "none", stroke: PALETTE.border, "stroke-width": 12 }));

    const stationAngle = (idx) => -Math.PI / 2 + (2 * Math.PI * idx) / n;

    // Highlight active circular window segments clockwise from start for `len` steps
    if (len !== null && len > 0 && phase !== "impossible") {
        const arcColor = phase === "done" ? PALETTE.emerald : tank < 0 ? PALETTE.crimson : PALETTE.brass;
        const arcSteps = Math.min(len, n);
        if (arcSteps === n) {
            svg.appendChild(svgEl("circle", { cx, cy, r: ringR, fill: "none", stroke: arcColor, "stroke-width": 6.5 }));
        } else {
            for (let k = 0; k < arcSteps; k += 1) {
                const a0 = stationAngle((start + k) % n);
                const a1 = a0 + (2 * Math.PI) / n;
                const p0 = polar(cx, cy, ringR, a0);
                const p1 = polar(cx, cy, ringR, a1);
                const d = `M ${p0[0]} ${p0[1]} A ${ringR} ${ringR} 0 0 1 ${p1[0]} ${p1[1]}`;
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 6.5, "stroke-linecap": "round" }));
            }
        }
    }

    // Center fuel gauge
    svg.appendChild(svgEl("circle", { cx, cy, r: 58, fill: PALETTE.cardInner, stroke: phase === "done" ? PALETTE.emerald : tank !== null && tank < 0 ? PALETTE.crimson : PALETTE.borderStrong, "stroke-width": 1.6 }));
    const tankLabel = tank === null ? "—" : `${tank >= 0 ? "+" : ""}${tank}`;
    const tankCol = phase === "impossible" ? PALETTE.crimsonBright : phase === "done" ? PALETTE.emerald : tank !== null && tank < 0 ? PALETTE.crimsonBright : PALETTE.brassBright;
    svg.appendChild(svgEl("text", { x: cx, y: cy - 16, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "letter-spacing": "0.06em", "text-anchor": "middle", "dominant-baseline": "central" }, "TANK"));
    svg.appendChild(svgEl("text", { x: cx, y: cy + 5, fill: tankCol, "font-family": FONT_MONO, "font-size": 21, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, tankLabel));
    svg.appendChild(svgEl("text", { x: cx, y: cy + 28, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `len = ${len ?? "-"} / ${n}`));

    // Station nodes around ring
    const nodeR = n <= 6 ? 24 : n <= 8 ? 20 : 17;
    for (let i = 0; i < n; i += 1) {
        const ang = stationAngle(i);
        const [x, y] = polar(cx, cy, ringR, ang);
        const isStart = start === i && phase !== "impossible";
        const isEnd = end === i && phase !== "impossible";
        const isPos = diff[i] >= 0;

        let fill = isPos ? PALETTE.tealBg : PALETTE.crimsonBg;
        let border = isPos ? PALETTE.teal : PALETTE.crimson;
        let fg = isPos ? PALETTE.tealBright : PALETTE.crimsonBright;
        let bw = 1.6;

        if (phase === "done" && isStart) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.6;
        } else if (isStart) {
            border = PALETTE.brassBright;
            bw = 2.5;
        } else if (isEnd) {
            border = PALETTE.indigo;
            bw = 2.3;
        }

        svg.appendChild(svgEl("circle", { cx: x, cy: y, r: nodeR, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x, y: y - 5, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": n <= 7 ? 10.5 : 9, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `#${i}`));
        const dTxt = diff[i] >= 0 ? `+${diff[i]}` : `${diff[i]}`;
        svg.appendChild(svgEl("text", { x, y: y + 8, fill: fg, "font-family": FONT_MONO, "font-size": n <= 7 ? 10 : 8.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, dTxt));

        if (isStart || isEnd) {
            const [lx, ly] = polar(cx, cy, ringR + nodeR + 18, ang);
            const tag = isStart && isEnd ? "S/E" : isStart ? "START" : "END";
            drawPill(svg, lx, ly, isStart && !isEnd ? 48 : 38, 16, tag, {
                fill: isStart ? (phase === "done" ? PALETTE.emeraldBg : PALETTE.brassBg) : PALETTE.indigoBg,
                border: isStart ? (phase === "done" ? PALETTE.emerald : PALETTE.brass) : PALETTE.indigo,
                fg: isStart ? (phase === "done" ? PALETTE.emerald : PALETTE.brassBright) : PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 8.6,
            });
        }
    }

    // 2. Right Card: diff table & live rule
    const rX = 480;
    const rW = 408;
    drawCard(svg, rX, trackY, rW, trackH);
    svg.appendChild(svgEl("text", { x: rX + 20, y: trackY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DIFF = GAS - COST"));
    drawPill(svg, rX + rW - 76, trackY + 20, 114, 22, `totalDiff = ${totalDiff}`, {
        fill: totalDiff < 0 ? PALETTE.crimsonBg : PALETTE.emeraldBg,
        border: totalDiff < 0 ? PALETTE.crimson : PALETTE.emerald,
        fg: totalDiff < 0 ? PALETTE.crimsonBright : PALETTE.emerald,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
    });

    const hdrY = trackY + 46;
    const cols = [rX + 46, rX + 114, rX + 186, rX + 266, rX + 350];
    ["IDX", "GAS", "COST", "DIFF", "PTR"].forEach((lbl, idx) => {
        svg.appendChild(svgEl("text", { x: cols[idx], y: hdrY, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, lbl));
    });

    const rowH = Math.min(25, Math.floor(204 / Math.max(n, 1)));
    const rowY0 = hdrY + 14;
    for (let i = 0; i < n; i += 1) {
        const y = rowY0 + i * (rowH + 3);
        const cyRow = y + rowH / 2;
        const isStart = start === i && phase !== "impossible";
        const isEnd = end === i && phase !== "impossible";
        const fill = isStart ? PALETTE.brassBg : isEnd ? PALETTE.indigoBg : PALETTE.cardInner;
        const border = isStart ? PALETTE.brass : isEnd ? PALETTE.indigo : PALETTE.border;
        drawCard(svg, rX + 18, y, rW - 36, rowH, border, isStart || isEnd ? 1.4 : 0.9, fill, 6);

        svg.appendChild(svgEl("text", { x: cols[0], y: cyRow, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 10.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${i}`));
        svg.appendChild(svgEl("text", { x: cols[1], y: cyRow, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "middle", "dominant-baseline": "central" }, `${gas[i]}`));
        svg.appendChild(svgEl("text", { x: cols[2], y: cyRow, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.8, "text-anchor": "middle", "dominant-baseline": "central" }, `${cost[i]}`));
        svg.appendChild(svgEl("text", { x: cols[3], y: cyRow, fill: diff[i] >= 0 ? PALETTE.tealBright : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, diff[i] >= 0 ? `+${diff[i]}` : `${diff[i]}`));
        const ptr = isStart && isEnd ? "start, end" : isStart ? "start" : isEnd ? "end" : "";
        svg.appendChild(svgEl("text", { x: cols[4], y: cyRow, fill: isStart ? PALETTE.brassBright : PALETTE.indigo, "font-family": FONT_MONO, "font-size": 10, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ptr));
    }

    // Rule box at bottom of right card
    const ruleY = trackY + trackH - 54;
    const ruleTone = phase === "shrink" ? TONES.crimson : phase === "expand" ? TONES.brass : phase === "done" ? TONES.emerald : phase === "impossible" ? TONES.crimson : TONES.neutral;
    drawCard(svg, rX + 18, ruleY, rW - 36, 38, ruleTone.border, 1.3, ruleTone.fill, 8);
    svg.appendChild(svgEl("text", { x: rX + rW / 2, y: ruleY + 19, fill: ruleTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, rW - 56, 10.8, 8.8, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, actionText));

    // 3. Bottom Return Card
    const retY = 426;
    const retCy = retY + 34;
    drawCard(svg, 32, retY, 856, 68, phase === "done" ? PALETTE.emerald : phase === "impossible" ? PALETTE.crimson : PALETTE.border, phase === "done" || phase === "impossible" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "canCompleteCircuit(gas, cost)"));

    const retVal = phase === "impossible" ? "-1" : phase === "done" ? `${start}` : "?";
    drawPill(svg, 412, retCy, 118, 36, retVal, {
        fill: phase === "done" ? PALETTE.emeraldBg : phase === "impossible" ? PALETTE.crimsonBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : phase === "impossible" ? PALETTE.crimson : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : phase === "impossible" ? PALETTE.crimsonBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 18,
        icon: phase === "done" ? "check" : phase === "impossible" ? "cross" : null,
    });

    const summaryRight = phase === "done"
        ? `Start at station ${start} completes all ${n} legs`
        : phase === "impossible"
          ? `totalDiff = ${totalDiff} < 0 -> impossible`
          : "O(n) time  |  O(n) space";
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: phase === "done" ? PALETTE.emerald : phase === "impossible" ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(summaryRight, 370, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, summaryRight));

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
                    host.appendChild(renderGasStationSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 134,
    title: "134. Gas Station — Circular Sliding Window",
    subtitle: "Checks `totalDiff >= 0`, then expands `end` when `tank >= 0` or shrinks `start` when `tank < 0`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (start 3)", input: { gas: [1, 2, 3, 4, 5], cost: [3, 4, 5, 1, 2] } },
        { name: "Impossible (-1)", input: { gas: [2, 3, 4], cost: [3, 4, 3] } },
        { name: "Tight Balance (start 4)", input: { gas: [5, 1, 2, 3, 4], cost: [4, 4, 1, 5, 1] } },
        { name: "Mid Circuit (start 2)", input: { gas: [3, 1, 2, 4], cost: [2, 3, 1, 4] } },
    ],
    fields: [
        { key: "gas", label: "gas (comma-separated integers)", type: "array", placeholder: "1, 2, 3, 4, 5" },
        { key: "cost", label: "cost (comma-separated integers)", type: "array", placeholder: "3, 4, 5, 1, 2" },
    ],
    code: [
        "for (int i = 0; i < n; ++i) {",
        "    diff[i] = gas[i] - cost[i];",
        "    totalDiff += diff[i];",
        "}",
        "if (totalDiff < 0) return -1;",
        "int start = 0, end = 0, len = 0, tank = diff[start];",
        "while (len < n) {",
        "    if (tank < 0) {",
        "        tank -= diff[start];",
        "        start = (start + 1) % n;",
        "        --len;",
        "    } else {",
        "        end = (end + 1) % n;",
        "        ++len;",
        "        tank += diff[end];",
        "    }",
        "}",
        "return start;",
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 4); // 4..7
        const gas = [];
        const cost = [];
        for (let i = 0; i < n; i += 1) {
            gas.push(1 + Math.floor(Math.random() * 6));
            cost.push(1 + Math.floor(Math.random() * 6));
        }
        // Bias ~80% toward solvable circuits
        if (Math.random() < 0.8) {
            const diffSum = gas.reduce((acc, g, idx) => acc + g - cost[idx], 0);
            if (diffSum < 0) {
                const pick = Math.floor(Math.random() * n);
                gas[pick] += -diffSum;
            }
        }
        return { gas, cost };
    },
    trace(input) {
        const gas = input?.gas;
        const cost = input?.cost;
        if (!Array.isArray(gas) || !Array.isArray(cost) || gas.length < 1 || gas.length !== cost.length) {
            throw new Error("gas and cost must be non-empty integer arrays of equal length.");
        }
        if (gas.length > 10) {
            throw new Error("Please use at most 10 stations for clear circular visualization.");
        }
        if (!gas.every(Number.isInteger) || !cost.every(Number.isInteger)) {
            throw new Error("All gas and cost entries must be integers.");
        }

        const n = gas.length;
        const diff = gas.map((g, idx) => g - cost[idx]);
        const totalDiff = diff.reduce((a, b) => a + b, 0);
        const steps = [];

        if (totalDiff < 0) {
            steps.push(
                makeStep("totalDiff < 0: return -1", `Total gas deficit (${totalDiff}) makes completing the circuit impossible.`, {
                    gas, cost, diff, totalDiff, start: null, end: null, len: null, tank: null,
                    phase: "impossible", actionText: `totalDiff = ${totalDiff} < 0 -> return -1`,
                    badgeText: "IMPOSSIBLE", badgeTone: "crimson", badgeIcon: "cross",
                })
            );
            Object.assign(steps.at(-1), { result: -1, computationComplete: true, playbackTruncated: false });
            return steps;
        }

        let start = 0;
        let end = 0;
        let len = 0;
        let tank = diff[start];

        steps.push(
            makeStep("Initialize circular window at station 0", `totalDiff = ${totalDiff} >= 0, so a unique solution exists. Set start=0, end=0, len=0, tank=${tank}.`, {
                gas, cost, diff, totalDiff, start, end, len, tank,
                phase: "init", actionText: `start = 0, end = 0, len = 0, tank = ${tank}`,
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
            })
        );

        const MAX_STEPS = 175;
        while (len < n && steps.length < MAX_STEPS) {
            if (tank < 0) {
                const dropped = diff[start];
                const oldStart = start;
                tank -= dropped;
                start = (start + 1) % n;
                len -= 1;
                steps.push(
                    makeStep(`tank < 0: shrink start ${oldStart} -> ${start}`, `Dropped diff[${oldStart}] = ${dropped}. Now tank = ${tank}, len = ${len}.`, {
                        gas, cost, diff, totalDiff, start, end, len, tank,
                        phase: "shrink", actionText: `tank < 0 -> start=${start}, len=${len}, tank=${tank}`,
                        badgeText: "SHRINK START", badgeTone: "crimson", badgeIcon: "left",
                    })
                );
            } else {
                end = (end + 1) % n;
                len += 1;
                const added = diff[end];
                tank += added;
                steps.push(
                    makeStep(`tank >= 0: expand end -> ${end} (len = ${len})`, `Added diff[${end}] = ${added}. Now tank = ${tank}, len = ${len}.`, {
                        gas, cost, diff, totalDiff, start, end, len, tank,
                        phase: "expand", actionText: `tank >= 0 -> end=${end}, len=${len}, tank=${tank}`,
                        badgeText: `EXPAND (${len}/${n})`, badgeTone: "brass", badgeIcon: "right",
                    })
                );
            }
        }

        steps.push(
            makeStep(`Complete: return start = ${start}`, `Window reached len = ${n} with non-negative tank throughout.`, {
                gas, cost, diff, totalDiff, start, end, len, tank,
                phase: "done", actionText: `len == ${n} -> return start = ${start}`,
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            })
        );

        Object.assign(steps.at(-1), { result: start, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
