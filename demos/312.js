/**
 * Interactive obsidian atelier SVG visualization for LeetCode #312:
 * Burst Balloons (both approaches from `0/312. Burst Balloons.md`):
 *   - Approach 1: Top-down memoized recursion solve(balloons, left, right, memo)
 *   - Approach 2: Bottom-up interval DP expanding span len = right - left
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
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function renderBalloonsSvg(snap) {
    const { balloons, dp, left, right, mid, mode } = snap;
    const m = balloons.length;
    const cellSize = m <= 6 ? 40 : m <= 7 ? 35 : 31;
    const cellGap = 4;
    const tableH = m * (cellSize + cellGap) + 64;
    const topH = 148;
    const tableY = 58 + topH + 12;
    const botY = tableY + tableH + 12;
    const retY = botY + 72 + 12;
    const totalH = retY + 60 + 20;

    const svg = createAtelierCanvas(920, totalH, `Burst Balloons state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "312. Burst Balloons",
        subtitle: mode === "topdown" ? "|  Top-down memoization" : "|  Bottom-up interval DP",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Padded Balloons Strip
    drawCard(svg, 32, 58, 856, topH);
    svg.appendChild(
        svgEl("text", { x: 52, y: 78, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "balloons")
    );
    svg.appendChild(
        svgEl("text", { x: 132, y: 78, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(padded with sentinel 1s at 0 and ${m - 1})`)
    );

    if (left !== null && right !== null) {
        const spanText = `interval (${left}, ${right})  |  len = ${right - left}`;
        const sw = Math.max(168, Math.ceil(estTextWidth(spanText, 10.6, true) + 24));
        drawPill(svg, 868 - sw / 2, 78, sw, 22, spanText, {
            fill: PALETTE.brassBg,
            border: PALETTE.brass,
            fg: PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 10.6,
            fontWeight: 600,
        });
    }

    const bGap = Math.min(28, Math.max(10, Math.floor((760 - m * 66) / Math.max(1, m - 1))));
    const bW = Math.min(68, Math.floor((760 - (m - 1) * bGap) / m));
    const bH = 52;
    const totalBW = m * bW + (m - 1) * bGap;
    const startX = (920 - totalBW) / 2;
    const bY = 114;
    const bCenters = [];

    for (let idx = 0; idx < m; idx += 1) {
        const x = startX + idx * (bW + bGap);
        const cx = x + bW / 2;
        const cy = bY + bH / 2;
        bCenters.push(cx);

        const isPad = idx === 0 || idx === m - 1;
        const isBound = idx === left || idx === right;
        const isMid = idx === mid;
        const inLeftSub = left !== null && mid !== null && idx > left && idx < mid;
        const inRightSub = right !== null && mid !== null && idx > mid && idx < right;
        const inInterval = left !== null && right !== null && idx > left && idx < right;

        let fill = PALETTE.cardInner;
        let border = isPad ? PALETTE.border : PALETTE.borderStrong;
        let fg = isPad ? PALETTE.textSubtle : PALETTE.text;
        let bw = 1.4;

        if (isMid) {
            const t = snap.improved ? TONES.emerald : TONES.brass;
            svg.appendChild(svgEl("rect", { x: x - 4, y: bY - 4, width: bW + 8, height: bH + 8, rx: 22, fill: "none", stroke: t.glow, "stroke-width": 4.5 }));
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 2.2;
        } else if (isBound) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.0;
        } else if (inLeftSub) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.7;
        } else if (inRightSub) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.7;
        } else if (inInterval) {
            fill = PALETTE.brassBg;
            border = PALETTE.borderStrong;
        }

        // Balloon stem
        svg.appendChild(svgEl("line", { x1: cx, y1: bY + bH, x2: cx, y2: bY + bH + 9, stroke: border, "stroke-width": 1.2 }));
        // Balloon body
        svg.appendChild(
            svgEl("rect", {
                x,
                y: bY,
                width: bW,
                height: bH,
                rx: 18,
                fill,
                stroke: border,
                "stroke-width": bw,
                "stroke-dasharray": isPad ? "4 3" : null,
            })
        );
        svg.appendChild(
            svgEl(
                "text",
                { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(balloons[idx]), bW - 14, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                String(balloons[idx])
            )
        );

        const role = isMid ? "mid" : idx === left ? "L" : idx === right ? "R" : isPad ? "pad" : `${idx}`;
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: bY + bH + 22,
                    fill: isMid ? (snap.improved ? PALETTE.emerald : PALETTE.brassBright) : isBound ? PALETTE.crimsonBright : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 10,
                    "font-weight": isMid || isBound ? 700 : 400,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                role
            )
        );
    }

    // Arc connecting L, mid, R above balloons
    if (left !== null && right !== null) {
        const pL = [bCenters[left], bY - 2];
        const pR = [bCenters[right], bY - 2];
        const pCtrl = [(pL[0] + pR[0]) / 2, bY - 24];
        const d = `M ${pL[0]} ${pL[1]} Q ${pCtrl[0]} ${pCtrl[1]} ${pR[0]} ${pR[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.crimson, "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.85 }));
        if (mid !== null) {
            const pM = [bCenters[mid], bY - 2];
            svg.appendChild(svgEl("line", { x1: pM[0], y1: pM[1], x2: pM[0], y2: bY - 12, stroke: snap.improved ? PALETTE.emerald : PALETTE.brass, "stroke-width": 2.2 }));
            svg.appendChild(svgEl("circle", { cx: pM[0], cy: bY - 12, r: 3.5, fill: snap.improved ? PALETTE.emerald : PALETTE.brass }));
        }
    }

    // 2. Middle Card: Upper-Triangular DP Table + Stack/Sweep Side Info
    drawCard(svg, 32, tableY, 856, tableH);
    const tblName = mode === "topdown" ? "memo[left][right]" : "dp[left][right]";
    svg.appendChild(svgEl("text", { x: 52, y: tableY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, tblName));

    const gridOriginX = 96;
    const gridOriginY = tableY + 46;
    const colHdrY = tableY + 34;

    for (let c = 0; c < m; c += 1) {
        const cx = gridOriginX + c * (cellSize + cellGap) + cellSize / 2;
        svg.appendChild(svgEl("text", { x: cx, y: colHdrY, fill: c === right ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": c === right ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, `r=${c}`));
    }

    for (let r = 0; r < m; r += 1) {
        const ry = gridOriginY + r * (cellSize + cellGap);
        svg.appendChild(svgEl("text", { x: gridOriginX - 18, y: ry + cellSize / 2, fill: r === left ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "font-weight": r === left ? 700 : 400, "text-anchor": "end", "dominant-baseline": "central" }, `l=${r}`));

        for (let c = r + 1; c < m; c += 1) {
            const cx = gridOriginX + c * (cellSize + cellGap);
            const isBase = c === r + 1;
            const isTarget = left === r && right === c;
            const isLeftSub = left === r && mid === c;
            const isRightSub = mid === r && right === c;
            const isFinal = snap.finalResult !== null && r === 0 && c === m - 1;
            const val = dp[r][c];

            let fill = isBase ? PALETTE.cardInner : PALETTE.cardInner;
            let border = isBase ? PALETTE.border : PALETTE.borderStrong;
            let fg = isBase ? PALETTE.textSubtle : val > 0 ? PALETTE.text : PALETTE.textSubtle;
            let bw = 1.2;

            if (isFinal) {
                svg.appendChild(svgEl("rect", { x: cx - 3, y: ry - 3, width: cellSize + 6, height: cellSize + 6, rx: 8, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.1;
            } else if (isTarget) {
                const t = snap.improved || snap.memoHit ? TONES.emerald : TONES.brass;
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                bw = 2.0;
            } else if (isLeftSub) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.9;
            } else if (isRightSub) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.9;
            } else if (val > 0) {
                fill = PALETTE.indigoBg;
                border = PALETTE.borderStrong;
                fg = PALETTE.text;
            }

            svg.appendChild(svgEl("rect", { x: cx, y: ry, width: cellSize, height: cellSize, rx: 6, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(
                svgEl(
                    "text",
                    { x: cx + cellSize / 2, y: ry + cellSize / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), cellSize - 6, 11.5, 8, true), "font-weight": isTarget || isLeftSub || isRightSub || isFinal ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" },
                    String(val)
                )
            );
        }
    }

    // Dependency lines from (left, mid) and (mid, right) to (left, right)
    if (left !== null && right !== null && mid !== null) {
        const tgtX = gridOriginX + right * (cellSize + cellGap) + cellSize / 2;
        const tgtY = gridOriginY + left * (cellSize + cellGap) + cellSize / 2;
        const lX = gridOriginX + mid * (cellSize + cellGap) + cellSize / 2;
        const rY = gridOriginY + mid * (cellSize + cellGap) + cellSize / 2;
        svg.appendChild(svgEl("line", { x1: lX + cellSize / 2 - 2, y1: tgtY, x2: tgtX - cellSize / 2 + 2, y2: tgtY, stroke: PALETTE.teal, "stroke-width": 1.6, "stroke-dasharray": "3 2" }));
        svg.appendChild(svgEl("line", { x1: tgtX, y1: rY - cellSize / 2 + 2, x2: tgtX, y2: tgtY + cellSize / 2 - 2, stroke: PALETTE.indigo, "stroke-width": 1.6, "stroke-dasharray": "3 2" }));
    }

    // Right-hand side explanation panel inside middle card
    const sideX = 468;
    const sideW = 398;
    svg.appendChild(svgEl("line", { x1: sideX - 18, y1: tableY + 20, x2: sideX - 18, y2: tableY + tableH - 20, stroke: PALETTE.border, "stroke-width": 1.2 }));

    svg.appendChild(
        svgEl("text", { x: sideX, y: tableY + 34, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "COLOR LEGEND")
    );
    const legs = [
        { color: PALETTE.brass, label: "target cell (left, right)" },
        { color: PALETTE.teal, label: "left subproblem (left, mid)" },
        { color: PALETTE.indigo, label: "right subproblem (mid, right)" },
        { color: PALETTE.emerald, label: "new best / memo hit / answer" },
    ];
    legs.forEach((lg, idx) => {
        const ly = tableY + 58 + idx * 24;
        svg.appendChild(svgEl("rect", { x: sideX, y: ly - 6, width: 12, height: 12, rx: 3, fill: "none", stroke: lg.color, "stroke-width": 2 }));
        svg.appendChild(svgEl("text", { x: sideX + 20, y: ly, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11.2, "dominant-baseline": "central" }, lg.label));
    });

    svg.appendChild(svgEl("line", { x1: sideX, y1: tableY + 158, x2: sideX + sideW, y2: tableY + 158, stroke: PALETTE.border, "stroke-width": 1.1 }));

    if (mode === "topdown") {
        svg.appendChild(
            svgEl("text", { x: sideX, y: tableY + 178, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, `CALL STACK (depth = ${snap.stack.length})`)
        );
        const shown = snap.stack.slice(-5);
        let sx = sideX;
        const sy = tableY + 210;
        if (shown.length === 0) {
            svg.appendChild(svgEl("text", { x: sideX, y: sy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "(empty)"));
        } else {
            shown.forEach((fr, idx) => {
                const lbl = `(${fr.l},${fr.r})`;
                const pw = 56;
                const isTop = idx === shown.length - 1;
                drawPill(svg, sx + pw / 2, sy, pw, 24, lbl, {
                    fill: isTop ? PALETTE.brassBg : PALETTE.cardInner,
                    border: isTop ? PALETTE.brass : PALETTE.borderStrong,
                    fg: isTop ? PALETTE.brassBright : PALETTE.textMuted,
                    fontFamily: FONT_MONO,
                    fontSize: 10.5,
                    fontWeight: isTop ? 700 : 500,
                });
                sx += pw + 8;
            });
        }
    } else {
        svg.appendChild(
            svgEl("text", { x: sideX, y: tableY + 178, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "INTERVAL LENGTH SWEEP")
        );
        let lx = sideX;
        const ly = tableY + 210;
        for (let k = 2; k < m; k += 1) {
            const isCur = snap.sweepLen === k;
            const isDone = snap.sweepLen !== null && k < snap.sweepLen;
            const pw = 46;
            drawPill(svg, lx + pw / 2, ly, pw, 24, `len=${k}`, {
                fill: isCur ? PALETTE.brassBg : isDone ? PALETTE.indigoBg : PALETTE.cardInner,
                border: isCur ? PALETTE.brass : isDone ? PALETTE.borderStrong : PALETTE.border,
                fg: isCur ? PALETTE.brassBright : isDone ? PALETTE.textMuted : PALETTE.textSubtle,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: isCur ? 700 : 500,
            });
            lx += pw + 6;
        }
    }

    // 3. Formula Breakdown Card
    drawCard(svg, 32, botY, 856, 72, snap.improved ? PALETTE.emerald : PALETTE.border, snap.improved ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CANDIDATE RECURRENCE")
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: botY + 46, fill: snap.formulaColor || PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 810, 12.8, 9.2, true), "font-weight": 700, "dominant-baseline": "central" }, snap.formulaText)
    );

    // 4. Bottom Return Bar
    const retCy = retY + 30;
    const done = snap.finalResult !== null;
    drawCard(svg, 32, retY, 856, 60, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 114, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, mode === "topdown" ? `memo[0][${m - 1}]` : `dp[0][${m - 1}]`));
    drawPill(svg, 412, retCy, 134, 34, done ? String(snap.finalResult) : "?", {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 18,
        fontWeight: 700,
        icon: done ? "check" : null,
        iconScale: 0.92,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 355, 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight)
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
                    host.appendChild(renderBalloonsSvg(snap));
                },
            },
        ],
    };
}

function cloneTable(tbl) {
    return tbl.map((row) => [...row]);
}

function validateNums(input) {
    const nums = input?.nums;
    if (!Array.isArray(nums) || nums.length < 1 || nums.length > 6) {
        throw new Error("nums must contain between 1 and 6 integers.");
    }
    if (!nums.every((v) => Number.isInteger(v) && v >= 0 && v <= 100)) {
        throw new Error("All values in nums must be integers between 0 and 100.");
    }
    return nums;
}

const approach1 = {
    name: "Top-Down Memoization",
    subtitle: "Recursively picks `mid` as the **last** balloon burst in `(left, right)` and caches non-zero results in `memo[left][right]`.",
    code: [
        "int solve(vector<int>& balloons, int left, int right, vector<vector<int>>& memo) {",
        "    if (left + 1 == right)",
        "        return 0;",
        "    if (memo[left][right])",
        "        return memo[left][right];",
        "    for (int mid = left + 1; mid < right; ++mid)",
        "        memo[left][right] = max(memo[left][right],",
        "            balloons[left] * balloons[mid] * balloons[right] +",
        "            solve(balloons, left, mid, memo) +",
        "            solve(balloons, mid, right, memo));",
        "    return memo[left][right];",
        "}",
        "",
        "int maxCoins(vector<int>& nums) {",
        "    int n = nums.size();",
        "    vector<int> balloons(n + 2);",
        "    vector<vector<int>> memo(n + 2, vector<int>(n + 2));",
        "    for (int i = 0; i < n; ++i) balloons[i + 1] = nums[i];",
        "    balloons[0] = 1; balloons[n + 1] = 1;",
        "    return solve(balloons, 0, n + 1, memo);",
        "}",
    ],
    trace(input) {
        const nums = validateNums(input);
        const n = nums.length;
        const m = n + 2;
        const balloons = [1, ...nums, 1];
        const memo = Array.from({ length: m }, () => new Array(m).fill(0));
        const stack = [];
        const steps = [];
        let truncated = false;
        const MAX_STEPS = 176;
        let evals = 0;

        const pushStep = (title, note, snap) => {
            if (steps.length < MAX_STEPS) steps.push(makeStep(title, note, snap));
            else truncated = true;
        };

        pushStep(
            "Pad balloons with sentinel 1s",
            `Wrapped [${nums.join(", ")}] -> [${balloons.join(", ")}]. Calling solve(balloons, 0, ${n + 1}, memo).`,
            {
                mode: "topdown",
                balloons,
                dp: cloneTable(memo),
                left: 0,
                right: n + 1,
                mid: null,
                stack: [],
                sweepLen: null,
                improved: false,
                memoHit: false,
                badgeText: "INIT",
                badgeTone: "neutral",
                badgeIcon: null,
                formulaText: `balloons = [${balloons.join(", ")}]`,
                formulaColor: PALETTE.textMuted,
                finalResult: null,
                footerRight: `O(n^3) time  |  O(n^2) space`,
            }
        );

        function solve(left, right) {
            if (left + 1 === right) return 0;
            if (memo[left][right] !== 0) {
                pushStep(
                    `Memo hit: memo[${left}][${right}] = ${memo[left][right]}`,
                    `Reusing cached value for open interval (${left}, ${right}).`,
                    {
                        mode: "topdown",
                        balloons,
                        dp: cloneTable(memo),
                        left,
                        right,
                        mid: null,
                        stack: [...stack, { l: left, r: right }],
                        sweepLen: null,
                        improved: false,
                        memoHit: true,
                        badgeText: "MEMO HIT",
                        badgeTone: "emerald",
                        badgeIcon: "check",
                        formulaText: `memo[${left}][${right}] = ${memo[left][right]} (cached)`,
                        formulaColor: PALETTE.emerald,
                        finalResult: null,
                        footerRight: `candidates tested: ${evals}`,
                    }
                );
                return memo[left][right];
            }

            stack.push({ l: left, r: right });
            for (let mid = left + 1; mid < right; mid += 1) {
                evals += 1;
                const leftSub = solve(left, mid);
                const rightSub = solve(mid, right);
                const gain = balloons[left] * balloons[mid] * balloons[right];
                const cand = gain + leftSub + rightSub;
                const improved = cand > memo[left][right];
                const prev = memo[left][right];
                if (improved) memo[left][right] = cand;

                pushStep(
                    `(${left}, ${right}) mid=${mid}: ${improved ? `best ${prev} -> ${cand}` : `${cand} <= ${prev}`}`,
                    `Last burst ${balloons[mid]} gives ${balloons[left]}*${balloons[mid]}*${balloons[right]} = ${gain} plus subproblems ${leftSub} + ${rightSub}.`,
                    {
                        mode: "topdown",
                        balloons,
                        dp: cloneTable(memo),
                        left,
                        right,
                        mid,
                        stack: [...stack],
                        sweepLen: null,
                        improved,
                        memoHit: false,
                        badgeText: improved ? "NEW BEST" : "CHECK MID",
                        badgeTone: improved ? "emerald" : "brass",
                        badgeIcon: improved ? "check" : null,
                        formulaText: `${balloons[left]}*${balloons[mid]}*${balloons[right]} + ${leftSub} + ${rightSub} = ${cand}   (best = ${memo[left][right]})`,
                        formulaColor: improved ? PALETTE.emerald : PALETTE.brassBright,
                        finalResult: null,
                        footerRight: `candidates tested: ${evals}`,
                    }
                );
            }
            stack.pop();
            return memo[left][right];
        }

        const ans = solve(0, n + 1);
        steps.push(
            makeStep(
                `Complete: return ${ans}`,
                `Maximum coins for [${nums.join(", ")}] is ${ans}.`,
                {
                    mode: "topdown",
                    balloons,
                    dp: cloneTable(memo),
                    left: 0,
                    right: n + 1,
                    mid: null,
                    stack: [],
                    sweepLen: null,
                    improved: true,
                    memoHit: false,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    formulaText: `solve(balloons, 0, ${n + 1}, memo) = ${ans}`,
                    formulaColor: PALETTE.emerald,
                    finalResult: ans,
                    footerRight: `max coins = ${ans}  |  candidates = ${evals}`,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};

const approach2 = {
    name: "Bottom-Up Interval DP",
    subtitle: "Fills `dp[left][right]` diagonally by increasing span `len = right - left` from `2` up to `n + 1`.",
    code: [
        "int maxCoins(vector<int>& nums) {",
        "    int n = nums.size();",
        "    int m = n + 2;",
        "    vector<int> balloons(m);",
        "    vector<vector<int>> dp(m, vector<int>(m));",
        "    for (int i = 0; i < n; ++i) balloons[i + 1] = nums[i];",
        "    balloons[0] = 1; balloons[n + 1] = 1;",
        "",
        "    for (int len = 2; len < m; ++len)",
        "        for (int left = 0; left < m - len; ++left) {",
        "            int right = left + len;",
        "            for (int mid = left + 1; mid < right; ++mid)",
        "                dp[left][right] = max(dp[left][right],",
        "                    balloons[left] * balloons[mid] * balloons[right]",
        "                    + dp[left][mid] + dp[mid][right]);",
        "        }",
        "    return dp[0][n + 1];",
        "}",
    ],
    trace(input) {
        const nums = validateNums(input);
        const n = nums.length;
        const m = n + 2;
        const balloons = [1, ...nums, 1];
        const dp = Array.from({ length: m }, () => new Array(m).fill(0));
        const steps = [];
        let evals = 0;

        steps.push(
            makeStep(
                "Pad balloons & initialize dp[m][m]",
                `Padded [${nums.join(", ")}] -> [${balloons.join(", ")}]. Length-1 open intervals are base case 0.`,
                {
                    mode: "bottomup",
                    balloons,
                    dp: cloneTable(dp),
                    left: null,
                    right: null,
                    mid: null,
                    stack: [],
                    sweepLen: null,
                    improved: false,
                    memoHit: false,
                    badgeText: "INIT",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    formulaText: `balloons = [${balloons.join(", ")}],  m = ${m}`,
                    formulaColor: PALETTE.textMuted,
                    finalResult: null,
                    footerRight: `O(n^3) time  |  O(n^2) space`,
                }
            )
        );

        for (let len = 2; len < m; len += 1) {
            for (let left = 0; left < m - len; left += 1) {
                const right = left + len;
                for (let mid = left + 1; mid < right; mid += 1) {
                    evals += 1;
                    const gain = balloons[left] * balloons[mid] * balloons[right];
                    const leftSub = dp[left][mid];
                    const rightSub = dp[mid][right];
                    const cand = gain + leftSub + rightSub;
                    const prev = dp[left][right];
                    const improved = cand > prev;
                    if (improved) dp[left][right] = cand;

                    steps.push(
                        makeStep(
                            `len=${len}, (${left},${right}), mid=${mid}: ${improved ? `${prev} -> ${cand}` : `${cand}`}`,
                            `dp[${left}][${mid}]=${leftSub}, dp[${mid}][${right}]=${rightSub}, burst=${balloons[left]}*${balloons[mid]}*${balloons[right]}=${gain}.`,
                            {
                                mode: "bottomup",
                                balloons,
                                dp: cloneTable(dp),
                                left,
                                right,
                                mid,
                                stack: [],
                                sweepLen: len,
                                improved,
                                memoHit: false,
                                badgeText: improved ? "NEW BEST" : `LEN = ${len}`,
                                badgeTone: improved ? "emerald" : "brass",
                                badgeIcon: improved ? "check" : null,
                                formulaText: `${balloons[left]}*${balloons[mid]}*${balloons[right]} + ${leftSub} + ${rightSub} = ${cand}   (best = ${dp[left][right]})`,
                                formulaColor: improved ? PALETTE.emerald : PALETTE.brassBright,
                                finalResult: null,
                                footerRight: `len = ${len}/${m - 1}  |  candidates = ${evals}`,
                            }
                        )
                    );
                }
            }
        }

        const ans = dp[0][n + 1];
        steps.push(
            makeStep(
                `Complete: return dp[0][${n + 1}] = ${ans}`,
                `All intervals resolved bottom-up; maximum coins = ${ans}.`,
                {
                    mode: "bottomup",
                    balloons,
                    dp: cloneTable(dp),
                    left: 0,
                    right: n + 1,
                    mid: null,
                    stack: [],
                    sweepLen: m - 1,
                    improved: true,
                    memoHit: false,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    formulaText: `dp[0][${n + 1}] = ${ans}`,
                    formulaColor: PALETTE.emerald,
                    finalResult: ans,
                    footerRight: `max coins = ${ans}  |  candidates = ${evals}`,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: ans, computationComplete: true });
        return steps;
    },
};

export default {
    id: 312,
    title: "312. Burst Balloons",
    subtitle: "Interval DP choosing `mid` as the **last** balloon burst strictly inside `(left, right)`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { nums: [3, 1, 5, 8] } },
        { name: "Example 2", input: { nums: [1, 5] } },
        { name: "Three Balloons", input: { nums: [2, 4, 3] } },
        { name: "Single Balloon", input: { nums: [7] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (1 to 6 non-negative integers)",
            type: "array",
            placeholder: "3, 1, 5, 8",
        },
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 3); // 3..5
        const nums = Array.from({ length: len }, () => 1 + Math.floor(Math.random() * 9));
        return { nums };
    },
    approaches: [approach1, approach2],
};
