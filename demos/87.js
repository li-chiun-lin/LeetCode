export default {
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

        const buildSubstringViews = (start1, start2, len, state = "active", splitAt = -1) => [
            {
                type: "array",
                label: `s1 (slice [${start1}, ${start1 + len}))`,
                items: s1.split("").map((ch, idx) => {
                    if (idx < start1 || idx >= start1 + len) return { value: ch, state: "muted" };
                    if (splitAt > 0 && idx < start1 + splitAt) return { value: ch, state: "highlight" };
                    return { value: ch, state };
                }),
            },
            {
                type: "array",
                label: `s2 (slice [${start2}, ${start2 + len}))`,
                items: s2.split("").map((ch, idx) => {
                    if (idx < start2 || idx >= start2 + len) return { value: ch, state: "muted" };
                    return { value: ch, state };
                }),
            },
        ];

        const buildMemoView = () => ({
            type: "map",
            label: "Memoized dp states (recent)",
            emptyText: "none yet",
            entries: Array.from(memoLog.entries()).slice(-12).map(([key, val]) => ({
                key,
                value: val === 1 ? "true" : "false",
                state: val === 1 ? "found" : "removed",
            })),
        });

        const pushStep = (step) => {
            if (steps.length < MAX_TRACE_STEPS) steps.push(step);
        };

        function dfs(start1, start2, len, depth) {
            totalCalls += 1;
            const sub1 = s1.slice(start1, start1 + len);
            const sub2 = s2.slice(start2, start2 + len);
            const key = `"${sub1}" vs "${sub2}"`;

            if (dp[start1][start2][len] !== -1) {
                memoHits += 1;
                const cached = dp[start1][start2][len];
                pushStep({
                    title: `Memo hit: ${key} -> \`${cached === 1}\``,
                    note: `Reusing cached \`dp[${start1}][${start2}][${len}] = ${cached}\`.`,
                    activeLine: 2,
                    vars: { start1, start2, len, depth, cached },
                    views: [
                        {
                            type: "kv",
                            label: "Call State",
                            items: [
                                { label: "Substrings", value: `${sub1} / ${sub2}` },
                                { label: "Depth", value: depth },
                                { label: "Cached", value: cached === 1 ? "true" : "false", accent: true },
                            ],
                        },
                        ...buildSubstringViews(start1, start2, len, cached === 1 ? "found" : "removed"),
                        buildMemoView(),
                    ],
                });
                return cached === 1;
            }

            if (areEqual(start1, start2, len)) {
                dp[start1][start2][len] = 1;
                memoLog.set(key, 1);
                pushStep({
                    title: `Equal substrings: \`"${sub1}" == "${sub2}"\``,
                    note: `Cache \`dp[${start1}][${start2}][${len}] = 1\` and return \`true\`.`,
                    activeLine: 4,
                    vars: { start1, start2, len, depth, result: true },
                    views: [
                        {
                            type: "kv",
                            label: "Base Case (Equal)",
                            items: [
                                { label: "Substrings", value: `${sub1} / ${sub2}` },
                                { label: "Depth", value: depth },
                                { label: "dp", value: "1 (true)", accent: true },
                            ],
                        },
                        ...buildSubstringViews(start1, start2, len, "found"),
                        buildMemoView(),
                    ],
                });
                return true;
            }

            if (!hasSameFreq(start1, start2, len)) {
                dp[start1][start2][len] = 0;
                memoLog.set(key, 0);
                pushStep({
                    title: `Pruned by frequency: \`"${sub1}"\` vs \`"${sub2}"\``,
                    note: `Character counts differ, so cache \`dp[${start1}][${start2}][${len}] = 0\`.`,
                    activeLine: 6,
                    vars: { start1, start2, len, depth, result: false },
                    views: [
                        {
                            type: "kv",
                            label: "Base Case (Frequency Prune)",
                            items: [
                                { label: "Substrings", value: `${sub1} / ${sub2}` },
                                { label: "Depth", value: depth },
                                { label: "dp", value: "0 (false)", accent: true },
                            ],
                        },
                        ...buildSubstringViews(start1, start2, len, "removed"),
                        buildMemoView(),
                    ],
                });
                return false;
            }

            for (let i = 1; i < len; i += 1) {
                pushStep({
                    title: `Try split \`i = ${i}\` on \`"${sub1}"\` vs \`"${sub2}"\``,
                    note: `Left part \`"${s1.slice(start1, start1 + i)}"\` (len \`${i}\`), right part \`"${s1.slice(start1 + i, start1 + len)}"\` (len \`${len - i}\`).`,
                    activeLine: 8,
                    vars: { start1, start2, len, i, depth },
                    views: [
                        {
                            type: "kv",
                            label: "Split Attempt (No Swap)",
                            items: [
                                { label: "Split i", value: i, accent: true },
                                { label: "s1 halves", value: `${s1.slice(start1, start1 + i)} | ${s1.slice(start1 + i, start1 + len)}` },
                                { label: "s2 halves", value: `${s2.slice(start2, start2 + i)} | ${s2.slice(start2 + i, start2 + len)}` },
                            ],
                        },
                        ...buildSubstringViews(start1, start2, len, "active", i),
                        buildMemoView(),
                    ],
                });

                if (dfs(start1, start2, i, depth + 1) && dfs(start1 + i, start2 + i, len - i, depth + 1)) {
                    dp[start1][start2][len] = 1;
                    memoLog.set(key, 1);
                    pushStep({
                        title: `No-swap match at \`i = ${i}\`: ${key} -> \`true\``,
                        note: `Both halves scramble in order; cache \`dp[${start1}][${start2}][${len}] = 1\`.`,
                        activeLine: 10,
                        vars: { start1, start2, len, i, result: true },
                        views: [
                            {
                                type: "kv",
                                label: "Match (No Swap)",
                                items: [
                                    { label: "Split i", value: i },
                                    { label: "dp", value: "1 (true)", accent: true },
                                ],
                            },
                            ...buildSubstringViews(start1, start2, len, "found", i),
                            buildMemoView(),
                        ],
                    });
                    return true;
                }

                if (dfs(start1, start2 + len - i, i, depth + 1) && dfs(start1 + i, start2, len - i, depth + 1)) {
                    dp[start1][start2][len] = 1;
                    memoLog.set(key, 1);
                    pushStep({
                        title: `Swap match at \`i = ${i}\`: ${key} -> \`true\``,
                        note: `Swapped halves scramble; cache \`dp[${start1}][${start2}][${len}] = 1\`.`,
                        activeLine: 13,
                        vars: { start1, start2, len, i, result: true },
                        views: [
                            {
                                type: "kv",
                                label: "Match (Swapped)",
                                items: [
                                    { label: "Split i", value: i },
                                    { label: "dp", value: "1 (true)", accent: true },
                                ],
                            },
                            ...buildSubstringViews(start1, start2, len, "found", i),
                            buildMemoView(),
                        ],
                    });
                    return true;
                }
            }

            dp[start1][start2][len] = 0;
            memoLog.set(key, 0);
            pushStep({
                title: `No valid split for ${key} -> \`false\``,
                note: `Exhausted all \`i = 1..${len - 1}\`; cache \`dp[${start1}][${start2}][${len}] = 0\`.`,
                activeLine: 15,
                vars: { start1, start2, len, depth, result: false },
                views: [
                    {
                        type: "kv",
                        label: "Split Failed",
                        items: [
                            { label: "Substrings", value: `${sub1} / ${sub2}` },
                            { label: "dp", value: "0 (false)", accent: true },
                        ],
                    },
                    ...buildSubstringViews(start1, start2, len, "removed"),
                    buildMemoView(),
                ],
            });
            return false;
        }

        const answer = dfs(0, 0, n, 0);
        const cappedNote = steps.length >= MAX_TRACE_STEPS
            ? ` (Trace capped at ${MAX_TRACE_STEPS} steps; full search completed.)`
            : "";

        steps.push({
            title: `Return \`${answer}\``,
            note: `\`"${s2}"\` ${answer ? "is" : "is not"} a scrambled string of \`"${s1}"\`. Total calls: \`${totalCalls}\`, memo hits: \`${memoHits}\`.${cappedNote}`,
            activeLine: answer ? 10 : 15,
            vars: { answer, totalCalls, memoHits },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Result", value: answer ? "true" : "false", accent: true },
                        { label: "Total calls", value: totalCalls },
                        { label: "Memo hits", value: memoHits },
                        { label: "Cached states", value: memoLog.size },
                    ],
                },
                ...buildSubstringViews(0, 0, n, answer ? "found" : "removed"),
                buildMemoView(),
            ],
        });

        return steps;
    },
};
