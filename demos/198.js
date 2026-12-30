/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #198: House Robber.
 * Grounded strictly in `0/198. House Robber.md`:
 *   - int numHouses = nums.size();
 *   - vector<int> dp(numHouses + 2, 0);
 *   - for (int i = 0; i < numHouses; ++i)
 *       dp[i + 2] = max(dp[i] + nums[i], dp[i + 1]);
 *   - return dp[numHouses + 1];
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

function computeRowLayout(count, cardY, baseTopPad, tileH, rowGap, maxSingle) {
    if (count <= maxSingle) {
        const gap = count <= 6 ? 18 : count <= 9 ? 11 : 7;
        const tileW = Math.min(84, Math.floor((808 - (count - 1) * gap) / count));
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + baseTopPad;
        const slots = Array.from({ length: count }, (_, idx) => {
            const x = startX + idx * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        });
        return { slots, extraH: 0, twoRows: false };
    }

    const perRow = Math.ceil(count / 2);
    const gap = 7;
    const tileW = Math.min(68, Math.floor((812 - (perRow - 1) * gap) / perRow));
    const slots = [];
    for (let r = 0; r < 2; r += 1) {
        const sIdx = r * perRow;
        const eIdx = Math.min(count, sIdx + perRow);
        const rowCnt = eIdx - sIdx;
        const totalW = rowCnt * tileW + (rowCnt - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + baseTopPad + r * (tileH + rowGap);
        for (let idx = sIdx; idx < eIdx; idx += 1) {
            const local = idx - sIdx;
            const x = startX + local * (tileW + gap);
            slots.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r });
        }
    }
    return { slots, extraH: tileH + rowGap, twoRows: true };
}

function reconstructOptimal(nums, dp) {
    const chosen = new Set();
    let i = nums.length - 1;
    while (i >= 0) {
        if (dp[i] + nums[i] >= dp[i + 1]) {
            chosen.add(i);
            i -= 2;
        } else {
            i -= 1;
        }
    }
    return chosen;
}

