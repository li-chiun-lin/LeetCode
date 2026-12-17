function buildCharItems(chars, left, right, bestStart = -1, bestLen = 0, dupIdx = -1, isFinal = false) {
    return chars.map((ch, idx) => {
        if (isFinal) {
            const inBest = idx >= bestStart && idx < bestStart + bestLen;
            return { value: ch, state: inBest ? "found" : "muted" };
        }
        if (idx === dupIdx) return { value: ch, state: "highlight" };
        if (idx >= left && idx < right) return { value: ch, state: "active" };
        if (idx < left) return { value: ch, state: "muted" };
        return { value: ch, state: "default" };
    });
}

function windowEntries(inWindow, highlightChar = null, highlightState = "active") {
    return [...inWindow.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([ch, flag]) => ({
            key: `'${ch}'`,
            value: String(flag),
            state: ch === highlightChar ? highlightState : flag ? "active" : "muted",
        }));
}

export default {
    id: 3,
    title: "3. Longest Substring Without Repeating Characters — Sliding Window",
    subtitle:
        "Maintains sliding window `[left, right)` with `inWindow`, shrinking `left` past duplicates and tracking `maxLen`.",
    presets: [
        { name: "Example 1", input: { s: "abcabcbb" } },
        { name: "All Same", input: { s: "bbbbb" } },
        { name: "Middle Window", input: { s: "pwwkew" } },
        { name: "Empty", input: { s: "" } },
    ],
    fields: [{ key: "s", label: "s (string)", type: "text", placeholder: "abcabcbb" }],
    code: [
        "map<char, bool> inWindow;",
        "int left = 0, right = 0, maxLen = 0;",
        "while (right < s.size()) {",
        "    if (inWindow[s[right]]) {",
        "        maxLen = max(maxLen, right - left);",
        "        while (s[left] != s[right])",
        "            inWindow[s[left++]] = false;",
        "        inWindow[s[left++]] = false;",
        "    } else {",
        "        inWindow[s[right++]] = true;",
        "    }",
        "}",
        "return max(maxLen, right - left);",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string") {
            throw new Error("s must be a string.");
        }
        if (s.length > 30) {
            throw new Error("Please enter a string of at most 30 characters.");
        }

        const chars = [...s];
        const steps = [];
        const inWindow = new Map();
        let left = 0;
        let right = 0;
        let maxLen = 0;
        let bestStart = 0;

        steps.push({
            title: "Initialize `left = 0`, `right = 0`, `maxLen = 0`",
            note: "Start with empty window $[0, 0)$ and empty `map<char, bool> inWindow`.",
            activeLine: 1,
            vars: { left, right, maxLen },
            views: [
                {
                    type: "kv",
                    label: "Window State",
                    items: [
                        { label: "Window [left, right)", value: "[0, 0)" },
                        { label: "Current Len", value: 0 },
                        { label: "maxLen", value: 0, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "s",
                    items: buildCharItems(chars, 0, 0),
                    pointers: chars.length ? [{ index: 0, name: "left, right", position: "top" }] : [],
                },
                { type: "map", label: "inWindow", entries: [], emptyText: "Empty map" },
            ],
        });

        while (right < chars.length) {
            const ch = chars[right];
            if (inWindow.get(ch)) {
                const curLen = right - left;
                if (curLen > maxLen) {
                    maxLen = curLen;
                    bestStart = left;
                }
                steps.push({
                    title: "Duplicate `" + ch + "` at `right = " + right + "` — Record `maxLen = " + maxLen + "`",
                    note: "`inWindow['" + ch + "']` is `true`, so update `maxLen = max(maxLen, right - left) = " + maxLen + "` before shrinking `left`.",
                    activeLine: 4,
                    vars: { left, right, "s[right]": ch, "right - left": curLen, maxLen },
                    views: [
                        {
                            type: "kv",
                            label: "Window State",
                            items: [
                                { label: "Window [left, right)", value: `[${left}, ${right})` },
                                { label: "Current Len", value: curLen },
                                { label: "maxLen", value: maxLen, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildCharItems(chars, left, right, -1, 0, right),
                            pointers: [
                                { index: left, name: "left", position: "top" },
                                { index: right, name: "right (dup)", position: "bottom", color: "#b45309" },
                            ],
                        },
                        { type: "map", label: "inWindow", entries: windowEntries(inWindow, ch, "highlight") },
                    ],
                });

                while (chars[left] !== ch) {
                    const rem = chars[left];
                    inWindow.set(rem, false);
                    left += 1;
                    steps.push({
                        title: "Shrink `left` — Clear `inWindow['" + rem + "'] = false`",
                        note: "`s[left] != s[right]`, so mark `'" + rem + "'` as `false` and advance `left` $\\to " + left + "$.",
                        activeLine: 6,
                        vars: { left, right, removed: rem, maxLen },
                        views: [
                            {
                                type: "kv",
                                label: "Window State",
                                items: [
                                    { label: "Window [left, right)", value: `[${left}, ${right})` },
                                    { label: "Current Len", value: right - left },
                                    { label: "maxLen", value: maxLen, accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: buildCharItems(chars, left, right, -1, 0, right),
                                pointers: [
                                    { index: left, name: "left", position: "top" },
                                    { index: right, name: "right", position: "bottom", color: "#b45309" },
                                ],
                            },
                            { type: "map", label: "inWindow", entries: windowEntries(inWindow, rem, "removed") },
                        ],
                    });
                }

                const dup = chars[left];
                inWindow.set(dup, false);
                left += 1;
                steps.push({
                    title: "Skip matching `" + dup + "` — Clear and advance `left` to `" + left + "`",
                    note: "Reached `s[left] == s[right]` (`'" + dup + "'`). Set `inWindow['" + dup + "'] = false` and advance `left` $\\to " + left + "$.",
                    activeLine: 7,
                    vars: { left, right, cleared: dup, maxLen },
                    views: [
                        {
                            type: "kv",
                            label: "Window State",
                            items: [
                                { label: "Window [left, right)", value: `[${left}, ${right})` },
                                { label: "Current Len", value: right - left },
                                { label: "maxLen", value: maxLen, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildCharItems(chars, left, right),
                            pointers: [
                                { index: left, name: "left", position: "top" },
                                { index: right, name: "right", position: "bottom" },
                            ],
                        },
                        { type: "map", label: "inWindow", entries: windowEntries(inWindow, dup, "removed") },
                    ],
                });
            } else {
                inWindow.set(ch, true);
                right += 1;
                const curLen = right - left;
                if (curLen > maxLen) {
                    bestStart = left;
                }
                steps.push({
                    title: "Expand `right` — Mark `inWindow['" + ch + "'] = true`",
                    note: "`'" + ch + "'` is not in the active window, so set `inWindow['" + ch + "'] = true` and advance `right` $\\to " + right + "$.",
                    activeLine: 9,
                    vars: { left, right, added: ch, "right - left": curLen, maxLen },
                    views: [
                        {
                            type: "kv",
                            label: "Window State",
                            items: [
                                { label: "Window [left, right)", value: `[${left}, ${right})` },
                                { label: "Current Len", value: curLen, accent: true },
                                { label: "maxLen", value: Math.max(maxLen, curLen) },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildCharItems(chars, left, right),
                            pointers: [
                                { index: left, name: "left", position: "top" },
                                ...(right < chars.length ? [{ index: right, name: "right", position: "bottom" }] : []),
                            ],
                        },
                        { type: "map", label: "inWindow", entries: windowEntries(inWindow, ch, "found") },
                    ],
                });
            }
        }

        const finalLen = Math.max(maxLen, right - left);
        if (right - left > maxLen) {
            bestStart = left;
        }
        const bestSub = s.slice(bestStart, bestStart + finalLen);
        steps.push({
            title: "Return `max(maxLen, right - left) = " + finalLen + "`",
            note: finalLen === 0 ? "Empty input yields length $0$." : "Longest unique-character substring is `\"" + bestSub + "\"` of length $" + finalLen + "$.",
            activeLine: 12,
            vars: { maxLen, "right - left": right - left, result: finalLen },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "maxLen", value: maxLen },
                        { label: "Final right - left", value: right - left },
                        { label: "Answer", value: finalLen, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "s (longest window highlighted)",
                    items: buildCharItems(chars, left, right, bestStart, finalLen, -1, true),
                },
                { type: "map", label: "inWindow", entries: windowEntries(inWindow), emptyText: "Empty map" },
            ],
        });

        return steps;
    },
};
