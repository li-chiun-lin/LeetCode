import {
    PALETTE as P, TONES, FONT_MONO, svgEl, fitFontSize, drawPill, drawCard,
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

                paint(state, { svg, label, tile, pill, arc });
                drawCard(svg, 32, H - 91, 856, 73, TONES[badgeTone].border, 1.2);
                label(460, H - 68, title, 818, TONES[badgeTone].fg, 18);
                label(460, H - 41, note, 818, P.text, 15);
                host.appendChild(svg);
            },
        }],
    };
}

function paint({ s1, s2, s3, i, j, k, matrix, di, dj, height }, { svg, tile, pill, label, arc }) {
    drawCard(svg, 32, 58, 856, 168);
    function tape(s, idx, name, y, tone) {
        pill(102, y, 98, name + "[" + idx + "]", tone);
        const dx = Math.min(62, 690 / (s.length + 1));
        for (let p = 0; p <= s.length; ++p)
            tile(519 + (p - s.length / 2) * dx, y, dx - 5, 38, s[p] ?? "ε",
                p === idx ? tone : p < idx ? "emerald" : "neutral", 18);
    }
    tape(s1, i, "s1", 90, "teal");
    tape(s2, j, "s2", 142, "indigo");
    tape(s3, k, "s3", 194, "brass");
    drawCard(svg, 32, 238, 856, height - 341);
    const x = c => 517 + (c - s2.length / 2) * 76;
    const y = r => 309 + 46 * r;
    pill(112, 263, 119, "i ↓   j →");
    matrix[0].forEach((_, c) => label(x(c), 263, c, 54, c === j ? P.indigo : P.textMuted));
    matrix.forEach((row, r) => {
        label(112, y(r), r, 56, r === i ? P.teal : P.textMuted);
        row.forEach((v, c) => tile(x(c), y(r), 53, 30, v < 0 ? "·" : v ? "T" : "F",
            i === r && j === c ? "brass" : v < 0 ? "neutral" : v ? "emerald" : "crimson", 15));
    });
    if (di) arc(x(j), y(i) + 16, x(j), y(i + 1) - 16, 0, P.teal);
    if (dj) arc(x(j) + 28, y(i), x(j + 1) - 28, y(i), 0, P.indigo);
}

function validateInput(input) {
    const s1 = String(input?.s1 ?? "");
    const s2 = String(input?.s2 ?? "");
    const s3 = String(input?.s3 ?? "");
    if (s1.length > 8 || s2.length > 8 || s3.length > 16) {
        throw new Error("Please keep s1, s2 length <= 8 and s3 length <= 16 for the DP grid.");
    }
    return { s1, s2, s3 };
}

export default {
    stageOnly: true,
    id: "97",
    title: "Interleaving String",
    subtitle:
        "Top-down memoized `dfs(i, j, k)` matching `s3[k]` against `s1[i]` or `s2[j]`, caching results in the 2D `dp[i][j]` table.",
    presets: [
        { label: "Valid (aabcc / dbbca)", input: { s1: "aabcc", s2: "dbbca", s3: "aadbbcbcac" } },
        { label: "Invalid (aabcc / dbbca)", input: { s1: "aabcc", s2: "dbbca", s3: "aadbbbaccc" } },
        { label: "Small valid (ab / cd)", input: { s1: "ab", s2: "cd", s3: "acbd" } },
        { label: "Length mismatch", input: { s1: "ab", s2: "c", s3: "ab" } },
    ],
    fields: [
        { name: "s1", label: "s1", type: "text", placeholder: "aabcc" },
        { name: "s2", label: "s2", type: "text", placeholder: "dbbca" },
        { name: "s3", label: "s3", type: "text", placeholder: "aadbbcbcac" },
    ],
    code: [
        "bool dfs(string &s1, string &s2, string &s3, int i, int j, int k, vector<vector<int>> &dp) {",
        "    if (k == s3.size())",
        "        return i == s1.size() && j == s2.size();",
        "    if (dp[i][j] != -1)",
        "        return dp[i][j];",
        "    if (i < s1.size() && s1[i] == s3[k])",
        "        if (dfs(s1, s2, s3, i + 1, j, k + 1, dp))",
        "            return dp[i][j] = 1;",
        "    if (j < s2.size() && s2[j] == s3[k])",
        "        if (dfs(s1, s2, s3, i, j + 1, k + 1, dp))",
        "            return dp[i][j] = 1;",
        "    return dp[i][j] = 0;",
        "}",
        "bool isInterleave(string s1, string s2, string s3) {",
        "    vector<vector<int>> dp(s1.size() + 1, vector<int>(s2.size() + 1, -1));",
        "    return dfs(s1, s2, s3, 0, 0, 0, dp);",
        "}",
    ],
    trace(input) {
        const { s1, s2, s3 } = validateInput(input);
        const m = s1.length;
        const n = s2.length;
        const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(-1));
        const steps = [];
        let playbackTruncated = false;
        const MAX_TRACE_STEPS = 120;

        function record(line, i, j, k, title, note, badge, di = 0, dj = 0, final = false) {
            if (!final && steps.length >= MAX_TRACE_STEPS) {
                playbackTruncated = true;
                return;
            }
            const result = dp[i][j];
            steps.push(frame(line, title, note, { i, j, k, result, target: s3[k] ?? "end" },
                { s1, s2, s3, i, j, k, matrix: dp.map(row => [...row]), di, dj, height: 446 + 46 * m },
                badge, badge === "FALSE" ? "crimson" : badge === "TRUE" ? "emerald" : "brass"));
        }
        function dfs(i, j, k) {
            const state = "dfs(" + [i,j,k].join(", ") + ")";
            if (k === s3.length) {
                const match = i === m && j === n;
                record(2, i,j,k, state + " → " + match, match ? "All three strings end together." :
                    "The target is exhausted while input characters remain.", match ? "TRUE" : "FALSE");
                return match;
            }
            if (dp[i][j] !== -1) {
                record(4, i,j,k, state + " → " + Boolean(dp[i][j]), "Reuse the memo entry. The target offset is always i + j.", "MEMO HIT");
                return Boolean(dp[i][j]);
            }
            if (i < m && s1[i] === s3[k]) {
                record(6, i,j,k, "Try s1 at offset " + i, "The next character matches. Move down one row and advance k.", "TAKE S1", 1);
                if (dfs(i+1,j,k+1)) {
                    dp[i][j] = 1;
                    record(7, i,j,k, state + " → true", "The row below succeeds. Cache true and skip the second branch.", "TRUE", 1);
                    return true;
                }
            }
            if (j < n && s2[j] === s3[k]) {
                record(9, i,j,k, "Try s2 at offset " + j, "The next character matches. Move right one column and advance k.", "TAKE S2", 0, 1);
                if (dfs(i,j+1,k+1)) {
                    dp[i][j] = 1;
                    record(10, i,j,k, state + " → true", "The next column succeeds. Cache true for this state.", "TRUE", 0, 1);
                    return true;
                }
            }
            dp[i][j] = 0;
            record(11, i,j,k, state + " → false", "Neither input can complete the target from here. Cache false and backtrack.", "FALSE");
            return false;
        }
        const answer = dfs(0,0,0);
        record(15, 0,0,0, "Return " + answer, answer ? "A path consumes all three strings in order." :
            "No path consumes both inputs and the entire target together.", answer ? "TRUE" : "FALSE", 0, 0, true);
        Object.assign(steps.at(-1), { result: answer, computationComplete: true, playbackTruncated });
        return steps;
    },
};
