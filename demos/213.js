/**
 * Interactive atelier SVG visualizer for LeetCode #213: House Robber II.
 * Grounded strictly in `0/213. House Robber II.md`:
 *   - Direct base cases for n == 1, n == 2, n == 3.
 *   - Pass 1 (skip last): dp[1] = nums[0]; i = 2..n-1; skipLastMax = dp[n - 1].
 *   - Pass 2 (skip first): dp[1] = 0; i = 2..n; skipFirstMax = dp[n].
 *   - return max(skipLastMax, skipFirstMax).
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderHouseRobberSvg(snap) {
    const { nums } = snap;
    const n = nums.length;
    const mainY = 58;
    const mainH = 316;
    const dpY = mainY + mainH + 12;
    const dpH = 114;
    const retY = dpY + dpH + 12;
    const totalH = retY + 62 + 18;

    const svg = createAtelierCanvas(920, totalH, `House Robber II: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "213. House Robber II",
        subtitle: `|  Circular street (n = ${n})  |  Two linear DP passes`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Left Card: Circular House Ring
    const cx = 232;
    const cy = mainY + 168;
    const ringR = n <= 6 ? 104 : 112;
    drawCard(svg, 32, mainY, 400, mainH);
    svg.appendChild(svgEl("text", { x: 52, y: mainY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CIRCULAR NEIGHBORHOOD"));
    drawPill(svg, 360, mainY + 20, 120, 22, snap.passTag || "INIT", {
        fill: (TONES[snap.passTone] || TONES.neutral).fill,
        border: (TONES[snap.passTone] || TONES.neutral).border,
        fg: (TONES[snap.passTone] || TONES.neutral).fg,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });

    // Node coordinates around circle starting at 12 o'clock
    const housePos = Array.from({ length: n }, (_, i) => {
        const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
        return { x: cx + ringR * Math.cos(ang), y: cy + ringR * Math.sin(ang) };
    });

    // Ring edges
    for (let i = 0; i < n; i += 1) {
        const j = (i + 1) % n;
        if (n === 1) break;
        const isWrapEdge = i === n - 1 && j === 0 && n > 1;
        svg.appendChild(
            svgEl("line", {
                x1: housePos[i].x,
                y1: housePos[i].y,
                x2: housePos[j].x,
                y2: housePos[j].y,
                stroke: isWrapEdge ? PALETTE.crimson : PALETTE.borderStrong,
                "stroke-width": isWrapEdge ? 2.1 : 1.5,
                "stroke-dasharray": isWrapEdge ? "5 4" : null,
            })
        );
        if (isWrapEdge && n > 2) {
            const mx = (housePos[i].x + housePos[j].x) / 2;
            const my = (housePos[i].y + housePos[j].y) / 2;
            drawVectorIcon(svg, mx, my, "cross", PALETTE.crimsonBright, 0.8);
        }
    }

    // Center summary badge
    svg.appendChild(
        svgEl(
            "text",
            { x: cx, y: cy - 8, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
            snap.centerTop || "0 & n-1"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: cx, y: cy + 10, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" },
            snap.centerBot || "cannot both rob"
        )
    );

    const nodeR = n <= 6 ? 24 : n <= 10 ? 20 : 17;
    const chosenSet = new Set(snap.chosenHouses || []);
    for (let i = 0; i < n; i += 1) {
        const p = housePos[i];
        const isExcluded = snap.excludedIdx === i;
        const isCur = snap.curHouse === i;
        const isChosen = chosenSet.has(i);
        const isSkipped = snap.pass === 1 && i < (snap.curHouse ?? -1) && !isChosen && snap.showPassPicks;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.6;

        if (isExcluded) {
            fill = PALETTE.bg;
            border = PALETTE.crimson;
            fg = PALETTE.textSubtle;
            bw = 1.4;
        } else if (isCur) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.5;
        } else if (isChosen) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isSkipped) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        svg.appendChild(
            svgEl("circle", {
                cx: p.x,
                cy: p.y,
                r: nodeR,
                fill,
                stroke: border,
                "stroke-width": bw,
                "stroke-dasharray": isExcluded ? "3 3" : null,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: p.x, y: p.y - 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(nums[i]), nodeR * 1.45, 13.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                String(nums[i])
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: p.x, y: p.y + nodeR + 10, fill: isExcluded ? PALETTE.crimsonBright : isCur ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" },
                isExcluded ? `#${i} off` : `#${i}`
            )
        );
    }

    // Right Card: Transition Recurrence & Pass Totals
    const rx = 448;
    const rw = 440;
    drawCard(svg, rx, mainY, rw, mainH);
    svg.appendChild(svgEl("text", { x: rx + 20, y: mainY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURRENCE DECISION"));

    // Formula header
    drawCard(svg, rx + 20, mainY + 42, rw - 40, 42, PALETTE.borderStrong, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(
        svgEl(
            "text",
            { x: rx + rw / 2, y: mainY + 63, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 12.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
            snap.formulaText || "dp[i] = max(dp[i-2] + nums[i-1], dp[i-1])"
        )
    );

    // Two candidate cards: ROB vs SKIP
    const cw = (rw - 54) / 2;
    const candY = mainY + 100;
    const robWin = snap.choice === "rob";
    const skipWin = snap.choice === "skip";

    drawCard(svg, rx + 20, candY, cw, 96, robWin ? PALETTE.emerald : PALETTE.border, robWin ? 2 : 1.3, robWin ? PALETTE.emeraldBg : PALETTE.cardInner, 10);
    svg.appendChild(svgEl("text", { x: rx + 20 + cw / 2, y: candY + 20, fill: robWin ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "text-anchor": "middle", "dominant-baseline": "central" }, "ROB HOUSE"));
    svg.appendChild(svgEl("text", { x: rx + 20 + cw / 2, y: candY + 48, fill: robWin ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": 22, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.robVal !== null ? String(snap.robVal) : "-"));
    svg.appendChild(svgEl("text", { x: rx + 20 + cw / 2, y: candY + 76, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.robExpr || "dp[i-2] + nums[i-1]", cw - 16, 10.2, 8.2, true), "text-anchor": "middle", "dominant-baseline": "central" }, snap.robExpr || "dp[i-2] + nums[i-1]"));

    const sx = rx + 34 + cw;
    drawCard(svg, sx, candY, cw, 96, skipWin ? PALETTE.teal : PALETTE.border, skipWin ? 2 : 1.3, skipWin ? PALETTE.tealBg : PALETTE.cardInner, 10);
    svg.appendChild(svgEl("text", { x: sx + cw / 2, y: candY + 20, fill: skipWin ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10, "font-weight": 700, "letter-spacing": "0.06em", "text-anchor": "middle", "dominant-baseline": "central" }, "SKIP HOUSE"));
    svg.appendChild(svgEl("text", { x: sx + cw / 2, y: candY + 48, fill: skipWin ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 22, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.skipVal !== null ? String(snap.skipVal) : "-"));
    svg.appendChild(svgEl("text", { x: sx + cw / 2, y: candY + 76, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.skipExpr || "dp[i-1]", cw - 16, 10.2, 8.2, true), "text-anchor": "middle", "dominant-baseline": "central" }, snap.skipExpr || "dp[i-1]"));

    // Pass comparison boxes
    const compY = mainY + 214;
    drawCard(svg, rx + 20, compY, cw, 74, snap.winnerPass === 1 ? PALETTE.emerald : PALETTE.brass, snap.winnerPass === 1 ? 2 : 1.3, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: rx + 20 + cw / 2, y: compY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, "skipLastMax (0..n-2)"));
    svg.appendChild(svgEl("text", { x: rx + 20 + cw / 2, y: compY + 48, fill: snap.skipLastMax !== null ? (snap.winnerPass === 1 ? PALETTE.emerald : PALETTE.brassBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 20, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.skipLastMax !== null ? String(snap.skipLastMax) : "?"));

    drawCard(svg, sx, compY, cw, 74, snap.winnerPass === 2 ? PALETTE.emerald : PALETTE.teal, snap.winnerPass === 2 ? 2 : 1.3, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: sx + cw / 2, y: compY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, "skipFirstMax (1..n-1)"));
    svg.appendChild(svgEl("text", { x: sx + cw / 2, y: compY + 48, fill: snap.skipFirstMax !== null ? (snap.winnerPass === 2 ? PALETTE.emerald : PALETTE.tealBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 20, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.skipFirstMax !== null ? String(snap.skipFirstMax) : "?"));

    // Middle Bottom Card: DP Tape
    drawCard(svg, 32, dpY, 856, dpH);
    svg.appendChild(svgEl("text", { x: 52, y: dpY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, `dp[0..${n}]`));
    svg.appendChild(svgEl("text", { x: 868, y: dpY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, snap.dpLabel || "ready"));

    const count = n + 1;
    const gap = count > 10 ? 4 : 8;
    const tileW = Math.min(72, Math.floor((812 - (count - 1) * gap) / count));
    const totalTW = count * tileW + (count - 1) * gap;
    const startX = (920 - totalTW) / 2;
    const ty = dpY + 40;

    for (let i = 0; i < count; i += 1) {
        const x = startX + i * (tileW + gap);
        const isTarget = snap.dpIdx === i;
        const isPrev1 = snap.dpIdx !== null && i === snap.dpIdx - 1;
        const isPrev2 = snap.dpIdx !== null && i === snap.dpIdx - 2;
        const val = snap.dp[i];

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = val === null ? PALETTE.textSubtle : PALETTE.text;
        let bw = 1.2;

        if (isTarget) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.2;
        } else if (isPrev1) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.8;
        } else if (isPrev2) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.8;
        }

        drawCard(svg, x, ty, tileW, 44, border, bw, fill, 8);
        svg.appendChild(
            svgEl(
                "text",
                { x: x + tileW / 2, y: ty + 22, fill: fg, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                val === null ? "-" : String(val)
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: x + tileW / 2, y: ty + 56, fill: isTarget ? PALETTE.brassBright : isPrev1 ? PALETTE.tealBright : isPrev2 ? PALETTE.indigo : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" },
                `dp[${i}]`
            )
        );
    }

    // Bottom Return Card
    const retCy = retY + 31;
    const done = snap.finalAns !== null;
    drawCard(svg, 32, retY, 856, 62, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 210, retCy, 152, 34, done ? String(snap.finalAns) : "?", {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 16,
        fontWeight: 700,
        icon: done ? "check" : null,
    });
    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 500, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" },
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

function traceHouseRobber(input) {
    const nums = input?.nums;
    if (!Array.isArray(nums) || nums.length < 1) throw new Error("nums must contain at least 1 integer.");
    if (nums.length > 12) throw new Error("Please enter at most 12 houses for clear circular layout.");
    if (!nums.every((x) => Number.isInteger(x) && x >= 0 && x <= 999)) {
        throw new Error("All house values must be integers between 0 and 999.");
    }

    const n = nums.length;
    const steps = [];

    if (n <= 3) {
        const best = Math.max(...nums);
        const bestIdx = nums.indexOf(best);
        steps.push(
            makeStep(`Base case n = ${n}: return ${best}`, "With 3 or fewer houses in a circle, every pair is adjacent, so rob the single richest house.", {
                nums,
                badgeText: "BASE CASE",
                badgeTone: "emerald",
                badgeIcon: "check",
                passTag: `n = ${n}`,
                passTone: "emerald",
                pass: 0,
                excludedIdx: null,
                curHouse: bestIdx,
                chosenHouses: [bestIdx],
                dp: Array(n + 1).fill(null),
                dpIdx: null,
                dpLabel: "handled directly before DP loops",
                robVal: best,
                skipVal: null,
                robExpr: `nums[${bestIdx}]`,
                skipExpr: "n <= 3",
                choice: "rob",
                skipLastMax: null,
                skipFirstMax: null,
                winnerPass: 0,
                finalAns: best,
                centerTop: "all adjacent",
                centerBot: "pick max house",
                footerRight: `max(${nums.join(", ")}) = ${best}`,
            })
        );
        Object.assign(steps[steps.length - 1], { result: best, computationComplete: true });
        return steps;
    }

    const reconstruct = (dpArr, startIdx, endIdx) => {
        const picks = [];
        let i = endIdx + 1;
        while (i >= startIdx + 1) {
            if (i === startIdx + 1) {
                if (nums[startIdx] > 0) picks.push(startIdx);
                break;
            }
            const rob = (dpArr[i - 2] ?? 0) + nums[i - 1];
            const skip = dpArr[i - 1] ?? 0;
            if (rob >= skip) {
                picks.push(i - 1);
                i -= 2;
            } else {
                i -= 1;
            }
        }
        return picks;
    };

    const dp = Array(n + 1).fill(null);
    dp[0] = 0;

    steps.push(makeStep("Split circular street into 2 linear passes", `House 0 (${nums[0]}) and house ${n - 1} (${nums[n - 1]}) cannot both be robbed.`, {
        nums, badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
        passTag: "SETUP", passTone: "neutral", pass: 0, excludedIdx: null, curHouse: null, chosenHouses: [],
        dp: [...dp], dpIdx: null, dpLabel: "dp[0] = 0",
        robVal: null, skipVal: null, choice: null, skipLastMax: null, skipFirstMax: null, winnerPass: 0, finalAns: null,
        footerRight: "O(n) time  |  O(n) space",
    }));

    // Pass 1: allow first, exclude last
    dp[1] = nums[0];
    steps.push(makeStep(`Pass 1 init: dp[1] = nums[0] = ${nums[0]}`, `Allow house 0 and exclude house ${n - 1} so the wrap edge is broken.`, {
        nums, badgeText: "PASS 1", badgeTone: "brass", badgeIcon: "right",
        passTag: `SKIP #${n - 1}`, passTone: "brass", pass: 1, excludedIdx: n - 1, curHouse: 0, chosenHouses: [0],
        dp: [...dp], dpIdx: 1, dpLabel: `Pass 1 range: i = 2 .. ${n - 1}`,
        robVal: nums[0], skipVal: 0, robExpr: "nums[0]", skipExpr: "0", choice: "rob",
        skipLastMax: null, skipFirstMax: null, winnerPass: 0, finalAns: null,
        centerTop: `house ${n - 1}`, centerBot: "excluded",
        footerRight: `Pass 1 active (houses 0..${n - 2})`,
    }));

    for (let i = 2; i < n; i += 1) {
        const rob = dp[i - 2] + nums[i - 1];
        const skip = dp[i - 1];
        dp[i] = Math.max(rob, skip);
        const choice = rob >= skip ? "rob" : "skip";
        steps.push(makeStep(`Pass 1, i = ${i}: dp[${i}] = ${dp[i]}`, `max(dp[${i - 2}] + nums[${i - 1}], dp[${i - 1}]) = max(${dp[i - 2]} + ${nums[i - 1]}, ${skip}) = ${dp[i]}.`, {
            nums, badgeText: "PASS 1", badgeTone: "brass", badgeIcon: null,
            passTag: `SKIP #${n - 1}`, passTone: "brass", pass: 1, excludedIdx: n - 1, curHouse: i - 1, chosenHouses: [],
            dp: [...dp], dpIdx: i, dpLabel: `Pass 1: computing dp[${i}]`,
            robVal: rob, skipVal: skip, robExpr: `${dp[i - 2]} + ${nums[i - 1]}`, skipExpr: `dp[${i - 1}] = ${skip}`, choice,
            skipLastMax: null, skipFirstMax: null, winnerPass: 0, finalAns: null,
            centerTop: `house ${n - 1}`, centerBot: "excluded",
            footerRight: `${choice === "rob" ? "Rob" : "Skip"} house ${i - 1} (${nums[i - 1]})`,
        }));
    }
    const skipLastMax = dp[n - 1];
    const pass1Picks = reconstruct(dp, 0, n - 2);

    steps.push(makeStep(`Pass 1 complete: skipLastMax = ${skipLastMax}`, `Best total excluding house ${n - 1} is dp[${n - 1}] = ${skipLastMax}.`, {
        nums, badgeText: "PASS 1 DONE", badgeTone: "brass", badgeIcon: "check",
        passTag: `SKIP #${n - 1}`, passTone: "brass", pass: 1, excludedIdx: n - 1, curHouse: null, chosenHouses: pass1Picks,
        dp: [...dp], dpIdx: n - 1, dpLabel: `skipLastMax = dp[${n - 1}] = ${skipLastMax}`,
        robVal: null, skipVal: null, choice: null, skipLastMax, skipFirstMax: null, winnerPass: 0, finalAns: null,
        centerTop: `skipLastMax`, centerBot: `= ${skipLastMax}`,
        footerRight: `Picked houses: [${pass1Picks.join(", ")}]`,
    }));

    // Pass 2: skip first, allow last
    dp.fill(null);
    dp[0] = 0;
    dp[1] = 0;
    steps.push(makeStep("Pass 2 init: dp[1] = 0", `Exclude house 0 so house ${n - 1} is eligible.`, {
        nums, badgeText: "PASS 2", badgeTone: "teal", badgeIcon: "right",
        passTag: "SKIP #0", passTone: "teal", pass: 2, excludedIdx: 0, curHouse: 0, chosenHouses: [],
        dp: [...dp], dpIdx: 1, dpLabel: `Pass 2 range: i = 2 .. ${n}`,
        robVal: 0, skipVal: 0, robExpr: "excluded", skipExpr: "0", choice: "skip",
        skipLastMax, skipFirstMax: null, winnerPass: 0, finalAns: null,
        centerTop: "house 0", centerBot: "excluded",
        footerRight: `Pass 2 active (houses 1..${n - 1})`,
    }));

    for (let i = 2; i <= n; i += 1) {
        const rob = dp[i - 2] + nums[i - 1];
        const skip = dp[i - 1];
        dp[i] = Math.max(rob, skip);
        const choice = rob >= skip ? "rob" : "skip";
        steps.push(makeStep(`Pass 2, i = ${i}: dp[${i}] = ${dp[i]}`, `max(dp[${i - 2}] + nums[${i - 1}], dp[${i - 1}]) = max(${dp[i - 2]} + ${nums[i - 1]}, ${skip}) = ${dp[i]}.`, {
            nums, badgeText: "PASS 2", badgeTone: "teal", badgeIcon: null,
            passTag: "SKIP #0", passTone: "teal", pass: 2, excludedIdx: 0, curHouse: i - 1, chosenHouses: [],
            dp: [...dp], dpIdx: i, dpLabel: `Pass 2: computing dp[${i}]`,
            robVal: rob, skipVal: skip, robExpr: `${dp[i - 2]} + ${nums[i - 1]}`, skipExpr: `dp[${i - 1}] = ${skip}`, choice,
            skipLastMax, skipFirstMax: null, winnerPass: 0, finalAns: null,
            centerTop: "house 0", centerBot: "excluded",
            footerRight: `${choice === "rob" ? "Rob" : "Skip"} house ${i - 1} (${nums[i - 1]})`,
        }));
    }
    const skipFirstMax = dp[n];
    const pass2Picks = reconstruct(dp, 1, n - 1);
    const finalAns = Math.max(skipLastMax, skipFirstMax);
    const winnerPass = skipLastMax >= skipFirstMax ? 1 : 2;
    const winPicks = winnerPass === 1 ? pass1Picks : pass2Picks;

    steps.push(makeStep(`Return max(${skipLastMax}, ${skipFirstMax}) = ${finalAns}`, `Pass ${winnerPass} wins with total ${finalAns} using houses [${winPicks.join(", ")}].`, {
        nums, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
        passTag: `PASS ${winnerPass} WINS`, passTone: "emerald", pass: winnerPass, excludedIdx: winnerPass === 1 ? n - 1 : 0, curHouse: null, chosenHouses: winPicks,
        dp: [...dp], dpIdx: n, dpLabel: `skipFirstMax = dp[${n}] = ${skipFirstMax}`,
        robVal: null, skipVal: null, choice: null, skipLastMax, skipFirstMax, winnerPass, finalAns,
        centerTop: `BEST = ${finalAns}`, centerBot: `Pass ${winnerPass}`,
        footerRight: `max(${skipLastMax}, ${skipFirstMax}) = ${finalAns}  |  houses [${winPicks.join(", ")}]`,
    }));

    Object.assign(steps[steps.length - 1], { result: finalAns, computationComplete: true });
    return steps;
}

function randomInput() {
    const n = 4 + Math.floor(Math.random() * 6);
    const nums = Array.from({ length: n }, () => Math.floor(Math.random() * 15) + 1);
    return { nums };
}

export default {
    id: 213,
    title: "213. House Robber II",
    subtitle: "Breaks the circular street constraint into two linear DP passes: skip last house vs skip first house.",
    stageOnly: true,
    presets: [
        { name: "Circle Classic", input: { nums: [2, 7, 9, 3, 1] } },
        { name: "Length 4", input: { nums: [1, 2, 3, 1] } },
        { name: "Base Case (n = 3)", input: { nums: [2, 3, 2] } },
        { name: "Six Houses", input: { nums: [6, 1, 2, 7, 4, 8] } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated non-negative ints, max 12)", type: "array", placeholder: "2, 7, 9, 3, 1" },
    ],
    code: [
        "int n = nums.size();",
        "vector<int> dp(n + 1);",
        "if (n == 1) return nums[0];",
        "if (n == 2) return max(nums[0], nums[1]);",
        "if (n == 3) return max(max(nums[0], nums[1]), nums[2]);",
        "",
        "dp[1] = nums[0];",
        "for (int i = 2; i < n; ++i)",
        "    dp[i] = max(dp[i - 2] + nums[i - 1], dp[i - 1]);",
        "int skipLastMax = dp[n - 1];",
        "",
        "dp[1] = 0;",
        "for (int i = 2; i <= n; ++i)",
        "    dp[i] = max(dp[i - 2] + nums[i - 1], dp[i - 1]);",
        "int skipFirstMax = dp[n];",
        "",
        "return max(skipLastMax, skipFirstMax);",
    ],
    randomInput,
    trace(input) {
        return traceHouseRobber(input);
    },
};
