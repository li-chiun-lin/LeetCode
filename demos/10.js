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

export default {
    id: 10,
    title: "10. Regular Expression Matching — Recursive DFS Trace",
    subtitle:
        "Traces `dfs(s, p, sIdx, pIdx)` handling `.` wildcards and `x*` pairs (`0` times via `dfs(sIdx, pIdx + 2)` or `1+` via `firstMatch && dfs(sIdx + 1, pIdx)`).",
    presets: [
        { name: "No Match", input: { s: "aa", p: "a" } },
        { name: "Star Repeat", input: { s: "aa", p: "a*" } },
        { name: "Wildcard Star", input: { s: "ab", p: ".*" } },
        { name: "Skip & Match", input: { s: "aab", p: "c*a*b" } },
    ],
    fields: [
        { key: "s", label: "s (string, max 12)", type: "text", placeholder: "aab" },
        { key: "p", label: "p (pattern, max 14)", type: "text", placeholder: "c*a*b" },
    ],
    code: [
        "bool dfs(string& s, string& p, int sIdx, int pIdx) {",
        "    if (pIdx == pLen) return sIdx == sLen;",
        "    bool firstMatch = sIdx < sLen && (s[sIdx] == p[pIdx] || p[pIdx] == '.');",
        "    if (pIdx + 1 < pLen && p[pIdx + 1] == '*')",
        "        return dfs(s, p, sIdx, pIdx + 2) ||",
        "               (firstMatch && dfs(s, p, sIdx + 1, pIdx));",
        "    else",
        "        return firstMatch && dfs(s, p, sIdx + 1, pIdx + 1);",
        "}",
    ],
    trace(input) {
        const s = input?.s;
        const p = input?.p;
        if (typeof s !== "string" || typeof p !== "string") {
            throw new Error("Both s and p must be strings.");
        }
        if (s.length > 12 || p.length > 14) {
            throw new Error("Please keep s <= 12 chars and p <= 14 chars to avoid huge DFS trees.");
        }

        const sLen = s.length;
        const pLen = p.length;
        const steps = [];
        const callStack = [];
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
            callStack.push({ sIdx, pIdx });

            if (pIdx === pLen) {
                const ok = sIdx === sLen;
                pushStep({
                    title: "Base case `pIdx == pLen` at `dfs(" + sIdx + ", " + pIdx + ")` $\\to$ `" + ok + "`",
                    note: "Pattern exhausted (`pIdx = " + pIdx + "`). Return `sIdx == sLen` (`" + sIdx + " == " + sLen + "` $\\to$ `" + ok + "`).",
                    activeLine: 1,
                    vars: { sIdx, pIdx, result: String(ok) },
                    views: [
                        {
                            type: "kv",
                            label: "Call State",
                            items: [
                                { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                                { label: "Branch", value: "Base pIdx == pLen" },
                                { label: "Return", value: String(ok), accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: makeTokenItems(s, sIdx),
                            pointers: [{ index: sIdx, name: "sIdx", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "p",
                            items: makeTokenItems(p, pIdx),
                            pointers: [{ index: pIdx, name: "pIdx", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "DFS Call Stack",
                            frontLabel: "Bottom",
                            backLabel: "Top",
                            items: stackQueueItems(callStack),
                        },
                    ],
                });
                callStack.pop();
                return ok;
            }

            const firstMatch = sIdx < sLen && (s[sIdx] === p[pIdx] || p[pIdx] === ".");
            const hasStar = pIdx + 1 < pLen && p[pIdx + 1] === "*";

            if (hasStar) {
                pushStep({
                    title: "`dfs(" + sIdx + ", " + pIdx + ")`: Star `" + p[pIdx] + "*` — Try skip `dfs(" + sIdx + ", " + (pIdx + 2) + ")` first",
                    note: "`p[pIdx + 1] == '*'`, `firstMatch = " + firstMatch + "`. Try matching $0$ copies of `'" + p[pIdx] + "'` via `dfs(" + sIdx + ", " + (pIdx + 2) + ")`.",
                    activeLine: 4,
                    vars: { sIdx, pIdx, firstMatch: String(firstMatch), pair: `${p[pIdx]}*` },
                    views: [
                        {
                            type: "kv",
                            label: "Call State",
                            items: [
                                { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                                { label: "firstMatch?", value: String(firstMatch) },
                                { label: "Branch", value: `Skip ${p[pIdx]}* → pIdx+2` },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: makeTokenItems(s, sIdx),
                            pointers: [{ index: sIdx, name: "sIdx", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "p",
                            items: makeTokenItems(p, pIdx, pIdx + 1),
                            pointers: [
                                { index: pIdx, name: "pIdx", position: "top" },
                                { index: pIdx + 1, name: "*", position: "bottom", color: "#b45309" },
                            ],
                        },
                        {
                            type: "queue",
                            label: "DFS Call Stack",
                            frontLabel: "Bottom",
                            backLabel: "Top",
                            items: stackQueueItems(callStack),
                        },
                    ],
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
                        title: "`dfs(" + sIdx + ", " + pIdx + ")`: Skip failed — Consume `" + s[sIdx] + "` via `dfs(" + (sIdx + 1) + ", " + pIdx + ")`",
                        note: "Skipping failed and `firstMatch == true` (`'" + s[sIdx] + "'` matches `'" + p[pIdx] + "'`), so consume one char and keep `pIdx = " + pIdx + "`.",
                        activeLine: 5,
                        vars: { sIdx, pIdx, firstMatch: "true" },
                        views: [
                            {
                                type: "kv",
                                label: "Call State",
                                items: [
                                    { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                                    { label: "firstMatch?", value: "true", accent: true },
                                    { label: "Branch", value: "Consume → sIdx+1, pIdx" },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: makeTokenItems(s, sIdx),
                                pointers: [{ index: sIdx, name: "sIdx", position: "top" }],
                            },
                            {
                                type: "array",
                                label: "p",
                                items: makeTokenItems(p, pIdx, pIdx + 1),
                                pointers: [
                                    { index: pIdx, name: "pIdx", position: "top" },
                                    { index: pIdx + 1, name: "*", position: "bottom", color: "#b45309" },
                                ],
                            },
                            {
                                type: "queue",
                                label: "DFS Call Stack",
                                frontLabel: "Bottom",
                                backLabel: "Top",
                                items: stackQueueItems(callStack),
                            },
                        ],
                    });
                    const res = dfs(sIdx + 1, pIdx);
                    callStack.pop();
                    return res;
                }

                pushStep({
                    title: "`dfs(" + sIdx + ", " + pIdx + ")`: Both branches failed $\\to$ `false`",
                    note: "Skip failed and `firstMatch == false`, so `dfs(" + sIdx + ", " + pIdx + ")` returns `false`.",
                    activeLine: 5,
                    vars: { sIdx, pIdx, firstMatch: "false", result: "false" },
                    views: [
                        {
                            type: "kv",
                            label: "Call State",
                            items: [
                                { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                                { label: "firstMatch?", value: "false" },
                                { label: "Return", value: "false" },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: makeTokenItems(s, sIdx),
                            pointers: [{ index: sIdx, name: "sIdx", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "p",
                            items: makeTokenItems(p, pIdx, pIdx + 1),
                            pointers: [{ index: pIdx, name: "pIdx", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "DFS Call Stack",
                            frontLabel: "Bottom",
                            backLabel: "Top",
                            items: stackQueueItems(callStack),
                        },
                    ],
                });
                callStack.pop();
                return false;
            }

            if (!firstMatch) {
                pushStep({
                    title: "`dfs(" + sIdx + ", " + pIdx + ")`: Mismatch (`firstMatch = false`) $\\to$ `false`",
                    note: (sIdx >= sLen ? "`sIdx == sLen` while pattern still expects `'" + p[pIdx] + "'`." : "`s[" + sIdx + "] = '" + s[sIdx] + "'` does not match `p[" + pIdx + "] = '" + p[pIdx] + "'`.") + " Return `false`.",
                    activeLine: 7,
                    vars: { sIdx, pIdx, firstMatch: "false", result: "false" },
                    views: [
                        {
                            type: "kv",
                            label: "Call State",
                            items: [
                                { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                                { label: "firstMatch?", value: "false" },
                                { label: "Return", value: "false" },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: makeTokenItems(s, sIdx),
                            pointers: [{ index: sIdx, name: "sIdx", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "p",
                            items: makeTokenItems(p, pIdx),
                            pointers: [{ index: pIdx, name: "pIdx", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "DFS Call Stack",
                            frontLabel: "Bottom",
                            backLabel: "Top",
                            items: stackQueueItems(callStack),
                        },
                    ],
                });
                callStack.pop();
                return false;
            }

            pushStep({
                title: "`dfs(" + sIdx + ", " + pIdx + ")`: Matched `'" + s[sIdx] + "'` with `'" + p[pIdx] + "'` $\\to$ `dfs(" + (sIdx + 1) + ", " + (pIdx + 1) + ")`",
                note: "`firstMatch == true` and no trailing `*`, so advance both pointers to `(" + (sIdx + 1) + ", " + (pIdx + 1) + ")`.",
                activeLine: 7,
                vars: { sIdx, pIdx, firstMatch: "true" },
                views: [
                    {
                        type: "kv",
                        label: "Call State",
                        items: [
                            { label: "Call", value: `dfs(${sIdx}, ${pIdx})` },
                            { label: "firstMatch?", value: "true", accent: true },
                            { label: "Branch", value: `Advance → (${sIdx + 1}, ${pIdx + 1})` },
                        ],
                    },
                    {
                        type: "array",
                        label: "s",
                        items: makeTokenItems(s, sIdx),
                        pointers: [{ index: sIdx, name: "sIdx", position: "top" }],
                    },
                    {
                        type: "array",
                        label: "p",
                        items: makeTokenItems(p, pIdx),
                        pointers: [{ index: pIdx, name: "pIdx", position: "top" }],
                    },
                    {
                        type: "queue",
                        label: "DFS Call Stack",
                        frontLabel: "Bottom",
                        backLabel: "Top",
                        items: stackQueueItems(callStack),
                    },
                ],
            });
            const res = dfs(sIdx + 1, pIdx + 1);
            callStack.pop();
            return res;
        }

        const matched = dfs(0, 0);
        if (truncated) {
            steps.push({
                title: "Trace capped at `" + MAX_STEPS + "` steps",
                note: "DFS trace reached the `" + MAX_STEPS + "`-step limit for this input.",
                activeLine: 0,
                vars: { steps: MAX_STEPS },
                views: [
                    {
                        type: "kv",
                        label: "Trace Truncated",
                        items: [{ label: "Max Steps", value: MAX_STEPS, accent: true }],
                    },
                ],
            });
        } else {
            steps.push({
                title: "Result — `isMatch(\"" + s + "\", \"" + p + "\") = " + matched + "`",
                note: matched ? "Pattern `p` matches the entire string `s`." : "No DFS path matched the entire string `s`.",
                activeLine: 0,
                vars: { result: String(matched) },
                views: [
                    {
                        type: "kv",
                        label: "Final Result",
                        items: [
                            { label: "s", value: `"${s}"` },
                            { label: "p", value: `"${p}"` },
                            { label: "Result", value: String(matched), accent: true },
                        ],
                    },
                ],
            });
        }

        return steps;
    },
};
