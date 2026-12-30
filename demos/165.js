/**
 * Interactive obsidian atelier SVG visualization for LeetCode #165:
 * Compare Version Numbers.
 * Grounded strictly in `0/165. Compare Version Numbers.md`:
 *   - stringstream stream1(version1), stream2(version2);
 *   - hasRev1 = !getline(stream1, token1, '.').fail(); hasRev2 = !getline(stream2, token2, '.').fail();
 *   - while (hasRev1 && hasRev2) { rev1 = stoi(token1); rev2 = stoi(token2); ... }
 *   - if (hasRev1) { ... } if (hasRev2) { ... } return 0;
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
    svgEl,
} from "../site/atelier_svg.js";

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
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
                    host.appendChild(renderVersionSvg(snap));
                },
            },
        ],
    };
}

function renderVersionSvg(snap) {
    const { toks1, toks2, idx, phase, hasRev1, hasRev2, rev1, rev2, cmpSign, result, done, compared } = snap;
    const width = 920;
    const streamY = 60;
    const streamH = 224;
    const midY = streamY + streamH + 14;
    const midH = 152;
    const retY = midY + midH + 12;
    const totalH = retY + 66 + 22;

    const svg = createAtelierCanvas(width, totalH, `Compare Version Numbers: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "165. Compare Version Numbers",
        subtitle: `|  "${snap.version1}"  vs  "${snap.version2}"`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: Aligned revision streams
    drawCard(svg, 32, streamY, 856, streamH);
    svg.appendChild(svgEl("text", { x: 52, y: streamY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "DOT-DELIMITED REVISION STREAMS"));

    const maxCols = Math.max(toks1.length, toks2.length);
    const startX = 148;
    const endPad = 48;
    const usableW = 856 - 116 - endPad;
    const pitch = Math.min(118, usableW / Math.max(1, maxCols));
    const tileW = Math.max(46, Math.min(84, pitch - 22));
    const tileH = 44;
    const y1 = streamY + 64;
    const yMid = streamY + 130;
    const y2 = streamY + 158;

    svg.appendChild(svgEl("text", { x: 52, y: y1 + tileH / 2, fill: PALETTE.brassBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "stream1"));
    svg.appendChild(svgEl("text", { x: 52, y: y2 + tileH / 2, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, "stream2"));

    for (let c = 0; c < maxCols; c += 1) {
        const cx = startX + c * pitch + tileW / 2;
        const isActive = idx === c;
        const rec = compared.get(c);

        // Column index label
        svg.appendChild(svgEl("text", { x: cx, y: streamY + 46, fill: isActive ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, `rev[${c}]`));

        const drawStreamTile = (toks, y, baseColor, baseBg) => {
            const exists = c < toks.length;
            if (!exists) {
                svg.appendChild(svgEl("rect", { x: cx - tileW / 2, y, width: tileW, height: tileH, rx: 8, fill: PALETTE.cardInner, stroke: isActive ? PALETTE.crimson : PALETTE.border, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
                svg.appendChild(svgEl("text", { x: cx, y: y + tileH / 2, fill: isActive ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, isActive ? "0 (EOF)" : "EOF"));
                return;
            }
            const raw = toks[c];
            const parsed = Number.parseInt(raw, 10);
            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.3;

            if (isActive) {
                if (rec && rec.sign !== "=") {
                    fill = rec.sign === "<" ? PALETTE.indigoBg : PALETTE.emeraldBg;
                    border = rec.sign === "<" ? PALETTE.indigo : PALETTE.emerald;
                    fg = border;
                    bw = 2.2;
                } else {
                    fill = baseBg;
                    border = baseColor;
                    fg = baseColor;
                    bw = 2.2;
                }
            } else if (rec) {
                border = rec.sign === "=" ? PALETTE.emerald : PALETTE.borderStrong;
                fg = rec.sign === "=" ? PALETTE.textMuted : PALETTE.text;
            }

            svg.appendChild(svgEl("rect", { x: cx - tileW / 2, y, width: tileW, height: tileH, rx: 8, fill, stroke: border, "stroke-width": bw }));
            svg.appendChild(svgEl("text", { x: cx, y: y + (raw !== String(parsed) ? 16 : tileH / 2), fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(`"${raw}"`, tileW - 8, 12.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `"${raw}"`));
            if (raw !== String(parsed)) {
                svg.appendChild(svgEl("text", { x: cx, y: y + 32, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "text-anchor": "middle", "dominant-baseline": "central" }, `-> ${parsed}`));
            }
            if (c + 1 < toks.length) {
                svg.appendChild(svgEl("text", { x: cx + pitch / 2, y: y + tileH / 2 + 4, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 16, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, "."));
            }
        };

        drawStreamTile(toks1, y1, PALETTE.brassBright, PALETTE.brassBg);
        drawStreamTile(toks2, y2, PALETTE.tealBright, PALETTE.tealBg);

        // Comparison badge between streams
        if (rec) {
            const col = rec.sign === "=" ? PALETTE.emerald : rec.sign === "<" ? PALETTE.indigo : PALETTE.brassBright;
            const bg = rec.sign === "=" ? PALETTE.emeraldBg : rec.sign === "<" ? PALETTE.indigoBg : PALETTE.brassBg;
            svg.appendChild(svgEl("line", { x1: cx, y1: y1 + tileH + 2, x2: cx, y2: yMid - 11, stroke: col, "stroke-width": 1.4 }));
            svg.appendChild(svgEl("line", { x1: cx, y1: yMid + 11, x2: cx, y2: y2 - 2, stroke: col, "stroke-width": 1.4 }));
            drawPill(svg, cx, yMid, 36, 20, rec.sign, { fill: bg, border: col, fg: col, fontFamily: FONT_MONO, fontSize: 12 });
        }
    }

    // Middle Left Card: Stream Flags & Parsed Values
    drawCard(svg, 32, midY, 446, midH, done ? (result === 0 ? PALETTE.emerald : PALETTE.brass) : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "STREAM FLAGS & STOI()"));

    drawCard(svg, 50, midY + 40, 200, 44, hasRev1 ? PALETTE.brass : PALETTE.border, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 64, y: midY + 55, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, `hasRev1 = ${hasRev1}`));
    svg.appendChild(svgEl("text", { x: 64, y: midY + 72, fill: hasRev1 ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, hasRev1 ? `rev1 = ${rev1 ?? "?"}` : "stream1 EOF"));

    drawCard(svg, 260, midY + 40, 200, 44, hasRev2 ? PALETTE.teal : PALETTE.border, 1.3, PALETTE.cardInner, 8);
    svg.appendChild(svgEl("text", { x: 274, y: midY + 55, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "dominant-baseline": "central" }, `hasRev2 = ${hasRev2}`));
    svg.appendChild(svgEl("text", { x: 274, y: midY + 72, fill: hasRev2 ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "font-weight": 700, "dominant-baseline": "central" }, hasRev2 ? `rev2 = ${rev2 ?? "?"}` : "stream2 EOF"));

    drawCard(svg, 50, midY + 94, 410, 42, PALETTE.border, 1.2, PALETTE.cardInner, 8);
    const expr = snap.exprText;
    svg.appendChild(svgEl("text", { x: 255, y: midY + 115, fill: snap.actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(expr, 388, 12, 9, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, expr));

    // Middle Right Card: Active Branch Indicator
    drawCard(svg, 496, midY, 392, midH);
    svg.appendChild(svgEl("text", { x: 516, y: midY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "ACTIVE CONTROL BRANCH"));

    const branches = [
        ["both", "while (hasRev1 && hasRev2)"],
        ["tail1", "if (hasRev1) // check trailing > 0"],
        ["tail2", "if (hasRev2) // check trailing > 0"],
        ["done", "return 0 // all matched"],
    ];
    branches.forEach(([key, label], bi) => {
        const by = midY + 38 + bi * 26;
        const active = phase === key;
        drawCard(svg, 514, by, 356, 22, active ? PALETTE.brassBright : PALETTE.border, active ? 1.4 : 1, active ? PALETTE.brassBg : PALETTE.cardInner, 6);
        svg.appendChild(svgEl("text", { x: 528, y: by + 11, fill: active ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "font-weight": active ? 700 : 500, "dominant-baseline": "central" }, `${active ? "> " : "  "}${label}`));
    });

    // Bottom Return Card
    const retCy = retY + 33;
    const retColor = done ? (result === 0 ? PALETTE.emerald : PALETTE.brass) : PALETTE.border;
    drawCard(svg, 32, retY, 856, 66, retColor, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "compareVersion(v1, v2)"));

    const pillTxt = done ? String(result) : "pending";
    const pillFg = done ? (result === 0 ? PALETTE.emerald : PALETTE.brassBright) : PALETTE.textSubtle;
    const pillBg = done ? (result === 0 ? PALETTE.emeraldBg : PALETTE.brassBg) : PALETTE.cardInner;
    drawPill(svg, 418, retCy, 128, 36, pillTxt, {
        fill: pillBg,
        border: retColor === PALETTE.border ? PALETTE.borderStrong : retColor,
        fg: pillFg,
        icon: done ? "check" : null,
        fontFamily: FONT_MONO,
        fontSize: 16,
        strokeWidth: 1.6,
    });
    const relTxt = done ? (result < 0 ? "version1 < version2" : result > 0 ? "version1 > version2" : "version1 == version2") : `comparing revision ${idx ?? 0}`;
    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: pillFg, "font-family": FONT_MONO, "font-size": 12, "text-anchor": "end", "dominant-baseline": "central" }, relTxt));

    return svg;
}

function validateVersion(raw, name) {
    const s = String(raw ?? "").trim();
    if (!/^\d+(\.\d+)*$/.test(s)) {
        throw new Error(`${name} must be dot-separated non-negative integer revisions (e.g., 1.02.3).`);
    }
    const toks = s.split(".");
    if (toks.length > 10) {
        throw new Error(`${name} must have at most 10 revisions for clear visualization.`);
    }
    return { str: s, toks };
}

export default {
    id: 165,
    title: "165. Compare Version Numbers — Dual Stream",
    subtitle: "Parses dot-delimited revisions with `stringstream` + `stoi`, then checks trailing non-zero revisions.",
    stageOnly: true,
    presets: [
        { name: "Leading & Trailing Zeros", input: { version1: "1.01.0", version2: "1.001" } },
        { name: "Numeric vs Lexical", input: { version1: "1.2", version2: "1.10" } },
        { name: "Trailing Non-Zero v1", input: { version1: "1.0.0.2", version2: "1.0" } },
        { name: "Trailing Non-Zero v2", input: { version1: "2.0", version2: "2.0.0.1" } },
    ],
    fields: [
        { key: "version1", label: "version1", type: "text", placeholder: "1.01.0" },
        { key: "version2", label: "version2", type: "text", placeholder: "1.001" },
    ],
    code: [
        "stringstream stream1(version1), stream2(version2);",
        "string token1 = \"\", token2 = \"\";",
        "bool hasRev1 = !getline(stream1, token1, '.').fail();",
        "bool hasRev2 = !getline(stream2, token2, '.').fail();",
        "",
        "while (hasRev1 && hasRev2) {",
        "    rev1 = stoi(token1); rev2 = stoi(token2);",
        "    if (rev1 < rev2) return -1;",
        "    if (rev1 > rev2) return 1;",
        "    hasRev1 = !getline(stream1, token1, '.').fail();",
        "    hasRev2 = !getline(stream2, token2, '.').fail();",
        "}",
        "if (hasRev1) { /* return 1 if any remaining rev1 != 0 */ }",
        "if (hasRev2) { /* return -1 if any remaining rev2 != 0 */ }",
        "return 0;",
    ],
    randomInput() {
        const makeVer = (base) => {
            const len = randInt(2, 5);
            const parts = [...base];
            while (parts.length < len) {
                const n = Math.random() < 0.45 ? 0 : randInt(1, 12);
                const pad = Math.random() < 0.35 ? `0${n}` : String(n);
                parts.push(pad);
            }
            return parts.join(".");
        };
        const prefix = [String(randInt(1, 3))];
        if (Math.random() < 0.7) prefix.push(String(randInt(0, 2)));
        return { version1: makeVer(prefix), version2: makeVer(prefix) };
    },
    trace(input) {
        const v1 = validateVersion(input?.version1, "version1");
        const v2 = validateVersion(input?.version2, "version2");
        const toks1 = v1.toks;
        const toks2 = v2.toks;
        const compared = new Map();
        const steps = [];

        let i = 0;
        let hasRev1 = i < toks1.length;
        let hasRev2 = i < toks2.length;

        steps.push(
            makeStep(
                "Prime `stream1` and `stream2`",
                `Read first tokens: "${toks1[0]}" and "${toks2[0]}".`,
                {
                    version1: v1.str, version2: v2.str, toks1, toks2,
                    idx: null, phase: "both", hasRev1, hasRev2, rev1: null, rev2: null,
                    cmpSign: null, result: null, done: false, compared: new Map(compared),
                    badgeText: "PRIME STREAMS", badgeTone: "neutral", badgeIcon: null,
                    exprText: `token1="${toks1[0]}"  |  token2="${toks2[0]}"`, actionColor: PALETTE.textMuted,
                }
            )
        );

        while (hasRev1 && hasRev2) {
            const rev1 = Number.parseInt(toks1[i], 10);
            const rev2 = Number.parseInt(toks2[i], 10);
            const sign = rev1 < rev2 ? "<" : rev1 > rev2 ? ">" : "=";
            compared.set(i, { sign });

            if (rev1 !== rev2) {
                const res = rev1 < rev2 ? -1 : 1;
                steps.push(
                    makeStep(
                        `rev[${i}]: ${rev1} ${sign} ${rev2} -> return ${res}`,
                        `Mismatch found at revision ${i}; return ${res} immediately.`,
                        {
                            version1: v1.str, version2: v2.str, toks1, toks2,
                            idx: i, phase: "both", hasRev1, hasRev2, rev1, rev2,
                            cmpSign: sign, result: res, done: true, compared: new Map(compared),
                            badgeText: `RETURN ${res}`, badgeTone: "brass", badgeIcon: "check",
                            exprText: `${rev1} ${sign} ${rev2} -> return ${res}`, actionColor: PALETTE.brassBright,
                        }
                    )
                );
                Object.assign(steps.at(-1), { result: res, computationComplete: true, playbackTruncated: false });
                return steps;
            }

            steps.push(
                makeStep(
                    `rev[${i}]: ${rev1} == ${rev2}`,
                    `Parsed "${toks1[i]}" -> ${rev1} and "${toks2[i]}" -> ${rev2}; advance both streams.`,
                    {
                        version1: v1.str, version2: v2.str, toks1, toks2,
                        idx: i, phase: "both", hasRev1, hasRev2, rev1, rev2,
                        cmpSign: "=", result: null, done: false, compared: new Map(compared),
                        badgeText: "EQUAL", badgeTone: "emerald", badgeIcon: "check",
                        exprText: `stoi("${toks1[i]}") == stoi("${toks2[i]}") -> advance`, actionColor: PALETTE.emerald,
                    }
                )
            );

            i += 1;
            hasRev1 = i < toks1.length;
            hasRev2 = i < toks2.length;
        }

        if (hasRev1) {
            while (i < toks1.length) {
                const rev1 = Number.parseInt(toks1[i], 10);
                const nonZero = rev1 !== 0;
                compared.set(i, { sign: nonZero ? ">" : "=" });
                if (nonZero) {
                    steps.push(
                        makeStep(
                            `Trailing stream1[${i}]: ${rev1} != 0 -> return 1`,
                            `stream2 ended, and remaining revision "${toks1[i]}" (${rev1}) is non-zero.`,
                            {
                                version1: v1.str, version2: v2.str, toks1, toks2,
                                idx: i, phase: "tail1", hasRev1: true, hasRev2: false, rev1, rev2: null,
                                cmpSign: ">", result: 1, done: true, compared: new Map(compared),
                                badgeText: "RETURN 1", badgeTone: "brass", badgeIcon: "check",
                                exprText: `rev1 = ${rev1} != 0 -> return 1`, actionColor: PALETTE.brassBright,
                            }
                        )
                    );
                    Object.assign(steps.at(-1), { result: 1, computationComplete: true, playbackTruncated: false });
                    return steps;
                }
                steps.push(
                    makeStep(
                        `Trailing stream1[${i}]: ${rev1} == 0`,
                        `Ignoring trailing zero revision "${toks1[i]}" in version1.`,
                        {
                            version1: v1.str, version2: v2.str, toks1, toks2,
                            idx: i, phase: "tail1", hasRev1: true, hasRev2: false, rev1, rev2: null,
                            cmpSign: "=", result: null, done: false, compared: new Map(compared),
                            badgeText: "TRAILING 0", badgeTone: "teal", badgeIcon: "right",
                            exprText: `rev1 = stoi("${toks1[i]}") == 0 -> continue`, actionColor: PALETTE.tealBright,
                        }
                    )
                );
                i += 1;
            }
        }

        if (hasRev2) {
            while (i < toks2.length) {
                const rev2 = Number.parseInt(toks2[i], 10);
                const nonZero = rev2 !== 0;
                compared.set(i, { sign: nonZero ? "<" : "=" });
                if (nonZero) {
                    steps.push(
                        makeStep(
                            `Trailing stream2[${i}]: ${rev2} != 0 -> return -1`,
                            `stream1 ended, and remaining revision "${toks2[i]}" (${rev2}) is non-zero.`,
                            {
                                version1: v1.str, version2: v2.str, toks1, toks2,
                                idx: i, phase: "tail2", hasRev1: false, hasRev2: true, rev1: null, rev2,
                                cmpSign: "<", result: -1, done: true, compared: new Map(compared),
                                badgeText: "RETURN -1", badgeTone: "brass", badgeIcon: "check",
                                exprText: `rev2 = ${rev2} != 0 -> return -1`, actionColor: PALETTE.brassBright,
                            }
                        )
                    );
                    Object.assign(steps.at(-1), { result: -1, computationComplete: true, playbackTruncated: false });
                    return steps;
                }
                steps.push(
                    makeStep(
                        `Trailing stream2[${i}]: ${rev2} == 0`,
                        `Ignoring trailing zero revision "${toks2[i]}" in version2.`,
                        {
                            version1: v1.str, version2: v2.str, toks1, toks2,
                            idx: i, phase: "tail2", hasRev1: false, hasRev2: true, rev1: null, rev2,
                            cmpSign: "=", result: null, done: false, compared: new Map(compared),
                            badgeText: "TRAILING 0", badgeTone: "teal", badgeIcon: "right",
                            exprText: `rev2 = stoi("${toks2[i]}") == 0 -> continue`, actionColor: PALETTE.tealBright,
                        }
                    )
                );
                i += 1;
            }
        }

        steps.push(
            makeStep(
                "All revisions equal: return 0",
                "Both streams reached EOF with no differing or non-zero trailing revisions.",
                {
                    version1: v1.str, version2: v2.str, toks1, toks2,
                    idx: null, phase: "done", hasRev1: false, hasRev2: false, rev1: null, rev2: null,
                    cmpSign: "=", result: 0, done: true, compared: new Map(compared),
                    badgeText: "EQUAL (0)", badgeTone: "emerald", badgeIcon: "check",
                    exprText: "return 0", actionColor: PALETTE.emerald,
                }
            )
        );
        Object.assign(steps.at(-1), { result: 0, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
