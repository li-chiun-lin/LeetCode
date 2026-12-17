function buildPalItems(chars, left, right, state = "active", bestStart = -1, bestLen = 0) {
    return chars.map((ch, idx) => {
        if (state === "found") {
            return { value: ch, state: idx >= bestStart && idx < bestStart + bestLen ? "found" : "muted" };
        }
        if (idx >= left && idx <= right) return { value: ch, state };
        if (idx >= bestStart && idx < bestStart + bestLen) return { value: ch, state: "highlight" };
        return { value: ch, state: "default" };
    });
}

function expandFromCenter(chars, initLeft, initRight) {
    let left = initLeft;
    let right = initRight;
    while (left >= 0 && right < chars.length && chars[left] === chars[right]) {
        left -= 1;
        right += 1;
    }
    return { palLeft: left + 1, palRight: right - 1, len: right - left - 1 };
}

export default {
    id: 5,
    title: "5. Longest Palindromic Substring — Expand Around Center",
    subtitle:
        "Tests odd-length `expand(s, i, i)` and even-length `expand(s, i, i + 1)` at each center `i`, updating `start` and `bestLen`.",
    presets: [
        { name: "Example 1", input: { s: "babad" } },
        { name: "Even Center", input: { s: "cbbd" } },
        { name: "Full Palindrome", input: { s: "racecar" } },
        { name: "Single Char", input: { s: "a" } },
    ],
    fields: [{ key: "s", label: "s (non-empty string)", type: "text", placeholder: "babad" }],
    code: [
        "int expand(const string& s, int left, int right) {",
        "    while (left >= 0 && right < s.size() && s[left] == s[right]) { --left; ++right; }",
        "    return right - left - 1;",
        "}",
        "int start = 0, bestLen = 0;",
        "for (int i = 0; i < s.size(); ++i) {",
        "    int oddLen = expand(s, i, i);",
        "    int evenLen = expand(s, i, i + 1);",
        "    int curLen = max(oddLen, evenLen);",
        "    if (curLen > bestLen) { start = i - ((curLen - 1) / 2); bestLen = curLen; }",
        "}",
        "return s.substr(start, bestLen);",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string" || s.length === 0) {
            throw new Error("s must be a non-empty string.");
        }
        if (s.length > 24) {
            throw new Error("Please enter at most 24 characters for s.");
        }

        const chars = [...s];
        const steps = [];
        let start = 0;
        let bestLen = 0;

        steps.push({
            title: "Initialize `start = 0`, `bestLen = 0`",
            note: "Iterate each index $i \\in [0, " + (chars.length - 1) + "]$ and expand both odd and even palindrome centers.",
            activeLine: 4,
            vars: { start, bestLen },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "Center i", value: "—" },
                        { label: "start", value: 0 },
                        { label: "bestLen", value: 0 },
                        { label: "Best Substring", value: "\"\"" },
                    ],
                },
                { type: "array", label: "s", items: buildPalItems(chars, -1, -2) },
            ],
        });

        for (let i = 0; i < chars.length; i += 1) {
            const odd = expandFromCenter(chars, i, i);
            const even = expandFromCenter(chars, i, i + 1);
            const curLen = Math.max(odd.len, even.len);
            const win = odd.len >= even.len ? odd : even;

            const ptrs = [{ index: i, name: "i", position: "top" }];
            if (win.len > 0) {
                ptrs.push({ index: win.palLeft, name: "left", position: "bottom", color: "#0f766e" });
                if (win.palRight !== win.palLeft) {
                    ptrs.push({ index: win.palRight, name: "right", position: "bottom", color: "#0f766e" });
                }
            }

            if (curLen > bestLen) {
                start = i - Math.floor((curLen - 1) / 2);
                bestLen = curLen;
                const sub = s.slice(start, start + bestLen);

                steps.push({
                    title: "Center `i = " + i + "` — New best `\"" + sub + "\"` (length `" + bestLen + "`)",
                    note: "`oddLen = " + odd.len + "`, `evenLen = " + even.len + "`, `curLen = " + curLen + " > bestLen`. Update `start = " + start + "`, `bestLen = " + bestLen + "`.",
                    activeLine: 9,
                    vars: { i, oddLen: odd.len, evenLen: even.len, curLen, start, bestLen },
                    views: [
                        {
                            type: "kv",
                            label: "Center Expansion",
                            items: [
                                { label: "Center i", value: i },
                                { label: "oddLen / evenLen", value: `${odd.len} / ${even.len}` },
                                { label: "[start, bestLen]", value: `[${start}, ${bestLen}]` },
                                { label: "Best Substring", value: `"${sub}"`, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s (green = new best window)",
                            items: buildPalItems(chars, win.palLeft, win.palRight, "active", start, bestLen),
                            pointers: ptrs,
                        },
                    ],
                });
            } else {
                const sub = s.slice(start, start + bestLen);
                steps.push({
                    title: "Center `i = " + i + "` — `curLen = " + curLen + "` does not beat `bestLen = " + bestLen + "`",
                    note: "`oddLen = " + odd.len + "`, `evenLen = " + even.len + "`, `curLen` $= " + curLen + " \\le " + bestLen + "$. Keep `\"" + sub + "\"`.",
                    activeLine: 8,
                    vars: { i, oddLen: odd.len, evenLen: even.len, curLen, start, bestLen },
                    views: [
                        {
                            type: "kv",
                            label: "Center Expansion",
                            items: [
                                { label: "Center i", value: i },
                                { label: "oddLen / evenLen", value: `${odd.len} / ${even.len}` },
                                { label: "[start, bestLen]", value: `[${start}, ${bestLen}]` },
                                { label: "Best Substring", value: `"${sub}"`, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s (yellow = current best)",
                            items: buildPalItems(chars, win.palLeft, win.palRight, "active", start, bestLen),
                            pointers: ptrs,
                        },
                    ],
                });
            }
        }

        const ans = s.slice(start, start + bestLen);
        steps.push({
            title: "Return `s.substr(" + start + ", " + bestLen + ")` = `\"" + ans + "\"`",
            note: "Checked all centers; longest palindromic substring is `\"" + ans + "\"`.",
            activeLine: 11,
            vars: { start, bestLen, result: ans },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "start", value: start },
                        { label: "bestLen", value: bestLen },
                        { label: "Answer", value: `"${ans}"`, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "s",
                    items: buildPalItems(chars, -1, -2, "found", start, bestLen),
                },
            ],
        });

        return steps;
    },
};
