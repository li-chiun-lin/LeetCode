/**
 * Interactive atelier SVG visualization for LeetCode #390: Elimination Game.
 * Grounded strictly in `0/390. Elimination Game.md`:
 *   - bool fromLeft = true; int step = 1; int front = 1;
 *   - while (n > 1) {
 *       if (fromLeft || n % 2 == 1) front += step;
 *       n /= 2;
 *       step *= 2;
 *       fromLeft = !fromLeft;
 *     }
 *   - return front;
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    TONES,
    createAtelierCanvas,
    drawArrowSegment,
    drawAtelierHeader,
    drawCard,
    drawPill,
    estTextWidth,
    fitFontSize,
    svgEl,
} from "../site/atelier_svg.js";

function buildVisibleSequence(front, step, count) {
    const MAX_FULL = 16;
    if (count <= MAX_FULL) {
        const items = [];
        for (let idx = 0; idx < count; idx += 1) {
            items.push({ kind: "val", idx, value: front + idx * step });
        }
        return items;
    }
    const items = [];
    for (let idx = 0; idx < 7; idx += 1) {
        items.push({ kind: "val", idx, value: front + idx * step });
    }
    items.push({ kind: "ellipsis", hidden: count - 14 });
    for (let idx = count - 7; idx < count; idx += 1) {
        items.push({ kind: "val", idx, value: front + idx * step });
    }
    return items;
}

function isEliminatedOnPass(idx, count, fromLeft) {
    if (fromLeft) return idx % 2 === 0;
    return (count - 1 - idx) % 2 === 0;
}

function renderEliminationSvg(snap) {
    const seqItems = buildVisibleSequence(snap.front, snap.step, snap.n);
    const totalH = 516;
    const svg = createAtelierCanvas(920, totalH, `Elimination Game state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "390. Elimination Game",
        subtitle: `|  n₀ = ${snap.originalN}  |  Arithmetic progression tracking`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Sequence Card
    const seqCardY = 60;
    const seqCardH = 166;
    drawCard(svg, 32, seqCardY, 856, seqCardH, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);

    svg.appendChild(
        svgEl(
            "text",
            { x: 52, y: seqCardY + 20, fill: PALETTE.text, "font-family": FONT_MONO, "font-size": 14, "font-weight": 700, "dominant-baseline": "central" },
            snap.phase === "init" ? "Initial Sequence" : snap.done ? "Final Remaining Element" : `Pass ${snap.passNum}`
        )
    );

    const dirColor = snap.fromLeft ? PALETTE.brassBright : PALETTE.indigo;
    const dirFill = snap.fromLeft ? PALETTE.brassBg : PALETTE.indigoBg;
    const dirBorder = snap.fromLeft ? PALETTE.brass : PALETTE.indigo;
    if (!snap.done) {
        drawPill(svg, 782, seqCardY + 20, 172, 24, snap.fromLeft ? "LEFT TO RIGHT" : "RIGHT TO LEFT", {
            fill: dirFill,
            border: dirBorder,
            fg: dirColor,
            fontFamily: FONT_UI,
            fontSize: 10.5,
            icon: snap.fromLeft ? "right" : "left",
            iconScale: 0.82,
        });
    } else {
        drawPill(svg, 782, seqCardY + 20, 150, 24, "SINGLE ELEMENT", {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_UI,
            fontSize: 10.5,
            icon: "check",
            iconScale: 0.82,
        });
    }

    // Direction sweep arrow bar above tiles
    const tileCount = seqItems.length;
    const gap = tileCount <= 9 ? 14 : tileCount <= 13 ? 8 : 5;
    const tileW = Math.min(84, Math.floor((804 - (tileCount - 1) * gap) / tileCount));
    const tileH = 48;
    const rowW = tileCount * tileW + (tileCount - 1) * gap;
    const startX = (920 - rowW) / 2;
    const tileY = seqCardY + 84;

    if (snap.phase === "mark" && !snap.done) {
        const ax0 = snap.fromLeft ? Math.max(58, startX - 6) : Math.min(862, startX + rowW + 6);
        const ax1 = snap.fromLeft ? Math.min(862, startX + rowW + 6) : Math.max(58, startX - 6);
        drawArrowSegment(svg, [ax0, seqCardY + 50], [ax1, seqCardY + 50], dirBorder, { width: 2.2, headLen: 9, headHalfW: 4.8 });
    }

    seqItems.forEach((item, pos) => {
        const x = startX + pos * (tileW + gap);
        const cx = x + tileW / 2;
        const cy = tileY + tileH / 2;

        if (item.kind === "ellipsis") {
            svg.appendChild(
                svgEl("rect", {
                    x,
                    y: tileY + 6,
                    width: tileW,
                    height: tileH - 12,
                    rx: 7,
                    fill: PALETTE.cardInner,
                    stroke: PALETTE.border,
                    "stroke-width": 1.1,
                    "stroke-dasharray": "4 3",
                })
            );
            const ellTxt = `+${item.hidden}`;
            svg.appendChild(
                svgEl(
                    "text",
                    { x: cx, y: cy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10.5, "text-anchor": "middle", "dominant-baseline": "central" },
                    ellTxt
                )
            );
            return;
        }

        const isFront = item.idx === 0;
        const eliminated = snap.phase === "mark" && isEliminatedOnPass(item.idx, snap.n, snap.fromLeft);
        const survivor = snap.phase === "mark" && !eliminated;

        let fill = PALETTE.cardInner;
        let border = PALETTE.borderStrong;
        let fg = PALETTE.text;
        let bw = 1.3;

        if (snap.done) {
            svg.appendChild(svgEl("rect", { x: x - 4, y: tileY - 4, width: tileW + 8, height: tileH + 8, rx: 12, fill: "none", stroke: PALETTE.emeraldGlow, "stroke-width": 4 }));
            fill = PALETTE.emeraldBg;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            bw = 2.2;
        } else if (eliminated) {
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            bw = 1.7;
        } else if (survivor) {
            fill = PALETTE.tealBg;
            border = PALETTE.teal;
            fg = PALETTE.tealBright;
            bw = 1.6;
        } else if (isFront) {
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            bw = 1.8;
        }

        svg.appendChild(svgEl("rect", { x, y: tileY, width: tileW, height: tileH, rx: 9, fill, stroke: border, "stroke-width": bw }));

        const valStr = String(item.value);
        svg.appendChild(
            svgEl(
                "text",
                {
                    x: cx,
                    y: cy,
                    fill: fg,
                    "font-family": FONT_MONO,
                    "font-size": fitFontSize(valStr, tileW - 10, tileCount <= 9 ? 18 : 13, 8.5, true),
                    "font-weight": 700,
                    "text-anchor": "middle",
                    "dominant-baseline": "central",
                },
                valStr
            )
        );

        if (eliminated) {
            svg.appendChild(
                svgEl("line", {
                    x1: x + 6,
                    y1: tileY + tileH - 6,
                    x2: x + tileW - 6,
                    y2: tileY + 6,
                    stroke: PALETTE.crimson,
                    "stroke-width": 1.6,
                    "stroke-opacity": 0.72,
                    "stroke-linecap": "round",
                })
            );
        }

        if (isFront && !snap.done) {
            drawPill(svg, cx, tileY + tileH + 17, 56, 17, "front", {
                fill: eliminated ? PALETTE.crimsonBg : PALETTE.brassBg,
                border: eliminated ? PALETTE.crimson : PALETTE.brass,
                fg: eliminated ? PALETTE.crimsonBright : PALETTE.brassBright,
                fontFamily: FONT_MONO,
                fontSize: 9.5,
                fontWeight: 700,
            });
        } else {
            svg.appendChild(
                svgEl(
                    "text",
                    { x: cx, y: tileY + tileH + 17, fill: eliminated ? PALETTE.crimsonBright : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 9.2, "text-anchor": "middle", "dominant-baseline": "central" },
                    eliminated ? "cut" : "keep"
                )
            );
        }
    });

    // 2. Middle Row: Rule Check Card & Progression State Card
    const midY = 238;
    const midH = 128;

    const condTrue = snap.phase === "mark" ? snap.fromLeft || snap.n % 2 === 1 : snap.lastAdvanced;
    drawCard(svg, 32, midY, 434, midH, snap.phase === "mark" ? (condTrue ? PALETTE.brass : PALETTE.indigo) : PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "FRONT ADVANCE CONDITION")
    );

    const condBoxY = midY + 38;
    drawCard(svg, 50, condBoxY, 398, 42, condTrue && snap.phase !== "init" ? PALETTE.brass : PALETTE.borderStrong, 1.3, PALETTE.cardInner, 8);
    const exprText =
        snap.phase === "init"
            ? "if (fromLeft || n % 2 == 1)  front += step;"
            : snap.phase === "mark"
              ? `fromLeft=${snap.fromLeft}  ||  n%2=${snap.n % 2}  ->  ${condTrue ? "TRUE" : "FALSE"}`
              : snap.lastDetail;
    svg.appendChild(
        svgEl(
            "text",
            {
                x: 249,
                y: condBoxY + 21,
                fill: snap.phase === "mark" ? (condTrue ? PALETTE.brassBright : PALETTE.indigo) : PALETTE.text,
                "font-family": FONT_MONO,
                "font-size": fitFontSize(exprText, 376, 12.5, 9.2, true),
                "font-weight": 700,
                "text-anchor": "middle",
                "dominant-baseline": "central",
            },
            exprText
        )
    );

    const ruleFoot =
        snap.phase === "init"
            ? "Loop runs while n > 1, halving n and doubling step each pass."
            : snap.phase === "mark"
              ? condTrue
                  ? `front moves: ${snap.front} + ${snap.step} = ${snap.front + snap.step}`
                  : `front stays: ${snap.front} (even count, right-to-left)`
              : snap.done
                ? `n == 1 reached; stop loop and return front = ${snap.front}`
                : `Ready for next pass with n = ${snap.n}, step = ${snap.step}`;
    svg.appendChild(
        svgEl("text", { x: 52, y: midY + 104, fill: PALETTE.textMuted, "font-family": FONT_MONO, "font-size": fitFontSize(ruleFoot, 396, 11, 8.8, true), "dominant-baseline": "central" }, ruleFoot)
    );

    // State Card
    drawCard(svg, 482, midY, 406, midH, PALETTE.border, 1.4);
    svg.appendChild(
        svgEl("text", { x: 502, y: midY + 19, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PROGRESSION STATE")
    );

    const statDefs = [
        { label: "front", val: String(snap.front), tone: snap.done ? "emerald" : "brass" },
        { label: "step", val: String(snap.step), tone: "teal" },
        { label: "n", val: String(snap.n), tone: "indigo" },
        { label: "fromLeft", val: String(snap.fromLeft), tone: snap.fromLeft ? "brass" : "indigo" },
    ];
    statDefs.forEach((st, i) => {
        const bx = 500 + i * 94;
        const by = midY + 42;
        const bw = 86;
        const bh = 66;
        const tone = TONES[st.tone];
        drawCard(svg, bx, by, bw, bh, tone.border, 1.3, tone.fill, 8);
        svg.appendChild(
            svgEl("text", { x: bx + bw / 2, y: by + 20, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "middle", "dominant-baseline": "central" }, st.label)
        );
        svg.appendChild(
            svgEl("text", { x: bx + bw / 2, y: by + 44, fill: tone.fg, "font-family": FONT_MONO, "font-size": fitFontSize(st.val, bw - 10, 16, 9.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, st.val)
        );
    });

    // 3. Pass History Strip
    const histY = 378;
    const histH = 44;
    drawCard(svg, 32, histY, 856, histH, PALETTE.border, 1.2);
    svg.appendChild(
        svgEl("text", { x: 52, y: histY + 22, fill: PALETTE.textSubtle, "font-family": FONT_UI, "font-size": 10.5, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "PASSES")
    );

    const hist = snap.history;
    const visibleHist = hist.length <= 7 ? hist : hist.slice(-7);
    let hx = 118;
    if (visibleHist.length === 0) {
        svg.appendChild(svgEl("text", { x: hx, y: histY + 22, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, "none completed yet"));
    } else {
        visibleHist.forEach((h) => {
            const label = `P${h.pass}: ${h.dir} -> f=${h.front}`;
            const pw = Math.min(108, Math.max(88, Math.ceil(estTextWidth(label, 9.6, true) + 16)));
            if (hx + pw > 872) return;
            drawPill(svg, hx + pw / 2, histY + 22, pw, 22, label, {
                fill: h.advanced ? PALETTE.brassBg : PALETTE.indigoBg,
                border: h.advanced ? PALETTE.brass : PALETTE.indigo,
                fg: h.advanced ? PALETTE.brassBright : PALETTE.indigo,
                fontFamily: FONT_MONO,
                fontSize: 9.4,
                fontWeight: 600,
            });
            hx += pw + 6;
        });
    }

    // 4. Return Card
    const retY = 434;
    const retCy = retY + 32;
    drawCard(svg, 32, retY, 856, 64, snap.done ? PALETTE.emerald : PALETTE.border, snap.done ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12.5, "dominant-baseline": "central" }, `lastRemaining(${snap.originalN})`));

    if (snap.done) {
        drawPill(svg, 412, retCy, 150, 36, String(snap.front), {
            fill: PALETTE.emeraldBg,
            border: PALETTE.emerald,
            fg: PALETTE.emerald,
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 700,
            icon: "check",
            iconScale: 0.95,
        });
    } else {
        drawPill(svg, 412, retCy, 132, 34, "running...", {
            fill: PALETTE.cardInner,
            border: PALETTE.borderStrong,
            fg: PALETTE.textSubtle,
            fontFamily: FONT_MONO,
            fontSize: 13,
            fontWeight: 600,
        });
    }

    svg.appendChild(
        svgEl(
            "text",
            { x: 868, y: retCy, fill: snap.done ? PALETTE.emerald : PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11.5, "text-anchor": "end", "dominant-baseline": "central" },
            "O(log n) time  |  O(1) space"
        )
    );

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
                    host.appendChild(renderEliminationSvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 390,
    title: "390. Elimination Game — Arithmetic Progression",
    subtitle:
        "Tracks only `front`, `step`, `n`, and `fromLeft` across alternating passes to find the last surviving integer in $O(\\log n)$ time.",
    stageOnly: true,
    presets: [
        { name: "Example 1 (n=9)", input: { n: 9 } },
        { name: "Power of Two (n=16)", input: { n: 16 } },
        { name: "Small Odd (n=5)", input: { n: 5 } },
        { name: "Large (n=100)", input: { n: 100 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (initial upper bound, 1..1000000000)",
            type: "number",
            min: 1,
            max: 1000000000,
            placeholder: "9",
        },
    ],
    code: [
        "bool fromLeft = true;",
        "int step = 1;",
        "int front = 1;",
        "",
        "while (n > 1) {",
        "    if (fromLeft || n % 2 == 1)",
        "        front += step;",
        "",
        "    n /= 2;",
        "    step *= 2;",
        "    fromLeft = !fromLeft;",
        "}",
        "",
        "return front;",
    ],
    randomInput() {
        const roll = Math.random();
        const n = roll < 0.8 ? 2 + Math.floor(Math.random() * 25) : 26 + Math.floor(Math.random() * 225);
        return { n };
    },
    trace(input) {
        const originalN = input?.n;
        if (!Number.isInteger(originalN) || originalN < 1 || originalN > 1000000000) {
            throw new Error("n must be an integer between 1 and 1,000,000,000.");
        }

        let fromLeft = true;
        let step = 1;
        let front = 1;
        let n = originalN;
        let passNum = 0;
        const history = [];
        const steps = [];

        steps.push(
            makeStep(
                `Initialize: front = 1, step = 1, n = ${n}`,
                "Start with all integers in [1, n] and a left-to-right pass.",
                { fromLeft, step, front, n },
                {
                    originalN,
                    front,
                    step,
                    n,
                    fromLeft,
                    passNum: 0,
                    phase: "init",
                    done: false,
                    badgeText: "READY",
                    badgeTone: "neutral",
                    badgeIcon: null,
                    lastAdvanced: false,
                    lastDetail: "",
                    history: [],
                }
            )
        );

        while (n > 1) {
            passNum += 1;
            const advance = fromLeft || n % 2 === 1;
            const dirLabel = fromLeft ? "L->R" : "R->L";

            steps.push(
                makeStep(
                    `Pass ${passNum} (${dirLabel}): ${advance ? "eliminate front" : "keep front"}`,
                    advance
                        ? `fromLeft=${fromLeft}, n=${n} (${n % 2 === 1 ? "odd" : "even"}) -> front will advance by step=${step}.`
                        : `Right-to-left with even n=${n} -> rightmost is cut, so front=${front} survives.`,
                    { pass: passNum, fromLeft, n, step, front, advance },
                    {
                        originalN,
                        front,
                        step,
                        n,
                        fromLeft,
                        passNum,
                        phase: "mark",
                        done: false,
                        badgeText: advance ? "CUT FRONT" : "KEEP FRONT",
                        badgeTone: advance ? "brass" : "indigo",
                        badgeIcon: fromLeft ? "right" : "left",
                        lastAdvanced: advance,
                        lastDetail: "",
                        history: [...history],
                    }
                )
            );

            const oldFront = front;
            if (advance) {
                front += step;
            }
            n = Math.floor(n / 2);
            step *= 2;
            fromLeft = !fromLeft;

            history.push({ pass: passNum, dir: dirLabel, front, advanced: advance });

            const detail = advance
                ? `front: ${oldFront} -> ${front}  |  n -> ${n}  |  step -> ${step}`
                : `front stays ${front}  |  n -> ${n}  |  step -> ${step}`;

            steps.push(
                makeStep(
                    `After Pass ${passNum}: front = ${front}, n = ${n}, step = ${step}`,
                    `Halved n to ${n}, doubled step to ${step}, flipped fromLeft to ${fromLeft}.`,
                    { pass: passNum, front, n, step, fromLeft },
                    {
                        originalN,
                        front,
                        step,
                        n,
                        fromLeft,
                        passNum,
                        phase: "updated",
                        done: false,
                        badgeText: `n = ${n}`,
                        badgeTone: "teal",
                        badgeIcon: null,
                        lastAdvanced: advance,
                        lastDetail: detail,
                        history: [...history],
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Return ${front}`,
                `Only one element remains (n = 1). The last surviving number is ${front}.`,
                { front, n, step, fromLeft },
                {
                    originalN,
                    front,
                    step,
                    n,
                    fromLeft,
                    passNum,
                    phase: "done",
                    done: true,
                    badgeText: "COMPLETE",
                    badgeTone: "emerald",
                    badgeIcon: "check",
                    lastAdvanced: false,
                    lastDetail: "",
                    history: [...history],
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: front, computationComplete: true });
        return steps;
    },
};
