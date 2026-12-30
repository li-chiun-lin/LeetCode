/**
 * Interactive atelier SVG visualization for LeetCode #387: First Unique Character in a String.
 * Grounded strictly in `0/387. First Unique Character in a String.md`:
 *   - vector<int> counts(26);
 *   - Pass 1: for (char c : s) ++counts[c - 'a'];
 *   - Pass 2: for (int i = 0; i < s.size(); ++i) if (counts[s[i] - 'a'] == 1) return i;
 *   - return -1;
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
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function renderFirstUniqSvg(snap) {
    const { s, pass, activeIdx, activeChar, counts, foundIdx, badgeText, badgeTone, badgeIcon, done } = snap;
    const n = s.length;
    const twoRows = n > 18;
    const perRow = twoRows ? Math.ceil(n / 2) : n;
    const gap = twoRows ? 5 : n <= 10 ? 10 : 6;
    const cellW = Math.min(48, Math.floor((808 - (perRow - 1) * gap) / Math.max(1, perRow)));
    const cellH = twoRows ? 36 : 42;
    const rowGap = 28;
    const dyStr = twoRows ? cellH + rowGap : 0;

    const strCardY = 58;
    const strCardH = 118 + dyStr;
    const bucketCardY = strCardY + strCardH + 14;
    const bucketCardH = 166;
    const retCardY = bucketCardY + bucketCardH + 12;
    const totalH = retCardY + 66 + 22;

    const svg = createAtelierCanvas(920, totalH, `First Unique Character state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "387. First Unique Character",
        subtitle: `|  n = ${n}  |  Two-pass frequency array`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. String s tape card
    drawCard(svg, 32, strCardY, 856, strCardH);
    svg.appendChild(svgEl("text", { x: 52, y: strCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14.5, "font-weight": 700, "dominant-baseline": "central" }, "s"));
    svg.appendChild(svgEl("text", { x: 74, y: strCardY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 12, "dominant-baseline": "central" }, `(length = ${n})`));
    drawPill(svg, 800, strCardY + 19, 136, 22, pass === 1 ? "PASS 1: COUNT" : pass === 2 ? "PASS 2: SCAN" : "FINISHED", {
        fill: pass === 1 ? PALETTE.brassBg : pass === 2 ? PALETTE.indigoBg : foundIdx >= 0 ? PALETTE.emeraldBg : PALETTE.crimsonBg,
        border: pass === 1 ? PALETTE.brass : pass === 2 ? PALETTE.indigo : foundIdx >= 0 ? PALETTE.emerald : PALETTE.crimson,
        fg: pass === 1 ? PALETTE.brassBright : pass === 2 ? PALETTE.indigo : foundIdx >= 0 ? PALETTE.emerald : PALETTE.crimsonBright,
        fontFamily: FONT_UI,
        fontSize: 10,
    });

    const coords = [];
    for (let idx = 0; idx < n; idx += 1) {
        const r = twoRows ? Math.floor(idx / perRow) : 0;
        const c = twoRows ? idx % perRow : idx;
        const rowLen = twoRows ? Math.min(perRow, n - r * perRow) : n;
        const rowW = rowLen * cellW + (rowLen - 1) * gap;
        const x = (920 - rowW) / 2 + c * (cellW + gap);
        const y = strCardY + 48 + r * (cellH + rowGap);
        coords.push({ x, y, cx: x + cellW / 2, cy: y + cellH / 2, row: r });
    }

    const activeToneObj = TONES[badgeTone] || TONES.brass;
    for (let idx = 0; idx < n; idx += 1) {
        const ch = s[idx];
        const pt = coords[idx];
        const isFound = foundIdx === idx;
        const isActive = activeIdx === idx;
        const isSeenPass1 = pass === 1 && activeIdx !== null && idx < activeIdx;
        const isDupPass2 = pass === 2 && activeIdx !== null && idx < activeIdx && counts[ch.charCodeAt(0) - 97] > 1;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.2;

        if (isFound) {
            svg.appendChild(svgEl("rect", { x: pt.x - 3.5, y: pt.y - 3.5, width: cellW + 7, height: cellH + 7, rx: 10, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (isActive) {
            svg.appendChild(svgEl("rect", { x: pt.x - 3, y: pt.y - 3, width: cellW + 6, height: cellH + 6, rx: 9, fill: "none", stroke: activeToneObj.glow, "stroke-width": 3 }));
            fill = activeToneObj.fill;
            border = activeToneObj.border;
            fg = activeToneObj.fg;
            bw = 2.0;
        } else if (isDupPass2) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
        } else if (isSeenPass1) {
            fill = PALETTE.indigoBg;
            border = PALETTE.borderStrong;
            fg = PALETTE.textMuted;
        } else if (done && foundIdx === -1) {
            border = PALETTE.border;
            fg = PALETTE.textSubtle;
        }

        drawCard(svg, pt.x, pt.y, cellW, cellH, border, bw, fill, 7);
        svg.appendChild(svgEl("text", { x: pt.cx, y: pt.cy, fill: fg, "font-family": FONT_MONO, "font-size": twoRows ? 15 : 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ch));
        svg.appendChild(svgEl("text", { x: pt.cx, y: pt.y + cellH + 11, fill: isFound ? PALETTE.emerald : isActive ? activeToneObj.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, String(idx)));

        if (isActive && !isFound) {
            drawPill(svg, pt.cx, pt.y - 16, Math.max(40, cellW), 16, `i=${idx}`, {
                fill: activeToneObj.fill, border: activeToneObj.border, fg: activeToneObj.fg, fontFamily: FONT_MONO, fontSize: 9.2,
            });
        }
    }

    // 2. Frequency Buckets counts[26]
    drawCard(svg, 32, bucketCardY, 856, bucketCardH, foundIdx >= 0 ? PALETTE.emerald : PALETTE.border, foundIdx >= 0 ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: bucketCardY + 19, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "counts[26]"));
    svg.appendChild(svgEl("text", { x: 146, y: bucketCardY + 19, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "a = 0 .. z = 25"));

    const maxCount = Math.max(1, ...counts);
    const barAreaW = 816;
    const pitch = barAreaW / 26;
    const barW = Math.floor(pitch - 5);
    const barBaseY = bucketCardY + 132;
    const maxBarH = 74;
    const startBX = 52;
    let activeBucketPos = null;

    for (let k = 0; k < 26; k += 1) {
        const ch = String.fromCharCode(97 + k);
        const cnt = counts[k];
        const bx = startBX + k * pitch + (pitch - barW) / 2;
        const bcx = bx + barW / 2;
        const isActiveB = activeChar === ch;
        const isFoundB = foundIdx >= 0 && s[foundIdx] === ch;

        if (isActiveB) activeBucketPos = [bcx, barBaseY - maxBarH - 8];

        // Track background
        drawCard(svg, bx, barBaseY - maxBarH, barW, maxBarH, isFoundB ? PALETTE.emerald : isActiveB ? activeToneObj.border : PALETTE.border, isActiveB || isFoundB ? 1.6 : 1, PALETTE.cardInner, 4);

        if (cnt > 0) {
            const h = Math.max(14, Math.round((cnt / maxCount) * (maxBarH - 4)));
            const fill = isFoundB ? PALETTE.emerald : isActiveB ? activeToneObj.border : cnt === 1 ? PALETTE.teal : PALETTE.indigo;
            svg.appendChild(svgEl("rect", { x: bx + 2, y: barBaseY - h, width: barW - 4, height: h - 2, rx: 3, fill, "fill-opacity": isActiveB || isFoundB ? "0.92" : "0.62" }));
        }

        // Count text
        svg.appendChild(
            svgEl("text", { x: bcx, y: barBaseY - maxBarH - 12, fill: isFoundB ? PALETTE.emerald : isActiveB ? activeToneObj.fg : cnt > 0 ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": cnt > 0 ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, cnt > 0 ? String(cnt) : "0")
        );

        // Letter label
        svg.appendChild(
            svgEl("text", { x: bcx, y: barBaseY + 15, fill: isFoundB ? PALETTE.emerald : isActiveB ? activeToneObj.fg : cnt > 0 ? PALETTE.textMuted : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "font-weight": isActiveB || isFoundB ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, ch)
        );
    }

    // 3. Top-layer connecting beam from s[activeIdx] to counts[activeChar]
    if (activeIdx !== null && activeBucketPos !== null) {
        const pt = coords[activeIdx];
        const p0 = [pt.cx, pt.y + cellH + 2];
        const p2 = activeBucketPos;
        const p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
        const beamColor = foundIdx >= 0 ? PALETTE.emerald : pass === 2 && counts[activeChar.charCodeAt(0) - 97] > 1 ? PALETTE.crimson : PALETTE.brass;
        const d = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
        svg.appendChild(svgEl("path", { d, fill: "none", stroke: beamColor, "stroke-width": 2.2, "stroke-dasharray": pass === 2 && foundIdx === -1 ? "5 4" : null, "stroke-linecap": "round" }));
        drawArrowhead(svg, quadBezierPoint(p0, p1, p2, 0.85), p2, beamColor, 8, 4.5);
    }

    // 4. Bottom Return Card
    const retCy = retCardY + 33;
    drawCard(svg, 32, retCardY, 856, 66, foundIdx >= 0 ? PALETTE.emerald : done ? PALETTE.crimson : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    const callTxt = `firstUniqChar("${s}")`;
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(callTxt, 250, 12, 9, true), "dominant-baseline": "central" }, callTxt));

    if (foundIdx >= 0) {
        drawPill(svg, 460, retCy, 174, 36, `${foundIdx}  ('${s[foundIdx]}')`, {
            fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 16, icon: "check", strokeWidth: 1.6,
        });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.emerald, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, `counts['${s[foundIdx]}' - 'a'] == 1`));
    } else if (done) {
        drawPill(svg, 460, retCy, 120, 36, "-1", {
            fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontFamily: FONT_MONO, fontSize: 16, icon: "cross", strokeWidth: 1.6,
        });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" }, "no character has count 1"));
    } else {
        drawPill(svg, 460, retCy, 120, 34, "?", {
            fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textSubtle, fontFamily: FONT_MONO, fontSize: 16,
        });
        svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, "O(n) time  |  O(1) space"));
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
                    host.appendChild(renderFirstUniqSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 387,
    title: "387. First Unique Character — Frequency Array",
    subtitle:
        "Pass 1 tallies lowercase letter frequencies in `counts[26]`; Pass 2 returns the first index where `counts[s[i] - 'a'] == 1`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { s: "leetcode" } },
        { name: "Example 2", input: { s: "loveleetcode" } },
        { name: "All Repeats", input: { s: "aabb" } },
        { name: "Last Unique", input: { s: "aabbccd" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (lowercase letters a-z)",
            type: "text",
            placeholder: "leetcode",
        },
    ],
    code: [
        "int firstUniqChar(string s) {",
        "    vector<int> counts(26);",
        "",
        "    // Pass 1: count occurrences of each letter",
        "    for (char c : s)",
        "        ++counts[c - 'a'];",
        "",
        "    // Pass 2: find first index with frequency 1",
        "    for (int i = 0; i < s.size(); ++i)",
        "        if (counts[s[i] - 'a'] == 1)",
        "            return i;",
        "",
        "    return -1;",
        "}",
    ],
    randomInput() {
        const alphabet = "abcdefglmnorst";
        const len = 6 + Math.floor(Math.random() * 9);
        const chars = [];
        for (let k = 0; k < len; k += 1) {
            chars.push(alphabet[Math.floor(Math.random() * Math.min(alphabet.length, 5 + (len % 5)))]);
        }
        return { s: chars.join("") };
    },
    trace(input) {
        const s = String(input?.s ?? "").trim();
        if (!s || !/^[a-z]+$/.test(s)) {
            throw new Error("s must contain only lowercase English letters (a-z).");
        }
        if (s.length > 32) {
            throw new Error("Please enter at most 32 characters in s for clear visualization.");
        }

        const counts = new Array(26).fill(0);
        const steps = [];

        steps.push(
            makeStep("Initialize counts[26] to zeros", "Fixed-size frequency array tracks occurrences of 'a' through 'z'.", {
                s, pass: 1, activeIdx: null, activeChar: null, counts: [...counts], foundIdx: -1,
                badgeText: "INIT", badgeTone: "neutral", badgeIcon: null, done: false,
            })
        );

        // Pass 1: count characters
        for (let i = 0; i < s.length; i += 1) {
            const ch = s[i];
            const k = ch.charCodeAt(0) - 97;
            counts[k] += 1;
            steps.push(
                makeStep(`Pass 1 — s[${i}] = '${ch}'`, `Increment counts['${ch}' - 'a'] (index ${k}) to ${counts[k]}.`, {
                    s, pass: 1, activeIdx: i, activeChar: ch, counts: [...counts], foundIdx: -1,
                    badgeText: `COUNT '${ch}'`, badgeTone: "brass", badgeIcon: null, done: false,
                })
            );
        }

        // Pass 2: find first unique
        for (let i = 0; i < s.length; i += 1) {
            const ch = s[i];
            const freq = counts[ch.charCodeAt(0) - 97];
            if (freq === 1) {
                steps.push(
                    makeStep(`Pass 2 — Match at index ${i} ('${ch}')`, `counts['${ch}' - 'a'] == 1, so return ${i} immediately.`, {
                        s, pass: 2, activeIdx: i, activeChar: ch, counts: [...counts], foundIdx: i,
                        badgeText: `RETURN ${i}`, badgeTone: "emerald", badgeIcon: "check", done: true,
                    })
                );
                Object.assign(steps[steps.length - 1], { result: i, computationComplete: true });
                return steps;
            }
            steps.push(
                makeStep(`Pass 2 — s[${i}] = '${ch}' repeats`, `counts['${ch}' - 'a'] == ${freq} (> 1), continue scanning.`, {
                    s, pass: 2, activeIdx: i, activeChar: ch, counts: [...counts], foundIdx: -1,
                    badgeText: `SKIP (${freq})`, badgeTone: "crimson", badgeIcon: "cross", done: false,
                })
            );
        }

        steps.push(
            makeStep("No unique character: return -1", "Every character in s occurred at least twice.", {
                s, pass: 0, activeIdx: null, activeChar: null, counts: [...counts], foundIdx: -1,
                badgeText: "RETURN -1", badgeTone: "crimson", badgeIcon: "cross", done: true,
            })
        );

        Object.assign(steps[steps.length - 1], { result: -1, computationComplete: true });
        return steps;
    },
};
