/**
 * Interactive atelier SVG visualization for LeetCode #153: Find Minimum in Rotated Sorted Array.
 * Grounded strictly in `0/153. Find Minimum in Rotated Sorted Array.md`:
 *   - int left = 0, right = nums.size() - 1, mid = 0;
 *   - while (left < right) {
 *       mid = left + (right - left) / 2;
 *       if (nums[mid] < nums[right]) right = mid;
 *       else left = mid + 1;
 *     }
 *   - return nums[left];
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function isRotatedUniqueSorted(nums) {
    if (new Set(nums).size !== nums.length) return false;
    let drops = 0;
    for (let i = 0; i < nums.length; i += 1) {
        if (nums[i] > nums[(i + 1) % nums.length]) drops += 1;
    }
    return drops <= 1;
}

function renderRotatedMinSvg(snap) {
    const { nums, left, right, mid, branch, done } = snap;
    const n = nums.length;
    const chartY = 58;
    const chartH = 282;
    const decY = chartY + chartH + 14;
    const decH = 104;
    const retY = decY + decH + 14;
    const retH = 66;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Find Minimum in Rotated Sorted Array: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "153. Min in Rotated Array",
        subtitle: "|  Binary search comparing nums[mid] vs nums[right]",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Elevation Bars + Array Tiles
    drawCard(svg, 32, chartY, 856, chartH);
    svg.appendChild(svgEl("text", { x: 52, y: chartY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    svg.appendChild(svgEl("text", { x: 100, y: chartY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n}, unique rotated ascending)`));
    drawPill(svg, 788, chartY + 20, 160, 22, `window [${left}..${right}]`, {
        fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 10.8, fontWeight: 700,
    });

    const gap = n <= 8 ? 14 : n <= 12 ? 9 : 5;
    const barW = Math.min(72, Math.floor((796 - (n - 1) * gap) / n));
    const totalW = n * barW + (n - 1) * gap;
    const startX = (920 - totalW) / 2;

    const minV = Math.min(...nums);
    const maxV = Math.max(...nums);
    const spanV = Math.max(1, maxV - minV);
    const baseLineY = chartY + 194;
    const maxBarH = 110;
    const minBarH = 22;

    const bars = nums.map((val, idx) => {
        const h = minBarH + ((val - minV) / spanV) * (maxBarH - minBarH);
        const x = startX + idx * (barW + gap);
        const y = baseLineY - h;
        return { idx, val, x, y, w: barW, h, cx: x + barW / 2 };
    });

    // Subtle baseline
    svg.appendChild(svgEl("line", { x1: 52, y1: baseLineY, x2: 868, y2: baseLineY, stroke: PALETTE.border, "stroke-width": 1.2 }));

    // Active range bracket background
    const lx = bars[left].x - 6;
    const rx = bars[right].x + bars[right].w + 6;
    svg.appendChild(svgEl("rect", {
        x: lx, y: chartY + 42, width: rx - lx, height: 196, rx: 10,
        fill: done ? PALETTE.emeraldGlow : PALETTE.indigoBg,
        "fill-opacity": done ? "0.2" : "0.22",
        stroke: done ? PALETTE.emerald : PALETTE.indigo,
        "stroke-width": 1.2,
        "stroke-dasharray": done ? null : "5 4",
    }));

    for (const b of bars) {
        const inRange = b.idx >= left && b.idx <= right;
        const isMid = mid === b.idx && !done;
        const isRight = right === b.idx && !done;
        const isFound = done && b.idx === left;

        let fill = inRange ? PALETTE.cardInner : PALETTE.bg;
        let stroke = inRange ? PALETTE.borderStrong : PALETTE.border;
        let fg = inRange ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.3;

        if (isFound) {
            fill = PALETTE.emeraldBg;
            stroke = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.3;
        } else if (isMid) {
            fill = PALETTE.brassBg;
            stroke = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (isRight) {
            fill = PALETTE.indigoBg;
            stroke = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 2.0;
        }

        // Vertical elevation bar
        svg.appendChild(svgEl("rect", {
            x: b.x, y: b.y, width: b.w, height: b.h, rx: 6,
            fill, stroke, "stroke-width": bw, opacity: inRange || isFound ? "1" : "0.4",
        }));

        // Value label inside tile below baseline
        const tileY = baseLineY + 10;
        svg.appendChild(svgEl("rect", {
            x: b.x, y: tileY, width: b.w, height: 28, rx: 6,
            fill, stroke, "stroke-width": bw, opacity: inRange || isFound ? "1" : "0.45",
        }));
        svg.appendChild(svgEl("text", {
            x: b.cx, y: tileY + 14, fill: fg, "font-family": FONT_MONO,
            "font-size": fitFontSize(String(b.val), b.w - 8, n <= 9 ? 13 : 10.5, 8.5, true),
            "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
        }, String(b.val)));

        // Index label
        svg.appendChild(svgEl("text", {
            x: b.cx, y: tileY + 42, fill: inRange || isFound ? PALETTE.textMuted : PALETTE.textSubtle,
            "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central",
        }, String(b.idx)));
    }

    // Pointer pills below indices (stacked cleanly if overlapping)
    const ptrSlots = new Map();
    const pushPtr = (idx, label, fill, border, fg) => {
        if (idx === null || idx === undefined) return;
        const arr = ptrSlots.get(idx) || [];
        arr.push({ label, fill, border, fg });
        ptrSlots.set(idx, arr);
    };
    if (done) {
        pushPtr(left, "min", PALETTE.emeraldBg, PALETTE.emerald, PALETTE.emerald);
    } else {
        pushPtr(left, "L", PALETTE.tealBg, PALETTE.teal, PALETTE.tealBright);
        pushPtr(mid, "M", PALETTE.brassBg, PALETTE.brass, PALETTE.brassBright);
        pushPtr(right, "R", PALETTE.indigoBg, PALETTE.indigo, PALETTE.indigo);
    }
    for (const [idx, list] of ptrSlots.entries()) {
        const b = bars[idx];
        const joined = list.map((p) => p.label).join(",");
        const top = list[0];
        drawPill(svg, b.cx, baseLineY + 66, Math.max(28, joined.length * 10 + 14), 17, joined, {
            fill: top.fill, border: top.border, fg: top.fg, fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700,
        });
    }

    // Top-layer comparison arc from mid to right
    if (!done && mid !== null && mid !== right) {
        const bm = bars[mid];
        const br = bars[right];
        const p0 = [bm.cx, bm.y - 4];
        const p2 = [br.cx, br.y - 4];
        const apexY = Math.max(chartY + 50, Math.min(p0[1], p2[1]) - 34);
        const p1 = [(p0[0] + p2[0]) / 2, apexY];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arcColor = branch === "right_sorted" ? PALETTE.indigo : PALETTE.brass;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.3, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, arcColor, 8.5, 4.4);
        const midPt = quadBezierPoint(p0, p1, p2, 0.5);
        const cmpLbl = branch === "right_sorted" ? `${nums[mid]} < ${nums[right]}` : `${nums[mid]} > ${nums[right]}`;
        drawPill(svg, midPt[0], midPt[1] - 2, Math.max(82, estTextWidth(cmpLbl, 10.5, true) + 20), 21, cmpLbl, {
            fill: branch === "right_sorted" ? PALETTE.indigoBg : PALETTE.brassBg,
            border: arcColor, fg: branch === "right_sorted" ? PALETTE.indigo : PALETTE.brassBright,
            fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
        });
    }

    // Middle Card: Branch Decision
    drawCard(svg, 32, decY, 856, decH, branch === "right_sorted" ? PALETTE.indigo : branch === "drop_right" ? PALETTE.brass : done ? PALETTE.emerald : PALETTE.border, 1.5);
    svg.appendChild(svgEl("text", { x: 52, y: decY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BINARY SEARCH DECISION"));
    svg.appendChild(svgEl("text", { x: 868, y: decY + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, `step ${snap.iter}`));

    drawCard(svg, 52, decY + 38, 396, 48, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 250, y: decY + 62, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.exprText, 372, 13, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.exprText));

    drawCard(svg, 468, decY + 38, 400, 48, branch === "right_sorted" ? PALETTE.indigo : branch === "drop_right" ? PALETTE.brass : done ? PALETTE.emerald : PALETTE.border, 1.3, branch === "right_sorted" ? PALETTE.indigoBg : branch === "drop_right" ? PALETTE.brassBg : done ? PALETTE.emeraldBg : PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 668, y: decY + 62, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 376, 12.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.actionText));

    // Bottom Card: Return nums[left]
    const retCy = retY + retH / 2;
    drawCard(svg, 32, retY, 856, retH, done ? PALETTE.emerald : PALETTE.border, done ? 1.9 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, `nums[left] (left = ${left})`));

    const retVal = done ? String(nums[left]) : "?";
    drawPill(svg, 390, retCy, Math.max(96, estTextWidth(retVal, 18, true) + 42), 36, retVal, {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: done ? "check" : null,
    });

    svg.appendChild(svgEl("text", {
        x: 868, y: retCy,
        fill: done ? PALETTE.emerald : PALETTE.textSubtle,
        "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central",
    }, done ? `Converged in ${snap.iter} comparison(s)  |  O(log n)` : `search size = ${right - left + 1}  |  O(log n) time`));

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
                    host.appendChild(renderRotatedMinSvg(snap));
                },
            },
        ],
    };
}

function randomInput() {
    const n = 5 + Math.floor(Math.random() * 5);
    const base = new Set();
    while (base.size < n) base.add(Math.floor(Math.random() * 25) - 5);
    const sorted = [...base].sort((a, b) => a - b);
    const k = Math.floor(Math.random() * n);
    return { nums: [...sorted.slice(k), ...sorted.slice(0, k)] };
}

export default {
    id: 153,
    title: "153. Find Minimum in Rotated Sorted Array",
    subtitle: "Compares `nums[mid]` with `nums[right]` to halve the search range in $O(\\log n)$ time.",
    stageOnly: true,
    presets: [
        { name: "Rotated Pivot", input: { nums: [4, 5, 6, 7, 0, 1, 2] } },
        { name: "Late Drop", input: { nums: [3, 4, 5, 1, 2] } },
        { name: "Already Sorted", input: { nums: [11, 13, 15, 17] } },
        { name: "Two Elements", input: { nums: [2, 1] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (unique rotated sorted integers)",
            type: "array",
            placeholder: "4, 5, 6, 7, 0, 1, 2",
        },
    ],
    code: [
        "int left = 0;",
        "int right = nums.size() - 1;",
        "int mid = 0;",
        "",
        "while (left < right) {",
        "    mid = left + (right - left) / 2;",
        "    if (nums[mid] < nums[right])",
        "        right = mid;",
        "    else",
        "        left = mid + 1;",
        "}",
        "return nums[left];",
    ],
    randomInput,
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 16) {
            throw new Error("Please enter at most 16 elements for clear visualization.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (!isRotatedUniqueSorted(nums)) {
            throw new Error("nums must be a rotation of a strictly ascending array of unique integers.");
        }

        let left = 0;
        let right = nums.length - 1;
        let iter = 0;
        const steps = [];

        steps.push(makeStep("Initialize left and right", `Search range is [0..${right}].`, {
            nums, left, right, mid: null, branch: "init", done: false, iter: 0,
            badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
            exprText: `left = 0, right = ${right}`,
            actionText: "while (left < right)", actionColor: PALETTE.textMuted,
        }));

        while (left < right) {
            iter += 1;
            const mid = left + Math.floor((right - left) / 2);
            const rightSorted = nums[mid] < nums[right];

            steps.push(makeStep(
                `Compare nums[${mid}]=${nums[mid]} vs nums[${right}]=${nums[right]}`,
                rightSorted
                    ? `Right half [${mid}..${right}] is sorted; minimum is at mid or left of mid -> right = ${mid}.`
                    : `Drop lies strictly to the right of mid -> left = ${mid + 1}.`,
                {
                    nums, left, right, mid,
                    branch: rightSorted ? "right_sorted" : "drop_right",
                    done: false, iter,
                    badgeText: rightSorted ? "GO LEFT" : "GO RIGHT",
                    badgeTone: rightSorted ? "indigo" : "brass",
                    badgeIcon: rightSorted ? "left" : "right",
                    exprText: `mid=${mid}: nums[${mid}]=${nums[mid]} ${rightSorted ? "<" : ">"} nums[${right}]=${nums[right]}`,
                    actionText: rightSorted ? `right = mid (${mid})` : `left = mid + 1 (${mid + 1})`,
                    actionColor: rightSorted ? PALETTE.indigo : PALETTE.brassBright,
                }
            ));

            if (rightSorted) right = mid;
            else left = mid + 1;
        }

        steps.push(makeStep(`Converged: return nums[${left}] = ${nums[left]}`, `left == right == ${left}; minimum element found.`, {
            nums, left, right, mid: left, branch: "done", done: true, iter,
            badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            exprText: `left == right == ${left}`,
            actionText: `return nums[${left}] -> ${nums[left]}`, actionColor: PALETTE.emerald,
        }));

        Object.assign(steps.at(-1), { result: nums[left], computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
