/**
 * Interactive obsidian atelier SVG stage for LeetCode #383:
 * Ransom Note.
 * Grounded strictly in `0/383. Ransom Note.md`:
 *   - vector<int> counts(26);
 *   - for (char ch : magazine) ++counts[ch - 'a'];
 *   - for (char ch : ransomNote) if (--counts[ch - 'a'] < 0) return false;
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

function validateLowerAlpha(str, label) {
    if (typeof str !== "string") {
        throw new Error(`${label} must be a string.`);
    }
    const clean = str.trim().toLowerCase();
    if (!/^[a-z]*$/.test(clean)) {
        throw new Error(`${label} must contain only lowercase letters a-z.`);
    }
    if (clean.length > 36) {
        throw new Error(`Please keep ${label} at most 36 letters for clear visualization.`);
    }
    return clean;
}

function randomInput() {
    const letters = "abcdefghij";
    const magLen = 6 + Math.floor(Math.random() * 6);
    const mag = Array.from({ length: magLen }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
    const makeValid = Math.random() < 0.55;
    if (makeValid) {
        const pool = mag.split("");
        const noteLen = Math.max(1, Math.min(magLen, 2 + Math.floor(Math.random() * 5)));
        const chosen = [];
        for (let i = 0; i < noteLen; i += 1) {
            const idx = Math.floor(Math.random() * pool.length);
            chosen.push(pool.splice(idx, 1)[0]);
        }
        return { ransomNote: chosen.join(""), magazine: mag };
    }
    const noteLen = 3 + Math.floor(Math.random() * 4);
    const note = Array.from({ length: noteLen }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
    return { ransomNote: note, magazine: mag };
}

function drawCharStrip(svg, label, str, activeIdx, doneBefore, y, accentTone) {
    const h = 76;
    drawCard(svg, 32, y, 856, h);
    svg.appendChild(svgEl("text", { x: 52, y: y + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, label));
    svg.appendChild(svgEl("text", { x: 52, y: y + 48, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "dominant-baseline": "central" }, `len = ${str.length}`));

    if (str.length === 0) {
        svg.appendChild(svgEl("text", { x: 180, y: y + 38, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, '(empty "")'));
        return;
    }

    const areaX = 166;
    const areaW = 700;
    const gap = str.length > 18 ? 3 : 6;
    const tileW = Math.min(40, Math.max(15, Math.floor((areaW - (str.length - 1) * gap) / str.length)));
    const tileH = 38;
    const ty = y + 19;

    for (let i = 0; i < str.length; i += 1) {
        const tx = areaX + i * (tileW + gap);
        const isAct = i === activeIdx;
        const isDone = doneBefore > i;
        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.2;

        if (isAct) {
            const t = TONES[accentTone] || TONES.brass;
            svg.appendChild(svgEl("rect", { x: tx - 2.5, y: ty - 2.5, width: tileW + 5, height: tileH + 5, rx: 8, fill: "none", stroke: t.glow, "stroke-width": 3 }));
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 2.0;
        } else if (isDone) {
            fill = PALETTE.indigoBg;
            border = PALETTE.border;
            fg = PALETTE.textMuted;
        }

        svg.appendChild(svgEl("rect", { x: tx, y: ty, width: tileW, height: tileH, rx: 6, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(
            svgEl("text", { x: tx + tileW / 2, y: ty + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(str[i], tileW - 4, 15, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, str[i])
        );
        if (isAct) {
            drawVectorIcon(svg, tx + tileW / 2, ty - 9, "down", border, 0.65);
        }
    }
}

function renderRansomSvg(snap) {
    const magY = 58;
    const noteY = 146;
    const histY = 234;
    const histH = 198;
    const retY = 446;
    const totalH = retY + 64 + 22;

    const svg = createAtelierCanvas(STAGE_W, totalH, `Ransom Note: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "383. Ransom Note",
        subtitle: `|  counts[26] histogram  |  ${snap.phaseLabel}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    drawCharStrip(svg, "magazine", snap.magazine, snap.magIdx, snap.magDone, magY, "teal");
    drawCharStrip(svg, "ransomNote", snap.ransomNote, snap.noteIdx, snap.noteDone, noteY, snap.failedChar !== null ? "crimson" : "brass");

    // 26-letter frequency histogram (2 rows of 13 crisp buckets)
    drawCard(svg, 32, histY, 856, histH, snap.failedChar !== null ? PALETTE.crimson : snap.phase === "done_true" ? PALETTE.emerald : PALETTE.border, snap.failedChar !== null || snap.phase === "done_true" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: histY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "counts[26]"));
    svg.appendChild(svgEl("text", { x: 148, y: histY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11.5, "dominant-baseline": "central" }, "(+1 per magazine char, -1 per ransomNote char)"));

    const colGap = 8;
    const bucketW = Math.floor((816 - 12 * colGap) / 13);
    const bucketH = 62;
    const startX = 52;

    for (let i = 0; i < 26; i += 1) {
        const row = i < 13 ? 0 : 1;
        const col = i % 13;
        const bx = startX + col * (bucketW + colGap);
        const by = histY + 42 + row * (bucketH + 14);
        const count = snap.counts[i];
        const ch = String.fromCharCode(97 + i);
        const isAct = snap.activeBucket === i;
        const isNeg = count < 0;

        let fill = PALETTE.cardInner;
        let border = PALETTE.border;
        let fg = PALETTE.textSubtle;
        let bw = 1.1;

        if (isNeg) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 2.0;
        } else if (isAct) {
            const t = TONES[snap.bucketTone] || TONES.brass;
            fill = t.fill;
            border = t.border;
            fg = t.fg;
            bw = 2.0;
        } else if (count > 0) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.3;
        }

        svg.appendChild(svgEl("rect", { x: bx, y: by, width: bucketW, height: bucketH, rx: 8, fill, stroke: border, "stroke-width": bw }));
        svg.appendChild(svgEl("text", { x: bx + bucketW / 2, y: by + 17, fill: isNeg || isAct ? fg : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ch));
        svg.appendChild(svgEl("text", { x: bx + bucketW / 2, y: by + 42, fill: fg, "font-family": FONT_MONO, "font-size": 18, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, String(count)));
    }

    // Return Card
    const retTone = snap.phase === "done_true" ? TONES.emerald : snap.phase === "done_false" ? TONES.crimson : TONES.neutral;
    drawCard(svg, 32, retY, 856, 64, retTone.border, snap.phase.startsWith("done") ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retY + 32, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    drawPill(svg, 210, retY + 32, 152, 34, snap.returnLabel, {
        fill: retTone.fill,
        border: retTone.border,
        fg: retTone.fg,
        fontFamily: FONT_MONO,
        fontSize: 15.5,
        fontWeight: 700,
        icon: snap.phase === "done_true" ? "check" : snap.phase === "done_false" ? "cross" : null,
        iconScale: 0.9,
    });
    svg.appendChild(svgEl("text", { x: 868, y: retY + 32, fill: snap.phase === "done_false" ? PALETTE.crimsonBright : snap.phase === "done_true" ? PALETTE.emerald : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.actionText, 530, 12, 9.2, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.actionText));

    return svg;
}

export default {
    id: 383,
    title: "383. Ransom Note",
    subtitle: "Build a 26-letter supply histogram from `magazine`, then consume letters for `ransomNote`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (false)", input: { ransomNote: "a", magazine: "b" } },
        { name: "Example 2 (false)", input: { ransomNote: "aa", magazine: "ab" } },
        { name: "Example 3 (true)", input: { ransomNote: "aa", magazine: "aab" } },
        { name: "Word Match", input: { ransomNote: "code", magazine: "leetcode" } },
    ],
    fields: [
        {
            key: "ransomNote",
            label: "ransomNote (lowercase a-z)",
            type: "text",
            placeholder: "aa",
        },
        {
            key: "magazine",
            label: "magazine (lowercase a-z)",
            type: "text",
            placeholder: "aab",
        },
    ],
    code: [
        "vector<int> counts(26);",
        "",
        "for (char ch : magazine)",
        "    ++counts[ch - 'a'];",
        "",
        "for (char ch : ransomNote)",
        "    if (--counts[ch - 'a'] < 0)",
        "        return false;",
        "",
        "return true;",
    ],
    randomInput,
    trace(input) {
        const ransomNote = validateLowerAlpha(input?.ransomNote, "ransomNote");
        const magazine = validateLowerAlpha(input?.magazine, "magazine");
        const counts = Array(26).fill(0);
        const steps = [];

        const push = (title, note, extra) => {
            if (steps.length >= 180) return;
            steps.push({
                title,
                note,
                views: [
                    {
                        type: "custom",
                        frameless: true,
                        render(host) {
                            host.appendChild(renderRansomSvg({ ransomNote, magazine, counts: [...counts], ...extra }));
                        },
                    },
                ],
            });
        };

        push("Initialize counts(26) = 0", "First pass counts available letters in magazine.", {
            phase: "init", phaseLabel: "Init histogram",
            badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
            magIdx: null, magDone: 0, noteIdx: null, noteDone: 0,
            activeBucket: null, bucketTone: "neutral", failedChar: null,
            returnLabel: "?", actionText: "O(|ransomNote| + |magazine|) time | O(1) space",
        });

        for (let i = 0; i < magazine.length; i += 1) {
            const ch = magazine[i];
            const idx = ch.charCodeAt(0) - 97;
            counts[idx] += 1;
            push(`Supply '${ch}' -> counts[${idx}] = ${counts[idx]}`, `Increment bucket '${ch}' from magazine[${i}].`, {
                phase: "mag", phaseLabel: `Counting magazine[${i}]`,
                badgeText: `SUPPLY '${ch}'`, badgeTone: "teal", badgeIcon: "right",
                magIdx: i, magDone: i, noteIdx: null, noteDone: 0,
                activeBucket: idx, bucketTone: "teal", failedChar: null,
                returnLabel: "?", actionText: `++counts['${ch}' - 'a']  ->  ${counts[idx]}`,
            });
        }

        for (let i = 0; i < ransomNote.length; i += 1) {
            const ch = ransomNote[i];
            const idx = ch.charCodeAt(0) - 97;
            counts[idx] -= 1;
            if (counts[idx] < 0) {
                push(`Shortage on '${ch}' -> return false`, `counts['${ch}' - 'a'] dropped to ${counts[idx]} (< 0).`, {
                    phase: "done_false", phaseLabel: "Shortage detected",
                    badgeText: "RETURN false", badgeTone: "crimson", badgeIcon: "cross",
                    magIdx: null, magDone: magazine.length, noteIdx: i, noteDone: i,
                    activeBucket: idx, bucketTone: "crimson", failedChar: ch,
                    returnLabel: "false", actionText: `--counts['${ch}' - 'a'] = ${counts[idx]} < 0 -> return false`,
                });
                Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
                return steps;
            }
            push(`Consume '${ch}' -> counts[${idx}] = ${counts[idx]}`, `Decrement bucket '${ch}' for ransomNote[${i}].`, {
                phase: "note", phaseLabel: `Checking ransomNote[${i}]`,
                badgeText: `USE '${ch}'`, badgeTone: "brass", badgeIcon: "down",
                magIdx: null, magDone: magazine.length, noteIdx: i, noteDone: i,
                activeBucket: idx, bucketTone: "brass", failedChar: null,
                returnLabel: "?", actionText: `--counts['${ch}' - 'a']  ->  ${counts[idx]} (>= 0)`,
            });
        }

        push("All letters satisfied -> return true", `Every character in "${ransomNote}" was covered by "${magazine}".`, {
            phase: "done_true", phaseLabel: "Complete",
            badgeText: "RETURN true", badgeTone: "emerald", badgeIcon: "check",
            magIdx: null, magDone: magazine.length, noteIdx: null, noteDone: ransomNote.length,
            activeBucket: null, bucketTone: "emerald", failedChar: null,
            returnLabel: "true", actionText: "All buckets remained >= 0 -> return true",
        });

        Object.assign(steps[steps.length - 1], { result: true, computationComplete: true });
        return steps;
    },
};
