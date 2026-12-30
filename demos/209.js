/**
 * Interactive atelier SVG stage for LeetCode #209: Minimum Size Subarray Sum.
 * Grounded strictly in `0/209. Minimum Size Subarray Sum.md`:
 *   - Half-open window [left, right) with windowSum = 0, minLen = INT_MAX
 *   - while (right < nums.size()): if (windowSum >= target) shrink left else expand right
 *   - trailing while (windowSum >= target): update minLen and shrink left
 *   - if (minLen == INT_MAX) return 0; return minLen;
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderSubarraySvg(snap) {
    const { nums, target, left, right, windowSum, minLen, bestL, bestR, action, phase, done } = snap;
    const n = nums.length;
    const stageY = 58;
    const stageH = 252;
    const midY = stageY + stageH + 12;
    const midH = 128;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `Minimum Size Subarray Sum state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "209. Min Size Subarray Sum",
        subtitle: `|  target = ${target}  |  Half-open window [left, right)`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Main Bar Chart Card
    drawCard(svg, 32, stageY, 856, stageH);
    svg.appendChild(
        svgEl("text", { x: 52, y: stageY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SLIDING WINDOW  [left, right)")
    );
    drawPill(svg, 804, stageY + 18, 128, 22, `target = ${target}`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
    });

    const maxVal = Math.max(1, ...nums);
    const gap = n <= 8 ? 16 : n <= 12 ? 10 : 6;
    const availW = 768;
    const barW = Math.min(72, Math.floor((availW - (n - 1) * gap) / n));
    const totalW = n * barW + (n - 1) * gap;
    const startX = (920 - totalW) / 2;
    const baseY = stageY + 190;
    const maxBarH = 112;

    const barX = (idx) => startX + idx * (barW + gap);
    const isHit = windowSum >= target;

    // Active window backdrop band [left, right)
    if (right > left) {
        const bx0 = barX(left) - 6;
        const bx1 = barX(right - 1) + barW + 6;
        svg.appendChild(
            svgEl("rect", {
                x: bx0,
                y: stageY + 46,
                width: bx1 - bx0,
                height: baseY - (stageY + 46) + 26,
                rx: 10,
                fill: isHit ? PALETTE.emeraldBg : PALETTE.brassBg,
                "fill-opacity": "0.42",
                stroke: isHit ? PALETTE.emerald : PALETTE.brass,
                "stroke-width": 1.5,
                "stroke-dasharray": isHit ? null : "5 4",
            })
        );
    }

    // Bars
    for (let i = 0; i < n; i += 1) {
        const x = barX(i);
        const h = Math.max(18, Math.round((nums[i] / maxVal) * maxBarH));
        const y = baseY - h;
        const inWin = i >= left && i < right;
        const inBest = bestL !== null && bestR !== null && i >= bestL && i < bestR;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.textMuted;

        if (inWin) {
            fill = isHit ? PALETTE.emeraldBg : PALETTE.brassBg;
            border = isHit ? PALETTE.emerald : PALETTE.brass;
            fg = isHit ? PALETTE.emerald : PALETTE.brassBright;
        } else if (done && inBest) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        }

        svg.appendChild(svgEl("rect", { x, y, width: barW, height: h, rx: 7, fill, stroke: border, "stroke-width": inWin || (done && inBest) ? 1.9 : 1.3 }));
        svg.appendChild(
            svgEl("text", { x: x + barW / 2, y: y - 10, fill: fg, "font-family": FONT_MONO, "font-size": n <= 12 ? 12.5 : 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nums[i]))
        );
        svg.appendChild(
            svgEl("text", { x: x + barW / 2, y: baseY + 13, fill: inWin ? fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, String(i))
        );
    }

    // Pointer markers: left and exclusive right
    const leftPx = left < n ? barX(left) + 6 : barX(n - 1) + barW + 10;
    const rightPx = right < n ? barX(right) - gap / 2 : barX(n - 1) + barW + 8;

    drawPill(svg, leftPx + (left === right ? -24 : 0), stageY + 42, 56, 18, `L=${left}`, {
        fill: PALETTE.tealBg,
        border: PALETTE.teal,
        fg: PALETTE.tealBright,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });
    drawPill(svg, rightPx + (left === right ? 28 : 0), stageY + 42, 56, 18, `R=${right}`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 9.8,
        fontWeight: 700,
    });

    // Best window bracket underneath bars
    if (bestL !== null && bestR !== null && bestR > bestL) {
        const b0 = barX(bestL);
        const b1 = barX(bestR - 1) + barW;
        const by = baseY + 34;
        svg.appendChild(svgEl("line", { x1: b0, y1: by, x2: b1, y2: by, stroke: PALETTE.emerald, "stroke-width": 2.4, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("line", { x1: b0, y1: by - 5, x2: b0, y2: by + 2, stroke: PALETTE.emerald, "stroke-width": 2 }));
        svg.appendChild(svgEl("line", { x1: b1, y1: by - 5, x2: b1, y2: by + 2, stroke: PALETTE.emerald, "stroke-width": 2 }));
        const blabel = `best [${bestL}, ${bestR})  len = ${bestR - bestL}`;
        const bw = Math.max(138, Math.ceil(estTextWidth(blabel, 10, true) + 20));
        drawPill(svg, Math.max(52 + bw / 2, Math.min(868 - bw / 2, (b0 + b1) / 2)), by + 15, bw, 19, blabel, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 9.8,
            fontWeight: 700,
            strokeWidth: 1.1,
        });
    } else {
        svg.appendChild(
            svgEl("text", { x: 460, y: baseY + 42, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "no valid window found yet (minLen = INT_MAX)")
        );
    }

    // Middle Left Card: Sum Gauge
    drawCard(svg, 32, midY, 444, midH, isHit ? PALETTE.emerald : PALETTE.border, isHit ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "WINDOW SUM GAUGE")
    );
    const gaugeMax = Math.max(target * 1.4, windowSum * 1.08, 1);
    const gx = 52;
    const gy = midY + 48;
    const gw = 404;
    const gh = 26;
    drawCard(svg, gx, gy, gw, gh, PALETTE.border, 1.2, PALETTE.cardInner, 7);
    const fillW = Math.min(gw, Math.round((windowSum / gaugeMax) * gw));
    if (fillW > 0) {
        svg.appendChild(svgEl("rect", { x: gx, y: gy, width: fillW, height: gh, rx: 7, fill: isHit ? PALETTE.emerald : PALETTE.brass }));
    }
    const targetX = gx + Math.min(gw - 4, Math.round((target / gaugeMax) * gw));
    svg.appendChild(svgEl("line", { x1: targetX, y1: gy - 7, x2: targetX, y2: gy + gh + 7, stroke: PALETTE.brassBright, "stroke-width": 2.4 }));
    svg.appendChild(
        svgEl("text", { x: targetX, y: gy - 13, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `target ${target}`)
    );

    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 98, fill: isHit ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, `windowSum = ${windowSum}  ${isHit ? ">=" : "<"}  ${target}`)
    );
    drawPill(svg, 396, midY + 98, 118, 22, isHit ? "SUM MET" : "NEED MORE", {
        fill: isHit ? PALETTE.emeraldBg : PALETTE.brassBg,
        border: isHit ? PALETTE.emerald : PALETTE.brass,
        fg: isHit ? PALETTE.emerald : PALETTE.brassBright,
        fontSize: 9.8,
        icon: isHit ? "check" : "right",
        iconScale: 0.78,
    });

    // Middle Right Card: Branch & Metrics
    drawCard(svg, 492, midY, 396, midH);
    svg.appendChild(
        svgEl("text", { x: 512, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE LOOP & METRICS")
    );
    const kpiBoxes = [
        { label: "LEN (R-L)", val: String(right - left), color: PALETTE.text },
        { label: "minLen", val: minLen === Infinity ? "INF" : String(minLen), color: minLen === Infinity ? PALETTE.textSubtle : PALETTE.emerald },
        { label: "LOOP", val: phase === "tail" ? "TAIL" : phase === "done" ? "END" : "MAIN", color: phase === "tail" ? PALETTE.indigo : PALETTE.brassBright },
    ];
    kpiBoxes.forEach((box, idx) => {
        const bx = 510 + idx * 124;
        drawCard(svg, bx, midY + 38, 112, 48, PALETTE.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: bx + 56, y: midY + 52, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, box.label));
        svg.appendChild(svgEl("text", { x: bx + 56, y: midY + 72, fill: box.color, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, box.val));
    });
    svg.appendChild(
        svgEl("text", { x: 512, y: midY + 106, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(action, 356, 10.8, 8.6, true), "dominant-baseline": "central" }, action)
    );

    // Bottom Return Card
    const retCy = retY + 33;
    const found = minLen !== Infinity;
    const retBorder = done ? (found ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border;
    drawCard(svg, 32, retY, 856, 66, retBorder, done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    drawVectorIcon(svg, 118, retCy, "right", PALETTE.textSubtle, 0.78);
    const retVal = done ? (found ? String(minLen) : "0") : found ? `${minLen} (so far)` : "pending";
    drawPill(svg, 224, retCy, 148, 34, retVal, {
        fill: done ? (found ? PALETTE.emeraldBg : PALETTE.crimsonBg) : PALETTE.cardInner,
        border: done ? (found ? PALETTE.emerald : PALETTE.crimson) : PALETTE.borderStrong,
        fg: done ? (found ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: done ? (found ? "check" : "cross") : null,
        iconScale: 0.88,
    });

    const rightText = done
        ? found
            ? `Shortest subarray: [${nums.slice(bestL, bestR).join(", ")}] (sum = ${nums.slice(bestL, bestR).reduce((a, b) => a + b, 0)})`
            : `Total array sum ${nums.reduce((a, b) => a + b, 0)} < target ${target}`
        : "O(n) time  |  O(1) space";
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: done ? (found ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(rightText, 480, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, rightText)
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
                    host.appendChild(renderSubarraySvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 209,
    title: "209. Minimum Size Subarray Sum",
    subtitle: "Maintains a half-open sliding window `[left, right)` over positive integers: expand while `windowSum < target`, shrink while `windowSum >= target`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [2, 3, 1, 2, 4, 3], target: 7 } },
        { name: "Exact Single", input: { nums: [1, 4, 4], target: 4 } },
        { name: "No Subarray", input: { nums: [1, 1, 1, 1, 1, 1, 1], target: 11 } },
        { name: "Trailing Shrink", input: { nums: [1, 2, 3, 4, 5], target: 9 } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (positive integers, 1–16 elements)",
            type: "array",
            placeholder: "2, 3, 1, 2, 4, 3",
        },
        {
            key: "target",
            label: "target (positive integer)",
            type: "number",
            min: 1,
            placeholder: "7",
        },
    ],
    code: [
        "int windowSum = 0;",
        "int minLen = INT_MAX;",
        "int left = 0, right = 0;",
        "",
        "while (right < nums.size()) {",
        "    if (windowSum >= target) {",
        "        minLen = min(minLen, right - left);",
        "        windowSum -= nums[left++];",
        "    } else {",
        "        windowSum += nums[right++];",
        "    }",
        "}",
        "",
        "while (windowSum >= target) {",
        "    minLen = min(minLen, right - left);",
        "    windowSum -= nums[left++];",
        "}",
        "",
        "return minLen == INT_MAX ? 0 : minLen;",
    ],
    randomInput() {
        const len = 5 + Math.floor(Math.random() * 6);
        const nums = Array.from({ length: len }, () => 1 + Math.floor(Math.random() * 8));
        const total = nums.reduce((a, b) => a + b, 0);
        const impossible = Math.random() < 0.2;
        const target = impossible
            ? total + 2 + Math.floor(Math.random() * 5)
            : Math.max(4, Math.floor(total * (0.3 + Math.random() * 0.4)));
        return { nums, target };
    },
    trace(input) {
        const nums = input?.nums;
        const target = Number(input?.target);
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 16) {
            throw new Error("nums must contain between 1 and 16 positive integers.");
        }
        if (!nums.every((x) => Number.isInteger(x) && x > 0)) {
            throw new Error("All elements in nums must be positive integers.");
        }
        if (!Number.isInteger(target) || target < 1) {
            throw new Error("target must be a positive integer.");
        }

        let windowSum = 0;
        let minLen = Infinity;
        let bestL = null;
        let bestR = null;
        let left = 0;
        let right = 0;
        const steps = [];

        const snap = (overrides = {}) => ({
            nums,
            target,
            left,
            right,
            windowSum,
            minLen,
            bestL,
            bestR,
            phase: "main",
            done: false,
            action: "ready",
            badgeText: "READY",
            badgeTone: "neutral",
            badgeIcon: null,
            ...overrides,
        });

        steps.push(
            makeStep(
                "Initialize [left, right) = [0, 0)",
                "Start with empty half-open window, windowSum = 0, minLen = INT_MAX.",
                snap({ action: "left = 0, right = 0, windowSum = 0" })
            )
        );

        while (right < nums.length) {
            if (windowSum >= target) {
                const len = right - left;
                const isBest = len < minLen;
                if (isBest) {
                    minLen = len;
                    bestL = left;
                    bestR = right;
                }
                const removed = nums[left];
                steps.push(
                    makeStep(
                        isBest ? `New best len = ${len}; shrink left` : `Shrink left (remove nums[${left}] = ${removed})`,
                        `windowSum (${windowSum}) >= target (${target}); ${isBest ? `updated minLen = ${minLen}` : `kept minLen = ${minLen}`}, then subtract nums[${left}].`,
                        snap({
                            action: `minLen = ${minLen}; windowSum -= nums[${left}] (${removed})`,
                            badgeText: isBest ? "NEW BEST" : "SHRINK",
                            badgeTone: isBest ? "emerald" : "teal",
                            badgeIcon: isBest ? "check" : "right",
                        })
                    )
                );
                windowSum -= removed;
                left += 1;
            } else {
                const added = nums[right];
                windowSum += added;
                right += 1;
                steps.push(
                    makeStep(
                        `Expand right to ${right} (+${added})`,
                        `windowSum was < target, so added nums[${right - 1}] = ${added}; windowSum is now ${windowSum}.`,
                        snap({
                            action: `windowSum += nums[${right - 1}] (${added}) -> ${windowSum}`,
                            badgeText: "EXPAND",
                            badgeTone: windowSum >= target ? "emerald" : "brass",
                            badgeIcon: windowSum >= target ? "check" : "right",
                        })
                    )
                );
            }
        }

        while (windowSum >= target) {
            const len = right - left;
            const isBest = len < minLen;
            if (isBest) {
                minLen = len;
                bestL = left;
                bestR = right;
            }
            const removed = nums[left];
            steps.push(
                makeStep(
                    isBest ? `Tail shrink: new best len = ${len}` : `Tail shrink: remove nums[${left}] = ${removed}`,
                    `right == ${nums.length}, still windowSum (${windowSum}) >= target (${target}); shrink left.`,
                    snap({
                        phase: "tail",
                        action: `tail loop: minLen = ${minLen}; remove ${removed}`,
                        badgeText: isBest ? "TAIL BEST" : "TAIL SHRINK",
                        badgeTone: isBest ? "emerald" : "indigo",
                        badgeIcon: isBest ? "check" : "right",
                    })
                )
            );
            windowSum -= removed;
            left += 1;
        }

        const ans = minLen === Infinity ? 0 : minLen;
        steps.push(
            makeStep(
                `Return ${ans}`,
                ans === 0
                    ? `No contiguous subarray reached sum >= ${target}; return 0.`
                    : `Shortest valid subarray has length ${ans}: [${nums.slice(bestL, bestR).join(", ")}].`,
                snap({
                    phase: "done",
                    done: true,
                    action: ans === 0 ? "minLen == INT_MAX -> return 0" : `return minLen = ${ans}`,
                    badgeText: ans === 0 ? "NO SUBARRAY" : "COMPLETE",
                    badgeTone: ans === 0 ? "crimson" : "emerald",
                    badgeIcon: ans === 0 ? "cross" : "check",
                })
            )
        );

        Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true });
        return steps;
    },
};
