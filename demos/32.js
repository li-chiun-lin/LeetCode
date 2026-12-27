export default {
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

        if (len < 2) {
            steps.push({
                title: `Length \`${len} < 2\` — Return \`0\``,
                note: "Fewer than 2 characters cannot form any valid pair.",
                activeLine: 12,
                vars: { len, bestLen: 0 },
                views: [
                    { type: "kv", label: "Result", items: [{ label: "bestLen", value: 0, accent: true }] },
                    ...(len > 0 ? [{ type: "array", label: "s", items: chars.map((c) => ({ value: c, state: "muted" })) }] : []),
                ],
            });
            return steps;
        }

        steps.push({
            title: `Init \`dp\` array of size \`${len}\`, \`bestLen = 0\``,
            note: "All `dp[i]` start at `0`; iterate `i` from `1` to `len - 1`.",
            activeLine: 2,
            vars: { len, bestLen },
            views: [
                { type: "kv", label: "DP State", items: [{ label: "len", value: len }, { label: "bestLen", value: 0 }] },
                { type: "array", label: "s", items: chars.map((c) => ({ value: c, state: "default" })) },
                { type: "array", label: "dp", items: dp.map((v) => ({ value: v, state: "default" })) },
            ],
        });

        for (let i = 1; i < len; i += 1) {
            if (chars[i] !== ")") {
                steps.push({
                    title: `\`i = ${i}\`: \`s[${i}] = '('\` — \`dp[${i}] = 0\``,
                    note: "A valid substring cannot end on an opening parenthesis `'('`.",
                    activeLine: 4,
                    vars: { i, char: chars[i], dp_i: 0, bestLen },
                    views: [
                        {
                            type: "kv",
                            label: "DP State",
                            items: [{ label: "i", value: i }, { label: "dp[i]", value: 0 }, { label: "bestLen", value: bestLen }],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: chars.map((c, idx) => ({ value: c, state: idx === i ? "muted" : "default" })),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "dp",
                            items: dp.map((v, idx) => ({ value: v, state: idx === i ? "muted" : v > 0 ? "found" : "default" })),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                    ],
                });
                continue;
            }

            let caseDesc = "Unmatched `')'`";
            let activeLine = 4;
            let matchLeft = -1;

            if (chars[i - 1] === "(") {
                dp[i] = (i >= 2 ? dp[i - 2] : 0) + 2;
                activeLine = 6;
                matchLeft = i - dp[i] + 1;
                caseDesc = `Immediate \`"()"\`: \`dp[${i}] = ${(i >= 2 ? `dp[${i - 2}]` : "0")} + 2 = ${dp[i]}\``;
            } else {
                const matchOpen = i - dp[i - 1] - 1;
                if (i - dp[i - 1] > 0 && chars[matchOpen] === "(") {
                    const prevBlock = i - dp[i - 1] >= 2 ? dp[i - dp[i - 1] - 2] : 0;
                    dp[i] = dp[i - 1] + prevBlock + 2;
                    activeLine = 8;
                    matchLeft = i - dp[i] + 1;
                    caseDesc = `Matched \`s[${matchOpen}] = '('\`: \`dp[${i}] = ${dp[i - 1]} + ${prevBlock} + 2 = ${dp[i]}\``;
                }
            }

            bestLen = Math.max(bestLen, dp[i]);

            steps.push({
                title: `\`i = ${i}\` (\`')'\`): ${caseDesc}`,
                note: dp[i] > 0
                    ? `Valid substring ending at \`${i}\` spans \`[${matchLeft}..${i}]\` (length \`${dp[i]}\`); \`bestLen = ${bestLen}\`.`
                    : "No matching `'('` available before the preceding block, so `dp[i]` remains `0`.",
                activeLine,
                vars: { i, dp_i: dp[i], bestLen },
                views: [
                    {
                        type: "kv",
                        label: "DP State",
                        items: [
                            { label: "i", value: i },
                            { label: "dp[i]", value: dp[i], accent: dp[i] > 0 },
                            { label: "bestLen", value: bestLen, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "s",
                        items: chars.map((c, idx) => ({
                            value: c,
                            state: dp[i] > 0 && idx >= matchLeft && idx <= i ? "found" : idx === i ? "removed" : "default",
                        })),
                        pointers: [{ index: i, name: "i", position: "top" }],
                    },
                    {
                        type: "array",
                        label: "dp",
                        items: dp.map((v, idx) => ({
                            value: v,
                            state: idx === i ? (v > 0 ? "active" : "removed") : v > 0 ? "found" : "default",
                        })),
                        pointers: [{ index: i, name: "i", position: "top" }],
                    },
                ],
            });
        }

        steps.push({
            title: `Return \`bestLen = ${bestLen}\``,
            note: `Longest valid parentheses substring length is \`${bestLen}\`.`,
            activeLine: 12,
            vars: { bestLen },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "bestLen", value: bestLen, accent: true }] },
                { type: "array", label: "dp", items: dp.map((v) => ({ value: v, state: v === bestLen && bestLen > 0 ? "found" : "default" })) },
            ],
        });

        return steps;
    },
};
