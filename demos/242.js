/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #242: Valid Anagram.
 * Grounded strictly in `0/242. Valid Anagram.md`:
 *   - map<char, int> charCount;
 *   - if (s.size() != t.size()) return false;
 *   - for (char ch : s) ++charCount[ch];
 *   - for (char ch : t) if (--charCount[ch] < 0) return false;
 *   - return true;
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
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const STAGE_W = 920;

function validateString(raw, name) {
    const str = String(raw ?? "");
    if (str.length > 16) {
        throw new Error(`${name} must be at most 16 characters for clear visualization.`);
    }
    return str;
}

function drawCharRow(svg, label, str, y0, activeIdx, activeTone, visitedCount, phaseLabel, labelColor) {
    const n = str.length;
    svg.appendChild(
        svgEl("text", { x: 52, y: y0 + 22, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, label)
    );
    svg.appendChild(
        svgEl("text", { x: 76, y: y0 + 22, fill: labelColor || PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "dominant-baseline": "central" }, phaseLabel)
    );

    if (n === 0) {
        drawPill(svg, 460, y0 + 22, 110, 26, '"" (empty)', {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
        });
        return;
    }

    const availW = 640;
    const gap = n <= 8 ? 10 : 6;
    const tileW = Math.min(48, Math.max(28, Math.floor((availW - (n - 1) * gap) / n)));
    const tileH = 42;
    const startX = 212;
    const toneObj = TONES[activeTone] || TONES.brass;

    for (let i = 0; i < n; i += 1) {
        const ch = str[i];
        const x = startX + i * (tileW + gap);
        const cx = x + tileW / 2;
        const cy = y0 + 22;
        const isActive = activeIdx === i;
        const isDone = visitedCount !== null && i < visitedCount;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textMuted;
        let bw = 1.2;

        if (isActive) {
            svg.appendChild(
                svgEl("rect", {
                    x: x - 3,
                    y: cy - tileH / 2 - 3,
                    width: tileW + 6,
                    height: tileH + 6,
                    rx: 10,
                    fill: "none",
                    stroke: toneObj.glow,
                    "stroke-width": 3.5,
                })
            );
            fill = toneObj.fill;
            border = toneObj.border;
            fg = toneObj.fg;
            bw = 2.0;
        } else if (isDone) {
            fill = label === "s" ? PALETTE.tealBg : PALETTE.indigoBg;
            border = label === "s" ? PALETTE.teal : PALETTE.indigo;
            fg = PALETTE.text;
            bw = 1.3;
        }

        svg.appendChild(svgEl("rect", { x, y: cy - tileH / 2, width: tileW, height: tileH, rx: 7, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(ch, tileW - 8, 16, 10, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                ch
            )
        );
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy + tileH / 2 + 11,
                    fill: isActive ? toneObj.fg : PALETTE.textSubtle,
                    "font-family": FONT_MONO,
                    "font-size": 9,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                `${i}`
            )
        );
    }
}

function renderAnagramSvg(snap) {
    const {
        s,
        t,
        phase,
        activeIdx,
        activeChar,
        sVisited,
        tVisited,
        mapEntries,
        deltaLabel,
        badgeText,
        badgeTone,
        badgeIcon,
        resultState,
        footerText,
        footerColor,
    } = snap;

    const topY = 58;
    const topH = 166;
    const midY = topY + topH + 14;
    const cols = 8;
    const rowsNeeded = Math.max(1, Math.ceil(Math.max(mapEntries.length, 1) / cols));
    const cellH = 62;
    const cellGapY = 10;
    const midH = 58 + rowsNeeded * cellH + (rowsNeeded - 1) * cellGapY + 20;
    const botY = midY + midH + 14;
    const botH = 68;
    const totalH = botY + botH + 22;

    const svg = createAtelierCanvas(STAGE_W, totalH, `Valid Anagram state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "242. Valid Anagram",
        subtitle: `|  |s| = ${s.length}, |t| = ${t.length}  |  Ordered map<char, int>`,
        badgeText,
        badgeTone,
        badgeIcon,
        width: STAGE_W,
    });

    // 1. Top Card: s and t character ribbons
    drawCard(svg, 32, topY, STAGE_W - 64, topH, phase === "mismatch" ? PALETTE.crimson : PALETTE.border, phase === "mismatch" ? 1.8 : 1.4);
    drawCharRow(
        svg,
        "s",
        s,
        topY + 26,
        phase === "count_s" ? activeIdx : null,
        "teal",
        sVisited,
        phase === "count_s" ? "(+1 pass)" : `(len ${s.length})`,
        phase === "count_s" ? PALETTE.tealBright : PALETTE.textSubtle
    );
    drawCharRow(
        svg,
        "t",
        t,
        topY + 98,
        phase === "count_t" || phase === "mismatch" ? activeIdx : null,
        phase === "mismatch" ? "crimson" : "indigo",
        tVisited,
        phase === "count_t" || phase === "mismatch" ? "(-1 pass)" : `(len ${t.length})`,
        phase === "mismatch" ? PALETTE.crimsonBright : phase === "count_t" ? PALETTE.indigo : PALETTE.textSubtle
    );

    // 2. Middle Card: Ordered charCount map
    const mapOutline = phase === "mismatch" ? PALETTE.crimson : resultState === "true" ? PALETTE.emerald : PALETTE.border;
    drawCard(svg, 32, midY, STAGE_W - 64, midH, mapOutline, phase === "mismatch" || resultState === "true" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 22, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "charCount"));
    svg.appendChild(svgEl("text", { x: 146, y: midY + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, "(sorted keys)"));
    drawPill(svg, STAGE_W - 92, midY + 22, 92, 22, `keys = ${mapEntries.length}`, {
        fill: PALETTE.cardInner,
        border: PALETTE.borderStrong,
        fg: PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 10.2,
    });

    if (mapEntries.length === 0) {
        drawCard(svg, 340, midY + 56, 240, 48, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(svgEl("text", { x: STAGE_W / 2, y: midY + 80, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "middle", "dominant-baseline": "central" }, "charCount is empty"));
    } else {
        const cardInnerW = STAGE_W - 104;
        const cellGapX = 12;
        const cellW = Math.floor((cardInnerW - (cols - 1) * cellGapX) / cols);
        const gridY0 = midY + 48;

        mapEntries.forEach((entry, idx) => {
            const r = Math.floor(idx / cols);
            const c = idx % cols;
            const x = 52 + c * (cellW + cellGapX);
            const y = gridY0 + r * (cellH + cellGapY);
            const isActiveKey = activeChar !== null && entry.key === activeChar;
            const isNeg = entry.val < 0;
            const isZero = entry.val === 0;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let valColor = entry.val > 0 ? PALETTE.tealBright : isNeg ? PALETTE.crimsonBright : PALETTE.emerald;
            let bw = 1.3;

            if (isNeg) {
                svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: cellW + 6, height: cellH + 6, rx: 11, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 3.5 }));
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                bw = 2.0;
            } else if (isActiveKey) {
                const activeTone = phase === "count_s" ? PALETTE.teal : PALETTE.indigo;
                const glow = phase === "count_s" ? PALETTE.tealGlow : PALETTE.indigoGlow;
                svg.appendChild(svgEl("rect", { x: x - 3, y: y - 3, width: cellW + 6, height: cellH + 6, rx: 11, fill: "none", stroke: glow, "stroke-width": 3 }));
                fill = phase === "count_s" ? PALETTE.tealBg : PALETTE.indigoBg;
                border = activeTone;
                bw = 1.9;
            } else if (resultState === "true" && isZero) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                bw = 1.5;
            }

            drawCard(svg, x, y, cellW, cellH, border, bw, fill, 8);
            svg.appendChild(
                svgEl(
                    "text",
                    { x: x + cellW / 2, y: y + 18, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    `'${entry.key}'`
                )
            );
            svg.appendChild(
                svgEl(
                    "text",
                    { x: x + cellW / 2, y: y + 44, fill: valColor, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" },
                    String(entry.val)
                )
            );
            if (isActiveKey && deltaLabel) {
                drawPill(svg, x + cellW / 2, y - 2, 34, 15, deltaLabel, {
                    fill: isNeg ? PALETTE.crimsonBg : phase === "count_s" ? PALETTE.tealBg : PALETTE.indigoBg,
                    border: isNeg ? PALETTE.crimson : phase === "count_s" ? PALETTE.teal : PALETTE.indigo,
                    fg: isNeg ? PALETTE.crimsonBright : phase === "count_s" ? PALETTE.tealBright : PALETTE.indigo,
                    fontFamily: FONT_MONO,
                    fontSize: 8.8,
                });
            }
        });
    }

    // 3. Bottom Card: Return Verdict
    const retCy = botY + botH / 2;
    const retOutline = resultState === "true" ? PALETTE.emerald : resultState === "false" ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, botY, STAGE_W - 64, botH, retOutline, resultState !== "pending" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));

    if (resultState === "true") {
        drawPill(svg, 198, retCy, 134, 34, "true", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 16,
            icon: "check",
            iconScale: 0.9,
        });
    } else if (resultState === "false") {
        drawPill(svg, 198, retCy, 134, 34, "false", {
            fill: PALETTE.crimsonBg,
            border: PALETTE.crimson,
            fg: PALETTE.crimsonBright,
            fontFamily: FONT_MONO,
            fontSize: 16,
            icon: "cross",
            iconScale: 0.9,
        });
    } else {
        drawPill(svg, 198, retCy, 134, 34, "pending", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 13.5,
        });
    }

    svg.appendChild(
        svgEl(
            "text",
            {
                x: STAGE_W - 52,
                y: retCy,
                fill: footerColor || PALETTE.textMuted,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(footerText, 560, 12, 9, true),
                "text-anchor": "end",
                "dominant-baseline": "central",
            },
            footerText
        )
    );

    if (phase === "count_s") {
        drawVectorIcon(svg, 124, topY + 48, "right", PALETTE.teal, 0.72);
    } else if (phase === "count_t") {
        drawVectorIcon(svg, 124, topY + 120, "right", PALETTE.indigo, 0.72);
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
                    host.appendChild(renderAnagramSvg(snap));
                },
            },
        ],
    };
}

function sortedEntries(map) {
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([key, val]) => ({ key, val }));
}

export default {
    id: 242,
    title: "242. Valid Anagram",
    subtitle:
        "Checks equal length, increments `charCount[ch]` across `s`, and decrements across `t` — returning `false` as soon as any count drops below zero.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (Anagram)", input: { s: "anagram", t: "nagaram" } },
        { name: "Example 2 (Mismatch)", input: { s: "rat", t: "car" } },
        { name: "Length Mismatch", input: { s: "ab", t: "abc" } },
        { name: "Repeated Letters", input: { s: "aacc", t: "ccac" } },
    ],
    fields: [
        { key: "s", label: "s (string, up to 16 chars)", type: "text", placeholder: "anagram" },
        { key: "t", label: "t (string, up to 16 chars)", type: "text", placeholder: "nagaram" },
    ],
    randomInput() {
        const alphabet = "abcdefg";
        const len = 4 + Math.floor(Math.random() * 5);
        const chars = Array.from({ length: len }, () => alphabet[Math.floor(Math.random() * alphabet.length)]);
        const s = chars.join("");
        const shuffled = [...chars];
        for (let i = shuffled.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        if (Math.random() < 0.45) {
            const idx = Math.floor(Math.random() * shuffled.length);
            shuffled[idx] = alphabet[(alphabet.indexOf(shuffled[idx]) + 1) % alphabet.length];
        }
        return { s, t: shuffled.join("") };
    },
    code: [
        "bool isAnagram(string s, string t) {",
        "    map<char, int> charCount;",
        "",
        "    if (s.size() != t.size())",
        "        return false;",
        "",
        "    for (char ch : s)",
        "        ++charCount[ch];",
        "",
        "    for (char ch : t)",
        "        if (--charCount[ch] < 0)",
        "            return false;",
        "",
        "    return true;",
        "}",
    ],
    trace(input) {
        const s = validateString(input?.s, "s");
        const t = validateString(input?.t, "t");
        const steps = [];
        const charCount = new Map();

        if (s.length !== t.length) {
            steps.push(
                makeStep("Length check failed: return false", `s.size() = ${s.length} != t.size() = ${t.length}, so they cannot be anagrams.`, {
                    s,
                    t,
                    phase: "mismatch",
                    activeIdx: null,
                    activeChar: null,
                    sVisited: 0,
                    tVisited: 0,
                    mapEntries: [],
                    deltaLabel: null,
                    badgeText: "FALSE",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                    resultState: "false",
                    footerText: `s.size() (${s.length}) != t.size() (${t.length})`,
                    footerColor: PALETTE.crimsonBright,
                })
            );
            Object.assign(steps.at(-1), { result: false, computationComplete: true });
            return steps;
        }

        steps.push(
            makeStep("Length check passed", `Both strings have length ${s.length}. Initialize empty ordered map charCount.`, {
                s,
                t,
                phase: "init",
                activeIdx: null,
                activeChar: null,
                sVisited: 0,
                tVisited: 0,
                mapEntries: [],
                deltaLabel: null,
                badgeText: "READY",
                badgeTone: "neutral",
                badgeIcon: null,
                resultState: "pending",
                footerText: `|s| == |t| == ${s.length}  |  start counting s`,
                footerColor: PALETTE.textMuted,
            })
        );

        for (let i = 0; i < s.length; i += 1) {
            const ch = s[i];
            const nextVal = (charCount.get(ch) ?? 0) + 1;
            charCount.set(ch, nextVal);
            steps.push(
                makeStep(`s[${i}] = '${ch}': ++charCount['${ch}'] -> ${nextVal}`, `Increment frequency of '${ch}' in charCount.`, {
                    s,
                    t,
                    phase: "count_s",
                    activeIdx: i,
                    activeChar: ch,
                    sVisited: i + 1,
                    tVisited: 0,
                    mapEntries: sortedEntries(charCount),
                    deltaLabel: "+1",
                    badgeText: "COUNT s",
                    badgeTone: "teal",
                    badgeIcon: "right",
                    resultState: "pending",
                    footerText: `++charCount['${ch}']  =>  ${nextVal}`,
                    footerColor: PALETTE.tealBright,
                })
            );
        }

        for (let i = 0; i < t.length; i += 1) {
            const ch = t[i];
            const nextVal = (charCount.get(ch) ?? 0) - 1;
            charCount.set(ch, nextVal);

            if (nextVal < 0) {
                steps.push(
                    makeStep(`t[${i}] = '${ch}': count dropped to ${nextVal} -> return false`, `--charCount['${ch}'] < 0 means '${ch}' appears more times in t than in s.`, {
                        s,
                        t,
                        phase: "mismatch",
                        activeIdx: i,
                        activeChar: ch,
                        sVisited: s.length,
                        tVisited: i + 1,
                        mapEntries: sortedEntries(charCount),
                        deltaLabel: "-1",
                        badgeText: "MISMATCH",
                        badgeTone: "crimson",
                        badgeIcon: "cross",
                        resultState: "false",
                        footerText: `--charCount['${ch}'] = ${nextVal} < 0 -> return false`,
                        footerColor: PALETTE.crimsonBright,
                    })
                );
                Object.assign(steps.at(-1), { result: false, computationComplete: true });
                return steps;
            }

            steps.push(
                makeStep(`t[${i}] = '${ch}': --charCount['${ch}'] -> ${nextVal}`, `Matched '${ch}' from s; ${nextVal} remaining.`, {
                    s,
                    t,
                    phase: "count_t",
                    activeIdx: i,
                    activeChar: ch,
                    sVisited: s.length,
                    tVisited: i + 1,
                    mapEntries: sortedEntries(charCount),
                    deltaLabel: "-1",
                    badgeText: "CONSUME t",
                    badgeTone: "indigo",
                    badgeIcon: "right",
                    resultState: "pending",
                    footerText: `--charCount['${ch}']  =>  ${nextVal}`,
                    footerColor: PALETTE.indigo,
                })
            );
        }

        steps.push(
            makeStep("All characters matched: return true", `Every count returned to 0 across all ${s.length} characters.`, {
                s,
                t,
                phase: "done",
                activeIdx: null,
                activeChar: null,
                sVisited: s.length,
                tVisited: t.length,
                mapEntries: sortedEntries(charCount),
                deltaLabel: null,
                badgeText: "ANAGRAM",
                badgeTone: "emerald",
                badgeIcon: "check",
                resultState: "true",
                footerText: "All counts == 0 -> return true",
                footerColor: PALETTE.emerald,
            })
        );

        Object.assign(steps.at(-1), { result: true, computationComplete: true });
        return steps;
    },
};
