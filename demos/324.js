/**
 * Interactive obsidian atelier SVG visualization for LeetCode #324: Wiggle Sort II.
 * Grounded strictly in `0/324. Wiggle Sort II.md`:
 *   - int virtualIndex(int i, int n) { return (1 + 2 * i) % (n | 1); }
 *   - nth_element(begin(nums), begin(nums) + midIndex, end(nums));
 *   - int median = nums[midIndex];
 *   - Three-way Dutch National Flag partition over virtual indices using left, right, i.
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

function virtualIndex(i, n) {
    return (1 + 2 * i) % (n | 1);
}

function computeRowTiles(n, y0, maxWidth = 808) {
    const gap = n <= 6 ? 18 : n <= 9 ? 10 : 6;
    const tileW = Math.min(92, Math.floor((maxWidth - (n - 1) * gap) / n));
    const tileH = n <= 8 ? 54 : 46;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (920 - totalW) / 2;
    return Array.from({ length: n }, (_, idx) => {
        const x = startX + idx * (tileW + gap);
        return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
    });
}

function checkWiggle(nums) {
    for (let i = 0; i < nums.length - 1; i += 1) {
        if (i % 2 === 0 && !(nums[i] < nums[i + 1])) return false;
        if (i % 2 === 1 && !(nums[i] > nums[i + 1])) return false;
    }
    return true;
}

function quickSelect(arr, k) {
    let lo = 0;
    let hi = arr.length - 1;
    while (lo < hi) {
        const pivotVal = arr[lo + ((hi - lo) >> 1)];
        let i = lo;
        let j = hi;
        while (i <= j) {
            while (arr[i] < pivotVal) i += 1;
            while (arr[j] > pivotVal) j -= 1;
            if (i <= j) {
                const tmp = arr[i];
                arr[i] = arr[j];
                arr[j] = tmp;
                i += 1;
                j -= 1;
            }
        }
        if (k <= j) hi = j;
        else if (k >= i) lo = i;
        else break;
    }
}

function renderWiggleSvg(snap) {
    const { nums, median, left, right, i, phase, swapPhys, swapVirt, actionText, actionColor, badgeText, badgeTone, badgeIcon, isDone } = snap;
    const n = nums.length;
    const modBase = n | 1;

    const physCardY = 60;
    const physCardH = 166;
    const physTiles = computeRowTiles(n, physCardY + 58);

    const virtCardY = 248;
    const virtCardH = 176;
    const virtTiles = computeRowTiles(n, virtCardY + 56);

    const footY = 440;
    const footH = 74;
    const totalH = footY + footH + 22;

    const svg = createAtelierCanvas(920, totalH, `Wiggle Sort II state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "324. Wiggle Sort II",
        subtitle: `|  n = ${n}  |  mod (n | 1) = ${modBase}  |  median = ${median === null ? "?" : median}`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Physical array nums card
    drawCard(svg, 32, physCardY, 856, physCardH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: physCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "Physical nums[]")
    );
    svg.appendChild(
        svgEl("text", { x: 192, y: physCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "(even = valley, odd = peak)")
    );
    if (median !== null) {
        const medLabel = `median = ${median}`;
        const medW = Math.max(106, Math.ceil(estTextWidth(medLabel, 11.5, true) + 24));
        drawPill(svg, 868 - medW / 2, physCardY + 20, medW, 24, medLabel, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 11.5,
            fontWeight: 600,
        });
    }

    const activePhys = i !== null && i <= right && i < n ? virtualIndex(i, n) : null;
    const swapSet = new Set(swapPhys || []);

    for (let p = 0; p < n; p += 1) {
        const tile = physTiles[p];
        const val = nums[p];
        const isOdd = p % 2 === 1;
        const isSwap = swapSet.has(p);
        const isAct = activePhys === p && phase === "partition";

        let fill = PALETTE.cardInner;
        let border = isOdd ? PALETTE.brass : PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isDone) {
            fill = isOdd ? PALETTE.brassBg : PALETTE.tealBg;
            border = isOdd ? PALETTE.brass : PALETTE.teal;
            fg = isOdd ? PALETTE.brassBright : PALETTE.tealBright;
            bw = 1.6;
        } else if (isSwap) {
            svg.appendChild(svgEl("rect", { x: tile.x - 3.5, y: tile.y - 3.5, width: tile.w + 7, height: tile.h + 7, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isAct) {
            svg.appendChild(svgEl("rect", { x: tile.x - 3.5, y: tile.y - 3.5, width: tile.w + 7, height: tile.h + 7, rx: 12, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brassBright;
            fg = PALETTE.brassBright;
            bw = 2.0;
        } else if (phase === "nth" && p === Math.floor(n / 2)) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.9;
        }

        svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 10, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(val);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tile.cx,
                    y: tile.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, tile.w - 10, n <= 8 ? 19 : 14, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tile.cx,
                    y: tile.y - 12,
                    fill: isOdd ? PALETTE.brass : PALETTE.teal,
                    "font-family": FONT_UI,
                    "font-size": 9.2,
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                    "letter-spacing": "0.04em",
                },
                isOdd ? "PEAK" : "VALLEY"
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tile.cx,
                    y: tile.y + tile.h + 15,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `[${p}]`
            )
        );

        // Wiggle comparator between neighboring physical elements once finished
        if (isDone && p < n - 1) {
            const nextTile = physTiles[p + 1];
            const midX = (tile.x + tile.w + nextTile.x) / 2;
            const sym = p % 2 === 0 ? "<" : ">";
            const ok = p % 2 === 0 ? nums[p] < nums[p + 1] : nums[p] > nums[p + 1];
            svg.appendChild(
                svgEl(
                    "text",
                    {
                        x: midX,
                        y: tile.cy,
                        fill: ok ? PALETTE.emerald : PALETTE.crimsonBright,
                        "font-family": FONT_MONO,
                        "font-size": 15,
                        "font-weight": 700,
                        "text-anchor": "middle",
                        "dominant-baseline": "central",
                    },
                    sym
                )
            );
        }
    }

    // 2. Virtual index map card
    drawCard(svg, 32, virtCardY, 856, virtCardH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: virtCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "Virtual View: virtualIndex(v, n) = (1 + 2v) % (n | 1)")
    );
    svg.appendChild(
        svgEl("text", { x: 868, y: virtCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "> median  |  == median  |  < median")
    );

    const swapVirtSet = new Set(swapVirt || []);

    for (let v = 0; v < n; v += 1) {
        const tile = virtTiles[v];
        const p = virtualIndex(v, n);
        const val = nums[p];

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (phase === "partition" || isDone) {
            if (left !== null && v < left) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
            } else if (right !== null && v > right) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
            } else if (i !== null && v >= left && v < i) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
            }
        }

        if (swapVirtSet.has(v)) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (phase === "partition" && v === i && i <= right) {
            border = PALETTE.brassBright;
            bw = 2.2;
        }

        svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 10, fill, stroke: border, "stroke-width": bw }));

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tile.cx,
                    y: tile.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(String(val), tile.w - 10, n <= 8 ? 18 : 13.5, 9.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                String(val)
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: tile.cx,
                    y: tile.y + tile.h + 15,
                    fill: PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `v=${v}→[${p}]`
            )
        );

        // Pointer pills along bottom lane
        const ptrs = [];
        if (phase === "partition") {
            if (v === left) ptrs.push({ lbl: "L", fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright });
            if (v === i) ptrs.push({ lbl: "i", fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo });
            if (v === right) ptrs.push({ lbl: "R", fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright });
        }
        if (ptrs.length > 0) {
            const pGap = 4;
            const pw = ptrs.length === 1 ? 26 : 21;
            const totalPW = ptrs.length * pw + (ptrs.length - 1) * pGap;
            const startPX = tile.cx - totalPW / 2;
            ptrs.forEach((pt, idx) => {
                drawPill(svg, startPX + idx * (pw + pGap) + pw / 2, tile.y + tile.h + 38, pw, 18, pt.lbl, {
                    fill: pt.fill,
                    border: pt.border,
                    fg: pt.fg,
                    fontFamily: FONT_MONO,
                    fontSize: 10,
                    fontWeight: 700,
                });
            });
        }
    }

    // 3. Curved mapping beam from active virtual slot(s) to physical slot(s)
    const beamPairs = [];
    if (phase === "partition" && swapVirt && swapVirt.length === 2) {
        beamPairs.push({ v: swapVirt[0], p: virtualIndex(swapVirt[0], n), color: PALETTE.emerald, glow: PALETTE.emeraldGlow });
        beamPairs.push({ v: swapVirt[1], p: virtualIndex(swapVirt[1], n), color: PALETTE.emerald, glow: PALETTE.emeraldGlow });
    } else if (phase === "partition" && i !== null && i <= right && i < n) {
        beamPairs.push({ v: i, p: virtualIndex(i, n), color: PALETTE.brassBright, glow: PALETTE.brassGlow });
    }

    for (const bp of beamPairs) {
        const vt = virtTiles[bp.v];
        const pt = physTiles[bp.p];
        const p0 = [vt.cx, vt.y - 2];
        const p2 = [pt.cx, pt.y + pt.h + 24];
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 - 6];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: bp.glow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: bp.color, "stroke-width": 2.1, "stroke-dasharray": "5 4", "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, bp.color, 8, 4.4);
    }

    // 4. Footer status card
    drawCard(svg, 32, footY, 856, footH, isDone ? PALETTE.emerald : PALETTE.border, isDone ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: footY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "STATE & ACTION"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: footY + 49, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 560, 12.5, 9.5, true), "font-weight": 600, "dominant-baseline": "central" },
            actionText
        )
    );

    const statusLabel = isDone ? (checkWiggle(nums) ? "WIGGLE VALID" : "CHECK INPUT") : `left=${left ?? "-"}  i=${i ?? "-"}  right=${right ?? "-"}`;
    const statusW = Math.max(150, Math.ceil(estTextWidth(statusLabel, 11.5, true) + 28));
    drawPill(svg, 868 - statusW / 2, footY + footH / 2, statusW, 30, statusLabel, {
        fill: isDone ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: isDone ? PALETTE.emerald : PALETTE.borderStrong,
        fg: isDone ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
        icon: isDone ? (checkWiggle(nums) ? "check" : "cross") : null,
    });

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
                    host.appendChild(renderWiggleSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 324,
    title: "324. Wiggle Sort II — Virtual Index 3-Way Partition",
    subtitle: "Finds `median` via `nth_element`, then runs Dutch National Flag partitioning over `virtualIndex(i, n) = (1 + 2 * i) % (n | 1)` in $O(1)$ extra space.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 5, 1, 1, 6, 4] } },
        { name: "Example 2", input: { nums: [1, 3, 2, 2, 3, 1] } },
        { name: "Odd Length", input: { nums: [4, 5, 5, 6, 2] } },
        { name: "Mixed Eight", input: { nums: [1, 5, 2, 6, 3, 4, 2, 3] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "1, 5, 1, 1, 6, 4",
        },
    ],
    code: [
        "int virtualIndex(int i, int n) {",
        "    return (1 + 2 * i) % (n | 1);",
        "}",
        "",
        "int n = nums.size(), midIndex = n / 2;",
        "nth_element(begin(nums), begin(nums) + midIndex, end(nums));",
        "int median = nums[midIndex];",
        "",
        "int left = 0, right = n - 1, i = 0;",
        "while (i <= right) {",
        "    if (nums[virtualIndex(i, n)] > median)",
        "        swap(nums[virtualIndex(left++, n)], nums[virtualIndex(i++, n)]);",
        "    else if (nums[virtualIndex(i, n)] < median)",
        "        swap(nums[virtualIndex(right--, n)], nums[virtualIndex(i, n)]);",
        "    else",
        "        ++i;",
        "}",
    ],
    randomInput() {
        const len = 4 + Math.floor(Math.random() * 5);
        const half = Math.ceil(len / 2);
        const lows = Array.from({ length: half }, () => 1 + Math.floor(Math.random() * 4));
        const maxLow = Math.max(...lows);
        const highs = Array.from({ length: len - half }, () => maxLow + 1 + Math.floor(Math.random() * 5));
        const combined = [...lows, ...highs];
        for (let k = combined.length - 1; k > 0; k -= 1) {
            const j = Math.floor(Math.random() * (k + 1));
            const tmp = combined[k];
            combined[k] = combined[j];
            combined[j] = tmp;
        }
        return { nums: combined };
    },
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 2) {
            throw new Error("nums must contain at least 2 integers.");
        }
        if (raw.length > 12) {
            throw new Error("Please enter at most 12 elements in nums for clear visualization.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const nums = raw.slice();
        const n = nums.length;
        const midIndex = Math.floor(n / 2);
        const steps = [];

        steps.push(
            makeStep(
                "Initial array",
                `Compute virtualIndex(i, ${n}) = (1 + 2 * i) % ${n | 1} so odd indices hold > median and even indices hold <= median.`,
                {
                    nums: nums.slice(), median: null, left: null, right: null, i: null,
                    phase: "init", swapPhys: null, swapVirt: null,
                    actionText: `midIndex = ${midIndex}  |  run nth_element next`, actionColor: PALETTE.textMuted,
                    badgeText: "INITIAL", badgeTone: "neutral", badgeIcon: null, isDone: false,
                }
            )
        );

        quickSelect(nums, midIndex);
        const median = nums[midIndex];

        steps.push(
            makeStep(
                `nth_element selects median = ${median}`,
                `Partitioned around midIndex = ${midIndex}. Now sweep i from 0 to right = ${n - 1} in virtual index order.`,
                {
                    nums: nums.slice(), median, left: 0, right: n - 1, i: 0,
                    phase: "nth", swapPhys: null, swapVirt: null,
                    actionText: `median = nums[${midIndex}] = ${median}`, actionColor: PALETTE.indigo,
                    badgeText: "MEDIAN FOUND", badgeTone: "indigo", badgeIcon: null, isDone: false,
                }
            )
        );

        let left = 0;
        let right = n - 1;
        let i = 0;

        while (i <= right) {
            const vi = virtualIndex(i, n);
            const val = nums[vi];

            if (val > median) {
                const vl = virtualIndex(left, n);
                steps.push(
                    makeStep(
                        `v=${i} (nums[${vi}]=${val}) > ${median}: swap with left=${left}`,
                        `Move larger element into the odd-peak prefix by swapping virtual ${left} (phys ${vl}) and ${i} (phys ${vi}), then ++left, ++i.`,
                        {
                            nums: nums.slice(), median, left, right, i,
                            phase: "partition", swapPhys: [vl, vi], swapVirt: [left, i],
                            actionText: `swap(nums[${vl}], nums[${vi}])  then  left++, i++`, actionColor: PALETTE.brassBright,
                            badgeText: "SWAP > MED", badgeTone: "brass", badgeIcon: "right", isDone: false,
                        }
                    )
                );
                const tmp = nums[vl];
                nums[vl] = nums[vi];
                nums[vi] = tmp;
                left += 1;
                i += 1;
            } else if (val < median) {
                const vr = virtualIndex(right, n);
                steps.push(
                    makeStep(
                        `v=${i} (nums[${vi}]=${val}) < ${median}: swap with right=${right}`,
                        `Move smaller element into the even-valley suffix by swapping virtual ${right} (phys ${vr}) and ${i} (phys ${vi}), then --right.`,
                        {
                            nums: nums.slice(), median, left, right, i,
                            phase: "partition", swapPhys: [vr, vi], swapVirt: [right, i],
                            actionText: `swap(nums[${vr}], nums[${vi}])  then  right-- (re-check i=${i})`, actionColor: PALETTE.tealBright,
                            badgeText: "SWAP < MED", badgeTone: "teal", badgeIcon: "left", isDone: false,
                        }
                    )
                );
                const tmp = nums[vr];
                nums[vr] = nums[vi];
                nums[vi] = tmp;
                right -= 1;
            } else {
                steps.push(
                    makeStep(
                        `v=${i} (nums[${vi}]=${val}) == ${median}: keep and ++i`,
                        `Element equals median, so it belongs in the middle band [left..i]. Advance i to ${i + 1}.`,
                        {
                            nums: nums.slice(), median, left, right, i,
                            phase: "partition", swapPhys: null, swapVirt: null,
                            actionText: `nums[${vi}] == median (${median})  ->  ++i`, actionColor: PALETTE.indigo,
                            badgeText: "KEEP == MED", badgeTone: "indigo", badgeIcon: "right", isDone: false,
                        }
                    )
                );
                i += 1;
            }
        }

        const valid = checkWiggle(nums);
        steps.push(
            makeStep(
                valid ? "Complete: valid wiggle ordering" : "Complete: partition finished",
                valid
                    ? `All adjacent pairs satisfy nums[0] < nums[1] > nums[2] < ...`
                    : `Partition finished. Note: a valid wiggle answer requires the input to be wiggle-sortable.`,
                {
                    nums: nums.slice(), median, left, right, i,
                    phase: "done", swapPhys: null, swapVirt: null,
                    actionText: valid ? `Result: [${nums.join(", ")}]` : `Finished: [${nums.join(", ")}]`,
                    actionColor: valid ? PALETTE.emerald : PALETTE.crimsonBright,
                    badgeText: valid ? "COMPLETE" : "CHECK INPUT",
                    badgeTone: valid ? "emerald" : "crimson",
                    badgeIcon: valid ? "check" : "cross",
                    isDone: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: nums, computationComplete: true });
        return steps;
    },
};
