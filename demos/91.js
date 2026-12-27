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

        function makeSView(activeIdx = -1, pairIdx = -1) {
            const pointers = [];
            if (activeIdx >= 0 && activeIdx < n) {
                pointers.push({ index: activeIdx, name: "i", position: "top" });
            }
            if (pairIdx >= 0 && pairIdx < n) {
                pointers.push({ index: pairIdx, name: "i+1", position: "bottom", color: "#0f766e" });
            }
            return {
                type: "array",
                label: "s (digits)",
                items: s.split("").map((ch, idx) => ({
                    value: ch,
                    state:
                        idx === activeIdx
                            ? "active"
                            : idx === pairIdx
                              ? "highlight"
                              : activeIdx >= 0 && idx > activeIdx
                                ? "muted"
                                : "default",
                })),
                pointers,
            };
        }

        function makeDpView(activeIdx = -1, deps = [], done = false) {
            const pointers = [];
            if (activeIdx >= 0 && activeIdx < dp.length) {
                pointers.push({ index: activeIdx, name: "i", position: "top" });
            }
            return {
                type: "array",
                label: "dp[0..n+1] (ways for suffix s[i..n-1])",
                items: dp.map((val, idx) => ({
                    value: val,
                    state:
                        done && idx === 0
                            ? "found"
                            : idx === activeIdx
                              ? "active"
                              : deps.includes(idx)
                                ? "highlight"
                                : idx >= n
                                  ? "muted"
                                  : val > 0
                                    ? "found"
                                    : "default",
                })),
                pointers,
            };
        }

        if (s[0] === "0") {
            steps.push({
                title: "Leading `'0'` detected — return `0`",
                note: "Because `s[0] == '0'`, no valid mapping from `'A'..'Z'` starts at index `0`.",
                activeLine: 4,
                vars: { n, "s[0]": "0", result: 0 },
                views: [
                    {
                        type: "kv",
                        label: "Early Exit",
                        items: [
                            { label: "n", value: n },
                            { label: "s[0]", value: "'0'" },
                            { label: "Answer", value: 0, accent: true },
                        ],
                    },
                    makeSView(0),
                    makeDpView(-1, [], true),
                ],
            });
            return steps;
        }

        dp[n] = 1;
        dp[n - 1] = s[n - 1] > "0" ? 1 : 0;

        steps.push({
            title: `Initialize base cases: \`dp[${n}] = 1\`, \`dp[${n - 1}] = ${dp[n - 1]}\``,
            note: `Empty suffix has $1$ decoding; \`dp[${n - 1}]\` is initialized from \`s[${n - 1}] = '${s[n - 1]}'\`.`,
            activeLine: 6,
            vars: { n, [`dp[${n}]`]: 1, [`dp[${n - 1}]`]: dp[n - 1] },
            views: [
                {
                    type: "kv",
                    label: "Initialization",
                    items: [
                        { label: "n", value: n },
                        { label: `dp[${n}]`, value: 1 },
                        { label: `dp[${n - 1}]`, value: dp[n - 1], accent: true },
                    ],
                },
                makeSView(n - 1),
                makeDpView(n - 1, [n]),
            ],
        });

        for (let i = n - 1; i >= 0; i -= 1) {
            const ch = s[i];
            const nextCh = i + 1 < n ? s[i + 1] : "\0";
            let activeLine = 15;
            let deps = [i + 1];
            let pairIdx = -1;
            let branchNote = "";

            if (ch === "0") {
                dp[i] = 0;
                activeLine = 9;
                deps = [];
                branchNote = `\`s[${i}] == '0'\` cannot start a valid code, so \`dp[${i}] = 0\`.`;
            } else if (ch === "1" && "0" <= nextCh && nextCh <= "9") {
                dp[i] = Math.min(dp[i + 1] + dp[i + 2], 2147483647);
                activeLine = 11;
                deps = [i + 1, i + 2];
                pairIdx = i + 1;
                branchNote = `Pair \`"${ch}${nextCh}"\` is in \`10..19\`: \`dp[${i}] = dp[${i + 1}] + dp[${i + 2}] = ${dp[i + 1]} + ${dp[i + 2]} = ${dp[i]}\`.`;
            } else if (ch === "2" && "0" <= nextCh && nextCh <= "6") {
                dp[i] = Math.min(dp[i + 1] + dp[i + 2], 2147483647);
                activeLine = 13;
                deps = [i + 1, i + 2];
                pairIdx = i + 1;
                branchNote = `Pair \`"${ch}${nextCh}"\` is in \`20..26\`: \`dp[${i}] = dp[${i + 1}] + dp[${i + 2}] = ${dp[i + 1]} + ${dp[i + 2]} = ${dp[i]}\`.`;
            } else {
                dp[i] = dp[i + 1];
                activeLine = 15;
                deps = [i + 1];
                branchNote =
                    i + 1 < n
                        ? `Pair \`"${ch}${nextCh}"\` exceeds \`26\`: take single digit \`'${ch}'\`, so \`dp[${i}] = dp[${i + 1}] = ${dp[i]}\`.`
                        : `At last digit \`'${ch}'\` (\`s[n]\` is null terminator): \`dp[${i}] = dp[${i + 1}] = ${dp[i]}\`.`;
            }

            steps.push({
                title: `\`i = ${i}\` (\`s[${i}] = '${ch}'\`) $\\to$ \`dp[${i}] = ${dp[i]}\``,
                note: branchNote,
                activeLine,
                vars: {
                    i,
                    "s[i]": ch,
                    "s[i+1]": i + 1 < n ? nextCh : "'\\0'",
                    [`dp[${i}]`]: dp[i],
                },
                views: [
                    {
                        type: "kv",
                        label: "Transition",
                        items: [
                            { label: "i", value: i },
                            { label: "s[i]", value: `'${ch}'` },
                            { label: "s[i+1]", value: i + 1 < n ? `'${nextCh}'` : "'\\0'" },
                            { label: `dp[${i}]`, value: dp[i], accent: true },
                        ],
                    },
                    makeSView(i, pairIdx),
                    makeDpView(i, deps),
                ],
            });
        }

        steps.push({
            title: `Done — Return \`dp[0] = ${dp[0]}\``,
            note: `There ${dp[0] === 1 ? "is" : "are"} $${dp[0]}$ valid way${dp[0] === 1 ? "" : "s"} to decode \`"${s}"\`.`,
            activeLine: 17,
            vars: { result: dp[0] },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "s", value: `"${s}"` },
                        { label: "dp[0]", value: dp[0], accent: true },
                    ],
                },
                makeSView(-1),
                makeDpView(0, [], true),
            ],
        });

        return steps;
    },
};
