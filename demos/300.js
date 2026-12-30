/**
 * Interactive obsidian atelier SVG stage for LeetCode #300: Longest Increasing Subsequence.
 * Grounded strictly in `0/300. Longest Increasing Subsequence.md`:
 *   - vector<int> tails;
 *   - For each num in nums:
 *       auto it = lower_bound(tails.begin(), tails.end(), num);
 *       if (it == tails.end()) tails.push_back(num);
 *       else *it = num;
 *   - return tails.size();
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

function computeArrayLayout(n, cardY) {
    const innerW = 816;
    if (n <= 10) {
        const gap = n <= 6 ? 16 : 10;
        const tileW = Math.min(78, Math.floor((innerW - (n - 1) * gap) / n));
        const tileH = 44;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 46;
        const tiles = Array.from({ length: n }, (_, i) => {
            const x = startX + i * (tileW + gap);
            return { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 };
        });
        return { tiles, cardH: 112 };
    }
    const perRow = Math.ceil(n / 2);
    const gap = 8;
    const tileW = Math.min(68, Math.floor((innerW - (perRow - 1) * gap) / perRow));
    const tileH = 38;
    const rowGap = 22;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const s = r * perRow;
        const e = Math.min(n, s + perRow);
        const cnt = e - s;
        const totalW = cnt * tileW + (cnt - 1) * gap;
        const startX = (920 - totalW) / 2;
        const y0 = cardY + 42 + r * (tileH + rowGap);
        for (let i = s; i < e; i += 1) {
            const x = startX + (i - s) * (tileW + gap);
            tiles.push({ x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2 });
        }
    }
    return { tiles, cardH: 158 };
}

function renderLisSvg(snap) {
    const nums = snap.nums;
    const n = nums.length;
    const arrCardY = 58;
    const arrLayout = computeArrayLayout(n, arrCardY);
    const tailsCardY = arrCardY + arrLayout.cardH + 14;
    const tailsCardH = 242;
    const retY = tailsCardY + tailsCardH + 14;
    const totalH = retY + 74 + 20;

    const svg = createAtelierCanvas(920, totalH, `Longest Increasing Subsequence state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "300. Longest Increasing Subsequence",
        subtitle: "|  Patience sorting + lower_bound",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. nums Card
    drawCard(svg, 32, arrCardY, 856, arrLayout.cardH);
    svg.appendChild(svgEl("text", { x: 52, y: arrCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums"));
    svg.appendChild(svgEl("text", { x: 100, y: arrCardY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n})`));

    const activeTile = snap.activeIdx !== null ? arrLayout.tiles[snap.activeIdx] : null;
    arrLayout.tiles.forEach((tile, idx) => {
        const val = nums[idx];
        const isActive = snap.activeIdx === idx;
        const isPast = snap.activeIdx !== null ? idx < snap.activeIdx : snap.done;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.2;

        if (isActive) {
            const glow = snap.op === "append" ? PALETTE.emeraldGlow : PALETTE.brassGlow;
            const brd = snap.op === "append" ? PALETTE.emerald : PALETTE.brass;
            svg.appendChild(svgEl("rect", { x: tile.x - 3, y: tile.y - 3, width: tile.w + 6, height: tile.h + 6, rx: 11, fill: "none", stroke: glow, "stroke-width": 3.5 }));
            fill = snap.op === "append" ? PALETTE.emeraldBg : PALETTE.brassBg;
            border = brd;
            fg = snap.op === "append" ? PALETTE.emerald : PALETTE.brassBright;
            bw = 2.1;
        } else if (isPast) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
            bw = 1.3;
        }

        svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 8, fill, stroke: border, "stroke-width": bw }));
        const str = String(val);
        svg.appendChild(svgEl("text", { x: tile.cx, y: tile.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(str, tile.w - 10, 15, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, str));
        svg.appendChild(svgEl("text", { x: tile.cx, y: tile.y + tile.h + 11, fill: isActive ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": isActive ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, `${idx}`));
    });

    // 2. tails Bar Stage
    drawCard(svg, 32, tailsCardY, 856, tailsCardH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: tailsCardY + 21, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "tails"));
    svg.appendChild(svgEl("text", { x: 100, y: tailsCardY + 21, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(tails[k] = smallest tail of any increasing subsequence of length k + 1)"));

    const minV = Math.min(...nums);
    const maxV = Math.max(...nums);
    const span = Math.max(1, maxV - minV);
    const chartBaseY = tailsCardY + tailsCardH - 42;
    const chartTopY = tailsCardY + 52;
    const chartH = chartBaseY - chartTopY;
    const valToHeight = (v) => Math.max(22, Math.round(22 + ((v - minV) / span) * (chartH - 28)));

    // Reference level line for active num
    if (snap.activeNum !== null) {
        const refY = chartBaseY - valToHeight(snap.activeNum);
        svg.appendChild(svgEl("line", { x1: 54, y1: refY, x2: 866, y2: refY, stroke: PALETTE.brass, "stroke-width": 1.3, "stroke-dasharray": "6 5", opacity: "0.75" }));
        const refLbl = `num = ${snap.activeNum}`;
        drawPill(svg, 822, refY, Math.max(76, estTextWidth(refLbl, 10, true) + 18), 20, refLbl, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10,
            fontWeight: 700,
        });
    }

    const tails = snap.tails;
    const slotCount = Math.max(1, tails.length);
    const gap = tails.length <= 8 ? 16 : 8;
    const barW = Math.min(82, Math.floor((710 - (slotCount - 1) * gap) / slotCount));
    const totalRowW = slotCount * barW + (slotCount - 1) * gap;
    const startX = 64 + (700 - totalRowW) / 2;

    if (!tails.length) {
        svg.appendChild(svgEl("text", { x: 460, y: (chartTopY + chartBaseY) / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "(empty tails vector)"));
    }

    let beamTarget = null;
    tails.forEach((val, idx) => {
        const bx = startX + idx * (barW + gap);
        const bcx = bx + barW / 2;
        const bh = valToHeight(val);
        const by = chartBaseY - bh;
        const isTarget = snap.targetIdx === idx;
        const isAppended = isTarget && snap.op === "append";
        const isReplaced = isTarget && snap.op === "replace";

        let fill = PALETTE.tealBg;
        let border = PALETTE.teal;
        let fg = PALETTE.tealBright;
        if (isAppended) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (isReplaced) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        }

        if (isTarget) {
            svg.appendChild(svgEl("rect", { x: bx - 3, y: by - 3, width: barW + 6, height: bh + 6, rx: 10, fill: "none", stroke: isAppended ? PALETTE.emeraldGlow : PALETTE.brassGlow, "stroke-width": 4 }));
            beamTarget = [bcx, by - 4];
        }

        svg.appendChild(svgEl("rect", { x: bx, y: by, width: barW, height: bh, rx: 8, fill, stroke: border, "stroke-width": isTarget ? 2.2 : 1.5 }));
        const vStr = String(val);
        svg.appendChild(svgEl("text", { x: bcx, y: by + Math.min(20, bh / 2), fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vStr, barW - 8, 14.5, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vStr));

        if (isReplaced && snap.prevVal !== null) {
            drawPill(svg, bcx, by - 14, Math.max(54, estTextWidth(`${snap.prevVal}->${val}`, 9.5, true) + 16), 18, `${snap.prevVal}->${val}`, {
                fill: PALETTE.brassBg,
                border: PALETTE.brass,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
                fontWeight: 700,
            });
        }

        svg.appendChild(svgEl("text", { x: bcx, y: chartBaseY + 14, fill: isTarget ? fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `[${idx}]`));
        svg.appendChild(svgEl("text", { x: bcx, y: chartBaseY + 29, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `len ${idx + 1}`));
    });

    // Top-layer Bezier beam from active nums[i] tile to target tails slot
    if (activeTile && beamTarget && (snap.op === "append" || snap.op === "replace")) {
        const p0 = [activeTile.cx, activeTile.y + activeTile.h + 4];
        const p2 = beamTarget;
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 - 12];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const color = snap.op === "append" ? PALETTE.emerald : PALETTE.brass;
        const glow = snap.op === "append" ? PALETTE.emeraldGlow : PALETTE.brassGlow;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: glow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.3, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, color, 8.5, 4.6);
    }

    // 3. Return Card
    const retCy = retY + 37;
    drawCard(svg, 32, retY, 856, 74, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULT"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: snap.opColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.opText, 270, 12, 9.2, true), "dominant-baseline": "central" }, snap.opText));

    drawPill(svg, 480, retCy, 166, 36, `LIS = ${tails.length}`, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.tealBg,
        border: snap.done ? PALETTE.emerald : PALETTE.teal,
        fg: snap.done ? PALETTE.emerald : PALETTE.tealBright,
        fontFamily: FONT_MONO,
        fontSize: 16,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
        strokeWidth: 1.6,
    });

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n log n) time  |  O(n) space"));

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
                    host.appendChild(renderLisSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 300,
    title: "300. Longest Increasing Subsequence",
    subtitle: "Maintain optimal ending values in `tails` using `lower_bound` — append to grow length, or replace to lower a tail.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [10, 9, 2, 5, 3, 7, 101, 18] } },
        { name: "All Equal", input: { nums: [7, 7, 7, 7, 7] } },
        { name: "Tricky Tails", input: { nums: [4, 10, 4, 3, 8, 9] } },
        { name: "Interleaved", input: { nums: [0, 1, 0, 3, 2, 3] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "10, 9, 2, 5, 3, 7, 101, 18",
        },
    ],
    code: [
        "int lengthOfLIS(vector<int>& nums) {",
        "    vector<int> tails;",
        "    for (auto &num : nums) {",
        "        auto it = lower_bound(tails.begin(), tails.end(), num);",
        "        if (it == tails.end())",
        "            tails.push_back(num);",
        "        else",
        "            *it = num;",
        "    }",
        "    return tails.size();",
        "}",
    ],
    randomInput() {
        const len = 6 + Math.floor(Math.random() * 6);
        const nums = Array.from({ length: len }, () => Math.floor(Math.random() * 31) - 5);
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 18) {
            throw new Error("Please enter at most 18 elements in nums for clear visualization.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const tails = [];
        const steps = [];

        steps.push(
            makeStep(
                "Initialize empty tails",
                "Each `tails[k]` stores the smallest ending value of any strictly increasing subsequence of length `k + 1`.",
                {
                    nums,
                    tails: [],
                    activeIdx: null,
                    activeNum: null,
                    targetIdx: null,
                    prevVal: null,
                    op: "idle",
                    done: false,
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    opText: "vector<int> tails = {};",
                    opColor: PALETTE.textMuted,
                }
            )
        );

        for (let i = 0; i < nums.length; i += 1) {
            const num = nums[i];
            // lower_bound: first index with tails[idx] >= num
            let lo = 0;
            let hi = tails.length;
            while (lo < hi) {
                const mid = (lo + hi) >> 1;
                if (tails[mid] < num) lo = mid + 1;
                else hi = mid;
            }

            if (lo === tails.length) {
                tails.push(num);
                steps.push(
                    makeStep(
                        `i = ${i}: append ${num} (tails.push_back)`,
                        `No tail >= ${num}; appended to \`tails[${lo}]\`. Longest length grows to ${tails.length}.`,
                        {
                            nums,
                            tails: tails.slice(),
                            activeIdx: i,
                            activeNum: num,
                            targetIdx: lo,
                            prevVal: null,
                            op: "append",
                            done: false,
                            badgeText: `PUSH ${num}`,
                            badgeTone: "emerald",
                            badgeIcon: "up_right",
                            opText: `tails.push_back(${num})`,
                            opColor: PALETTE.emerald,
                        }
                    )
                );
            } else {
                const prev = tails[lo];
                tails[lo] = num;
                steps.push(
                    makeStep(
                        `i = ${i}: replace tails[${lo}] (${prev} -> ${num})`,
                        `\`lower_bound\` found \`tails[${lo}] = ${prev} >= ${num}\`; lowered tail to ${num} while keeping LIS length ${tails.length}.`,
                        {
                            nums,
                            tails: tails.slice(),
                            activeIdx: i,
                            activeNum: num,
                            targetIdx: lo,
                            prevVal: prev,
                            op: "replace",
                            done: false,
                            badgeText: `REPLACE [${lo}]`,
                            badgeTone: "brass",
                            badgeIcon: "down",
                            opText: `*it = ${num}  (was ${prev})`,
                            opColor: PALETTE.brassBright,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Return tails.size() = ${tails.length}`,
                `Finished all ${nums.length} elements. The longest strictly increasing subsequence has length ${tails.length}.`,
                {
                    nums,
                    tails: tails.slice(),
                    activeIdx: null,
                    activeNum: null,
                    targetIdx: null,
                    prevVal: null,
                    op: "done",
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    opText: `return tails.size(); -> ${tails.length}`,
                    opColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: tails.length, computationComplete: true });
        return steps;
    },
};
