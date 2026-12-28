const MAX_STEPS = 200;

function makeTokenItems(str, activeIdx, starIdx = -1, matchedSet = new Set()) {
    const arr = [...str, "END"];
    return arr.map((ch, idx) => {
        if (idx === activeIdx) return { value: ch, state: "active" };
        if (idx === starIdx) return { value: ch, state: "highlight" };
        if (matchedSet.has(idx)) return { value: ch, state: "found" };
        if (idx === arr.length - 1) return { value: ch, state: "muted" };
        return { value: ch, state: "default" };
    });
}

function stackQueueItems(stack) {
    return stack.map((frame, idx) => ({
        value: `dfs(${frame.sIdx}, ${frame.pIdx})`,
        tag: idx === stack.length - 1 ? "active" : undefined,
        state: idx === stack.length - 1 ? "active" : "default",
    }));
}

function validateInput(input) {
    const s = input?.s;
    const p = input?.p;
    if (typeof s !== "string" || typeof p !== "string") {
        throw new Error("Both s and p must be strings.");
    }
    if (s.length > 12 || p.length > 14) {
        throw new Error("Please keep s <= 12 chars and p <= 14 chars to avoid huge traces.");
    }
    return { s, p };
}

function buildGridRows(table, s, p, activeR, activeC, depCells = [], formatCell = (v) => v) {
    const rowHeaders = [...s, "END"].map((ch, i) => `${i}:${ch}`);
    const colHeaders = [...p, "END"].map((ch, j) => `${j}:${ch}`);
    const depSet = new Set(depCells.map(([r, c]) => `${r},${c}`));
    const rows = table.map((row) => row.map((v) => formatCell(v)));
    const states = table.map((row, r) =>
        row.map((v, c) => {
            if (r === activeR && c === activeC) return "active";
            if (depSet.has(`${r},${c}`)) return "highlight";
            if (v === true || v === 1) return "found";
            if (v === false || v === 0) return "removed";
            return "muted";
        })
    );
    return { rowHeaders, colHeaders, rows, states };
}

