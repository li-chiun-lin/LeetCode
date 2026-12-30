/**
 * Bespoke obsidian atelier SVG stage for LeetCode #179: Largest Number.
 * Grounded strictly in `0/179. Largest Number.md`:
 *   - compareConcat(a, b): return a + b > b + a;
 *   - Convert ints to strings in numStrs, sort using compareConcat
 *   - Concatenate into result; if (result[0] == '0') return "0";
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

function renderLargestNumSvg(snap) {
    const arrY = 58;
    const arrH = 128;
    const duelY = arrY + arrH + 12;
    const duelH = 152;
    const resY = duelY + duelH + 12;
    const resH = 88;
    const totalH = resY + resH + 22;

    const svg = createAtelierCanvas(920, totalH, `Largest Number state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "179. Largest Number",
        subtitle: `|  Custom order: a + b > b + a`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // Top Card: numStrs Array
    drawCard(svg, 32, arrY, 856, arrH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: arrY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" }, "numStrs"));
    svg.appendChild(svgEl("text", { x: 122, y: arrY + 20, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 11, "dominant-baseline": "central" }, `(${snap.numStrs.length} strings)`));

    const n = snap.numStrs.length;
    const gap = n <= 6 ? 18 : 10;
    const tileW = Math.min(112, Math.floor((808 - (n - 1) * gap) / n));
    const tileH = 54;
    const totalW = n * tileW + (n - 1) * gap;
    const startX = (920 - totalW) / 2;
    const ty = arrY + 46;

    for (let i = 0; i < n; i += 1) {
        const x = startX + i * (tileW + gap);
        const isA = snap.idxA === i;
        const isB = snap.idxB === i;
        const isSorted = snap.sortedCount !== null && i < snap.sortedCount;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.4;

        if (snap.done) {
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 1.9;
        } else if (isA) {
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: ty - 3.5, width: tileW + 7, height: tileH + 7, rx: 12, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 3.5 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brassBright;
            fg = PALETTE.brassBright;
            bw = 2.2;
        } else if (isB) {
            svg.appendChild(svgEl("rect", { x: x - 3.5, y: ty - 3.5, width: tileW + 7, height: tileH + 7, rx: 12, fill: "none", stroke: PALETTE.tealGlow, "stroke-width": 3.5 }));
            fill = PALETTE.tealBg;
            border = PALETTE.tealBright;
            fg = PALETTE.tealBright;
            bw = 2.2;
        } else if (isSorted) {
            fill = PALETTE.indigoBg;
            border = PALETTE.indigo;
            fg = PALETTE.text;
        }

        drawCard(svg, x, ty, tileW, tileH, border, bw, fill, 9);
        const txt = `"${snap.numStrs[i]}"`;
        svg.appendChild(
            svgEl("text", { x: x + tileW / 2, y: ty + tileH / 2, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(txt, tileW - 14, 16, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, txt)
        );
        svg.appendChild(
            svgEl("text", { x: x + tileW / 2, y: ty + tileH + 14, fill: isA ? PALETTE.brassBright : isB ? PALETTE.tealBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, isA ? `a [${i}]` : isB ? `b [${i}]` : `${i}`)
        );
    }

    // Middle Card: Pairwise Concatenation Duel
    drawCard(svg, 32, duelY, 856, duelH);
    svg.appendChild(svgEl("text", { x: 52, y: duelY + 20, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PAIRWISE COMPARATOR:  compareConcat(a, b)"));

    if (snap.cmpA !== null && snap.cmpB !== null) {
        const ab = snap.cmpA + snap.cmpB;
        const ba = snap.cmpB + snap.cmpA;
        const aWins = ab > ba;
        const tie = ab === ba;
        let diffIdx = -1;
        for (let k = 0; k < ab.length; k += 1) {
            if (ab[k] !== ba[k]) {
                diffIdx = k;
                break;
            }
        }

        const drawDuelBox = (bx, label, s1, s2, c1, c2, isWin, isTie) => {
            const bw = 368;
            const bh = 74;
            const by = duelY + 40;
            const border = isTie ? PALETTE.indigo : isWin ? PALETTE.emerald : PALETTE.crimson;
            const fill = isTie ? PALETTE.indigoBg : isWin ? PALETTE.emeraldBg : PALETTE.crimsonBg;
            if (isWin) {
                svg.appendChild(svgEl("rect", { x: bx - 3, y: by - 3, width: bw + 6, height: bh + 6, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 3.5 }));
            }
            drawCard(svg, bx, by, bw, bh, border, isWin ? 2 : 1.4, fill, 10);
            svg.appendChild(svgEl("text", { x: bx + 16, y: by + 18, fill: isTie ? PALETTE.indigo : isWin ? PALETTE.emerald : PALETTE.crimsonBright, "font-family": FONT_MONO, "font-size": 11, "font-weight": 700, "dominant-baseline": "central" }, label));

            if (isWin) {
                drawPill(svg, bx + bw - 54, by + 18, 78, 20, "LARGER", { fill: PALETTE.emeraldGlow, border: PALETTE.emerald, fg: PALETTE.emerald, icon: "check", iconScale: 0.72, fontSize: 9.2 });
            } else if (isTie) {
                drawPill(svg, bx + bw - 48, by + 18, 66, 20, "EQUAL", { fill: PALETTE.indigoBg, border: PALETTE.indigo, fg: PALETTE.indigo, fontSize: 9.2 });
            }

            const full = s1 + s2;
            const fSize = fitFontSize(full, bw - 40, 22, 11, true);
            const tEl = svgEl("text", { x: bx + bw / 2, y: by + 48, "font-family": FONT_MONO, "font-size": fSize, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" });
            for (let idx = 0; idx < full.length; idx += 1) {
                const isFirst = idx < s1.length;
                const isDiff = idx === diffIdx;
                tEl.appendChild(
                    svgEl(
                        "tspan",
                        {
                            fill: isDiff ? (isWin ? PALETTE.emerald : PALETTE.crimsonBright) : isFirst ? c1 : c2,
                            "text-decoration": isDiff ? "underline" : null,
                        },
                        full[idx]
                    )
                );
            }
            svg.appendChild(tEl);
        };

        drawDuelBox(52, `a + b  ("${snap.cmpA}" + "${snap.cmpB}")`, snap.cmpA, snap.cmpB, PALETTE.brassBright, PALETTE.tealBright, aWins, tie);
        svg.appendChild(svgEl("text", { x: 460, y: duelY + 77, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": 20, "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, aWins ? ">" : tie ? "=" : "<"));
        drawDuelBox(500, `b + a  ("${snap.cmpB}" + "${snap.cmpA}")`, snap.cmpB, snap.cmpA, PALETTE.tealBright, PALETTE.brassBright, !aWins && !tie, tie);

        svg.appendChild(
            svgEl(
                "text",
                { x: 460, y: duelY + 132, fill: aWins ? PALETTE.emerald : tie ? PALETTE.indigo : PALETTE.brassBright, "font-family": FONT_MONO, "font-size": fitFontSize(snap.duelNote, 800, 12, 9.5, true), "text-anchor": "middle", "dominant-baseline": "central" },
                snap.duelNote
            )
        );
    } else {
        drawCard(svg, 52, duelY + 42, 816, 68, PALETTE.border, 1.2, PALETTE.cardInner, 9);
        svg.appendChild(
            svgEl("text", { x: 460, y: duelY + 76, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": fitFontSize(snap.duelNote, 780, 13, 9.5, true), "text-anchor": "middle", "dominant-baseline": "central" }, snap.duelNote)
        );
    }

    // Bottom Card: Concatenated Result & Leading-Zero Guard
    drawCard(svg, 32, resY, 856, resH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: resY + 24, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RESULT CONCATENATION"));
    if (snap.zeroGuard) {
        drawPill(svg, 764, resY + 24, 198, 22, `result[0] == '0' -> "0"`, {
            fill: PALETTE.brassBg, border: PALETTE.brass, fg: PALETTE.brassBright, fontFamily: FONT_MONO, fontSize: 10, fontWeight: 700,
        });
    }

    const resStr = snap.resultText ? `"${snap.resultText}"` : "(waiting for sort)";
    const resPillW = Math.min(808, Math.max(180, Math.ceil(estTextWidth(resStr, 20, true) + 52)));
    drawPill(svg, 460, resY + 56, resPillW, 38, resStr, {
        fill: snap.done ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: snap.done ? PALETTE.emerald : PALETTE.borderStrong,
        fg: snap.done ? PALETTE.emerald : PALETTE.textSubtle,
        fontFamily: FONT_MONO,
        fontSize: fitFontSize(resStr, resPillW - 44, 20, 10, true),
        fontWeight: 700,
        icon: snap.done ? "check" : null,
    });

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
                    host.appendChild(renderLargestNumSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 179,
    title: "179. Largest Number",
    subtitle:
        "Converts integers to strings and sorts with `compareConcat(a, b)` returning `a + b > b + a`, then guards against all zeros.",
    stageOnly: true,
    presets: [
        { name: "Example 2", input: { nums: [3, 30, 34, 5, 9] } },
        { name: "Example 1", input: { nums: [10, 2] } },
        { name: "All Zeros", input: { nums: [0, 0, 0] } },
        { name: "Prefix Clash", input: { nums: [12, 121, 9, 98] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (non-negative integers, comma-separated)",
            type: "array",
            placeholder: "3, 30, 34, 5, 9",
        },
    ],
    code: [
        "bool compareConcat(string& a, string& b) {",
        "    return a + b > b + a;",
        "}",
        "string largestNumber(vector<int>& nums) {",
        "    int count = nums.size();",
        "    vector<string> numStrs(count);",
        "    for (int i = 0; i < count; ++i)",
        "        numStrs[i] = to_string(nums[i]);",
        "    sort(numStrs.begin(), numStrs.end(), compareConcat);",
        "    string result = \"\";",
        "    for (int i = 0; i < count; ++i)",
        "        result += numStrs[i];",
        "    if (result[0] == '0')",
        "        return \"0\";",
        "    return result;",
        "}",
    ],
    randomInput() {
        const len = 4 + Math.floor(Math.random() * 4);
        const pool = [0, 1, 2, 3, 5, 9, 10, 12, 20, 30, 34, 45, 50, 82, 91, 98, 121, 303, 909];
        const nums = Array.from({ length: len }, () => pool[Math.floor(Math.random() * pool.length)]);
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 10) {
            throw new Error("nums must contain between 1 and 10 non-negative integers.");
        }
        if (!nums.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("All elements in nums must be non-negative integers.");
        }

        const numStrs = nums.map(String);
        const steps = [];

        steps.push(
            makeStep(
                "Convert nums to string vector numStrs",
                `Created ${numStrs.length} strings; sort using compareConcat(a, b) = (a + b > b + a).`,
                {
                    numStrs: numStrs.slice(),
                    idxA: null, idxB: null, sortedCount: 0,
                    cmpA: null, cmpB: null,
                    duelNote: "Ready to sort with custom concatenation comparator",
                    resultText: "",
                    zeroGuard: false,
                    done: false,
                    badgeText: "INIT", badgeTone: "neutral", badgeIcon: null,
                }
            )
        );

        // Trace pairwise insertion sort using exact compareConcat(a, b) = (a + b > b + a)
        for (let i = 1; i < numStrs.length; i += 1) {
            let j = i;
            while (j > 0) {
                const a = numStrs[j];
                const b = numStrs[j - 1];
                const ab = a + b;
                const ba = b + a;
                const swap = ab > ba;

                steps.push(
                    makeStep(
                        `Compare "${a}" vs "${b}"`,
                        swap ? `"${ab}" > "${ba}" -> move "${a}" before "${b}".` : `"${ab}" <= "${ba}" -> keep order.`,
                        {
                            numStrs: numStrs.slice(),
                            idxA: j, idxB: j - 1, sortedCount: i + 1,
                            cmpA: a, cmpB: b,
                            duelNote: swap
                                ? `compareConcat("${a}", "${b}") = true  ->  swap "${a}" left of "${b}"`
                                : `compareConcat("${a}", "${b}") = false ->  "${b}" stays ahead`,
                            resultText: numStrs.join(""),
                            zeroGuard: false,
                            done: false,
                            badgeText: swap ? "SWAP" : "KEEP",
                            badgeTone: swap ? "emerald" : "brass",
                            badgeIcon: swap ? "left" : "check",
                        }
                    )
                );

                if (!swap) break;
                const tmp = numStrs[j];
                numStrs[j] = numStrs[j - 1];
                numStrs[j - 1] = tmp;
                j -= 1;
            }
        }

        const joined = numStrs.join("");
        const isZero = joined[0] === "0";
        const finalRes = isZero ? "0" : joined;

        steps.push(
            makeStep(
                `Return "${finalRes}"`,
                isZero ? `Leading character is '0', so collapse "${joined}" to "0".` : `Concatenate sorted strings in order: "${finalRes}".`,
                {
                    numStrs: numStrs.slice(),
                    idxA: null, idxB: null, sortedCount: numStrs.length,
                    cmpA: null, cmpB: null,
                    duelNote: isZero
                        ? `Sorted concatenation "${joined}" starts with '0' -> return "0"`
                        : `Sorted order finalized -> concatenated result is "${finalRes}"`,
                    resultText: finalRes,
                    zeroGuard: isZero,
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                }
            )
        );

        Object.assign(steps.at(-1), { result: finalRes, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