function renderHouseRobberSvg(snap) {
    const { nums, dp, activeIdx, robVal, skipVal, choice, filledUpTo, complete, chosenSet } = snap;
    const n = nums.length;
    const dpLen = n + 2;

    const streetY = 58;
    const houseLayout = computeRowLayout(n, streetY, 62, 54, 40, 10);
    const streetH = 148 + houseLayout.extraH;

    const cmpY = streetY + streetH + 12;
    const cmpH = 92;

    const dpY = cmpY + cmpH + 12;
    const dpLayout = computeRowLayout(dpLen, dpY, 68, 48, 42, 12);
    const dpH = 148 + dpLayout.extraH;

    const retY = dpY + dpH + 12;
    const totalH = retY + 62 + 22;

    const svg = createAtelierCanvas(920, totalH, `House Robber state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "198. House Robber",
        subtitle: `|  ${n} houses  |  Padded 1D DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Street of Houses Card
    drawCard(svg, 32, streetY, 856, streetH);
    svg.appendChild(
        svgEl("text", { x: 52, y: streetY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "nums")
    );
    svg.appendChild(
        svgEl("text", { x: 100, y: streetY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, "(street of houses — no two adjacent)")
    );

    for (let i = 0; i < n; i += 1) {
        const s = houseLayout.slots[i];
        const isActive = activeIdx === i;
        const isChosen = complete && chosenSet.has(i);
        const isBlockedAdj = activeIdx !== null && i === activeIdx - 1;

        let bodyFill = PALETTE.cardInner;
        let roofFill = "#1b2735";
        let stroke = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isChosen) {
            svg.appendChild(svgEl("rect", { x: s.x - 4, y: s.y - 12, width: s.w + 8, height: s.h + 16, rx: 10, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            bodyFill = PALETTE.emeraldBg;
            roofFill = PALETTE.emeraldGlow;
            stroke = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.0;
        } else if (isActive) {
            const tone = choice === "rob" ? TONES.emerald : TONES.brass;
            svg.appendChild(svgEl("rect", { x: s.x - 4, y: s.y - 12, width: s.w + 8, height: s.h + 16, rx: 10, fill: "none", stroke: tone.glow, "stroke-width": 4 }));
            bodyFill = tone.fill;
            roofFill = tone.glow;
            stroke = tone.border;
            fg = tone.fg;
            bw = 2.0;
        } else if (isBlockedAdj) {
            bodyFill = PALETTE.crimsonBg;
            roofFill = PALETTE.crimsonGlow;
            stroke = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.4;
        } else if (complete) {
            bodyFill = PALETTE.cardInner;
            stroke = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        // Crisp house roof triangle
        const roofPeakY = s.y - 11;
        const roofPts = `${s.x - 3},${s.y + 4} ${s.cx},${roofPeakY} ${s.x + s.w + 3},${s.y + 4}`;
        svg.appendChild(svgEl("polygon", { points: roofPts, fill: roofFill, stroke, "stroke-width": bw, "stroke-linejoin": "round" }));
        svg.appendChild(svgEl("rect", { x: s.x, y: s.y + 3, width: s.w, height: s.h - 3, rx: 5, fill: bodyFill, stroke, "stroke-width": bw }));

        const valStr = `$${nums[i]}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: s.cx,
                    y: s.y + 3 + (s.h - 3) / 2,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, s.w - 10, houseLayout.twoRows ? 13 : 16, 9, true),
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
                    x: s.cx,
                    y: s.y + s.h + 13,
                    fill: isChosen ? PALETTE.emerald : isActive ? PALETTE.brassBright : isBlockedAdj ? PALETTE.crimsonBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                isChosen ? `i=${i} *` : isBlockedAdj ? `adj` : `i=${i}`
            )
        );
    }

    if (activeIdx !== null) {
        const t = houseLayout.slots[activeIdx];
        drawPill(svg, t.cx, t.y - 28, 52, 18, `i = ${activeIdx}`, {
            fill: choice === "rob" ? PALETTE.emeraldBg : PALETTE.brassBg,
            border: choice === "rob" ? PALETTE.emerald : PALETTE.brass,
            fg: choice === "rob" ? PALETTE.emerald : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
        });
    }

    // 2. Decision Comparison Card
    const leftWin = choice === "rob";
    const rightWin = choice === "skip";

    drawCard(
        svg,
        32,
        cmpY,
        416,
        cmpH,
        leftWin ? PALETTE.emerald : activeIdx !== null ? PALETTE.borderStrong : PALETTE.border,
        leftWin ? 1.8 : 1.3,
        leftWin ? PALETTE.emeraldBg : PALETTE.card,
        11
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: cmpY + 22, fill: leftWin ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPTION A: ROB HOUSE i")
    );
    if (leftWin) {
        drawPill(svg, 392, cmpY + 22, 82, 20, "WINNER", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.72, fontSize: 9.2 });
    }
    const robExpr = activeIdx !== null ? `dp[${activeIdx}] + nums[${activeIdx}] = ${dp[activeIdx]} + ${nums[activeIdx]} = ${robVal}` : "dp[i] + nums[i]";
    svg.appendChild(
        svgEl("text", { x: 52, y: cmpY + 56, fill: leftWin ? PALETTE.emerald : activeIdx !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(robExpr, 376, 15, 10, true), "font-weight": 700, "dominant-baseline": "central" }, robExpr)
    );

    drawCard(
        svg,
        472,
        cmpY,
        416,
        cmpH,
        rightWin ? PALETTE.teal : activeIdx !== null ? PALETTE.borderStrong : PALETTE.border,
        rightWin ? 1.8 : 1.3,
        rightWin ? PALETTE.tealBg : PALETTE.card,
        11
    );
    svg.appendChild(
        svgEl("text", { x: 492, y: cmpY + 22, fill: rightWin ? PALETTE.tealBright : PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPTION B: SKIP HOUSE i")
    );
    if (rightWin) {
        drawPill(svg, 832, cmpY + 22, 82, 20, "WINNER", { fill: PALETTE.tealGlow, border: PALETTE.teal, fg: PALETTE.tealBright, icon: "check", iconScale: 0.72, fontSize: 9.2 });
    }
    const skipExpr = activeIdx !== null ? `dp[${activeIdx + 1}] = ${skipVal}` : "dp[i + 1]";
    svg.appendChild(
        svgEl("text", { x: 492, y: cmpY + 56, fill: rightWin ? PALETTE.tealBright : activeIdx !== null ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(skipExpr, 376, 15, 10, true), "font-weight": 700, "dominant-baseline": "central" }, skipExpr)
    );

    // 3. Padded DP Array Card
    drawCard(svg, 32, dpY, 856, dpH);
    svg.appendChild(
        svgEl("text", { x: 52, y: dpY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "dp")
    );
    svg.appendChild(
        svgEl("text", { x: 82, y: dpY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(size = n + 2 = ${dpLen}  |  dp[0], dp[1] are 0 padding)`)
    );

    const activeDpIdx = activeIdx !== null ? activeIdx + 2 : null;

    for (let k = 0; k < dpLen; k += 1) {
        const s = dpLayout.slots[k];
        const isPad = k < 2;
        const isTarget = activeDpIdx === k;
        const isRobSrc = activeIdx !== null && k === activeIdx;
        const isSkipSrc = activeIdx !== null && k === activeIdx + 1;
        const isFilled = k <= filledUpTo;
        const isFinal = complete && k === n + 1;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isFinal) {
            svg.appendChild(svgEl("rect", { x: s.x - 3.5, y: s.y - 3.5, width: s.w + 7, height: s.h + 7, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isTarget) {
            const tone = leftWin ? TONES.emerald : TONES.teal;
            svg.appendChild(svgEl("rect", { x: s.x - 3.5, y: s.y - 3.5, width: s.w + 7, height: s.h + 7, rx: 11, fill: "none", stroke: tone.glow, "stroke-width": 3.5 }));
            fill = tone.fill;
            border = tone.border;
            fg = tone.fg;
            bw = 2.1;
        } else if (isRobSrc) {
            fill = leftWin ? PALETTE.emeraldBg : PALETTE.card;
            border = leftWin ? PALETTE.emerald : PALETTE.borderStrong;
            fg = leftWin ? PALETTE.emerald : PALETTE.textMuted;
            bw = 1.6;
        } else if (isSkipSrc) {
            fill = rightWin ? PALETTE.tealBg : PALETTE.card;
            border = rightWin ? PALETTE.teal : PALETTE.borderStrong;
            fg = rightWin ? PALETTE.tealBright : PALETTE.textMuted;
            bw = 1.6;
        } else if (isPad) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.indigo;
        } else if (isFilled) {
            fill = PALETTE.card;
            border = PALETTE.borderStrong;
            fg = PALETTE.text;
        }

        svg.appendChild(svgEl("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx: 8, fill, stroke: border, "stroke-width": bw }));

        const txt = isFilled ? String(dp[k]) : "-";
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: s.cx,
                    y: s.cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(txt, s.w - 10, dpLayout.twoRows ? 13 : 16, 9, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                txt
            )
        );

        svg.appendChild(
            svgEl(
                "text",
                {
                    x: s.cx,
                    y: s.y + s.h + 13,
                    fill: isTarget ? PALETTE.emerald : isPad ? PALETTE.indigo : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9.8,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                isPad ? `dp[${k}]*` : `${k}`
            )
        );
    }

    // Bezier transition arcs on DP row
    if (activeIdx !== null) {
        const sRob = dpLayout.slots[activeIdx];
        const sSkip = dpLayout.slots[activeIdx + 1];
        const sDst = dpLayout.slots[activeIdx + 2];

        const drawArc = (src, dst, isWin, color, glow, arcLift, label) => {
            if (src.row !== dst.row) return;
            const p0 = [src.cx, src.y - 2];
            const p2 = [dst.cx + (src === sRob ? -6 : 6), dst.y - 2];
            const p1 = [(p0[0] + p2[0]) / 2, Math.min(src.y, dst.y) - arcLift];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            if (isWin) {
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: glow, "stroke-width": 6, "stroke-linecap": "round" }));
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.3, "stroke-linecap": "round" }));
                drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, color, 8, 4.3);
            } else {
                svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.borderStrong, "stroke-width": 1.6, "stroke-dasharray": "4 4", "stroke-linecap": "round" }));
                drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, PALETTE.borderStrong, 7, 3.8);
            }
            if (isWin && label) {
                const mid = quadBezierPoint(p0, p1, p2, 0.5);
                const pw = Math.max(56, Math.ceil(estTextWidth(label, 9.5, true) + 16));
                drawPill(svg, mid[0], mid[1] - 2, pw, 17, label, {
                    fill: leftWin ? PALETTE.emeraldBg : PALETTE.tealBg,
                    border: color,
                    fg: color,
                    fontFamily: FONT_MONO,
                    fontSize: 9.5,
                    fontWeight: 700,
                });
            }
        };

        drawArc(sRob, sDst, leftWin, PALETTE.emerald, PALETTE.emeraldGlow, 46, `+${nums[activeIdx]}`);
        drawArc(sSkip, sDst, rightWin, PALETTE.tealBright, PALETTE.tealGlow, 24, "skip");
    }

    // 4. Return Card
    const retCy = retY + 31;
    drawCard(svg, 32, retY, 856, 62, complete ? PALETTE.emerald : PALETTE.border, complete ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, `dp[${n + 1}]`)
    );

    const ansText = complete ? `$${dp[n + 1]}` : "?";
    drawPill(svg, 260, retCy, 118, 34, ansText, {
        fill: complete ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: complete ? PALETTE.emerald : PALETTE.borderStrong,
        fg: complete ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 17,
        fontWeight: 700,
        icon: complete ? "check" : null,
    });

    svg.appendChild(
        svgEl(
            "text",
            {
                x: 868,
                y: retCy,
                fill: complete ? PALETTE.emerald : PALETTE.textSubtle,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(snap.footerRight, 500, 11.5, 9, true),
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
                    host.appendChild(renderHouseRobberSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 198,
    title: "198. House Robber — Padded 1D DP",
    subtitle: "Uses `dp(n + 2, 0)` with two leading zeros so every house applies `dp[i + 2] = max(dp[i] + nums[i], dp[i + 1])`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 3, 1] } },
        { name: "Example 2", input: { nums: [2, 7, 9, 3, 1] } },
        { name: "Skip Two Houses", input: { nums: [2, 1, 1, 2] } },
        { name: "Longer Street", input: { nums: [6, 7, 1, 30, 8, 2, 4, 15] } },
    ],
    fields: [
        { key: "nums", label: "nums (non-negative house values)", type: "array", placeholder: "2, 7, 9, 3, 1" },
    ],
    code: [
        "int numHouses = nums.size();",
        "vector<int> dp(numHouses + 2, 0);",
        "",
        "for (int i = 0; i < numHouses; ++i) {",
        "    dp[i + 2] = max(dp[i] + nums[i], dp[i + 1]);",
        "}",
        "",
        "return dp[numHouses + 1];",
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 6);
        const nums = Array.from({ length: n }, () => Math.floor(Math.random() * 25));
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 20) {
            throw new Error("Please enter at most 20 houses for clear visualization.");
        }
        if (!nums.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("All house values in nums must be non-negative integers.");
        }

        const n = nums.length;
        const dp = new Array(n + 2).fill(0);
        const steps = [];

        steps.push(
            makeStep(
                `Initialize dp(${n + 2}, 0)`,
                "Two leading zeros (`dp[0] = 0`, `dp[1] = 0`) act as padding before house 0.",
                {
                    nums,
                    dp: [...dp],
                    activeIdx: null,
                    robVal: null,
                    skipVal: null,
                    choice: null,
                    filledUpTo: 1,
                    complete: false,
                    chosenSet: new Set(),
                    badgeText: "INIT DP",
                    badgeTone: "indigo",
                    badgeIcon: null,
                    footerRight: "O(n) time  |  O(n) space",
                }
            )
        );

        for (let i = 0; i < n; i += 1) {
            const robVal = dp[i] + nums[i];
            const skipVal = dp[i + 1];
            const choice = robVal >= skipVal ? "rob" : "skip";
            dp[i + 2] = Math.max(robVal, skipVal);

            steps.push(
                makeStep(
                    `i = ${i}: ${choice === "rob" ? "ROB" : "SKIP"} -> dp[${i + 2}] = ${dp[i + 2]}`,
                    choice === "rob"
                        ? `Robbing house ${i} yields \`${dp[i]} + ${nums[i]} = ${robVal}\` >= skip \`${skipVal}\`.`
                        : `Skipping house ${i} keeps \`${skipVal}\` > rob \`${dp[i]} + ${nums[i]} = ${robVal}\`.`,
                    {
                        nums,
                        dp: [...dp],
                        activeIdx: i,
                        robVal,
                        skipVal,
                        choice,
                        filledUpTo: i + 2,
                        complete: false,
                        chosenSet: new Set(),
                        badgeText: choice === "rob" ? "ROB HOUSE" : "SKIP HOUSE",
                        badgeTone: choice === "rob" ? "emerald" : "teal",
                        badgeIcon: "check",
                        footerRight: `dp[${i + 2}] = max(${robVal}, ${skipVal}) = ${dp[i + 2]}`,
                    }
                )
            );
        }

        const chosenSet = reconstructOptimal(nums, dp);
        const pickedList = [...chosenSet].sort((a, b) => a - b);

        steps.push(
            makeStep(
                `Return dp[${n + 1}] = ${dp[n + 1]}`,
                `Maximum loot is $${dp[n + 1]} (e.g., robbing house${pickedList.length === 1 ? "" : "s"} ${pickedList.map((idx) => `#${idx}`).join(", ")}).`,
                {
                    nums,
                    dp: [...dp],
                    activeIdx: null,
                    robVal: null,
                    skipVal: null,
                    choice: null,
                    filledUpTo: n + 1,
                    complete: true,
                    chosenSet,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    footerRight: `picked: [${pickedList.map((idx) => `i=${idx}`).join(", ")}]`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: dp[n + 1], computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
