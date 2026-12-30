/**
 * Interactive atelier SVG visualization for LeetCode #132: Palindrome Partitioning II.
 * Grounded strictly in `0/132. Palindrome Partitioning II.md`:
 *   - Right-to-left loop i = n - 1 .. 0: minCuts[i] = n - i - 1
 *   - Inner loop j = i .. n - 1:
 *     if (isPal[i][j] = s[i] == s[j] && (j - i < 2 || isPal[i + 1][j - 1]))
 *         if (j == n - 1) minCuts[i] = 0;
 *         else minCuts[i] = min(minCuts[i], minCuts[j + 1] + 1);
 *   - return minCuts[0];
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function computeOptimalSegments(s, isPal, minCuts) {
    const n = s.length;
    const segs = [];
    let i = 0;
    while (i < n) {
        let picked = i;
        for (let j = n - 1; j >= i; j -= 1) {
            if (!isPal[i][j]) continue;
            if (j === n - 1 && minCuts[i] === 0) {
                picked = j;
                break;
            }
            if (j < n - 1 && minCuts[i] === minCuts[j + 1] + 1) {
                picked = j;
                break;
            }
        }
        segs.push([i, picked]);
        i = picked + 1;
    }
    return segs;
}

function renderMinCutSvg(snap) {
    const { s, n, isPal, minCuts, i, j, phase, innerCell, srcCutIdx, decisionText, optimalSegs } = snap;

    const strCardY = 58;
    const strCardH = 120;
    const midY = strCardY + strCardH + 12;
    const cellGap = n <= 6 ? 4 : 3;
    const cellSize = Math.min(34, Math.floor(280 / Math.max(n, 1)) - cellGap);
    const gridH = n * cellSize + (n - 1) * cellGap;
    const midH = Math.max(250, gridH + 74);
    const retY = midY + midH + 12;
    const totalH = retY + 68 + 20;

    const svg = createAtelierCanvas(920, totalH, `Palindrome Partitioning II: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "132. Palindrome Partitioning II",
        subtitle: `|  s = "${s}"  |  Right-to-left DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: String s tiles
    drawCard(svg, 32, strCardY, 856, strCardH);
    svg.appendChild(svgEl("text", { x: 52, y: strCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "s"));
    svg.appendChild(svgEl("text", { x: 70, y: strCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n})`));

    const tileGap = n <= 6 ? 18 : n <= 8 ? 12 : 8;
    const tileW = Math.min(82, Math.floor((780 - (n - 1) * tileGap) / Math.max(n, 1)));
    const tileH = 48;
    const totalTileW = n * tileW + (n - 1) * tileGap;
    const startX = (920 - totalTileW) / 2;
    const tileY = strCardY + 44;

    if (optimalSegs && phase === "done") {
        // Highlight optimal palindrome segments and cut bars
        for (let segIdx = 0; segIdx < optimalSegs.length; segIdx += 1) {
            const [a, b] = optimalSegs[segIdx];
            const sx = startX + a * (tileW + tileGap) - 4;
            const sw = (b - a) * (tileW + tileGap) + tileW + 8;
            const t = segIdx % 2 === 0 ? TONES.emerald : TONES.teal;
            svg.appendChild(svgEl("rect", { x: sx, y: tileY - 5, width: sw, height: tileH + 10, rx: 10, fill: t.fill, "fill-opacity": "0.55", stroke: t.border, "stroke-width": 1.6 }));
            if (segIdx > 0) {
                const cutX = startX + a * (tileW + tileGap) - tileGap / 2;
                svg.appendChild(svgEl("line", { x1: cutX, y1: tileY - 12, x2: cutX, y2: tileY + tileH + 12, stroke: PALETTE.brassBright, "stroke-width": 2.4, "stroke-dasharray": "4 3" }));
            }
        }
    } else if (i !== null && j !== null && i <= j) {
        const bx = startX + i * (tileW + tileGap) - 5;
        const bw = (j - i) * (tileW + tileGap) + tileW + 10;
        const bTone = phase === "pal" ? TONES.emerald : phase === "not-pal" ? TONES.crimson : TONES.brass;
        svg.appendChild(svgEl("rect", { x: bx, y: tileY - 5, width: bw, height: tileH + 10, rx: 11, fill: bTone.fill, "fill-opacity": "0.5", stroke: bTone.border, "stroke-width": 1.8, "stroke-dasharray": phase === "not-pal" ? "4 3" : null }));
    }

    for (let idx = 0; idx < n; idx += 1) {
        const x = startX + idx * (tileW + tileGap);
        const cx = x + tileW / 2;
        const inRange = i !== null && j !== null && idx >= i && idx <= j;
        const isCutSplit = srcCutIdx !== null && idx === srcCutIdx;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.2;

        if (phase === "done") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.6;
        } else if (inRange) {
            const t = phase === "pal" ? TONES.emerald : phase === "not-pal" ? TONES.crimson : TONES.brass;
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 1.9;
        } else if (isCutSplit) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.6;
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": n <= 7 ? 20 : 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s[idx]));
        svg.appendChild(svgEl("text", { x: cx, y: tileY + tileH + 17, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `${idx}`));
    }

    if (i !== null && phase !== "done") {
        const ix = startX + i * (tileW + tileGap) + tileW / 2;
        drawPill(svg, ix, tileY - 19, j === i ? 64 : 46, 17, j === i ? `i=j=${i}` : `i=${i}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.5 });
    }
    if (j !== null && j !== i && phase !== "done") {
        const jx = startX + j * (tileW + tileGap) + tileW / 2;
        const jTone = phase === "pal" ? TONES.emerald : phase === "not-pal" ? TONES.crimson : TONES.teal;
        drawPill(svg, jx, tileY - 19, 46, 17, `j=${j}`, { fill: jTone.fill, border: jTone.border, fg: jTone.fg, fontFamily: FONT_MONO, fontSize: 9.5 });
    }

    // 2. Middle Left Card: isPal[i][j] Table
    drawCard(svg, 32, midY, 404, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "isPal[i][j]"));
    svg.appendChild(svgEl("text", { x: 148, y: midY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "upper triangle"));

    const gridW = n * cellSize + (n - 1) * cellGap;
    const gridX = 52 + Math.max(20, (364 - gridW - 18) / 2);
    const gridY = midY + 52;
    const centers = [];

    for (let r = 0; r < n; r += 1) {
        const rowC = [];
        svg.appendChild(svgEl("text", { x: gridX - 12, y: gridY + r * (cellSize + cellGap) + cellSize / 2, fill: r === i ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": n > 8 ? 8.8 : 10, "text-anchor": "middle", "dominant-baseline": "central" }, `${r}`));
        for (let c = 0; c < n; c += 1) {
            if (r === 0) {
                svg.appendChild(svgEl("text", { x: gridX + c * (cellSize + cellGap) + cellSize / 2, y: gridY - 12, fill: c === j ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": n > 8 ? 8.8 : 10, "text-anchor": "middle", "dominant-baseline": "central" }, `${c}`));
            }
            const x = gridX + c * (cellSize + cellGap);
            const y = gridY + r * (cellSize + cellGap);
            const cx = x + cellSize / 2;
            const cy = y + cellSize / 2;
            rowC.push([cx, cy]);

            const isLower = c < r;
            const isCur = i === r && j === c;
            const isInner = innerCell && innerCell[0] === r && innerCell[1] === c;
            const computed = isPal[r][c] !== null;
            const val = isPal[r][c];

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let txt = "";
            let bw = 0.9;

            if (isLower) {
                fill = "#0a1017";
                border = "#1a2532";
            } else if (isCur) {
                const t = phase === "pal" ? TONES.emerald : phase === "not-pal" ? TONES.crimson : TONES.brass;
                fill = t.fill;
                border = t.border;
                fg = t.fg;
                bw = 2.0;
                txt = val === true ? "T" : val === false ? "F" : "?";
            } else if (isInner) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.7;
                txt = val ? "T" : "F";
            } else if (computed) {
                fill = val ? PALETTE.emeraldBg : PALETTE.cardInner;
                border = val ? PALETTE.emerald : PALETTE.border;
                fg = val ? PALETTE.emerald : PALETTE.textSubtle;
                txt = val ? "T" : "·";
            }

            svg.appendChild(svgEl("rect", { x, y, width: cellSize, height: cellSize, rx: n > 8 ? 4 : 5, fill, stroke: border, "stroke-width": bw }));
            if (txt) {
                svg.appendChild(svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": cellSize < 22 ? 8.5 : 10.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, txt));
            }
        }
        centers.push(rowC);
    }

    if (innerCell && i !== null && j !== null) {
        const pFrom = centers[innerCell[0]]?.[innerCell[1]];
        const pTo = centers[i]?.[j];
        if (pFrom && pTo) {
            drawArrowSegment(svg, pFrom, pTo, PALETTE.indigo, { width: 1.8, headLen: 6.5, headHalfW: 3.6, dashed: "4 3" });
        }
    }

    // 3. Middle Right Card: minCuts[] 1D DP + Decision
    drawCard(svg, 452, midY, 436, midH);
    svg.appendChild(svgEl("text", { x: 472, y: midY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "minCuts[0..n-1]"));
    svg.appendChild(svgEl("text", { x: 618, y: midY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "min cuts for s[i..n-1]"));

    const mGap = n <= 6 ? 8 : 5;
    const mW = Math.min(54, Math.floor((396 - (n - 1) * mGap) / Math.max(n, 1)));
    const mH = 50;
    const mTotalW = n * mW + (n - 1) * mGap;
    const mX0 = 452 + (436 - mTotalW) / 2;
    const mY = midY + 58;

    for (let idx = 0; idx < n; idx += 1) {
        const x = mX0 + idx * (mW + mGap);
        const cx = x + mW / 2;
        const val = minCuts[idx];
        const isCurI = i === idx;
        const isSrc = srcCutIdx === idx;
        const isFinalAns = phase === "done" && idx === 0;

        let fill = PALETTE.cardInner;
        let border = val !== null ? PALETTE.borderStrong : PALETTE.border;
        let fg = val !== null ? PALETTE.text : PALETTE.textSubtle;
        let bw = 1.2;

        if (isFinalAns) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.1;
        } else if (isCurI) {
            const t = phase === "pal" ? TONES.emerald : TONES.brass;
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 1.9;
        } else if (isSrc) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.8;
        }

        svg.appendChild(svgEl("rect", { x, y: mY, width: mW, height: mH, rx: 8, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: cx, y: mY + mH / 2, fill: fg, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, val === null ? "-" : `${val}`));
        svg.appendChild(svgEl("text", { x: cx, y: mY + mH + 15, fill: isCurI ? PALETTE.brassBright : isSrc ? PALETTE.indigo : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `${idx}`));
    }

    if (i !== null && srcCutIdx !== null && srcCutIdx > i && srcCutIdx < n) {
        const pFrom = [mX0 + srcCutIdx * (mW + mGap) + mW / 2, mY - 4];
        const pTo = [mX0 + i * (mW + mGap) + mW / 2, mY - 4];
        const pathD = `M ${pFrom[0]} ${pFrom[1]} Q ${(pFrom[0] + pTo[0]) / 2} ${pFrom[1] - 26} ${pTo[0]} ${pTo[1]}`;
        svg.appendChild(svgEl("path", { d: pathD, fill: "none", stroke: PALETTE.indigo, "stroke-width": 2, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("circle", { cx: pFrom[0], cy: pFrom[1], r: 3.2, fill: PALETTE.indigo }));
        drawPill(svg, (pFrom[0] + pTo[0]) / 2, pFrom[1] - 18, 44, 16, "+1", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontFamily: FONT_MONO, fontSize: 9.5 });
    }

    // Decision formula card
    const dY = midY + 144;
    const dTone = phase === "pal" || phase === "done" ? TONES.emerald : phase === "not-pal" ? TONES.crimson : TONES.neutral;
    drawCard(svg, 470, dY, 400, 82, phase === "init" ? PALETTE.border : dTone.border, 1.4, dTone.fill, 8);
    svg.appendChild(svgEl("text", { x: 486, y: dY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "TRANSITION RULE"));
    svg.appendChild(svgEl("text", { x: 486, y: dY + 46, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(decisionText, 368, 12, 9.2, true), "font-weight": 700, "dominant-baseline": "central" }, decisionText));
    const subHint = phase === "pal"
        ? (j === n - 1 ? "j == n - 1: entire suffix s[i..n-1] is a palindrome" : `cut after j = ${j}, add minCuts[${j + 1}] + 1`)
        : phase === "done"
          ? `Optimal split: ${optimalSegs.map(([a, b]) => s.slice(a, b + 1)).join(" | ")}`
          : "Iterate i from n - 1 down to 0";
    svg.appendChild(svgEl("text", { x: 486, y: dY + 67, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(subHint, 368, 10.2, 8.6, true), "dominant-baseline": "central" }, subHint));

    // 4. Bottom Return Card
    const retCy = retY + 34;
    drawCard(svg, 32, retY, 856, 68, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, `minCut("${s}")`));

    const ansVal = minCuts[0];
    drawPill(svg, 390, retCy, 120, 36, ansVal === null ? "?" : `${ansVal}`, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 18,
        icon: phase === "done" ? "check" : null,
    });

    const rightTxt = phase === "done"
        ? `minCuts[0] = ${ansVal} cut${ansVal === 1 ? "" : "s"}  (${optimalSegs.map(([a, b]) => s.slice(a, b + 1)).join(" | ")})`
        : "O(n^2) time  |  O(n^2) space";
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: phase === "done" ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(rightTxt, 390, 11.5, 9, true), "text-anchor": "end", "dominant-baseline": "central" }, rightTxt));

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
                    host.appendChild(renderMinCutSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 132,
    title: "132. Palindrome Partitioning II — Minimum Cuts DP",
    subtitle: "Fills `isPal[i][j]` and `minCuts[i]` right-to-left from `i = n - 1` down to `0` in $O(n^2)$ time.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (aab)", input: { s: "aab" } },
        { name: "Multi-cut (abcbm)", input: { s: "abcbm" } },
        { name: "Classic (ababbb)", input: { s: "ababbb" } },
        { name: "Tail Pair (cdd)", input: { s: "cdd" } },
    ],
    fields: [
        { key: "s", label: "s (1 to 10 characters)", type: "text", placeholder: "aab" },
    ],
    code: [
        "for (int i = n - 1; i >= 0; --i) {",
        "    minCuts[i] = n - i - 1;",
        "    for (int j = i; j < n; ++j) {",
        "        if (isPal[i][j] = s[i] == s[j] && (j - i < 2 || isPal[i + 1][j - 1])) {",
        "            if (j == n - 1)",
        "                minCuts[i] = 0;",
        "            else",
        "                minCuts[i] = min(minCuts[i], minCuts[j + 1] + 1);",
        "        }",
        "    }",
        "}",
        "return minCuts[0];",
    ],
    randomInput() {
        const pool = Math.random() < 0.65 ? "abc" : "abcd";
        const length = 4 + Math.floor(Math.random() * 5); // 4..8
        let s = "";
        for (let i = 0; i < length; i += 1) {
            s += pool[Math.floor(Math.random() * pool.length)];
        }
        return { s };
    },
    trace(input) {
        const raw = typeof input?.s === "string" ? input.s.trim() : "";
        if (raw.length < 1 || raw.length > 10) {
            throw new Error("s must contain between 1 and 10 characters.");
        }
        const s = raw;
        const n = s.length;
        const isPal = Array.from({ length: n }, () => Array(n).fill(null));
        const minCuts = Array(n).fill(null);
        const clonePal = () => isPal.map((row) => row.slice());
        const steps = [];

        steps.push(
            makeStep("Initialize `isPal` and `minCuts`", `Sweep i from n - 1 (${n - 1}) down to 0 on "${s}".`, {
                s, n, isPal: clonePal(), minCuts: minCuts.slice(), i: null, j: null, phase: "init",
                innerCell: null, srcCutIdx: null, decisionText: "minCuts[i] = n - i - 1 (worst case)",
                optimalSegs: null, badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
            })
        );

        for (let i = n - 1; i >= 0; i -= 1) {
            minCuts[i] = n - i - 1;
            steps.push(
                makeStep(`i = ${i}: init minCuts[${i}] = ${minCuts[i]}`, `Worst case for suffix "${s.slice(i)}": cut between every character.`, {
                    s, n, isPal: clonePal(), minCuts: minCuts.slice(), i, j: null, phase: "row-init",
                    innerCell: null, srcCutIdx: null, decisionText: `minCuts[${i}] = ${n} - ${i} - 1 = ${minCuts[i]}`,
                    optimalSegs: null, badgeText: `i = ${i}`, badgeTone: "brass", badgeIcon: null,
                })
            );

            for (let j = i; j < n; j += 1) {
                const match = s[i] === s[j];
                const shortSpan = j - i < 2;
                const innerCell = match && !shortSpan ? [i + 1, j - 1] : null;
                const pal = match && (shortSpan || Boolean(isPal[i + 1][j - 1]));
                isPal[i][j] = pal;

                if (pal) {
                    const prev = minCuts[i];
                    let srcCutIdx = null;
                    let decTxt = "";
                    if (j === n - 1) {
                        minCuts[i] = 0;
                        decTxt = `isPal[${i}][${j}] = true, j == n-1 -> minCuts[${i}] = 0`;
                    } else {
                        srcCutIdx = j + 1;
                        const cand = minCuts[j + 1] + 1;
                        minCuts[i] = Math.min(prev, cand);
                        decTxt = `min(${prev}, minCuts[${j + 1}]+1 = ${cand}) = ${minCuts[i]}`;
                    }
                    steps.push(
                        makeStep(`isPal[${i}][${j}] = true ("${s.slice(i, j + 1)}")`, decTxt, {
                            s, n, isPal: clonePal(), minCuts: minCuts.slice(), i, j, phase: "pal",
                            innerCell, srcCutIdx, decisionText: decTxt,
                            optimalSegs: null, badgeText: "PALINDROME", badgeTone: "emerald", badgeIcon: "check",
                        })
                    );
                } else {
                    const reason = !match ? `s[${i}]='${s[i]}' != s[${j}]='${s[j]}'` : `isPal[${i + 1}][${j - 1}] = false`;
                    steps.push(
                        makeStep(`isPal[${i}][${j}] = false ("${s.slice(i, j + 1)}")`, `${reason}; keep minCuts[${i}] = ${minCuts[i]}.`, {
                            s, n, isPal: clonePal(), minCuts: minCuts.slice(), i, j, phase: "not-pal",
                            innerCell, srcCutIdx: null, decisionText: `${reason} (skip)`,
                            optimalSegs: null, badgeText: "NOT PAL", badgeTone: "crimson", badgeIcon: "cross",
                        })
                    );
                }
            }
        }

        const optimalSegs = computeOptimalSegments(s, isPal, minCuts);
        steps.push(
            makeStep(`Complete: return minCuts[0] = ${minCuts[0]}`, `Optimal partition: ${optimalSegs.map(([a, b]) => `"${s.slice(a, b + 1)}"`).join(" | ")}.`, {
                s, n, isPal: clonePal(), minCuts: minCuts.slice(), i: 0, j: null, phase: "done",
                innerCell: null, srcCutIdx: null, decisionText: `return minCuts[0] = ${minCuts[0]}`,
                optimalSegs, badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            })
        );

        Object.assign(steps.at(-1), { result: minCuts[0], computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
