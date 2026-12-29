import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawCard,
    drawArrowhead, createAtelierCanvas, drawAtelierHeader,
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

function paint({ s, dp, i, deps, ready, failed }, { svg, tile, label, arc, metrics }) {
    const dx = Math.min(94, 754 / dp.length);
    const x = j => 493 + (j - (dp.length - 1) / 2) * dx;
    drawCard(svg, 32, 58, 856, 232);
    label(74, 125, "s", 55);
    label(74, 200, "dp", 55);
    dp.forEach((v, j) => {
        const tone = j === i ? failed ? "crimson" : "brass" : deps.includes(j) ? "teal" : "neutral";
        label(x(j), 82, j, dx, P.textMuted, 12);
        tile(x(j), 125, dx - 4, 42, s[j] ?? (j === s.length ? "ε" : "–"),
            j === i || deps.length === 2 && j === i + 1 ? tone : "neutral");
        tile(x(j), 200, dx - 4, 42, j < ready ? "·" : v, tone);
    });
    deps.forEach((j, k) => arc(x(j), 223, x(i) + (k ? 6 : -6), 223, k ? 100 : 50, k ? P.indigo : P.teal));
    metrics(333, [["suffix", s.slice(i) || "ε"], ["one digit", deps.length ? dp[i+1] : "–"],
        ["two digits", deps.length === 2 ? dp[i+2] : "–", "indigo"], ["dp[" + i + "]", dp[i], failed ? "crimson" : "brass"]]);
}

function validateDigitString(input) {
    const s = String(input?.s ?? "").trim();
    if (!/^[0-9]+$/.test(s)) {
        throw new Error("s must contain at least one digit (0-9).");
    }
    if (s.length > 20) {
        throw new Error("s must be at most 20 digits long for this visualization.");
    }
    return s;
}

export default {
    stageOnly: true,
    id: "91",
    title: "Decode Ways",
    subtitle:
        "Right-to-left dynamic programming computing `dp[i]`, the number of decodings for suffix `s[i..n-1]`, with padded `dp[n] = 1`.",
    presets: [
        { label: "12 (AB, L)", input: { s: "12" } },
        { label: "226 (BZ, VF, BBF)", input: { s: "226" } },
        { label: "06 (invalid)", input: { s: "06" } },
        { label: "11106 (zero pair)", input: { s: "11106" } },
    ],
    fields: [{ name: "s", label: "s (digits)", type: "text", placeholder: "e.g. 226" }],
    code: [
        "int numDecodings(string s) {",
        "    int n = s.size();",
        "    vector<int> dp(n + 2, 0);",
        "    if (s[0] == '0')",
        "        return 0;",
        "    dp[n] = 1;",
        "    dp[n - 1] = s[n - 1] > '0';",
        "    for (int i = n - 1; i >= 0; --i) {",
        "        if (s[i] == '0')",
        "            dp[i] = 0;",
        "        else if (s[i] == '1' && '0' <= s[i + 1] && s[i + 1] <= '9')",
        "            dp[i] = min<long long>((long long)dp[i + 1] + dp[i + 2], INT_MAX);",
        "        else if (s[i] == '2' && '0' <= s[i + 1] && s[i + 1] <= '6')",
        "            dp[i] = min<long long>((long long)dp[i + 1] + dp[i + 2], INT_MAX);",
        "        else",
        "            dp[i] = dp[i + 1];",
        "    }",
        "    return dp[0];",
        "}",
    ],
    trace(input) {
        const s = validateDigitString(input);
        const n = s.length;
        const dp = new Array(n + 2).fill(0);
        const steps = [];

        function emit(line, i, title, note, badge, deps = [], ready = i, failed = false) {
            steps.push(frame(line, title, note, { i, suffix: s.slice(i), ways: dp[i], dependencies: deps.join(",") },
                { s, i, dp: [...dp], deps, ready, failed, height: 467 }, badge,
                failed ? "crimson" : line === 17 ? "emerald" : "brass"));
        }
        if (s[0] === "0") {
            emit(4, 0, "Return 0 immediately", "A leading zero cannot start any code from 1 to 26.", "LEADING ZERO", [], dp.length, true);
            Object.assign(steps.at(-1), { result: 0, computationComplete: true, playbackTruncated: false });
            return steps;
        }
        dp[n] = 1;
        dp[n - 1] = Number(s[n - 1] !== "0");
        emit(6, n, "Seed the empty suffix with one way", "Initialize the last digit to " + dp[n - 1] + " and recompute it on the first iteration.", "BASE CASE", [], n - 1);
        for (let i = n - 1; i >= 0; --i) {
            const pair = i + 1 < n && (s[i] === "1" || s[i] === "2" && s[i + 1] <= "6");
            const zero = s[i] === "0";
            const deps = zero ? [] : pair ? [i + 1, i + 2] : [i + 1];
            dp[i] = zero ? 0 : pair ? Math.min(2147483647, dp[i + 1] + dp[i + 2]) : dp[i + 1];
            emit(zero ? 9 : pair ? s[i] === "1" ? 11 : 13 : 15, i, "dp[" + i + "] = " + dp[i],
                zero ? "Zero cannot begin a code. A previous digit may still pair with it." :
                pair ? "Read " + s[i] + " or " + s.slice(i, i + 2) + ". Add " + dp[i+1] + " + " + dp[i+2] + " ways." :
                "Only the single digit " + s[i] + " is valid. Copy dp[" + (i + 1) + "].", zero ? "BLOCKED" : "SUFFIX", deps, i, zero);
        }
        emit(17, 0, "Return " + dp[0], "The suffix starting at index 0 covers the entire input.", "COMPLETE");
        Object.assign(steps.at(-1), { result: dp[0], computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