function tracePlainDfs(input) {
    const { s, p } = validateInput(input);
    const sLen = s.length;
    const pLen = p.length;
    const steps = [];
    const callStack = [];
    let calls = 0;
    let peakStack = 0;
    let truncated = false;

    function pushStep(step) {
        if (steps.length >= MAX_STEPS) {
            truncated = true;
            return false;
        }
        steps.push(step);
        return true;
    }

    function dfs(sIdx, pIdx) {
        if (truncated) return false;
        calls += 1;
        callStack.push({ sIdx, pIdx });
        if (callStack.length > peakStack) peakStack = callStack.length;

        const baseViews = (kvItems, starIdx = -1) => [
            {
                type: "array",
                label: "s",
                items: makeTokenItems(s, sIdx),
                pointers: [{ index: sIdx, name: "sIdx", position: "top" }],
            },
            {
                type: "array",
                label: "p",
                items: makeTokenItems(p, pIdx, starIdx),
                pointers:
                    starIdx >= 0
                        ? [
                              { index: pIdx, name: "pIdx", position: "top" },
                              { index: starIdx, name: "*", position: "bottom", color: "#b45309" },
                          ]
                        : [{ index: pIdx, name: "pIdx", position: "top" }],
            },
            {
                type: "kv",
                label: "Call State (Measured)",
                items: [
                    ...kvItems,
                    { label: "Calls", value: calls },
                    { label: "Peak Stack", value: peakStack },
                ],
            },
            {
                type: "queue",
                label: "DFS Call Stack",
                frontLabel: "Bottom",
                backLabel: "Top",
                items: stackQueueItems(callStack),
            },
        ];

        if (pIdx === pLen) {
            const ok = sIdx === sLen;
            pushStep({
                title: "Base case `pIdx == pLen` at `dfs(" + sIdx + ", " + pIdx + ")` $\\to$ `" + ok + "`",
                note: "Pattern exhausted (`pIdx = " + pIdx + "`). Return `sIdx == sLen` (`" + sIdx + " == " + sLen + "` $\\to$ `" + ok + "`).",
                vars: { sIdx, pIdx, calls, peakStack, result: String(ok) },
                views: baseViews([
                    { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                    { label: "Return", value: String(ok), accent: true },
                ]),
            });
            callStack.pop();
            return ok;
        }

        const firstMatch = sIdx < sLen && (s[sIdx] === p[pIdx] || p[pIdx] === ".");
        const hasStar = pIdx + 1 < pLen && p[pIdx + 1] === "*";

        if (hasStar) {
            pushStep({
                title: "`dfs(" + sIdx + ", " + pIdx + ")`: Star `" + p[pIdx] + "*` — Try skip `dfs(" + sIdx + ", " + (pIdx + 2) + ")` first",
                note: "`p[pIdx + 1] == '*'`, `firstMatch = " + firstMatch + "`. Try $0$ copies of `'" + p[pIdx] + "'` via `dfs(" + sIdx + ", " + (pIdx + 2) + ")`.",
                vars: { sIdx, pIdx, calls, peakStack, firstMatch: String(firstMatch) },
                views: baseViews(
                    [
                        { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                        { label: "Branch", value: `Skip ${p[pIdx]}* -> pIdx+2` },
                    ],
                    pIdx + 1
                ),
            });

            if (dfs(sIdx, pIdx + 2)) {
                callStack.pop();
                return true;
            }
            if (truncated) {
                callStack.pop();
                return false;
            }

            if (firstMatch) {
                pushStep({
                    title: "`dfs(" + sIdx + ", " + pIdx + ")`: Skip failed — Consume `'" + s[sIdx] + "'`, stay on `" + p[pIdx] + "*`",
                    note: "Skipping failed, but `firstMatch == true`. Advance `sIdx` to `" + (sIdx + 1) + "` and keep `pIdx = " + pIdx + "`.",
                    vars: { sIdx, pIdx, calls, peakStack, firstMatch: "true" },
                    views: baseViews(
                        [
                            { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                            { label: "Branch", value: `Consume -> (${sIdx + 1}, ${pIdx})`, accent: true },
                        ],
                        pIdx + 1
                    ),
                });
                const res = dfs(sIdx + 1, pIdx);
                callStack.pop();
                return res;
            }

            pushStep({
                title: "`dfs(" + sIdx + ", " + pIdx + ")`: Skip failed & `firstMatch = false` $\\to$ `false`",
                note: "Neither $0$ nor $1+$ copies of `" + p[pIdx] + "*` can match here. Return `false`.",
                vars: { sIdx, pIdx, calls, peakStack, result: "false" },
                views: baseViews(
                    [
                        { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                        { label: "Return", value: "false" },
                    ],
                    pIdx + 1
                ),
            });
            callStack.pop();
            return false;
        }

        if (!firstMatch) {
            pushStep({
                title: "`dfs(" + sIdx + ", " + pIdx + ")`: Mismatch (`firstMatch = false`) $\\to$ `false`",
                note:
                    (sIdx >= sLen
                        ? "`sIdx == sLen` while pattern still expects `'" + p[pIdx] + "'`."
                        : "`s[" + sIdx + "] = '" + s[sIdx] + "'` does not match `p[" + pIdx + "] = '" + p[pIdx] + "'`.") +
                    " Return `false`.",
                vars: { sIdx, pIdx, calls, peakStack, result: "false" },
                views: baseViews([
                    { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                    { label: "Return", value: "false" },
                ]),
            });
            callStack.pop();
            return false;
        }

        pushStep({
            title: "`dfs(" + sIdx + ", " + pIdx + ")`: Matched `'" + s[sIdx] + "'` with `'" + p[pIdx] + "'` $\\to$ `dfs(" + (sIdx + 1) + ", " + (pIdx + 1) + ")`",
            note: "`firstMatch == true` and no trailing `*`, so advance both pointers to `(" + (sIdx + 1) + ", " + (pIdx + 1) + ")`.",
            vars: { sIdx, pIdx, calls, peakStack, firstMatch: "true" },
            views: baseViews([
                { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                { label: "Branch", value: `Advance -> (${sIdx + 1}, ${pIdx + 1})`, accent: true },
            ]),
        });
        const res = dfs(sIdx + 1, pIdx + 1);
        callStack.pop();
        return res;
    }

    const matched = dfs(0, 0);
    steps.push({
        title: truncated
            ? "Trace capped at `" + MAX_STEPS + "` steps"
            : "Result — `isMatch(\"" + s + "\", \"" + p + "\") = " + matched + "`",
        note: truncated
            ? "Plain DFS reached `" + MAX_STEPS + "` steps (" + calls + " calls, peak stack " + peakStack + "). Compare with Memoized DFS!"
            : "Measured for this input: `" + calls + "` recursive calls, peak stack depth `" + peakStack + "`.",
        vars: { calls, peakStack, result: String(matched) },
        views: [
            {
                type: "kv",
                label: "Plain DFS Summary (Measured)",
                items: [
                    { label: "Result", value: truncated ? "capped" : String(matched), accent: true },
                    { label: "Calls", value: calls },
                    { label: "Peak Stack", value: peakStack },
                ],
            },
        ],
    });
    return steps;
}

function traceMemoDfs(input) {
    const { s, p } = validateInput(input);
    const sLen = s.length;
    const pLen = p.length;
    const memo = Array.from({ length: sLen + 1 }, () => Array(pLen + 1).fill(-1));
    const steps = [];
    const callStack = [];
    let calls = 0;
    let cacheHits = 0;
    let uniqueStates = 0;
    let peakStack = 0;
    let truncated = false;

    function pushStep(step) {
        if (steps.length >= MAX_STEPS) {
            truncated = true;
            return false;
        }
        steps.push(step);
        return true;
    }

    function snapshotViews(sIdx, pIdx, kvItems, starIdx = -1) {
        const g = buildGridRows(memo, s, p, sIdx, pIdx, [], (v) => (v === -1 ? "·" : v === 1 ? "T" : "F"));
        return [
            {
                type: "array",
                label: "s",
                items: makeTokenItems(s, sIdx),
                pointers: [{ index: sIdx, name: "sIdx", position: "top" }],
            },
            {
                type: "array",
                label: "p",
                items: makeTokenItems(p, pIdx, starIdx),
                pointers:
                    starIdx >= 0
                        ? [
                              { index: pIdx, name: "pIdx", position: "top" },
                              { index: starIdx, name: "*", position: "bottom", color: "#b45309" },
                          ]
                        : [{ index: pIdx, name: "pIdx", position: "top" }],
            },
            {
                type: "grid",
                label: "Memo Table memo[sIdx][pIdx] (T/F cached, · unvisited)",
                ...g,
            },
            {
                type: "kv",
                label: "Counters (Measured)",
                items: [
                    ...kvItems,
                    { label: "Calls", value: calls },
                    { label: "Cache Hits", value: cacheHits },
                    { label: "Unique", value: uniqueStates },
                    { label: "Peak Stack", value: peakStack },
                ],
            },
            {
                type: "queue",
                label: "DFS Call Stack",
                frontLabel: "Bottom",
                backLabel: "Top",
                items: stackQueueItems(callStack),
            },
        ];
    }

    function dfs(sIdx, pIdx) {
        if (truncated) return false;
        calls += 1;
        callStack.push({ sIdx, pIdx });
        if (callStack.length > peakStack) peakStack = callStack.length;

        if (memo[sIdx][pIdx] !== -1) {
            cacheHits += 1;
            const cached = memo[sIdx][pIdx] === 1;
            pushStep({
                title: "Cache hit at `memo[" + sIdx + "][" + pIdx + "]` $\\to$ `" + cached + "`",
                note: "State `(" + sIdx + ", " + pIdx + ")` was already solved! Return cached `" + cached + "` without re-exploring.",
                vars: { sIdx, pIdx, calls, cacheHits, uniqueStates, peakStack },
                views: snapshotViews(sIdx, pIdx, [{ label: "Event", value: `HIT -> ${cached}`, accent: true }]),
            });
            callStack.pop();
            return cached;
        }

        let ans = false;
        let starIdx = -1;
        if (pIdx === pLen) {
            ans = sIdx === sLen;
        } else {
            const firstMatch = sIdx < sLen && (s[sIdx] === p[pIdx] || p[pIdx] === ".");
            if (pIdx + 1 < pLen && p[pIdx + 1] === "*") {
                starIdx = pIdx + 1;
                pushStep({
                    title: "`dfs(" + sIdx + ", " + pIdx + ")`: Explore `" + p[pIdx] + "*` (skip first)",
                    note: "Unvisited state `(" + sIdx + ", " + pIdx + ")`. Try skipping `" + p[pIdx] + "*` via `(" + sIdx + ", " + (pIdx + 2) + ")`.",
                    vars: { sIdx, pIdx, calls, cacheHits, uniqueStates, peakStack },
                    views: snapshotViews(sIdx, pIdx, [{ label: "Branch", value: `Skip ${p[pIdx]}*` }], starIdx),
                });
                ans = dfs(sIdx, pIdx + 2) || (firstMatch && dfs(sIdx + 1, pIdx));
            } else {
                pushStep({
                    title: "`dfs(" + sIdx + ", " + pIdx + ")`: Match single char (`firstMatch = " + firstMatch + "`)",
                    note: firstMatch
                        ? "Advance to `(" + (sIdx + 1) + ", " + (pIdx + 1) + ")`."
                        : "Mismatch — store `false` in `memo[" + sIdx + "][" + pIdx + "]`.",
                    vars: { sIdx, pIdx, calls, cacheHits, uniqueStates, peakStack },
                    views: snapshotViews(sIdx, pIdx, [{ label: "firstMatch", value: String(firstMatch) }]),
                });
                ans = firstMatch && dfs(sIdx + 1, pIdx + 1);
            }
        }

        memo[sIdx][pIdx] = ans ? 1 : 0;
        uniqueStates += 1;
        pushStep({
            title: "Store `memo[" + sIdx + "][" + pIdx + "] = " + ans + "`",
            note: "Memoized result `" + ans + "` for state `(" + sIdx + ", " + pIdx + ")`. Unique states stored: `" + uniqueStates + "`.",
            vars: { sIdx, pIdx, calls, cacheHits, uniqueStates, peakStack },
            views: snapshotViews(sIdx, pIdx, [{ label: "Store", value: String(ans), accent: true }], starIdx),
        });
        callStack.pop();
        return ans;
    }

    const matched = dfs(0, 0);
    const g = buildGridRows(memo, s, p, 0, 0, [], (v) => (v === -1 ? "·" : v === 1 ? "T" : "F"));
    steps.push({
        title: "Result — `isMatch(\"" + s + "\", \"" + p + "\") = " + matched + "`",
        note: "Measured: `" + calls + "` calls, `" + cacheHits + "` cache hits, `" + uniqueStates + "` unique states, peak stack `" + peakStack + "`.",
        vars: { calls, cacheHits, uniqueStates, peakStack, result: String(matched) },
        views: [
            {
                type: "grid",
                label: "Final Memo Table memo[sIdx][pIdx]",
                ...g,
            },
            {
                type: "kv",
                label: "Memoized DFS Summary (Measured)",
                items: [
                    { label: "Result", value: String(matched), accent: true },
                    { label: "Calls", value: calls },
                    { label: "Cache Hits", value: cacheHits },
                    { label: "Unique", value: uniqueStates },
                    { label: "Peak Stack", value: peakStack },
                ],
            },
        ],
    });
    return steps;
}

function traceBottomUpDp(input) {
    const { s, p } = validateInput(input);
    const sLen = s.length;
    const pLen = p.length;
    const dp = Array.from({ length: sLen + 1 }, () => Array(pLen + 1).fill(null));
    const steps = [];
    let writes = 0;

    for (let i = 0; i < sLen; i += 1) dp[i][pLen] = false;
    dp[sLen][pLen] = true;
    writes += 1;

    steps.push({
        title: "Base case: `dp[" + sLen + "][" + pLen + "] = true`",
        note: "Two empty suffixes match. All other cells in the last column (`j = " + pLen + "`) are `false`.",
        vars: { writes, stored: (sLen + 1) * (pLen + 1) },
        views: [
            {
                type: "array",
                label: "s",
                items: makeTokenItems(s, sLen),
                pointers: [{ index: sLen, name: "i", position: "top" }],
            },
            {
                type: "array",
                label: "p",
                items: makeTokenItems(p, pLen),
                pointers: [{ index: pLen, name: "j", position: "top" }],
            },
            {
                type: "grid",
                label: "DP Table dp[i][j] (s[i..] matches p[j..])",
                ...buildGridRows(dp, s, p, sLen, pLen, [], (v) => (v === null ? "·" : v ? "T" : "F")),
            },
            {
                type: "kv",
                label: "Table Stats (Measured)",
                items: [
                    { label: "Writes", value: writes, accent: true },
                    { label: "Table Cells", value: (sLen + 1) * (pLen + 1) },
                ],
            },
        ],
    });

    for (let i = sLen; i >= 0; i -= 1) {
        for (let j = pLen - 1; j >= 0; j -= 1) {
            const firstMatch = i < sLen && (s[i] === p[j] || p[j] === ".");
            const hasStar = j + 1 < pLen && p[j + 1] === "*";
            let deps;
            let ruleText;
            if (hasStar) {
                const skip = Boolean(dp[i][j + 2]);
                const take = firstMatch && Boolean(dp[i + 1]?.[j]);
                dp[i][j] = skip || take;
                deps = firstMatch && i + 1 <= sLen ? [[i, j + 2], [i + 1, j]] : [[i, j + 2]];
                ruleText = `dp[${i}][${j + 2}](${skip ? "T" : "F"}) || (match=${firstMatch} && dp[${i + 1}][${j}]) -> ${dp[i][j] ? "T" : "F"}`;
            } else {
                const diag = firstMatch && Boolean(dp[i + 1]?.[j + 1]);
                dp[i][j] = diag;
                deps = firstMatch && i + 1 <= sLen ? [[i + 1, j + 1]] : [];
                ruleText = `match=${firstMatch} && dp[${i + 1}][${j + 1}] -> ${dp[i][j] ? "T" : "F"}`;
            }
            writes += 1;

            if (steps.length < MAX_STEPS - 1) {
                steps.push({
                    title: "`dp[" + i + "][" + j + "] = " + dp[i][j] + "`" + (hasStar ? " (star `" + p[j] + "*`)" : ""),
                    note: "`" + ruleText + "`",
                    vars: { i, j, writes, stored: (sLen + 1) * (pLen + 1) },
                    views: [
                        {
                            type: "array",
                            label: "s",
                            items: makeTokenItems(s, i),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "p",
                            items: makeTokenItems(p, j, hasStar ? j + 1 : -1),
                            pointers: hasStar
                                ? [
                                      { index: j, name: "j", position: "top" },
                                      { index: j + 1, name: "*", position: "bottom", color: "#b45309" },
                                  ]
                                : [{ index: j, name: "j", position: "top" }],
                        },
                        {
                            type: "grid",
                            label: "DP Table dp[i][j] (s[i..] matches p[j..])",
                            ...buildGridRows(dp, s, p, i, j, deps, (v) => (v === null ? "·" : v ? "T" : "F")),
                        },
                        {
                            type: "kv",
                            label: "Transition (Measured)",
                            items: [
                                { label: "Cell", value: `dp[${i}][${j}] = ${dp[i][j]}`, accent: true },
                                { label: "Writes", value: writes },
                                { label: "Table Cells", value: (sLen + 1) * (pLen + 1) },
                            ],
                        },
                    ],
                });
            }
        }
    }

    const ans = Boolean(dp[0][0]);
    steps.push({
        title: "Result — `dp[0][0] = " + ans + "`",
        note: "Bottom-up DP completed with `" + writes + "` writes across `" + (sLen + 1) * (pLen + 1) + "` table cells.",
        vars: { writes, stored: (sLen + 1) * (pLen + 1), result: String(ans) },
        views: [
            {
                type: "grid",
                label: "Final DP Table dp[i][j]",
                ...buildGridRows(dp, s, p, 0, 0, [], (v) => (v === null ? "·" : v ? "T" : "F")),
            },
            {
                type: "kv",
                label: "Bottom-Up DP Summary (Measured)",
                items: [
                    { label: "Result", value: String(ans), accent: true },
                    { label: "Writes", value: writes },
                    { label: "Table Cells", value: (sLen + 1) * (pLen + 1) },
                ],
            },
        ],
    });
    return steps;
}

export default {
    id: 10,
    title: "10. Regular Expression Matching — DFS vs Memo vs DP",
    subtitle: "Compare plain recursive DFS, memoized top-down DFS, and bottom-up 2D DP on identical inputs with measured operation counts.",
    presets: [
        { name: "No Match", input: { s: "aa", p: "a" } },
        { name: "Star Repeat", input: { s: "aa", p: "a*" } },
        { name: "Wildcard Star", input: { s: "ab", p: ".*" } },
        { name: "Skip & Match", input: { s: "aab", p: "c*a*b" } },
        { name: "Repeated States", input: { s: "aab", p: "a*a*c" } },
    ],
    fields: [
        { key: "s", label: "s (string, max 12)", type: "text", placeholder: "aab" },
        { key: "p", label: "p (pattern, max 14)", type: "text", placeholder: "c*a*b" },
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const alpha = ["a", "b", "c"];
        const pick = (arr) => arr[randInt(0, arr.length - 1)];
        const s = Array.from({ length: randInt(2, 5) }, () => pick(alpha)).join("");
        const parts = [];
        const tokens = randInt(2, 4);
        for (let i = 0; i < tokens; i += 1) {
            const ch = Math.random() < 0.2 ? "." : pick(alpha);
            parts.push(Math.random() < 0.55 ? `${ch}*` : ch);
        }
        return { s, p: parts.join("") };
    },
    approaches: [
        {
            name: "Plain Recursive DFS",
            subtitle: "Exponential worst-case time, $O(m+n)$ stack — no caching of repeated `(sIdx, pIdx)` states.",
            code: [
                "class Solution {",
                "    bool dfs(string& s, string& p, int sIdx, int pIdx) {",
                "        int sLen = s.size();",
                "        int pLen = p.size();",
                "        if (pIdx == pLen) return sIdx == sLen;",
                "        bool firstMatch = sIdx < sLen && (s[sIdx] == p[pIdx] || p[pIdx] == '.');",
                "        if (pIdx + 1 < pLen && p[pIdx + 1] == '*')",
                "            return dfs(s, p, sIdx, pIdx + 2) || (firstMatch && dfs(s, p, sIdx + 1, pIdx));",
                "        return firstMatch && dfs(s, p, sIdx + 1, pIdx + 1);",
                "    }",
                "public:",
                "    bool isMatch(string s, string p) { return dfs(s, p, 0, 0); }",
                "};",
            ],
            trace: tracePlainDfs,
        },
        {
            name: "Memoized DFS (Top-Down DP)",
            subtitle: "$O(mn)$ time and space — caches every `(sIdx, pIdx)` state so overlapping subproblems become cache hits.",
            code: [
                "class Solution {",
                "    bool dfs(string& s, string& p, int sIdx, int pIdx, vector<vector<int>>& memo) {",
                "        if (memo[sIdx][pIdx] != -1) return memo[sIdx][pIdx] == 1;",
                "        int sLen = s.size(), pLen = p.size();",
                "        bool ans = false;",
                "        if (pIdx == pLen) ans = (sIdx == sLen);",
                "        else {",
                "            bool firstMatch = sIdx < sLen && (s[sIdx] == p[pIdx] || p[pIdx] == '.');",
                "            if (pIdx + 1 < pLen && p[pIdx + 1] == '*')",
                "                ans = dfs(s, p, sIdx, pIdx + 2, memo) || (firstMatch && dfs(s, p, sIdx + 1, pIdx, memo));",
                "            else",
                "                ans = firstMatch && dfs(s, p, sIdx + 1, pIdx + 1, memo);",
                "        }",
                "        return (memo[sIdx][pIdx] = ans ? 1 : 0) == 1;",
                "    }",
                "public:",
                "    bool isMatch(string s, string p) {",
                "        vector<vector<int>> memo(s.size() + 1, vector<int>(p.size() + 1, -1));",
                "        return dfs(s, p, 0, 0, memo);",
                "    }",
                "};",
            ],
            trace: traceMemoDfs,
        },
        {
            name: "Bottom-Up 2D DP",
            subtitle: "$O(mn)$ time and space — fills suffix table `dp[i][j]` iteratively from `(m, n)` back to `(0, 0)`.",
            code: [
                "class Solution {",
                "public:",
                "    bool isMatch(string s, string p) {",
                "        int sLen = s.size(), pLen = p.size();",
                "        vector<vector<bool>> dp(sLen + 1, vector<bool>(pLen + 1, false));",
                "        dp[sLen][pLen] = true;",
                "        for (int i = sLen; i >= 0; --i) {",
                "            for (int j = pLen - 1; j >= 0; --j) {",
                "                bool firstMatch = i < sLen && (s[i] == p[j] || p[j] == '.');",
                "                if (j + 1 < pLen && p[j + 1] == '*')",
                "                    dp[i][j] = dp[i][j + 2] || (firstMatch && dp[i + 1][j]);",
                "                else",
                "                    dp[i][j] = firstMatch && dp[i + 1][j + 1];",
                "            }",
                "        }",
                "        return dp[0][0];",
                "    }",
                "};",
            ],
            trace: traceBottomUpDp,
        },
    ],
};
