function mapEntries(obj, keysOrder, highlightKey = null, targetObj = null) {
    return keysOrder.map((k) => {
        const val = obj[k] ?? 0;
        let state = "default";
        if (k === highlightKey) {
            if (targetObj && val > (targetObj[k] ?? 0)) state = "removed";
            else state = "active";
        } else if (targetObj && val === targetObj[k] && val > 0) {
            state = "found";
        }
        return { key: k, value: val, state };
    });
}

export default {
    id: 30,
    title: "30. Substring with Concatenation of All Words",
    subtitle:
        "Slides a word-aligned window (`wordLen` stride) for each `offset` $\\in [0, \\text{wordLen})$, querying `unordered_map` `targetFreq.find(rightWord)` in $O(1)$ average time.",
    presets: [
        { name: "Example 1", input: { s: "barfoothefoobarman", words: ["foo", "bar"] } },
        { name: "Example 2", input: { s: "wordgoodgoodgoodbestword", words: ["word", "good", "best", "word"] } },
        { name: "Example 3", input: { s: "barfoofoobarthefoobarman", words: ["bar", "foo", "the"] } },
        { name: "Duplicate Words", input: { s: "foofoofoobar", words: ["foo", "foo", "bar"] } },
    ],
    fields: [
        { key: "s", label: "s (up to 36 chars)", type: "text", placeholder: "barfoothefoobarman" },
        { key: "words", label: "words (comma-separated equal-length words)", type: "array", placeholder: "foo, bar" },
    ],
    code: [
        "void slideWindow(const string &s, int left, int wordLen, int wordCount,",
        "                 const unordered_map<string, int>& targetFreq, vector<int>& result) {",
        "    unordered_map<string, int> windowFreq;",
        "    int matched = 0; bool hasExcess = false;",
        "    int strLen = s.size(), windowLen = wordLen * wordCount;",
        "    for (int right = left; right + wordLen <= strLen; right += wordLen) {",
        "        string rightWord = s.substr(right, wordLen);",
        "        auto it = targetFreq.find(rightWord);",
        "        if (it != targetFreq.end()) {",
        "            while (right - left == windowLen || hasExcess) {",
        "                string leftWord = s.substr(left, wordLen);",
        "                left += wordLen;",
        "                if (--windowFreq[leftWord] >= targetFreq.at(leftWord)) hasExcess = false;",
        "                else --matched;",
        "            }",
        "            if (++windowFreq[rightWord] <= it->second) ++matched;",
        "            else hasExcess = true;",
        "            if (matched == wordCount && !hasExcess) result.push_back(left);",
        "        } else {",
        "            windowFreq.clear(); matched = 0; hasExcess = false; left = right + wordLen;",
        "        }",
        "    }",
        "}",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        const rawWords = Array.isArray(input?.words) ? input.words.map((w) => String(w)) : [];
        if (s.length > 36) {
            throw new Error("s must be at most 36 characters.");
        }
        if (rawWords.length < 1 || rawWords.length > 6) {
            throw new Error("words must contain 1 to 6 words.");
        }
        const wordLen = rawWords[0].length;
        if (wordLen === 0 || rawWords.some((w) => w.length !== wordLen)) {
            throw new Error("All words must be non-empty and of equal length.");
        }

        const wordCount = rawWords.length;
        const windowLen = wordLen * wordCount;
        const strLen = s.length;
        const targetFreq = {};
        for (const w of rawWords) targetFreq[w] = (targetFreq[w] || 0) + 1;
        const targetKeys = Object.keys(targetFreq);

        const sChars = [...s];
        const result = [];
        const steps = [];

        if (strLen < windowLen) {
            steps.push({
                title: `\`s.size() (${strLen}) < windowLen (${windowLen})\` — Return \`[]\``,
                note: "`s` is shorter than one full concatenation of all words.",
                activeLine: 0,
                vars: { strLen, windowLen },
                views: [{ type: "kv", label: "Early Guard", items: [{ label: "result", value: "[]", accent: true }] }],
            });
            return steps;
        }

        function sView(left, right, highlightWord = false, badRight = false) {
            const items = sChars.map((ch, idx) => {
                if (badRight && idx >= right && idx < right + wordLen) return { value: ch, state: "removed" };
                if (highlightWord && idx >= left && idx < right + wordLen) return { value: ch, state: "found" };
                if (idx >= left && idx < right + wordLen) return { value: ch, state: "active" };
                return { value: ch, state: "default" };
            });
            const pointers = [];
            if (left < sChars.length) pointers.push({ index: left, name: "left", position: "bottom", color: "#0f766e" });
            if (right < sChars.length) pointers.push({ index: right, name: "right", position: "top" });
            return { type: "array", label: "s", items, pointers };
        }

        for (let offset = 0; offset < wordLen; offset += 1) {
            let left = offset;
            const windowFreq = {};
            let matched = 0;
            let hasExcess = false;

            for (let right = offset; right + wordLen <= strLen; right += wordLen) {
                const rightWord = s.slice(right, right + wordLen);

                if (Object.prototype.hasOwnProperty.call(targetFreq, rightWord)) {
                    while (right - left === windowLen || hasExcess) {
                        const leftWord = s.slice(left, left + wordLen);
                        left += wordLen;
                        windowFreq[leftWord] = (windowFreq[leftWord] || 0) - 1;
                        if (windowFreq[leftWord] >= targetFreq[leftWord]) {
                            hasExcess = false;
                        } else {
                            matched -= 1;
                        }
                    }

                    windowFreq[rightWord] = (windowFreq[rightWord] || 0) + 1;
                    if (windowFreq[rightWord] <= targetFreq[rightWord]) {
                        matched += 1;
                    } else {
                        hasExcess = true;
                    }

                    const isMatch = matched === wordCount && !hasExcess;
                    if (isMatch) result.push(left);

                    const activeKeys = Array.from(new Set([...targetKeys, ...Object.keys(windowFreq)])).filter(
                        (k) => (windowFreq[k] || 0) > 0
                    );

                    steps.push({
                        title: isMatch
                            ? `Offset \`${offset}\`: match \`"${s.slice(left, right + wordLen)}"\` at index \`${left}\`!`
                            : `Offset \`${offset}\`: add \`"${rightWord}"\` at \`right = ${right}\``,
                        note: isMatch
                            ? `\`matched == ${wordCount}\` with no excess: push \`${left}\` to \`result\`.`
                            : hasExcess
                                ? `\`"${rightWord}"\` exceeded target quota (\`${windowFreq[rightWord]} > ${targetFreq[rightWord]}\`), setting \`hasExcess = true\`.`
                                : `Updated \`windowFreq["${rightWord}"] = ${windowFreq[rightWord]}\` (\`matched = ${matched}/${wordCount}\`).`,
                        activeLine: isMatch ? 17 : hasExcess ? 16 : 15,
                        vars: { offset, left, right, rightWord, matched, hasExcess },
                        views: [
                            {
                                type: "kv",
                                label: "Window State",
                                items: [
                                    { label: "offset", value: offset },
                                    { label: "left .. right", value: `${left} .. ${right}` },
                                    { label: "matched", value: `${matched} / ${wordCount}`, accent: isMatch },
                                    { label: "hasExcess", value: String(hasExcess) },
                                    { label: "result", value: `[${result.join(", ")}]` },
                                ],
                            },
                            sView(left, right, isMatch, false),
                            { type: "map", label: "targetFreq", entries: mapEntries(targetFreq, targetKeys) },
                            {
                                type: "map",
                                label: "windowFreq",
                                emptyText: "Empty",
                                entries: mapEntries(windowFreq, activeKeys, rightWord, targetFreq),
                            },
                        ],
                    });
                } else {
                    Object.keys(windowFreq).forEach((k) => delete windowFreq[k]);
                    matched = 0;
                    hasExcess = false;
                    const prevRight = right;
                    left = right + wordLen;

                    steps.push({
                        title: `Offset \`${offset}\`: \`"${rightWord}"\` not in \`targetFreq\` — Reset window`,
                        note: `\`targetFreq.find("${rightWord}") == end()\`: clear \`windowFreq\` and jump \`left = ${left}\`.`,
                        activeLine: 19,
                        vars: { offset, right: prevRight, rightWord, nextLeft: left },
                        views: [
                            {
                                type: "kv",
                                label: "Window State",
                                items: [
                                    { label: "offset", value: offset },
                                    { label: "Reset at rightWord", value: rightWord },
                                    { label: "Next left", value: left },
                                    { label: "result", value: `[${result.join(", ")}]` },
                                ],
                            },
                            sView(left, prevRight, false, true),
                            { type: "map", label: "targetFreq", entries: mapEntries(targetFreq, targetKeys) },
                            { type: "map", label: "windowFreq", emptyText: "Cleared", entries: [] },
                        ],
                    });
                }
            }
        }

        steps.push({
            title: `Done — Starting indices: \`[${result.join(", ")}]\``,
            note: `Completed all \`${wordLen}\` modular alignments.`,
            activeLine: 22,
            vars: { result: `[${result.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "result", value: `[${result.join(", ")}]`, accent: true }],
                },
                {
                    type: "array",
                    label: "s (green = start of valid concatenation)",
                    items: sChars.map((ch, idx) => ({
                        value: ch,
                        state: result.some((r) => idx >= r && idx < r + windowLen) ? "found" : "default",
                    })),
                },
            ],
        });

        return steps;
    },
};
