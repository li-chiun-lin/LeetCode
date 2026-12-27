export default {
    id: 58,
    title: "58. Length of Last Word — strtok Token Scan",
    subtitle:
        "Repeatedly calls `strtok` on space delimiters to overwrite `last` with each word, then returns `last ? strlen(last) : 0`.",
    presets: [
        { name: "Example 1", input: { s: "Hello World" } },
        { name: "Trailing Spaces", input: { s: "   fly me   to   the moon  " } },
        { name: "Multiple Words", input: { s: "luffy is still joyboy" } },
        { name: "Spaces Only", input: { s: "     " } },
    ],
    fields: [
        {
            key: "s",
            label: "s (words and spaces, max 40 chars)",
            type: "text",
            placeholder: "   fly me   to   the moon  ",
        },
    ],
    code: [
        "int lengthOfLastWord(char *s) {",
        "    char *token = strtok(s, \" \");",
        "    char *last = token;",
        "    while (token) {",
        "        last = token;",
        "        token = strtok(NULL, \" \");",
        "    }",
        "    return last ? strlen(last) : 0;",
        "}",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string") {
            throw new Error("s must be a string.");
        }
        if (s.length > 40) {
            throw new Error("Please keep s at most 40 characters for clear visualization.");
        }

        const tokens = [];
        let i = 0;
        while (i < s.length) {
            while (i < s.length && s[i] === " ") i += 1;
            const start = i;
            while (i < s.length && s[i] !== " ") i += 1;
            if (i > start) {
                tokens.push({ word: s.slice(start, i), start, end: i - 1 });
            }
        }

        const charItems = (activeTok, lastTok) =>
            [...s].map((ch, idx) => {
                if (activeTok && idx >= activeTok.start && idx <= activeTok.end) {
                    return { value: ch, state: "active" };
                }
                if (lastTok && idx >= lastTok.start && idx <= lastTok.end) {
                    return { value: ch, state: "found" };
                }
                if (ch === " ") return { value: "␣", state: "muted" };
                return { value: ch, state: "default" };
            });

        const steps = [];
        const firstTok = tokens.length > 0 ? tokens[0] : null;
        let lastTok = firstTok;

        steps.push({
            title: firstTok
                ? `First token: "${firstTok.word}"`
                : "No tokens found (token = NULL)",
            note: firstTok
                ? `\`strtok(s, " ")\` skips leading spaces and returns \`"${firstTok.word}"\`. Set \`last = token\`.`
                : "`strtok(s, \" \")` finds only spaces and returns `NULL`.",
            activeLine: 2,
            vars: { token: firstTok ? firstTok.word : "NULL", last: lastTok ? lastTok.word : "NULL" },
            views: [
                {
                    type: "kv",
                    label: "Tokenizer State",
                    items: [
                        { label: "token", value: firstTok ? `"${firstTok.word}"` : "NULL" },
                        { label: "last", value: lastTok ? `"${lastTok.word}"` : "NULL", accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "s (␣ = space delimiter)",
                    items: s.length > 0 ? charItems(firstTok, lastTok) : [{ value: "(empty)", state: "muted" }],
                    pointers: firstTok
                        ? [{ index: firstTok.start, name: "token", position: "top" }]
                        : [],
                },
            ],
        });

        for (let t = 0; t < tokens.length; t += 1) {
            const curTok = tokens[t];
            lastTok = curTok;
            const nextTok = t + 1 < tokens.length ? tokens[t + 1] : null;

            steps.push({
                title: nextTok
                    ? `Update last = "${lastTok.word}", next token = "${nextTok.word}"`
                    : `Update last = "${lastTok.word}", next token = NULL`,
                note: nextTok
                    ? `\`strtok(NULL, " ")\` advances past spaces to \`"${nextTok.word}"\`.`
                    : "No more non-space tokens remain, so `strtok(NULL, \" \")` returns `NULL` and the loop ends.",
                activeLine: 5,
                vars: {
                    last: lastTok.word,
                    nextToken: nextTok ? nextTok.word : "NULL",
                    "tokens seen": t + 1,
                },
                views: [
                    {
                        type: "kv",
                        label: "Tokenizer State",
                        items: [
                            { label: "last", value: `"${lastTok.word}"`, accent: true },
                            { label: "next token", value: nextTok ? `"${nextTok.word}"` : "NULL" },
                            { label: "len(last)", value: lastTok.word.length },
                        ],
                    },
                    {
                        type: "array",
                        label: "s (␣ = space delimiter)",
                        items: charItems(nextTok, lastTok),
                        pointers: [
                            { index: lastTok.start, name: "last", position: "bottom", color: "#0f766e" },
                            ...(nextTok ? [{ index: nextTok.start, name: "next", position: "top" }] : []),
                        ],
                    },
                ],
            });
        }

        const ans = lastTok ? lastTok.word.length : 0;
        steps.push({
            title: `Return ${ans}`,
            note: lastTok
                ? `\`last\` is \`"${lastTok.word}"\`, so \`strlen(last) = ${ans}\`.`
                : "`last` is `NULL`, so return `0`.",
            activeLine: 7,
            vars: { last: lastTok ? lastTok.word : "NULL", result: ans },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "last word", value: lastTok ? `"${lastTok.word}"` : "(none)" },
                        { label: "length", value: ans, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "s",
                    items: s.length > 0 ? charItems(null, lastTok) : [{ value: "(empty)", state: "muted" }],
                },
            ],
        });

        return steps;
    },
};
