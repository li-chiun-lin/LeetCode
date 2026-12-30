/**
 * Interactive obsidian atelier SVG visualization for LeetCode #162:
 * Find Peak Element.
 * Grounded strictly in `0/162. Find Peak Element.md`:
 *   - int left = 0, right = nums.size() - 1, mid = 0;
 *   - while (left < right) { mid = left + (right - left) / 2; if (nums[mid] < nums[mid + 1]) left = mid + 1; else right = mid; }
 *   - return left;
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
                    host.appendChild(renderPeakSvg(snap));
                },
            },
        ],
    };
}

function renderPeakSvg(snap) {
    const { nums, left, right, mid, branch, done } = snap;
    const n = nums.length;
    const width = 920;
    const chartY = 60;
    const chartH = 264;
    const midY = chartY + chartH + 14;
    const midH = 154;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Find Peak Element: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "162. Find Peak Element",
        subtitle: `|  n = ${n}  |  Binary search on slope`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Elevation / Mountain Profile
    drawCard(svg, 32, chartY, 856, chartH);
    svg.appendChild(svgEl("text", { x: 52, y: chartY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ELEVATION PROFILE"));
    svg.appendChild(svgEl("text", { x: 868, y: chartY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, "sentinels: nums[-1] = nums[n] = -inf"));

    const plotX = 92;
    const plotW = 736;
    const baseY = chartY + chartH - 54;
    const topPlotY = chartY + 66;
    const maxBarH = baseY - topPlotY;

    const minVal = Math.min(...nums);
    const maxVal = Math.max(...nums);
    const span = Math.max(1, maxVal - minVal);
    const barHOf = (v) => (maxVal === minVal ? Math.round(maxBarH * 0.56) : Math.round(24 + ((v - minVal) / span) * (maxBarH - 28)));

    const stepW = plotW / Math.max(1, n);
    const barW = Math.max(18, Math.min(64, stepW - 14));
    const centers = nums.map((v, i) => {
        const cx = plotX + stepW * i + stepW / 2;
        const h = barHOf(v);
        return { cx, y: baseY - h, h, v, i };
    });

    // Active window backdrop [left, right]
    const winX0 = centers[left].cx - barW / 2 - 8;
    const winX1 = centers[right].cx + barW / 2 + 8;
    svg.appendChild(
        svgEl("rect", {
            x: winX0,
            y: chartY + 42,
            width: Math.max(20, winX1 - winX0),
            height: baseY - (chartY + 42) + 4,
            rx: 10,
            fill: done ? PALETTE.emeraldBg : PALETTE.indigoBg,
            stroke: done ? PALETTE.emerald : PALETTE.indigo,
            "stroke-width": 1.2,
            "stroke-dasharray": done ? null : "5 4",
            opacity: 0.45,
        })
    );

    // Subtle baseline and -inf sentinels
    svg.appendChild(svgEl("line", { x1: 54, y1: baseY, x2: 866, y2: baseY, stroke: PALETTE.borderStrong, "stroke-width": 1.3 }));
    svg.appendChild(svgEl("text", { x: 70, y: baseY - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "-inf"));
    svg.appendChild(svgEl("text", { x: 850, y: baseY - 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "-inf"));

    // Ridge polyline connecting tops
    const ridgePts = centers.map((c) => `${c.cx},${c.y}`).join(" ");
    svg.appendChild(svgEl("polyline", { points: ridgePts, fill: "none", stroke: PALETTE.borderStrong, "stroke-width": 1.8, "stroke-linejoin": "round", opacity: 0.7 }));

    // Draw bars
    centers.forEach((c) => {
        const inWin = c.i >= left && c.i <= right;
        const isPeak = done && c.i === left;
        const isMid = !done && mid !== null && c.i === mid;
        const isMidNext = !done && mid !== null && c.i === mid + 1;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textMuted;
        let bw = 1.3;

        if (isPeak) {
            svg.appendChild(svgEl("rect", { x: c.cx - barW / 2 - 4, y: c.y - 4, width: barW + 8, height: c.h + 6, rx: 8, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.4;
        } else if (isMid) {
            fill = branch === "right" ? PALETTE.tealBg : PALETTE.brassBg;
            border = branch === "right" ? PALETTE.tealBright : PALETTE.brassBright;
            fg = border;
            bw = 2.2;
        } else if (isMidNext) {
            fill = branch === "right" ? PALETTE.emeraldBg : PALETTE.crimsonBg;
            border = branch === "right" ? PALETTE.emerald : PALETTE.crimson;
            fg = branch === "right" ? PALETTE.emerald : PALETTE.crimsonBright;
            bw = 2.0;
        } else if (inWin) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.text;
            bw = 1.5;
        } else {
            fill = PALETTE.cardInner;
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            bw = 1.0;
        }

        svg.appendChild(svgEl("rect", { x: c.cx - barW / 2, y: c.y, width: barW, height: c.h, rx: 6, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(c.v);
        svg.appendChild(
            svgEl("text", { x: c.cx, y: c.y - 11, fill: isPeak ? PALETTE.emerald : inWin ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(valStr, barW + 10, 12.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, valStr)
        );
        svg.appendChild(
            svgEl("text", { x: c.cx, y: baseY + 15, fill: inWin ? PALETTE.textMuted : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(c.i))
        );
    });

    // Slope comparison arrow between mid and mid + 1
    if (!done && mid !== null && mid + 1 < n) {
        const a = centers[mid];
        const b = centers[mid + 1];
        const rising = nums[mid] < nums[mid + 1];
        const col = rising ? PALETTE.emerald : PALETTE.brassBright;
        const ay0 = Math.max(chartY + 50, a.y - 26);
        const by0 = Math.max(chartY + 50, b.y - 26);
        drawArrowSegment(svg, [a.cx, ay0], [b.cx, by0], col, { width: 2.5, headLen: 8, headHalfW: 4.5 });
        const mx = (a.cx + b.cx) / 2;
        const my = Math.min(ay0, by0) - 16;
        drawPill(svg, mx, Math.max(chartY + 40, my), 84, 18, rising ? "< (go right)" : ">= (keep left)", {
            fill: rising ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: col,
            fg: col,
            fontFamily: FONT_MONO,
            fontSize: 9.2,
        });
    }

    // Group pointer labels cleanly below indices
    const labelsByIdx = new Map();
    const pushLabel = (idx, txt) => {
        if (idx === null || idx < 0 || idx >= n) return;
        const arr = labelsByIdx.get(idx) ?? [];
        arr.push(txt);
        labelsByIdx.set(idx, arr);
    };
    pushLabel(left, "L");
    pushLabel(right, "R");
    if (!done && mid !== null) pushLabel(mid, "M");

    for (const [idx, tags] of labelsByIdx.entries()) {
        const c = centers[idx];
        const txt = tags.join("=");
        const pillTone = done ? { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald } : tags.includes("M") ? { fill: PALETTE.brassBg, border: PALETTE.brassBright, fg: PALETTE.brassBright } : { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo };
        const pw = Math.max(30, Math.ceil(estTextWidth(txt, 10, true) + 16));
        drawPill(svg, c.cx, baseY + 36, pw, 18, txt, { ...pillTone, fontFamily: FONT_MONO, fontSize: 10 });
    }

    // Middle Left Card: Slope Check
    drawCard(svg, 32, midY, 444, midH, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SLOPE COMPARISON"));

    drawCard(svg, 50, midY + 38, 408, 36, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    const midFormula = !done && mid !== null ? `mid = ${left} + (${right} - ${left}) / 2 = ${mid}` : done ? `loop ended: left == right == ${left}` : "mid = left + (right - left) / 2";
    svg.appendChild(svgEl("text", { x: 254, y: midY + 56, fill: done ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(midFormula, 386, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, midFormula));

    const cmpBorder = branch === "right" ? PALETTE.emerald : branch === "left" ? PALETTE.brass : PALETTE.border;
    const cmpFill = branch === "right" ? PALETTE.emeraldBg : branch === "left" ? PALETTE.brassBg : PALETTE.cardInner;
    drawCard(svg, 50, midY + 84, 408, 38, cmpBorder, 1.5, cmpFill, 8);
    const cmpText = !done && mid !== null ? `nums[${mid}] (${nums[mid]}) ${nums[mid] < nums[mid + 1] ? "<" : ">="} nums[${mid + 1}] (${nums[mid + 1]})` : done ? `nums[${left}] = ${nums[left]} is a local peak` : "compare nums[mid] < nums[mid + 1]";
    svg.appendChild(svgEl("text", { x: 254, y: midY + 103, fill: branch === "right" || done ? PALETTE.emerald : branch === "left" ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(cmpText, 386, 12.5, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, cmpText));

    svg.appendChild(svgEl("text", { x: 52, y: midY + 137, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 404, 11, 8.8, true), "dominant-baseline": "central" }, snap.actionText));

    // Middle Right Card: Window Metrics
    drawCard(svg, 494, midY, 394, midH);
    svg.appendChild(svgEl("text", { x: 514, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SEARCH BOUNDS"));

    const stats = [
        ["left", String(left), PALETTE.indigo],
        ["right", String(right), PALETTE.indigo],
        ["mid", mid === null ? "-" : String(mid), PALETTE.brassBright],
        ["width", String(right - left + 1), PALETTE.tealBright],
    ];
    stats.forEach(([k, v, col], idx) => {
        const bx = 514 + idx * 91;
        drawCard(svg, bx, midY + 42, 83, 58, PALETTE.borderStrong, 1.1, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: bx + 41.5, y: midY + 58, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, k));
        svg.appendChild(svgEl("text", { x: bx + 41.5, y: midY + 80, fill: col, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, v));
    });

    svg.appendChild(svgEl("text", { x: 514, y: midY + 124, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "Invariant: at least one peak always lies inside [left, right]."));
    svg.appendChild(svgEl("text", { x: 514, y: midY + 140, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, `iterations: ${snap.iter}  |  O(log n) time  |  O(1) space`));

    // Bottom Return Card
    const retCy = retY + 33;
    drawCard(svg, 32, retY, 856, 66, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "findPeakElement(nums)"));

    const pillTxt = done ? `index ${left}` : "pending";
    drawPill(svg, 418, retCy, 146, 36, pillTxt, {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        icon: done ? "check" : null,
        fontFamily: FONT_MONO,
        fontSize: 15,
        strokeWidth: 1.6,
    });
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "end", "dominant-baseline": "central" }, done ? `nums[${left}] = ${nums[left]}` : `window: [${left}, ${right}]`));

    return svg;
}

export default {
    id: 162,
    title: "162. Find Peak Element — Binary Search",
    subtitle: "Compares `nums[mid]` with `nums[mid + 1]` and climbs the rising slope in $O(\\log n)$ time.",
    stageOnly: true,
    presets: [
        { name: "Example 2", input: { nums: [1, 2, 1, 3, 5, 6, 4] } },
        { name: "Example 1", input: { nums: [1, 2, 3, 1] } },
        { name: "Strictly Rising", input: { nums: [1, 3, 5, 7, 9, 11] } },
        { name: "Single Element", input: { nums: [42] } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 2, 1, 3, 5, 6, 4" },
    ],
    code: [
        "int left = 0;",
        "int right = static_cast<int>(nums.size()) - 1;",
        "int mid = 0;",
        "",
        "while (left < right) {",
        "    mid = left + (right - left) / 2;",
        "",
        "    if (nums[mid] < nums[mid + 1])",
        "        left = mid + 1;",
        "    else",
        "        right = mid;",
        "}",
        "",
        "return left;",
    ],
    randomInput() {
        const len = randInt(4, 12);
        const nums = [];
        for (let i = 0; i < len; i += 1) {
            let v = randInt(1, 25);
            if (i > 0 && v === nums[i - 1]) v += 1;
            nums.push(v);
        }
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 20) {
            throw new Error("Please enter at most 20 elements in nums.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const steps = [];
        let left = 0;
        let right = nums.length - 1;
        let mid = 0;
        let iter = 0;

        steps.push(
            makeStep(
                `Initialize bounds: left = 0, right = ${right}`,
                "Start with the entire array as the candidate peak interval `[left, right]`.",
                {
                    nums, left, right, mid: null, branch: "idle", done: false, iter: 0,
                    badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                    actionText: `while (left < right) -> ${left < right ? "enter loop" : "skip loop"}`,
                    actionColor: PALETTE.textMuted,
                }
            )
        );

        while (left < right && iter < 60) {
            iter += 1;
            mid = left + Math.floor((right - left) / 2);
            const rising = nums[mid] < nums[mid + 1];

            steps.push(
                makeStep(
                    `mid = ${mid}: compare ${nums[mid]} ${rising ? "<" : ">="} ${nums[mid + 1]}`,
                    rising
                        ? `Slope rises from index ${mid} to ${mid + 1}, so a peak lies in [${mid + 1}, ${right}].`
                        : `Slope does not rise after index ${mid}, so keep mid inside [${left}, ${mid}].`,
                    {
                        nums, left, right, mid, branch: rising ? "right" : "left", done: false, iter,
                        badgeText: rising ? "GO RIGHT" : "KEEP LEFT",
                        badgeTone: rising ? "emerald" : "brass",
                        badgeIcon: rising ? "right" : "left",
                        actionText: rising ? `left = mid + 1 = ${mid + 1}` : `right = mid = ${mid}`,
                        actionColor: rising ? PALETTE.emerald : PALETTE.brassBright,
                    }
                )
            );

            if (rising) {
                left = mid + 1;
            } else {
                right = mid;
            }
        }

        steps.push(
            makeStep(
                `Peak found: return ${left} (value ${nums[left]})`,
                `Search interval collapsed to left == right == ${left}; return left.`,
                {
                    nums, left, right, mid: left, branch: "done", done: true, iter,
                    badgeText: "PEAK FOUND", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `return left -> ${left} (nums[${left}] = ${nums[left]})`,
                    actionColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps.at(-1), { result: left, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
