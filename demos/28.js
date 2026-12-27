function validateStrStrInput(input) {
    const haystack = String(input?.haystack ?? "");
    const needle = String(input?.needle ?? "");
    if (haystack.length > 24) {
        throw new Error("haystack must be at most 24 characters.");
    }
    if (needle.length > 12) {
        throw new Error("needle must be at most 12 characters.");
    }
    return { haystack, needle };
}

const approach1 = {
    name: "Approach 1: Knuth-Morris-Pratt (KMP)",
    subtitle:
        "Builds the `lps` table for `needle`, then advances `hIdx` monotonically and falls back via `nIdx = lps[nIdx - 1]` on mismatches in $O(H + N)$ time.",
    code: [
        "if (needle[0] == '\\0') return 0;",
        "const int haystackLen = strlen(haystack), needleLen = strlen(needle);",
        "if (needleLen > haystackLen) return -1;",
        "int* lps = (int*)calloc(needleLen, sizeof(int));",
        "for (int i = 1, prefixLen = 0; i < needleLen; ) {",
        "    if (needle[i] == needle[prefixLen]) lps[i++] = ++prefixLen;",
        "    else if (prefixLen > 0) prefixLen = lps[prefixLen - 1];",
        "    else lps[i++] = 0;",
        "}",
        "int hIdx = 0, nIdx = 0;",
        "while (hIdx < haystackLen) {",
        "    if (haystack[hIdx] == needle[nIdx]) {",
        "        ++hIdx; ++nIdx;",
        "        if (nIdx == needleLen) { free(lps); return hIdx - needleLen; }",
        "    } else if (nIdx > 0) nIdx = lps[nIdx - 1];",
        "    else ++hIdx;",
        "}",
        "free(lps);",
        "return -1;",
    ],
    trace(input) {
        const { haystack, needle } = validateStrStrInput(input);
        const hChars = [...haystack];
        const nChars = [...needle];
        const steps = [];

        if (needle.length === 0) {
            steps.push({
                title: "`needle[0] == '\\0'` — Return `0`",
                note: "An empty `needle` matches at index `0`.",
                activeLine: 0,
                vars: { result: 0 },
                views: [{ type: "kv", label: "Result", items: [{ label: "First Index", value: 0, accent: true }] }],
            });
            return steps;
        }

        const haystackLen = hChars.length;
        const needleLen = nChars.length;
        if (needleLen > haystackLen) {
            steps.push({
                title: `\`needleLen (${needleLen}) > haystackLen (${haystackLen})\` — Return \`-1\``,
                note: "`needle` is longer than `haystack`, so no match is possible.",
                activeLine: 2,
                vars: { haystackLen, needleLen, result: -1 },
                views: [
                    {
                        type: "kv",
                        label: "Result",
                        items: [
                            { label: "haystackLen", value: haystackLen },
                            { label: "needleLen", value: needleLen },
                            { label: "Return", value: -1, accent: true },
                        ],
                    },
                ],
            });
            return steps;
        }

        const lps = new Array(needleLen).fill(0);
        let i = 1;
        let prefixLen = 0;
        while (i < needleLen) {
            if (nChars[i] === nChars[prefixLen]) {
                prefixLen += 1;
                lps[i] = prefixLen;
                i += 1;
            } else if (prefixLen > 0) {
                prefixLen = lps[prefixLen - 1];
            } else {
                lps[i] = 0;
                i += 1;
            }
        }

        steps.push({
            title: `Built \`lps\` table: \`[${lps.join(", ")}]\``,
            note: "Each `lps[i]` stores the longest proper prefix of `needle[0..i]` that is also a suffix.",
            activeLine: 5,
            vars: { lps: `[${lps.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Preprocessing Complete",
                    items: [{ label: "needleLen", value: needleLen, accent: true }],
                },
                { type: "array", label: "needle", items: nChars.map((c) => ({ value: c, state: "default" })) },
                { type: "array", label: "lps", items: lps.map((v) => ({ value: v, state: "highlight" })) },
            ],
        });

        let hIdx = 0;
        let nIdx = 0;
        while (hIdx < haystackLen) {
            if (hChars[hIdx] === nChars[nIdx]) {
                const matchH = hIdx;
                const matchN = nIdx;
                hIdx += 1;
                nIdx += 1;
                if (nIdx === needleLen) {
                    const ans = hIdx - needleLen;
                    steps.push({
                        title: `\`nIdx == needleLen\` — Full match at index \`${ans}\``,
                        note: `Matched final character \`'${hChars[matchH]}'\`; free \`lps\` and return \`${ans}\`.`,
                        activeLine: 13,
                        vars: { hIdx, nIdx, startIndex: ans },
                        views: [
                            {
                                type: "kv",
                                label: "Match Found",
                                items: [
                                    { label: "First Index", value: ans, accent: true },
                                    { label: "needleLen", value: needleLen },
                                ],
                            },
                            {
                                type: "array",
                                label: "haystack (green = match)",
                                items: hChars.map((c, idx) => ({
                                    value: c,
                                    state: idx >= ans && idx < hIdx ? "found" : "default",
                                })),
                                pointers: [{ index: ans, name: "match", position: "top" }],
                            },
                            { type: "array", label: "needle", items: nChars.map((c) => ({ value: c, state: "found" })) },
                        ],
                    });
                    return steps;
                }

                steps.push({
                    title: `Match \`haystack[${matchH}] == needle[${matchN}]\` (\`'${hChars[matchH]}'\`)`,
                    note: `Advance \`hIdx\` $\\to$ \`${hIdx}\` and \`nIdx\` $\\to$ \`${nIdx}\`.`,
                    activeLine: 12,
                    vars: { hIdx, nIdx },
                    views: [
                        {
                            type: "kv",
                            label: "KMP Scan",
                            items: [
                                { label: "hIdx", value: hIdx },
                                { label: "nIdx", value: nIdx, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "haystack",
                            items: hChars.map((c, idx) => ({
                                value: c,
                                state: idx >= hIdx - nIdx && idx < hIdx ? "active" : "default",
                            })),
                            pointers: [{ index: hIdx, name: "hIdx", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "needle",
                            items: nChars.map((c, idx) => ({
                                value: c,
                                state: idx < nIdx ? "active" : "default",
                            })),
                            pointers: [{ index: nIdx, name: "nIdx", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "lps",
                            items: lps.map((v, idx) => ({ value: v, state: idx === matchN ? "highlight" : "default" })),
                        },
                    ],
                });
            } else if (nIdx > 0) {
                const oldN = nIdx;
                nIdx = lps[nIdx - 1];
                steps.push({
                    title: `Mismatch at \`(${hIdx}, ${oldN})\`: fallback \`nIdx = lps[${oldN - 1}] = ${nIdx}\``,
                    note: "Keep `hIdx` fixed and jump `nIdx` back using `lps`.",
                    activeLine: 14,
                    vars: { hIdx, oldN, nIdx },
                    views: [
                        {
                            type: "kv",
                            label: "KMP Fallback",
                            items: [
                                { label: "hIdx (unchanged)", value: hIdx },
                                { label: "nIdx (fallback)", value: nIdx, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "haystack",
                            items: hChars.map((c, idx) => ({ value: c, state: idx === hIdx ? "removed" : "default" })),
                            pointers: [{ index: hIdx, name: "hIdx", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "needle",
                            items: nChars.map((c, idx) => ({
                                value: c,
                                state: idx < nIdx ? "highlight" : idx === oldN ? "removed" : "default",
                            })),
                            pointers: [{ index: nIdx, name: "nIdx", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "lps",
                            items: lps.map((v, idx) => ({ value: v, state: idx === oldN - 1 ? "active" : "default" })),
                        },
                    ],
                });
            } else {
                const missH = hIdx;
                hIdx += 1;
                steps.push({
                    title: `Mismatch at \`haystack[${missH}]\` with \`nIdx = 0\` $\\to$ \`++hIdx\``,
                    note: `\`haystack[${missH}] != needle[0]\`, so advance \`hIdx\` to \`${hIdx}\`.`,
                    activeLine: 15,
                    vars: { hIdx, nIdx: 0 },
                    views: [
                        {
                            type: "kv",
                            label: "KMP Scan",
                            items: [
                                { label: "hIdx", value: hIdx },
                                { label: "nIdx", value: 0 },
                            ],
                        },
                        {
                            type: "array",
                            label: "haystack",
                            items: hChars.map((c, idx) => ({ value: c, state: idx === missH ? "removed" : "default" })),
                            pointers: hIdx < haystackLen ? [{ index: hIdx, name: "hIdx", position: "top" }] : [],
                        },
                        {
                            type: "array",
                            label: "needle",
                            items: nChars.map((c, idx) => ({ value: c, state: idx === 0 ? "removed" : "default" })),
                            pointers: [{ index: 0, name: "nIdx", position: "top" }],
                        },
                    ],
                });
            }
        }

        steps.push({
            title: "Not found — Free `lps` and return `-1`",
            note: `Scanned all \`${haystackLen}\` characters of \`haystack\` without matching \`"${needle}"\`.`,
            activeLine: 18,
            vars: { result: -1 },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Return", value: -1, accent: true }] },
                { type: "array", label: "haystack", items: hChars.map((c) => ({ value: c, state: "muted" })) },
            ],
        });

        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Sliding-Window Brute Force",
    subtitle:
        "Slides `start` from `0` to `haystackLen - needleLen` and verifies `needle[offset]` character by character whenever `haystack[start] == needle[0]`.",
    code: [
        "int strStr(char * haystack, char * needle) {",
        "    if (needle[0] == '\\0') return 0;",
        "    const int haystackLen = strlen(haystack);",
        "    const int needleLen = strlen(needle);",
        "    if (needleLen > haystackLen) return -1;",
        "    for (int start = 0; start < haystackLen - needleLen + 1; ++start) {",
        "        if (haystack[start] == needle[0]) {",
        "            int offset = 1;",
        "            while (offset < needleLen) {",
        "                if (haystack[start + offset] != needle[offset]) break;",
        "                ++offset;",
        "            }",
        "            if (offset == needleLen) return start;",
        "        }",
        "    }",
        "    return -1;",
        "}",
    ],
    trace(input) {
        const { haystack, needle } = validateStrStrInput(input);
        const steps = [];
        const hChars = [...haystack];
        const nChars = [...needle];

        if (needle.length === 0) {
            steps.push({
                title: "`needle[0] == '\\0'` — Return `0`",
                note: "An empty `needle` matches at index `0`.",
                activeLine: 1,
                vars: { result: 0 },
                views: [{ type: "kv", label: "Result", items: [{ label: "First Index", value: 0, accent: true }] }],
            });
            return steps;
        }

        const haystackLen = hChars.length;
        const needleLen = nChars.length;
        if (needleLen > haystackLen) {
            steps.push({
                title: `\`needleLen (${needleLen}) > haystackLen (${haystackLen})\` — Return \`-1\``,
                note: "`needle` is longer than `haystack`, so return `-1` immediately.",
                activeLine: 4,
                vars: { haystackLen, needleLen, result: -1 },
                views: [{ type: "kv", label: "Result", items: [{ label: "Return", value: -1, accent: true }] }],
            });
            return steps;
        }

        const maxStart = haystackLen - needleLen;
        for (let start = 0; start <= maxStart; start += 1) {
            if (hChars[start] !== nChars[0]) {
                steps.push({
                    title: `\`start = ${start}\`: \`'${hChars[start]}' != '${nChars[0]}'\` — Advance \`start\``,
                    note: `First character mismatch at index \`${start}\`.`,
                    activeLine: 6,
                    vars: { start, haystackChar: hChars[start], needle0: nChars[0] },
                    views: [
                        {
                            type: "kv",
                            label: "Scan State",
                            items: [
                                { label: "start", value: start },
                                { label: "haystack[start]", value: hChars[start] },
                                { label: "needle[0]", value: nChars[0] },
                            ],
                        },
                        {
                            type: "array",
                            label: "haystack",
                            items: hChars.map((c, idx) => ({ value: c, state: idx === start ? "removed" : "default" })),
                            pointers: [{ index: start, name: "start", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "needle",
                            items: nChars.map((c, idx) => ({ value: c, state: idx === 0 ? "removed" : "default" })),
                            pointers: [{ index: 0, name: "0", position: "top" }],
                        },
                    ],
                });
                continue;
            }

            let offset = 1;
            let mismatched = false;
            while (offset < needleLen) {
                if (hChars[start + offset] !== nChars[offset]) {
                    steps.push({
                        title: `\`start = ${start}, offset = ${offset}\`: mismatch \`'${hChars[start + offset]}' != '${nChars[offset]}'\``,
                        note: `Matched \`${offset}\` character(s), then broke on \`haystack[${start + offset}] != needle[${offset}]\`.`,
                        activeLine: 9,
                        vars: { start, offset },
                        views: [
                            {
                                type: "kv",
                                label: "Match Attempt",
                                items: [
                                    { label: "start", value: start },
                                    { label: "offset", value: offset },
                                    { label: "Status", value: "Mismatch" },
                                ],
                            },
                            {
                                type: "array",
                                label: "haystack",
                                items: hChars.map((c, idx) => ({
                                    value: c,
                                    state: idx >= start && idx < start + offset
                                        ? "highlight"
                                        : idx === start + offset
                                            ? "removed"
                                            : "default",
                                })),
                                pointers: [
                                    { index: start, name: "start", position: "bottom", color: "#0f766e" },
                                    { index: start + offset, name: "start+offset", position: "top" },
                                ],
                            },
                            {
                                type: "array",
                                label: "needle",
                                items: nChars.map((c, idx) => ({
                                    value: c,
                                    state: idx < offset ? "highlight" : idx === offset ? "removed" : "default",
                                })),
                                pointers: [{ index: offset, name: "offset", position: "top" }],
                            },
                        ],
                    });
                    mismatched = true;
                    break;
                }
                offset += 1;
            }

            if (!mismatched && offset === needleLen) {
                steps.push({
                    title: `Full match at \`start = ${start}\` — Return \`${start}\``,
                    note: `All \`${needleLen}\` characters of \`"${needle}"\` matched starting at index \`${start}\`.`,
                    activeLine: 12,
                    vars: { start, offset, needleLen },
                    views: [
                        {
                            type: "kv",
                            label: "Match Found",
                            items: [
                                { label: "start", value: start, accent: true },
                                { label: "needleLen", value: needleLen },
                            ],
                        },
                        {
                            type: "array",
                            label: "haystack (green = first match)",
                            items: hChars.map((c, idx) => ({
                                value: c,
                                state: idx >= start && idx < start + needleLen ? "found" : "default",
                            })),
                            pointers: [{ index: start, name: "start", position: "top" }],
                        },
                        { type: "array", label: "needle", items: nChars.map((c) => ({ value: c, state: "found" })) },
                    ],
                });
                return steps;
            }
        }

        steps.push({
            title: "Not found — Return `-1`",
            note: `Checked all candidate starting indices; \`"${needle}"\` does not occur in \`"${haystack}"\`.`,
            activeLine: 15,
            vars: { result: -1 },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Result", value: -1, accent: true }] },
                {
                    type: "array",
                    label: "haystack",
                    items: hChars.length ? hChars.map((c) => ({ value: c, state: "muted" })) : [{ value: "∅", state: "muted" }],
                },
            ],
        });

        return steps;
    },
};

export default {
    id: 28,
    title: "28. Find the Index of the First Occurrence in a String",
    presets: [
        { name: "Example 1", input: { haystack: "sadbutsad", needle: "sad" } },
        { name: "KMP Fallback", input: { haystack: "abxabcabcaby", needle: "abcaby" } },
        { name: "Backtrack Match", input: { haystack: "mississippi", needle: "issip" } },
        { name: "Example 2", input: { haystack: "leetcode", needle: "leeto" } },
    ],
    fields: [
        { key: "haystack", label: "haystack (up to 24 chars)", type: "text", placeholder: "abxabcabcaby" },
        { key: "needle", label: "needle (up to 12 chars)", type: "text", placeholder: "abcaby" },
    ],
    approaches: [approach1, approach2],
};
