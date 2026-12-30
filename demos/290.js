/**
 * Interactive bespoke atelier SVG visualization for LeetCode #290: Word Pattern.
 * Grounded strictly in `0/290. Word Pattern.md`:
 *   - map<char, string> charToWord;
 *   - map<string, char> wordToChar;
 *   - stringstream stream(s); string word; int patternIdx = 0;
 *   - Enforce bijection in both directions as tokens stream in.
 *   - Return patternIdx == pattern.size() at the end.
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderWordPatternSvg(snap) {
    const { pattern, words } = snap;
    const pLen = pattern.length;
    const wLen = words.length;
    const cols = Math.max(pLen, wLen, 1);

    const mapRows = Math.max(4, snap.c2wEntries.length, snap.w2cEntries.length);
    const slotH = 28;
    const slotGap = 6;
    const midH = 60 + mapRows * (slotH + slotGap);
    const midY = 216;
    const retY = midY + midH + 14;
    const totalH = retY + 64 + 20;

    const svg = createAtelierCanvas(920, totalH, `Word Pattern bijection: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "290. Word Pattern",
        subtitle: `|  pattern="${pattern}"  |  Dual-map bijection`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Aligned pattern chars & word tokens
    const topY = 58;
    const topH = 144;
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.8, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STREAM ALIGNMENT"));
    svg.appendChild(svgEl("text", { x: 868, y: topY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, `pattern.size() = ${pLen}   |   words = ${wLen}`));

    const gap = cols <= 6 ? 14 : 8;
    const tileW = Math.min(112, Math.floor((736 - (cols - 1) * gap) / cols));
    const totalW = cols * tileW + (cols - 1) * gap;
    const startX = (920 - totalW) / 2 + 24;
    const pRowY = topY + 40;
    const wRowY = topY + 90;

    svg.appendChild(svgEl("text", { x: startX - 14, y: pRowY + 17, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "pattern"));
    svg.appendChild(svgEl("text", { x: startX - 14, y: wRowY + 17, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "words"));

    for (let i = 0; i < cols; i += 1) {
        const x = startX + i * (tileW + gap);
        const cx = x + tileW / 2;
        const isActive = snap.activeIdx === i;
        const isMatched = snap.matchedIndices.has(i);
        const isConflict = snap.conflictIdx === i;

        // Pattern char tile
        if (i < pLen) {
            let pFill = PALETTE.cardInner;
            let pBorder = PALETTE.borderStrong;
            let pFg = PALETTE.text;
            if (isConflict) { pFill = PALETTE.crimsonBg; pBorder = PALETTE.crimson; pFg = PALETTE.crimsonBright; }
            else if (isActive) { pFill = PALETTE.tealBg; pBorder = PALETTE.teal; pFg = PALETTE.tealBright; }
            else if (isMatched) { pFill = PALETTE.emeraldBg; pBorder = PALETTE.emerald; pFg = PALETTE.emerald; }
            svg.appendChild(svgEl("rect", { x, y: pRowY, width: tileW, height: 34, rx: 8, fill: pFill, stroke: pBorder, "stroke-width": isActive || isConflict ? 2 : 1.3 }));
            svg.appendChild(svgEl("text", { x: cx, y: pRowY + 17, fill: pFg, "font-family": FONT_MONO, "font-size": 15, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, pattern[i]));
        } else {
            svg.appendChild(svgEl("rect", { x, y: pRowY, width: tileW, height: 34, rx: 8, fill: "none", stroke: isConflict ? PALETTE.crimson : PALETTE.border, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
            svg.appendChild(svgEl("text", { x: cx, y: pRowY + 17, fill: isConflict ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, "OOB"));
        }

        // Connector between char and word
        if (isActive || isMatched || isConflict) {
            const cColor = isConflict ? PALETTE.crimson : isActive ? PALETTE.teal : PALETTE.emerald;
            svg.appendChild(svgEl("line", { x1: cx, y1: pRowY + 35, x2: cx, y2: wRowY - 1, stroke: cColor, "stroke-width": isConflict || isActive ? 2.2 : 1.5 }));
        }

        // Word token tile
        if (i < wLen) {
            let wFill = PALETTE.cardInner;
            let wBorder = PALETTE.borderStrong;
            let wFg = PALETTE.text;
            if (isConflict) { wFill = PALETTE.crimsonBg; wBorder = PALETTE.crimson; wFg = PALETTE.crimsonBright; }
            else if (isActive) { wFill = PALETTE.tealBg; wBorder = PALETTE.teal; wFg = PALETTE.tealBright; }
            else if (isMatched) { wFill = PALETTE.emeraldBg; wBorder = PALETTE.emerald; wFg = PALETTE.emerald; }
            svg.appendChild(svgEl("rect", { x, y: wRowY, width: tileW, height: 34, rx: 8, fill: wFill, stroke: wBorder, "stroke-width": isActive || isConflict ? 2 : 1.3 }));
            svg.appendChild(svgEl("text", { x: cx, y: wRowY + 17, fill: wFg, "font-family": FONT_MONO, "font-size": fitFontSize(words[i], tileW - 10, 12.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, words[i]));
        } else {
            svg.appendChild(svgEl("rect", { x, y: wRowY, width: tileW, height: 34, rx: 8, fill: "none", stroke: snap.trailingMismatch ? PALETTE.crimson : PALETTE.border, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
            svg.appendChild(svgEl("text", { x: cx, y: wRowY + 17, fill: snap.trailingMismatch ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, "EOF"));
        }
    }

    // Middle Cards: charToWord and wordToChar
    const drawMapCard = (x, title, entries, highlightKey, conflictKey, emptyMsg) => {
        const w = 414;
        const outline = conflictKey !== null ? PALETTE.crimson : highlightKey !== null ? PALETTE.teal : PALETTE.border;
        drawCard(svg, x, midY, w, midH, outline, conflictKey !== null ? 1.8 : 1.4);
        svg.appendChild(svgEl("text", { x: x + 18, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, title));
        drawPill(svg, x + w - 54, midY + 20, 78, 21, `size = ${entries.length}`, {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10,
        });

        const sy0 = midY + 46;
        for (let i = 0; i < mapRows; i += 1) {
            const sy = sy0 + i * (slotH + slotGap);
            const scy = sy + slotH / 2;
            if (i < entries.length) {
                const { key, val } = entries[i];
                const isBad = conflictKey !== null && key === conflictKey;
                const isHi = highlightKey !== null && key === highlightKey;
                drawCard(svg, x + 18, sy, w - 36, slotH, isBad ? PALETTE.crimson : isHi ? PALETTE.teal : PALETTE.borderStrong, 1.3, isBad ? PALETTE.crimsonBg : isHi ? PALETTE.tealBg : PALETTE.cardInner, 7);
                svg.appendChild(svgEl("text", { x: x + 98, y: scy, fill: isBad ? PALETTE.crimsonBright : isHi ? PALETTE.tealBright : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(String(key), 130, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(key)));
                drawVectorIcon(svg, x + w / 2, scy, "right", isBad ? PALETTE.crimson : PALETTE.textSubtle, 0.78);
                svg.appendChild(svgEl("text", { x: x + w - 98, y: scy, fill: isBad ? PALETTE.crimsonBright : isHi ? PALETTE.tealBright : PALETTE.emerald, "font-family": FONT_MONO, "font-size": fitFontSize(String(val), 130, 12.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(val)));
            } else {
                drawCard(svg, x + 18, sy, w - 36, slotH, PALETTE.border, 1, PALETTE.cardInner, 7);
                svg.appendChild(svgEl("text", { x: x + w / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" }, i === 0 && entries.length === 0 ? emptyMsg : "—"));
            }
        }
    };

    drawMapCard(32, "charToWord", snap.c2wEntries, snap.hiChar, snap.conflictChar, "empty map");
    drawMapCard(474, "wordToChar", snap.w2cEntries, snap.hiWord, snap.conflictWord, "empty map");

    // Bottom Return Card
    const retCy = retY + 32;
    const retOutline = snap.result === true ? PALETTE.emerald : snap.result === false ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 64, retOutline, snap.result !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "wordPattern(pattern, s)"));

    if (snap.result === true) {
        drawPill(svg, 412, retCy, 134, 36, "true", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 17, icon: "check" });
    } else if (snap.result === false) {
        drawPill(svg, 412, retCy, 134, 36, "false", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 17, icon: "cross" });
    } else {
        drawPill(svg, 412, retCy, 128, 34, "checking...", { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 12.5 });
    }

    const rColor = snap.result === true ? PALETTE.emerald : snap.result === false ? PALETTE.crimsonBright : PALETTE.textSubtle;
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: rColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerNote, Math.max(220, 350), 11.2, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerNote));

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
                    host.appendChild(renderWordPatternSvg(snap));
                },
            },
        ],
    };
}

const WORD_POOL = ["dog", "cat", "fish", "bird", "lion", "bear", "wolf", "frog", "deer", "duck"];

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
}

export default {
    id: 290,
    title: "290. Word Pattern — Dual-Map Bijection",
    subtitle:
        "Streams words from `s` and checks both `charToWord` and `wordToChar` simultaneously to enforce a strict 1-to-1 correspondence.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (true)", input: { pattern: "abba", s: "dog cat cat dog" } },
        { name: "Word Mismatch", input: { pattern: "abba", s: "dog cat cat fish" } },
        { name: "Bijection Conflict", input: { pattern: "abba", s: "dog dog dog dog" } },
        { name: "Length Mismatch", input: { pattern: "abc", s: "dog cat" } },
    ],
    fields: [
        { key: "pattern", label: "pattern (lowercase letters)", type: "text", placeholder: "abba" },
        { key: "s", label: "s (space-separated words)", type: "text", placeholder: "dog cat cat dog" },
    ],
    code: [
        "map<char, string> charToWord;",
        "map<string, char> wordToChar;",
        "stringstream stream(s);",
        "string word = \"\";",
        "int patternIdx = 0;",
        "",
        "while (stream >> word) {",
        "    if (patternIdx >= pattern.size()) return false;",
        "    char ch = pattern[patternIdx];",
        "    if (charToWord[ch].empty()) {",
        "        if (wordToChar[word]) return false;",
        "        charToWord[ch] = word;",
        "        wordToChar[word] = ch;",
        "    } else if (charToWord[ch] != word)",
        "        return false;",
        "    ++patternIdx;",
        "}",
        "return patternIdx == pattern.size();",
    ],
    randomInput() {
        const len = randInt(3, 6);
        const alpha = ["a", "b", "c", "d"];
        const usedChars = alpha.slice(0, randInt(2, Math.min(3, len)));
        const patternArr = Array.from({ length: len }, () => usedChars[randInt(0, usedChars.length - 1)]);
        const pool = WORD_POOL.slice().sort(() => Math.random() - 0.5);
        const map = new Map();
        usedChars.forEach((c, idx) => map.set(c, pool[idx]));
        const words = patternArr.map((c) => map.get(c));

        const roll = Math.random();
        if (roll < 0.45) {
            const mode = randInt(0, 2);
            if (mode === 0) {
                words[randInt(0, words.length - 1)] = pool[usedChars.length + 1];
            } else if (mode === 1 && usedChars.length >= 2) {
                const target = words[0];
                words.fill(target);
            } else {
                words.pop();
            }
        }
        return { pattern: patternArr.join(""), s: words.join(" ") };
    },
    trace(input) {
        const pattern = String(input?.pattern ?? "").trim();
        const sRaw = String(input?.s ?? "").trim();
        if (!pattern) throw new Error("pattern cannot be empty.");
        if (pattern.length > 10) throw new Error("Please keep pattern length at most 10.");
        const words = sRaw ? sRaw.split(/\s+/).filter(Boolean) : [];
        if (words.length > 10) throw new Error("Please enter at most 10 words in s.");

        const c2w = new Map();
        const w2c = new Map();
        const matchedIndices = new Set();
        const snapC2W = () => [...c2w.entries()].map(([key, val]) => ({ key, val }));
        const snapW2C = () => [...w2c.entries()].map(([key, val]) => ({ key, val }));
        const steps = [];

        steps.push(
            makeStep(
                "Initialize bijection maps",
                `Created empty \`charToWord\` and \`wordToChar\`. Set \`patternIdx = 0\`.`,
                {
                    pattern, words,
                    badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                    activeIdx: null, matchedIndices: new Set(), conflictIdx: null, trailingMismatch: false,
                    c2wEntries: [], w2cEntries: [], hiChar: null, hiWord: null, conflictChar: null, conflictWord: null,
                    result: null, footerNote: "O(L log K) time  |  O(L) space",
                }
            )
        );

        let patternIdx = 0;
        for (let i = 0; i < words.length; i += 1) {
            const word = words[i];
            if (patternIdx >= pattern.length) {
                steps.push(
                    makeStep(
                        "Extra word in s: return false",
                        `Read word \`"${word}"\`, but \`patternIdx (${patternIdx}) >= pattern.size() (${pattern.length})\`.`,
                        {
                            pattern, words,
                            badgeText: "LENGTH MISMATCH", badgeTone: "crimson", badgeIcon: "cross",
                            activeIdx: null, matchedIndices: new Set(matchedIndices), conflictIdx: i, trailingMismatch: false,
                            c2wEntries: snapC2W(), w2cEntries: snapW2C(), hiChar: null, hiWord: null, conflictChar: null, conflictWord: null,
                            result: false, footerNote: `patternIdx (${patternIdx}) >= pattern.size() (${pattern.length})`,
                        }
                    )
                );
                Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                return steps;
            }

            const ch = pattern[patternIdx];
            if (!c2w.has(ch)) {
                if (w2c.has(word)) {
                    const prevCh = w2c.get(word);
                    steps.push(
                        makeStep(
                            `Conflict: "${word}" already mapped to '${prevCh}'`,
                            `Cannot bind \`'${ch}' -> "${word}"\` because \`wordToChar["${word}"] = '${prevCh}'\`. Return \`false\`.`,
                            {
                                pattern, words,
                                badgeText: "CONFLICT", badgeTone: "crimson", badgeIcon: "cross",
                                activeIdx: patternIdx, matchedIndices: new Set(matchedIndices), conflictIdx: patternIdx, trailingMismatch: false,
                                c2wEntries: snapC2W(), w2cEntries: snapW2C(), hiChar: null, hiWord: null, conflictChar: null, conflictWord: word,
                                result: false, footerNote: `wordToChar["${word}"] == '${prevCh}' != '${ch}'`,
                            }
                        )
                    );
                    Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                    return steps;
                }
                c2w.set(ch, word);
                w2c.set(word, ch);
                matchedIndices.add(patternIdx);
                steps.push(
                    makeStep(
                        `Bind '${ch}' <-> "${word}"`,
                        `Both sides are unseen; inserted \`charToWord['${ch}'] = "${word}"\` and \`wordToChar["${word}"] = '${ch}'\`.`,
                        {
                            pattern, words,
                            badgeText: "BIND", badgeTone: "teal", badgeIcon: "right",
                            activeIdx: patternIdx, matchedIndices: new Set(matchedIndices), conflictIdx: null, trailingMismatch: false,
                            c2wEntries: snapC2W(), w2cEntries: snapW2C(), hiChar: ch, hiWord: word, conflictChar: null, conflictWord: null,
                            result: null, footerNote: `patternIdx = ${patternIdx} -> ${patternIdx + 1}`,
                        }
                    )
                );
            } else {
                const expected = c2w.get(ch);
                if (expected !== word) {
                    steps.push(
                        makeStep(
                            `Mismatch: '${ch}' expects "${expected}", got "${word}"`,
                            `\`charToWord['${ch}']\` is \`"${expected}"\` != \`"${word}"\`. Return \`false\`.`,
                            {
                                pattern, words,
                                badgeText: "MISMATCH", badgeTone: "crimson", badgeIcon: "cross",
                                activeIdx: patternIdx, matchedIndices: new Set(matchedIndices), conflictIdx: patternIdx, trailingMismatch: false,
                                c2wEntries: snapC2W(), w2cEntries: snapW2C(), hiChar: null, hiWord: null, conflictChar: ch, conflictWord: null,
                                result: false, footerNote: `charToWord['${ch}'] = "${expected}" != "${word}"`,
                            }
                        )
                    );
                    Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                    return steps;
                }
                matchedIndices.add(patternIdx);
                steps.push(
                    makeStep(
                        `Verify '${ch}' == "${word}"`,
                        `Existing mapping \`charToWord['${ch}'] == "${word}"\` matches token ${patternIdx}.`,
                        {
                            pattern, words,
                            badgeText: "MATCH", badgeTone: "emerald", badgeIcon: "check",
                            activeIdx: patternIdx, matchedIndices: new Set(matchedIndices), conflictIdx: null, trailingMismatch: false,
                            c2wEntries: snapC2W(), w2cEntries: snapW2C(), hiChar: ch, hiWord: word, conflictChar: null, conflictWord: null,
                            result: null, footerNote: `patternIdx = ${patternIdx} -> ${patternIdx + 1}`,
                        }
                    )
                );
            }
            patternIdx += 1;
        }

        const ok = patternIdx === pattern.length;
        steps.push(
            makeStep(
                ok ? "Valid bijection: return true" : "Unmatched pattern characters: return false",
                ok
                    ? `All ${pattern.length} characters and ${words.length} words form a valid bijection.`
                    : `Stream ended with \`patternIdx = ${patternIdx}\` != \`pattern.size() = ${pattern.length}\`.`,
                {
                    pattern, words,
                    badgeText: ok ? "COMPLETE" : "TOO SHORT",
                    badgeTone: ok ? "emerald" : "crimson",
                    badgeIcon: ok ? "check" : "cross",
                    activeIdx: null, matchedIndices: new Set(matchedIndices), conflictIdx: null, trailingMismatch: !ok,
                    c2wEntries: snapC2W(), w2cEntries: snapW2C(), hiChar: null, hiWord: null, conflictChar: null, conflictWord: null,
                    result: ok,
                    footerNote: ok ? `patternIdx == ${pattern.length} (bijection holds)` : `patternIdx (${patternIdx}) != pattern.size() (${pattern.length})`,
                }
            )
        );
        Object.assign(steps[steps.length - 1], { result: ok, computationComplete: true });
        return steps;
    },
};
