const EXPECTED_CLOSER = { "(": ")", "[": "]", "{": "}" };
const OPEN_LINE = { "(": 2, "[": 3, "{": 4 };
const VALID_CHARS = new Set(["(", ")", "[", "]", "{", "}"]);

function buildBracketArray(chars, statesByIdx, curIdx) {
    return chars.map((ch, idx) => ({
        value: ch,
        state: statesByIdx[idx] || (idx === curIdx ? "active" : "default"),
    }));
}

function buildStackItems(stack) {
    return stack.map((ch, idx) => ({
        value: ch,
        tag: idx === stack.length - 1 ? "top" : undefined,
        state: idx === stack.length - 1 ? "active" : "default",
    }));
}

export default {
    id: 20,
    title: "20. Valid Parentheses — Expected-Closer Stack Trace",
    subtitle:
        "Pushes the expected closer (`')'`, `']'`, `'}'`) onto `expectedClosers` and matches `expectedClosers.top() == ch`.",
    presets: [
        { name: "Simple", input: { s: "()[]{}" } },
        { name: "Nested", input: { s: "{[()]}" } },
        { name: "Mismatch", input: { s: "(]" } },
        { name: "Unclosed", input: { s: "(((" } },
    ],
    fields: [{ key: "s", label: "s (characters from ()[]{})", type: "text", placeholder: "{[()]}" }],
    code: [
        "stack<char> expectedClosers;",
        "for (char ch : s) {",
        "    if (ch == '(') expectedClosers.push(')');",
        "    else if (ch == '[') expectedClosers.push(']');",
        "    else if (ch == '{') expectedClosers.push('}');",
        "    else {",
        "        if (expectedClosers.empty() || expectedClosers.top() != ch) return false;",
        "        expectedClosers.pop();",
        "    }",
        "}",
        "return expectedClosers.empty();",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string" || s.length === 0 || s.length > 24) {
            throw new Error("s must be 1 to 24 bracket characters.");
        }
        const chars = [...s];
        if (!chars.every((c) => VALID_CHARS.has(c))) {
            throw new Error("s may only contain '(', ')', '[', ']', '{', '}'.");
        }

        const steps = [];
        const stack = [];
        const charStates = {};

        steps.push({
            title: "Initialize empty `stack<char> expectedClosers`",
            note: "Scan `" + s + "` left to right, pushing expected closing brackets and matching closers against `expectedClosers.top()`.",
            activeLine: 0,
            vars: { stackSize: 0 },
            views: [
                {
                    type: "kv",
                    label: "Stack State",
                    items: [
                        { label: "Index i", value: "—" },
                        { label: "Char ch", value: "—" },
                        { label: "Stack Size", value: 0 },
                    ],
                },
                { type: "array", label: "s", items: buildBracketArray(chars, charStates, -1) },
                { type: "queue", label: "expectedClosers", frontLabel: "Bottom", backLabel: "Top", items: [] },
            ],
        });

        for (let i = 0; i < chars.length; i += 1) {
            const ch = chars[i];
            if (ch in EXPECTED_CLOSER) {
                const closer = EXPECTED_CLOSER[ch];
                stack.push(closer);
                charStates[i] = "active";
                steps.push({
                    title: "`i = " + i + "`: Open `'" + ch + "'` — Push expected `'" + closer + "'`",
                    note: "Push expected closer `'" + closer + "'`; stack size is now `" + stack.length + "`.",
                    activeLine: OPEN_LINE[ch],
                    vars: { i, ch, pushed: closer, stackSize: stack.length },
                    views: [
                        {
                            type: "kv",
                            label: "Stack State",
                            items: [
                                { label: "Index i", value: i },
                                { label: "Char ch", value: `'${ch}'` },
                                { label: "Expected", value: `'${closer}'` },
                                { label: "Stack Size", value: stack.length, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildBracketArray(chars, charStates, i),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "expectedClosers",
                            frontLabel: "Bottom",
                            backLabel: "Top",
                            items: buildStackItems(stack),
                        },
                    ],
                });
            } else {
                if (stack.length === 0 || stack[stack.length - 1] !== ch) {
                    charStates[i] = "removed";
                    const reason =
                        stack.length === 0
                            ? "`expectedClosers` is empty when encountering `'" + ch + "'`"
                            : "`expectedClosers.top() = '" + stack[stack.length - 1] + "'` does not match `'" + ch + "'`";
                    steps.push({
                        title: "`i = " + i + "`: Mismatch on `'" + ch + "'` — Return `false`",
                        note: reason + ".",
                        activeLine: 6,
                        vars: { i, ch, result: "false" },
                        views: [
                            {
                                type: "kv",
                                label: "Final Result",
                                items: [
                                    { label: "Index i", value: i },
                                    { label: "Char ch", value: `'${ch}'` },
                                    { label: "Result", value: "false", accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: buildBracketArray(chars, charStates, i),
                                pointers: [{ index: i, name: "i (fail)", position: "top", color: "#b91c1c" }],
                            },
                            {
                                type: "queue",
                                label: "expectedClosers",
                                frontLabel: "Bottom",
                                backLabel: "Top",
                                items: buildStackItems(stack),
                            },
                        ],
                    });
                    return steps;
                }

                stack.pop();
                charStates[i] = "found";
                steps.push({
                    title: "`i = " + i + "`: Close `'" + ch + "'` matches `top()` — Pop stack",
                    note: "`expectedClosers.top() == '" + ch + "'`; pop it (`size = " + stack.length + "`).",
                    activeLine: 7,
                    vars: { i, ch, stackSize: stack.length },
                    views: [
                        {
                            type: "kv",
                            label: "Stack State",
                            items: [
                                { label: "Index i", value: i },
                                { label: "Char ch", value: `'${ch}'` },
                                { label: "Stack Size", value: stack.length, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildBracketArray(chars, charStates, i),
                            pointers: [{ index: i, name: "i", position: "top", color: "#15803d" }],
                        },
                        {
                            type: "queue",
                            label: "expectedClosers",
                            frontLabel: "Bottom",
                            backLabel: "Top",
                            items: buildStackItems(stack),
                        },
                    ],
                });
            }
        }

        const isValid = stack.length === 0;
        steps.push({
            title: "Return `expectedClosers.empty()` $\\to$ `" + isValid + "`",
            note: isValid
                ? "Stack is empty: every opening bracket was properly closed."
                : "`" + stack.length + "` expected closer(s) remain in `expectedClosers`, so return `false`.",
            activeLine: 10,
            vars: { stackSize: stack.length, result: String(isValid) },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Stack Size", value: stack.length },
                        { label: "Result", value: String(isValid), accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "s",
                    items: chars.map((ch) => ({ value: ch, state: isValid ? "found" : "highlight" })),
                },
                {
                    type: "queue",
                    label: "expectedClosers",
                    frontLabel: "Bottom",
                    backLabel: "Top",
                    items: buildStackItems(stack),
                    emptyText: "Empty (valid)",
                },
            ],
        });

        return steps;
    },
};
