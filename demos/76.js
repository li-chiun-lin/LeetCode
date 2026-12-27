const MAX_TRACE_STEPS = 140;

function mapEntries(mapObj, highlightKey = null, highlightState = "active") {
    return [...mapObj.entries()]
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => ({
            key: k,
            value: String(v),
            state: k === highlightKey ? highlightState : "default",
        }));
}

function buildCharItems(s, left, right, bestLeft, minLen, showBestOnly = false) {
    const hasBest = minLen !== Infinity;
    const bestRight = hasBest ? bestLeft + minLen : -1;
    return s.split("").map((ch, idx) => {
        let state = "default";
        if (showBestOnly) {
            state = hasBest && idx >= bestLeft && idx <= bestRight ? "found" : "muted";
        } else if (idx >= left && idx <= right) {
            state = "active";
        } else if (hasBest && idx >= bestLeft && idx <= bestRight) {
            state = "found";
        } else if (idx < left) {
            state = "muted";
        }
        return { value: ch, state };
    });
}

export default {
    id: 76,
    title: "76. Minimum Window Substring — Sliding Window",
    subtitle:
        "Expands `right` until `formed == required`, then shrinks `left` using `need` and `windowCounts` maps to track `minLen`.",
    presets: [
        { name: "Example 1", input: { s: "ADOBECODEBANC", t: "ABC" } },
        { name: "Exact Match", input: { s: "a", t: "a" } },
        { name: "Impossible", input: { s: "a", t: "aa" } },
        { name: "Duplicates in t", input: { s: "AAABBC", t: "AABC" } },
    ],
    fields: [
        {
            key: "s",
            label: "s (source string)",
            type: "text",
            placeholder: "ADOBECODEBANC",
        },
        {
            key: "t",
            label: "t (target characters)",
            type: "text",
            placeholder: "ABC",
        },
    ],
    code: [
        "if (s.size() == 0 || t.size() == 0) return \"\";",
        "map<char, int> need;",
        "for (char c : t) ++need[c];",
        "int required = need.size(), formed = 0;",
        "int left = 0, right = 0;",
        "map<char, int> windowCounts;",
        "int minLen = INT_MAX, bestLeft = 0, bestRight = 0;",
        "while (right < s.size()) {",
        "    ++windowCounts[s[right]];",
        "    if (windowCounts[s[right]] == need[s[right]])",
        "        ++formed;",
        "    while (left <= right && formed == required) {",
        "        if (right - left < minLen) {",
        "            minLen = right - left;",
        "            bestLeft = left;",
        "            bestRight = right;",
        "        }",
        "        --windowCounts[s[left]];",
        "        if (need[s[left]] && windowCounts[s[left]] < need[s[left]])",
        "            --formed;",
        "        ++left;",
        "    }",
        "    ++right;",
        "}",
        "return minLen == INT_MAX ? \"\" : s.substr(bestLeft, minLen + 1);",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        const t = String(input?.t ?? "");

        if (s.length > 24 || t.length > 16) {
            throw new Error("Please keep s <= 24 chars and t <= 16 chars for clear visualization.");
        }

        const steps = [];
        let truncated = false;
        const pushStep = (step) => {
            if (steps.length < MAX_TRACE_STEPS - 1) steps.push(step);
            else truncated = true;
        };

        if (s.length === 0 || t.length === 0) {
            steps.push({
                title: "Empty Input — Return `\"\"`",
                note: "Either `s` or `t` is empty, so no valid window exists.",
                activeLine: 0,
                vars: { s, t, result: '""' },
                views: [
                    {
                        type: "kv",
                        label: "Result",
                        items: [{ label: "Result", value: '""', accent: true }],
                    },
                ],
            });
            return steps;
        }

        const need = new Map();
        for (const ch of t) {
            need.set(ch, (need.get(ch) ?? 0) + 1);
        }

        const required = need.size;
        let formed = 0;
        let left = 0;
        let right = 0;
        const windowCounts = new Map();
        let minLen = Infinity;
        let bestLeft = 0;
        let bestRight = 0;

        const bestStr = () => (minLen === Infinity ? '""' : `"${s.slice(bestLeft, bestRight + 1)}"`);

        pushStep({
            title: "Build Target Frequency Map `need`",
            note: "`required = " + required + "` distinct character(s) from `t = \"" + t + "\"` must reach their target counts.",
            activeLine: 3,
            vars: { required, formed, left, right },
            views: [
                {
                    type: "kv",
                    label: "Window State",
                    items: [
                        { label: "formed / required", value: `${formed} / ${required}` },
                        { label: "Best", value: bestStr() },
                    ],
                },
                {
                    type: "array",
                    label: "s",
                    items: buildCharItems(s, 0, -1, 0, Infinity),
                },
                { type: "map", label: "need", entries: mapEntries(need) },
                { type: "map", label: "windowCounts", entries: [], emptyText: "Empty window" },
            ],
        });

        while (right < s.length) {
            const rc = s[right];
            const nextCount = (windowCounts.get(rc) ?? 0) + 1;
            windowCounts.set(rc, nextCount);
            const targetCount = need.get(rc) ?? 0;

            let matched = false;
            if (nextCount === targetCount) {
                formed += 1;
                matched = true;
            }

            pushStep({
                title: `Expand \`right = ${right}\` ('${rc}')`,
                note: matched
                    ? "`windowCounts['" + rc + "']` reached `" + targetCount + "`, so `formed = " + formed + "/" + required + "`."
                    : "`windowCounts['" + rc + "'] = " + nextCount + "` (need `" + targetCount + "`).",
                activeLine: matched ? 10 : 8,
                vars: { left, right, char: rc, formed, required, best: bestStr() },
                views: [
                    {
                        type: "kv",
                        label: "Window State",
                        items: [
                            { label: "Window", value: `[${left}, ${right}]` },
                            { label: "formed / required", value: `${formed} / ${required}`, accent: matched },
                            { label: "Best", value: bestStr() },
                        ],
                    },
                    {
                        type: "array",
                        label: "s",
                        items: buildCharItems(s, left, right, bestLeft, minLen),
                        pointers: [
                            { index: left, name: "left", position: "bottom", color: "#0f766e" },
                            { index: right, name: "right", position: "top", color: "#2563eb" },
                        ],
                    },
                    { type: "map", label: "need", entries: mapEntries(need, targetCount > 0 ? rc : null, "highlight") },
                    { type: "map", label: "windowCounts", entries: mapEntries(windowCounts, rc, matched ? "found" : "active") },
                ],
            });

            while (left <= right && formed === required) {
                const span = right - left;
                const improved = span < minLen;
                if (improved) {
                    minLen = span;
                    bestLeft = left;
                    bestRight = right;
                }

                const lc = s[left];
                const newLeftCount = (windowCounts.get(lc) ?? 0) - 1;
                windowCounts.set(lc, newLeftCount);
                const lcNeed = need.get(lc) ?? 0;
                let broke = false;
                if (lcNeed > 0 && newLeftCount < lcNeed) {
                    formed -= 1;
                    broke = true;
                }

                pushStep({
                    title: (improved ? "New Best " : "Shrink ") + `\`[${left}, ${right}]\` — Pop '${lc}'`,
                    note:
                        (improved ? "Updated `minLen = " + minLen + "` (`" + s.slice(bestLeft, bestRight + 1) + "`). " : "") +
                        (broke
                            ? "Dropping `'" + lc + "'` lowered its count below `need['" + lc + "'] = " + lcNeed + "`, so `formed = " + formed + "`."
                            : "Still valid after decrementing `'" + lc + "'`; advance `left`."),
                    activeLine: broke ? 19 : improved ? 13 : 20,
                    vars: { left, right, minLen, bestLeft, bestRight, formed, required },
                    views: [
                        {
                            type: "kv",
                            label: "Window State",
                            items: [
                                { label: "Valid Span", value: `[${left}, ${right}] (len ${span + 1})` },
                                { label: "formed / required", value: `${formed} / ${required}` },
                                { label: "Best", value: bestStr(), accent: improved },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildCharItems(s, left, right, bestLeft, minLen),
                            pointers: [
                                { index: left, name: "left", position: "bottom", color: "#b45309" },
                                { index: right, name: "right", position: "top", color: "#2563eb" },
                            ],
                        },
                        { type: "map", label: "need", entries: mapEntries(need, lcNeed > 0 ? lc : null, broke ? "removed" : "highlight") },
                        { type: "map", label: "windowCounts", entries: mapEntries(windowCounts, lc, broke ? "removed" : "active") },
                    ],
                });

                left += 1;
            }

            right += 1;
        }

        const ans = minLen === Infinity ? "" : s.slice(bestLeft, bestRight + 1);
        const noteSuffix = truncated ? " (Intermediate steps capped for playback; algorithm ran to completion.)" : "";
        steps.push({
            title: minLen === Infinity ? "No Valid Window — Return `\"\"`" : "Return `\"" + ans + "\"`",
            note: (minLen === Infinity
                ? "Never satisfied all `" + required + "` required characters."
                : "Shortest window covering `\"" + t + "\"` is `s[" + bestLeft + ".." + bestRight + "]` with length $" + (minLen + 1) + "$.") + noteSuffix,
            activeLine: 24,
            vars: { result: ans || '""', minLen: minLen === Infinity ? "INT_MAX" : minLen },
            views: [
                {
                    type: "kv",
                    label: "Result",
                    items: [
                        { label: "Phase", value: "Solved" },
                        { label: "t", value: `"${t}"` },
                        { label: "Result", value: `"${ans}"`, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "s (best window highlighted)",
                    items: buildCharItems(s, 0, -1, bestLeft, minLen, true),
                },
                { type: "map", label: "need", entries: mapEntries(need) },
            ],
        });

        return steps;
    },
};
