/**
 * Interactive obsidian atelier SVG visualization for LeetCode #327: Count of Range Sum.
 * Grounded strictly in both C++ approaches inside `0/327. Count of Range Sum.md`:
 *   - Approach 1: Divide & Conquer with sorted rightSums + lowerBoundIndex binary search
 *   - Approach 2: Merge Sort on prefix sums with sliding window [winStart, winEnd)
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function tileRow(n, y0, maxWidth = 812) {
    const gap = n <= 6 ? 16 : n <= 9 ? 9 : 6;
    const tileW = Math.min(86, Math.floor((maxWidth - (n - 1) * gap) / n));
    const tileH = n <= 8 ? 50 : 42;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (920 - totalW) / 2;
    return Array.from({ length: n }, (_, idx) => {
        const x = startX + idx * (tileW + gap);
        return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
    });
}

function lowerBound(arr, target) {
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (arr[mid] < target) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

function renderDncSvg(snap) {
    const { nums, lower, upper, left, right, mid, activeI, runningSum, rightSums, loIdx, hiIdx, crossCount, totalCount, badgeText, badgeTone, badgeIcon, actionText, actionColor, isDone } = snap;
    const n = nums.length;

    const topY = 60;
    const topH = 148;
    const topTiles = tileRow(n, topY + 56);

    const midY = 224;
    const midH = 166;

    const footY = 406;
    const footH = 74;
    const totalH = footY + footH + 22;

    const svg = createAtelierCanvas(920, totalH, `Count of Range Sum D&C: ${badgeText}`);
    drawAtelierHeader(svg, {
        title: "327. Count of Range Sum",
        subtitle: `|  range [${lower}, ${upper}]  |  D&C + binary search`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top Card: nums with [left..mid] and [mid+1..right]
    drawCard(svg, 32, topY, 856, topH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums[]"));
    const rangeTxt = `[${lower}, ${upper}]`;
    drawPill(svg, 868 - 70, topY + 20, 128, 22, `target ${rangeTxt}`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600,
    });

    for (let idx = 0; idx < n; idx += 1) {
        const t = topTiles[idx];
        const inLeft = left !== null && mid !== null && idx >= left && idx <= mid;
        const inRight = mid !== null && right !== null && idx >= mid + 1 && idx <= right;
        const isActive = activeI === idx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isDone) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (isActive) {
            fill = PALETTE.brassBg;
            border = PALETTE.brassBright;
            fg = PALETTE.brassBright;
            bw = 2.1;
        } else if (inLeft) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.text;
        } else if (inRight) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(nums[idx]), t.w - 10, 17, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nums[idx]))
        );
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.y + t.h + 15, fill: isActive ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${idx}]`)
        );
    }

    if (left !== null && right !== null && mid !== null && !isDone) {
        const subLbl = `left=[${left}..${mid}]   right=[${mid + 1}..${right}]`;
        svg.appendChild(svgEl("text", { x: 460, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, subLbl));
    }

    // Middle Card: sorted rightSums and binary search interval
    drawCard(svg, 32, midY, 856, midH, PALETTE.border, 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "sorted rightSums[]"));

    if (runningSum !== null) {
        const needLo = lower - runningSum;
        const needHi = upper - runningSum;
        const needLbl = `need rightSum in [${needLo}, ${needHi}]`;
        const nw = Math.max(190, Math.ceil(estTextWidth(needLbl, 11, true) + 24));
        drawPill(svg, 868 - nw / 2, midY + 20, nw, 24, needLbl, {
            fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 600,
        });
    }

    if (rightSums && rightSums.length > 0) {
        const rTiles = tileRow(rightSums.length, midY + 56, 780);
        for (let idx = 0; idx < rightSums.length; idx += 1) {
            const t = rTiles[idx];
            const inMatch = loIdx !== null && hiIdx !== null && idx >= loIdx && idx < hiIdx;
            const fill = inMatch ? PALETTE.emeraldBg : PALETTE.cardInner;
            const border = inMatch ? PALETTE.emerald : PALETTE.borderStrong;
            const fg = inMatch ? PALETTE.emerald : PALETTE.textMuted;
            if (inMatch) {
                svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3 }));
            }
            svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 9, fill, stroke: border, "stroke-width": inMatch ? 2 : 1.3 }));
            svg.appendChild(
                svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(rightSums[idx]), t.w - 10, 16, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(rightSums[idx]))
            );
            svg.appendChild(
                svgEl("text", { x: t.cx, y: t.y + t.h + 16, fill: inMatch ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, inMatch ? "MATCH" : `idx ${idx}`)
            );
        }
        const summary = loIdx !== null && hiIdx !== null ? `lowerBound indices: [${loIdx}, ${hiIdx})  ->  +${hiIdx - loIdx} crossing sums` : `Sorted ${rightSums.length} right prefix sums`;
        svg.appendChild(svgEl("text", { x: 460, y: midY + 146, fill: loIdx !== null && hiIdx > loIdx ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, summary));
    } else {
        svg.appendChild(svgEl("text", { x: 460, y: midY + 96, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, isDone ? `All recursive calls returned — total valid range sums = ${totalCount}` : "Base case or waiting for next recursive split"));
    }

    // Footer card
    drawCard(svg, 32, footY, 856, footH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: footY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CROSSING SUMS & TOTAL"));
    svg.appendChild(svgEl("text", { x: 52, y: footY + 49, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 580, 12, 9.2, true), "dominant-baseline": "central" }, actionText));

    const totLbl = `count = ${totalCount}`;
    drawPill(svg, 868 - 76, footY + footH / 2, 138, 30, totLbl, {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.brass,
        fg: isDone ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
        icon: isDone ? "check" : null,
    });
    if (crossCount > 0 && !isDone) {
        svg.appendChild(svgEl("text", { x: 706, y: footY + footH / 2, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, `cross=${crossCount}`));
    }

    return svg;
}

function renderMergeSvg(snap) {
    const { prefix, lower, upper, left, right, mid, activeI, winStart, winEnd, merged, totalCount, badgeText, badgeTone, badgeIcon, actionText, actionColor, isDone } = snap;
    const len = prefix.length;

    const topY = 60;
    const topH = 166;
    const pTiles = tileRow(len, topY + 56, 812);

    const midY = 242;
    const midH = 128;

    const footY = 386;
    const footH = 74;
    const totalH = footY + footH + 22;

    const svg = createAtelierCanvas(920, totalH, `Count of Range Sum Merge Sort: ${badgeText}`);
    drawAtelierHeader(svg, {
        title: "327. Count of Range Sum",
        subtitle: `|  range [${lower}, ${upper}]  |  Merge sort on prefix[]`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Top Card: prefix[]
    drawCard(svg, 32, topY, 856, topH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "prefix[]"));
    if (left !== null && mid !== null && right !== null && !isDone) {
        svg.appendChild(svgEl("text", { x: 460, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, `left=[${left}..${mid}]  right=[${mid + 1}..${right}]`));
    }
    drawPill(svg, 868 - 70, topY + 20, 128, 22, `target [${lower}, ${upper}]`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 600,
    });

    for (let idx = 0; idx < len; idx += 1) {
        const t = pTiles[idx];
        const inLeft = left !== null && mid !== null && idx >= left && idx <= mid;
        const inRight = mid !== null && right !== null && idx >= mid + 1 && idx <= right;
        const isI = activeI === idx;
        const inWin = winStart !== null && winEnd !== null && idx >= winStart && idx < winEnd;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isDone) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (isI) {
            fill = PALETTE.brassBg;
            border = PALETTE.brassBright;
            fg = PALETTE.brassBright;
            bw = 2.2;
        } else if (inWin) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (inLeft) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.text;
        } else if (inRight) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(prefix[idx]), t.w - 10, 16, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(prefix[idx]))
        );
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.y + t.h + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${idx}]`)
        );

        const tags = [];
        if (isI) tags.push({ lbl: "i", bg: PALETTE.brassBg, br: PALETTE.brass, fg: PALETTE.brassBright });
        if (winStart === idx) tags.push({ lbl: "ws", bg: PALETTE.emeraldBg, br: PALETTE.emerald, fg: PALETTE.emerald });
        if (winEnd === idx) tags.push({ lbl: "we", bg: PALETTE.tealBg, br: PALETTE.teal, fg: PALETTE.tealBright });
        if (tags.length > 0 && !isDone) {
            const pw = tags.length === 1 ? 26 : 24;
            const gap = 3;
            const startPX = t.cx - (tags.length * pw + (tags.length - 1) * gap) / 2;
            tags.forEach((tg, k) => {
                drawPill(svg, startPX + k * (pw + gap) + pw / 2, t.y + t.h + 36, pw, 17, tg.lbl, {
                    fill: tg.bg, border: tg.br, fg: tg.fg, fontFamily: FONT_MONO, fontSize: 9.2, fontWeight: 700,
                });
            });
        }
    }

    // Middle Card: merged buffer
    drawCard(svg, 32, midY, 856, midH, PALETTE.border, 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "merged[] buffer"));
    if (merged && merged.length > 0) {
        const mTiles = tileRow(merged.length, midY + 46, 760);
        for (let idx = 0; idx < merged.length; idx += 1) {
            const t = mTiles[idx];
            const val = merged[idx];
            const filled = val !== null;
            svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 9, fill: filled ? PALETTE.indigoBg : PALETTE.cardInner, stroke: filled ? PALETTE.indigo : PALETTE.border, "stroke-width": 1.3 }));
            svg.appendChild(svgEl("text", { x: t.cx, y: t.cy, fill: filled ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, filled ? String(val) : "-"));
        }
    } else {
        svg.appendChild(svgEl("text", { x: 460, y: midY + 72, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, isDone ? `prefix[] is fully sorted; counted ${totalCount} valid pairs` : "Merged values appear here during each recursive combine"));
    }

    // Footer Card
    drawCard(svg, 32, footY, 856, footH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: footY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "WINDOW CONDITION & TOTAL"));
    svg.appendChild(svgEl("text", { x: 52, y: footY + 49, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 590, 12, 9.2, true), "dominant-baseline": "central" }, actionText));
    drawPill(svg, 868 - 76, footY + footH / 2, 138, 30, `count = ${totalCount}`, {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.brass,
        fg: isDone ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 12.5,
        fontWeight: 700,
        icon: isDone ? "check" : null,
    });

    return svg;
}

function validateInput(input) {
    const nums = input?.nums;
    const lower = input?.lower;
    const upper = input?.upper;
    if (!Array.isArray(nums) || nums.length === 0) {
        throw new Error("nums must contain at least 1 integer.");
    }
    if (nums.length > 9) {
        throw new Error("Please enter at most 9 elements in nums for clear visualization.");
    }
    if (!nums.every((x) => Number.isInteger(x))) {
        throw new Error("All elements in nums must be integers.");
    }
    if (!Number.isInteger(lower) || !Number.isInteger(upper)) {
        throw new Error("lower and upper must be integers.");
    }
    if (lower > upper) {
        throw new Error("lower must be less than or equal to upper.");
    }
    return { nums, lower, upper };
}

function traceDnc(input) {
    const { nums, lower, upper } = validateInput(input);
    const steps = [];
    let truncated = false;
    let totalCount = 0;

    steps.push({
        title: `Initialize D&C on nums[0..${nums.length - 1}]`,
        note: `Find subarrays with sum inside [${lower}, ${upper}] by splitting at mid and binary-searching sorted rightSums.`,
        views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderDncSvg({
            nums, lower, upper, left: 0, right: nums.length - 1, mid: Math.floor((nums.length - 1) / 2),
            activeI: null, runningSum: null, rightSums: [], loIdx: null, hiIdx: null,
            crossCount: 0, totalCount: 0, badgeText: "INITIAL", badgeTone: "neutral", badgeIcon: null,
            actionText: `Call countInRange(0, ${nums.length - 1})`, actionColor: PALETTE.textMuted, isDone: false,
        })); } }],
    });

    function countInRange(left, right) {
        if (left === right) {
            const ok = nums[left] >= lower && nums[right] <= upper;
            if (ok) totalCount += 1;
            if (steps.length < 165) {
                steps.push({
                    title: `Base case [${left}]: ${nums[left]} is ${ok ? "in" : "outside"} [${lower}, ${upper}]`,
                    note: ok ? `Single element satisfies ${lower} <= ${nums[left]} <= ${upper}; add 1.` : `Single element ${nums[left]} is outside [${lower}, ${upper}]; add 0.`,
                    views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderDncSvg({
                        nums, lower, upper, left, right, mid: left,
                        activeI: left, runningSum: null, rightSums: [], loIdx: null, hiIdx: null,
                        crossCount: ok ? 1 : 0, totalCount,
                        badgeText: ok ? "BASE +1" : "BASE +0", badgeTone: ok ? "emerald" : "neutral", badgeIcon: ok ? "check" : null,
                        actionText: `nums[${left}] = ${nums[left]}  ->  ${ok ? "+1" : "+0"}`, actionColor: ok ? PALETTE.emerald : PALETTE.textMuted, isDone: false,
                    })); } }],
                });
            } else {
                truncated = true;
            }
            return ok ? 1 : 0;
        }

        const mid = left + Math.floor((right - left) / 2);
        const rightSums = [];
        let runningSum = 0;
        for (let i = mid + 1; i <= right; i += 1) {
            runningSum += nums[i];
            rightSums.push(runningSum);
        }
        rightSums.sort((a, b) => a - b);

        let crossCount = 0;
        runningSum = 0;
        for (let i = mid; i >= left; i -= 1) {
            runningSum += nums[i];
            const loIdx = lowerBound(rightSums, lower - runningSum - 0.5);
            const hiIdx = lowerBound(rightSums, upper - runningSum + 0.5);
            const added = hiIdx - loIdx;
            crossCount += added;
            totalCount += added;

            if (steps.length < 165) {
                steps.push({
                    title: `[${left}..${right}] i=${i}: leftSum=${runningSum}, +${added} matches`,
                    note: `Count rightSums in [${lower - runningSum}, ${upper - runningSum}] via lowerBoundIndex -> [${loIdx}, ${hiIdx}).`,
                    views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderDncSvg({
                        nums, lower, upper, left, right, mid,
                        activeI: i, runningSum, rightSums: rightSums.slice(), loIdx, hiIdx,
                        crossCount, totalCount,
                        badgeText: added > 0 ? `+${added} MATCH` : "NO MATCH",
                        badgeTone: added > 0 ? "emerald" : "brass",
                        badgeIcon: added > 0 ? "check" : null,
                        actionText: `leftSum(${i}..${mid}) = ${runningSum}  |  hi(${hiIdx}) - lo(${loIdx}) = ${added}`,
                        actionColor: added > 0 ? PALETTE.emerald : PALETTE.brassBright, isDone: false,
                    })); } }],
                });
            } else {
                truncated = true;
            }
        }

        const leftRes = countInRange(left, mid);
        const rightRes = countInRange(mid + 1, right);
        return leftRes + rightRes + crossCount;
    }

    const ans = countInRange(0, nums.length - 1);
    steps.push({
        title: `Complete: return ${ans}`,
        note: `Found ${ans} range sums in [${lower}, ${upper}] inclusive.`,
        views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderDncSvg({
            nums, lower, upper, left: null, right: null, mid: null,
            activeI: null, runningSum: null, rightSums: [], loIdx: null, hiIdx: null,
            crossCount: 0, totalCount: ans, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            actionText: `Total valid range sums = ${ans}`, actionColor: PALETTE.emerald, isDone: true,
        })); } }],
    });
    Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true, playbackTruncated: truncated });
    return steps;
}

function traceMerge(input) {
    const { nums, lower, upper } = validateInput(input);
    const n = nums.length;
    const prefix = new Array(n + 1).fill(0);
    for (let i = 0; i < n; i += 1) prefix[i + 1] = prefix[i] + nums[i];

    const steps = [];
    let truncated = false;
    let totalCount = 0;

    steps.push({
        title: `Build prefix[] of length ${n + 1}`,
        note: `Range sum S(i, j) = prefix[j + 1] - prefix[i]. Merge-sort counts valid pairs across sorted halves.`,
        views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderMergeSvg({
            prefix: prefix.slice(), lower, upper, left: 0, right: n, mid: Math.floor(n / 2),
            activeI: null, winStart: null, winEnd: null, merged: [], totalCount: 0,
            badgeText: "PREFIX BUILT", badgeTone: "neutral", badgeIcon: null,
            actionText: `prefix = [${prefix.join(", ")}]`, actionColor: PALETTE.textMuted, isDone: false,
        })); } }],
    });

    function mergeCount(left, right) {
        if (left >= right) return 0;
        const mid = left + Math.floor((right - left) / 2);
        let count = mergeCount(left, mid) + mergeCount(mid + 1, right);

        const merged = new Array(right - left + 1).fill(null);
        let winStart = mid + 1;
        let winEnd = mid + 1;
        let writeIdx = 0;
        let rightIdx = mid + 1;

        for (let i = left; i <= mid; i += 1) {
            while (winStart <= right && prefix[winStart] - prefix[i] < lower) winStart += 1;
            while (winEnd <= right && prefix[winEnd] - prefix[i] <= upper) winEnd += 1;

            const added = winEnd - winStart;
            count += added;
            totalCount += added;

            while (rightIdx <= right && prefix[rightIdx] < prefix[i]) {
                merged[writeIdx] = prefix[rightIdx];
                writeIdx += 1;
                rightIdx += 1;
            }
            merged[writeIdx] = prefix[i];
            writeIdx += 1;

            if (steps.length < 165) {
                steps.push({
                    title: `Merge [${left}..${right}], i=${i}: window [${winStart}, ${winEnd}) -> +${added}`,
                    note: `For prefix[${i}]=${prefix[i]}, valid right indices j satisfy ${lower} <= prefix[j] - ${prefix[i]} <= ${upper}.`,
                    views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderMergeSvg({
                        prefix: prefix.slice(), lower, upper, left, right, mid,
                        activeI: i, winStart, winEnd, merged: merged.slice(), totalCount,
                        badgeText: added > 0 ? `+${added} WINDOW` : "EMPTY WIN",
                        badgeTone: added > 0 ? "emerald" : "teal",
                        badgeIcon: added > 0 ? "check" : null,
                        actionText: `winEnd(${winEnd}) - winStart(${winStart}) = ${added}  |  prefix[${i}] = ${prefix[i]}`,
                        actionColor: added > 0 ? PALETTE.emerald : PALETTE.tealBright, isDone: false,
                    })); } }],
                });
            } else {
                truncated = true;
            }
        }

        while (rightIdx <= right) {
            merged[writeIdx] = prefix[rightIdx];
            writeIdx += 1;
            rightIdx += 1;
        }
        for (let k = 0; k < merged.length; k += 1) prefix[left + k] = merged[k];
        return count;
    }

    const ans = mergeCount(0, n);
    steps.push({
        title: `Complete: return ${ans}`,
        note: `Sorted prefix[] and counted ${ans} pairs (i < j) with prefix[j] - prefix[i] in [${lower}, ${upper}].`,
        views: [{ type: "custom", frameless: true, render(h) { h.appendChild(renderMergeSvg({
            prefix: prefix.slice(), lower, upper, left: null, right: null, mid: null,
            activeI: null, winStart: null, winEnd: null, merged: [], totalCount: ans,
            badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            actionText: `Total valid range sums = ${ans}`, actionColor: PALETTE.emerald, isDone: true,
        })); } }],
    });
    Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true, playbackTruncated: truncated });
    return steps;
}

export default {
    id: 327,
    title: "327. Count of Range Sum",
    subtitle: "Two divide-and-conquer solutions counting subarrays whose sum lies in $[lower, upper]$.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [-2, 5, -1], lower: -2, upper: 2 } },
        { name: "Mixed Signs", input: { nums: [1, -2, 3, -1, 2], lower: 0, upper: 2 } },
        { name: "All Zeros", input: { nums: [0, 0, 0], lower: 0, upper: 0 } },
        { name: "Negatives", input: { nums: [-3, 1, 2, -2, 1], lower: -1, upper: 1 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "-2, 5, -1" },
        { key: "lower", label: "lower", type: "number", placeholder: "-2" },
        { key: "upper", label: "upper", type: "number", placeholder: "2" },
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 4);
        const nums = Array.from({ length: len }, () => -4 + Math.floor(Math.random() * 9));
        const a = -3 + Math.floor(Math.random() * 7);
        const b = a + Math.floor(Math.random() * 5);
        return { nums, lower: a, upper: b };
    },
    approaches: [
        {
            name: "Merge Sort (O(n log n))",
            subtitle: "Counts pairs across sorted `prefix` halves using a monotonic sliding window `[winStart, winEnd)`.",
            code: [
                "int mergeCount(vector<long long>& prefix, int left, int right, int lower, int upper) {",
                "    if (left >= right) return 0;",
                "    int mid = left + (right - left) / 2;",
                "    int count = mergeCount(prefix, left, mid, lower, upper)",
                "              + mergeCount(prefix, mid + 1, right, lower, upper);",
                "    vector<long long> merged(right - left + 1);",
                "    int winStart = mid + 1, winEnd = mid + 1, writeIdx = 0, rightIdx = mid + 1;",
                "    for (int i = left; i <= mid; ++i) {",
                "        while (winStart <= right && prefix[winStart] - prefix[i] < lower) ++winStart;",
                "        while (winEnd <= right && prefix[winEnd] - prefix[i] <= upper) ++winEnd;",
                "        count += winEnd - winStart;",
                "        while (rightIdx <= right && prefix[rightIdx] < prefix[i])",
                "            merged[writeIdx++] = prefix[rightIdx++];",
                "        merged[writeIdx++] = prefix[i];",
                "    }",
                "    while (rightIdx <= right) merged[writeIdx++] = prefix[rightIdx++];",
                "    for (int i = 0; i < merged.size(); ++i) prefix[left + i] = merged[i];",
                "    return count;",
                "}",
            ],
            trace: traceMerge,
        },
        {
            name: "D&C + Binary Search (O(n log^2 n))",
            subtitle: "Sorts right-half prefix sums and counts complements via `lowerBoundIndex` with `±0.5` bounds.",
            code: [
                "int lowerBoundIndex(vector<long long>& rightSums, double target) {",
                "    return lower_bound(begin(rightSums), end(rightSums), target) - begin(rightSums);",
                "}",
                "int countInRange(vector<int>& nums, int left, int right, int lower, int upper) {",
                "    if (left == right) return nums[left] >= lower && nums[right] <= upper;",
                "    int mid = left + (right - left) / 2;",
                "    vector<long long> rightSums(right - mid);",
                "    long long runningSum = 0; int crossCount = 0;",
                "    for (int i = mid + 1; i <= right; ++i) {",
                "        runningSum += nums[i]; rightSums[i - (mid + 1)] = runningSum;",
                "    }",
                "    sort(begin(rightSums), end(rightSums));",
                "    runningSum = 0;",
                "    for (int i = mid; i >= left; --i) {",
                "        runningSum += nums[i];",
                "        crossCount += lowerBoundIndex(rightSums, upper - runningSum + 0.5)",
                "                    - lowerBoundIndex(rightSums, lower - runningSum - 0.5);",
                "    }",
                "    return countInRange(nums, left, mid, lower, upper)",
                "         + countInRange(nums, mid + 1, right, lower, upper) + crossCount;",
                "}",
            ],
            trace: traceDnc,
        },
    ],
};
