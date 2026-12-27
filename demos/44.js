export default {
    id: 44,
    title: "44. Wildcard Matching",
    subtitle:
        "Matches `s` and `p` greedily with `starNext` and `matchStart`, only backtracking to the most recent `'*'` on a mismatch.",
    presets: [
        { name: "Star All", input: { s: "aa", p: "*" } },
        { name: "Example (True)", input: { s: "adceb", p: "*a*b" } },
        { name: "Example (False)", input: { s: "acdcb", p: "a*c?b" } },
        { name: "Question Mark", input: { s: "cb", p: "?a" } },
    ],
    fields: [
        { key: "s", label: "s (up to 16 chars)", type: "text", placeholder: "adceb" },
        { key: "p", label: "p (pattern with '?' / '*', up to 16 chars)", type: "text", placeholder: "*a*b" },
    ],
    code: [
        "bool isMatch(string s, string p) {",
        "    int starNext = 0, matchStart = 0;",
        "    int sLen = s.size(), pLen = p.size(), sIdx = 0, pIdx = 0;",
        "    while (sIdx < sLen) {",
        "        if (p[pIdx] == '?' || p[pIdx] == s[sIdx]) {",
        "            ++sIdx; ++pIdx;",
        "            continue;",
        "        }",
        "        if (p[pIdx] == '*') {",
        "            starNext = ++pIdx;",
        "            matchStart = sIdx;",
        "            continue;",
        "        }",
        "        if (starNext) {",
        "            pIdx = starNext;",
        "            sIdx = ++matchStart;",
        "            continue;",
        "        }",
        "        return false;",
        "    }",
        "    while (pIdx < pLen && p[pIdx] == '*') ++pIdx;",
        "    return pIdx == pLen;",
        "}",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        const p = String(input?.p ?? "");
        if (s.length > 16 || p.length > 16) {
            throw new Error("s and p must each be at most 16 characters.");
        }

        const sLen = s.length;
        const pLen = p.length;
        const sChars = [...s];
        const pChars = [...p];
        const steps = [];
        let starNext = 0;
        let matchStart = 0;
        let sIdx = 0;
        let pIdx = 0;

        function viewStrings(sState = "active", pState = "active") {
            return [
                {
                    type: "array",
                    label: "s",
                    items: sChars.length
                        ? sChars.map((c, idx) => ({ value: c, state: idx < sIdx ? "found" : idx === sIdx ? sState : "default" }))
                        : [{ value: "∅", state: "muted" }],
                    pointers: sIdx < sLen ? [{ index: sIdx, name: "sIdx", position: "top" }] : [],
                },
                {
                    type: "array",
                    label: "p",
                    items: pChars.length
                        ? pChars.map((c, idx) => ({
                            value: c,
                            state: idx < pIdx ? "found" : idx === pIdx ? pState : starNext > 0 && idx === starNext - 1 ? "highlight" : "default",
                        }))
                        : [{ value: "∅", state: "muted" }],
                    pointers: [
                        ...(pIdx < pLen ? [{ index: pIdx, name: "pIdx", position: "top" }] : []),
                        ...(starNext > 0 ? [{ index: starNext - 1, name: "last '*'", position: "bottom", color: "#b45309" }] : []),
                    ],
                },
            ];
        }

        while (sIdx < sLen) {
            const pc = pIdx < pLen ? pChars[pIdx] : undefined;
            if (pc === "?" || pc === sChars[sIdx]) {
                steps.push({
                    title: `Match \`s[${sIdx}] = '${sChars[sIdx]}'\` with \`p[${pIdx}] = '${pc}'\``,
                    note: "Advance both `sIdx` and `pIdx`.",
                    activeLine: 5,
                    vars: { sIdx, pIdx, starNext, matchStart },
                    views: [
                        {
                            type: "kv",
                            label: "Matcher State",
                            items: [
                                { label: "Case", value: "Direct Match", accent: true },
                                { label: "starNext", value: starNext },
                                { label: "matchStart", value: matchStart },
                            ],
                        },
                        ...viewStrings("found", "found"),
                    ],
                });
                sIdx += 1;
                pIdx += 1;
                continue;
            }

            if (pc === "*") {
                starNext = pIdx + 1;
                matchStart = sIdx;
                steps.push({
                    title: `Saw \`'*'\` at \`p[${pIdx}]\` — Bookmark \`starNext = ${starNext}\`, \`matchStart = ${matchStart}\``,
                    note: "Initially let `'*'` match empty string and advance `pIdx`.",
                    activeLine: 9,
                    vars: { sIdx, pIdx: starNext, starNext, matchStart },
                    views: [
                        {
                            type: "kv",
                            label: "Matcher State",
                            items: [
                                { label: "Case", value: "Record '*'", accent: true },
                                { label: "starNext", value: starNext },
                                { label: "matchStart", value: matchStart },
                            ],
                        },
                        ...viewStrings("highlight", "active"),
                    ],
                });
                pIdx = starNext;
                continue;
            }

            if (starNext) {
                matchStart += 1;
                steps.push({
                    title: `Mismatch — Backtrack to \`starNext = ${starNext}\`, expand \`'*'\` to \`sIdx = ${matchStart}\``,
                    note: "Consume one extra character from `s` with the most recent `'*'`.",
                    activeLine: 15,
                    vars: { sIdx: matchStart, pIdx: starNext, starNext, matchStart },
                    views: [
                        {
                            type: "kv",
                            label: "Matcher State",
                            items: [
                                { label: "Case", value: "Backtrack to '*'", accent: true },
                                { label: "starNext", value: starNext },
                                { label: "matchStart", value: matchStart },
                            ],
                        },
                        ...viewStrings("removed", "removed"),
                    ],
                });
                pIdx = starNext;
                sIdx = matchStart;
                continue;
            }

            steps.push({
                title: "Mismatch with no prior `'*'` — Return `false`",
                note: `Cannot match \`s[${sIdx}] = '${sChars[sIdx]}'\` against pattern.`,
                activeLine: 18,
                vars: { sIdx, pIdx, result: false },
                views: [
                    { type: "kv", label: "Final Result", items: [{ label: "Return", value: "false", accent: true }] },
                    ...viewStrings("removed", "removed"),
                ],
            });
            return steps;
        }

        const startSkip = pIdx;
        while (pIdx < pLen && pChars[pIdx] === "*") {
            pIdx += 1;
        }
        const matched = pIdx === pLen;

        if (pIdx > startSkip) {
            steps.push({
                title: `Skip trailing \`'*'\` in pattern (\`pIdx\`: \`${startSkip}\` $\\to$ \`${pIdx}\`)`,
                note: "Trailing wildcards match the empty suffix.",
                activeLine: 20,
                vars: { pIdx, pLen },
                views: [
                    { type: "kv", label: "Trailing Wildcards", items: [{ label: "pIdx", value: `${pIdx} / ${pLen}` }] },
                    ...viewStrings("found", "highlight"),
                ],
            });
        }

        steps.push({
            title: `End of \`s\` — Return \`${matched}\` (\`pIdx = ${pIdx}, pLen = ${pLen}\`)`,
            note: matched ? "Pattern covers the entire string." : "Unmatched characters remain in pattern `p`.",
            activeLine: 21,
            vars: { pIdx, pLen, result: matched },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Return", value: String(matched), accent: true }] },
                ...viewStrings(matched ? "found" : "removed", matched ? "found" : "removed"),
            ],
        });

        return steps;
    },
};
