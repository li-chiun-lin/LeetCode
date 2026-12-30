/**
 * Bespoke obsidian atelier SVG stage for LeetCode #187: Repeated DNA Sequences.
 * Grounded strictly in `0/187. Repeated DNA Sequences.md`:
 *   - charCode: A=0, C=1, G=2, T=3
 *   - mask = (1 << 20) - 1
 *   - Warm up first 9 characters: rollingHash <<= 2; rollingHash |= charCode[s[i]];
 *   - Slide i = 9 .. s.size() - 1:
 *       rollingHash <<= 2; rollingHash &= mask; rollingHash |= charCode[s[i]];
 *       if (seenCount[rollingHash] == 1) repeated.push_back(s.substr(i - 9, 10));
 *       ++seenCount[rollingHash];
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

const CHAR_CODE = { A: 0, C: 1, G: 2, T: 3 };
const CHAR_BITS = { A: "00", C: "01", G: "10", T: "11" };
const CHAR_TONE = {
    A: { fill: PALETTE.tealBg, border: PALETTE.teal, fg: PALETTE.tealBright },
    C: { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo },
    G: { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright },
    T: { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright },
};

function decodeHash(hash, len = 10) {
    const chars = ["A", "C", "G", "T"];
    let h = hash;
    let out = "";
    for (let i = 0; i < len; i += 1) {
        out = chars[h & 3] + out;
        h >>= 2;
    }
    return out;
}

function renderDnaSvg(snap) {
    const s = snap.s;
    const n = s.length;

    const tapeY = 58;
    const tapeH = 128;
    const midY = tapeY + tapeH + 12;
    const midH = 198;
    const outY = midY + midH + 12;
    const outRows = Math.max(1, Math.ceil(snap.repeated.length / 4));
    const outH = 74 + (outRows - 1) * 34;
    const totalH = outY + outH + 22;

    const svg = createAtelierCanvas(920, totalH, `Repeated DNA Sequences state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "187. Repeated DNA Sequences",
        subtitle: `|  2-bit rolling hash  |  mask = 0xFFFFF  |  |s| = ${n}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: DNA Tape with Auto-Windowing for long strings
    drawCard(svg, 32, tapeY, 856, tapeH);
    svg.appendChild(svgEl("text", { x: 52, y: tapeY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "s"));
    svg.appendChild(svgEl("text", { x: 70, y: tapeY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(A=00  C=01  G=10  T=11)"));

    const maxVis = 32;
    let visStart = 0;
    if (n > maxVis) {
        const focus = snap.activeIdx !== null ? snap.activeIdx : 0;
        visStart = Math.max(0, Math.min(n - maxVis, focus - Math.floor(maxVis * 0.7)));
    }
    const visEnd = Math.min(n, visStart + maxVis);
    const visLen = visEnd - visStart;

    if (visStart > 0 || visEnd < n) {
        svg.appendChild(
            svgEl("text", { x: 868, y: tapeY + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "end", "dominant-baseline": "central" }, `view [${visStart}..${visEnd - 1}] of ${n}`)
        );
    }

    const gap = 3;
    const tileW = Math.min(24, Math.floor((812 - (visLen - 1) * gap) / visLen));
    const tileH = 38;
    const totalW = visLen * tileW + (visLen - 1) * gap;
    const startX = (920 - totalW) / 2;
    const tileY = tapeY + 52;

    // Sliding window frame behind active chars
    if (snap.winStart !== null && snap.winEnd !== null) {
        const ws = Math.max(visStart, snap.winStart);
        const we = Math.min(visEnd - 1, snap.winEnd);
        if (ws <= we) {
            const fx = startX + (ws - visStart) * (tileW + gap) - 4;
            const fw = (we - ws + 1) * tileW + (we - ws) * gap + 8;
            const wColor = snap.emitNow ? PALETTE.emerald : snap.seenBefore ? PALETTE.indigo : PALETTE.brass;
            const wGlow = snap.emitNow ? PALETTE.emeraldGlow : snap.seenBefore ? PALETTE.indigoGlow : PALETTE.brassGlow;
            svg.appendChild(svgEl("rect", { x: fx, y: tileY - 5, width: fw, height: tileH + 10, rx: 9, fill: wGlow, stroke: wColor, "stroke-width": 2 }));
            const winLbl = snap.winEnd - snap.winStart + 1 === 10 ? `10-mer [${snap.winStart}..${snap.winEnd}]` : `warmup [${snap.winStart}..${snap.winEnd}]`;
            drawPill(svg, fx + fw / 2, tileY - 17, Math.max(106, Math.ceil(estTextWidth(winLbl, 9.5, true) + 18)), 17, winLbl, {
                fill: PALETTE.bg, border: wColor, fg: wColor, fontFamily: FONT_MONO, fontSize: 9.2, fontWeight: 700,
            });
        }
    }

    for (let i = visStart; i < visEnd; i += 1) {
        const ch = s[i];
        const tone = CHAR_TONE[ch] || CHAR_TONE.A;
        const x = startX + (i - visStart) * (tileW + gap);
        const inWin = snap.winStart !== null && i >= snap.winStart && i <= snap.winEnd;
        const isHead = snap.activeIdx === i;

        drawCard(
            svg, x, tileY, tileW, tileH,
            isHead ? PALETTE.brassBright : inWin ? tone.border : PALETTE.border,
            isHead ? 2 : inWin ? 1.4 : 1,
            inWin ? tone.fill : PALETTE.cardInner,
            5
        );
        svg.appendChild(
            svgEl("text", { x: x + tileW / 2, y: tileY + tileH / 2, fill: inWin ? tone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, ch)
        );
        if (i % 5 === 0 || isHead || i === n - 1) {
            svg.appendChild(
                svgEl("text", { x: x + tileW / 2, y: tileY + tileH + 14, fill: isHead ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 8.8, "text-anchor": "middle", "dominant-baseline": "central" }, String(i))
            );
        }
    }

    // Middle Left Card: 20-bit Rolling Hash Register
    drawCard(svg, 32, midY, 444, midH, snap.emitNow ? PALETTE.emerald : PALETTE.border, snap.emitNow ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "rollingHash"));
    svg.appendChild(svgEl("text", { x: 158, y: midY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(10 x 2-bit slots)"));

    const hexStr = `0x${snap.rollingHash.toString(16).toUpperCase().padStart(5, "0")}`;
    drawPill(svg, 412, midY + 20, 96, 22, hexStr, {
        fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10.5, fontWeight: 700,
    });

    const slotW = 36;
    const slotGap = 5;
    const slotsStartX = 52;
    const slotY = midY + 52;
    for (let k = 0; k < 10; k += 1) {
        const shift = (9 - k) * 2;
        const code = (snap.rollingHash >> shift) & 3;
        const ch = ["A", "C", "G", "T"][code];
        const isPopulated = k >= 10 - snap.winLen;
        const tone = CHAR_TONE[ch];
        const sx = slotsStartX + k * (slotW + slotGap);
        const isNewest = k === 9 && snap.activeIdx !== null;

        drawCard(
            svg, sx, slotY, slotW, 48,
            isNewest ? PALETTE.brassBright : isPopulated ? tone.border : PALETTE.border,
            isNewest ? 2 : 1.2,
            isPopulated ? tone.fill : PALETTE.cardInner,
            6
        );
        svg.appendChild(svgEl("text", { x: sx + slotW / 2, y: slotY + 17, fill: isPopulated ? tone.fg : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, isPopulated ? ch : "-"));
        svg.appendChild(svgEl("text", { x: sx + slotW / 2, y: slotY + 35, fill: isPopulated ? PALETTE.textMuted : PALETTE.borderStrong, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, isPopulated ? CHAR_BITS[ch] : "00"));
    }

    drawCard(svg, 52, midY + 116, 404, 62, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 66, y: midY + 135, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(snap.opLine1, 376, 11.5, 9, true), "dominant-baseline": "central" }, snap.opLine1));
    svg.appendChild(svgEl("text", { x: 66, y: midY + 158, fill: snap.opColor || PALETTE.tealBright, "font-family": FONT_MONO, "font-size": fitFontSize(snap.opLine2, 376, 11.5, 9, true), "font-weight": 700, "dominant-baseline": "central" }, snap.opLine2));

    // Middle Right Card: seenCount Frequency Map
    drawCard(svg, 492, midY, 396, midH, snap.emitNow ? PALETTE.emerald : PALETTE.border, snap.emitNow ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 512, y: midY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "seenCount"));
    drawPill(svg, 824, midY + 20, 88, 22, `keys = ${snap.mapEntries.length}`, {
        fill: PALETTE.cardInner, border: PALETTE.borderStrong, fg: PALETTE.textMuted, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 600,
    });

    const maxRows = 4;
    let displayRows = snap.mapEntries;
    if (displayRows.length > maxRows) {
        const idx = displayRows.findIndex((e) => e.hash === snap.highlightHash);
        const repeatedFirst = displayRows.filter((e) => e.count >= 2 || e.hash === snap.highlightHash);
        if (repeatedFirst.length >= maxRows) {
            displayRows = repeatedFirst.slice(repeatedFirst.length - maxRows);
        } else {
            const set = new Set(repeatedFirst.map((e) => e.hash));
            const rest = displayRows.filter((e) => !set.has(e.hash));
            displayRows = [...repeatedFirst, ...rest.slice(-(maxRows - repeatedFirst.length))];
        }
        if (idx !== -1 && !displayRows.some((e) => e.hash === snap.highlightHash)) {
            displayRows[0] = snap.mapEntries[idx];
        }
    }

    const ry0 = midY + 46;
    if (displayRows.length === 0) {
        svg.appendChild(svgEl("text", { x: 690, y: midY + 114, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "empty map (warming up first 9 chars)"));
    } else {
        displayRows.forEach((entry, idx) => {
            const ry = ry0 + idx * 35;
            const isHi = entry.hash === snap.highlightHash;
            const isRep = entry.count >= 2;
            const border = isHi && snap.emitNow ? PALETTE.emerald : isHi ? PALETTE.brass : isRep ? PALETTE.indigo : PALETTE.borderStrong;
            const fill = isHi && snap.emitNow ? PALETTE.emeraldBg : isHi ? PALETTE.brassBg : isRep ? PALETTE.indigoBg : PALETTE.cardInner;
            drawCard(svg, 510, ry, 360, 29, border, isHi ? 1.8 : 1.2, fill, 7);
            svg.appendChild(svgEl("text", { x: 526, y: ry + 14.5, fill: isHi && snap.emitNow ? PALETTE.emerald : PALETTE.text, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, decodeHash(entry.hash, 10)));
            svg.appendChild(svgEl("text", { x: 688, y: ry + 14.5, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.8, "text-anchor": "middle", "dominant-baseline": "central" }, `0x${entry.hash.toString(16).toUpperCase().padStart(5, "0")}`));
            const pillTxt = isHi && snap.emitNow ? `cnt=${entry.count} EMIT` : `cnt=${entry.count}`;
            drawPill(svg, 818, ry + 14.5, 84, 19, pillTxt, {
                fill: isRep ? PALETTE.emeraldBg : PALETTE.card,
                border: isRep ? PALETTE.emerald : PALETTE.borderStrong,
                fg: isRep ? PALETTE.emerald : PALETTE.textMuted,
                fontFamily: FONT_MONO,
                fontSize: 9.2,
                fontWeight: 700,
            });
        });
    }

    // Bottom Card: repeated Output
    drawCard(svg, 32, outY, 856, outH, snap.repeated.length > 0 ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: outY + 22, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "REPEATED 10-MERS"));
    svg.appendChild(svgEl("text", { x: 868, y: outY + 22, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "text-anchor": "end", "dominant-baseline": "central" }, `count = ${snap.repeated.length}`));

    if (snap.repeated.length === 0) {
        svg.appendChild(svgEl("text", { x: 460, y: outY + 48, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "middle", "dominant-baseline": "central" }, "(no 10-letter sequence seen twice yet)"));
    } else {
        const pillW = 190;
        const pillGap = 14;
        snap.repeated.forEach((seqStr, idx) => {
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const px = 52 + c * (pillW + pillGap) + pillW / 2;
            const py = outY + 48 + r * 34;
            const isNew = snap.emitNow && idx === snap.repeated.length - 1;
            drawPill(svg, px, py, pillW, 26, seqStr, {
                fill: isNew ? PALETTE.brassBg : PALETTE.emeraldBg,
                border: isNew ? PALETTE.brassBright : PALETTE.emerald,
                fg: isNew ? PALETTE.brassBright : PALETTE.emerald,
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 700,
                icon: isNew ? "check" : null,
            });
        });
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
                    host.appendChild(renderDnaSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 187,
    title: "187. Repeated DNA Sequences",
    subtitle:
        "Packs every 10-character DNA window into a 20-bit integer using `rollingHash <<= 2`, `& mask`, `| charCode[s[i]]`.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { s: "AAAAACCCCCAAAAACCCCCCAAAAAGGGTTT" } },
        { name: "Example 2", input: { s: "AAAAAAAAAAAAA" } },
        { name: "Overlap Match", input: { s: "ACGTACGTACGTACGT" } },
        { name: "No Repeats", input: { s: "AAAACCCCGGGGTTTT" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (DNA sequence of A/C/G/T, length 10..60)",
            type: "text",
            placeholder: "AAAAACCCCCAAAAACCCCCCAAAAAGGGTTT",
        },
    ],
    code: [
        "vector<string> findRepeatedDnaSequences(string s) {",
        "    int rollingHash = 0;",
        "    map<char, int> charCode = {{'A',0},{'C',1},{'G',2},{'T',3}};",
        "    vector<string> repeated;",
        "    map<int, int> seenCount;",
        "    int mask = (1 << 20) - 1;",
        "    for (int i = 0; i < 9; ++i) {",
        "        rollingHash <<= 2;",
        "        rollingHash |= charCode[s[i]];",
        "    }",
        "    for (int i = 9; i < s.size(); ++i) {",
        "        rollingHash <<= 2;",
        "        rollingHash &= mask;",
        "        rollingHash |= charCode[s[i]];",
        "        if (seenCount[rollingHash] == 1)",
        "            repeated.push_back(s.substr(i - 9, 10));",
        "        ++seenCount[rollingHash];",
        "    }",
        "    return repeated;",
        "}",
    ],
    randomInput() {
        const chars = ["A", "C", "G", "T"];
        const motif = Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * 4)]).join("");
        const randChunk = (len) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * 4)]).join("");
        const s = randChunk(3) + motif + randChunk(2 + Math.floor(Math.random() * 4)) + motif + randChunk(2);
        return { s };
    },
    trace(input) {
        const raw = typeof input?.s === "string" ? input.s.trim().toUpperCase() : "";
        if (!raw || raw.length < 10 || raw.length > 60) {
            throw new Error("s must be a DNA string of length between 10 and 60.");
        }
        if (!/^[ACGT]+$/.test(raw)) {
            throw new Error("s may contain only nucleotides A, C, G, and T.");
        }

        const s = raw;
        const mask = (1 << 20) - 1;
        let rollingHash = 0;
        const seenCount = new Map();
        const repeated = [];
        const steps = [];

        const mapSnapshot = () => [...seenCount.entries()].map(([hash, count]) => ({ hash, count }));

        steps.push(
            makeStep(
                "Initialize rollingHash = 0, mask = 0xFFFFF",
                "Warm up the first 9 nucleotides into 18 bits before sliding the 10-character window.",
                {
                    s,
                    activeIdx: null,
                    winStart: null,
                    winEnd: null,
                    winLen: 0,
                    rollingHash: 0,
                    opLine1: "mask = (1 << 20) - 1 = 0xFFFFF",
                    opLine2: "A=00  C=01  G=10  T=11",
                    opColor: PALETTE.textMuted,
                    mapEntries: [],
                    highlightHash: null,
                    emitNow: false,
                    seenBefore: false,
                    repeated: [],
                    badgeText: "INIT",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    done: false,
                }
            )
        );

        // Warmup loop: i = 0 .. 8
        for (let i = 0; i < 9; i += 1) {
            const ch = s[i];
            const code = CHAR_CODE[ch];
            rollingHash = ((rollingHash << 2) | code) & mask;
            if (i === 0 || i === 4 || i === 8) {
                steps.push(
                    makeStep(
                        `Warmup i = ${i}: add '${ch}' (${CHAR_BITS[ch]})`,
                        `Loaded ${i + 1}/9 initial nucleotides into rollingHash.`,
                        {
                            s,
                            activeIdx: i,
                            winStart: 0,
                            winEnd: i,
                            winLen: i + 1,
                            rollingHash,
                            opLine1: `rollingHash <<= 2;  rollingHash |= charCode['${ch}'] (${CHAR_BITS[ch]})`,
                            opLine2: `warmup ${i + 1} / 9  ->  ${decodeHash(rollingHash, i + 1)}`,
                            opColor: PALETTE.tealBright,
                            mapEntries: [],
                            highlightHash: null,
                            emitNow: false,
                            seenBefore: false,
                            repeated: [],
                            badgeText: `WARMUP ${i + 1}/9`,
                            badgeTone: "teal",
                            badgeIcon: "right",
                            done: false,
                        }
                    )
                );
            }
        }

        // Sliding window loop: i = 9 .. s.length - 1
        for (let i = 9; i < s.length; i += 1) {
            const ch = s[i];
            const code = CHAR_CODE[ch];
            rollingHash = ((rollingHash << 2) & mask) | code;
            const sub = s.slice(i - 9, i + 1);
            const prevCount = seenCount.get(rollingHash) || 0;
            const emitNow = prevCount === 1;
            if (emitNow) {
                repeated.push(sub);
            }
            seenCount.set(rollingHash, prevCount + 1);

            steps.push(
                makeStep(
                    `i = ${i}: ${sub} (${emitNow ? "EMIT" : prevCount >= 2 ? "SEEN >2" : "NEW"})`,
                    emitNow
                        ? `seenCount was 1 -> emit "${sub}" to repeated, increment count to 2.`
                        : prevCount >= 2
                          ? `Already emitted earlier (count now ${prevCount + 1}).`
                          : `First time seeing "${sub}"; set seenCount = 1.`,
                    {
                        s,
                        activeIdx: i,
                        winStart: i - 9,
                        winEnd: i,
                        winLen: 10,
                        rollingHash,
                        opLine1: `hash = ((hash << 2) & 0xFFFFF) | charCode['${ch}'] (${CHAR_BITS[ch]})`,
                        opLine2: emitNow
                            ? `seenCount == 1 -> push "${sub}"  (now ${prevCount + 1})`
                            : prevCount >= 2
                              ? `seenCount == ${prevCount} -> skip duplicate  (now ${prevCount + 1})`
                              : `seenCount == 0 -> record first hit  (now 1)`,
                        opColor: emitNow ? PALETTE.emerald : prevCount >= 2 ? PALETTE.indigo : PALETTE.brassBright,
                        mapEntries: mapSnapshot(),
                        highlightHash: rollingHash,
                        emitNow,
                        seenBefore: prevCount >= 2,
                        repeated: repeated.slice(),
                        badgeText: emitNow ? "REPEAT!" : prevCount >= 2 ? "DUP SKIP" : "FIRST HIT",
                        badgeTone: emitNow ? "emerald" : prevCount >= 2 ? "indigo" : "brass",
                        badgeIcon: emitNow ? "check" : null,
                        done: false,
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Complete: ${repeated.length} repeated sequence${repeated.length === 1 ? "" : "s"}`,
                repeated.length ? `Found: ${repeated.join(", ")}.` : "No 10-letter DNA sequence occurred more than once.",
                {
                    s,
                    activeIdx: null,
                    winStart: null,
                    winEnd: null,
                    winLen: 10,
                    rollingHash,
                    opLine1: `Scanned all ${s.length - 9} windows of length 10`,
                    opLine2: `return repeated (${repeated.length} item${repeated.length === 1 ? "" : "s"})`,
                    opColor: PALETTE.emerald,
                    mapEntries: mapSnapshot(),
                    highlightHash: null,
                    emitNow: false,
                    seenBefore: false,
                    repeated: repeated.slice(),
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    done: true,
                }
            )
        );

        Object.assign(steps.at(-1), { result: repeated, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
