/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #205: Isomorphic Strings.
 * Grounded strictly in `0/205. Isomorphic Strings.md`:
 *   vector<int> sToT(256, -1), tToS(256, -1);
 *   for (int i = 0; i < len; ++i) {
 *       if (sToT[s[i]] != -1 && sToT[s[i]] != t[i]) return false;
 *       sToT[s[i]] = t[i];
 *       if (tToS[t[i]] != -1 && tToS[t[i]] != s[i]) return false;
 *       tToS[t[i]] = s[i];
 *   }
 *   return true;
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderIsomorphicSvg(snap) {
    const {
        s,
        t,
        activeIdx,
        status,
        conflictSide,
        sToTEntries,
        tToSEntries,
        highlightKeyS,
        highlightKeyT,
        badgeText,
        badgeTone,
        badgeIcon,
        actionText,
        actionColor,
        returnState,
    } = snap;

    const totalH = 540;
    const svg = createAtelierCanvas(920, totalH, `Isomorphic Strings state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "205. Isomorphic Strings",
        subtitle: `|  "${s}"  vs  "${t}"  |  Bijective ASCII lookup`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Top Card: Aligned s and t tracks
    const trackY = 62;
    const trackH = 186;
    drawCard(svg, 32, trackY, 856, trackH, returnState === "true" ? PALETTE.emerald : returnState === "false" ? PALETTE.crimson : PALETTE.border, returnState !== "pending" ? 1.8 : 1.4);

    const len = s.length;
    const cellW = len <= 8 ? 64 : len <= 12 ? 50 : 38;
    const cellH = 42;
    const gap = len <= 8 ? 16 : len <= 12 ? 10 : 6;
    const totalW = len * cellW + Math.max(0, len - 1) * gap;
    const startX = (920 - totalW) / 2;
    const sRowY = trackY + 34;
    const tRowY = trackY + 122;

    svg.appendChild(
        svgEl("text", { x: Math.max(52, startX - 28), y: sRowY + cellH / 2, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, "s")
    );
    svg.appendChild(
        svgEl("text", { x: Math.max(52, startX - 28), y: tRowY + cellH / 2, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "end", "dominant-baseline": "central" }, "t")
    );

    for (let i = 0; i < len; i += 1) {
        const x = startX + i * (cellW + gap);
        const cx = x + cellW / 2;
        const isActive = i === activeIdx;
        const isPast = activeIdx !== null && i < activeIdx;
        const isDoneAll = returnState === "true";
        const isConflict = status === "conflict" && isActive;

        let sFill = PALETTE.cardInner;
        let sBorder = PALETTE.borderStrong;
        let sFg = PALETTE.text;
        let tFill = PALETTE.cardInner;
        let tBorder = PALETTE.borderStrong;
        let tFg = PALETTE.text;

        if (isConflict) {
            sFill = PALETTE.crimsonBg;
            sBorder = PALETTE.crimson;
            sFg = PALETTE.crimsonBright;
            tFill = PALETTE.crimsonBg;
            tBorder = PALETTE.crimson;
            tFg = PALETTE.crimsonBright;
        } else if (isActive) {
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: sRowY - 3.5, width: cellW + 7, height: cellH + 7, rx: 10, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3 }));
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: tRowY - 3.5, width: cellW + 7, height: cellH + 7, rx: 10, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3 }));
            sFill = PALETTE.brassBg;
            sBorder = PALETTE.brass;
            sFg = PALETTE.brassBright;
            tFill = PALETTE.tealBg;
            tBorder = PALETTE.teal;
            tFg = PALETTE.tealBright;
        } else if (isPast || isDoneAll) {
            sFill = PALETTE.emeraldBg;
            sBorder = "#2c6b4d";
            sFg = PALETTE.emerald;
            tFill = PALETTE.emeraldBg;
            tBorder = "#2c6b4d";
            tFg = PALETTE.emerald;
        }

        drawCard(svg, x, sRowY, cellW, cellH, sBorder, isActive || isConflict ? 2.1 : 1.3, sFill, 8);
        drawCard(svg, x, tRowY, cellW, cellH, tBorder, isActive || isConflict ? 2.1 : 1.3, tFill, 8);

        svg.appendChild(
            svgEl("text", { x: cx, y: sRowY + cellH / 2, fill: sFg, "font-family": FONT_MONO, "font-size": cellW >= 50 ? 18 : 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s[i])
        );
        svg.appendChild(
            svgEl("text", { x: cx, y: tRowY + cellH / 2, fill: tFg, "font-family": FONT_MONO, "font-size": cellW >= 50 ? 18 : 14, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, t[i])
        );

        svg.appendChild(
            svgEl("text", { x: cx, y: sRowY - 13, fill: isActive ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, String(i))
        );

        // Connector arrow between s[i] and t[i]
        const arrowColor = isConflict ? PALETTE.crimson : isActive ? PALETTE.brassBright : (isPast || isDoneAll) ? "#2c6b4d" : PALETTE.border;
        drawArrowSegment(svg, [cx, sRowY + cellH + 3], [cx, tRowY - 3], arrowColor, {
            width: isActive || isConflict ? 2.3 : 1.2,
            headLen: isActive || isConflict ? 7 : 5,
            headHalfW: isActive || isConflict ? 4 : 3,
        });
        if (isConflict) {
            drawVectorIcon(svg, cx, (sRowY + cellH + tRowY) / 2, "cross", PALETTE.crimsonBright, 1.0);
        }
    }

    svg.appendChild(
        svgEl("text", { x: 460, y: trackY + trackH - 12, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 816, 11.5, 9, true), "text-anchor": "middle", "dominant-baseline": "central" }, actionText)
    );

    // 2. Middle Cards: sToT and tToS side-by-side
    const midY = 262;
    const midH = 186;
    const renderTable = (x, title, sub, entries, highlightKey, isConflictSide, keyColor, valColor) => {
        drawCard(svg, x, midY, 420, midH, isConflictSide ? PALETTE.crimson : PALETTE.border, isConflictSide ? 1.8 : 1.4);
        svg.appendChild(
            svgEl("text", { x: x + 20, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, title)
        );
        svg.appendChild(
            svgEl("text", { x: x + 76, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, sub)
        );
        drawPill(svg, x + 366, midY + 20, 76, 22, `${entries.length} set`, {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
        });

        if (entries.length === 0) {
            drawCard(svg, x + 20, midY + 44, 380, 120, PALETTE.border, 1.1, PALETTE.cardInner, 8);
            svg.appendChild(
                svgEl("text", { x: x + 210, y: midY + 104, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "all entries = -1")
            );
            return;
        }

        const shown = entries.slice(0, 8);
        const colW = 184;
        const rowH = 26;
        const gx = 12;
        const gy = 8;
        for (let i = 0; i < shown.length; i += 1) {
            const entry = shown[i];
            const col = Math.floor(i / 4);
            const row = i % 4;
            const ex = x + 20 + col * (colW + gx);
            const ey = midY + 42 + row * (rowH + gy);
            const isHL = highlightKey === entry.k;
            const tone = isHL ? (isConflictSide ? TONES.crimson : TONES.emerald) : TONES.neutral;

            drawCard(svg, ex, ey, colW, rowH, tone.border, isHL ? 1.8 : 1.1, isHL ? tone.fill : PALETTE.cardInner, 6);
            svg.appendChild(
                svgEl("text", { x: ex + 44, y: ey + rowH / 2, fill: isHL ? tone.fg : keyColor, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `'${entry.k}'`)
            );
            drawVectorIcon(svg, ex + 92, ey + rowH / 2, "right", isHL ? tone.fg : PALETTE.textSubtle, 0.72);
            svg.appendChild(
                svgEl("text", { x: ex + 140, y: ey + rowH / 2, fill: isHL ? tone.fg : valColor, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `'${entry.v}'`)
            );
        }
        if (entries.length > 8) {
            svg.appendChild(
                svgEl("text", { x: x + 210, y: midY + 174, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `+ ${entries.length - 8} more`)
            );
        }
    };

    renderTable(32, "sToT", "(s[i] -> t[i])", sToTEntries, highlightKeyS, conflictSide === "sToT", PALETTE.brassBright, PALETTE.tealBright);
    renderTable(468, "tToS", "(t[i] -> s[i])", tToSEntries, highlightKeyT, conflictSide === "tToS", PALETTE.tealBright, PALETTE.brassBright);

    // 3. Bottom Card: RETURN
    const retY = 462;
    const retCy = retY + 30;
    const retOutline = returnState === "true" ? PALETTE.emerald : returnState === "false" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 60, retOutline, returnState !== "pending" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN")
    );
    const pillText = returnState === "true" ? "true" : returnState === "false" ? "false" : "checking...";
    drawPill(svg, 210, retCy, 140, 32, pillText, {
        fill: returnState === "true" ? PALETTE.emeraldBg : returnState === "false" ? PALETTE.crimsonBg : PALETTE.cardInner,
        border: returnState === "true" ? PALETTE.emerald : returnState === "false" ? PALETTE.crimson : PALETTE.borderStrong,
        fg: returnState === "true" ? PALETTE.emerald : returnState === "false" ? PALETTE.crimsonBright : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: returnState === "true" ? "check" : returnState === "false" ? "cross" : null,
    });
    svg.appendChild(
        svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time | O(1) space (256-entry tables)")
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
                    host.appendChild(renderIsomorphicSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 205,
    title: "205. Isomorphic Strings",
    subtitle: "Enforces a one-to-one bijection between `s` and `t` using two 256-entry ASCII tables (`sToT` and `tToS`).",
    stageOnly: true,
    presets: [
        { name: "Example 1 (egg / add)", input: { s: "egg", t: "add" } },
        { name: "Example 2 (foo / bar)", input: { s: "foo", t: "bar" } },
        { name: "Example 3 (paper / title)", input: { s: "paper", t: "title" } },
        { name: "Reverse Conflict (ab / aa)", input: { s: "ab", t: "aa" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (1..16 characters)",
            type: "text",
            placeholder: "paper",
        },
        {
            key: "t",
            label: "t (same length as s)",
            type: "text",
            placeholder: "title",
        },
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 5);
        const alpha = "abcdefg";
        const sArr = Array.from({ length: len }, () => alpha[Math.floor(Math.random() * alpha.length)]);
        const s = sArr.join("");
        const makeIso = Math.random() < 0.55;
        if (makeIso) {
            const shuffled = alpha.split("").sort(() => Math.random() - 0.5);
            const map = {};
            alpha.split("").forEach((ch, idx) => { map[ch] = shuffled[idx]; });
            return { s, t: sArr.map((ch) => map[ch]).join("") };
        }
        const t = Array.from({ length: len }, () => alpha[Math.floor(Math.random() * alpha.length)]).join("");
        return { s, t };
    },
    code: [
        "bool isIsomorphic(string s, string t) {",
        "    int len = s.size();",
        "    vector<int> sToT(256, -1);",
        "    vector<int> tToS(256, -1);",
        "",
        "    for (int i = 0; i < len; ++i) {",
        "        if (sToT[s[i]] != -1 && sToT[s[i]] != t[i])",
        "            return false;",
        "        sToT[s[i]] = t[i];",
        "",
        "        if (tToS[t[i]] != -1 && tToS[t[i]] != s[i])",
        "            return false;",
        "        tToS[t[i]] = s[i];",
        "    }",
        "",
        "    return true;",
        "}",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        const t = String(input?.t ?? "");
        if (s.length < 1 || s.length > 16) {
            throw new Error("s must have length between 1 and 16 characters.");
        }
        if (s.length !== t.length) {
            throw new Error("s and t must have the same length.");
        }

        const sToT = new Map();
        const tToS = new Map();
        const toEntries = (m) => [...m.entries()].map(([k, v]) => ({ k, v }));
        const steps = [];

        steps.push(
            makeStep(
                "Initialize sToT and tToS to -1",
                `Checking if \`"${s}"\` and \`"${t}"\` share a one-to-one character mapping.`,
                { len: s.length, i: "-" },
                {
                    s, t, activeIdx: null, status: "init", conflictSide: null,
                    sToTEntries: [], tToSEntries: [],
                    highlightKeyS: null, highlightKeyT: null,
                    badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                    actionText: "Both ASCII lookup tables initialized to -1 (unmapped).",
                    actionColor: PALETTE.textMuted, returnState: "pending",
                }
            )
        );

        for (let i = 0; i < s.length; i += 1) {
            const sc = s[i];
            const tc = t[i];

            if (sToT.has(sc) && sToT.get(sc) !== tc) {
                const existing = sToT.get(sc);
                steps.push(
                    makeStep(
                        `i = ${i}: sToT['${sc}'] conflict!`,
                        `\`sToT['${sc}']\` is already \`'${existing}'\`, which does not match \`'${tc}'\`. Return \`false\`.`,
                        { i, "s[i]": sc, "t[i]": tc, "sToT[s[i]]": existing, result: false },
                        {
                            s, t, activeIdx: i, status: "conflict", conflictSide: "sToT",
                            sToTEntries: toEntries(sToT), tToSEntries: toEntries(tToS),
                            highlightKeyS: sc, highlightKeyT: null,
                            badgeText: "CONFLICT", badgeTone: "crimson", badgeIcon: "cross",
                            actionText: `sToT['${sc}'] is '${existing}' != '${tc}'  ->  return false;`,
                            actionColor: PALETTE.crimsonBright, returnState: "false",
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                return steps;
            }
            sToT.set(sc, tc);

            if (tToS.has(tc) && tToS.get(tc) !== sc) {
                const existing = tToS.get(tc);
                steps.push(
                    makeStep(
                        `i = ${i}: tToS['${tc}'] conflict!`,
                        `\`tToS['${tc}']\` is already \`'${existing}'\`, which does not match \`'${sc}'\`. Return \`false\`.`,
                        { i, "s[i]": sc, "t[i]": tc, "tToS[t[i]]": existing, result: false },
                        {
                            s, t, activeIdx: i, status: "conflict", conflictSide: "tToS",
                            sToTEntries: toEntries(sToT), tToSEntries: toEntries(tToS),
                            highlightKeyS: sc, highlightKeyT: tc,
                            badgeText: "CONFLICT", badgeTone: "crimson", badgeIcon: "cross",
                            actionText: `tToS['${tc}'] is '${existing}' != '${sc}'  ->  return false;`,
                            actionColor: PALETTE.crimsonBright, returnState: "false",
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                return steps;
            }
            tToS.set(tc, sc);

            steps.push(
                makeStep(
                    `i = ${i}: pair '${sc}' <-> '${tc}' OK`,
                    `Consistent mapping verified in both tables (\`sToT['${sc}'] = '${tc}'\`, \`tToS['${tc}'] = '${sc}'\`).`,
                    { i, "s[i]": sc, "t[i]": tc },
                    {
                        s, t, activeIdx: i, status: "ok", conflictSide: null,
                        sToTEntries: toEntries(sToT), tToSEntries: toEntries(tToS),
                        highlightKeyS: sc, highlightKeyT: tc,
                        badgeText: `INDEX ${i}`, badgeTone: "brass", badgeIcon: "check",
                        actionText: `sToT['${sc}'] = '${tc}'  |  tToS['${tc}'] = '${sc}'`,
                        actionColor: PALETTE.tealBright, returnState: "pending",
                    }
                )
            );
        }

        steps.push(
            makeStep(
                "Return true (isomorphic)",
                `All ${s.length} index pairs satisfy a valid bijection between \`"${s}"\` and \`"${t}"\`.`,
                { result: true, mappings: sToT.size },
                {
                    s, t, activeIdx: null, status: "done", conflictSide: null,
                    sToTEntries: toEntries(sToT), tToSEntries: toEntries(tToS),
                    highlightKeyS: null, highlightKeyT: null,
                    badgeText: "ISOMORPHIC", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `Valid 1-to-1 bijection across all ${s.length} characters.`,
                    actionColor: PALETTE.emerald, returnState: "true",
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
        return steps;
    },
};
