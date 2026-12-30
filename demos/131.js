/**
 * Interactive atelier SVG visualization for LeetCode #131: Palindrome Partitioning.
 * Grounded strictly in `0/131. Palindrome Partitioning.md`:
 *   - backtrack(s, start, current, results, isPal)
 *   - Base case: if (start >= s.size()) { results.push_back(current); return; }
 *   - Loop: for (int end = start, len = 1; end < s.size(); ++end, ++len)
 *   - Check: s[start] == s[end] && (end - start <= 2 || isPal[start + 1][end - 1])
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

function renderPalindromePartitionSvg(snap) {
    const { s, n, isPal, start, end, len, current, results, phase, innerCell, condResult, condReason } = snap;

    const maxShownResults = 12;
    const perRow = n <= 4 ? 3 : 2;
    const shownCount = Math.min(results.length, maxShownResults);
    const resultRows = Math.max(1, Math.ceil(shownCount / perRow));
    const resultsCardH = 44 + resultRows * 30 + (results.length > maxShownResults ? 22 : 6);

    const strCardY = 58;
    const strCardH = 126;
    const midY = strCardY + strCardH + 12;
    const midH = Math.max(226, 70 + n * Math.min(34, Math.floor(170 / Math.max(n, 1))));
    const resY = midY + midH + 12;
    const totalH = resY + resultsCardH + 20;

    const svg = createAtelierCanvas(920, totalH, `Palindrome Partitioning: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "131. Palindrome Partitioning",
        subtitle: `|  s = "${s}"  |  Backtracking + isPal DP`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: String s tiles + active slice
    drawCard(svg, 32, strCardY, 856, strCardH);
    svg.appendChild(
        svgEl("text", { x: 52, y: strCardY + 18, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "s")
    );
    svg.appendChild(
        svgEl("text", { x: 70, y: strCardY + 18, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `(n = ${n})`)
    );

    const curPathLabel = current.length ? `current = [ "${current.join('", "')}" ]` : "current = [ ]";
    const curPillW = Math.min(540, Math.max(150, Math.ceil(estTextWidth(curPathLabel, 11, true) + 28)));
    drawPill(svg, 868 - curPillW / 2, strCardY + 18, curPillW, 24, curPathLabel, {
        fill: current.length ? PALETTE.tealBg : PALETTE.cardInner,
        border: current.length ? PALETTE.teal : PALETTE.borderStrong,
        fg: current.length ? PALETTE.tealBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 11,
        fontWeight: 600,
    });

    const tileGap = n <= 4 ? 26 : n <= 5 ? 20 : 14;
    const tileW = Math.min(92, Math.floor((740 - (n - 1) * tileGap) / Math.max(n, 1)));
    const tileH = 52;
    const totalTileW = n * tileW + (n - 1) * tileGap;
    const startX = (920 - totalTileW) / 2;
    const tileY = strCardY + 46;

    // Bracket background highlighting active candidate [start..end]
    if (start !== null && end !== null && start >= 0 && end < n && start <= end) {
        const bx = startX + start * (tileW + tileGap) - 7;
        const bw = (end - start) * (tileW + tileGap) + tileW + 14;
        const bTone = phase === "accept" ? TONES.emerald : phase === "reject" ? TONES.crimson : TONES.brass;
        svg.appendChild(
            svgEl("rect", {
                x: bx,
                y: tileY - 7,
                width: bw,
                height: tileH + 14,
                rx: 13,
                fill: bTone.fill,
                "fill-opacity": "0.55",
                stroke: bTone.border,
                "stroke-width": 1.8,
                "stroke-dasharray": phase === "reject" ? "5 4" : null,
            })
        );
    }

    // Committed prefix spans
    let prefixCursor = 0;
    for (let segIdx = 0; segIdx < current.length; segIdx += 1) {
        const seg = current[segIdx];
        const segStart = prefixCursor;
        const segEnd = prefixCursor + seg.length - 1;
        if (segEnd < n) {
            const sx = startX + segStart * (tileW + tileGap) - 3;
            const sw = (segEnd - segStart) * (tileW + tileGap) + tileW + 6;
            svg.appendChild(
                svgEl("rect", {
                    x: sx,
                    y: tileY + tileH + 11,
                    width: sw,
                    height: 6,
                    rx: 3,
                    fill: segIdx % 2 === 0 ? PALETTE.teal : PALETTE.indigo,
                })
            );
        }
        prefixCursor += seg.length;
    }

    for (let i = 0; i < n; i += 1) {
        const x = startX + i * (tileW + tileGap);
        const cx = x + tileW / 2;
        const inCand = start !== null && end !== null && i >= start && i <= end;
        const inCommitted = i < prefixCursor && !(phase === "accept" && inCand);

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (inCand) {
            const cTone = phase === "accept" ? TONES.emerald : phase === "reject" ? TONES.crimson : TONES.brass;
            fill = cTone.fill;
            border = cTone.border;
            fg = cTone.fg;
            bw = 2.0;
        } else if (inCommitted) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.5;
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 10, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": 21, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s[i])
        );
        svg.appendChild(
            svgEl("text", { x: cx, y: tileY + tileH + 25, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, `${i}`)
        );
    }

    // Pointer labels above start / end
    if (start !== null && start >= 0 && start < n) {
        const sx = startX + start * (tileW + tileGap) + tileW / 2;
        if (end === start) {
            drawPill(svg, sx, tileY - 21, 90, 18, `s=e=${start}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.8 });
        } else {
            drawPill(svg, sx, tileY - 21, 68, 18, `start=${start}`, { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 9.6 });
        }
    }
    if (end !== null && end >= 0 && end < n && end !== start) {
        const ex = startX + end * (tileW + tileGap) + tileW / 2;
        const eTone = phase === "accept" ? TONES.emerald : phase === "reject" ? TONES.crimson : TONES.indigo;
        drawPill(svg, ex, tileY - 21, 60, 18, `end=${end}`, { fill: eTone.fill, border: eTone.border, fg: eTone.fg, fontFamily: FONT_MONO, fontSize: 9.6 });
    }

    // 2. Middle Left Card: isPal DP Table
    drawCard(svg, 32, midY, 404, midH);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "isPal[start][end]"));
    svg.appendChild(svgEl("text", { x: 205, y: midY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "memoized table"));

    const cellGap = 4;
    const cellSize = Math.min(34, Math.floor(Math.min(300, midH - 68) / Math.max(n, 1)) - cellGap);
    const gridW = n * cellSize + (n - 1) * cellGap;
    const gridX = 52 + Math.max(24, (364 - gridW - 22) / 2);
    const gridY = midY + 52;

    const centers = [];
    for (let r = 0; r < n; r += 1) {
        const rowCenters = [];
        svg.appendChild(
            svgEl("text", { x: gridX - 13, y: gridY + r * (cellSize + cellGap) + cellSize / 2, fill: r === start ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": r === start ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, `${r}`)
        );
        for (let c = 0; c < n; c += 1) {
            if (r === 0) {
                svg.appendChild(
                    svgEl("text", { x: gridX + c * (cellSize + cellGap) + cellSize / 2, y: gridY - 13, fill: c === end ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": c === end ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, `${c}`)
                );
            }
            const x = gridX + c * (cellSize + cellGap);
            const y = gridY + r * (cellSize + cellGap);
            const cx = x + cellSize / 2;
            const cy = y + cellSize / 2;
            rowCenters.push([cx, cy]);

            const isLower = c < r;
            const isCur = start === r && end === c;
            const isInner = innerCell && innerCell[0] === r && innerCell[1] === c;
            const val = isPal[r][c];

            let fill = PALETTE.cardInner;
            let border = PALETTE.border;
            let fg = PALETTE.textSubtle;
            let txt = isLower ? "" : val ? "T" : "·";
            let bw = 1.0;

            if (isLower) {
                fill = "#0a1017";
                border = "#1a2532";
            } else if (isCur) {
                const cTone = phase === "accept" ? TONES.emerald : phase === "reject" ? TONES.crimson : TONES.brass;
                fill = cTone.fill;
                border = cTone.border;
                fg = cTone.fg;
                bw = 2.0;
                if (phase === "accept") txt = "T";
                else if (phase === "reject") txt = "F";
            } else if (isInner) {
                fill = PALETTE.indigoBg;
                border = PALETTE.indigo;
                fg = PALETTE.indigo;
                bw = 1.8;
                txt = val ? "T" : "F";
            } else if (val) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.2;
            }

            svg.appendChild(svgEl("rect", { x, y, width: cellSize, height: cellSize, rx: 6, fill, stroke: border, "stroke-width": bw }));
            if (txt) {
                svg.appendChild(svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": cellSize < 26 ? 10 : 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, txt));
            }
        }
        centers.push(rowCenters);
    }

    if (innerCell && start !== null && end !== null && start >= 0 && end < n) {
        const pFrom = centers[innerCell[0]]?.[innerCell[1]];
        const pTo = centers[start]?.[end];
        if (pFrom && pTo) {
            drawArrowSegment(svg, pFrom, pTo, PALETTE.indigo, { width: 1.9, headLen: 7, headHalfW: 4, dashed: "4 3" });
        }
    }

    // 3. Middle Right Card: Backtrack Frame & Condition
    drawCard(svg, 452, midY, 436, midH);
    svg.appendChild(svgEl("text", { x: 472, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "BACKTRACK FRAME & PALINDROME CHECK"));

    const statY = midY + 42;
    drawCard(svg, 470, statY, 124, 34, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    drawCard(svg, 606, statY, 124, 34, PALETTE.border, 1.1, PALETTE.cardInner, 8);
    drawCard(svg, 742, statY, 128, 34, PALETTE.border, 1.1, PALETTE.cardInner, 8);

    svg.appendChild(svgEl("text", { x: 532, y: statY + 17, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `start = ${start ?? "-"}`));
    svg.appendChild(svgEl("text", { x: 668, y: statY + 17, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `end = ${end ?? "-"}`));
    svg.appendChild(svgEl("text", { x: 806, y: statY + 17, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `len = ${len ?? "-"}`));

    const condY = midY + 90;
    const condTone = condResult === true ? TONES.emerald : condResult === false ? TONES.crimson : TONES.neutral;
    drawCard(svg, 470, condY, 400, 62, condResult === null ? PALETTE.border : condTone.border, 1.4, condTone.fill, 8);

    const subText = start !== null && end !== null && start <= end ? `s[${start}..${end}] = "${s.slice(start, end + 1)}"` : "backtrack(s, start, current, results, isPal)";
    svg.appendChild(svgEl("text", { x: 486, y: condY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(subText, 270, 12.5, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, subText));

    if (condResult === true) {
        drawPill(svg, 814, condY + 20, 92, 21, "PALINDROME", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.72, fontSize: 9.2 });
    } else if (condResult === false) {
        drawPill(svg, 814, condY + 20, 86, 21, "SKIP", { fill: PALETTE.crimsonGlow, border: PALETTE.crimson, fg: PALETTE.crimsonBright, icon: "cross", iconScale: 0.72, fontSize: 9.2 });
    }

    svg.appendChild(svgEl("text", { x: 486, y: condY + 44, fill: condResult === null ? PALETTE.textSubtle : condTone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(condReason, 368, 10.6, 8.6, true), "dominant-baseline": "central" }, condReason));

    // Action line + Call stack pills
    const stackY = midY + 168;
    svg.appendChild(svgEl("text", { x: 472, y: stackY + 10, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.05em", "dominant-baseline": "central" }, "CURRENT PARTITION PIECES"));

    if (current.length === 0) {
        svg.appendChild(svgEl("text", { x: 472, y: stackY + 34, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, "(empty path)"));
    } else {
        let px = 472;
        const py = stackY + 36;
        for (let idx = 0; idx < current.length; idx += 1) {
            const piece = `"${current[idx]}"`;
            const pw = Math.max(40, Math.ceil(estTextWidth(piece, 11.5, true) + 20));
            if (px + pw > 868) break;
            drawPill(svg, px + pw / 2, py, pw, 24, piece, {
                fill: idx % 2 === 0 ? PALETTE.tealBg : PALETTE.indigoBg,
                border: idx % 2 === 0 ? PALETTE.teal : PALETTE.indigo,
                fg: idx % 2 === 0 ? PALETTE.tealBright : PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 11.5,
                fontWeight: 700,
            });
            px += pw + 8;
        }
    }

    // 4. Bottom Card: results collected
    drawCard(svg, 32, resY, 856, resultsCardH, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: resY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULTS"));
    drawPill(svg, 168, resY + 20, 108, 22, `count = ${results.length}`, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
    });
    if (phase === "done") {
        svg.appendChild(svgEl("text", { x: 868, y: resY + 20, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central", "text-anchor": "end" }, "O(n * 2^n) worst-case time  |  O(n^2) space"));
    }

    if (results.length === 0) {
        svg.appendChild(svgEl("text", { x: 52, y: resY + 52, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "dominant-baseline": "central" }, "No complete partitions recorded yet."));
    } else {
        const colW = Math.floor((816 - (perRow - 1) * 10) / perRow);
        for (let idx = 0; idx < shownCount; idx += 1) {
            const r = Math.floor(idx / perRow);
            const c = idx % perRow;
            const px = 52 + c * (colW + 10);
            const py = resY + 40 + r * 30;
            const isNewest = phase === "record" && idx === results.length - 1;
            const txt = `[${results[idx].map((p) => `"${p}"`).join(", ")}]`;
            drawCard(svg, px, py, colW, 24, isNewest ? PALETTE.emerald : PALETTE.borderStrong, isNewest ? 1.6 : 1.0, isNewest ? PALETTE.emeraldBg : PALETTE.cardInner, 6);
            svg.appendChild(
                svgEl("text", { x: px + 10, y: py + 12, fill: isNewest ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(txt, colW - 20, 11, 8.6, true), "dominant-baseline": "central" }, txt)
            );
        }
        if (results.length > maxShownResults) {
            svg.appendChild(
                svgEl("text", { x: 52, y: resY + 40 + resultRows * 30 + 6, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `... and ${results.length - maxShownResults} more partitions`)
            );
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
                    host.appendChild(renderPalindromePartitionSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 131,
    title: "131. Palindrome Partitioning — Backtracking + DP Table",
    subtitle: "Explores cut positions with `backtrack` while caching palindromes in `isPal[start][end]`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (aab)", input: { s: "aab" } },
        { name: "Nested (abba)", input: { s: "abba" } },
        { name: "Overlap (aaba)", input: { s: "aaba" } },
        { name: "All Same (aaa)", input: { s: "aaa" } },
    ],
    fields: [
        { key: "s", label: "s (1 to 6 characters)", type: "text", placeholder: "aab" },
    ],
    code: [
        "void backtrack(string &s, int start, vector<string> &current,",
        "               vector<vector<string>> &results, vector<vector<bool>> &isPal) {",
        "    if (start >= s.size()) {",
        "        results.push_back(current);",
        "        return;",
        "    }",
        "    for (int end = start, len = 1; end < s.size(); ++end, ++len) {",
        "        if (s[start] == s[end] && (end - start <= 2 || isPal[start + 1][end - 1])) {",
        "            isPal[start][end] = true;",
        "            current.push_back(s.substr(start, len));",
        "            backtrack(s, end + 1, current, results, isPal);",
        "            current.pop_back();",
        "        }",
        "    }",
        "}",
    ],
    randomInput() {
        const alphabet = "abc";
        const length = 3 + Math.floor(Math.random() * 3); // 3..5
        const pool = alphabet.slice(0, Math.random() < 0.7 ? 2 : 3);
        let s = "";
        for (let i = 0; i < length; i += 1) {
            s += pool[Math.floor(Math.random() * pool.length)];
        }
        return { s };
    },
    trace(input) {
        const raw = typeof input?.s === "string" ? input.s.trim() : "";
        if (raw.length < 1 || raw.length > 6) {
            throw new Error("s must contain between 1 and 6 characters for clear step-by-step visualization.");
        }
        const s = raw;
        const n = s.length;
        const isPal = Array.from({ length: n }, () => Array(n).fill(false));
        const clonePal = () => isPal.map((row) => row.slice());
        const current = [];
        const results = [];
        const cloneResults = () => results.map((r) => r.slice());
        const steps = [];
        const MAX_STEPS = 178;

        steps.push(
            makeStep("Initialize `isPal`, `current`, and `results`", `Start backtrack(s, 0) on "${s}" (length ${n}).`, {
                s, n, isPal: clonePal(), start: 0, end: null, len: null,
                current: [], results: [], phase: "init", innerCell: null,
                condResult: null, condReason: "Ready to test substrings s[start..end].",
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
            })
        );

        function backtrack(start) {
            if (steps.length >= MAX_STEPS) return;
            if (start >= n) {
                results.push(current.slice());
                steps.push(
                    makeStep(
                        `Record partition #${results.length}`,
                        `start = ${start} >= ${n}: pushed [${current.map((p) => `"${p}"`).join(", ")}] to results.`,
                        {
                            s, n, isPal: clonePal(), start, end: null, len: null,
                            current: current.slice(), results: cloneResults(), phase: "record", innerCell: null,
                            condResult: true, condReason: `Base case: start (${start}) >= s.size() (${n}) -> push_back`,
                            badgeText: "RECORDED", badgeTone: "emerald", badgeIcon: "check",
                        }
                    )
                );
                return;
            }

            for (let end = start, len = 1; end < n; end += 1, len += 1) {
                if (steps.length >= MAX_STEPS) return;
                const endsMatch = s[start] === s[end];
                const shortSpan = end - start <= 2;
                const innerOk = shortSpan ? true : isPal[start + 1][end - 1];
                const innerCell = endsMatch && !shortSpan ? [start + 1, end - 1] : null;
                const ok = endsMatch && (shortSpan || innerOk);

                let reason = "";
                if (!endsMatch) {
                    reason = `s[${start}]='${s[start]}' != s[${end}]='${s[end]}'`;
                } else if (shortSpan) {
                    reason = `s[${start}]==s[${end}] && end-start (${end - start}) <= 2`;
                } else {
                    reason = `s[${start}]==s[${end}] && isPal[${start + 1}][${end - 1}] == ${innerOk}`;
                }

                if (ok) {
                    isPal[start][end] = true;
                    const piece = s.slice(start, end + 1);
                    current.push(piece);
                    steps.push(
                        makeStep(
                            `Accept "${piece}" at [${start}..${end}]`,
                            `${reason}. Mark isPal[${start}][${end}] = true and recurse to start = ${end + 1}.`,
                            {
                                s, n, isPal: clonePal(), start, end, len,
                                current: current.slice(), results: cloneResults(), phase: "accept", innerCell,
                                condResult: true, condReason: reason,
                                badgeText: `ACCEPT "${piece}"`, badgeTone: "emerald", badgeIcon: "check",
                            }
                        )
                    );
                    backtrack(end + 1);
                    current.pop();
                    if (steps.length < MAX_STEPS) {
                        steps.push(
                            makeStep(
                                `Backtrack from "${piece}"`,
                                `Pop "${piece}" from current and advance end from ${end}.`,
                                {
                                    s, n, isPal: clonePal(), start, end, len,
                                    current: current.slice(), results: cloneResults(), phase: "pop", innerCell: null,
                                    condResult: null, condReason: `current.pop_back() -> "${piece}"`,
                                    badgeText: "BACKTRACK", badgeTone: "indigo", badgeIcon: "left",
                                }
                            )
                        );
                    }
                } else {
                    steps.push(
                        makeStep(
                            `Skip "${s.slice(start, end + 1)}" at [${start}..${end}]`,
                            `${reason}. Not a palindrome.`,
                            {
                                s, n, isPal: clonePal(), start, end, len,
                                current: current.slice(), results: cloneResults(), phase: "reject", innerCell,
                                condResult: false, condReason: reason,
                                badgeText: "SKIP", badgeTone: "crimson", badgeIcon: "cross",
                            }
                        )
                    );
                }
            }
        }

        backtrack(0);

        steps.push(
            makeStep(
                `Complete: ${results.length} palindrome partition${results.length === 1 ? "" : "s"}`,
                `Finished backtracking on "${s}". Returned ${results.length} partition${results.length === 1 ? "" : "s"}.`,
                {
                    s, n, isPal: clonePal(), start: null, end: null, len: null,
                    current: [], results: cloneResults(), phase: "done", innerCell: null,
                    condResult: true, condReason: `Returned results (count = ${results.length})`,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                }
            )
        );

        Object.assign(steps.at(-1), { result: results, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
