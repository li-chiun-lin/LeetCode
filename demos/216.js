/**
 * Interactive atelier SVG visualization for LeetCode #216: Combination Sum III.
 * Grounded strictly in `0/216. Combination Sum III.md`:
 *   - backtrack(remainingCount, remainingSum, candidate, selected, results)
 *   - Base case: remainingCount == 0 && remainingSum == 0 -> collect selected[1..9]
 *   - Guard: else if (remainingCount && remainingSum)
 *   - Loop candidate down to 1; if (!selected[candidate] && remainingSum - candidate >= 0),
 *     select, recurse(remainingCount - 1, remainingSum - candidate, candidate - 1), unselect.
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
    svgEl,
} from "../site/atelier_svg.js";

function renderCombSum3Svg(snap) {
    const width = 920;
    const bankY = 60;
    const bankH = 148;
    const midY = bankY + bankH + 12;
    const midH = 196;
    const resRows = Math.max(1, Math.min(3, Math.ceil(Math.max(1, snap.results.length) / 4)));
    const resY = midY + midH + 12;
    const resH = 54 + resRows * 36;
    const totalH = resY + resH + 20;

    const svg = createAtelierCanvas(width, totalH, `Combination Sum III state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "216. Combination Sum III",
        subtitle: `|  k = ${snap.k}, n = ${snap.n}  |  Descending backtracking`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
        width,
    });

    // 1. Digit Bank 1..9
    drawCard(svg, 32, bankY, 856, bankH);
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: bankY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            "selected[1..9]"
        )
    );
    svg.appendChild(
        svgEl(
            "text",
            { x: 174, y: bankY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" },
            "digits scanned from 9 down to 1"
        )
    );

    const guardPillTxt = `remCount = ${snap.remainingCount}   remSum = ${snap.remainingSum}`;
    const guardPillW = Math.max(200, Math.ceil(estTextWidth(guardPillTxt, 11.5, true) + 26));
    drawPill(svg, 868 - guardPillW / 2, bankY + 20, guardPillW, 24, guardPillTxt, {
        fill: snap.remainingCount === 0 && snap.remainingSum === 0 ? PALETTE.emeraldBg : PALETTE.brassBg,
        border: snap.remainingCount === 0 && snap.remainingSum === 0 ? PALETTE.emerald : PALETTE.brass,
        fg: snap.remainingCount === 0 && snap.remainingSum === 0 ? PALETTE.emerald : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
    });

    const tileW = 74;
    const tileH = 58;
    const gap = 14;
    const totalW = 9 * tileW + 8 * gap;
    const startX = (width - totalW) / 2;
    const tileY = bankY + 56;

    for (let d = 1; d <= 9; d += 1) {
        const x = startX + (d - 1) * (tileW + gap);
        const cx = x + tileW / 2;
        const cy = tileY + tileH / 2;
        const isSel = snap.selected[d];
        const isCand = snap.candidate === d && !snap.done;
        const isTooBig = snap.candidate === d && snap.status === "prune";
        const isAboveStart = snap.maxAllowed !== null && d > snap.maxAllowed && !isSel;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;
        let statusLbl = isSel ? "true" : "false";
        let statusColor = PALETTE.textSubtle;

        if (isSel && snap.status === "found") {
            svg.appendChild(svgEl("rect", { x: x - 4, y: tileY - 4, width: tileW + 8, height: tileH + 8, rx: 13, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
            statusColor = PALETTE.emerald;
        } else if (isSel) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.0;
            statusColor = PALETTE.tealBright;
        } else if (isTooBig) {
            svg.appendChild(svgEl("rect", { x: x - 3, y: tileY - 3, width: tileW + 6, height: tileH + 6, rx: 12, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.0;
            statusLbl = "skip";
            statusColor = PALETTE.crimsonBright;
        } else if (isCand) {
            svg.appendChild(svgEl("rect", { x: x - 3, y: tileY - 3, width: tileW + 6, height: tileH + 6, rx: 12, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.0;
            statusColor = PALETTE.brassBright;
        } else if (isAboveStart || snap.done) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
            statusLbl = isAboveStart ? "passed" : "false";
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 10, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": 21, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(d))
        );
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + tileH + 14, fill: statusColor, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, statusLbl)
        );

        if (isCand) {
            const pTone = isTooBig ? TONES.crimson : TONES.brass;
            drawPill(svg, cx, tileY - 19, 44, 17, `c=${d}`, {
                fill: pTone.fill,
                border: pTone.border,
                fg: pTone.fg,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
                fontWeight: 700,
            });
            drawVectorIcon(svg, cx, tileY - 5, "down", pTone.border, 0.72);
        }
    }

    // 2. Middle Left: Active Backtrack Path
    drawCard(svg, 32, midY, 442, midH, snap.status === "found" ? PALETTE.emerald : PALETTE.border, snap.status === "found" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE COMBINATION PATH")
    );
    drawPill(svg, 412, midY + 20, 88, 22, `depth = ${snap.path.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10,
    });

    const pathBoxY = midY + 42;
    drawCard(svg, 50, pathBoxY, 406, 56, PALETTE.border, 1.2, PALETTE.cardInner, 9);
    if (snap.path.length === 0) {
        svg.appendChild(
            svgEl("text", { x: 253, y: pathBoxY + 28, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "text-anchor": "middle", "dominant-baseline": "central" }, "[ empty path ]")
        );
    } else {
        const chipW = Math.min(44, Math.floor((370 - (snap.path.length - 1) * 8) / snap.path.length));
        const chipGap = 8;
        const rowW = snap.path.length * chipW + (snap.path.length - 1) * chipGap;
        const pStartX = 253 - rowW / 2;
        const chipTone = snap.status === "found" ? TONES.emerald : TONES.teal;
        snap.path.forEach((num, idx) => {
            const cx = pStartX + idx * (chipW + chipGap) + chipW / 2;
            drawPill(svg, cx, pathBoxY + 28, chipW, 30, String(num), {
                fill: chipTone.fill,
                border: chipTone.border,
                fg: chipTone.fg,
                fontFamily: FONT_MONO,
                fontSize: 14,
                fontWeight: 700,
            });
        });
    }

    const chosenSum = snap.path.reduce((a, b) => a + b, 0);
    const barX = 50;
    const barY = midY + 114;
    const barW = 406;
    const barH = 18;
    svg.appendChild(svgEl("rect", { x: barX, y: barY, width: barW, height: barH, rx: 9, fill: PALETTE.cardInner, stroke: PALETTE.borderStrong, "stroke-width": 1.1 }));
    const ratio = snap.n > 0 ? Math.min(1, Math.max(0, chosenSum / snap.n)) : 0;
    if (ratio > 0) {
        svg.appendChild(
            svgEl("rect", {
                x: barX + 2,
                y: barY + 2,
                width: Math.max(10, (barW - 4) * ratio),
                height: barH - 4,
                rx: 7,
                fill: snap.status === "found" ? PALETTE.emerald : PALETTE.teal,
            })
        );
    }
    svg.appendChild(
        svgEl("text", { x: 50, y: midY + 150, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, `path sum = ${chosenSum} / ${snap.n}`)
    );
    svg.appendChild(
        svgEl("text", { x: 456, y: midY + 150, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, `slots used = ${snap.path.length} / ${snap.k}`)
    );

    svg.appendChild(
        svgEl("text", { x: 50, y: midY + 176, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 404, 11, 8.8, true), "dominant-baseline": "central" }, snap.actionText)
    );

    // 3. Middle Right: Guard & Branch Condition
    drawCard(svg, 490, midY, 398, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 510, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BACKTRACK CHECK")
    );

    const checkRows = [
        {
            expr: "remainingCount == 0 && remainingSum == 0",
            ok: snap.remainingCount === 0 && snap.remainingSum === 0,
            val: `${snap.remainingCount} == 0 && ${snap.remainingSum} == 0`,
        },
        {
            expr: "remainingCount && remainingSum",
            ok: snap.remainingCount > 0 && snap.remainingSum > 0,
            val: `${snap.remainingCount} && ${snap.remainingSum}`,
        },
        {
            expr: snap.candidate ? `remainingSum - ${snap.candidate} >= 0` : "remainingSum - candidate >= 0",
            ok: snap.candidate ? snap.remainingSum - snap.candidate >= 0 : null,
            val: snap.candidate ? `${snap.remainingSum} - ${snap.candidate} = ${snap.remainingSum - snap.candidate}` : "-",
        },
    ];

    checkRows.forEach((row, idx) => {
        const ry = midY + 42 + idx * 46;
        const okTone = row.ok === true ? TONES.emerald : row.ok === false ? TONES.crimson : TONES.neutral;
        drawCard(svg, 508, ry, 362, 38, row.ok === null ? PALETTE.border : okTone.border, 1.2, row.ok === null ? PALETTE.cardInner : okTone.fill, 8);
        svg.appendChild(
            svgEl("text", { x: 520, y: ry + 13, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(row.expr, 250, 9.8, 8.2, true), "dominant-baseline": "central" }, row.expr)
        );
        svg.appendChild(
            svgEl("text", { x: 520, y: ry + 27, fill: okTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(row.val, 240, 10.5, 8.5, true), "font-weight": 700, "dominant-baseline": "central" }, row.val)
        );
        if (row.ok !== null) {
            drawPill(svg, 828, ry + 19, 64, 21, row.ok ? "TRUE" : "FALSE", {
                fill: PALETTE.card,
                border: okTone.border,
                fg: okTone.fg,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
                icon: row.ok ? "check" : "cross",
                iconScale: 0.72,
            });
        }
    });

    svg.appendChild(
        svgEl("text", { x: 510, y: midY + 180, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `calls visited: ${snap.calls}   |   maxAllowed: ${snap.maxAllowed ?? "-"}`)
    );

    // 4. Bottom Card: Collected results
    drawCard(svg, 32, resY, 856, resH, snap.done && snap.results.length > 0 ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: resY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "results")
    );
    drawPill(svg, 818, resY + 20, 96, 22, `count = ${snap.results.length}`, {
        fill: snap.results.length > 0 ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.results.length > 0 ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.results.length > 0 ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });

    if (snap.results.length === 0) {
        svg.appendChild(
            svgEl("text", { x: width / 2, y: resY + 56, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, snap.done ? "{ }  (no valid combinations)" : "collecting valid combinations of size k summing to n...")
        );
    } else {
        const maxShow = 12;
        const shown = snap.results.slice(0, maxShow);
        const colW = 198;
        const colGap = 10;
        const gridStartX = 50;
        shown.forEach((combo, idx) => {
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const cx = gridStartX + c * (colW + colGap) + colW / 2;
            const cy = resY + 56 + r * 34;
            const isNewest = snap.status === "found" && idx === snap.results.length - 1;
            const txt = `{ ${combo.join(", ")} }`;
            drawPill(svg, cx, cy, colW, 28, txt, {
                fill: isNewest ? PALETTE.emeraldBg : PALETTE.cardInner,
                border: isNewest ? PALETTE.emerald : PALETTE.borderStrong,
                fg: isNewest ? PALETTE.emerald : PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 12,
                icon: isNewest ? "check" : null,
                iconScale: 0.78,
            });
        });
        if (snap.results.length > maxShow) {
            svg.appendChild(
                svgEl("text", { x: 460, y: resY + resH - 12, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `... +${snap.results.length - maxShow} more valid combinations`)
            );
        }
    }

    return svg;
}

function makeStep(title, note, activeLine, vars, snap) {
    return {
        title,
        note,
        activeLine,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderCombSum3Svg(snap));
                },
            },
        ],
    };
}

export default {
    id: 216,
    title: "216. Combination Sum III — Descending Backtracking",
    subtitle:
        "Explores digits `9` down to `1` with `selected[1..9]`, pruning whenever `remainingSum - candidate < 0` or either remaining counter hits `0`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (k=3, n=7)", input: { k: 3, n: 7 } },
        { name: "Example 2 (k=3, n=9)", input: { k: 3, n: 9 } },
        { name: "Pair Sum (k=2, n=9)", input: { k: 2, n: 9 } },
        { name: "No Match (k=4, n=1)", input: { k: 4, n: 1 } },
    ],
    fields: [
        { key: "k", label: "k (count, 1–9)", type: "number", placeholder: "3" },
        { key: "n", label: "n (target sum, 1–45)", type: "number", placeholder: "7" },
    ],
    code: [
        "void backtrack(int remainingCount, int remainingSum, int candidate,",
        "               vector<bool>& selected, vector<vector<int>>& results) {",
        "    if (remainingCount == 0 && remainingSum == 0) {",
        "        results.push_back({});",
        "        for (int num = 1; num < selected.size(); ++num)",
        "            if (selected[num]) results.back().push_back(num);",
        "    } else if (remainingCount && remainingSum) {",
        "        while (candidate) {",
        "            if (!selected[candidate] && remainingSum - candidate >= 0) {",
        "                selected[candidate] = true;",
        "                backtrack(remainingCount - 1, remainingSum - candidate,",
        "                          candidate - 1, selected, results);",
        "                selected[candidate] = false;",
        "            }",
        "            --candidate;",
        "        }",
        "    }",
        "}",
    ],
    randomInput() {
        const k = 2 + Math.floor(Math.random() * 2); // 2 or 3 for crisp traces
        const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        for (let i = digits.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [digits[i], digits[j]] = [digits[j], digits[i]];
        }
        const n = digits.slice(0, k).reduce((a, b) => a + b, 0);
        return { k, n: Math.max(1, Math.min(18, n)) };
    },
    trace(input) {
        const k = input?.k;
        const n = input?.n;
        if (!Number.isInteger(k) || k < 1 || k > 9) {
            throw new Error("k must be an integer between 1 and 9.");
        }
        if (!Number.isInteger(n) || n < 1 || n > 45) {
            throw new Error("n must be an integer between 1 and 45.");
        }

        const steps = [];
        const MAX_RECORDED = 175;
        const selected = new Array(10).fill(false);
        const results = [];
        let calls = 0;
        let truncated = false;

        const currentPath = () => {
            const out = [];
            for (let d = 1; d <= 9; d += 1) {
                if (selected[d]) out.push(d);
            }
            return out;
        };

        const pushStep = (title, note, activeLine, vars, snap) => {
            if (steps.length >= MAX_RECORDED) {
                truncated = true;
                return;
            }
            steps.push(makeStep(title, note, activeLine, vars, snap));
        };

        pushStep(
            `Start backtrack(k=${k}, n=${n}, candidate=9)`,
            "Initialize 1-indexed `selected[1..9]` to all `false` and descend from `9` down to `1`.",
            0,
            { remainingCount: k, remainingSum: n, candidate: 9 },
            {
                k, n, remainingCount: k, remainingSum: n, candidate: 9, maxAllowed: 9,
                selected: [...selected], path: [], results: results.map((r) => [...r]),
                status: "idle", badgeText: "START", badgeTone: "neutral", badgeIcon: null,
                actionText: `Search ${k} distinct digits summing to ${n}`, actionColor: PALETTE.textMuted,
                calls: 0, done: false,
            }
        );

        function backtrack(remainingCount, remainingSum, candidate) {
            calls += 1;
            const maxAllowed = candidate;

            if (remainingCount === 0 && remainingSum === 0) {
                const combo = currentPath();
                results.push(combo);
                pushStep(
                    `Found valid combination { ${combo.join(", ")} }`,
                    "`remainingCount == 0 && remainingSum == 0`: collect marked digits from `selected[1..9]`.",
                    3,
                    { remainingCount, remainingSum, results: results.length },
                    {
                        k, n, remainingCount, remainingSum, candidate: null, maxAllowed,
                        selected: [...selected], path: combo, results: results.map((r) => [...r]),
                        status: "found", badgeText: "FOUND", badgeTone: "emerald", badgeIcon: "check",
                        actionText: `PUSH { ${combo.join(", ")} } into results`, actionColor: PALETTE.emerald,
                        calls, done: false,
                    }
                );
                return;
            }

            if (remainingCount > 0 && remainingSum > 0) {
                let c = candidate;
                while (c > 0) {
                    if (!selected[c] && remainingSum - c >= 0) {
                        selected[c] = true;
                        pushStep(
                            `Pick digit ${c} -> remCount=${remainingCount - 1}, remSum=${remainingSum - c}`,
                            `\`${remainingSum} - ${c} = ${remainingSum - c} >= 0\`, mark \`selected[${c}] = true\` and recurse.`,
                            9,
                            { remainingCount: remainingCount - 1, remainingSum: remainingSum - c, candidate: c },
                            {
                                k, n, remainingCount, remainingSum, candidate: c, maxAllowed,
                                selected: [...selected], path: currentPath(), results: results.map((r) => [...r]),
                                status: "pick", badgeText: `PICK ${c}`, badgeTone: "teal", badgeIcon: "down",
                                actionText: `selected[${c}] = true -> recurse(${remainingCount - 1}, ${remainingSum - c}, ${c - 1})`, actionColor: PALETTE.tealBright,
                                calls, done: false,
                            }
                        );

                        backtrack(remainingCount - 1, remainingSum - c, c - 1);

                        selected[c] = false;
                        pushStep(
                            `Backtrack: unmark digit ${c}`,
                            `Returned from subtree; restore \`selected[${c}] = false\` before trying \`${c - 1}\`.`,
                            12,
                            { remainingCount, remainingSum, candidate: c },
                            {
                                k, n, remainingCount, remainingSum, candidate: c, maxAllowed,
                                selected: [...selected], path: currentPath(), results: results.map((r) => [...r]),
                                status: "undo", badgeText: `UNDO ${c}`, badgeTone: "brass", badgeIcon: "left",
                                actionText: `selected[${c}] = false  (try next smaller digit)`, actionColor: PALETTE.brassBright,
                                calls, done: false,
                            }
                        );
                    } else if (!selected[c] && remainingSum - c < 0) {
                        pushStep(
                            `Prune digit ${c}: ${remainingSum} - ${c} < 0`,
                            `Cannot include \`${c}\` because \`remainingSum - ${c} = ${remainingSum - c}\` is negative.`,
                            8,
                            { remainingCount, remainingSum, candidate: c },
                            {
                                k, n, remainingCount, remainingSum, candidate: c, maxAllowed,
                                selected: [...selected], path: currentPath(), results: results.map((r) => [...r]),
                                status: "prune", badgeText: "PRUNED", badgeTone: "crimson", badgeIcon: "cross",
                                actionText: `Skip ${c}: ${remainingSum} - ${c} = ${remainingSum - c} < 0`, actionColor: PALETTE.crimsonBright,
                                calls, done: false,
                            }
                        );
                    }
                    c -= 1;
                }
            } else {
                pushStep(
                    `Stop branch (remCount=${remainingCount}, remSum=${remainingSum})`,
                    "Guard `remainingCount && remainingSum` is false, so return without branching.",
                    6,
                    { remainingCount, remainingSum },
                    {
                        k, n, remainingCount, remainingSum, candidate: null, maxAllowed,
                        selected: [...selected], path: currentPath(), results: results.map((r) => [...r]),
                        status: "prune", badgeText: "STOP", badgeTone: "crimson", badgeIcon: "cross",
                        actionText: `Guard false (${remainingCount} && ${remainingSum}) -> return`, actionColor: PALETTE.crimsonBright,
                        calls, done: false,
                    }
                );
            }
        }

        backtrack(k, n, 9);

        steps.push(
            makeStep(
                `Complete: ${results.length} combination${results.length === 1 ? "" : "s"} found`,
                truncated
                    ? `Exploration trace capped at ${MAX_RECORDED} steps for responsiveness; exact final result contains ${results.length} combination${results.length === 1 ? "" : "s"}.`
                    : `Finished all ${calls} recursive call${calls === 1 ? "" : "s"} and returned ${results.length} combination${results.length === 1 ? "" : "s"}.`,
                17,
                { "results.size()": results.length, calls },
                {
                    k, n, remainingCount: 0, remainingSum: 0, candidate: null, maxAllowed: null,
                    selected: new Array(10).fill(false), path: [], results: results.map((r) => [...r]),
                    status: results.length > 0 ? "found" : "prune",
                    badgeText: "COMPLETE",
                    badgeTone: results.length > 0 ? "emerald" : "crimson",
                    badgeIcon: results.length > 0 ? "check" : "cross",
                    actionText: truncated ? `Trace capped; final results shown (${results.length} total)` : `Returned ${results.length} valid combination${results.length === 1 ? "" : "s"}`,
                    actionColor: results.length > 0 ? PALETTE.emerald : PALETTE.crimsonBright,
                    calls, done: true,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: results, computationComplete: true });
        if (truncated) steps[steps.length - 1].playbackTruncated = true;
        return steps;
    },
};
