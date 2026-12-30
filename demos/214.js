/**
 * Interactive atelier SVG visualizer for LeetCode #214: Shortest Palindrome.
 * Grounded strictly in `0/214. Shortest Palindrome.md`:
 *   - Approach 1 (TLE on large n): 2D DP table isPal[left][right], scan endIdx down from len-1.
 *   - Approach 2: two-pointer sweep (prefixEnd / right) + recurse on s.substr(0, prefixEnd).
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
    drawVectorIcon,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function validateStr(input) {
    const s = typeof input?.s === "string" ? input.s.trim().toLowerCase() : "";
    if (typeof input?.s !== "string" || !/^[a-z]*$/.test(s)) throw new Error("s must contain 0 to 12 lowercase letters a-z.");
    if (s.length > 12) throw new Error("Please keep s at most 12 characters for crisp DP matrix layout.");
    return s;
}

function renderDpSvg(snap) {
    const { s } = snap;
    const len = s.length;
    const topY = 58;
    const topH = 92;
    const midY = topY + topH + 12;
    const cellSize = Math.min(34, Math.floor(296 / Math.max(len, 1)));
    const matrixH = Math.max(220, len * (cellSize + 3) + 66);
    const midH = matrixH;
    const retY = midY + midH + 12;
    const totalH = retY + 76 + 18;

    const svg = createAtelierCanvas(920, totalH, `Shortest Palindrome DP: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "214. Shortest Palindrome",
        subtitle: "|  Approach 1: 2D DP Table (TLE on large n)",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Input string s
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, `s  (len = ${len})`));
    svg.appendChild(svgEl("text", { x: 868, y: topY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, snap.topHint || "checking substrings"));

    const tileW = Math.min(48, Math.floor((808 - (len - 1) * 6) / len));
    const totalW = len * tileW + (len - 1) * 6;
    const sx0 = (920 - totalW) / 2;
    const sy = topY + 34;

    for (let idx = 0; idx < len; idx += 1) {
        const x = sx0 + idx * (tileW + 6);
        const inPrefix = snap.bestEnd !== null && idx <= snap.bestEnd;
        const isL = snap.left === idx;
        const isR = snap.right === idx;
        const inSpan = snap.left !== null && snap.right !== null && idx >= snap.left && idx <= snap.right;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        if (inPrefix) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
        } else if (isL || isR) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
        } else if (inSpan) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
        }

        drawCard(svg, x, sy, tileW, 38, border, isL || isR || inPrefix ? 1.9 : 1.2, fill, 7);
        svg.appendChild(svgEl("text", { x: x + tileW / 2, y: sy + 19, fill: fg, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s[idx]));
        svg.appendChild(svgEl("text", { x: x + tileW / 2, y: sy + 48, fill: isL || isR ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx)));
    }

    // Middle Card: Upper-triangular DP table
    drawCard(svg, 32, midY, 856, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "isPal[left][right]"));
    svg.appendChild(svgEl("text", { x: 868, y: midY + 18, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "end", "dominant-baseline": "central" }, "T = palindrome  |  F = not palindrome"));

    const gridW = len * (cellSize + 3) - 3;
    const gx0 = (920 - gridW) / 2 + 12;
    const gy0 = midY + 46;

    for (let c = 0; c < len; c += 1) {
        svg.appendChild(svgEl("text", { x: gx0 + c * (cellSize + 3) + cellSize / 2, y: gy0 - 11, fill: snap.right === c ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${s[c]}(${c})`));
    }
    for (let r = 0; r < len; r += 1) {
        svg.appendChild(svgEl("text", { x: gx0 - 14, y: gy0 + r * (cellSize + 3) + cellSize / 2, fill: snap.left === r ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, `${s[r]}(${r})`));
        for (let c = r; c < len; c += 1) {
            const x = gx0 + c * (cellSize + 3);
            const y = gy0 + r * (cellSize + 3);
            const val = snap.dp[r][c];
            const isCur = snap.left === r && snap.right === c;
            const isBestCell = snap.bestEnd !== null && r === 0 && c === snap.bestEnd;
            const isScanRow = snap.phase === "scan" && r === 0 && snap.scanIdx === c;

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let label = "";

            if (isBestCell) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                label = "T";
            } else if (isCur || isScanRow) {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                label = val === null ? "?" : val ? "T" : "F";
            } else if (val === true) {
                fill = PALETTE.tealBg;
                border = PALETTE.teal;
                fg = PALETTE.tealBright;
                label = "T";
            } else if (val === false) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.border;
                fg = PALETTE.crimsonBright;
                label = "F";
            }

            svg.appendChild(svgEl("rect", { x, y, width: cellSize, height: cellSize, rx: 4, fill, stroke: border, "stroke-width": isCur || isBestCell || isScanRow ? 2 : 1 }));
            if (label) {
                svg.appendChild(svgEl("text", { x: x + cellSize / 2, y: y + cellSize / 2, fill: fg, "font-family": FONT_MONO, "font-size": cellSize >= 26 ? 11 : 9, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, label));
            }
        }
    }

    // Bottom Result Card
    const retCy = retY + 38;
    const done = snap.phase === "done";
    drawCard(svg, 32, retY, 856, 76, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULT"));
    if (done) {
        const revLen = snap.result.length - len;
        const revPrefix = snap.result.slice(0, revLen);
        const origRest = snap.result.slice(revLen);
        const txt = svgEl("text", { x: 140, y: retCy, "font-family": FONT_MONO, "font-size": fitFontSize(snap.result, 420, 20, 12, true), "font-weight": 700, "dominant-baseline": "central" });
        if (revPrefix) txt.appendChild(svgEl("tspan", { fill: PALETTE.brassBright }, revPrefix));
        txt.appendChild(svgEl("tspan", { fill: PALETTE.emerald }, origRest || '""'));
        svg.appendChild(txt);
    } else {
        svg.appendChild(svgEl("text", { x: 140, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, snap.footerLeft || "Building isPal table..."));
    }
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 340, 10.8, 8.6, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight));

    return svg;
}

function renderTwoPtrSvg(snap) {
    const topY = 58;
    const topH = 158;
    const midY = topY + topH + 12;
    const midH = 148;
    const retY = midY + midH + 12;
    const totalH = retY + 84 + 18;

    const svg = createAtelierCanvas(920, totalH, `Shortest Palindrome Two-Pointer: ${snap.badgeText}`);
    drawAtelierHeader(svg, {
        title: "214. Shortest Palindrome",
        subtitle: "|  Approach 2: Two-Pointer Prefix Shrink + Recursion",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Active substring with i (prefixEnd) and j (right) pointers + comparison arc
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, `depth ${snap.depth}:  cur = "${snap.cur}"`));
    drawPill(svg, 782, topY + 20, 168, 22, `prefixEnd = ${snap.prefixEnd}`, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
    });

    const cur = snap.cur;
    const n = cur.length;
    const tileW = Math.min(52, Math.floor((804 - (n - 1) * 7) / Math.max(n, 1)));
    const totalW = n * tileW + (n - 1) * 7;
    const sx0 = (920 - totalW) / 2;
    const sy = topY + 72;

    for (let idx = 0; idx < n; idx += 1) {
        const x = sx0 + idx * (tileW + 7);
        const isI = snap.showPtrs && idx === snap.prefixEnd;
        const isJ = snap.showPtrs && idx === snap.right;
        const isSplit = snap.phase === "split" && idx >= snap.prefixEnd;
        const isPalDone = snap.phase === "base" || snap.phase === "done";

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (isPalDone) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2;
        } else if (isSplit) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.indigo;
            bw = 1.9;
        } else if (isI && isJ) {
            fill = snap.cmpMatch ? PALETTE.emeraldBg : PALETTE.brassBg;
            border = snap.cmpMatch ? PALETTE.emerald : PALETTE.brass;
            fg = snap.cmpMatch ? PALETTE.emerald : PALETTE.brassBright;
            bw = 2.4;
        } else if (isI) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 2.2;
        } else if (isJ) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 2.2;
        }

        drawCard(svg, x, sy, tileW, 44, border, bw, fill, 8);
        svg.appendChild(svgEl("text", { x: x + tileW / 2, y: sy + 22, fill: fg, "font-family": FONT_MONO, "font-size": 17, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, cur[idx]));
        svg.appendChild(svgEl("text", { x: x + tileW / 2, y: sy + 56, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx)));
    }

    // Comparison arc between i and j
    if (snap.showPtrs && snap.prefixEnd < n && snap.right !== null && snap.right >= 0) {
        const ix = sx0 + snap.prefixEnd * (tileW + 7) + tileW / 2;
        const jx = sx0 + snap.right * (tileW + 7) + tileW / 2;
        if (ix !== jx) {
            const p0 = [ix, sy - 2];
            const p2 = [jx, sy - 2];
            const p1 = [(p0[0] + p2[0]) / 2, sy - 34];
            const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
            const arcColor = snap.cmpMatch ? PALETTE.emerald : PALETTE.crimson;
            svg.appendChild(svgEl("path", { d, fill: "none", stroke: arcColor, "stroke-width": 2.3, "stroke-linecap": "round", "stroke-dasharray": snap.cmpMatch ? null : "5 4" }));
            const apex = quadBezierPoint(p0, p1, p2, 0.5);
            drawPill(svg, apex[0], apex[1], 116, 20, snap.cmpMatch ? "match -> ++i" : "skip j", {
                fill: snap.cmpMatch ? PALETTE.emeraldBg : PALETTE.crimsonBg,
                border: arcColor,
                fg: snap.cmpMatch ? PALETTE.emerald : PALETTE.crimsonBright,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
                icon: snap.cmpMatch ? "check" : "cross",
                iconScale: 0.72,
            });
        } else {
            drawPill(svg, ix, sy - 20, 96, 20, "i == j match", {
                fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 9.5, fontWeight: 700,
            });
        }
        drawPill(svg, ix, sy + 72, 48, 17, "i", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.5 });
        drawPill(svg, jx, sy + 72, 48, 17, "j", { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright, fontFamily: FONT_MONO, fontSize: 9.5 });
    }

    // Middle Card: Split & Recursive Framing
    drawCard(svg, 32, midY, 856, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RECURSIVE DECOMPOSITION"));
    svg.appendChild(svgEl("text", { x: 868, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "text-anchor": "end", "dominant-baseline": "central" }, "revSuffix + shortestPalindrome(prefix) + suffix"));

    const bx = 56;
    const bw = 240;
    const by = midY + 52;
    drawCard(svg, bx, by, bw, 62, PALETTE.brass, 1.5, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: bx + bw / 2, y: by + 18, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "revSuffix"));
    svg.appendChild(svgEl("text", { x: bx + bw / 2, y: by + 42, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.revSuffix || '""'));

    drawVectorIcon(svg, 316, by + 31, "right", PALETTE.textSubtle, 0.85);

    const mx = 338;
    const mw = 244;
    drawCard(svg, mx, by, mw, 62, PALETTE.emerald, 1.5, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: mx + mw / 2, y: by + 18, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "prefix (recurse)"));
    svg.appendChild(svgEl("text", { x: mx + mw / 2, y: by + 42, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.prefixStr || '""'));

    drawVectorIcon(svg, 602, by + 31, "right", PALETTE.textSubtle, 0.85);

    const sx = 624;
    const sw = 240;
    drawCard(svg, sx, by, sw, 62, PALETTE.indigo, 1.5, PALETTE.cardInner, 9);
    svg.appendChild(svgEl("text", { x: sx + sw / 2, y: by + 18, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, "suffix"));
    svg.appendChild(svgEl("text", { x: sx + sw / 2, y: by + 42, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.suffixStr || '""'));

    // Arrow down to assembled palindrome
    if (snap.assembled != null) {
        drawArrowSegment(svg, [460, midY + midH - 12], [460, retY - 2], PALETTE.emerald, { width: 2.2, headLen: 7.5 });
    }

    // Bottom Card: Final Assembled Palindrome
    const retCy = retY + 42;
    const done = snap.phase === "done";
    drawCard(svg, 32, retY, 856, 84, done ? PALETTE.emerald : PALETTE.border, done ? 1.9 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ASSEMBLED PALINDROME"));
    if (snap.assembled != null) {
        const revLen = snap.assembled.length - snap.origLen;
        const txt = svgEl("text", { x: 52, y: retCy + 10, "font-family": FONT_MONO, "font-size": fitFontSize(snap.assembled, 540, 21, 12, true), "font-weight": 700, "dominant-baseline": "central" });
        if (revLen > 0) txt.appendChild(svgEl("tspan", { fill: PALETTE.brassBright }, snap.assembled.slice(0, revLen)));
        txt.appendChild(svgEl("tspan", { fill: PALETTE.emerald }, snap.assembled.slice(revLen) || '""'));
        svg.appendChild(txt);
    } else {
        svg.appendChild(svgEl("text", { x: 52, y: retCy + 10, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "dominant-baseline": "central" }, snap.actionText));
    }
    svg.appendChild(svgEl("text", { x: 868, y: retCy + 10, fill: done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerRight, 280, 10.5, 8.4, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerRight));

    return svg;
}

function makeStep(title, note, renderer, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderer(snap));
                },
            },
        ],
    };
}

function traceDp(input) {
    const s = validateStr(input);
    const len = s.length;
    const dp = Array.from({ length: len }, () => Array(len).fill(null));
    const steps = [];

    steps.push(makeStep("Initialize 2D table isPal", `Fill upper triangle bottom-up for s = "${s}" (len = ${len}).`, renderDpSvg, {
        s, dp: dp.map((r) => [...r]), left: null, right: null, scanIdx: null, bestEnd: null, phase: "init", result: null,
        badgeText: "INIT DP", badgeTone: "neutral", badgeIcon: null,
        topHint: "O(n²) time  |  O(n²) space (TLE on huge n)",
        footerLeft: "Preparing isPal[left][right]", footerRight: `${(len * (len + 1)) / 2} cells`,
    }));

    if (len === 0) {
        steps.push(makeStep('Return ""', "The empty string is already a palindrome.", renderDpSvg, {
            s, dp, left: null, right: null, scanIdx: null, bestEnd: null, phase: "done", result: s,
            badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
            topHint: "No cells to fill", footerLeft: s, footerRight: "added 0 char(s)",
        }));
    }

    const perCell = len <= 8;
    for (let left = len - 1; left >= 0; left -= 1) {
        for (let right = left; right < len; right += 1) {
            const inner = right - left < 2 ? true : dp[left + 1][right - 1];
            dp[left][right] = s[left] === s[right] && inner;
            if (perCell) {
                steps.push(makeStep(`isPal[${left}][${right}] = ${dp[left][right]}`, `s[${left}]='${s[left]}' vs s[${right}]='${s[right]}' -> ${dp[left][right] ? "palindrome" : "not palindrome"}.`, renderDpSvg, {
                    s, dp: dp.map((r) => [...r]), left, right, scanIdx: null, bestEnd: null, phase: "fill", result: null,
                    badgeText: dp[left][right] ? "TRUE" : "FALSE",
                    badgeTone: dp[left][right] ? "teal" : "crimson",
                    badgeIcon: dp[left][right] ? "check" : "cross",
                    topHint: `s[${left}..${right}] = "${s.slice(left, right + 1)}"`,
                    footerLeft: `isPal[${left}][${right}] = ${dp[left][right]}`,
                    footerRight: `left = ${left}, right = ${right}`,
                }));
            }
        }
        if (!perCell) {
            steps.push(makeStep(`Filled row left = ${left}`, `Computed isPal[${left}][${left}..${len - 1}].`, renderDpSvg, {
                s, dp: dp.map((r) => [...r]), left, right: len - 1, scanIdx: null, bestEnd: null, phase: "fill", result: null,
                badgeText: `ROW ${left}`, badgeTone: "teal", badgeIcon: null,
                topHint: `row left = ${left} complete`,
                footerLeft: `filled row ${left}`, footerRight: `${len - left} entries`,
            }));
        }
    }

    let result = s;
    for (let endIdx = len - 1; endIdx >= 0; endIdx -= 1) {
        const hit = dp[0][endIdx];
        if (hit) {
            const bestEnd = endIdx;
            const revPrefix = [...s.slice(endIdx + 1)].reverse().join("");
            result = revPrefix + s;
            steps.push(makeStep(`Longest palindromic prefix: s[0..${endIdx}]`, `First true entry in row 0 scanning right-to-left is endIdx = ${endIdx}. Prepend "${revPrefix}".`, renderDpSvg, {
                s, dp: dp.map((r) => [...r]), left: 0, right: endIdx, scanIdx: endIdx, bestEnd, phase: "done", result,
                badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                topHint: `prefix = "${s.slice(0, endIdx + 1)}"  |  prepend "${revPrefix}"`,
                footerLeft: result, footerRight: `added ${revPrefix.length} char(s)`,
            }));
            break;
        }
        steps.push(makeStep(`Scan row 0: isPal[0][${endIdx}] is false`, `s[0..${endIdx}] is not a palindrome; keep scanning left.`, renderDpSvg, {
            s, dp: dp.map((r) => [...r]), left: null, right: null, scanIdx: endIdx, bestEnd: null, phase: "scan", result: null,
            badgeText: "SCAN ROW 0", badgeTone: "brass", badgeIcon: "left",
            topHint: `checking prefix [0..${endIdx}]`,
            footerLeft: `isPal[0][${endIdx}] == false`, footerRight: "scanning down from len-1",
        }));
    }

    Object.assign(steps[steps.length - 1], { result, computationComplete: true });
    return steps;
}

function traceTwoPtr(input) {
    const s = validateStr(input);
    const steps = [];
    const origLen = s.length;
    let truncated = false;
    const MAX_STEPS = 175;

    const solve = (cur, depth) => {
        const len = cur.length;
        let prefixEnd = 0;

        for (let right = len - 1; right >= 0; right -= 1) {
            const match = cur[prefixEnd] === cur[right];
            if (steps.length < MAX_STEPS) {
                steps.push(makeStep(`depth ${depth}: compare cur[${prefixEnd}]='${cur[prefixEnd]}' vs cur[${right}]='${cur[right]}'`, match ? `Match! Increment prefixEnd to ${prefixEnd + 1}.` : `Mismatch; leave prefixEnd at ${prefixEnd} and decrement right.`, renderTwoPtrSvg, {
                    cur, depth, origLen, prefixEnd, right, showPtrs: true, cmpMatch: match,
                    phase: "scan", prefixStr: cur.slice(0, prefixEnd + (match ? 1 : 0)), suffixStr: "", revSuffix: "",
                    assembled: null, actionText: match ? "++prefixEnd" : "continue (--right)",
                    badgeText: match ? "MATCH" : "MISMATCH",
                    badgeTone: match ? "emerald" : "crimson",
                    badgeIcon: match ? "check" : "cross",
                    footerRight: `depth ${depth}  |  right = ${right}`,
                }));
            } else {
                truncated = true;
            }
            if (match) prefixEnd += 1;
        }

        if (prefixEnd === len) {
            steps.push(makeStep(`Base case at depth ${depth}: "${cur}" is a palindrome`, "prefixEnd reached len, so no characters need to be prepended here.", renderTwoPtrSvg, {
                cur, depth, origLen, prefixEnd, right: null, showPtrs: false, cmpMatch: true,
                phase: "base", prefixStr: cur, suffixStr: "", revSuffix: "",
                assembled: depth === 0 ? cur : null, actionText: `return "${cur}"`,
                badgeText: "BASE CASE", badgeTone: "emerald", badgeIcon: "check",
                footerRight: `depth ${depth} complete`,
            }));
            return cur;
        }

        const prefixStr = cur.slice(0, prefixEnd);
        const suffixStr = cur.slice(prefixEnd);
        const revSuffix = [...suffixStr].reverse().join("");

        steps.push(makeStep(`Split at prefixEnd = ${prefixEnd}: "${prefixStr}" | "${suffixStr}"`, `Suffix "${suffixStr}" cannot belong to the palindromic prefix. Reverse into "${revSuffix}" and recurse on "${prefixStr}".`, renderTwoPtrSvg, {
            cur, depth, origLen, prefixEnd, right: null, showPtrs: false, cmpMatch: false,
            phase: "split", prefixStr, suffixStr, revSuffix,
            assembled: null, actionText: `recurse("${prefixStr}")`,
            badgeText: "SPLIT & RECURSE", badgeTone: "indigo", badgeIcon: "down",
            footerRight: `wrap with "${revSuffix}" ... "${suffixStr}"`,
        }));

        const mid = solve(prefixStr, depth + 1);
        const combined = revSuffix + mid + suffixStr;

        steps.push(makeStep(`Return from depth ${depth}: "${combined}"`, `Combined "${revSuffix}" + "${mid}" + "${suffixStr}".`, renderTwoPtrSvg, {
            cur, depth, origLen, prefixEnd, right: null, showPtrs: false, cmpMatch: true,
            phase: depth === 0 ? "done" : "unwind", prefixStr: mid, suffixStr, revSuffix,
            assembled: combined, actionText: `return "${combined}"`,
            badgeText: depth === 0 ? "COMPLETE" : "UNWIND",
            badgeTone: "emerald",
            badgeIcon: "check",
            footerRight: depth === 0 ? `added ${combined.length - origLen} char(s)` : `returning to depth ${depth - 1}`,
        }));

        return combined;
    };

    const result = solve(s, 0);
    Object.assign(steps[steps.length - 1], { result, computationComplete: true });
    if (truncated) steps[steps.length - 1].playbackTruncated = true;
    return steps;
}

function randomInput() {
    const letters = "abcdexy";
    const pick = () => letters[Math.floor(Math.random() * letters.length)];
    const half = pick() + pick();
    const pal = half + pick() + [...half].reverse().join("");
    if (Math.random() < 0.65) {
        const tailLen = 1 + Math.floor(Math.random() * 2);
        let tail = "";
        for (let i = 0; i < tailLen; i += 1) tail += pick();
        return { s: (pal + tail).slice(0, 8) };
    }
    const len = 4 + Math.floor(Math.random() * 4);
    let out = "";
    for (let i = 0; i < len; i += 1) out += pick();
    return { s: out };
}

export default {
    id: 214,
    title: "214. Shortest Palindrome",
    subtitle: "Find the longest palindromic prefix of `s` and prepend the reversed remaining suffix.",
    stageOnly: true,
    presets: [
        { name: "aacecaaa", input: { s: "aacecaaa" } },
        { name: "abcd", input: { s: "abcd" } },
        { name: "Already Palindrome", input: { s: "racecar" } },
        { name: "abbacd", input: { s: "abbacd" } },
    ],
    fields: [
        { key: "s", label: "s (lowercase letters a-z, max 12)", type: "text", placeholder: "aacecaaa" },
    ],
    randomInput,
    approaches: [
        {
            name: "Approach 1: 2D DP (TLE)",
            subtitle: "Precomputes `isPal[left][right]` for all substrings, then picks the rightmost `isPal[0][endIdx]`.",
            code: [
                "int len = s.size();",
                "vector<vector<bool>> isPal(len, vector<bool>(len));",
                "for (int left = len - 1; left >= 0; --left)",
                "    for (int right = left; right < len; ++right)",
                "        isPal[left][right] = s[left] == s[right] &&",
                "            (right - left < 2 || isPal[left + 1][right - 1]);",
                "",
                "for (int endIdx = len - 1; endIdx >= 0; --endIdx)",
                "    if (isPal[0][endIdx]) {",
                "        string result = \"\";",
                "        for (int revIdx = len - 1; revIdx > endIdx; --revIdx)",
                "            result.push_back(s[revIdx]);",
                "        for (int idx = 0; idx < len; ++idx)",
                "            result.push_back(s[idx]);",
                "        return result;",
                "    }",
            ],
            trace: traceDp,
        },
        {
            name: "Approach 2: Two-Pointer Recursion",
            subtitle: "Sweeps `right` backward while advancing `prefixEnd` on matches, then recurses on `s.substr(0, prefixEnd)`.",
            code: [
                "int len = s.size();",
                "int prefixEnd = 0;",
                "for (int right = len - 1; right >= 0; --right)",
                "    if (s[prefixEnd] == s[right])",
                "        ++prefixEnd;",
                "",
                "if (prefixEnd == len) return s;",
                "",
                "string suffix = s.substr(prefixEnd);",
                "string revSuffix = suffix;",
                "reverse(begin(revSuffix), end(revSuffix));",
                "return revSuffix + shortestPalindrome(s.substr(0, prefixEnd)) + suffix;",
            ],
            trace: traceTwoPtr,
        },
    ],
};
