/**
 * Interactive obsidian atelier SVG stage for LeetCode #239:
 * Sliding Window Maximum.
 * Grounded strictly in `0/239. Sliding Window Maximum.md`.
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;
const STAGE_H = 556;

function renderSlidingWindowSvg(snap) {
    const {
        nums,
        k,
        winL,
        winR,
        activeI,
        evictI,
        dq,
        poppedBack,
        evictedFront,
        result,
        condText,
        condTone,
        phase,
        badgeText,
        badgeTone,
        badgeIcon,
    } = snap;

    const svg = createAtelierCanvas(STAGE_W, STAGE_H, `Sliding Window Maximum: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "239. Sliding Window Maximum",
        subtitle: `|  k = ${k}  |  Monotonic non-increasing deque`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // Card 1: Bars + Sliding Window Frame
    const c1Y = 60;
    const c1H = 216;
    drawCard(svg, 32, c1Y, 856, c1H, PALETTE.border, 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: c1Y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "NUMS & SLIDING WINDOW"));
    drawPill(svg, 808, c1Y + 20, 122, 22, winL !== null ? `[${winL} .. ${winR}]` : `window k = ${k}`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5,
    });

    const n = nums.length;
    const gap = Math.max(6, Math.min(18, Math.floor(140 / Math.max(1, n))));
    const barW = Math.min(64, Math.floor((792 - (n - 1) * gap) / n));
    const totalW = n * barW + (n - 1) * gap;
    const startX = (STAGE_W - totalW) / 2;

    const minV = Math.min(...nums, 0);
    const maxV = Math.max(...nums, 1);
    const rangeV = Math.max(1, maxV - minV);
    const plotTop = c1Y + 58;
    const plotBottom = c1Y + 178;
    const plotH = plotBottom - plotTop;
    const zeroY = plotTop + (maxV / rangeV) * plotH;

    // Zero baseline
    svg.appendChild(svgEl("line", { x1: startX - 14, y1: zeroY, x2: startX + totalW + 14, y2: zeroY, stroke: PALETTE.borderStrong, "stroke-width": 1.1, "stroke-dasharray": "4 4" }));

    // Highlight sliding window bracket behind bars
    if (winL !== null && winR !== null && winR >= winL) {
        const wx0 = startX + winL * (barW + gap) - 6;
        const wx1 = startX + winR * (barW + gap) + barW + 6;
        svg.appendChild(
            svgEl("rect", {
                x: wx0,
                y: c1Y + 42,
                width: wx1 - wx0,
                height: 146,
                rx: 10,
                fill: "rgba(217, 160, 78, 0.08)",
                stroke: PALETTE.brass,
                "stroke-width": 1.8,
                "stroke-dasharray": "6 4",
            })
        );
    }

    for (let i = 0; i < n; i += 1) {
        const v = nums[i];
        const x = startX + i * (barW + gap);
        const cx = x + barW / 2;
        const inWin = winL !== null && i >= winL && i <= winR;
        const isActive = i === activeI;
        const isEvict = i === evictI;

        const barH = Math.max(8, (Math.abs(v) / rangeV) * plotH);
        const y = v >= 0 ? zeroY - barH : zeroY;

        let fill = inWin ? "#1e2e40" : PALETTE.cardInner;
        let stroke = inWin ? PALETTE.borderStrong : PALETTE.border;
        let valFg = inWin ? PALETTE.text : PALETTE.textSubtle;

        if (isActive) {
            fill = PALETTE.tealBg;
            stroke = PALETTE.teal;
            valFg = PALETTE.tealBright;
        } else if (isEvict) {
            fill = PALETTE.crimsonBg;
            stroke = PALETTE.crimson;
            valFg = PALETTE.crimsonBright;
        } else if (inWin && dq.length > 0 && v === dq[0]) {
            fill = PALETTE.emeraldBg;
            stroke = PALETTE.emerald;
            valFg = PALETTE.emerald;
        }

        svg.appendChild(svgEl("rect", { x, y, width: barW, height: barH, rx: 5, fill, stroke, "stroke-width": isActive || isEvict ? 2.1 : 1.4 }));

        const lblY = v >= 0 ? y - 10 : y + barH + 10;
        svg.appendChild(
            svgEl("text", { x: cx, y: lblY, fill: valFg, "font-family": FONT_MONO, "font-size": fitFontSize(String(v), barW + 6, 12, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(v))
        );
        svg.appendChild(
            svgEl("text", { x: cx, y: c1Y + 198, fill: isActive ? PALETTE.tealBright : isEvict ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, isActive ? `i=${i}` : isEvict ? `i-k` : `${i}`)
        );
    }

    // Card 2 Left: Monotonic Deque
    const c2Y = 290;
    const c2H = 128;
    drawCard(svg, 32, c2Y, 476, c2H, PALETTE.border, 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: c2Y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DEQUE (NON-INCREASING VALUES)"));
    drawPill(svg, 444, c2Y + 20, 88, 20, `size = ${dq.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
    });

    const dqBoxY = c2Y + 48;
    const dqSlotH = 44;
    if (dq.length === 0) {
        drawCard(svg, 52, dqBoxY, 436, dqSlotH, PALETTE.border, 1.2, PALETTE.cardInner, 8);
        svg.appendChild(svgEl("text", { x: 270, y: dqBoxY + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "dq is empty"));
    } else {
        const dqShow = dq.slice(0, 7);
        const dqGap = 10;
        const dqW = Math.min(62, Math.floor((420 - (dqShow.length - 1) * dqGap) / dqShow.length));
        const dqStartX = 56;
        dqShow.forEach((v, idx) => {
            const x = dqStartX + idx * (dqW + dqGap);
            const isFront = idx === 0;
            const isBack = idx === dqShow.length - 1;
            const fill = isFront ? PALETTE.emeraldBg : isBack ? PALETTE.tealBg : PALETTE.cardInner;
            const border = isFront ? PALETTE.emerald : isBack ? PALETTE.teal : PALETTE.borderStrong;
            const fg = isFront ? PALETTE.emerald : isBack ? PALETTE.tealBright : PALETTE.text;
            svg.appendChild(svgEl("rect", { x, y: dqBoxY, width: dqW, height: dqSlotH, rx: 8, fill, stroke: border, "stroke-width": 1.8 }));
            svg.appendChild(svgEl("text", { x: x + dqW / 2, y: dqBoxY + 22, fill: fg, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(v)));
            if (isFront) {
                svg.appendChild(svgEl("text", { x: x + dqW / 2, y: dqBoxY + dqSlotH + 14, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 9, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "FRONT (max)"));
            } else if (isBack) {
                svg.appendChild(svgEl("text", { x: x + dqW / 2, y: dqBoxY + dqSlotH + 14, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 9, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "BACK"));
            }
        });
    }

    if (poppedBack !== null) {
        drawPill(svg, 444, c2Y + 70, 92, 24, `pop ${poppedBack}`, {
            fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 10, icon: "cross", dashed: "4 3",
        });
    } else if (evictedFront !== null) {
        drawPill(svg, 444, c2Y + 70, 102, 24, `evict ${evictedFront}`, {
            fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 10, icon: "left",
        });
    }

    // Card 2 Right: Condition Check
    const ct = TONES[condTone] || TONES.neutral;
    drawCard(svg, 524, c2Y, 364, c2H, ct.border, 1.5);
    svg.appendChild(svgEl("text", { x: 544, y: c2Y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "OPERATION CHECK"));
    drawCard(svg, 542, c2Y + 42, 328, 52, ct.border, 1.2, ct.fill, 8);
    svg.appendChild(
        svgEl("text", { x: 706, y: c2Y + 68, fill: ct.fg, "font-family": FONT_MONO, "font-size": fitFontSize(condText, 304, 12.2, 9.2, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, condText)
    );
    svg.appendChild(
        svgEl("text", { x: 544, y: c2Y + 111, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, "O(n) amortized time  |  O(k) deque space")
    );

    // Card 3: Output Result Strip
    const c3Y = 432;
    const c3H = 104;
    drawCard(svg, 32, c3Y, 856, c3H, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: c3Y + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULT (WINDOW MAXIMUMS)"));
    const expected = n - k + 1;
    drawPill(svg, 816, c3Y + 20, 108, 22, `${result.length} / ${expected}`, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });

    const rGap = Math.max(6, Math.min(12, Math.floor(110 / Math.max(1, expected))));
    const rW = Math.min(60, Math.floor((800 - (expected - 1) * rGap) / expected));
    const rStartX = 52;
    const rY = c3Y + 42;
    for (let i = 0; i < expected; i += 1) {
        const x = rStartX + i * (rW + rGap);
        const filled = i < result.length;
        const isLatest = filled && i === result.length - 1 && phase === "record";
        svg.appendChild(
            svgEl("rect", {
                x,
                y: rY,
                width: rW,
                height: 40,
                rx: 7,
                fill: isLatest ? PALETTE.emeraldBg : filled ? "#13241f" : PALETTE.cardInner,
                stroke: isLatest ? PALETTE.emerald : filled ? PALETTE.emeraldGlow : PALETTE.border,
                "stroke-width": isLatest ? 2.2 : 1.3,
            })
        );
        svg.appendChild(
            svgEl("text", { x: x + rW / 2, y: rY + 20, fill: filled ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, filled ? String(result[i]) : "?")
        );
        if (isLatest) {
            const beam = svgEl("g", { class: "pv-atelier-beam" });
            beam.appendChild(svgEl("line", { x1: 87, y1: dqBoxY + dqSlotH + 2, x2: x + rW / 2, y2: rY - 4, stroke: PALETTE.emerald, "stroke-width": 2.1, "stroke-dasharray": "5 4", "stroke-linecap": "round" }));
            drawArrowhead(beam, [87, dqBoxY + dqSlotH + 2], [x + rW / 2, rY - 1], PALETTE.emerald, 7.5, 4.2);
            svg.appendChild(beam);
        }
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
                    host.appendChild(renderSlidingWindowSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 239,
    title: "239. Sliding Window Maximum",
    subtitle:
        "Maintains a monotonically non-increasing `deque<int>` of values; pops strictly smaller trailing entries so duplicate maximums remain safe.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (k = 3)", input: { nums: [1, 3, -1, -3, 5, 3, 6, 7], k: 3 } },
        { name: "Duplicate Max (k = 3)", input: { nums: [4, 2, 4, 2, 1, 3], k: 3 } },
        { name: "Decreasing (k = 3)", input: { nums: [9, 7, 5, 3, 2, 1], k: 3 } },
        { name: "Window Size 1", input: { nums: [2, -1, 5, 0], k: 1 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 3, -1, -3, 5, 3, 6, 7" },
        { key: "k", label: "k (window size)", type: "number", placeholder: "3" },
    ],
    code: [
        "int n = nums.size();",
        "vector<int> result;",
        "deque<int> dq;",
        "",
        "for (int i = 0; i < k; ++i) {",
        "    while (dq.size() && dq.back() < nums[i])",
        "        dq.pop_back();",
        "    dq.push_back(nums[i]);",
        "}",
        "",
        "for (int i = k; i < n; ++i) {",
        "    result.push_back(dq.front());",
        "    if (nums[i - k] == dq.front())",
        "        dq.pop_front();",
        "    while (dq.size() && dq.back() < nums[i])",
        "        dq.pop_back();",
        "    dq.push_back(nums[i]);",
        "}",
        "",
        "result.push_back(dq.front());",
        "return result;",
    ],
    randomInput() {
        const len = 6 + Math.floor(Math.random() * 5);
        const nums = Array.from({ length: len }, () => Math.floor(Math.random() * 20) - 6);
        const k = 2 + Math.floor(Math.random() * Math.min(3, len - 1));
        return { nums, k };
    },
    trace(input) {
        const nums = input?.nums;
        const k = input?.k;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 14) {
            throw new Error("Please enter at most 14 elements for clear visualization.");
        }
        if (!nums.every((v) => Number.isInteger(v))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (!Number.isInteger(k) || k < 1 || k > nums.length) {
            throw new Error(`k must be an integer between 1 and ${nums.length}.`);
        }

        const n = nums.length;
        const dq = [];
        const result = [];
        const steps = [];
        let truncated = false;
        const MAX_STEPS = 160;

        function pushStep(title, note, extra) {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    nums,
                    k,
                    dq: dq.slice(),
                    result: result.slice(),
                    winL: extra.winL ?? null,
                    winR: extra.winR ?? null,
                    activeI: extra.activeI ?? null,
                    evictI: extra.evictI ?? null,
                    poppedBack: extra.poppedBack ?? null,
                    evictedFront: extra.evictedFront ?? null,
                    condText: extra.condText || "ready",
                    condTone: extra.condTone || "neutral",
                    phase: extra.phase || "init",
                    badgeText: extra.badgeText || "INIT",
                    badgeTone: extra.badgeTone || "neutral",
                    badgeIcon: extra.badgeIcon || null,
                })
            );
        }

        pushStep("Initialize empty deque dq", `Build the first window [0 .. ${k - 1}] before sliding.`, {
            winL: 0,
            winR: k - 1,
            condText: `k = ${k}, n = ${n}`,
            badgeText: "INIT WINDOW",
        });

        for (let i = 0; i < k; i += 1) {
            while (dq.length > 0 && dq[dq.length - 1] < nums[i]) {
                const popped = dq.pop();
                pushStep(`Init i = ${i}: pop_back(${popped})`, `${popped} < ${nums[i]}, so ${popped} can never be the max.`, {
                    winL: 0,
                    winR: i,
                    activeI: i,
                    poppedBack: popped,
                    condText: `${popped} < ${nums[i]} -> pop_back()`,
                    condTone: "crimson",
                    phase: "pop",
                    badgeText: "POP BACK",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                });
            }
            dq.push(nums[i]);
            pushStep(`Init i = ${i}: push_back(${nums[i]})`, `Append ${nums[i]} to maintain non-increasing order.`, {
                winL: 0,
                winR: i,
                activeI: i,
                condText: `dq.push_back(${nums[i]})`,
                condTone: "teal",
                phase: "push",
                badgeText: "PUSH BACK",
                badgeTone: "teal",
                badgeIcon: "right",
            });
        }

        for (let i = k; i < n; i += 1) {
            result.push(dq[0]);
            pushStep(`Record max = ${dq[0]}`, `Window [${i - k} .. ${i - 1}] maximum is dq.front() = ${dq[0]}.`, {
                winL: i - k,
                winR: i - 1,
                condText: `result.push_back(${dq[0]})`,
                condTone: "emerald",
                phase: "record",
                badgeText: "RECORD MAX",
                badgeTone: "emerald",
                badgeIcon: "check",
            });

            if (nums[i - k] === dq[0]) {
                const evicted = dq.shift();
                pushStep(`Evict front ${evicted}`, `Outgoing nums[${i - k}] == dq.front() (${evicted}), so pop_front().`, {
                    winL: i - k + 1,
                    winR: i,
                    evictI: i - k,
                    evictedFront: evicted,
                    condText: `nums[${i - k}] == ${evicted} -> pop_front()`,
                    condTone: "crimson",
                    phase: "evict",
                    badgeText: "EVICT FRONT",
                    badgeTone: "crimson",
                    badgeIcon: "left",
                });
            } else {
                pushStep(`Keep front ${dq[0]}`, `Outgoing nums[${i - k}] (${nums[i - k]}) != dq.front() (${dq[0]}).`, {
                    winL: i - k + 1,
                    winR: i,
                    evictI: i - k,
                    condText: `nums[${i - k}] (${nums[i - k]}) != ${dq[0]} -> keep`,
                    condTone: "brass",
                    phase: "keep",
                    badgeText: "KEEP FRONT",
                    badgeTone: "brass",
                });
            }

            while (dq.length > 0 && dq[dq.length - 1] < nums[i]) {
                const popped = dq.pop();
                pushStep(`i = ${i}: pop_back(${popped})`, `${popped} < ${nums[i]}, drop strictly smaller trailing value.`, {
                    winL: i - k + 1,
                    winR: i,
                    activeI: i,
                    poppedBack: popped,
                    condText: `${popped} < ${nums[i]} -> pop_back()`,
                    condTone: "crimson",
                    phase: "pop",
                    badgeText: "POP BACK",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                });
            }

            dq.push(nums[i]);
            pushStep(`i = ${i}: push_back(${nums[i]})`, `Add entering element ${nums[i]} to the back of dq.`, {
                winL: i - k + 1,
                winR: i,
                activeI: i,
                condText: `dq.push_back(${nums[i]})`,
                condTone: "teal",
                phase: "push",
                badgeText: "PUSH BACK",
                badgeTone: "teal",
                badgeIcon: "right",
            });
        }

        result.push(dq[0]);
        pushStep(`Final window max = ${dq[0]}`, `Finished scanning all windows; return [${result.join(", ")}].`, {
            winL: n - k,
            winR: n - 1,
            condText: `return [${result.join(", ")}]`,
            condTone: "emerald",
            phase: "done",
            badgeText: "COMPLETE",
            badgeTone: "emerald",
            badgeIcon: "check",
        });

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
