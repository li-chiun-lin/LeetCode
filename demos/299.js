/**
 * Interactive obsidian atelier SVG stage for LeetCode #299: Bulls and Cows.
 * Grounded strictly in `0/299. Bulls and Cows.md`:
 *   - map<char, int> secretFreq;
 *   - Count pass over secret, Pass 1 (bulls): secret[i] == guess[i],
 *     Pass 2 (cows): secret[i] != guess[i] && secretFreq[guess[i]].
 *   - Return to_string(bulls) + 'A' + to_string(cows) + 'B'.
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
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function renderBullsCowsSvg(snap) {
    const n = snap.secret.length;
    const alignCardY = 58;
    const alignCardH = 178;
    const freqCardY = alignCardY + alignCardH + 12;
    const freqCardH = 152;
    const retY = freqCardY + freqCardH + 12;
    const totalH = retY + 74 + 20;

    const svg = createAtelierCanvas(920, totalH, `Bulls and Cows state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "299. Bulls and Cows",
        subtitle: `|  secret = "${snap.secret}"  |  guess = "${snap.guess}"`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Parallel Digit Alignment Card
    drawCard(svg, 32, alignCardY, 856, alignCardH);
    svg.appendChild(svgEl("text", { x: 52, y: alignCardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, snap.passLabel));

    // Row labels
    const gap = n <= 6 ? 18 : n <= 10 ? 10 : 6;
    const availW = 684;
    const tileW = Math.min(64, Math.floor((availW - (n - 1) * gap) / n));
    const tileH = 44;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = 154 + (availW - totalW) / 2;
    const secY = alignCardY + 42;
    const gueY = alignCardY + 114;

    svg.appendChild(svgEl("text", { x: 52, y: secY + tileH / 2, fill: PALETTE.indigo, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "secret[i]"));
    svg.appendChild(svgEl("text", { x: 52, y: gueY + tileH / 2, fill: PALETTE.tealBright, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "guess[i]"));

    for (let i = 0; i < n; i += 1) {
        const x = startX + i * (tileW + gap);
        const cx = x + tileW / 2;
        const isActive = snap.activeIdx === i;
        const status = snap.colStatus[i]; // "bull" | "cow" | "miss" | "pending"

        // Vertical connector between secret[i] and guess[i]
        const lineColor = status === "bull" ? PALETTE.emerald : status === "cow" ? PALETTE.brass : isActive ? PALETTE.crimson : PALETTE.border;
        const lineW = status === "bull" || status === "cow" || isActive ? 2.4 : 1.1;
        svg.appendChild(svgEl("line", { x1: cx, y1: secY + tileH + 2, x2: cx, y2: gueY - 2, stroke: lineColor, "stroke-width": lineW, "stroke-dasharray": status === "pending" && !isActive ? "3 3" : null }));

        if (status === "bull") {
            drawPill(svg, cx, (secY + tileH + gueY) / 2, 24, 18, "A", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700 });
        } else if (status === "cow") {
            drawPill(svg, cx, (secY + tileH + gueY) / 2, 24, 18, "B", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700 });
        } else if (status === "miss") {
            drawVectorIcon(svg, cx, (secY + tileH + gueY) / 2, "cross", PALETTE.textSubtle, 0.72);
        }

        // secret tile
        let sFill = PALETTE.cardInner;
        let sBorder = PALETTE.borderStrong;
        let sFg = PALETTE.text;
        if (isActive && snap.pass === "count") {
            sFill = PALETTE.indigoBg;
            sBorder = PALETTE.indigo;
            sFg = PALETTE.text;
        } else if (status === "bull") {
            sFill = PALETTE.emeraldBg;
            sBorder = PALETTE.emerald;
            sFg = PALETTE.emerald;
        } else if (isActive) {
            sFill = PALETTE.brassBg;
            sBorder = PALETTE.brass;
            sFg = PALETTE.brassBright;
        }
        svg.appendChild(svgEl("rect", { x, y: secY, width: tileW, height: tileH, rx: 9, fill: sFill, stroke: sBorder, "stroke-width": isActive || status === "bull" ? 2.0 : 1.3 }));
        svg.appendChild(svgEl("text", { x: cx, y: secY + tileH / 2, fill: sFg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.secret[i], tileW - 8, 18, 11, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.secret[i]));

        // guess tile
        let gFill = PALETTE.cardInner;
        let gBorder = PALETTE.borderStrong;
        let gFg = PALETTE.textMuted;
        if (status === "bull") {
            gFill = PALETTE.emeraldBg;
            gBorder = PALETTE.emerald;
            gFg = PALETTE.emerald;
        } else if (status === "cow") {
            gFill = PALETTE.brassBg;
            gBorder = PALETTE.brass;
            gFg = PALETTE.brassBright;
        } else if (isActive && snap.pass !== "count") {
            gFill = PALETTE.crimsonBg;
            gBorder = PALETTE.crimson;
            gFg = PALETTE.crimsonBright;
        } else if (status === "miss") {
            gBorder = PALETTE.border;
            gFg = PALETTE.textSubtle;
        }
        svg.appendChild(svgEl("rect", { x, y: gueY, width: tileW, height: tileH, rx: 9, fill: gFill, stroke: gBorder, "stroke-width": isActive || status === "bull" || status === "cow" ? 2.0 : 1.3 }));
        svg.appendChild(svgEl("text", { x: cx, y: gueY + tileH / 2, fill: gFg, "font-family": FONT_MONO, "font-size": fitFontSize(snap.guess[i], tileW - 8, 18, 11, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, snap.guess[i]));

        // index below
        svg.appendChild(svgEl("text", { x: cx, y: gueY + tileH + 12, fill: isActive ? PALETTE.brassBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.5, "font-weight": isActive ? 700 : 400, "text-anchor": "middle", "dominant-baseline": "central" }, `${i}`));
    }

    // 2. secretFreq Bar / Bucket Card
    drawCard(svg, 32, freqCardY, 856, freqCardH);
    svg.appendChild(svgEl("text", { x: 52, y: freqCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 13.5, "font-weight": 700, "dominant-baseline": "central" }, "secretFreq"));
    svg.appendChild(svgEl("text", { x: 146, y: freqCardY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, "(std::map<char, int> sorted by digit)"));

    const keys = snap.freqKeys;
    const maxCnt = Math.max(1, snap.maxFreq);
    const kCount = Math.max(1, keys.length);
    const bGap = 14;
    const bW = Math.min(72, Math.floor((790 - (kCount - 1) * bGap) / kCount));
    const bRowW = kCount * bW + (kCount - 1) * bGap;
    const bStartX = (920 - bRowW) / 2;
    const barBaseY = freqCardY + freqCardH - 34;
    const barMaxH = 66;

    keys.forEach((ch, idx) => {
        const cnt = snap.freq[ch] ?? 0;
        const bx = bStartX + idx * (bW + bGap);
        const bcx = bx + bW / 2;
        const isDelta = snap.deltaKey === ch;
        const h = cnt > 0 ? Math.max(10, Math.round((cnt / maxCnt) * barMaxH)) : 4;
        const barFill = isDelta ? (snap.deltaText === "+1" ? PALETTE.indigo : PALETTE.brass) : cnt > 0 ? PALETTE.teal : PALETTE.border;

        // Track background
        svg.appendChild(svgEl("rect", { x: bx, y: barBaseY - barMaxH, width: bW, height: barMaxH, rx: 8, fill: PALETTE.cardInner, stroke: isDelta ? barFill : PALETTE.border, "stroke-width": isDelta ? 1.8 : 1.1 }));
        // Filled level
        svg.appendChild(svgEl("rect", { x: bx + 6, y: barBaseY - h, width: bW - 12, height: h, rx: 4, fill: barFill }));
        // Count label
        svg.appendChild(svgEl("text", { x: bcx, y: barBaseY - h - 10, fill: isDelta ? PALETTE.brassBright : cnt > 0 ? PALETTE.text : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `${cnt}`));
        // Digit key
        svg.appendChild(svgEl("text", { x: bcx, y: barBaseY + 16, fill: isDelta ? PALETTE.brassBright : PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 12, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, `'${ch}'`));

        if (isDelta && snap.deltaText) {
            drawPill(svg, bcx, barBaseY - barMaxH - 12, 34, 18, snap.deltaText, {
                fill: snap.deltaText === "+1" ? PALETTE.indigoBg : PALETTE.brassBg,
                border: snap.deltaText === "+1" ? PALETTE.indigo : PALETTE.brass,
                fg: snap.deltaText === "+1" ? PALETTE.indigo : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
                fontWeight: 700,
            });
        }
    });

    // 3. Return Card
    const retCy = retY + 37;
    const done = snap.pass === "done";
    drawCard(svg, 32, retY, 856, 74, done ? PALETTE.emerald : PALETTE.border, done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "HINT"));

    drawPill(svg, 182, retCy, 128, 34, `bulls = ${snap.bulls} A`, {
        fill: PALETTE.emeraldBg,
        border: PALETTE.emerald,
        fg: PALETTE.emerald,
        fontFamily: FONT_MONO,
        fontSize: 13,
        fontWeight: 700,
    });
    drawPill(svg, 328, retCy, 128, 34, `cows = ${snap.cows} B`, {
        fill: PALETTE.brassBg,
        border: PALETTE.brass,
        fg: PALETTE.brassBright,
        fontFamily: FONT_MONO,
        fontSize: 13,
        fontWeight: 700,
    });

    const hintStr = `"${snap.bulls}A${snap.cows}B"`;
    drawPill(svg, 514, retCy, Math.max(122, estTextWidth(hintStr, 17, true) + 48), 38, hintStr, {
        fill: done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: done ? PALETTE.emerald : PALETTE.text,
        fontFamily: FONT_MONO,
        fontSize: 17,
        fontWeight: 700,
        icon: done ? "check" : null,
        strokeWidth: 1.6,
    });

    svg.appendChild(svgEl("text", { x: 868, y: retCy, fill: snap.rightColor, "font-family": FONT_MONO, "font-size": fitFontSize(snap.rightNote, 260, 11, 8.8, true), "text-anchor": "end", "dominant-baseline": "central" }, snap.rightNote));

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
                    host.appendChild(renderBullsCowsSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 299,
    title: "299. Bulls and Cows",
    subtitle: "Build `secretFreq` over `secret`, match exact bulls first to consume counts, then match misplaced cows.",
    stageOnly: true,
    presets: [
        { name: "Example 1", input: { secret: "1807", guess: "7810" } },
        { name: "Example 2 (Dupes)", input: { secret: "1123", guess: "0111" } },
        { name: "All Bulls", input: { secret: "4295", guess: "4295" } },
        { name: "All Cows", input: { secret: "11223344", guess: "22114433" } },
    ],
    fields: [
        { key: "secret", label: "secret (digits 0-9)", type: "text", placeholder: "1807" },
        { key: "guess", label: "guess (same length, digits 0-9)", type: "text", placeholder: "7810" },
    ],
    code: [
        "string getHint(string secret, string guess) {",
        "    map<char, int> secretFreq;",
        "    for (char ch : secret)",
        "        ++secretFreq[ch];",
        "    int bulls = 0, cows = 0;",
        "    for (int i = 0; i < secret.size(); ++i) {",
        "        if (secret[i] == guess[i]) {",
        "            ++bulls;",
        "            --secretFreq[guess[i]];",
        "        }",
        "    }",
        "    for (int i = 0; i < secret.size(); ++i) {",
        "        if (secret[i] != guess[i] && secretFreq[guess[i]]) {",
        "            ++cows;",
        "            --secretFreq[guess[i]];",
        "        }",
        "    }",
        "    return to_string(bulls) + 'A' + to_string(cows) + 'B';",
        "}",
    ],
    randomInput() {
        const len = 4 + Math.floor(Math.random() * 5);
        const secret = Array.from({ length: len }, () => String(Math.floor(Math.random() * 6))).join("");
        const guess = Array.from({ length: len }, () => String(Math.floor(Math.random() * 6))).join("");
        return { secret, guess };
    },
    trace(input) {
        const secret = String(input?.secret ?? "").trim();
        const guess = String(input?.guess ?? "").trim();
        if (!/^\d+$/.test(secret) || !/^\d+$/.test(guess)) {
            throw new Error("Both secret and guess must contain digits 0-9 only.");
        }
        if (secret.length !== guess.length) {
            throw new Error("secret and guess must have the same length.");
        }
        if (secret.length < 1 || secret.length > 14) {
            throw new Error("Please use strings of length 1 to 14 for clear visualization.");
        }

        const n = secret.length;
        const keySet = new Set([...secret, ...guess]);
        const freqKeys = [...keySet].sort();
        const freq = {};
        freqKeys.forEach((k) => (freq[k] = 0));

        const colStatus = Array(n).fill("pending");
        let bulls = 0;
        let cows = 0;
        let maxFreq = 1;
        const steps = [];

        // Pass 0: count secret
        for (let i = 0; i < n; i += 1) {
            const ch = secret[i];
            freq[ch] += 1;
            maxFreq = Math.max(maxFreq, freq[ch]);
            steps.push(
                makeStep(
                    `Count secret[${i}] = '${ch}'`,
                    `Increment \`secretFreq['${ch}']\` to ${freq[ch]}.`,
                    {
                        secret,
                        guess,
                        pass: "count",
                        passLabel: "PASS 0: BUILD secretFreq FROM secret",
                        activeIdx: i,
                        colStatus: colStatus.slice(),
                        freq: { ...freq },
                        freqKeys,
                        maxFreq,
                        deltaKey: ch,
                        deltaText: "+1",
                        bulls,
                        cows,
                        badgeText: `COUNT '${ch}'`,
                        badgeTone: "indigo",
                        badgeIcon: "down",
                        rightNote: `i = ${i} / ${n - 1}`,
                        rightColor: PALETTE.textMuted,
                    }
                )
            );
        }

        // Pass 1: bulls
        for (let i = 0; i < n; i += 1) {
            if (secret[i] === guess[i]) {
                colStatus[i] = "bull";
                bulls += 1;
                freq[guess[i]] -= 1;
                steps.push(
                    makeStep(
                        `Bull at i = ${i}: '${secret[i]}' == '${guess[i]}'`,
                        `Exact match! Increment \`bulls\` to ${bulls} and decrement \`secretFreq['${guess[i]}']\` to ${freq[guess[i]]}.`,
                        {
                            secret,
                            guess,
                            pass: "bulls",
                            passLabel: "PASS 1: MATCH EXACT BULLS (secret[i] == guess[i])",
                            activeIdx: i,
                            colStatus: colStatus.slice(),
                            freq: { ...freq },
                            freqKeys,
                            maxFreq,
                            deltaKey: guess[i],
                            deltaText: "-1",
                            bulls,
                            cows,
                            badgeText: "BULL (A)",
                            badgeTone: "emerald",
                            badgeIcon: "check",
                            rightNote: `bulls = ${bulls}`,
                            rightColor: PALETTE.emerald,
                        }
                    )
                );
            } else {
                steps.push(
                    makeStep(
                        `Pass 1, i = ${i}: not a bull`,
                        `\`secret[${i}] = '${secret[i]}'\` != \`guess[${i}] = '${guess[i]}'\`; defer to cows pass.`,
                        {
                            secret,
                            guess,
                            pass: "bulls",
                            passLabel: "PASS 1: MATCH EXACT BULLS (secret[i] == guess[i])",
                            activeIdx: i,
                            colStatus: colStatus.slice(),
                            freq: { ...freq },
                            freqKeys,
                            maxFreq,
                            deltaKey: null,
                            deltaText: null,
                            bulls,
                            cows,
                            badgeText: "CHECK BULL",
                            badgeTone: "neutral",
                            badgeIcon: null,
                            rightNote: `skip for Pass 2`,
                            rightColor: PALETTE.textSubtle,
                        }
                    )
                );
            }
        }

        // Pass 2: cows
        for (let i = 0; i < n; i += 1) {
            if (colStatus[i] === "bull") continue;
            const gch = guess[i];
            if (freq[gch] > 0) {
                colStatus[i] = "cow";
                cows += 1;
                freq[gch] -= 1;
                steps.push(
                    makeStep(
                        `Cow at i = ${i}: '${gch}' available`,
                        `\`secretFreq['${gch}'] > 0\` — increment \`cows\` to ${cows} and decrement \`secretFreq['${gch}']\` to ${freq[gch]}.`,
                        {
                            secret,
                            guess,
                            pass: "cows",
                            passLabel: "PASS 2: MATCH MISPLACED COWS (secretFreq[guess[i]] > 0)",
                            activeIdx: i,
                            colStatus: colStatus.slice(),
                            freq: { ...freq },
                            freqKeys,
                            maxFreq,
                            deltaKey: gch,
                            deltaText: "-1",
                            bulls,
                            cows,
                            badgeText: "COW (B)",
                            badgeTone: "brass",
                            badgeIcon: "check",
                            rightNote: `cows = ${cows}`,
                            rightColor: PALETTE.brassBright,
                        }
                    )
                );
            } else {
                colStatus[i] = "miss";
                steps.push(
                    makeStep(
                        `Miss at i = ${i}: '${gch}' exhausted`,
                        `\`secretFreq['${gch}'] == 0\` — no unmatched occurrence left.`,
                        {
                            secret,
                            guess,
                            pass: "cows",
                            passLabel: "PASS 2: MATCH MISPLACED COWS (secretFreq[guess[i]] > 0)",
                            activeIdx: i,
                            colStatus: colStatus.slice(),
                            freq: { ...freq },
                            freqKeys,
                            maxFreq,
                            deltaKey: gch,
                            deltaText: null,
                            bulls,
                            cows,
                            badgeText: "MISS",
                            badgeTone: "crimson",
                            badgeIcon: "cross",
                            rightNote: `secretFreq['${gch}'] == 0`,
                            rightColor: PALETTE.crimsonBright,
                        }
                    )
                );
            }
        }

        steps.push(
            makeStep(
                `Return "${bulls}A${cows}B"`,
                `All positions scored: ${bulls} bull${bulls === 1 ? "" : "s"} and ${cows} cow${cows === 1 ? "" : "s"}.`,
                {
                    secret,
                    guess,
                    pass: "done",
                    passLabel: "ALL PASSES COMPLETE",
                    activeIdx: null,
                    colStatus: colStatus.slice(),
                    freq: { ...freq },
                    freqKeys,
                    maxFreq,
                    deltaKey: null,
                    deltaText: null,
                    bulls,
                    cows,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    rightNote: `O(n) time  |  O(1) space`,
                    rightColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: `${bulls}A${cows}B`, computationComplete: true });
        return steps;
    },
};
