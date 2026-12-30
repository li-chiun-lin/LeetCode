/**
 * Interactive obsidian atelier SVG visualization for LeetCode #313: Super Ugly Number.
 * Grounded strictly in `0/313. Super Ugly Number.md`:
 *   - ptr[p] = 1, nextVal[p] = primes[p], dp[1] = 1
 *   - For i = 2..n: dp[i] = min(nextVal)
 *   - Advance every lane p where dp[i] == nextVal[p]: nextVal[p] = dp[++ptr[p]] * primes[p]
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const MAX_STEPS = 180;
const W = 920;

function computeDpLayout(n, cardY) {
    const padX = 52;
    const availW = W - padX * 2;
    if (n <= 12) {
        const gap = n <= 8 ? 12 : 7;
        const tileW = Math.min(68, Math.floor((availW - (n - 1) * gap) / n));
        const tileH = 48;
        const totalW = n * tileW + (n - 1) * gap;
        const startX = (W - totalW) / 2;
        const y0 = cardY + 52;
        const tiles = [];
        for (let idx = 1; idx <= n; idx += 1) {
            const x = startX + (idx - 1) * (tileW + gap);
            tiles[idx] = { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: 0 };
        }
        return { tiles, cardH: 132, twoRows: false };
    }

    const perRow = Math.ceil(n / 2);
    const gap = 6;
    const tileW = Math.min(54, Math.floor((availW - (perRow - 1) * gap) / perRow));
    const tileH = 38;
    const rowGap = 28;
    const tiles = [];
    for (let r = 0; r < 2; r += 1) {
        const startIdx = 1 + r * perRow;
        const endIdx = Math.min(n, startIdx + perRow - 1);
        const count = endIdx - startIdx + 1;
        if (count <= 0) continue;
        const totalW = count * tileW + (count - 1) * gap;
        const startX = (W - totalW) / 2;
        const y0 = cardY + 46 + r * (tileH + rowGap);
        for (let idx = startIdx; idx <= endIdx; idx += 1) {
            const x = startX + (idx - startIdx) * (tileW + gap);
            tiles[idx] = { x, y: y0, w: tileW, h: tileH, cx: x + tileW / 2, cy: y0 + tileH / 2, row: r };
        }
    }
    return { tiles, cardH: 132 + 54, twoRows: true };
}

function renderSuperUglySvg(snap) {
    const { n, primes, dp, ptr, nextVal } = snap;
    const k = primes.length;
    const dpY = 58;
    const { tiles, cardH: dpH, twoRows } = computeDpLayout(n, dpY);

    const rowH = 34;
    const rowGap = 7;
    const laneY = dpY + dpH + 14;
    const laneH = 60 + k * rowH + Math.max(0, k - 1) * rowGap + 18;
    const botY = laneY + laneH + 14;
    const botH = 66;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(W, totalH, `Super Ugly Number state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "313. Super Ugly Number",
        subtitle: `|  n = ${n}  |  primes = [${primes.join(", ")}]`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: dp[1..n] array
    drawCard(svg, 32, dpY, W - 64, dpH);
    svg.appendChild(
        svgEl("text", { x: 52, y: dpY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "dp[1..n]")
    );
    svg.appendChild(
        svgEl("text", { x: 130, y: dpY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `filled: ${snap.filledCount} / ${n}`)
    );

    const ptrCountAt = new Map();
    for (let p = 0; p < k; p += 1) {
        const idx = ptr[p];
        if (!ptrCountAt.has(idx)) ptrCountAt.set(idx, []);
        ptrCountAt.get(idx).push(primes[p]);
    }

    for (let idx = 1; idx <= n; idx += 1) {
        const t = tiles[idx];
        const val = dp[idx];
        const isCurrent = idx === snap.activeI;
        const isFinal = snap.done && idx === n;
        const isPtrTarget = ptrCountAt.has(idx) && !isFinal;

        let fill = val > 0 ? PALETTE.cardInner : PALETTE.bg;
        let border = val > 0 ? PALETTE.borderStrong : PALETTE.border;
        let fg = val > 0 ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.25;

        if (isFinal) {
            svg.appendChild(svgEl("rect", { x: t.x - 4, y: t.y - 4, width: t.w + 8, height: t.h + 8, rx: 11, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.1;
        } else if (isCurrent) {
            svg.appendChild(svgEl("rect", { x: t.x - 3, y: t.y - 3, width: t.w + 6, height: t.h + 6, rx: 10, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3 }));
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 2.0;
        } else if (isPtrTarget) {
            fill = PALETTE.indigoBg; border = PALETTE.indigo; fg = PALETTE.text; bw = 1.5;
        }

        svg.appendChild(svgEl("rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: twoRows ? 6 : 8, fill, stroke: border, "stroke-width": bw }));
        const vt = val > 0 ? String(val) : "-";
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(vt, t.w - 8, twoRows ? 13 : 16, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, vt)
        );
        svg.appendChild(
            svgEl("text", { x: t.cx, y: t.y + t.h + 11, fill: isCurrent || isFinal ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx))
        );

        if (ptrCountAt.has(idx) && !snap.done) {
            const label = ptrCountAt.get(idx).map((pv) => `×${pv}`).join(",");
            const pw = Math.min(t.w + 18, Math.max(26, Math.ceil(estTextWidth(label, 8.5, true) + 10)));
            drawPill(svg, t.cx, t.y - 10, pw, 15, label, {
                fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 8.5, fontWeight: 700, strokeWidth: 1,
            });
        }
    }

    // 2. Middle Card: Prime Stream Lanes
    drawCard(svg, 32, laneY, W - 64, laneH);
    svg.appendChild(
        svgEl("text", { x: 52, y: laneY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PRIME CANDIDATE STREAMS (DEDUPLICATED MERGE)")
    );

    const minLabel = snap.minVal !== null ? `min(nextVal) = ${snap.minVal}` : "seeded from dp[1] = 1";
    const minPillW = Math.max(138, Math.ceil(estTextWidth(minLabel, 11, true) + 22));
    drawPill(svg, W - 52 - minPillW / 2, laneY + 18, minPillW, 22, minLabel, {
        fill: snap.minVal !== null ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.minVal !== null ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.minVal !== null ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 700,
    });

    const hdrY = laneY + 42;
    const hAttrs = { fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 9.8, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central", "letter-spacing": "0.05em" };
    svg.appendChild(svgEl("text", { x: 108, y: hdrY, ...hAttrs }, "PRIME"));
    svg.appendChild(svgEl("text", { x: 224, y: hdrY, ...hAttrs }, "PTR[p]"));
    svg.appendChild(svgEl("text", { x: 430, y: hdrY, ...hAttrs }, "STREAM FORMULA"));
    svg.appendChild(svgEl("text", { x: 642, y: hdrY, ...hAttrs }, "nextVal[p]"));
    svg.appendChild(svgEl("text", { x: 794, y: hdrY, ...hAttrs }, "STATUS"));

    const winnerSet = new Set(snap.winners || []);
    const advancedSet = new Set(snap.advanced || []);

    for (let p = 0; p < k; p += 1) {
        const ry = laneY + 56 + p * (rowH + rowGap);
        const rcy = ry + rowH / 2;
        const isWinner = winnerSet.has(p);
        const isAdv = advancedSet.has(p);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.2;
        if (isWinner) {
            fill = PALETTE.emeraldBg; border = PALETTE.emerald; fg = PALETTE.emerald; bw = 1.8;
        } else if (isAdv) {
            fill = PALETTE.tealBg; border = PALETTE.teal; fg = PALETTE.tealBright; bw = 1.7;
        }

        drawCard(svg, 50, ry, W - 100, rowH, border, bw, fill, 7);

        drawPill(svg, 108, rcy, 62, 22, `${primes[p]}`, {
            fill: isWinner ? PALETTE.emeraldGlow : isAdv ? PALETTE.tealGlow : PALETTE.brassBg,
            border: isWinner ? PALETTE.emerald : isAdv ? PALETTE.teal : PALETTE.brass,
            fg: isWinner ? PALETTE.emerald : isAdv ? PALETTE.tealBright : PALETTE.brassBright,
            fontFamily: FONT_MONO,
            fontSize: 12,
            fontWeight: 700,
        });

        svg.appendChild(
            svgEl("text", { x: 224, y: rcy, fill: fg, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `ptr[${p}] = ${ptr[p]}`)
        );

        const baseDp = dp[ptr[p]] || 1;
        const formula = `dp[${ptr[p]}] (${baseDp}) × ${primes[p]}`;
        svg.appendChild(
            svgEl("text", { x: 430, y: rcy, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(formula, 240, 12, 9, true), "text-anchor": "middle", "dominant-baseline": "central" }, formula)
        );

        drawArrowSegment(svg, [554, rcy], [588, rcy], isWinner ? PALETTE.emerald : isAdv ? PALETTE.teal : PALETTE.textSubtle, { width: 1.5, headLen: 6, headHalfW: 3.5 });

        svg.appendChild(
            svgEl("text", { x: 642, y: rcy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(String(nextVal[p]), 94, 14, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(nextVal[p]))
        );

        if (isWinner) {
            drawPill(svg, 794, rcy, 108, 21, winnerSet.size > 1 ? "TIE MIN" : "MIN PICK", {
                fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.74, fontSize: 9.8,
            });
        } else if (isAdv) {
            drawPill(svg, 794, rcy, 108, 21, "ADVANCED", {
                fill: PALETTE.tealGlow, border: PALETTE.teal, fg: PALETTE.tealBright, icon: "right", iconScale: 0.74, fontSize: 9.8,
            });
        } else {
            svg.appendChild(
                svgEl("text", { x: 794, y: rcy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "waiting")
            );
        }
    }

    // 3. Bottom Card: Return summary
    const retCy = botY + botH / 2;
    drawCard(svg, 32, botY, W - 64, botH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    svg.appendChild(
        svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `nthSuperUglyNumber(${n}, primes)`)
    );

    if (snap.done) {
        drawPill(svg, 470, retCy, 134, 36, String(dp[n]), {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, icon: "check", strokeWidth: 1.6,
        });
    } else {
        drawPill(svg, 470, retCy, 134, 34, `dp[${snap.activeI || 1}] = ${dp[snap.activeI || 1]}`, {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 13, fontWeight: 600,
        });
    }

    svg.appendChild(
        svgEl("text", { x: W - 52, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight || "", 290, 11.5, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight || "")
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
                    host.appendChild(renderSuperUglySvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 313,
    title: "313. Super Ugly Number — Multi-Lane DP Merge",
    subtitle: "Merges one sorted stream per prime via `ptr[p]` and `nextVal[p]`, advancing every tied lane to skip duplicates.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (n=12)", input: { n: 12, primes: [2, 7, 13, 19] } },
        { name: "Classic Ugly (2,3,5)", input: { n: 10, primes: [2, 3, 5] } },
        { name: "Deduplication Heavy", input: { n: 9, primes: [2, 3, 6] } },
        { name: "Single Prime", input: { n: 7, primes: [3] } },
    ],
    fields: [
        {
            key: "n",
            label: "n (1 - 24)",
            type: "number",
            placeholder: "12",
        },
        {
            key: "primes",
            label: "primes (comma-separated positive ints, max 8)",
            type: "array",
            placeholder: "2, 7, 13, 19",
        },
    ],
    code: [
        "int nthSuperUglyNumber(int n, vector<int>& primes) {",
        "    int primeCount = primes.size();",
        "    vector<int> ptr(primeCount, 1);",
        "    vector<long> nextVal(primeCount);",
        "    vector<int> dp(n + 1);",
        "    dp[1] = 1;",
        "    for (int p = 0; p < primeCount; ++p)",
        "        nextVal[p] = primes[p];",
        "    for (int i = 2; i <= n; ++i) {",
        "        dp[i] = *min_element(begin(nextVal), end(nextVal));",
        "        for (int p = 0; p < primeCount; ++p)",
        "            if (dp[i] == nextVal[p])",
        "                nextVal[p] = (long)dp[++ptr[p]] * primes[p];",
        "    }",
        "    return dp[n];",
        "}",
    ],
    randomInput() {
        const pool = [2, 3, 5, 7, 11, 13, 17, 19];
        const k = 2 + Math.floor(Math.random() * 3);
        const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, k).sort((a, b) => a - b);
        const n = 7 + Math.floor(Math.random() * 8);
        return { n, primes: shuffled };
    },
    trace(input) {
        const n = input?.n;
        const primes = input?.primes;
        if (!Number.isInteger(n) || n < 1 || n > 24) {
            throw new Error("n must be an integer between 1 and 24.");
        }
        if (!Array.isArray(primes) || primes.length < 1 || primes.length > 8) {
            throw new Error("primes must contain between 1 and 8 positive integers.");
        }
        if (!primes.every((x) => Number.isInteger(x) && x > 0)) {
            throw new Error("All values in primes must be positive integers.");
        }

        const k = primes.length;
        const ptr = new Array(k).fill(1);
        const nextVal = primes.map((p) => p);
        const dp = new Array(n + 1).fill(0);
        dp[1] = 1;
        const steps = [];
        let truncated = false;

        const push = (title, note, extra) => {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(
                makeStep(title, note, {
                    n,
                    primes,
                    dp: [...dp],
                    ptr: [...ptr],
                    nextVal: [...nextVal],
                    ...extra,
                })
            );
        };

        push("Initialize dp[1] = 1 and seed lanes", `Set ptr[p] = 1 and nextVal[p] = primes[p] for all ${k} primes.`, {
            badgeText: "INITIALIZE",
            badgeTone: "indigo",
            filledCount: 1,
            activeI: 1,
            minVal: null,
            winners: [],
            advanced: [],
            done: n === 1,
            footerRight: `O(n·k) time  |  O(n+k) space`,
        });

        for (let i = 2; i <= n; i += 1) {
            let minVal = nextVal[0];
            for (let p = 1; p < k; p += 1) {
                if (nextVal[p] < minVal) minVal = nextVal[p];
            }
            dp[i] = minVal;
            const winners = [];
            for (let p = 0; p < k; p += 1) {
                if (nextVal[p] === minVal) winners.push(p);
            }
            const tieNote = winners.length > 1 ? ` (tie on ${winners.map((p) => `prime ${primes[p]}`).join(", ")})` : "";

            push(`i = ${i}: pick dp[${i}] = ${minVal}`, `Minimum across nextVal is ${minVal}${tieNote}.`, {
                badgeText: winners.length > 1 ? "TIE MIN" : "PICK MIN",
                badgeTone: "emerald",
                badgeIcon: "check",
                filledCount: i,
                activeI: i,
                minVal,
                winners,
                advanced: [],
                done: false,
                footerRight: `matched lanes: ${winners.length}`,
            });

            for (const p of winners) {
                ptr[p] += 1;
                nextVal[p] = dp[ptr[p]] * primes[p];
            }

            push(`Advance ${winners.length === 1 ? "lane" : "tied lanes"} for ${minVal}`, `Updated ${winners.map((p) => `ptr[${p}]=${ptr[p]} -> ${nextVal[p]}`).join(", ")}.`, {
                badgeText: "ADVANCE",
                badgeTone: "teal",
                badgeIcon: "right",
                filledCount: i,
                activeI: i,
                minVal,
                winners: [],
                advanced: winners,
                done: false,
                footerRight: `next step: i = ${i + 1 <= n ? i + 1 : "done"}`,
            });
        }

        push(`Complete: return dp[${n}] = ${dp[n]}`, `Generated the first ${n} super ugly numbers.`, {
            badgeText: "COMPLETE",
            badgeTone: "emerald",
            badgeIcon: "check",
            filledCount: n,
            activeI: n,
            minVal: dp[n],
            winners: [],
            advanced: [],
            done: true,
            footerRight: `answer = ${dp[n]}`,
        });

        Object.assign(steps[steps.length - 1], { result: dp[n], computationComplete: true, playbackTruncated: truncated });
        return steps;
    },
};
