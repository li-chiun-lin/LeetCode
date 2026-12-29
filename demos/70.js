import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
} from "../site/atelier_svg.js";

const W = 920;

function frame(title, note, vars, state, badgeText, badgeTone = "brass") {
    return {
        title, note, vars,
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

                function arc(x, y, end, bottom, bend, color = P.brassBright) {
                    const mid = [(x + end) / 2, (y + bottom) / 2 + bend];
                    svg.appendChild(svgEl("path", {
                        d: `M ${x} ${y} Q ${mid.join(" ")} ${end} ${bottom}`,
                        stroke: color, "stroke-width": 2, fill: "none",
                    }));
                    drawArrowhead(svg, mid, [end, bottom], color, 7, 4);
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

                paint(state, { svg, label, tile, arc, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ dp, i, height }, { svg, label, tile, arc, metrics }) {
    const start = Math.max(0, i - 7), end = Math.min(dp.length, i + 2);
    const x = j => 460 + (j - (start + end - 1) / 2) * 90;
    const y = j => height - 234 - (j - start) * 18;
    drawCard(svg, 32, 58, 856, height - 237);
    for (let j = start; j < end; ++j) {
        const tone = j === i ? "brass" : j === i - 1 ? "teal" : j === i - 2 ? "indigo" : "neutral";
        drawCard(svg, x(j) - 40, y(j), 80, height - 190 - y(j), P.border, 1, P.cardInner, 6);
        tile(x(j), y(j), 80, 42, dp[j] ?? "·", tone);
        label(x(j), y(j) + 33, j, 60, P.textMuted, 13);
    }
    if (i >= 2) {
        arc(x(i - 2), y(i - 2) - 23, x(i) - 13, y(i) - 23, -115, P.indigo);
        arc(x(i - 1), y(i - 1) - 23, x(i) + 10, y(i) - 23, -54, P.tealBright);
    }
    metrics(height - 136, [["two steps", dp[i - 2] ?? "–", "indigo"], ["one step", dp[i - 1]], [`dp[${i}]`, dp[i], "brass"]]);
}

export default {
    stageOnly: true,
    id: 70,
    title: "70. Climbing Stairs — Bottom-Up Fibonacci DP",
    subtitle:
        "Seeds `dp[0] = 1` and `dp[1] = 1`, then computes `dp[i] = dp[i - 1] + dp[i - 2]` up to `n` in $O(n)$ time and $O(n)$ space.",
    presets: [
        { name: "Example 1 (n = 2)", input: { n: 2 } },
        { name: "Example 2 (n = 3)", input: { n: 3 } },
        { name: "n = 5", input: { n: 5 } },
        { name: "n = 8", input: { n: 8 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (steps, 1 to 25)",
            type: "number",
            min: 1,
            max: 25,
            placeholder: "5",
        },
    ],
    code: [
        "int climbStairs(int n) {",
        "    vector<int> dp(n + 1);",
        "    dp[0] = 1;",
        "    dp[1] = 1;",
        "    for (int i = 2; i <= n; ++i)",
        "        dp[i] = dp[i - 1] + dp[i - 2];",
        "    return dp[n];",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 25) {
            throw new Error("n must be an integer between 1 and 25.");
        }

        const dp = Array(n + 1).fill(null);
        dp[0] = 1;
        dp[1] = 1;
        const steps = [];
        function emit(i, title, note, badge) {
            const height = 473 + Math.min(i, 7) * 18;
            steps.push(frame(title, note, { i, ways: dp[i], n }, { height, i, dp: [...dp] }, badge, badge === "RETURN" ? "emerald" : "brass"));
        }
        dp[0] = dp[1] = 1;
        emit(1, "Seed steps zero and one", "There is one way to stay at the bottom and one way to climb a single step.", "BASE");
        for (let i = 2; i <= n; ++i) {
            dp[i] = dp[i - 1] + dp[i - 2];
            emit(i, `${dp[i - 1]} + ${dp[i - 2]} = ${dp[i]}`, `Reach step ${i} from step ${i - 1} or ${i - 2}. Add both counts.`, "ADD");
        }
        emit(n, `Return ${dp[n]}`, "The last stair holds the number of distinct climbs.", "RETURN");
        Object.assign(steps.at(-1), { result: dp[n], computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
