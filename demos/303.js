/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #303: Range Sum Query - Immutable.
 * Grounded strictly in `0/303. Range Sum Query - Immutable.md`:
 *   - prefixSum.resize(nums.size() + 1); prefixSum[0] = 0;
 *   - prefixSum[i + 1] = prefixSum[i] + nums[i];
 *   - sumRange(left, right) returns prefixSum[right + 1] - prefixSum[left];
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function parseQueries(raw, n) {
    const text = String(raw ?? "").trim();
    if (!text) return [[0, n - 1]];
    const pairs = [];
    const tokens = text.split(/[;,\n]+/).map((t) => t.trim()).filter(Boolean);
    // Support "[0,2],[2,5]" as well as "0:2, 2:5" or "0-2; 2-5"
    const normalized = text.includes("[")
        ? [...text.matchAll(/\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]/g)].map((m) => [Number(m[1]), Number(m[2])])
        : tokens.map((tok) => {
              const m = tok.match(/^(-?\d+)\s*[:\- ]\s*(-?\d+)$/);
              if (!m) throw new Error(`Invalid query "${tok}". Use format left:right (e.g. 0:2, 2:5).`);
              return [Number(m[1]), Number(m[2])];
          });

    for (const [l, r] of normalized) {
        if (!Number.isInteger(l) || !Number.isInteger(r) || l < 0 || r >= n || l > r) {
            throw new Error(`Query [${l}, ${r}] out of bounds for array length ${n} (require 0 <= left <= right < ${n}).`);
        }
        pairs.push([l, r]);
    }
    if (pairs.length === 0) {
        throw new Error("Provide at least one valid query like 0:2, 2:5.");
    }
    if (pairs.length > 6) {
        throw new Error("Please enter at most 6 queries for clear visualization.");
    }
    return pairs;
}

