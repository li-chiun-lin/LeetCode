/**
 * Interactive atelier SVG visualization for LeetCode #154: Find Minimum in Rotated Sorted Array II.
 * Grounded strictly in `0/154. Find Minimum in Rotated Sorted Array II.md`:
 *   - int left = 0, right = nums.size() - 1, mid = 0;
 *   - while (left < right) {
 *       mid = left + (right - left) / 2;
 *       if (nums[mid] > nums[right]) left = mid + 1;
 *       else if (nums[mid] < nums[right]) right = mid;
 *       else --right;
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

function isRotatedNonDecreasing(nums) {
    let drops = 0;
    for (let i = 0; i < nums.length; i += 1) {
        if (nums[i] > nums[(i + 1) % nums.length]) drops += 1;
    }
    return drops <= 1;
}

function renderRotatedMinIISvg(snap) {
    const { nums, left, right, mid, branch, done, dupTrims, halveSteps } = snap;
    const n = nums.length;
    const chartY = 58;
    const chartH = 278;
    const decY = chartY + chartH + 14;
    const decH = 128;
    const retY = decY + decH + 14;
    const retH = 66;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Find Minimum in Rotated Sorted Array II: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "154. Min in Rotated Array II",
        subtitle: "|  Duplicates handled via --right",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Elevation Bars + Array Tiles
    drawCard(svg, 32, chartY, 856, chartH);
    svg.appendChild(svgEl("text", { x: 52, y: chartY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    svg.appendChild(svgEl("text", { x: 100, y: chartY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n}, duplicates allowed)`));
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
    const baseLineY = chartY + 190;
    const maxBarH = 104;
    const minBarH = 26;

    const bars = nums.map((val, idx) => {
        const h = minV === maxV ? 64 : minBarH + ((val - minV) / spanV) * (maxBarH - minBarH);
        const x = startX + idx * (barW + gap);
        const y = baseLineY - h;
        return { idx, val, x, y, w: barW, h, cx: x + barW / 2 };
    });

    svg.appendChild(svgEl("line", { x1: 52, y1: baseLineY, x2: 868, y2: baseLineY, stroke: PALETTE.border, "stroke-width": 1.2 }));

    const lx = bars[left].x - 6;
    const rx = bars[right].x + bars[right].w + 6;
    svg.appendChild(svgEl("rect", {
        x: lx, y: chartY + 42, width: rx - lx, height: 192, rx: 10,
        fill: done ? PALETTE.emeraldGlow : PALETTE.indigoBg,
        "fill-opacity": done ? "0.2" : "0.2",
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
            fill = PALETTE.emeraldBg; stroke = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.3;
        } else if (isMid && branch === "dup") {
            fill = PALETTE.crimsonBg; stroke = PALETTE.crimson; fg = PALETTE.crimsonBright; bw = 2.1;
        } else if (isMid) {
            fill = PALETTE.brassBg; stroke = PALETTE.brass; fg = PALETTE.brassBright; bw = 2.1;
        } else if (isRight && branch === "dup") {
            fill = PALETTE.crimsonBg; stroke = PALETTE.crimson; fg = PALETTE.crimsonBright; bw = 2.1;
        } else if (isRight) {
            fill = PALETTE.indigoBg; stroke = PALETTE.indigo; fg = PALETTE.indigo; bw = 2.0;
        }

        svg.appendChild(svgEl("rect", {
            x: b.x, y: b.y, width: b.w, height: b.h, rx: 6,
            fill, stroke, "stroke-width": bw, opacity: inRange || isFound ? "1" : "0.38",
        }));

        const tileY = baseLineY + 10;
        svg.appendChild(svgEl("rect", {
            x: b.x, y: tileY, width: b.w, height: 28, rx: 6,
            fill, stroke, "stroke-width": bw, opacity: inRange || isFound ? "1" : "0.42",
        }));
        svg.appendChild(svgEl("text", {
            x: b.cx, y: tileY + 14, fill: fg, "font-family": FONT_MONO,
            "font-size": fitFontSize(String(b.val), b.w - 8, n <= 9 ? 13 : 10.5, 8.5, true),
            "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central",
        }, String(b.val)));

        svg.appendChild(svgEl("text", {
            x: b.cx, y: tileY + 42, fill: inRange || isFound ? PALETTE.textMuted : PALETTE.textSubtle,
            "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central",
        }, String(b.idx)));
    }

    // Pointer labels below indices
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
        pushPtr(right, "R", branch === "dup" ? PALETTE.crimsonBg : PALETTE.indigoBg, branch === "dup" ? PALETTE.crimson : PALETTE.indigo, branch === "dup" ? PALETTE.crimsonBright : PALETTE.indigo);
    }
    for (const [idx, list] of ptrSlots.entries()) {
        const b = bars[idx];
        const joined = list.map((p) => p.label).join(",");
        const top = list[0];
        drawPill(svg, b.cx, baseLineY + 66, Math.max(28, joined.length * 10 + 14), 17, joined, {
            fill: top.fill, border: top.border, fg: top.fg, fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700,
        });
    }

    // Comparison arc from mid to right
    if (!done && mid !== null && mid !== right) {
        const bm = bars[mid];
        const br = bars[right];
        const p0 = [bm.cx, bm.y - 4];
        const p2 = [br.cx, br.y - 4];
        const apexY = Math.max(chartY + 50, Math.min(p0[1], p2[1]) - 34);
        const p1 = [(p0[0] + p2[0]) / 2, apexY];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const arcColor = branch === "gt" ? PALETTE.brass : branch === "lt" ? PALETTE.indigo : PALETTE.crimson;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.3, "stroke-dasharray": branch === "dup" ? "5 4" : null, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, arcColor, 8.5, 4.4);
        const midPt = quadBezierPoint(p0, p1, p2, 0.5);
        const op = branch === "gt" ? ">" : branch === "lt" ? "<" : "==";
        const cmpLbl = `${nums[mid]} ${op} ${nums[right]}`;
        drawPill(svg, midPt[0], midPt[1] - 2, Math.max(82, estTextWidth(cmpLbl, 10.5, true) + 20), 21, cmpLbl, {
            fill: branch === "gt" ? PALETTE.brassBg : branch === "lt" ? PALETTE.indigoBg : PALETTE.crimsonBg,
            border: arcColor,
            fg: branch === "gt" ? PALETTE.brassBright : branch === "lt" ? PALETTE.indigo : PALETTE.crimsonBright,
            fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
        });
    }

    // Middle Card: 3-Branch Decision Matrix
    drawCard(svg, 32, decY, 856, decH);
    svg.appendChild(svgEl("text", { x: 52, y: decY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "THREE-WAY BRANCH DECISION"));
    svg.appendChild(svgEl("text", { x: 868, y: decY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, `mid = ${mid ?? "-"}  |  halvings: ${halveSteps}  |  --right trims: ${dupTrims}`));

    const branches = [
        { key: "gt", title: "nums[mid] > nums[right]", act: "left = mid + 1", hint: "Drop strictly right of mid", fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright },
        { key: "lt", title: "nums[mid] < nums[right]", act: "right = mid", hint: "Right half sorted; keep mid", fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo },
        { key: "dup", title: "nums[mid] == nums[right]", act: "--right", hint: "Ambiguous duplicate; trim R", fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright },
    ];
    branches.forEach((br, idx) => {
        const bx = 52 + idx * 278;
        const active = branch === br.key;
        drawCard(svg, bx, decY + 38, 260, 72, active ? br.border : PALETTE.border, active ? 2.0 : 1.1, active ? br.fill : PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: bx + 130, y: decY + 56, fill: active ? br.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, br.title));
        svg.appendChild(svgEl("text", { x: bx + 130, y: decY + 76, fill: active ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, br.act));
        svg.appendChild(svgEl("text", { x: bx + 130, y: decY + 95, fill: active ? br.fg : PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, br.hint));
    });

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
        "font-family": FONT_MONO, "font-size": 11.2, "text-anchor": "end", "dominant-baseline": "central",
    }, done ? `avg O(log n), worst O(n)  |  ${snap.iter} step(s)` : `search size = ${right - left + 1}`));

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
                    host.appendChild(renderRotatedMinIISvg(snap));
                },
            },
        ],
    };
}

function randomInput() {
    const n = 5 + Math.floor(Math.random() * 5);
    const sorted = Array.from({ length: n }, () => Math.floor(Math.random() * 6)).sort((a, b) => a - b);
    const k = Math.floor(Math.random() * n);
    return { nums: [...sorted.slice(k), ...sorted.slice(0, k)] };
}

export default {
    id: 154,
    title: "154. Find Minimum in Rotated Sorted Array II",
    subtitle: "Extends binary search for duplicates: when `nums[mid] == nums[right]`, safely decrement `--right`.",
    stageOnly: true,
    presets: [
        { name: "Leading Duplicates", input: { nums: [2, 2, 2, 0, 1] } },
        { name: "Min Hidden Left", input: { nums: [3, 1, 3, 3, 3] } },
        { name: "Min Hidden Right", input: { nums: [3, 3, 3, 1, 3] } },
        { name: "All Equal", input: { nums: [2, 2, 2, 2, 2] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (rotated sorted integers, duplicates allowed)",
            type: "array",
            placeholder: "2, 2, 2, 0, 1",
        },
    ],
    code: [
        "int left = 0;",
        "int right = nums.size() - 1;",
        "int mid = 0;",
        "",
        "while (left < right) {",
        "    mid = left + (right - left) / 2;",
        "    if (nums[mid] > nums[right])",
        "        left = mid + 1;",
        "    else if (nums[mid] < nums[right])",
        "        right = mid;",
        "    else",
        "        --right;",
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
        if (!isRotatedNonDecreasing(nums)) {
            throw new Error("nums must be a rotation of a non-decreasing array.");
        }

        let left = 0;
        let right = nums.length - 1;
        let iter = 0;
        let dupTrims = 0;
        let halveSteps = 0;
        const steps = [];

        steps.push(makeStep("Initialize left and right", `Search range is [0..${right}].`, {
            nums, left, right, mid: null, branch: "init", done: false, iter: 0, dupTrims, halveSteps,
            badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
        }));

        while (left < right) {
            iter += 1;
            const mid = left + Math.floor((right - left) / 2);
            let branch = "dup";
            let badgeText = "TRIM --R";
            let badgeTone = "crimson";
            let badgeIcon = "left";
            let title = `Duplicate: nums[${mid}] == nums[${right}] -> --right`;
            let note = `Cannot discard half safely; decrement right from ${right} to ${right - 1}.`;

            if (nums[mid] > nums[right]) {
                branch = "gt";
                halveSteps += 1;
                badgeText = "GO RIGHT";
                badgeTone = "brass";
                badgeIcon = "right";
                title = `nums[${mid}]=${nums[mid]} > nums[${right}]=${nums[right]} -> left = ${mid + 1}`;
                note = "Drop occurs strictly to the right of mid.";
            } else if (nums[mid] < nums[right]) {
                branch = "lt";
                halveSteps += 1;
                badgeText = "GO LEFT";
                badgeTone = "indigo";
                badgeIcon = "left";
                title = `nums[${mid}]=${nums[mid]} < nums[${right}]=${nums[right]} -> right = ${mid}`;
                note = `Right half [${mid}..${right}] is sorted; minimum is at mid or left of mid.`;
            } else {
                dupTrims += 1;
            }

            steps.push(makeStep(title, note, {
                nums, left, right, mid, branch, done: false, iter, dupTrims, halveSteps,
                badgeText, badgeTone, badgeIcon,
            }));

            if (branch === "gt") left = mid + 1;
            else if (branch === "lt") right = mid;
            else right -= 1;
        }

        steps.push(makeStep(`Converged: return nums[${left}] = ${nums[left]}`, `Completed in ${iter} step(s): ${halveSteps} binary halving(s), ${dupTrims} duplicate trim(s).`, {
            nums, left, right, mid: left, branch: "done", done: true, iter, dupTrims, halveSteps,
            badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
        }));

        Object.assign(steps.at(-1), { result: nums[left], computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
