/**
 * Bespoke obsidian atelier SVG visualization for LeetCode #204: Count Primes.
 * Grounded strictly in `0/204. Count Primes.md`:
 *   vector<bool> isPrime(n, true);
 *   for (int i = 2; i * i < n; ++i)
 *       if (isPrime[i])
 *           for (int j = i * i; j < n; j += i)
 *               isPrime[j] = false;
 *   int primeCount = 0;
 *   for (int i = 2; i < n; ++i)
 *       if (isPrime[i]) ++primeCount;
 *   return primeCount;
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

function renderSieveSvg(snap) {
    const {
        n,
        isPrime,
        phase,
        activePrime,
        activeComposite,
        justMarkedSet,
        primeCount,
        badgeText,
        badgeTone,
        badgeIcon,
        actionText,
        actionColor,
    } = snap;

    const cols = n <= 16 ? 8 : n <= 50 ? 10 : 12;
    const rows = Math.max(1, Math.ceil(n / cols));
    const cellGap = n <= 50 ? 7 : 5;
    const gridInnerW = 816;
    const cellW = Math.min(82, Math.floor((gridInnerW - (cols - 1) * cellGap) / cols));
    const cellH = rows <= 3 ? 44 : rows <= 6 ? 36 : rows <= 8 ? 30 : 25;
    const gridH = rows * cellH + (rows - 1) * cellGap;
    const gridCardY = 62;
    const gridCardH = Math.max(120, gridH + 74);

    const statusY = gridCardY + gridCardH + 14;
    const totalH = statusY + 86 + 20;

    const svg = createAtelierCanvas(920, totalH, `Count Primes sieve state: ${badgeText}`);

    drawAtelierHeader(svg, {
        title: "204. Count Primes",
        subtitle: `|  n = ${n}  |  Sieve of Eratosthenes`,
        badgeText,
        badgeTone,
        badgeIcon,
    });

    // 1. Sieve Grid Card
    drawCard(svg, 32, gridCardY, 856, gridCardH, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: gridCardY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "isPrime[0 .. n-1]")
    );

    // Legend pills
    drawPill(svg, 560, gridCardY + 20, 74, 20, "prime i", { fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontSize: 9.5 });
    drawPill(svg, 646, gridCardY + 20, 82, 20, "marked", { fill: PALETTE.crimsonBg, border: PALETTE.crimson, fg: PALETTE.crimsonBright, fontSize: 9.5 });
    drawPill(svg, 738, gridCardY + 20, 76, 20, "prime", { fill: PALETTE.emeraldBg, border: PALETTE.emerald, fg: PALETTE.emerald, fontSize: 9.5 });
    drawPill(svg, 826, gridCardY + 20, 82, 20, `0,1 skip`, { fill: PALETTE.cardInner, border: PALETTE.border, fg: PALETTE.textSubtle, fontSize: 9.5 });

    if (n === 0) {
        svg.appendChild(
            svgEl("text", { x: 460, y: gridCardY + 76, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 13, "text-anchor": "middle", "dominant-baseline": "central" }, "empty sieve (n = 0)  ->  0 primes")
        );
    } else {
        const totalGridW = cols * cellW + (cols - 1) * cellGap;
        const startX = (920 - totalGridW) / 2;
        const startY = gridCardY + 46;

        for (let idx = 0; idx < n; idx += 1) {
            const r = Math.floor(idx / cols);
            const c = idx % cols;
            const x = startX + c * (cellW + cellGap);
            const y = startY + r * (cellH + cellGap);
            const cx = x + cellW / 2;
            const cy = y + cellH / 2;

            const isIgnored = idx < 2;
            const isCurPrime = activePrime === idx && phase === "sieve";
            const isCurComp = activeComposite === idx || justMarkedSet.has(idx);
            const isMarked = !isIgnored && !isPrime[idx];
            const isConfirmedPrime = !isIgnored && isPrime[idx] && phase === "done";
            const isCountedPrime = !isIgnored && isPrime[idx] && phase === "count" && activePrime !== null && idx <= activePrime;

            let fill = PALETTE.cardInner;
            let border = PALETTE.borderStrong;
            let fg = PALETTE.text;
            let bw = 1.2;

            if (isIgnored) {
                fill = "#0b1016";
                border = PALETTE.border;
                fg = PALETTE.textSubtle;
            } else if (isCurPrime) {
                svg.appendChild(svgEl("rect", { x: x - 2.5, y: y - 2.5, width: cellW + 5, height: cellH + 5, rx: 8, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3 }));
                fill = PALETTE.brassBg;
                border = PALETTE.brass;
                fg = PALETTE.brassBright;
                bw = 2.1;
            } else if (isCurComp) {
                svg.appendChild(svgEl("rect", { x: x - 2, y: y - 2, width: cellW + 4, height: cellH + 4, rx: 8, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 2.8 }));
                fill = PALETTE.crimsonBg;
                border = PALETTE.crimson;
                fg = PALETTE.crimsonBright;
                bw = 1.9;
            } else if (isMarked) {
                fill = "#1b1418";
                border = "#44282d";
                fg = "#94646b";
            } else if (isConfirmedPrime || isCountedPrime) {
                fill = PALETTE.emeraldBg;
                border = PALETTE.emerald;
                fg = PALETTE.emerald;
                bw = 1.5;
            } else {
                fill = PALETTE.tealBg;
                border = "#285858";
                fg = PALETTE.tealBright;
            }

            svg.appendChild(svgEl("rect", { x, y, width: cellW, height: cellH, rx: 6, fill, stroke: border, "stroke-width": bw }));

            const label = String(idx);
            const fSize = cellH <= 26 ? 11 : cellH <= 32 ? 12 : 13.5;
            svg.appendChild(
                svgEl("text", { x: cx, y: cy, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(label, cellW - 8, fSize, 8.5, true), "font-weight": isCurPrime || isConfirmedPrime || isCurComp ? 700 : 500, "text-anchor": "middle", "dominant-baseline": "central" }, label)
            );

            if (isMarked && !isCurComp) {
                svg.appendChild(svgEl("line", { x1: x + 6, y1: y + cellH - 6, x2: x + cellW - 6, y2: y + 6, stroke: PALETTE.crimson, "stroke-width": 1.1, "stroke-opacity": 0.45 }));
            }
        }
    }

    // 2. Bottom Status & Return Card
    drawCard(svg, 32, statusY, 856, 86, phase === "done" ? PALETTE.emerald : PALETTE.border, phase === "done" ? 1.8 : 1.4);

    svg.appendChild(
        svgEl("text", { x: 52, y: statusY + 28, fill: actionColor, "font-family": FONT_MONO, "font-size": fitFontSize(actionText, 570, 13, 9.5, true), "font-weight": 700, "dominant-baseline": "central" }, actionText)
    );
    svg.appendChild(
        svgEl("text", { x: 52, y: statusY + 58, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `Loop bound: i * i < ${n}  |  O(n log log n) time, O(n) space`)
    );

    const countText = phase === "done" ? `return ${primeCount}` : `primeCount = ${primeCount}`;
    const pillW = Math.max(150, countText.length * 10 + 36);
    drawPill(svg, 868 - pillW / 2, statusY + 43, pillW, 40, countText, {
        fill: phase === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: phase === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: phase === "done" ? PALETTE.emerald : PALETTE.tealBright,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        icon: phase === "done" ? "check" : null,
    });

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
                    host.appendChild(renderSieveSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 204,
    title: "204. Count Primes",
    subtitle: "Marks composite multiples starting at `j = i * i` in the Sieve of Eratosthenes, then counts primes strictly less than `n`.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (n = 10)", input: { n: 10 } },
        { name: "Classic Sieve (n = 30)", input: { n: 30 } },
        { name: "Larger Grid (n = 60)", input: { n: 60 } },
        { name: "Edge Case (n = 2)", input: { n: 2 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (0..120)",
            type: "number",
            min: 0,
            max: 120,
            placeholder: "30",
        },
    ],
    randomInput() {
        if (Math.random() < 0.12) {
            return { n: Math.floor(Math.random() * 4) };
        }
        return { n: 10 + Math.floor(Math.random() * 51) };
    },
    code: [
        "int countPrimes(int n) {",
        "    vector<bool> isPrime(n, true);",
        "",
        "    for (int i = 2; i * i < n; ++i) {",
        "        if (isPrime[i]) {",
        "            for (int j = i * i; j < n; j += i) {",
        "                isPrime[j] = false;",
        "            }",
        "        }",
        "    }",
        "",
        "    int primeCount = 0;",
        "    for (int i = 2; i < n; ++i) {",
        "        if (isPrime[i]) ++primeCount;",
        "    }",
        "",
        "    return primeCount;",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 0 || n > 120) {
            throw new Error("n must be an integer between 0 and 120 for clear sieve visualization.");
        }

        const isPrime = Array(n).fill(true);
        const steps = [];
        const fineMode = n <= 45;

        steps.push(
            makeStep(
                `Initialize isPrime[${n}] = true`,
                n <= 2
                    ? `With \`n = ${n}\`, there are no primes strictly less than \`${n}\`.`
                    : `Indices \`0\` and \`1\` are ignored during counting; sieve starts at \`i = 2\`.`,
                { n, i: "-", j: "-", primeCount: 0 },
                {
                    n, isPrime: [...isPrime], phase: "sieve",
                    activePrime: null, activeComposite: null, justMarkedSet: new Set(),
                    primeCount: 0,
                    badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                    actionText: `vector<bool> isPrime(${n}, true);`,
                    actionColor: PALETTE.textMuted,
                }
            )
        );

        for (let i = 2; i * i < n; i += 1) {
            if (!isPrime[i]) continue;

            if (fineMode) {
                steps.push(
                    makeStep(
                        `Prime i = ${i}: sweep from j = ${i * i}`,
                        `\`isPrime[${i}]\` is true. Mark multiples \`j = ${i * i}, ${i * i + i}, ... < ${n}\`.`,
                        { i, startJ: i * i, stride: i },
                        {
                            n, isPrime: [...isPrime], phase: "sieve",
                            activePrime: i, activeComposite: null, justMarkedSet: new Set(),
                            primeCount: 0,
                            badgeText: `PRIME i=${i}`, badgeTone: "brass", badgeIcon: "right",
                            actionText: `Prime i = ${i}: inner loop j = ${i * i}; j < ${n}; j += ${i}`,
                            actionColor: PALETTE.brassBright,
                        }
                    )
                );

                for (let j = i * i; j < n; j += i) {
                    const already = !isPrime[j];
                    isPrime[j] = false;
                    steps.push(
                        makeStep(
                            `Mark j = ${j} (${i} × ${j / i})`,
                            already
                                ? `\`isPrime[${j}]\` was already \`false\`; still set to \`false\`.`
                                : `Crossed out composite \`${j} = ${i} × ${j / i}\`.`,
                            { i, j, wasComposite: already },
                            {
                                n, isPrime: [...isPrime], phase: "sieve",
                                activePrime: i, activeComposite: j, justMarkedSet: new Set([j]),
                                primeCount: 0,
                                badgeText: `MARK ${j}`, badgeTone: "crimson", badgeIcon: "cross",
                                actionText: `isPrime[${j}] = false;  (${i} × ${j / i}${already ? ", already marked" : ""})`,
                                actionColor: PALETTE.crimsonBright,
                            }
                        )
                    );
                }
            } else {
                const markedBatch = new Set();
                let newMarks = 0;
                for (let j = i * i; j < n; j += i) {
                    if (isPrime[j]) newMarks += 1;
                    isPrime[j] = false;
                    markedBatch.add(j);
                }
                steps.push(
                    makeStep(
                        `Prime i = ${i}: marked ${markedBatch.size} multiples`,
                        `Started at \`j = ${i * i}\` with stride \`${i}\`; newly crossed out ${newMarks} composite${newMarks === 1 ? "" : "s"}.`,
                        { i, startJ: i * i, multiples: markedBatch.size, newlyMarked: newMarks },
                        {
                            n, isPrime: [...isPrime], phase: "sieve",
                            activePrime: i, activeComposite: null, justMarkedSet: markedBatch,
                            primeCount: 0,
                            badgeText: `SWEEP i=${i}`, badgeTone: "crimson", badgeIcon: "cross",
                            actionText: `i = ${i}: marked multiples j = ${i * i}, ${i * i + i}, … (${newMarks} new)`,
                            actionColor: PALETTE.crimsonBright,
                        }
                    )
                );
            }
        }

        let primeCount = 0;
        const foundPrimes = [];
        for (let i = 2; i < n; i += 1) {
            if (isPrime[i]) {
                primeCount += 1;
                foundPrimes.push(i);
            }
        }

        steps.push(
            makeStep(
                `Count complete: ${primeCount} prime${primeCount === 1 ? "" : "s"}`,
                foundPrimes.length
                    ? `Primes strictly less than \`${n}\`: ${foundPrimes.slice(0, 18).join(", ")}${foundPrimes.length > 18 ? ", …" : ""}.`
                    : `No primes strictly less than \`${n}\`.`,
                { n, primeCount },
                {
                    n, isPrime: [...isPrime], phase: "done",
                    activePrime: null, activeComposite: null, justMarkedSet: new Set(),
                    primeCount,
                    badgeText: "COMPLETE", badgeTone: "emerald", badgeIcon: "check",
                    actionText: `Counted ${primeCount} prime${primeCount === 1 ? "" : "s"} strictly less than ${n}.`,
                    actionColor: PALETTE.emerald,
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: primeCount, computationComplete: true });
        return steps;
    },
};
