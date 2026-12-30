/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #139: Word Break.
 * Grounded strictly in `0/139. Word Break.md`:
 *   - startsWith(str, word): character-by-character prefix comparison.
 *   - canSegment(remaining, wordDict, memo): top-down suffix recursion with map<string, bool> memo.
 *   - Returns true on first complete segmentation; caches every resolved suffix in memo.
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
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function renderWordBreakSvg(snap) {
    const { s, wordDict } = snap;
    const n = s.length;
    const W = 920;

    // Determine memo window (up to 7 visible entries)
    const MAX_MEMO = 7;
    const memoEntries = snap.memoEntries;
    let memoRows = [];
    if (memoEntries.length <= MAX_MEMO) {
        memoRows = memoEntries.map((e) => ({ kind: "entry", ...e }));
    } else {
        const focusIdx = snap.focusMemoKey ? memoEntries.findIndex((e) => e.key === snap.focusMemoKey) : memoEntries.length - 1;
        const start = Math.max(0, Math.min(memoEntries.length - (MAX_MEMO - 1), (focusIdx === -1 ? memoEntries.length - 1 : focusIdx) - 2));
        const end = Math.min(memoEntries.length, start + (MAX_MEMO - 1));
        if (start > 0) memoRows.push({ kind: "ellipsis", text: `... ${start} earlier ...` });
        for (let i = start; i < end; i += 1) memoRows.push({ kind: "entry", ...memoEntries[i] });
        if (end < memoEntries.length) memoRows.push({ kind: "ellipsis", text: `... ${memoEntries.length - end} later ...` });
    }
    const visibleSlots = Math.max(5, memoRows.length);
    const slotH = 26;
    const slotGap = 5;
    const memoBodyH = visibleSlots * (slotH + slotGap) + 46;

    const topY = 58;
    const topH = 136;
    const midY = topY + topH + 12;
    const midH = Math.max(216, memoBodyH + 16);
    const retY = midY + midH + 12;
    const totalH = retY + 62 + 20;

    const svg = createAtelierCanvas(W, totalH, `Word Break: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "139. Word Break",
        subtitle: "|  Top-down suffix recursion + memo map",
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Top Card: Character tiles of s
    drawCard(svg, 32, topY, 856, topH);
    svg.appendChild(svgEl("text", { x: 52, y: topY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "s"));
    svg.appendChild(svgEl("text", { x: 70, y: topY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, `= "${s}"   (length ${n})`));

    const remLabel = snap.remaining !== null ? `remaining = "${snap.remaining}"` : "complete";
    const remW = Math.max(120, Math.min(280, estTextWidth(remLabel, 11, true) + 24));
    drawPill(svg, 868 - remW / 2, topY + 20, remW, 22, remLabel, {
        fill: snap.resultState === true ? PALETTE.emeraldBg : snap.resultState === false ? PALETTE.crimsonBg : PALETTE.brassBg,
        border: snap.resultState === true ? PALETTE.emerald : snap.resultState === false ? PALETTE.crimson : PALETTE.brass,
        fg: snap.resultState === true ? PALETTE.emerald : snap.resultState === false ? PALETTE.crimsonBright : PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 10.5,
        fontWeight: 700,
    });

    const gap = n <= 12 ? 7 : 4;
    const tileW = Math.min(52, Math.floor((808 - (n - 1) * gap) / Math.max(1, n)));
    const tileH = 44;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (W - totalW) / 2;
    const tileY = topY + 52;

    const remStart = snap.remStart ?? 0;
    const matchLen = snap.matchLen ?? 0;
    const matchStatus = snap.matchStatus; // "idle" | "hit" | "miss" | "solved"

    // Word boundary dividers for committed stack segments
    const splitPoints = new Set();
    let cursor = 0;
    for (const seg of snap.chosenWords || []) {
        cursor += seg.length;
        if (cursor < n) splitPoints.add(cursor);
    }

    for (let i = 0; i < n; i += 1) {
        const tx = startX + i * (tileW + gap);
        const isConsumed = i < remStart;
        const isCandidate = i >= remStart && i < remStart + matchLen;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (matchStatus === "solved") {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.8;
        } else if (isConsumed) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.textMuted;
        } else if (isCandidate) {
            if (matchStatus === "hit") {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 2.0;
            } else if (matchStatus === "miss") {
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 2.0;
            } else {
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 1.9;
            }
        }

        drawCard(svg, tx, tileY, tileW, tileH, border, bw, fill, 8);
        svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: tileY + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(s[i], tileW - 8, 17, 10, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, s[i]));
        svg.appendChild(svgEl("text", { x: tx + tileW / 2, y: tileY + tileH + 12, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9, "text-anchor": "middle", "dominant-baseline": "central" }, String(i)));

        if (splitPoints.has(i + 1)) {
            const dx = tx + tileW + gap / 2;
            svg.appendChild(svgEl("line", { x1: dx, y1: tileY - 5, x2: dx, y2: tileY + tileH + 5, stroke: PALETTE.teal, "stroke-width": 2, "stroke-dasharray": "3 2" }));
        }
    }

    // Active suffix bracket under tiles
    if (snap.remaining !== null && remStart < n) {
        const bx0 = startX + remStart * (tileW + gap);
        const bx1 = startX + (n - 1) * (tileW + gap) + tileW;
        const by = tileY + tileH + 26;
        svg.appendChild(svgEl("path", { d: `M ${bx0} ${by - 5} L ${bx0} ${by} L ${bx1} ${by} L ${bx1} ${by - 5}`, fill: "none", stroke: PALETTE.brass, "stroke-width": 1.6 }));
        svg.appendChild(svgEl("text", { x: (bx0 + bx1) / 2, y: by + 11, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `remaining [${remStart}..${n - 1}]`));
    } else if (matchStatus === "solved" && snap.chosenWords.length > 0) {
        const joined = snap.chosenWords.join(" + ");
        svg.appendChild(svgEl("text", { x: W / 2, y: tileY + tileH + 31, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": fitFontSize(joined, 780, 11.5, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, joined));
    }

    // 2. Middle Left Card: wordDict & Call Stack
    const leftW = 412;
    drawCard(svg, 32, midY, leftW, midH);
    svg.appendChild(svgEl("text", { x: 50, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "WORD DICT  (startsWith CHECK)"));

    // Word chips wrapping dynamically
    let cx = 50;
    let cy = midY + 46;
    const chipMaxX = 32 + leftW - 18;
    const chipH = 24;
    for (let i = 0; i < wordDict.length; i += 1) {
        const w = wordDict[i];
        const cw = Math.max(46, estTextWidth(w, 11, true) + 22);
        if (cx + cw > chipMaxX && cx > 50) {
            cx = 50;
            cy += chipH + 7;
        }
        if (cy > midY + 104) break;
        const isActiveWord = snap.activeWord === w;
        const tone = isActiveWord
            ? snap.matchStatus === "hit" ? TONES.emerald : snap.matchStatus === "miss" ? TONES.crimson : TONES.brass
            : TONES.neutral;
        drawPill(svg, cx + cw / 2, cy, cw, chipH, w, {
            fill: tone.fill,
            border: tone.border,
            fg: tone.fg,
            fontFamily: FONT_MONO,
            fontSize: 10.5,
            fontWeight: 700,
        });
        cx += cw + 7;
    }

    // Divider inside left card
    const stackTopY = Math.max(midY + 114, cy + 22);
    svg.appendChild(svgEl("line", { x1: 50, y1: stackTopY - 8, x2: 32 + leftW - 18, y2: stackTopY - 8, stroke: PALETTE.border, "stroke-width": 1 }));
    svg.appendChild(svgEl("text", { x: 50, y: stackTopY + 6, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, `CALL STACK  (depth = ${snap.callStack.length})`));

    const stackPreview = snap.callStack.slice(-3);
    stackPreview.forEach((frame, idx) => {
        const fy = stackTopY + 24 + idx * 24;
        if (fy + 16 > midY + midH - 8) return;
        const isTop = idx === stackPreview.length - 1;
        drawCard(svg, 50, fy, leftW - 36, 20, isTop ? PALETTE.brass : PALETTE.border, 1.1, isTop ? PALETTE.brassBg : PALETTE.cardInner, 5);
        const label = `canSegment("${frame}")`;
        svg.appendChild(svgEl("text", { x: 58, y: fy + 10, fill: isTop ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(label, leftW - 56, 10.2, 8.2, true), "dominant-baseline": "central" }, label));
    });

    // 3. Middle Right Card: memo map<string, bool>
    const rightX = 476;
    const rightW = 412;
    drawCard(svg, rightX, midY, rightW, midH, snap.memoTone === "hit" ? PALETTE.teal : snap.memoTone === "store" ? PALETTE.brass : PALETTE.border, snap.memoTone ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: rightX + 18, y: midY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "memo"));
    svg.appendChild(svgEl("text", { x: rightX + 66, y: midY + 19, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.2, "dominant-baseline": "central" }, "(suffix -> bool)"));
    drawPill(svg, rightX + rightW - 56, midY + 19, 82, 20, `size = ${memoEntries.length}`, { fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10 });

    const mSlotX = rightX + 16;
    const mSlotW = rightW - 32;
    let beamTargetY = null;

    for (let i = 0; i < visibleSlots; i += 1) {
        const sy = midY + 42 + i * (slotH + slotGap);
        const scy = sy + slotH / 2;
        if (i < memoRows.length) {
            const row = memoRows[i];
            if (row.kind === "ellipsis") {
                svg.appendChild(svgEl("rect", { x: mSlotX, y: sy, width: mSlotW, height: slotH, rx: 6, fill: PALETTE.cardInner, stroke: PALETTE.border, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: mSlotX + mSlotW / 2, y: scy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, row.text));
                continue;
            }
            const isFocus = snap.focusMemoKey === row.key;
            if (isFocus) beamTargetY = scy;
            const tone = row.val ? TONES.emerald : TONES.crimson;
            drawCard(svg, mSlotX, sy, mSlotW, slotH, isFocus ? tone.border : PALETTE.borderStrong, isFocus ? 1.8 : 1.1, isFocus ? tone.fill : PALETTE.cardInner, 6);
            const keyDisp = row.key === "" ? '""' : `"${row.key}"`;
            svg.appendChild(svgEl("text", { x: mSlotX + 10, y: scy, fill: isFocus ? tone.fg : PALETTE.text, "font-family": FONT_MONO, "font-size": fitFontSize(keyDisp, 210, 11, 8.8, true), "font-weight": isFocus ? 700 : 500, "dominant-baseline": "central" }, keyDisp));
            drawVectorIcon(svg, rightX + rightW - 122, scy, "right", PALETTE.textSubtle, 0.72);
            drawPill(svg, rightX + rightW - 62, scy, 76, 18, row.val ? "true" : "false", {
                fill: tone.fill,
                border: tone.border,
                fg: tone.fg,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
                icon: row.val ? "check" : "cross",
                iconScale: 0.7,
            });
        } else {
            drawCard(svg, mSlotX, sy, mSlotW, slotH, PALETTE.border, 1, PALETTE.cardInner, 6);
            svg.appendChild(svgEl("text", { x: mSlotX + mSlotW / 2, y: scy, fill: PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, i === 0 && memoEntries.length === 0 ? "empty map" : "--"));
        }
    }

    // Beam connecting active call stack frame to memo entry
    if (snap.memoTone && beamTargetY !== null) {
        const p0 = [32 + leftW, stackTopY + 34];
        const p2 = [mSlotX - 3, beamTargetY];
        const p1 = [460, (p0[1] + p2[1]) / 2];
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        const color = snap.memoTone === "hit" ? PALETTE.tealBright : PALETTE.brassBright;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.2, "stroke-dasharray": snap.memoTone === "hit" ? null : "5 3" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, color, 8, 4.3);
    }

    // 4. Bottom Return Card
    const retCy = retY + 31;
    const retOutline = snap.resultState === true ? PALETTE.emerald : snap.resultState === false ? PALETTE.crimson : PALETTE.border;
    drawCard(svg, 32, retY, 856, 62, retOutline, snap.resultState !== null ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(`wordBreak("${s}", wordDict)`, 260, 11.5, 9, true), "dominant-baseline": "central" }, `wordBreak("${s}", wordDict)`));

    const pillText = snap.resultState === true ? "true" : snap.resultState === false ? "false" : "pending";
    const rTone = snap.resultState === true ? TONES.emerald : snap.resultState === false ? TONES.crimson : TONES.neutral;
    drawPill(svg, 466, retCy, 128, 32, pillText, {
        fill: rTone.fill,
        border: rTone.border,
        fg: rTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 13.5,
        fontWeight: 700,
        icon: snap.resultState === true ? "check" : snap.resultState === false ? "cross" : null,
        iconScale: 0.86,
    });

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.footerNote, 310, 10.8, 8.5, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.footerNote));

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
                    host.appendChild(renderWordBreakSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 139,
    title: "139. Word Break — Top-Down Memoization",
    subtitle:
        "Recursively matches dictionary prefixes with `startsWith(remaining, word)` and caches resolved suffixes in `memo` (`map<string, bool>`).",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { s: "leetcode", wordDict: ["leet", "code"] } },
        { name: "Example 2", input: { s: "applepenapple", wordDict: ["apple", "pen"] } },
        { name: "Example 3 (False)", input: { s: "catsandog", wordDict: ["cats", "dog", "sand", "and", "cat"] } },
        { name: "Memo Pruning", input: { s: "aaaaab", wordDict: ["a", "aa", "aaa"] } },
    ],
    fields: [
        {
            key: "s",
            label: "s (target string)",
            type: "text",
            placeholder: "leetcode",
        },
        {
            key: "wordDict",
            label: "wordDict (comma-separated words)",
            type: "array",
            placeholder: "leet, code",
        },
    ],
    code: [
        "bool startsWith(string& str, string& word) {",
        "    if (str.size() < word.size()) return false;",
        "    for (int i = 0; i < word.size(); ++i)",
        "        if (str[i] != word[i]) return false;",
        "    return true;",
        "}",
        "bool canSegment(string remaining, vector<string>& wordDict, map<string, bool>& memo) {",
        "    if (memo.find(remaining) != memo.end())",
        "        return memo[remaining];",
        "    for (string& word : wordDict) {",
        "        if (startsWith(remaining, word)) {",
        "            if (remaining.size() == word.size() ||",
        "                canSegment(remaining.substr(word.size()), wordDict, memo)) {",
        "                memo[remaining] = true;",
        "                return true;",
        "            }",
        "        }",
        "    }",
        "    memo[remaining] = false;",
        "    return false;",
        "}",
        "bool wordBreak(string s, vector<string>& wordDict) {",
        "    map<string, bool> memo;",
        "    return canSegment(s, wordDict, memo);",
        "}",
    ],
    randomInput() {
        const vocab = ["ab", "ba", "a", "b", "abc", "ca", "bc", "cat", "dog", "and"];
        const k = 3 + Math.floor(Math.random() * 2);
        const picked = [];
        while (picked.length < k) {
            const w = vocab[Math.floor(Math.random() * vocab.length)];
            if (!picked.includes(w)) picked.push(w);
        }
        let s = "";
        const pieces = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < pieces; i += 1) {
            s += picked[Math.floor(Math.random() * picked.length)];
        }
        if (Math.random() < 0.35) s += "x";
        if (s.length > 14) s = s.slice(0, 14);
        return { s, wordDict: picked };
    },
    trace(input) {
        const s = String(input?.s ?? "").trim();
        const rawDict = Array.isArray(input?.wordDict) ? input.wordDict : [];
        const wordDict = rawDict.map((w) => String(w).trim()).filter((w) => w.length > 0);

        if (!s || s.length > 18) {
            throw new Error("s must be a non-empty string of length at most 18.");
        }
        if (wordDict.length === 0 || wordDict.length > 10) {
            throw new Error("wordDict must contain between 1 and 10 non-empty words.");
        }

        const MAX_STEPS = 175;
        const steps = [];
        const memo = new Map();
        const callStack = [];
        const chosenWords = [];
        let solutionWords = [];
        let truncated = false;
        let computationComplete = true;

        const snapMemo = () => [...memo.entries()].map(([key, val]) => ({ key, val }));
        const pushStep = (title, note, snap) => {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return;
            }
            steps.push(makeStep(title, note, snap));
        };

        pushStep(
            `Start wordBreak("${s}", wordDict)`,
            `Initialize empty \`memo\` and call \`canSegment("${s}")\`.`,
            {
                s, wordDict,
                badgeText: "READY", badgeTone: "neutral", badgeIcon: null,
                remaining: s, remStart: 0, matchLen: 0, matchStatus: "idle",
                activeWord: null, chosenWords: [], callStack: [s],
                memoEntries: [], focusMemoKey: null, memoTone: null,
                resultState: null, footerNote: `dict size = ${wordDict.length}`,
            }
        );

        const startsWith = (str, word) => str.startsWith(word);

        function canSegment(remaining, remStart) {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                computationComplete = false;
                return false;
            }

            callStack.push(remaining);

            if (memo.has(remaining)) {
                const cached = memo.get(remaining);
                pushStep(
                    `Memo HIT: "${remaining}" -> ${cached}`,
                    `Found \`"${remaining}"\` in \`memo\`; returning cached \`${cached}\` without re-scanning \`wordDict\`.`,
                    {
                        s, wordDict,
                        badgeText: "MEMO HIT", badgeTone: "teal", badgeIcon: "check",
                        remaining, remStart, matchLen: 0, matchStatus: "idle",
                        activeWord: null, chosenWords: [...chosenWords], callStack: [...callStack],
                        memoEntries: snapMemo(), focusMemoKey: remaining, memoTone: "hit",
                        resultState: null, footerNote: `memo["${remaining}"] == ${cached}`,
                    }
                );
                callStack.pop();
                return cached;
            }

            for (const word of wordDict) {
                if (steps.length >= MAX_STEPS) {
                    truncated = true;
                    computationComplete = false;
                    break;
                }
                if (startsWith(remaining, word)) {
                    pushStep(
                        `Match prefix "${word}" on "${remaining}"`,
                        `\`startsWith("${remaining}", "${word}")\` is true.`,
                        {
                            s, wordDict,
                            badgeText: "PREFIX MATCH", badgeTone: "brass", badgeIcon: "right",
                            remaining, remStart, matchLen: word.length, matchStatus: "hit",
                            activeWord: word, chosenWords: [...chosenWords], callStack: [...callStack],
                            memoEntries: snapMemo(), focusMemoKey: null, memoTone: null,
                            resultState: null, footerNote: remaining.length === word.length ? "consumes full suffix!" : `recurse on "${remaining.slice(word.length)}"`,
                        }
                    );

                    chosenWords.push(word);
                    const solved = remaining.length === word.length || canSegment(remaining.slice(word.length), remStart + word.length);
                    if (solved) {
                        if (solutionWords.length === 0) solutionWords = [...chosenWords];
                        memo.set(remaining, true);
                        pushStep(
                            `Store memo["${remaining}"] = true`,
                            `Valid segmentation found starting with \`"${word}"\`. Caching \`true\`.`,
                            {
                                s, wordDict,
                                badgeText: "CACHE TRUE", badgeTone: "emerald", badgeIcon: "check",
                                remaining, remStart, matchLen: word.length, matchStatus: "hit",
                                activeWord: word, chosenWords: [...chosenWords], callStack: [...callStack],
                                memoEntries: snapMemo(), focusMemoKey: remaining, memoTone: "store",
                                resultState: null, footerNote: `memo["${remaining}"] = true`,
                            }
                        );
                        chosenWords.pop();
                        callStack.pop();
                        return true;
                    }
                    chosenWords.pop();
                }
            }

            memo.set(remaining, false);
            pushStep(
                `Store memo["${remaining}"] = false`,
                `No word in \`wordDict\` leads to a valid segmentation of \`"${remaining}"\`.`,
                {
                    s, wordDict,
                    badgeText: "CACHE FALSE", badgeTone: "crimson", badgeIcon: "cross",
                    remaining, remStart, matchLen: Math.min(remaining.length, 1), matchStatus: "miss",
                    activeWord: null, chosenWords: [...chosenWords], callStack: [...callStack],
                    memoEntries: snapMemo(), focusMemoKey: remaining, memoTone: "store",
                    resultState: null, footerNote: `memo["${remaining}"] = false`,
                }
            );
            callStack.pop();
            return false;
        }

        const ans = canSegment(s, 0);

        steps.push(
            makeStep(
                `Return ${ans}`,
                ans
                    ? `String \`"${s}"\` segments cleanly as: ${solutionWords.map((w) => `\`"${w}"\``).join(" + ")}.`
                    : `No valid segmentation exists for \`"${s}"\`${truncated ? " (trace capped at step budget)" : ""}.`,
                {
                    s, wordDict,
                    badgeText: ans ? "SEGMENTABLE" : "UNSEGMENTABLE",
                    badgeTone: ans ? "emerald" : "crimson",
                    badgeIcon: ans ? "check" : "cross",
                    remaining: null, remStart: 0, matchLen: 0, matchStatus: ans ? "solved" : "idle",
                    activeWord: null, chosenWords: ans ? solutionWords : [], callStack: [],
                    memoEntries: snapMemo(), focusMemoKey: s, memoTone: null,
                    resultState: ans,
                    footerNote: `${memo.size} memoized suffix${memo.size === 1 ? "" : "es"}`,
                }
            )
        );

        Object.assign(steps.at(-1), { result: ans, computationComplete, playbackTruncated: truncated });
        return steps;
    },
};
