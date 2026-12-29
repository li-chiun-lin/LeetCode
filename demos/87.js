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

function paint({ s1, s2, a, b, len, cut, swap, log, depth, calls, hits, height }, { svg, tile, pill, arc, label }) {
    drawCard(svg, 32, 58, 856, 233);
    const dx = Math.min(88, 700 / s1.length);
    const x = j => 504 + (j - (s1.length - 1) / 2) * dx;
    function row(s, start, y, reverse, name) {
        pill(94, y, 84, name, "indigo");
        s.split("").forEach((ch, j) => {
            const p = j - start;
            const prefix = reverse ? p >= len - cut : p < cut;
            tile(x(j), y, dx - 8, 44, ch, p < 0 || p >= len ? "neutral" : prefix ? "brass" : "teal", 23);
        });
    }
    row(s1, a, 126, false, "s1");
    row(s2, b, 245, swap, "s2");
    for (let j = 0; j < s1.length; ++j) label(x(j), 82, j, dx, P.textMuted, 13);
    const center = (start, size) => x(start + (size - 1) / 2);
    if (cut) arc(center(a, cut), 150, center(b + (swap ? len - cut : 0), cut), 221, -15);
    arc(center(a + cut, len - cut), 150, center(b + (swap ? 0 : cut), len - cut), 221, 15, P.teal);
    drawCard(svg, 32, 303, 856, height - 406);
    pill(209, 329, 303, "dp[" + [a,b,len].join("][") + "]   depth " + depth);
    pill(681, 329, 338, calls + " calls   /   " + hits + " cache hits", "teal");
    if (!log.length) label(460, 370, "No cached states", 320, P.textMuted);
    log.forEach(([key, v], j) => tile(153 + j % 4 * 205, 370 + 37 * Math.floor(j / 4), 194, 31,
        "[" + key + "]  " + Boolean(v), v ? "emerald" : "crimson", 15));
}

