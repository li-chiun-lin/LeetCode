import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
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

                function pill(x, y, w, value, tone = "brass") {
                    drawPill(svg, x, y, w, 23, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 12 });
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

                paint(state, { svg, label, tile, pill, arc, metrics });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ chars, dp, i, open, bestLen, end }, { svg, label, tile, pill, arc, metrics }) {
    const dx = Math.min(68, 756 / Math.max(1, chars.length));
    const x = j => 498 + (j - (chars.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 244);
    label(78, 142, "s", 68, P.textMuted);
    label(78, 223, "dp", 68, P.indigo);
    if (!chars.length) label(498, 180, "∅   Empty string", 350);
    chars.forEach((c, j) => {
        const inside = j <= i && j > i - (dp[i] ?? 0);
        tile(x(j), 142, dx - 5, 42, c, j === open || i === j ? "brass" : inside ? "teal" : "neutral");
        label(x(j), 182, j, dx, P.textMuted, 12);
        tile(x(j), 223, dx - 5, 39, dp[j], j === i ? "brass" : j === open - 1 ? "teal" : "indigo");
    });
    if (open >= 0) arc(x(open), 118, x(i), 118, -90);
    else if (i >= 0) pill(x(i), 89, 38, "i");
    if (bestLen) {
        const lo = end - bestLen + 1;
        drawCard(svg, x(lo) - dx / 2, 254, dx * bestLen, 4, P.emerald, 0, P.emerald, 2);
        label((x(lo) + x(end)) / 2, 279, "best", 62, P.emerald, 13);
    }
    metrics(345, [["i", i < 0 ? "–" : i], ["ending here", dp[i] ?? 0, "brass"], ["best length", bestLen, "emerald"]]);
}

export default {
    stageOnly: true,
    id: 32,
    title: "32. Longest Valid Parentheses",
    subtitle:
        "Computes `dp[i]` (longest valid parentheses substring ending at `i`) in one left-to-right pass.",
    presets: [
        { name: "Example 1", input: { s: "(()" } },
        { name: "Example 2", input: { s: ")()())" } },
        { name: "Nested Pair", input: { s: "()(())" } },
        { name: "All Valid", input: { s: "(()())" } },
    ],
    fields: [
        { key: "s", label: "s (only '(' and ')', up to 20 chars)", type: "text", placeholder: ")()())" },
    ],
    code: [
        "int longestValidParentheses(string s) {",
        "    int len = s.size(), bestLen = 0;",
        "    vector<int> dp(len);",
        "    for (int i = 1; i < len; ++i) {",
        "        if (s[i] == ')') {",
        "            if (s[i - 1] == '(')",
        "                dp[i] = (i >= 2 ? dp[i - 2] : 0) + 2;",
        "            else if (i - dp[i - 1] > 0 && s[i - dp[i - 1] - 1] == '(')",
        "                dp[i] = dp[i - 1] + (i - dp[i - 1] >= 2 ? dp[i - dp[i - 1] - 2] : 0) + 2;",
        "            bestLen = max(bestLen, dp[i]);",
        "        }",
        "    }",
        "    return bestLen;",
        "}",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        if (s.length > 20 || /[^()]/.test(s)) {
            throw new Error("s must contain at most 20 '(' or ')' characters.");
        }

        const chars = [...s];
        const len = chars.length;
        const dp = new Array(len).fill(0);
        let bestLen = 0;
        const steps = [];
        let end = -1;
        function emit(i, open, title, note, badge) {
            steps.push(frame(title, note, { i, open, bestLen, dp: dp.join(", ") },
                { height: 481, chars, dp: [...dp], i, open, bestLen, end }, badge, badge === "RETURN" ? "emerald" : "brass"));
        }
        emit(-1, -1, "Initialize all lengths to zero", "Each dp entry counts the longest balanced substring ending at that index.", "START");
        for (let i = 1; i < len; ++i) {
            if (chars[i] === "(") {
                emit(i, -1, "Leave this entry at zero", "A balanced substring cannot end with an opening parenthesis.", "SKIP");
                continue;
            }
            const immediate = chars[i - 1] === "(";
            const inner = immediate ? 0 : dp[i - 1];
            const open = i - inner - 1;
            if (open < 0 || chars[open] !== "(") {
                emit(i, -1, "No matching opener", "There is no opening parenthesis just before the previous balanced block.", "MISS");
                continue;
            }
            const prefix = open >= 1 ? dp[open - 1] : 0;
            dp[i] = inner + prefix + 2;
            if (dp[i] > bestLen) end = i;
            bestLen = Math.max(bestLen, dp[i]);
            emit(i, open, immediate ? "Join an adjacent pair" : "Wrap the previous block",
                `dp[${i}] = ${prefix} preceding + ${inner} inside + 2 for the new pair.`, "UPDATE");
        }
        emit(end, -1, `Return ${bestLen}`, bestLen ? "The green span marks a longest balanced substring." : "No balanced pair was found.", "RETURN");
        Object.assign(steps.at(-1), { result: bestLen, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
