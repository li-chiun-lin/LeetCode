/**
 * Interactive obsidian atelier SVG stage for LeetCode #115: Distinct Subsequences.
 * Grounded strictly in `0/115. Distinct Subsequences.md`:
 *   - int sLen = s.size(); int tLen = t.size();
 *   - vector<vector<unsigned long long>> dp(sLen + 1, vector<unsigned long long>(tLen + 1, 0));
 *   - for (int i = 0; i <= sLen; ++i) dp[i][0] = 1;
 *   - for (int i = 0; i < sLen; ++i)
 *       for (int j = 0; j < tLen; ++j)
 *         dp[i + 1][j + 1] = s[i] == t[j] ? (dp[i][j] + dp[i][j + 1]) : dp[i][j + 1];
 *   - return dp[sLen][tLen];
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

const MAX_STEPS = 175;
const MAX_S_LEN = 12;
const MAX_T_LEN = 10;

function randomInput() {
    const alphabets = ["abc", "abg", "rbt", "xyz"];
    const alpha = alphabets[Math.floor(Math.random() * alphabets.length)];
    const sLen = 6 + Math.floor(Math.random() * 4);
    let s = "";
    for (let i = 0; i < sLen; i += 1) {
        s += alpha[Math.floor(Math.random() * alpha.length)];
    }
    const tLen = Math.min(sLen - 1, 2 + Math.floor(Math.random() * 3));
    const idxs = [];
    while (idxs.length < tLen) {
        const pick = Math.floor(Math.random() * sLen);
        if (!idxs.includes(pick)) idxs.push(pick);
    }
    idxs.sort((a, b) => a - b);
    const t = idxs.map((i) => s[i]).join("");
    return { s, t };
}

function renderDistinctSvg(snap) {
    const { s, t, dp } = snap;
    const sLen = s.length;
    const tLen = t.length;

    const alignCardY = 58;
    const alignCardH = 108;

    const cols = tLen + 1;
    const rows = sLen + 1;
    const maxGridW = 752;
    const headerColW = 58;
    const cellW = Math.max(40, Math.min(68, Math.floor((maxGridW - headerColW) / Math.max(1, cols))));
    const cellH = Math.max(24, Math.min(34, Math.floor(336 / Math.max(2, rows + 1))));
    const headerRowH = 28;
    const gridTotalW = headerColW + cols * cellW;
    const gridTotalH = headerRowH + rows * cellH;
    const gridCardY = alignCardY + alignCardH + 14;
    const gridCardH = Math.max(180, gridTotalH + 62);

    const retY = gridCardY + gridCardH + 14;
    const totalH = retY + 74 + 22;

    const svg = createAtelierCanvas(920, totalH, `Distinct Subsequences: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "115. Distinct Subsequences",
        subtitle: `|  sLen = ${sLen}, tLen = ${tLen}  |  2D DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: String Alignment Strip
    drawCard(svg, 32, alignCardY, 856, alignCardH);
    const renderStrRow = (label, str, activeIdx, yCenter, isMatch) => {
        svg.appendChild(svgEl("text", { x: 52, y: yCenter, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, label));
        const maxLen = Math.max(1, Math.max(sLen, tLen));
        const tileW = Math.min(38, Math.floor(540 / maxLen) - 4);
        const gap = 5;
        const x0 = 104;
        if (str.length === 0) {
            svg.appendChild(svgEl("text", { x: x0, y: yCenter, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, '"" (empty)'));
            return null;
        }
        let activeCenter = null;
        for (let k = 0; k < str.length; k += 1) {
            const tx = x0 + k * (tileW + gap);
            const isActive = activeIdx === k;
            const tone = isActive ? (isMatch ? TONES.emerald : TONES.brass) : TONES.neutral;
            drawCard(svg, tx, yCenter - 14, tileW, 28, isActive ? tone.border : PALETTE.borderStrong, isActive ? 1.8 : 1.1, isActive ? tone.fill : PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: yCenter, fill: isActive ? tone.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, str[k]));
            if (isActive) activeCenter = [tx + tileW / 2, yCenter];
        }
        return activeCenter;
    };

    const sPos = renderStrRow("s =", s, snap.i, alignCardY + 34, snap.matched);
    const tPos = renderStrRow("t =", t, snap.j, alignCardY + 76, snap.matched);

    if (snap.i !== null && snap.j !== null) {
        const cmpTxt = snap.matched ? `s[${snap.i}] == t[${snap.j}]  ('${s[snap.i]}')` : `s[${snap.i}] != t[${snap.j}]  ('${s[snap.i]}' vs '${t[snap.j]}')`;
        const cTone = snap.matched ? TONES.emerald : TONES.crimson;
        drawPill(svg, 756, alignCardY + 55, 212, 34, cmpTxt, {
            fill: cTone.fill, border: cTone.border, fg: cTone.fg, fontFamily: FONT_MONO, fontSize: 10.6, fontWeight: 700, icon: snap.matched ? "check" : "cross", iconScale: 0.85,
        });
        if (sPos && tPos) {
            svg.appendChild(svgEl("line", { x1: sPos[0], y1: sPos[1] + 15, x2: tPos[0], y2: tPos[1] - 15, stroke: snap.matched ? PALETTE.emerald : PALETTE.crimson, "stroke-width": 1.6, "stroke-dasharray": snap.matched ? null : "3 3" }));
        }
    } else {
        drawPill(svg, 756, alignCardY + 55, 198, 30, snap.done ? `Answer = ${snap.result}` : "Base case ready", {
            fill: snap.done ? PALETTE.emeraldBg : PALETTE.indigoBg,
            border: snap.done ? PALETTE.emerald : PALETTE.indigo,
            fg: snap.done ? PALETTE.emerald : PALETTE.indigo,
            fontFamily: FONT_MONO,
            fontSize: 10.8,
            icon: snap.done ? "check" : null,
        });
    }

    // 2. Middle Card: 2D DP Grid
    drawCard(svg, 32, gridCardY, 856, gridCardH);
    svg.appendChild(svgEl("text", { x: 52, y: gridCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "dp[i][j] Table"));
    svg.appendChild(svgEl("text", { x: 186, y: gridCardY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "rows: s prefixes  |  cols: t prefixes"));

    drawPill(svg, 616, gridCardY + 19, 86, 20, "Base = 1", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontSize: 9.2 });
    drawPill(svg, 712, gridCardY + 19, 86, 20, "Skip dp", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontSize: 9.2 });
    drawPill(svg, 812, gridCardY + 19, 98, 20, "Use + Skip", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontSize: 9.2 });

    const gridX0 = Math.round(460 - gridTotalW / 2);
    const gridY0 = gridCardY + 42;

    // Column headers
    svg.appendChild(svgEl("text", { x: gridX0 + headerColW / 2, y: gridY0 + headerRowH / 2, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "s \\ t"));
    for (let c = 0; c < cols; c += 1) {
        const cx = gridX0 + headerColW + c * cellW + cellW / 2;
        const lbl = c === 0 ? '""' : t[c - 1];
        const isActiveCol = snap.j !== null && c === snap.j + 1;
        svg.appendChild(svgEl("text", { x: cx, y: gridY0 + headerRowH / 2, fill: isActiveCol ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, lbl));
    }

    const cellCenter = (r, c) => [gridX0 + headerColW + c * cellW + cellW / 2, gridY0 + headerRowH + r * cellH + cellH / 2];

    for (let r = 0; r < rows; r += 1) {
        const ry = gridY0 + headerRowH + r * cellH;
        const rowLbl = r === 0 ? '""' : s[r - 1];
        const isActiveRow = snap.i !== null && r === snap.i + 1;
        svg.appendChild(svgEl("text", { x: gridX0 + headerColW / 2 - 4, y: ry + cellH / 2, fill: isActiveRow ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 11.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${rowLbl}`));

        for (let c = 0; c < cols; c += 1) {
            const cx = gridX0 + headerColW + c * cellW;
            const val = dp[r][c];
            const isTarget = snap.activeCell && snap.activeCell[0] === r && snap.activeCell[1] === c;
            const isUseDep = snap.useDep && snap.useDep[0] === r && snap.useDep[1] === c;
            const isSkipDep = snap.skipDep && snap.skipDep[0] === r && snap.skipDep[1] === c;
            const isFinal = snap.done && r === sLen && c === tLen;
            const isBase = c === 0;

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = val === null ? PALETTE.textSubtle : PALETTE.textMuted;
            let bw = 1.0;

            if (isFinal) {
                svg.appendChild(svgEl("rect", { x: cx - 2, y: ry - 2, width: cellW + 4, height: cellH + 4, rx: 7, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.2;
            } else if (isTarget) {
                const tObj = snap.matched ? TONES.emerald : TONES.brass;
                svg.appendChild(svgEl("rect", { x: cx - 2, y: ry - 2, width: cellW + 4, height: cellH + 4, rx: 7, fill: "none", stroke: tObj.glow, "stroke-width": 3.5 }));
                fill = tObj.fill;
                border = tObj.border;
                fg = tObj.fg;
                bw = 2.0;
            } else if (isUseDep) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.7;
            } else if (isSkipDep) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                bw = 1.7;
            } else if (isBase && val !== null) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.2;
            } else if (val !== null && val > 0n) {
                fg = PALETTE.text;
                border = PALETTE.borderStrong;
            }

            svg.appendChild(svgEl("rect", { x: cx + 1, y: ry + 1, width: cellW - 2, height: cellH - 2, rx: 5, fill, stroke: border, "stroke-width": bw }));
            const disp = val === null ? "." : String(val);
            svg.appendChild(svgEl("text", { x: cx + cellW / 2, y: ry + cellH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(disp, cellW - 8, 12, 8.2, true), "font-weight": isTarget || isFinal || isUseDep || isSkipDep ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, disp));
        }
    }

    // Top-layer dependency arrows into active cell
    if (snap.activeCell) {
        const g = svgEl("g", { class: "pv-atelier-beam" });
        const dst = cellCenter(snap.activeCell[0], snap.activeCell[1]);

        if (snap.skipDep) {
            const src = cellCenter(snap.skipDep[0], snap.skipDep[1]);
            const p0 = [src[0], src[1] + cellH * 0.34];
            const p2 = [dst[0], dst[1] - cellH * 0.36];
            g.appendChild(svgEl("line", { x1: p0[0], y1: p0[1], x2: p2[0], y2: p2[1], stroke: PALETTE.tealBright, "stroke-width": 2.2, "stroke-linecap": "round" }));
            drawArrowhead(g, p0, p2, PALETTE.tealBright, 6.5, 3.6);
        }
        if (snap.useDep) {
            const src = cellCenter(snap.useDep[0], snap.useDep[1]);
            const p0 = [src[0] + cellW * 0.28, src[1] + cellH * 0.28];
            const p2 = [dst[0] - cellW * 0.28, dst[1] - cellH * 0.28];
            const p1 = [(p0[0] + p2[0]) / 2 - 4, (p0[1] + p2[1]) / 2 + 4];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            g.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.2, "stroke-linecap": "round" }));
            drawArrowhead(g, quadBezierPoint(p0, p1, p2, 0.78), p2, PALETTE.emerald, 6.5, 3.6);
        }
        svg.appendChild(g);
    }

    // 3. Bottom Transition & Return Bar
    const retCy = retY + 37;
    drawCard(svg, 32, retY, 856, 74, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 23, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "TRANSITION & RETURN"));
    svg.appendChild(svgEl("text", { x: 52, y: retY + 49, fill: snap.formulaColor || PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.formulaText, 570, 12.2, 9, true), "font-weight": 700, "dominant-baseline": "central" }, snap.formulaText));

    const resLabel = snap.done ? `dp[${sLen}][${tLen}] = ${snap.result}` : `dp[${sLen}][${tLen}] = ?`;
    const pillW = Math.max(150, Math.min(230, Math.ceil(estTextWidth(resLabel, 13, true) + 40)));
    drawPill(svg, 868 - pillW / 2, retCy, pillW, 38, resLabel, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        fontWeight: 700,
        icon: snap.done ? "check" : null,
        iconScale: 0.9,
        strokeWidth: 1.6,
    });

    return svg;
}

function cloneDp(dp) {
    return dp.map((row) => row.slice());
}

function makeStep(title, note, activeLine, snap) {
    return {
        title,
        note,
        activeLine,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderDistinctSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 115,
    title: "115. Distinct Subsequences — 2D Dynamic Programming",
    subtitle: "Counts ways to form `t` as a subsequence of `s` by combining `dp[i][j]` (use `s[i]`) and `dp[i][j + 1]` (skip `s[i]`).",
    stageOnly: true,
    presets: [
        { name: "Example 1 (rabbbit, rabbit)", input: { s: "rabbbit", t: "rabbit" } },
        { name: "Example 2 (babgbag, bag)", input: { s: "babgbag", t: "bag" } },
        { name: "No Subsequence", input: { s: "abc", t: "abd" } },
        { name: "All Same Letters", input: { s: "aaaaa", t: "aa" } },
    ],
    fields: [
        { key: "s", label: "s (source string)", type: "text", placeholder: "rabbbit" },
        { key: "t", label: "t (target string)", type: "text", placeholder: "rabbit" },
    ],
    code: [
        "int sLen = s.size();",
        "int tLen = t.size();",
        "vector<vector<unsigned long long>> dp(sLen + 1, vector<unsigned long long>(tLen + 1, 0));",
        "for (int i = 0; i <= sLen; ++i)",
        "    dp[i][0] = 1;",
        "for (int i = 0; i < sLen; ++i) {",
        "    for (int j = 0; j < tLen; ++j) {",
        "        dp[i + 1][j + 1] = s[i] == t[j]",
        "            ? (dp[i][j] + dp[i][j + 1])",
        "            : dp[i][j + 1];",
        "    }",
        "}",
        "return dp[sLen][tLen];",
    ],
    randomInput,
    trace(input) {
        const s = String(input?.s ?? "").trim();
        const t = String(input?.t ?? "").trim();

        if (s.length > MAX_S_LEN) {
            throw new Error(`Please keep s at most ${MAX_S_LEN} characters for clear 2D table layout.`);
        }
        if (t.length > MAX_T_LEN) {
            throw new Error(`Please keep t at most ${MAX_T_LEN} characters for clear 2D table layout.`);
        }

        const sLen = s.length;
        const tLen = t.length;
        const dp = Array.from({ length: sLen + 1 }, () => Array(tLen + 1).fill(null));
        const steps = [];
        let playbackTruncated = false;

        for (let i = 0; i <= sLen; i += 1) dp[i][0] = 1n;
        for (let j = 1; j <= tLen; j += 1) dp[0][j] = 0n;

        steps.push(
            makeStep("Initialize Base Cases", "Set dp[i][0] = 1 (empty target matches any prefix once) and dp[0][j] = 0 for j >= 1.", 4, {
                s,
                t,
                dp: cloneDp(dp),
                badgeText: "BASE CASE",
                badgeTone: "indigo",
                badgeIcon: null,
                i: null,
                j: null,
                matched: false,
                activeCell: null,
                useDep: null,
                skipDep: null,
                formulaText: "dp[i][0] = 1  for 0 <= i <= sLen  |  dp[0][j] = 0  for j >= 1",
                formulaColor: PALETTE.indigo,
                done: false,
                result: null,
            })
        );

        for (let i = 0; i < sLen; i += 1) {
            for (let j = 0; j < tLen; j += 1) {
                const matched = s[i] === t[j];
                const skipVal = dp[i][j + 1];
                const useVal = dp[i][j];
                const val = matched ? useVal + skipVal : skipVal;
                dp[i + 1][j + 1] = val;

                if (steps.length < MAX_STEPS - 1) {
                    const formulaText = matched
                        ? `dp[${i + 1}][${j + 1}] = dp[${i}][${j}] (${useVal}) + dp[${i}][${j + 1}] (${skipVal}) = ${val}`
                        : `dp[${i + 1}][${j + 1}] = dp[${i}][${j + 1}] = ${val}  (skip '${s[i]}')`;
                    steps.push(
                        makeStep(
                            matched ? `Match '${s[i]}' at (${i + 1}, ${j + 1}) -> ${val}` : `Skip '${s[i]}' at (${i + 1}, ${j + 1}) -> ${val}`,
                            matched
                                ? `s[${i}] == t[${j}] == '${s[i]}': sum diagonal (use s[${i}]) and top (skip s[${i}]).`
                                : `s[${i}] ('${s[i]}') != t[${j}] ('${t[j]}'): carry forward dp[${i}][${j + 1}].`,
                            matched ? 8 : 9,
                            {
                                s,
                                t,
                                dp: cloneDp(dp),
                                badgeText: matched ? "USE + SKIP" : "SKIP ONLY",
                                badgeTone: matched ? "emerald" : "teal",
                                badgeIcon: matched ? "check" : "down",
                                i,
                                j,
                                matched,
                                activeCell: [i + 1, j + 1],
                                useDep: matched ? [i, j] : null,
                                skipDep: [i, j + 1],
                                formulaText,
                                formulaColor: matched ? PALETTE.emerald : PALETTE.tealBright,
                                done: false,
                                result: null,
                            }
                        )
                    );
                } else {
                    playbackTruncated = true;
                }
            }
        }

        const answer = dp[sLen][tLen];
        steps.push(
            makeStep(`Complete: return ${answer}`, `Found ${answer} distinct subsequence(s) of "${s}" equal to "${t}".`, 12, {
                s,
                t,
                dp: cloneDp(dp),
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
                i: null,
                j: null,
                matched: true,
                activeCell: [sLen, tLen],
                useDep: null,
                skipDep: null,
                formulaText: `return dp[${sLen}][${tLen}] = ${answer}  |  O(m * n) time & space`,
                formulaColor: PALETTE.emerald,
                done: true,
                result: String(answer),
            })
        );

        Object.assign(steps.at(-1), { result: Number(answer), computationComplete: true, playbackTruncated });
        return steps;
    },
};
