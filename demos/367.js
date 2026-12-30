/**
 * Interactive obsidian atelier SVG stage for LeetCode #367: Valid Perfect Square.
 * Grounded strictly in `0/367. Valid Perfect Square.md`:
 *   - Base case: if (num == 1) return true;
 *   - Binary search on [left = 1, right = num / 2]
 *   - mid = left + (right - left) / 2
 *   - squared = (unsigned long long) mid * mid
 *   - Compare squared against num: advance left = mid + 1, shrink right = mid - 1, or return true.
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function buildWindow(left, right, mid, upperBound) {
    const MAX_SLOTS = 13;
    if (upperBound <= MAX_SLOTS) {
        return {
            values: Array.from({ length: upperBound }, (_, i) => i + 1),
            hasLeftGap: false,
            hasRightGap: false,
        };
    }

    const focus = mid !== null ? mid : Math.floor((left + right) / 2);
    const activeSpan = right - left + 1;
    let start;
    let end;
    if (activeSpan <= MAX_SLOTS) {
        const pad = Math.floor((MAX_SLOTS - activeSpan) / 2);
        start = Math.max(1, left - pad);
        end = Math.min(upperBound, start + MAX_SLOTS - 1);
        start = Math.max(1, end - MAX_SLOTS + 1);
    } else {
        start = Math.max(1, focus - Math.floor(MAX_SLOTS / 2));
        end = Math.min(upperBound, start + MAX_SLOTS - 1);
        start = Math.max(1, end - MAX_SLOTS + 1);
    }

    const values = [];
    for (let v = start; v <= end; v += 1) values.push(v);
    return {
        values,
        hasLeftGap: start > 1,
        hasRightGap: end < upperBound,
    };
}

function renderPerfectSquareSvg(snap) {
    const {
        num,
        upperBound,
        left,
        right,
        mid,
        squared,
        cmp,
        badgeText,
        badgeTone,
        badgeIcon,
        actionText,
        actionColor,
        resultState,
        iter,
    } = snap;

    const totalH = 518;
    const svg = createAtelierCanvas(920, totalH, `Valid Perfect Square: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "367. Valid Perfect Square",
        subtitle: `|  num = ${num}  |  Binary search [1, ${upperBound}]`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top Card: Search Interval Tiles
    const topY = 58;
    const topH = 136;
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(
        svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CANDIDATE ROOTS")
    );
    drawPill(svg, 796, topY + 20, 148, 22, `[left=${left}, right=${right}]`, {
        fill: resultState === "found" ? PALETTE.emeraldBg : resultState === "none" ? PALETTE.crimsonBg : PALETTE.brassBg,
        border: resultState === "found" ? PALETTE.emerald : resultState === "none" ? PALETTE.crimson : PALETTE.brass,
        fg: resultState === "found" ? PALETTE.emerald : resultState === "none" ? PALETTE.crimsonBright : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const win = buildWindow(left, right, mid, Math.max(1, upperBound));
    const count = win.values.length;
    const gap = 8;
    const usableW = 816 - (win.hasLeftGap ? 38 : 0) - (win.hasRightGap ? 38 : 0);
    const tileW = Math.min(62, Math.floor((usableW - Math.max(0, count - 1) * gap) / Math.max(1, count)));
    const tileH = 44;
    const totalRowW = count * tileW + Math.max(0, count - 1) * gap;
    const startX = (920 - totalRowW) / 2;
    const tileY = topY + 56;

    if (win.hasLeftGap) {
        svg.appendChild(
            svgEl("text", { x: startX - 18, y: tileY + tileH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "...")
        );
    }
    if (win.hasRightGap) {
        svg.appendChild(
            svgEl("text", { x: startX + totalRowW + 18, y: tileY + tileH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "...")
        );
    }

    win.values.forEach((val, idx) => {
        const tx = startX + idx * (tileW + gap);
        const tcx = tx + tileW / 2;
        const inRange = val >= left && val <= right;
        const isMid = mid !== null && val === mid;
        const isFound = isMid && cmp === "eq";

        let fill = inRange ? PALETTE.indigoBg : PALETTE.cardInner;
        let border = inRange ? PALETTE.borderStrong : PALETTE.border;
        let fg = inRange ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.3;

        if (isFound) {
            svg.appendChild(svgEl("rect", { x: tx - 4, y: tileY - 4, width: tileW + 8, height: tileH + 8, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isMid) {
            const c = cmp === "lt" ? PALETTE.teal : cmp === "gt" ? PALETTE.crimson : PALETTE.brass;
            const bg = cmp === "lt" ? PALETTE.tealBg : cmp === "gt" ? PALETTE.crimsonBg : PALETTE.brassBg;
            const fgC = cmp === "lt" ? PALETTE.tealBright : cmp === "gt" ? PALETTE.crimsonBright : PALETTE.brassBright;
            fill = bg;
            border = c;
            fg = fgC;
            bw = 2.1;
        }

        drawCard(svg, tx, tileY, tileW, tileH, border, bw, fill, 8);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tcx,
                    y: tileY + tileH / 2,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(String(val), tileW - 10, 15, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(val)
            )
        );

        // Top mid badge
        if (isMid) {
            drawPill(svg, tcx, tileY - 14, 48, 17, "mid", {
                fill: isFound ? PALETTE.emeraldBg : PALETTE.brassBg,
                border: isFound ? PALETTE.emerald : PALETTE.brass,
                fg: isFound ? PALETTE.emerald : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
                fontWeight: 700,
            });
        }

        // Bottom left / right tags
        const tags = [];
        if (val === left && left <= right) tags.push("L");
        if (val === right && left <= right) tags.push("R");
        if (tags.length > 0) {
            svg.appendChild(
                svgEl(
                    "text",
                    { x: tcx, y: tileY + tileH + 15, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    tags.join("/")
                )
            );
        }
    });

    // Middle Row: Left Card (Visual Square Geometry) + Right Card (Comparison Logic)
    const midY = 208;
    const midH = 216;
    drawCard(svg, 32, midY, 404, midH);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "GEOMETRIC SQUARE  (mid x mid)")
    );

    const sqBoxSize = 112;
    const sqCx = 160;
    const sqCy = midY + 118;
    const sqColor = cmp === "eq" ? PALETTE.emerald : cmp === "lt" ? PALETTE.teal : cmp === "gt" ? PALETTE.crimson : PALETTE.brass;
    const sqBg = cmp === "eq" ? PALETTE.emeraldBg : cmp === "lt" ? PALETTE.tealBg : cmp === "gt" ? PALETTE.crimsonBg : PALETTE.cardInner;

    if (mid !== null) {
        const ratio = Math.min(1.15, Math.max(0.28, Math.sqrt(squared / Math.max(num, 1))));
        const drawSide = Math.round(sqBoxSize * Math.min(1, ratio));
        const sx = sqCx - drawSide / 2;
        const sy = sqCy - drawSide / 2;

        // Target reference outline (size representing sqrt(num))
        const refSide = sqBoxSize;
        svg.appendChild(
            svgEl("rect", {
                x: sqCx - refSide / 2,
                y: sqCy - refSide / 2,
                width: refSide,
                height: refSide,
                rx: 4,
                fill: "none",
                stroke: PALETTE.borderStrong,
                "stroke-width": 1.3,
                "stroke-dasharray": "4 3",
            })
        );

        // Actual mid x mid square
        svg.appendChild(
            svgEl("rect", {
                x: sx,
                y: sy,
                width: drawSide,
                height: drawSide,
                rx: 4,
                fill: sqBg,
                stroke: sqColor,
                "stroke-width": 2,
            })
        );

        // Unit grid lines when mid <= 10
        if (mid > 1 && mid <= 10) {
            const cell = drawSide / mid;
            for (let k = 1; k < mid; k += 1) {
                svg.appendChild(svgEl("line", { x1: sx + k * cell, y1: sy, x2: sx + k * cell, y2: sy + drawSide, stroke: sqColor, "stroke-width": 0.7, "stroke-opacity": 0.45 }));
                svg.appendChild(svgEl("line", { x1: sx, y1: sy + k * cell, x2: sx + drawSide, y2: sy + k * cell, stroke: sqColor, "stroke-width": 0.7, "stroke-opacity": 0.45 }));
            }
        }

        svg.appendChild(
            svgEl("text", { x: sqCx, y: sqCy + refSide / 2 + 20, fill: sqColor, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${mid} x ${mid} = ${squared}`)
        );
    } else {
        svg.appendChild(
            svgEl("rect", { x: sqCx - 50, y: sqCy - 50, width: 100, height: 100, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-width": 1.3, "stroke-dasharray": "4 3" })
        );
        svg.appendChild(
            svgEl("text", { x: sqCx, y: sqCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "middle", "dominant-baseline": "central" }, "area = ?")
        );
    }

    // Legend & Area readout on right side of geometry card
    const infoX = 252;
    drawCard(svg, infoX, midY + 62, 162, 46, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: infoX + 12, y: midY + 76, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "dominant-baseline": "central" }, "TARGET AREA"));
    svg.appendChild(svgEl("text", { x: infoX + 12, y: midY + 95, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(`num = ${num}`, 138, 13.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, `num = ${num}`));

    drawCard(svg, infoX, midY + 120, 162, 46, sqColor, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: infoX + 12, y: midY + 134, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "font-weight": 700, "dominant-baseline": "central" }, "CANDIDATE AREA"));
    svg.appendChild(svgEl("text", { x: infoX + 12, y: midY + 153, fill: sqColor, "font-family": FONT_MONO, "font-size": fitFontSize(squared !== null ? `${squared}` : "-", 138, 13.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, squared !== null ? String(squared) : "-"));

    // Middle Right Card: Binary Search Step
    const rhsX = 456;
    const rhsW = 432;
    drawCard(svg, rhsX, midY, rhsW, midH, cmp === "eq" ? PALETTE.emerald : PALETTE.border, cmp === "eq" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: rhsX + 20, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BINARY SEARCH DECISION")
    );
    svg.appendChild(
        svgEl("text", { x: rhsX + rhsW - 20, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `step ${iter}`)
    );

    const row1Y = midY + 46;
    const boxW = 122;
    drawCard(svg, rhsX + 20, row1Y, boxW, 38, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, rhsX + 155, row1Y, boxW, 38, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    drawCard(svg, rhsX + 290, row1Y, boxW, 38, mid !== null ? PALETTE.brass : PALETTE.border, 1.2, mid !== null ? PALETTE.brassBg : PALETTE.cardInner, 8);

    svg.appendChild(svgEl("text", { x: rhsX + 81, y: row1Y + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `left = ${left}`));
    svg.appendChild(svgEl("text", { x: rhsX + 216, y: row1Y + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `right = ${right}`));
    svg.appendChild(svgEl("text", { x: rhsX + 351, y: row1Y + 19, fill: mid !== null ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, mid !== null ? `mid = ${mid}` : "mid = -"));

    // Formula box
    drawCard(svg, rhsX + 20, midY + 98, rhsW - 40, 40, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    const expr = mid !== null
        ? `mid = ${left} + (${right} - ${left}) / 2 = ${mid}`
        : "mid = left + (right - left) / 2";
    svg.appendChild(
        svgEl("text", { x: rhsX + rhsW / 2, y: midY + 118, fill: mid !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(expr, rhsW - 60, 12.5, 9.5, true), "text-anchor": "middle", "dominant-baseline": "central" }, expr)
    );

    // Comparison box
    const cmpY = midY + 150;
    const cmpText = cmp === "eq"
        ? `${squared} == ${num}  (MATCH)`
        : cmp === "lt"
          ? `${squared} < ${num}  ->  left = mid + 1`
          : cmp === "gt"
            ? `${squared} > ${num}  ->  right = mid - 1`
            : "Waiting for next midpoint...";
    drawCard(
        svg,
        rhsX + 20,
        cmpY,
        rhsW - 40,
        42,
        cmp === "eq" ? PALETTE.emerald : cmp === "lt" ? PALETTE.teal : cmp === "gt" ? PALETTE.crimson : PALETTE.border,
        1.5,
        cmp === "eq" ? PALETTE.emeraldBg : cmp === "lt" ? PALETTE.tealBg : cmp === "gt" ? PALETTE.crimsonBg : PALETTE.cardInner,
        8
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: rhsX + rhsW / 2,
                y: cmpY + 21,
                fill: cmp === "eq" ? PALETTE.emerald : cmp === "lt" ? PALETTE.tealBright : cmp === "gt" ? PALETTE.crimsonBright : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(cmpText, rhsW - 64, 12.5, 9.5, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            cmpText
        )
    );

    // Bottom Card: RETURN
    const retY = 438;
    const retCy = retY + 32;
    const retOutline = resultState === "found" ? PALETTE.emerald : resultState === "none" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 64, retOutline, resultState !== "pending" ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `isPerfectSquare(${num})`));

    if (resultState === "found") {
        drawPill(svg, 416, retCy, 132, 36, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 16.5, fontWeight: 700, icon: "check", iconScale: 0.94 });
    } else if (resultState === "none") {
        drawPill(svg, 416, retCy, 132, 36, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 16.5, fontWeight: 700, icon: "cross", iconScale: 0.9 });
    } else {
        drawPill(svg, 416, retCy, 132, 34, "pending", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700 });
    }

    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 350, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, actionText)
    );

    if (cmp === "lt" || cmp === "gt") {
        drawVectorIcon(svg, rhsX + rhsW - 36, cmpY + 21, cmp === "lt" ? "right" : "left", cmp === "lt" ? PALETTE.tealBright : PALETTE.crimsonBright, 0.85);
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
                    host.appendChild(renderPerfectSquareSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 367,
    title: "367. Valid Perfect Square — Binary Search",
    subtitle:
        "Searches `[1, num / 2]` for `mid` with `mid * mid == num` in $O(\\log num)$ time and $O(1)$ space.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (16)", input: { num: 16 } },
        { name: "Example 2 (14)", input: { num: 14 } },
        { name: "Perfect Square (49)", input: { num: 49 } },
        { name: "Base Case (1)", input: { num: 1 } },
    ],
    fields: [
        { key: "num", label: "num (positive integer)", type: "number", min: 1, max: 1000000000, placeholder: "16" },
    ],
    code: [
        "bool isPerfectSquare(int num) {",
        "    if (num == 1) return true;",
        "",
        "    int left = 1, right = num / 2;",
        "    while (left <= right) {",
        "        int mid = left + (right - left) / 2;",
        "        unsigned long long squared = static_cast<unsigned long long>(mid) * mid;",
        "",
        "        if (squared < num) left = mid + 1;",
        "        else if (num < squared) right = mid - 1;",
        "        else return true;",
        "    }",
        "    return false;",
        "}",
    ],
    randomInput() {
        if (Math.random() < 0.5) {
            const r = 1 + Math.floor(Math.random() * 25);
            return { num: r * r };
        }
        return { num: 2 + Math.floor(Math.random() * 400) };
    },
    trace(input) {
        const num = Number(input?.num);
        if (!Number.isInteger(num) || num < 1) {
            throw new Error("num must be a positive integer.");
        }

        const steps = [];
        if (num === 1) {
            steps.push(
                makeStep(
                    "Base case: num == 1 -> return true",
                    "1 = 1 * 1 is a perfect square.",
                    {
                        num, upperBound: 1, left: 1, right: 1, mid: 1, squared: 1, cmp: "eq",
                        badgeText: "PERFECT SQUARE", badgeTone: "emerald", badgeIcon: "check",
                        actionText: "num == 1 -> return true", actionColor: PALETTE.emerald,
                        resultState: "found", iter: 0,
                    }
                )
            );
            Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
            return steps;
        }

        const upperBound = Math.floor(num / 2);
        let left = 1;
        let right = upperBound;

        steps.push(
            makeStep(
                `Initialize search range [${left}, ${right}]`,
                `For num >= 2, any integer square root lies in [1, floor(num / 2)] = [1, ${upperBound}].`,
                {
                    num, upperBound, left, right, mid: null, squared: null, cmp: "idle",
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    actionText: `O(log ${num}) time  |  O(1) space`, actionColor: PALETTE.textSubtle,
                    resultState: "pending", iter: 0,
                }
            )
        );

        let iter = 0;
        while (left <= right && iter < 170) {
            iter += 1;
            const mid = left + Math.floor((right - left) / 2);
            const squared = mid * mid;

            if (squared === num) {
                steps.push(
                    makeStep(
                        `Match: ${mid}^2 = ${squared} == ${num}`,
                        `Found exact integer square root mid = ${mid}; return true.`,
                        {
                            num, upperBound, left, right, mid, squared, cmp: "eq",
                            badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
                            actionText: `${mid} * ${mid} = ${num} -> return true`, actionColor: PALETTE.emerald,
                            resultState: "found", iter,
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
                return steps;
            }

            if (squared < num) {
                steps.push(
                    makeStep(
                        `mid = ${mid}: ${squared} < ${num} (move left)`,
                        `squared (${squared}) is too small, so discard [left..mid] and set left = ${mid + 1}.`,
                        {
                            num, upperBound, left, right, mid, squared, cmp: "lt",
                            badgeText: "TOO SMALL", badgeTone: "teal", badgeIcon: "right",
                            actionText: `Next: left = ${mid + 1}, right = ${right}`, actionColor: PALETTE.tealBright,
                            resultState: "pending", iter,
                        }
                    )
                );
                left = mid + 1;
            } else {
                steps.push(
                    makeStep(
                        `mid = ${mid}: ${squared} > ${num} (move right)`,
                        `squared (${squared}) is too large, so discard [mid..right] and set right = ${mid - 1}.`,
                        {
                            num, upperBound, left, right, mid, squared, cmp: "gt",
                            badgeText: "TOO LARGE", badgeTone: "crimson", badgeIcon: "left",
                            actionText: `Next: left = ${left}, right = ${mid - 1}`, actionColor: PALETTE.crimsonBright,
                            resultState: "pending", iter,
                        }
                    )
                );
                right = mid - 1;
            }
        }

        steps.push(
            makeStep(
                `Search exhausted (left = ${left} > right = ${right}): return false`,
                `No integer squares to ${num}.`,
                {
                    num, upperBound, left, right, mid: null, squared: null, cmp: "idle",
                    badgeText: "NOT SQUARE", badgeTone: "crimson", badgeIcon: "cross",
                    actionText: `Interval empty -> return false`, actionColor: PALETTE.crimsonBright,
                    resultState: "none", iter,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
        return steps;
    },
};
