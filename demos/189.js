/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #189: Rotate Array.
 * Grounded strictly in `0/189. Rotate Array.md`:
 *   - int n = nums.size();
 *   - k %= n;
 *   - if (k == 0) return;
 *   - reverse(begin(nums), end(nums));
 *   - reverse(begin(nums), begin(nums) + k);
 *   - reverse(begin(nums) + k, end(nums));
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
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function computeTileLayout(n, cardY) {
    if (n <= 12) {
        const gap = n <= 6 ? 18 : n <= 9 ? 12 : 8;
        const tileW = Math.min(92, Math.floor((808 - (n - 1) * gap) / n));
        const tileH = n <= 7 ? 60 : 54;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 72;
        const tiles = Array.from({ length: n }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        return { tiles, dyArr: 0, twoRows: false, idxOffsetY: 16 };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 8;
    const tileW = Math.min(68, Math.floor((812 - (perRow - 1) * gap) / perRow));
    const tileH = 44;
    const rowGap = 46;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const startIdx = r * perRow;
        const endIdx = Math.min(n, startIdx + perRow);
        const count = endIdx - startIdx;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 66 + r * (tileH + rowGap);
        for (let idx = startIdx; idx < endIdx; idx += 1) {
            const local = idx - startIdx;
            const x = startX + local * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { tiles, dyArr: 86, twoRows: true, idxOffsetY: 13 };
}

function renderRotateSvg(snap) {
    const { items, kRaw, k, phase, activeRange, swapPair, badgeText, badgeTone, badgeIcon } = snap;
    const n = items.length;

    const arrY = 58;
    const { tiles, dyArr, twoRows, idxOffsetY } = computeTileLayout(n, arrY);
    const arrH = 178 + dyArr;

    const phaseY = arrY + arrH + 12;
    const phaseH = 98;
    const retY = phaseY + phaseH + 12;
    const totalH = retY + 64 + 22;

    const svg = createAtelierCanvas(920, totalH, `Rotate Array state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "189. Rotate Array",
        subtitle: `|  k = ${kRaw} (mod ${n} = ${k})  |  Three in-place reversals`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Array Card
    drawCard(svg, 32, arrY, 856, arrH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: arrY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "dominant-baseline": "central" },
            "nums"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 100, y: arrY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" },
            `(n = ${n})`
        )
    );

    // Origin color legend
    svg.appendChild(svgEl("circle", { cx: 210, cy: arrY + 18, r: 4, fill: PALETTE.teal }));
    svg.appendChild(
        svgEl(
            "text",
            { x: 220, y: arrY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" },
            k > 0 ? `last k (${k}) -> front` : "unchanged"
        )
    );
    if (k > 0 && k < n) {
        svg.appendChild(svgEl("circle", { cx: 365, cy: arrY + 18, r: 4, fill: PALETTE.indigo }));
        svg.appendChild(
            svgEl(
                "text",
                { x: 375, y: arrY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" },
                `first n-k (${n - k}) -> back`
            )
        );
    }

    const kPillText = kRaw !== k ? `k = ${kRaw} % ${n} = ${k}` : `k = ${k}`;
    const kPillW = Math.max(88, Math.min(188, Math.ceil(estTextWidth(kPillText, 11.5, true) + 26)));
    drawPill(svg, 868 - kPillW / 2, arrY + 18, kPillW, 24, kPillText, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
    });

    // Partition divider at index k (single-row view only for clarity)
    if (!twoRows && k > 0 && k < n && phase >= 2) {
        const divX = (tiles[k - 1].x + tiles[k - 1].w + tiles[k].x) / 2;
        const yTop = tiles[0].y - 12;
        const yBot = tiles[0].y + tiles[0].h + 26;
        svg.appendChild(
            svgEl("line", {
                x1: divX,
                y1: yTop,
                x2: divX,
                y2: yBot,
                stroke: PALETTE.borderStrong,
                "stroke-width": 1.6,
                "stroke-dasharray": "4 4",
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: divX,
                    y: yBot + 10,
                    fill: PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `split k=${k}`
            )
        );
    }

    // Active range subtle backdrop
    if (activeRange && !twoRows) {
        const [lo, hi] = activeRange;
        const tone = phase === 1 ? TONES.brass : phase === 2 ? TONES.teal : TONES.indigo;
        const rx = tiles[lo].x - 7;
        const rw = tiles[hi].x + tiles[hi].w - tiles[lo].x + 14;
        const ry = tiles[lo].y - 7;
        const rh = tiles[lo].h + 14;
        svg.appendChild(
            svgEl("rect", {
                x: rx,
                y: ry,
                width: rw,
                height: rh,
                rx: 13,
                fill: tone.fill,
                "fill-opacity": "0.32",
                stroke: tone.border,
                "stroke-width": 1.2,
                "stroke-dasharray": "5 4",
            })
        );
    }

    // Tiles
    const activeTone =
        phase === 1 ? TONES.brass : phase === 2 ? TONES.teal : phase === 3 ? TONES.indigo : TONES.emerald;

    for (let idx = 0; idx < n; idx += 1) {
        const item = items[idx];
        const t = tiles[idx];
        const isSwap = swapPair && (idx === swapPair[0] || idx === swapPair[1]);
        const inRange = activeRange && idx >= activeRange[0] && idx <= activeRange[1];
        const isComplete = snap.complete;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isComplete) {
            fill = item.group === "tail" ? PALETTE.tealBg : PALETTE.indigoBg;
            border = item.group === "tail" ? PALETTE.emerald : PALETTE.indigo;
            fg = item.group === "tail" ? PALETTE.emerald : PALETTE.text;
            bw = 1.8;
        } else if (isSwap) {
            svg.appendChild(
                svgEl("rect", {
                    x: t.x - 3.5,
                    y: t.y - 3.5,
                    width: t.w + 7,
                    height: t.h + 7,
                    rx: 12,
                    fill: "none",
                    stroke: activeTone.glow,
                    "stroke-width": 3.5,
                })
            );
            fill = activeTone.fill;
            border = activeTone.border;
            fg = activeTone.fg;
            bw = 2.2;
        } else if (inRange) {
            fill = item.group === "tail" ? PALETTE.tealBg : PALETTE.card;
            border = activeTone.border;
            bw = 1.5;
        } else if (phase >= 1 && k > 0) {
            fill = item.group === "tail" ? PALETTE.tealBg : PALETTE.cardInner;
            border = item.group === "tail" ? PALETTE.teal : PALETTE.border;
            fg = PALETTE.textMuted;
        }

        svg.appendChild(
            svgEl("rect", {
                x: t.x,
                y: t.y,
                width: t.w,
                height: t.h,
                rx: twoRows ? 8 : 10,
                fill,
                stroke: border,
                "stroke-width": bw,
            })
        );

        // Origin group dot
        if (k > 0) {
            const dotColor = item.group === "tail" ? PALETTE.tealBright : PALETTE.indigo;
            svg.appendChild(
                svgEl("circle", {
                    cx: t.x + t.w - (twoRows ? 6 : 9),
                    cy: t.y + (twoRows ? 6 : 9),
                    r: twoRows ? 2.6 : 3.2,
                    fill: dotColor,
                })
            );
        }

        const valStr = String(item.val);
        const baseSize = twoRows ? 13 : n <= 7 ? 19 : 15;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: t.cx,
                    y: t.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, t.w - 12, baseSize, 9, true),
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
                    x: t.cx,
                    y: t.y + t.h + idxOffsetY,
                    fill: isSwap ? activeTone.fg : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": twoRows ? 9.5 : 10.5,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                twoRows ? `${idx}` : `i=${idx}`
            )
        );
    }

    // Swap Arc & Pointer Pills
    if (swapPair && swapPair[0] !== swapPair[1]) {
        const [l, r] = swapPair;
        const tl = tiles[l];
        const tr = tiles[r];
        const arcGroup = svgEl("g");
        const label = `swap(${l}, ${r})`;
        const pw = Math.max(82, Math.ceil(estTextWidth(label, 10.5, true) + 20));

        if (tl.row === tr.row) {
            const p0 = [tl.cx, tl.y - 2];
            const p2 = [tr.cx, tr.y - 2];
            const ctrlY = Math.max(arrY + 34, tl.y - 46);
            const p1 = [(p0[0] + p2[0]) / 2, ctrlY];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            arcGroup.appendChild(svgEl("path", { d, fill: "none", stroke: activeTone.glow, "stroke-width": 7, "stroke-linecap": "round" }));
            arcGroup.appendChild(svgEl("path", { d, fill: "none", stroke: activeTone.border, "stroke-width": 2.4, "stroke-linecap": "round" }));
            arcGroup.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 3.8, fill: activeTone.border }));
            arcGroup.appendChild(svgEl("circle", { cx: p2[0], cy: p2[1], r: 3.8, fill: activeTone.border }));
            const mid = quadBezierPoint(p0, p1, p2, 0.5);
            drawPill(arcGroup, mid[0], mid[1], pw, 20, label, {
                fill: activeTone.fill,
                border: activeTone.border,
                fg: activeTone.fg,
                fontFamily: FONT_MONO,
                fontSize: 10.2,
                fontWeight: 700,
            });
        } else {
            const p0 = [tl.cx, tl.y + tl.h + 2];
            const p2 = [tr.cx, tr.y - 2];
            const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            arcGroup.appendChild(svgEl("path", { d, fill: "none", stroke: activeTone.glow, "stroke-width": 6, "stroke-linecap": "round" }));
            arcGroup.appendChild(svgEl("path", { d, fill: "none", stroke: activeTone.border, "stroke-width": 2.2, "stroke-linecap": "round" }));
            const mid = quadBezierPoint(p0, p1, p2, 0.5);
            drawPill(arcGroup, mid[0], mid[1], pw, 20, label, {
                fill: activeTone.fill,
                border: activeTone.border,
                fg: activeTone.fg,
                fontFamily: FONT_MONO,
                fontSize: 10.2,
                fontWeight: 700,
            });
        }
        svg.appendChild(arcGroup);
    }

    // 2. Three-Phase Pipeline Card
    const cardW = 276;
    const cardGap = 14;
    const phases = [
        { num: 1, title: "1. REVERSE ALL", code: `reverse(0, ${n})`, sub: "Last k move to front (reversed)", tone: "brass" },
        { num: 2, title: "2. REVERSE FIRST k", code: `reverse(0, ${k})`, sub: `Restore order of [0..${Math.max(0, k - 1)}]`, tone: "teal" },
        { num: 3, title: "3. REVERSE REST", code: `reverse(${k}, ${n})`, sub: `Restore order of [${k}..${n - 1}]`, tone: "indigo" },
    ];
    phases.forEach((p, idx) => {
        const px = 32 + idx * (cardW + cardGap);
        const isDone = snap.donePhases.includes(p.num);
        const isCurr = phase === p.num && !snap.complete;
        const tone = TONES[p.tone];
        const outline = isDone ? PALETTE.emerald : isCurr ? tone.border : PALETTE.border;
        const fill = isDone ? PALETTE.emeraldBg : isCurr ? tone.fill : PALETTE.card;
        drawCard(svg, px, phaseY, cardW, phaseH, outline, isCurr || isDone ? 1.8 : 1.3, fill, 11);

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: px + 18,
                    y: phaseY + 22,
                    fill: isDone ? PALETTE.emerald : isCurr ? tone.fg : PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 10.5,
                    "font-weight": 700,
                    "letter-spacing": "0.06em",
                    "dominant-baseline": "central",
                },
                p.title
            )
        );
        if (isDone) {
            drawVectorIcon(svg, px + cardW - 22, phaseY + 22, "check", PALETTE.emerald, 0.9);
        } else if (isCurr) {
            drawPill(svg, px + cardW - 44, phaseY + 22, 58, 18, "ACTIVE", {
                fill: tone.glow,
                border: tone.border,
                fg: tone.fg,
                fontSize: 8.8,
            });
        }
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: px + 18,
                    y: phaseY + 52,
                    fill: isDone || isCurr ? PALETTE.text : PALETTE.textMuted,
                    "font-family": FONT_MONO,
                    "font-size": 14,
                    "font-weight": 700,
                    "dominant-baseline": "central",
                },
                p.code
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: px + 18,
                    y: phaseY + 76,
                    fill: isDone ? PALETTE.emerald : PALETTE.textSubtle,
                    "font-family": FONT_UI,
                    "font-size": 10.8,
                    "dominant-baseline": "central",
                },
                k === 0 ? "skipped (k == 0)" : p.sub
            )
        );
    });

    // 3. Bottom Summary Card
    const retCy = retY + 32;
    drawCard(svg, 32, retY, 856, 64, snap.complete ? PALETTE.emerald : PALETTE.border, snap.complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" },
            "STATE"
        )
    );
    const outStr = `[${items.map((x) => x.val).join(", ")}]`;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 112,
                y: retCy,
                fill: snap.complete ? PALETTE.emerald : PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(outStr, 460, 14, 9.5, true),
                "font-weight": 700,
                "dominant-baseline": "central",
            },
            outStr
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 868,
                y: retCy,
                fill: snap.complete ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.footerRight, 290, 11.5, 9, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            snap.footerRight
        )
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
                    host.appendChild(renderRotateSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 189,
    title: "189. Rotate Array — Three Reversals",
    subtitle: "Reduces `k %= n`, then reverses `[0, n)`, `[0, k)`, and `[k, n)` in place using $O(1)$ extra space.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 3, 4, 5, 6, 7], k: 3 } },
        { name: "Wrap (k > n)", input: { nums: [-1, -100, 3, 99], k: 6 } },
        { name: "No-op (k % n = 0)", input: { nums: [10, 20, 30, 40], k: 8 } },
        { name: "Wrapped Layout", input: { nums: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], k: 5 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 2, 3, 4, 5, 6, 7" },
        { key: "k", label: "k (non-negative steps)", type: "number", min: 0, placeholder: "3" },
    ],
    code: [
        "int n = nums.size();",
        "k %= n;",
        "",
        "if (k == 0)",
        "    return;",
        "",
        "reverse(begin(nums), end(nums));",
        "reverse(begin(nums), begin(nums) + k);",
        "reverse(begin(nums) + k, end(nums));",
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 8);
        const nums = Array.from({ length: n }, () => Math.floor(Math.random() * 40) - 10);
        const k = Math.floor(Math.random() * (n * 2));
        return { nums, k };
    },
    trace(input) {
        const nums = input?.nums;
        const kRaw = input?.k;

        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 24) {
            throw new Error("Please enter at most 24 elements for clear visualization.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (!Number.isInteger(kRaw) || kRaw < 0) {
            throw new Error("k must be a non-negative integer.");
        }

        const n = nums.length;
        const k = kRaw % n;
        const items = nums.map((val, idx) => ({
            val,
            group: idx >= n - k ? "tail" : "head",
        }));
        const clone = () => items.map((x) => ({ ...x }));
        const steps = [];

        steps.push(
            makeStep(
                `Reduce k = ${kRaw} % ${n} = ${k}`,
                `Rotating right by ${kRaw} equals rotating right by ${k}. The last ${k} elements (teal dot) belong at the front.`,
                {
                    items: clone(),
                    kRaw,
                    k,
                    phase: 0,
                    donePhases: [],
                    activeRange: null,
                    swapPair: null,
                    complete: false,
                    badgeText: "REDUCE k",
                    badgeTone: "brass",
                    badgeIcon: null,
                    footerRight: `O(n) time  |  O(1) space`,
                }
            )
        );

        if (k === 0) {
            steps.push(
                makeStep(
                    "k == 0 -> return immediately",
                    `Since ${kRaw} is a multiple of ${n}, the array is already in its final rotated order.`,
                    {
                        items: clone(),
                        kRaw,
                        k,
                        phase: 0,
                        donePhases: [],
                        activeRange: null,
                        swapPair: null,
                        complete: true,
                        badgeText: "NO-OP",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        footerRight: "Returned early (0 swaps)",
                    }
                )
            );
            Object.assign(steps.at(-1), { result: nums.slice(), computationComplete: true, playbackTruncated: false });
            return steps;
        }

        const runReverse = (phaseNum, lo, hi, label, tone, doneBefore) => {
            if (lo >= hi) {
                steps.push(
                    makeStep(
                        `Phase ${phaseNum}: ${label} (length <= 1)`,
                        `Range [${lo}..${hi}] has at most one element, so no swaps are needed.`,
                        {
                            items: clone(),
                            kRaw,
                            k,
                            phase: phaseNum,
                            donePhases: [...doneBefore, phaseNum],
                            activeRange: [lo, hi],
                            swapPair: null,
                            complete: false,
                            badgeText: `PHASE ${phaseNum}`,
                            badgeTone: tone,
                            badgeIcon: "check",
                            footerRight: `0 swaps in [${lo}..${hi}]`,
                        }
                    )
                );
                return;
            }

            let left = lo;
            let right = hi;
            let swapCount = 0;
            while (left < right) {
                const a = items[left].val;
                const b = items[right].val;
                [items[left], items[right]] = [items[right], items[left]];
                swapCount += 1;
                steps.push(
                    makeStep(
                        `Phase ${phaseNum}: swap(${left}, ${right})`,
                        `${label}: swapped ${a} and ${b} at indices ${left} and ${right}.`,
                        {
                            items: clone(),
                            kRaw,
                            k,
                            phase: phaseNum,
                            donePhases: [...doneBefore],
                            activeRange: [lo, hi],
                            swapPair: [left, right],
                            complete: false,
                            badgeText: `PHASE ${phaseNum}`,
                            badgeTone: tone,
                            badgeIcon: "right",
                            footerRight: `swaps in phase: ${swapCount}`,
                        }
                    )
                );
                left += 1;
                right -= 1;
            }

            steps.push(
                makeStep(
                    `Phase ${phaseNum} complete: ${label}`,
                    `Segment [${lo}..${hi}] is now reversed after ${swapCount} swap${swapCount === 1 ? "" : "s"}.`,
                    {
                        items: clone(),
                        kRaw,
                        k,
                        phase: phaseNum,
                        donePhases: [...doneBefore, phaseNum],
                        activeRange: [lo, hi],
                        swapPair: null,
                        complete: false,
                        badgeText: `PHASE ${phaseNum} DONE`,
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        footerRight: `${label} finished`,
                    }
                )
            );
        };

        runReverse(1, 0, n - 1, `reverse(0, ${n})`, "brass", []);
        runReverse(2, 0, k - 1, `reverse(0, ${k})`, "teal", [1]);
        runReverse(3, k, n - 1, `reverse(${k}, ${n})`, "indigo", [1, 2]);

        steps.push(
            makeStep(
                "Rotation complete",
                `All three reversals finished in place. Rotated right by ${k} step${k === 1 ? "" : "s"}.`,
                {
                    items: clone(),
                    kRaw,
                    k,
                    phase: 3,
                    donePhases: [1, 2, 3],
                    activeRange: null,
                    swapPair: null,
                    complete: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    footerRight: "O(n) time  |  O(1) space",
                }
            )
        );

        Object.assign(steps.at(-1), { result: items.map((item) => item.val), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