function renderSvg(snap) {
    const { nums, prefixSum } = snap;
    const n = nums.length;
    const pLen = n + 1;

    const numsCardY = 60;
    const numsCardH = 128;
    const prefCardY = numsCardY + numsCardH + 14;
    const prefCardH = 148;
    const retY = prefCardY + prefCardH + 14;
    const retH = 98;
    const totalH = retY + retH + 22;

    const svg = createAtelierCanvas(920, totalH, `Range Sum Query Immutable: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "303. Range Sum Query - Immutable",
        subtitle: `|  n = ${n}  |  O(n) build, O(1) query`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Shared horizontal grid aligned so prefixSum[k] sits on boundary before nums[k]
    const innerLeft = 72;
    const innerRight = 848;
    const cellGap = n <= 8 ? 10 : 6;
    const slotW = Math.min(76, Math.floor((innerRight - innerLeft - pLen * cellGap) / pLen));
    const totalPrefW = pLen * slotW + (pLen - 1) * cellGap;
    const prefStartX = (920 - totalPrefW) / 2;
    const numsStartX = prefStartX + (slotW + cellGap) / 2;

    const prefCx = (k) => prefStartX + k * (slotW + cellGap) + slotW / 2;
    const numsCx = (i) => numsStartX + i * (slotW + cellGap) + slotW / 2;

    // 1. Top Card: nums
    drawCard(svg, 32, numsCardY, 856, numsCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: numsCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "nums")
    );
    svg.appendChild(
        svgEl("text", { x: 100, y: numsCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "(immutable input)")
    );
    if (snap.query) {
        const [ql, qr] = snap.query;
        drawPill(svg, 796, numsCardY + 18, 152, 22, `sumRange(${ql}, ${qr})`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 11,
        });
    }

    const numsY = numsCardY + 46;
    const tileH = 48;

    // Range bracket over active query
    if (snap.query) {
        const [ql, qr] = snap.query;
        const bx1 = numsStartX + ql * (slotW + cellGap) - 3;
        const bx2 = numsStartX + qr * (slotW + cellGap) + slotW + 3;
        svg.appendChild(
            svgEl("rect", {
                x: bx1,
                y: numsY - 4,
                width: bx2 - bx1,
                height: tileH + 8,
                rx: 11,
                fill: PALETTE.emeraldBg,
                "fill-opacity": 0.35,
                stroke: PALETTE.emerald,
                "stroke-width": 1.6,
                "stroke-dasharray": "5 3",
            })
        );
    }

    for (let i = 0; i < n; i += 1) {
        const x = numsStartX + i * (slotW + cellGap);
        const cx = numsCx(i);
        const isBuild = snap.buildIdx === i;
        const inQuery = snap.query && i >= snap.query[0] && i <= snap.query[1];
        const inCanceled = snap.query && i < snap.query[0];

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (isBuild) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
        } else if (inQuery) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.8;
        } else if (inCanceled) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        }

        svg.appendChild(svgEl("rect", { x, y: numsY, width: slotW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: cx, y: numsY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(nums[i]), slotW - 10, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nums[i]))
        );
        svg.appendChild(
            svgEl("text", { x: cx, y: numsY + tileH + 15, fill: isBuild ? PALETTE.brassBright : inQuery ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `[${i}]`)
        );
    }

    // 2. Middle Card: prefixSum[0..n]
    drawCard(svg, 32, prefCardY, 856, prefCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: prefCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "prefixSum")
    );
    svg.appendChild(
        svgEl("text", { x: 140, y: prefCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "(size = n + 1, sentinel 0 at index 0)")
    );

    const prefY = prefCardY + 56;
    for (let k = 0; k < pLen; k += 1) {
        const x = prefStartX + k * (slotW + cellGap);
        const cx = prefCx(k);
        const val = prefixSum[k];
        const isBuildPrev = snap.buildIdx !== null && k === snap.buildIdx;
        const isBuildTarget = snap.buildIdx !== null && k === snap.buildIdx + 1;
        const isQueryHi = snap.query && k === snap.query[1] + 1;
        const isQueryLo = snap.query && k === snap.query[0];

        let fill = PALETTE.cardInner;
        let border = val === null ? PALETTE.border : PALETTE.borderStrong;
        let fg = val === null ? PALETTE.textSubtle : PALETTE.text;
        let bw = 1.3;

        if (isBuildTarget) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.1;
        } else if (isBuildPrev) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.8;
        } else if (isQueryHi) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isQueryLo) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.1;
        } else if (k === 0) {
            fill = PALETTE.card;
            fg = PALETTE.textMuted;
        }

        svg.appendChild(svgEl("rect", { x, y: prefY, width: slotW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));
        const disp = val === null ? "--" : String(val);
        svg.appendChild(
            svgEl("text", { x: cx, y: prefY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(disp, slotW - 10, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, disp)
        );
        svg.appendChild(
            svgEl("text", { x: cx, y: prefY + tileH + 15, fill: isQueryHi ? PALETTE.emerald : isQueryLo ? PALETTE.crimsonBright : isBuildTarget ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `p[${k}]`)
        );

        if (isQueryHi) {
            drawPill(svg, cx, prefY - 18, 56, 18, "+right+1", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 9.2 });
        } else if (isQueryLo) {
            drawPill(svg, cx, prefY - 18, 48, 18, "-left", { fill: PALETTE.crimsonGlow, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 9.2 });
        }
    }

    // Arrows for build step
    if (snap.buildIdx !== null) {
        const i = snap.buildIdx;
        drawArrowSegment(svg, [numsCx(i), numsY + tileH + 2], [prefCx(i + 1) - 4, prefY - 4], PALETTE.brass, { width: 2.0, headLen: 7.5 });
        const p0 = [prefCx(i), prefY + tileH + 24];
        const p2 = [prefCx(i + 1), prefY + tileH + 24];
        const p1 = [(p0[0] + p2[0]) / 2, prefY + tileH + 40];
        svg.appendChild(svgEl("path", { d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, fill: "none", stroke: PALETTE.teal, "stroke-width": 2 }));
        const mid = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, mid[0], mid[1], 56, 17, `+${nums[i]}`, { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9.5 });
    }

    // Subtraction arc for query step
    if (snap.query) {
        const [ql, qr] = snap.query;
        const p0 = [prefCx(ql), prefY + tileH + 22];
        const p2 = [prefCx(qr + 1), prefY + tileH + 22];
        const p1 = [(p0[0] + p2[0]) / 2, prefY + tileH + 44];
        svg.appendChild(svgEl("path", { d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.2, "stroke-linecap": "round" }));
        const diff = prefixSum[qr + 1] - prefixSum[ql];
        const arcLbl = `${prefixSum[qr + 1]} - (${prefixSum[ql]}) = ${diff}`;
        const arcW = Math.min(260, Math.max(120, Math.ceil(estTextWidth(arcLbl, 11, true) + 24)));
        const apex = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, Math.max(52 + arcW / 2, Math.min(868 - arcW / 2, apex[0])), apex[1], arcW, 20, arcLbl, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 10.8,
        });
    }

    // 3. Bottom Card: Formula & Query Log
    drawCard(svg, 32, retY, 856, retH, snap.query ? PALETTE.emerald : PALETTE.border, snap.query ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, snap.query ? "QUERY RESULT" : "FORMULA")
    );
    svg.appendChild(
        svgEl("text", { x: 162, y: retY + 24, fill: snap.formulaColor || PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 520, 14, 10, true), "font-weight": 700, "dominant-baseline": "central" }, snap.formulaText)
    );
    if (snap.queryResult !== null && snap.queryResult !== undefined) {
        drawPill(svg, 804, retY + 24, 116, 30, `= ${snap.queryResult}`, {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 15,
            icon: "check",
            iconScale: 0.85,
        });
    }

    // Executed query chips
    const log = snap.queryLog || [];
    svg.appendChild(
        svgEl("text", { x: 52, y: retY + 68, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "LOG")
    );
    if (log.length === 0) {
        svg.appendChild(svgEl("text", { x: 96, y: retY + 68, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, "No sumRange queries executed yet"));
    } else {
        let cx = 96;
        log.forEach((item, idx) => {
            const label = `[${item.l}, ${item.r}] -> ${item.ans}`;
            const w = Math.max(92, Math.ceil(estTextWidth(label, 11, true) + 22));
            if (cx + w > 870) return;
            const isCur = idx === log.length - 1 && Boolean(snap.query);
            drawPill(svg, cx + w / 2, retY + 68, w, 24, label, {
                fill: isCur ? PALETTE.emeraldBg : PALETTE.cardInner,
                border: isCur ? PALETTE.emerald : PALETTE.borderStrong,
                fg: isCur ? PALETTE.emerald : PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 10.8,
            });
            cx += w + 8;
        });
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
                    host.appendChild(renderSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 303,
    title: "303. Range Sum Query - Immutable — Prefix Sums",
    subtitle:
        "Builds `prefixSum` of size `n + 1` in one $O(n)$ pass so every `sumRange(left, right)` answers in $O(1)$ via `prefixSum[right + 1] - prefixSum[left]`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [-2, 0, 3, -5, 2, -1], queries: "0:2, 2:5, 0:5" } },
        { name: "Single Elements", input: { nums: [7, -3, 4, 2], queries: "0:0, 2:2, 1:3" } },
        { name: "All Negatives", input: { nums: [-4, -1, -7, -2, -5], queries: "1:3, 0:4, 2:2" } },
        { name: "Ascending", input: { nums: [1, 2, 3, 4, 5, 6], queries: "0:5, 1:4, 3:5" } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (1 to 10 integers)",
            type: "array",
            placeholder: "-2, 0, 3, -5, 2, -1",
        },
        {
            key: "queries",
            label: "sumRange queries (e.g. 0:2, 2:5, 0:5)",
            type: "text",
            placeholder: "0:2, 2:5, 0:5",
        },
    ],
    code: [
        "class NumArray {",
        "    vector<int> prefixSum;",
        "public:",
        "    NumArray(vector<int>& nums) {",
        "        prefixSum.resize(nums.size() + 1);",
        "        prefixSum[0] = 0;",
        "        for (int i = 0; i < nums.size(); ++i)",
        "            prefixSum[i + 1] = prefixSum[i] + nums[i];",
        "    }",
        "    int sumRange(int left, int right) {",
        "        return prefixSum[right + 1] - prefixSum[left];",
        "    }",
        "};",
    ],
    randomInput() {
        const n = 4 + Math.floor(Math.random() * 5);
        const nums = Array.from({ length: n }, () => Math.floor(Math.random() * 19) - 9);
        const qCount = 2 + Math.floor(Math.random() * 2);
        const queries = [];
        for (let i = 0; i < qCount; i += 1) {
            const l = Math.floor(Math.random() * n);
            const r = l + Math.floor(Math.random() * (n - l));
            queries.push(`${l}:${r}`);
        }
        return { nums, queries: queries.join(", ") };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 10) {
            throw new Error("nums must contain between 1 and 10 integers.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        const queries = parseQueries(input?.queries, nums.length);

        const prefixSum = Array(nums.length + 1).fill(null);
        prefixSum[0] = 0;
        const steps = [];

        steps.push(
            makeStep("Initialize prefixSum[0] = 0", "Allocate `n + 1` slots with a leading zero sentinel so `left = 0` needs no special case.", {
                nums,
                prefixSum: prefixSum.slice(),
                buildIdx: null,
                query: null,
                queryResult: null,
                queryLog: [],
                badgeText: "INIT",
                badgeTone: "neutral",
                badgeIcon: null,
                formulaText: "prefixSum[0] = 0",
                formulaColor: PALETTE.textMuted,
            })
        );

        for (let i = 0; i < nums.length; i += 1) {
            const prev = prefixSum[i];
            prefixSum[i + 1] = prev + nums[i];
            steps.push(
                makeStep(
                    `Build prefixSum[${i + 1}] = ${prefixSum[i + 1]}`,
                    `Added \`nums[${i}] = ${nums[i]}\` to \`prefixSum[${i}] = ${prev}\`.`,
                    {
                        nums,
                        prefixSum: prefixSum.slice(),
                        buildIdx: i,
                        query: null,
                        queryResult: null,
                        queryLog: [],
                        badgeText: `BUILD i=${i}`,
                        badgeTone: "teal",
                        badgeIcon: "right",
                        formulaText: `prefixSum[${i + 1}] = ${prev} + (${nums[i]}) = ${prefixSum[i + 1]}`,
                        formulaColor: PALETTE.tealBright,
                    }
                )
            );
        }

        const queryLog = [];
        const answers = [];
        queries.forEach(([l, r], qi) => {
            const ans = prefixSum[r + 1] - prefixSum[l];
            answers.push(ans | 0);
            queryLog.push({ l, r, ans });
            const isLast = qi === queries.length - 1;
            steps.push(
                makeStep(
                    `sumRange(${l}, ${r}) -> ${ans}`,
                    `Subtract prefix ending before index ${l} (${prefixSum[l]}) from prefix through index ${r} (${prefixSum[r + 1]}).`,
                    {
                        nums,
                        prefixSum: prefixSum.slice(),
                        buildIdx: null,
                        query: [l, r],
                        queryResult: ans,
                        queryLog: queryLog.slice(),
                        badgeText: isLast ? "COMPLETE" : `QUERY ${qi + 1}/${queries.length}`,
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        formulaText: `prefixSum[${r + 1}] - prefixSum[${l}] = ${prefixSum[r + 1]} - (${prefixSum[l]}) = ${ans}`,
                        formulaColor: PALETTE.emerald,
                    }
                )
            );
        });

        Object.assign(steps[steps.length - 1], { result: answers, computationComplete: true });
        return steps;
    },
};
