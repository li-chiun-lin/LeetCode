/**
 * Interactive atelier SVG visualization for LeetCode #392: Is Subsequence.
 * Grounded strictly in `0/392. Is Subsequence.md`:
 *   - int i = 0;
 *   - for (int j = 0; j < t.length(); ++j)
 *       if (i < s.length() && s[i] == t[j]) ++i;
 *   - return i == s.length();
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function computeRowTiles(len, y, maxTileW = 62, tileH = 46, maxSpan = 760) {
    if (len === 0) return [];
    const gap = len <= 10 ? 12 : len <= 16 ? 7 : 4;
    const tileW = Math.min(maxTileW, Math.max(24, Math.floor((maxSpan - (len - 1) * gap) / len)));
    const totalW = len * tileW + (len - 1) * gap;
    const startX = (920 - totalW) / 2;
    return Array.from({ length: len }, (_, idx) => {
        const x = startX + idx * (tileW + gap);
        return { x, y, w: tileW, h: tileH, cx: x + tileW / 2, cy: y + tileH / 2 };
    });
}

function renderSubsequenceSvg(snap) {
    const totalH = 492;
    const svg = createAtelierCanvas(920, totalH, `Is Subsequence state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "392. Is Subsequence",
        subtitle: `|  |s| = ${snap.s.length}, |t| = ${snap.t.length}  |  Greedy two pointers`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Main Two-Pointer Stage Card
    const cardY = 60;
    const cardH = 266;
    drawCard(svg, 32, cardY, 856, cardH, snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, snap.done ? 1.8 : 1.4);

    svg.appendChild(svgEl("text", { x: 52, y: cardY + 26, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "s"));
    svg.appendChild(svgEl("text", { x: 70, y: cardY + 26, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `(target subsequence, len=${snap.s.length})`));

    svg.appendChild(svgEl("text", { x: 52, y: cardY + 240, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "t"));
    svg.appendChild(svgEl("text", { x: 70, y: cardY + 240, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `(source string, len=${snap.t.length})`));

    const sTiles = computeRowTiles(snap.s.length, cardY + 58);
    const tTiles = computeRowTiles(snap.t.length, cardY + 162);

    // Draw committed emerald match arcs first (behind labels/badges)
    snap.matches.forEach(([si, tj]) => {
        const ts = sTiles[si];
        const tt = tTiles[tj];
        if (!ts || !tt) return;
        const p0 = [ts.cx, ts.y + ts.h];
        const p2 = [tt.cx, tt.y];
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 6, "stroke-linecap": "round" }));
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: PALETTE.emerald, "stroke-width": 2.2, "stroke-linecap": "round" }));
    });

    // Active comparison beam
    if (snap.activeJ >= 0 && snap.activeI >= 0 && snap.activeI < snap.s.length) {
        const ts = sTiles[snap.activeI];
        const tt = tTiles[snap.activeJ];
        const p0 = [ts.cx, ts.y + ts.h];
        const p2 = [tt.cx, tt.y];
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const beamCol = snap.matchedNow ? PALETTE.emerald : PALETTE.crimson;
        svg.appendChild(
            svgEl("path", {
                d,
                fill: "none",
                stroke: beamCol,
                "stroke-width": snap.matchedNow ? 2.6 : 2.0,
                "stroke-dasharray": snap.matchedNow ? null : "6 5",
                "stroke-linecap": "round",
            })
        );
        const mid = quadBezierPoint(p0, p1, p2, 0.5);
        drawPill(svg, mid[0], mid[1], 44, 18, snap.matchedNow ? "==" : "!=", {
            fill: snap.matchedNow ? PALETTE.emeraldBg : PALETTE.crimsonBg,
            border: beamCol,
            fg: snap.matchedNow ? PALETTE.emerald : PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });
    }

    // Draw s row
    if (snap.s.length === 0) {
        drawPill(svg, 460, cardY + 81, 210, 32, 's = ""  (vacuously matched)', {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 11,
            icon: "check",
        });
    } else {
        sTiles.forEach((tile, idx) => {
            const matched = idx < snap.i;
            const isCurr = idx === snap.activeI && snap.activeI < snap.s.length && !snap.done;
            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            if (matched) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
            } else if (isCurr) {
                fill = snap.matchedNow ? PALETTE.emeraldBg : PALETTE.brassBg;
                border = snap.matchedNow ? PALETTE.emerald : PALETTE.brass;
                fg = snap.matchedNow ? PALETTE.emerald : PALETTE.brassBright;
            } else if (snap.done && !snap.result) {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
            }
            svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 9, fill, stroke: border, "stroke-width": isCurr ? 2.1 : 1.4 }));
            svg.appendChild(svgEl("text", { x: tile.cx, y: tile.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.s[idx], tile.w - 8, 19, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.s[idx]));
            svg.appendChild(svgEl("text", { x: tile.cx, y: tile.y - 12, fill: isCurr ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx)));
        });

        // Pointer badge i above active tile or DONE badge after last tile
        if (snap.i < snap.s.length) {
            const targetTile = sTiles[snap.i];
            drawPill(svg, targetTile.cx, targetTile.y - 31, 52, 18, `i = ${snap.i}`, {
                fill: PALETTE.brassBg,
                border: PALETTE.brass,
                fg: PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
            });
        } else {
            const last = sTiles[sTiles.length - 1];
            drawPill(svg, Math.min(820, last.x + last.w + 38), last.cy, 62, 20, "i == |s|", {
                fill: PALETTE.emeraldBg,
                border: PALETTE.emerald,
                fg: PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 9.4,
            });
        }
    }

    // Draw t row
    const matchedTSet = new Set(snap.matches.map(([, tj]) => tj));
    if (snap.t.length === 0) {
        drawPill(svg, 460, cardY + 185, 160, 32, 't = "" (empty)', {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 11,
        });
    } else {
        tTiles.forEach((tile, idx) => {
            const isMatchedT = matchedTSet.has(idx);
            const isCurr = idx === snap.activeJ;
            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            if (isMatchedT) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
            } else if (isCurr) {
                fill = snap.matchedNow ? PALETTE.emeraldBg : PALETTE.crimsonBg;
                border = snap.matchedNow ? PALETTE.emerald : PALETTE.crimson;
                fg = snap.matchedNow ? PALETTE.emerald : PALETTE.crimsonBright;
            } else if (snap.activeJ >= 0 && idx < snap.activeJ) {
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
            }
            svg.appendChild(svgEl("rect", { x: tile.x, y: tile.y, width: tile.w, height: tile.h, rx: 9, fill, stroke: border, "stroke-width": isCurr ? 2.1 : 1.4 }));
            svg.appendChild(svgEl("text", { x: tile.cx, y: tile.cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.t[idx], tile.w - 8, 19, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.t[idx]));
            svg.appendChild(svgEl("text", { x: tile.cx, y: tile.y + tile.h + 12, fill: isCurr ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx)));
        });

        if (snap.activeJ >= 0 && snap.activeJ < tTiles.length) {
            const tj = tTiles[snap.activeJ];
            drawPill(svg, tj.cx, tj.y + tj.h + 31, 52, 18, `j = ${snap.activeJ}`, {
                fill: PALETTE.tealBg,
                border: PALETTE.teal,
                fg: PALETTE.tealBright,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
            });
        }
    }

    // Middle Row: Comparison & Progress
    const midY = 338;
    const midH = 68;
    drawCard(svg, 32, midY, 420, midH, PALETTE.border, 1.3);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "MATCH CHECK"));
    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: midY + 44, fill: snap.matchedNow ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(snap.checkText, 380, 12.5, 9.2, true), "font-weight": 700, "dominant-baseline": "central" },
            snap.checkText
        )
    );

    drawCard(svg, 468, midY, 420, midH, PALETTE.border, 1.3);
    svg.appendChild(svgEl("text", { x: 488, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "MATCHED PROGRESS"));
    const ratio = snap.s.length === 0 ? 1 : snap.i / snap.s.length;
    svg.appendChild(svgEl("rect", { x: 488, y: midY + 34, width: 290, height: 14, rx: 5, fill: PALETTE.cardInner, stroke: PALETTE.borderStrong, "stroke-width": 1 }));
    svg.appendChild(svgEl("rect", { x: 488, y: midY + 34, width: Math.max(ratio > 0 ? 6 : 0, ratio * 290), height: 14, rx: 5, fill: ratio >= 1 ? PALETTE.emerald : PALETTE.brass }));
    svg.appendChild(svgEl("text", { x: 868, y: midY + 41, fill: ratio >= 1 ? PALETTE.emerald : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, `${snap.i} / ${snap.s.length}`));

    // Bottom Return Card
    const retY = 418;
    const retCy = retY + 29;
    drawCard(svg, 32, retY, 856, 58, snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimson) : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));

    if (snap.done) {
        drawPill(svg, 206, retCy, 128, 34, snap.result ? "true" : "false", {
            fill: snap.result ? PALETTE.emeraldBg : PALETTE.crimsonBg,
            border: snap.result ? PALETTE.emerald : PALETTE.crimson,
            fg: snap.result ? PALETTE.emerald : PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 700,
            icon: snap.result ? "check" : "cross",
            iconScale: 0.92,
        });
    } else {
        drawPill(svg, 206, retCy, 128, 32, "scanning...", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 12,
        });
    }

    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: snap.done ? (snap.result ? PALETTE.emerald : PALETTE.crimsonBright) : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" },
            `i == s.length()  ->  ${snap.i} == ${snap.s.length}`
        )
    );

    return svg;
}

function makeStep(title, note, vars, snap) {
    return {
        title,
        note,
        vars,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderSubsequenceSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 392,
    title: "392. Is Subsequence — Two Pointers",
    subtitle:
        "Advances `j` across `t` and greedily advances `i` across `s` whenever `i < s.length() && s[i] == t[j]`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (true)", input: { s: "abc", t: "ahbgdc" } },
        { name: "Example 2 (false)", input: { s: "axc", t: "ahbgdc" } },
        { name: "Empty s (true)", input: { s: "", t: "abc" } },
        { name: "Duplicates (true)", input: { s: "aaa", t: "abaca" } },
    ],
    fields: [
        { key: "s", label: "s (subsequence candidate)", type: "text", placeholder: "abc" },
        { key: "t", label: "t (source string)", type: "text", placeholder: "ahbgdc" },
    ],
    code: [
        "int i = 0;",
        "",
        "for (int j = 0; j < t.length(); ++j) {",
        "    if (i < s.length() && s[i] == t[j])",
        "        ++i;",
        "}",
        "",
        "return i == s.length();",
    ],
    randomInput() {
        const sLen = 2 + Math.floor(Math.random() * 4);
        const tLen = sLen + 2 + Math.floor(Math.random() * 5);
        const sChars = Array.from({ length: sLen }, () => String.fromCharCode(97 + Math.floor(Math.random() * 8)));
        const tChars = Array.from({ length: tLen }, () => String.fromCharCode(97 + Math.floor(Math.random() * 8)));
        if (Math.random() < 0.65) {
            const positions = new Set();
            while (positions.size < sLen) {
                positions.add(Math.floor(Math.random() * tLen));
            }
            const sorted = [...positions].sort((a, b) => a - b);
            sorted.forEach((p, idx) => {
                tChars[p] = sChars[idx];
            });
        }
        return { s: sChars.join(""), t: tChars.join("") };
    },
    trace(input) {
        const s = typeof input?.s === "string" ? input.s : "";
        const t = typeof input?.t === "string" ? input.t : "";
        if (s.length > 22 || t.length > 22) {
            throw new Error("Please keep s and t at most 22 characters for clear layout.");
        }

        let i = 0;
        const matches = [];
        const steps = [];

        steps.push(
            makeStep(
                "Initialize `i = 0`",
                "Scan `t` left-to-right; advance `i` whenever the next needed character `s[i]` matches `t[j]`.",
                { i, j: "-", matched: 0 },
                {
                    s,
                    t,
                    i,
                    activeI: 0,
                    activeJ: -1,
                    matches: [],
                    matchedNow: false,
                    done: false,
                    result: false,
                    checkText: "Ready to compare s[i] with t[j]",
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                }
            )
        );

        for (let j = 0; j < t.length; j += 1) {
            const activeI = i;
            const matchedNow = i < s.length && s[i] === t[j];
            if (matchedNow) {
                matches.push([i, j]);
                i += 1;
            }
            const checkText =
                activeI >= s.length
                    ? `i (${activeI}) == s.length() -> skip '${t[j]}'`
                    : matchedNow
                      ? `s[${activeI}] ('${s[activeI]}') == t[${j}] ('${t[j]}') -> ++i`
                      : `s[${activeI}] ('${s[activeI]}') != t[${j}] ('${t[j]}') -> skip`;
            steps.push(
                makeStep(
                    matchedNow ? `Match at j = ${j}: '${t[j]}' (++i -> ${i})` : `Skip j = ${j}: '${t[j]}'`,
                    checkText,
                    { i, j, sChar: activeI < s.length ? s[activeI] : "end", tChar: t[j], match: matchedNow },
                    {
                        s,
                        t,
                        i,
                        activeI,
                        activeJ: j,
                        matches: [...matches],
                        matchedNow,
                        done: false,
                        result: false,
                        checkText,
                        badgeText: matchedNow ? "MATCH" : activeI >= s.length ? "DONE EARLY" : "SKIP",
                        badgeTone: matchedNow ? "emerald" : activeI >= s.length ? "teal" : "crimson",
                        badgeIcon: matchedNow ? "check" : activeI >= s.length ? null : "cross",
                    }
                )
            );
        }

        const result = i === s.length;
        steps.push(
            makeStep(
                `Return ${result}`,
                result
                    ? `All ${s.length} characters of s matched in order inside t.`
                    : `Loop finished with i = ${i} < s.length() = ${s.length}; not all characters matched.`,
                { i, sLen: s.length, result },
                {
                    s,
                    t,
                    i,
                    activeI: i,
                    activeJ: -1,
                    matches: [...matches],
                    matchedNow: false,
                    done: true,
                    result,
                    checkText: result ? "All characters matched in order" : `Unmatched suffix: "${s.slice(i)}"`,
                    badgeText: result ? "SUBSEQUENCE" : "NOT FOUND",
                    badgeTone: result ? "emerald" : "crimson",
                    badgeIcon: result ? "check" : "cross",
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        return steps;
    },
};
