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
        const MAX_TRACE_STEPS = 120;

        function strView(label, str, idx, ptrName, color) {
            return {
                type: "array",
                label,
                items:
                    str.length > 0
                        ? str.split("").map((ch, pos) => ({
                              value: ch,
                              state: pos < idx ? "found" : pos === idx ? "active" : "default",
                          }))
                        : [{ value: '""', state: "muted" }],
                pointers:
                    idx >= 0 && idx < str.length
                        ? [{ index: idx, name: ptrName, position: "top", ...(color ? { color } : {}) }]
                        : [],
            };
        }

        function dpGridView(activeI = -1, activeJ = -1) {
            const colHeaders = Array.from({ length: n + 1 }, (_, j) => (j < n ? `j=${j}(${s2[j]})` : `j=${j}`));
            const rowHeaders = Array.from({ length: m + 1 }, (_, i) => (i < m ? `i=${i}(${s1[i]})` : `i=${i}`));
            const rows = dp.map((row) => row.map((v) => (v === -1 ? "·" : v === 1 ? "T" : "F")));
            const states = dp.map((row, i) =>
                row.map((v, j) => {
                    if (i === activeI && j === activeJ) return "active";
                    if (v === 1) return "found";
                    if (v === 0) return "removed";
                    return "muted";
                })
            );
            return { type: "grid", label: "dp[i][j] memo table (· = -1, T = 1, F = 0)", colHeaders, rowHeaders, rows, states };
        }

        function record(title, note, activeLine, i, j, k, vars) {
            if (steps.length >= MAX_TRACE_STEPS) return;
            steps.push({
                title,
                note,
                activeLine,
                vars,
                views: [
                    {
                        type: "kv",
                        label: "DFS State",
                        items: [
                            { label: "i", value: i },
                            { label: "j", value: j },
                            { label: "k", value: k },
                            { label: "s3[k]", value: k < s3.length ? `'${s3[k]}'` : "END", accent: true },
                        ],
                    },
                    strView("s1", s1, i, "i"),
                    strView("s2", s2, j, "j", "#0f766e"),
                    strView("s3", s3, k, "k", "#b45309"),
                    dpGridView(i, j),
                ],
            });
        }

        function dfs(i, j, k) {
            if (k === s3.length) {
                const ok = i === m && j === n;
                record(
                    `Base case \`k == ${s3.length}\` $\\to$ \`${ok}\``,
                    ok
                        ? "Both `s1` and `s2` are completely consumed!"
                        : `Unmatched suffix remains (\`i=${i}/${m}\`, \`j=${j}/${n}\`).`,
                    2,
                    i,
                    j,
                    k,
                    { i, j, k, result: ok }
                );
                return ok;
            }
            if (dp[i][j] !== -1) {
                record(
                    `Memo hit \`dp[${i}][${j}] = ${dp[i][j]}\``,
                    `Return cached result \`${dp[i][j] === 1}\` without re-exploring.`,
                    4,
                    i,
                    j,
                    k,
                    { i, j, k, cached: dp[i][j] }
                );
                return dp[i][j] === 1;
            }

            if (i < m && s1[i] === s3[k]) {
                record(
                    `Match \`s1[${i}] == s3[${k}] == '${s3[k]}'\``,
                    `Try advancing \`i\` to \`${i + 1}\` and \`k\` to \`${k + 1}\`.`,
                    6,
                    i,
                    j,
                    k,
                    { i, j, k, match: "s1" }
                );
                if (dfs(i + 1, j, k + 1)) {
                    dp[i][j] = 1;
                    record(
                        `Cache \`dp[${i}][${j}] = 1\``,
                        "Taking `s1[i]` succeeded — unwind with `true`.",
                        7,
                        i,
                        j,
                        k,
                        { i, j, k, [`dp[${i}][${j}]`]: 1 }
                    );
                    return true;
                }
            }

            if (j < n && s2[j] === s3[k]) {
                record(
                    `Match \`s2[${j}] == s3[${k}] == '${s3[k]}'\``,
                    `Try advancing \`j\` to \`${j + 1}\` and \`k\` to \`${k + 1}\`.`,
                    9,
                    i,
                    j,
                    k,
                    { i, j, k, match: "s2" }
                );
                if (dfs(i, j + 1, k + 1)) {
                    dp[i][j] = 1;
                    record(
                        `Cache \`dp[${i}][${j}] = 1\``,
                        "Taking `s2[j]` succeeded — unwind with `true`.",
                        10,
                        i,
                        j,
                        k,
                        { i, j, k, [`dp[${i}][${j}]`]: 1 }
                    );
                    return true;
                }
            }

            dp[i][j] = 0;
            record(
                `Dead end at \`(${i}, ${j})\` — cache \`dp[${i}][${j}] = 0\``,
                `Neither \`s1[${i}]\` nor \`s2[${j}]\` leads to a valid interleaving for \`s3[${k}..]\`.`,
                11,
                i,
                j,
                k,
                { i, j, k, [`dp[${i}][${j}]`]: 0 }
            );
            return false;
        }

        const answer = dfs(0, 0, 0);

        steps.push({
            title: `Done — \`isInterleave\` returns \`${answer}\``,
            note: answer
                ? `\`"${s3}"\` is a valid interleaving of \`"${s1}"\` and \`"${s2}"\`.`
                : `\`"${s3}"\` cannot be formed by interleaving \`"${s1}"\` and \`"${s2}"\`.`,
            activeLine: 15,
            vars: { answer },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "|s1| + |s2|", value: `${m} + ${n} = ${m + n}` },
                        { label: "|s3|", value: s3.length },
                        { label: "Result", value: String(answer), accent: true },
                    ],
                },
                dpGridView(-1, -1),
            ],
        });

        return steps;
    },
};