export default {
    stageOnly: true,
    id: 87,
    title: "87. Scramble String",
    subtitle:
        "Top-down memoized search over `(start1, start2, len)` pruned by `areEqual` and `hasSameFreq`, testing unswapped and swapped splits.",
    presets: [
        { name: "Example 1 (true)", input: { s1: "great", s2: "rgeat" } },
        { name: "Example 2 (false)", input: { s1: "abcde", s2: "caebd" } },
        { name: "Single Char", input: { s1: "a", s2: "a" } },
        { name: "Swap 2", input: { s1: "ab", s2: "ba" } },
    ],
    fields: [
        { key: "s1", label: "s1 (lowercase a-z, length 1 to 8)", type: "text", placeholder: "great" },
        { key: "s2", label: "s2 (lowercase a-z, same length)", type: "text", placeholder: "rgeat" },
    ],
    code: [
        "bool dfs(string& s1, string& s2, int start1, int start2, int len, dp) {",
        "    if (dp[start1][start2][len] != -1)",
        "        return dp[start1][start2][len];",
        "    if (areEqual(s1, s2, start1, start2, len))",
        "        return dp[start1][start2][len] = 1;",
        "    if (!hasSameFreq(s1, s2, start1, start2, len))",
        "        return dp[start1][start2][len] = 0;",
        "    for (int i = 1; i < len; ++i) {",
        "        if (dfs(s1, s2, start1, start2, i, dp)",
        "            && dfs(s1, s2, start1 + i, start2 + i, len - i, dp))",
        "            return dp[start1][start2][len] = 1;",
        "        if (dfs(s1, s2, start1, start2 + len - i, i, dp)",
        "            && dfs(s1, s2, start1 + i, start2, len - i, dp))",
        "            return dp[start1][start2][len] = 1;",
        "    }",
        "    return dp[start1][start2][len] = 0;",
        "}",
    ],
    trace(input) {
        const s1 = typeof input?.s1 === "string" ? input.s1.trim() : "";
        const s2 = typeof input?.s2 === "string" ? input.s2.trim() : "";
        if (s1.length < 1 || s1.length > 8 || !/^[a-z]+$/.test(s1)) {
            throw new Error("s1 must contain 1 to 8 lowercase letters ('a'-'z').");
        }
        if (s2.length !== s1.length || !/^[a-z]+$/.test(s2)) {
            throw new Error("s2 must have the same length as s1 and contain only lowercase letters ('a'-'z').");
        }

        const n = s1.length;
        const dp = Array.from({ length: n }, () =>
            Array.from({ length: n }, () => new Array(n + 1).fill(-1))
        );
        const memoLog = new Map();
        const steps = [];
        let playbackTruncated = false;
        const MAX_TRACE_STEPS = 140;
        let totalCalls = 0;
        let memoHits = 0;

        const areEqual = (start1, start2, len) => {
            for (let i = 0; i < len; i += 1) {
                if (s1[start1 + i] !== s2[start2 + i]) return false;
            }
            return true;
        };

        const hasSameFreq = (start1, start2, len) => {
            const counts = new Array(26).fill(0);
            for (let i = 0; i < len; i += 1) {
                counts[s1.charCodeAt(start1 + i) - 97] += 1;
                counts[s2.charCodeAt(start2 + i) - 97] -= 1;
            }
            return counts.every((c) => c === 0);
        };

        function dfs(start1, start2, len, depth) {
            ++totalCalls;
            const a = start1, b = start2, key = [a, b, len].join(",");
            const pair = s1.slice(a, a + len) + " / " + s2.slice(b, b + len);
            function emit(line, badge, reason, cut = 0, swap = false, final = false) {
                if (!final && steps.length >= MAX_TRACE_STEPS) {
                    playbackTruncated = true;
                    return;
                }
                const log = [...memoLog].slice(-12);
                const result = dp[a][b][len];
                const height = 463 + Math.max(1, Math.ceil(log.length / 4)) * 37;
                steps.push(frame(line, pair + (result < 0 ? "   •   split " + cut : "   →   " + Boolean(result)),
                    reason, { start1, start2, len, depth, cut, swap, result },
                    { s1, s2, a, b, len, cut, swap, log, depth, calls: totalCalls, hits: memoHits, height },
                    badge, result < 0 ? "brass" : result ? "emerald" : "crimson"));
            }
            function save(value, line, badge, reason, cut, swap) {
                dp[a][b][len] = Number(value);
                memoLog.set(key, Number(value));
                emit(line, badge, reason, cut, swap, depth === 0);
                return value;
            }
            if (dp[a][b][len] !== -1) {
                ++memoHits;
                emit(2, "MEMO HIT", "Reuse the cached result for these two offsets and this length.");
                return Boolean(dp[a][b][len]);
            }
            if (areEqual(a, b, len)) return save(true, 4, "EQUAL", "Every character matches. Cache true without splitting.");
            if (!hasSameFreq(a, b, len)) return save(false, 6, "PRUNE", "Character frequencies differ. No split can repair this pair.");
            for (let i = 1; i < len; ++i) {
                emit(8, "IN ORDER", "Compare prefixes first. Only test the suffixes if the prefixes match.", i);
                if (dfs(a,b,i,depth+1) && dfs(a+i,b+i,len-i,depth+1))
                    return save(true, 10, "MATCH", "Both parts match in order at split " + i + ". Cache true.", i);
                emit(11, "CROSS", "Compare the first prefix with the second suffix, then the remaining parts.", i, true);
                if (dfs(a,b+len-i,i,depth+1) && dfs(a+i,b,len-i,depth+1))
                    return save(true, 13, "MATCH", "Both parts match after swapping at split " + i + ". Cache true.", i, true);
            }
            return save(false, 15, "EXHAUSTED", "All splits failed in both orientations. Cache false.");
        }
        const result = dfs(0, 0, n, 0);
        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated });
        return steps;
    },
};
