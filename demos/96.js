import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
    createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(activeLine, title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        activeLine, title, note, vars,
        views: [{
            type: "custom", frameless: true,
            render(host) {
                const H = state.height;
                const ariaLabel = [title, note, ...Object.entries(vars).map(([k, v]) => `${k} = ${v}`)].join(". ");
                const svg = createAtelierCanvas(W, H, ariaLabel);
                const badgeIcon = badgeTone === "emerald" ? "check" : badgeTone === "crimson" ? "cross" : "right";
                drawAtelierHeader(svg, { title: "", subtitle: "", badgeText, badgeTone, badgeIcon, width: W });

                function label(x, y, value, width, color = P.text, size = 16) {
                    const str = String(value);
                    const font = fitFontSize(str, width, size, 10);
                    svg.appendChild(svgEl("text", {
                        x, y, fill: color, "font-size": font, "font-family": FONT_MONO,
                        "font-weight": 600, "text-anchor": "middle", "dominant-baseline": "central",
                        ...(str.length * font * 0.64 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" } : {}),
                    }, str));
                }

                function tile(x, y, w, h, value, tone = "neutral", size = 19) {
                    const ink = TONES[tone];
                    drawCard(svg, x - w / 2, y - h / 2, w, h, ink.border, 1.3, ink.fill, 6);
                    label(x, y, value, w - 6, ink.fg, size);
                }

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
                }

                function metrics(y, entries) {
                    const stride = 864 / entries.length;
                    entries.forEach(([name, value, tone = "teal"], i) => {
                        const x = 28 + (i + 0.5) * stride;
                        drawCard(svg, x - stride / 2 + 4, y - 31, stride - 8, 62);
                        label(x, y - 13, name, stride - 24, P.textMuted, 12);
                        label(x, y + 11, value, stride - 24, TONES[tone].fg, 19);
                    });
                }

                paint(state, { svg, label, tile, pill, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ n, i, left, right, total, dp, stack }, { svg, tile, label, pill, metrics }) {
    drawCard(svg, 32, 58, 856, 224);
    pill(460, 84, 440, "countTrees   " + stack.join(" → "), "indigo");
    const split = i >= 0;
    if (split) {
        for (const side of [-1, 1]) {
            const x = 460 + side * 216;
            const ink = side < 0 ? TONES.indigo : TONES.teal;
            svg.appendChild(svgEl("line", { x1: 460, y1: 137, x2: x, y2: 201, stroke: ink.border, "stroke-width": 2 }));
            tile(x, 201, 224, 43, (side < 0 ? "L  •  " + i : "R  •  " + (n - i - 1)) + " keys", side < 0 ? "indigo" : "teal");
            label(x, 251, (side < 0 ? left : right) + " shapes", 230, ink.fg);
        }
        label(460, 213, "×", 60, P.brassBright, 28);
    }
    const cy = split ? 137 : 163;
    svg.appendChild(svgEl("circle", { cx: 460, cy, r: 28, fill: P.brassBg, stroke: P.brass, "stroke-width": 2 }));
    label(460, cy, split ? i + 1 : n === 0 ? "∅" : n === 1 ? 1 : "C" + n, 45, P.brassBright, 20);
    if (!split) label(460, 238, "C(" + n + ") = " + total, 420, P.tealBright, 21);
    metrics(325, [["keys", n], ["root rank", split ? i + 1 : "–", "brass"],
        ["contribution", split ? left * right : "–"], ["count so far", total, "emerald"]]);
    drawCard(svg, 32, 369, 856, 99);
    const dx = Math.min(98, 826 / dp.length);
    dp.forEach((value, j) => {
        const x = 460 + (j - (dp.length - 1) / 2) * dx;
        label(x, 393, j < 2 ? "base " + j : "dp[" + j + "]", dx - 3, P.textMuted, 12);
        tile(x, 433, dx - 5, 42, j < 2 ? 1 : value || "·", j === n ? "brass" :
            split && j === i ? "indigo" : split && j === n - i - 1 ? "teal" : value ? "emerald" : "neutral", 17);
    });
}

export default {
    stageOnly: true,
    id: "96",
    title: "Unique Binary Search Trees",
    subtitle:
        "Top-down memoized Catalan recurrence computing `dp[n] = sum(countTrees(i) * countTrees(n - 1 - i))` over all left subtree sizes `i`.",
    presets: [
        { name: "n = 3 (5 BSTs)", input: { n: 3 } },
        { name: "n = 4 (14 BSTs)", input: { n: 4 } },
        { name: "n = 5 (42 BSTs)", input: { n: 5 } },
        { name: "n = 1 (1 BST)", input: { n: 1 } },
    ],
    fields: [{ key: "n", label: "n (1 to 12)", type: "number", min: 1, max: 12 }],
    code: [
        "int countTrees(int n, vector<int> &dp) {",
        "    if (n < 2)",
        "        return 1;",
        "    if (dp[n])",
        "        return dp[n];",
        "    for (int i = 0; i < n; ++i)",
        "        dp[n] += countTrees(i, dp) * countTrees(n - 1 - i, dp);",
        "    return dp[n];",
        "}",
        "int numTrees(int n) {",
        "    vector<int> dp(n + 1, 0);",
        "    return countTrees(n, dp);",
        "}",
    ],
    trace(input) {
        const target = input?.n;
        if (!Number.isInteger(target) || target < 1 || target > 12) {
            throw new Error("n must be an integer between 1 and 12.");
        }

        const dp = new Array(target + 1).fill(0);
        const stack = [];
        const steps = [];
        function record(n, line, badge, title, note, i = -1, left = 0, right = 0) {
            const total = n < 2 ? 1 : dp[n];
            steps.push(frame(line, title, note, { n, i, left, right, total },
                { n, i, left, right, total, dp: [...dp], stack: stack.length ? [...stack] : [n], height: 571 },
                badge, line === 11 ? "emerald" : "brass"));
        }
        function countTrees(n) {
            stack.push(n);
            if (n < 2) {
                record(n, 2, "BASE CASE", "Return one shape", n ? "One key forms a single leaf." : "An empty subtree supplies one choice.");
            } else if (dp[n]) {
                record(n, 4, "MEMO HIT", "Reuse C(" + n + ") = " + dp[n], "This size was fully counted in an earlier call.");
            } else {
                for (let i = 0; i < n; ++i) {
                    const left = countTrees(i), right = countTrees(n - 1 - i);
                    const before = dp[n];
                    dp[n] += left * right;
                    record(n, 6, "ACCUMULATE", "dp[" + n + "] = " + before + " + " + left + " × " + right + " = " + dp[n],
                        "Pair every left shape with every right shape for root rank " + (i + 1) + ".", i, left, right);
                }
            }
            stack.pop();
            return n < 2 ? 1 : dp[n];
        }
        const answer = countTrees(target);
        record(target, 11, "COMPLETE", "Return " + answer + " unique tree shapes",
            target === 1 ? "One key gives the base case." : "The sum includes every possible root rank exactly once.");
        Object.assign(steps.at(-1), { result: answer, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
