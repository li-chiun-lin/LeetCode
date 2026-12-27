function parseWords(raw) {
    const text = String(raw ?? "").trim();
    if (!text) {
        throw new Error("words cannot be empty. Enter comma-separated words.");
    }
    const words = text.split(",").map((s) => s.trim()).filter(Boolean);
    if (words.length < 1 || words.length > 20) {
        throw new Error("words must contain between 1 and 20 words.");
    }
    return words;
}

function visualizeSpaces(str) {
    return str.replace(/ /g, "·");
}

function buildLineCharItems(line, spaceState = "highlight") {
    return [...line].map((ch) => ({
        value: ch === " " ? "·" : ch,
        state: ch === " " ? spaceState : "default",
    }));
}

function buildResultMap(lines) {
    return lines.map((line, idx) => ({
        key: `Line ${idx}`,
        value: `"${visualizeSpaces(line)}" (${line.length})`,
        state: idx === lines.length - 1 ? "active" : "found",
    }));
}

export default {
    id: 68,
    title: "68. Text Justification — Greedy Line Packing",
    subtitle:
        "Packs `wordCount` words per line while `charsLen + words[i + wordCount].size() <= maxWidth - wordCount`, then spreads `baseSpaces` and `extraSpaces` from left to right.",
    presets: [
        {
            name: "Example 1 (width 16)",
            input: { words: "This,is,an,example,of,text,justification.", maxWidth: 16 },
        },
        {
            name: "Example 2 (width 16)",
            input: { words: "What,must,be,acknowledgment,shall,be", maxWidth: 16 },
        },
        {
            name: "Example 3 (width 20)",
            input: {
                words: "Science,is,what,we,understand,well,enough,to,explain,to,a,computer.",
                maxWidth: 20,
            },
        },
        { name: "Single Word", input: { words: "Hello", maxWidth: 10 } },
    ],
    fields: [
        {
            key: "words",
            label: "words (comma-separated)",
            type: "text",
            placeholder: "This,is,an,example,of,text,justification.",
        },
        {
            key: "maxWidth",
            label: "maxWidth (1 to 32)",
            type: "number",
            min: 1,
            max: 32,
            placeholder: "16",
        },
    ],
    code: [
        "vector<string> fullJustify(vector<string>& words, int maxWidth) {",
        "    vector<string> result;",
        "    int n = words.size(), wordCount = 0, charsLen = 0;",
        "    for (int i = 0; i < n; i += wordCount) {",
        "        charsLen = 0;",
        "        for (wordCount = 0; i + wordCount < n && charsLen + words[i + wordCount].size() <= maxWidth - wordCount; ++wordCount)",
        "            charsLen += words[i + wordCount].size();",
        "        string line = words[i];",
        "        if (wordCount > 1) {",
        "            int baseSpaces = (maxWidth - charsLen) / (wordCount - 1);",
        "            int extraSpaces = (maxWidth - charsLen) % (wordCount - 1);",
        "            for (int j = 0; j < wordCount - 1; ++j) {",
        "                line += (i + wordCount >= n) ? \" \" : string(baseSpaces + (j < extraSpaces), ' ');",
        "                line += words[i + j + 1];",
        "            }",
        "        }",
        "        line += string(maxWidth - line.size(), ' ');",
        "        result.push_back(line);",
        "    }",
        "    return result;",
        "}",
    ],
    trace(input) {
        const words = parseWords(input?.words);
        const maxWidth = input?.maxWidth;

        if (!Number.isInteger(maxWidth) || maxWidth < 1 || maxWidth > 32) {
            throw new Error("maxWidth must be an integer between 1 and 32.");
        }
        const tooLong = words.find((w) => w.length > maxWidth);
        if (tooLong) {
            throw new Error(`Word "${tooLong}" has length ${tooLong.length}, exceeding maxWidth (${maxWidth}).`);
        }

        const n = words.length;
        const result = [];
        const steps = [];

        function wordArray(start, end) {
            return words.map((w, idx) => ({
                value: w,
                state: idx >= start && idx < end ? "active" : idx < start ? "muted" : "default",
            }));
        }

        for (let i = 0; i < n; ) {
            let charsLen = 0;
            let wordCount = 0;
            while (i + wordCount < n && charsLen + words[i + wordCount].length <= maxWidth - wordCount) {
                charsLen += words[i + wordCount].length;
                wordCount += 1;
            }
            const isLastLine = i + wordCount >= n;
            const totalSpaces = maxWidth - charsLen;

            steps.push({
                title: `Pack Line ${result.length}: words \`[${i}..${i + wordCount - 1}]\` (\`wordCount = ${wordCount}\`)`,
                note: `Combined word length \`charsLen = ${charsLen}\`, leaving \`${totalSpaces}\` space character(s) to place in width \`${maxWidth}\`.`,
                activeLine: 6,
                vars: { i, wordCount, charsLen, totalSpaces, isLastLine },
                views: [
                    {
                        type: "kv",
                        label: "Line Packing",
                        items: [
                            { label: "Line #", value: result.length },
                            { label: "wordCount", value: wordCount },
                            { label: "charsLen", value: charsLen },
                            { label: "Spaces needed", value: totalSpaces, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "words (blue = packed into current line)",
                        items: wordArray(i, i + wordCount),
                        pointers: [
                            { index: i, name: "i", position: "top", color: "#2563eb" },
                            ...(wordCount > 1
                                ? [{ index: i + wordCount - 1, name: "end", position: "bottom", color: "#0f766e" }]
                                : []),
                        ],
                    },
                    {
                        type: "map",
                        label: "Output Lines (· = space)",
                        entries: buildResultMap(result),
                        emptyText: "No lines finalized yet",
                    },
                ],
            });

            let line = words[i];
            let baseSpaces = 0;
            let extraSpaces = 0;
            const gapInfo = [];

            if (wordCount > 1) {
                baseSpaces = Math.trunc(totalSpaces / (wordCount - 1));
                extraSpaces = totalSpaces % (wordCount - 1);

                for (let j = 0; j < wordCount - 1; j += 1) {
                    const count = isLastLine ? 1 : baseSpaces + (j < extraSpaces ? 1 : 0);
                    gapInfo.push(count);
                    line += " ".repeat(count);
                    line += words[i + j + 1];
                }
            }

            const trailingSpaces = maxWidth - line.length;
            line += " ".repeat(trailingSpaces);
            result.push(line);

            const modeLabel = isLastLine
                ? "Last line (left-justified)"
                : wordCount === 1
                    ? "Single word (left-justified)"
                    : `Full justify: gaps [${gapInfo.join(", ")}]`;

            steps.push({
                title: `Emit Line ${result.length - 1} (${modeLabel})`,
                note:
                    wordCount > 1 && !isLastLine
                        ? `\`baseSpaces = ${baseSpaces}\`, \`extraSpaces = ${extraSpaces}\` distributed to the leftmost gap(s).`
                        : `Padded with \`${trailingSpaces}\` trailing space(s) to reach width \`${maxWidth}\`.`,
                activeLine: 17,
                vars: {
                    lineIdx: result.length - 1,
                    baseSpaces,
                    extraSpaces,
                    trailingSpaces,
                    lineLen: line.length,
                },
                views: [
                    {
                        type: "kv",
                        label: "Justification Details",
                        items: [
                            { label: "Mode", value: isLastLine ? "Last line" : wordCount === 1 ? "Single word" : "Full" },
                            { label: "baseSpaces", value: baseSpaces },
                            { label: "extraSpaces", value: extraSpaces },
                            { label: "Trailing", value: trailingSpaces },
                        ],
                    },
                    {
                        type: "array",
                        label: `Current line (· = space, len = ${line.length})`,
                        items: buildLineCharItems(line, isLastLine || wordCount === 1 ? "muted" : "highlight"),
                    },
                    {
                        type: "map",
                        label: "Output Lines (· = space)",
                        entries: buildResultMap(result),
                    },
                ],
            });

            i += wordCount;
        }

        steps.push({
            title: `Return \`${result.length}\` Justified Line(s)`,
            note: `Every line has exact width \`${maxWidth}\`.`,
            activeLine: 19,
            vars: { lineCount: result.length, maxWidth },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "maxWidth", value: maxWidth },
                        { label: "Lines", value: result.length, accent: true },
                    ],
                },
                {
                    type: "map",
                    label: "Final Justified Output (· = space)",
                    entries: result.map((line, idx) => ({
                        key: `Line ${idx}`,
                        value: `"${visualizeSpaces(line)}" (${line.length})`,
                        state: "found",
                    })),
                },
            ],
        });

        return steps;
    },
};
