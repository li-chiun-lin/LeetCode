function validateN(input) {
    const n = input?.n;
    if (!Number.isInteger(n) || n < 1 || n > 8) {
        throw new Error("n must be an integer between 1 and 8.");
    }
    return n;
}

function rleEncode(term) {
    const runs = [];
    let i = 0;
    while (i < term.length) {
        let j = i;
        while (j < term.length && term[j] === term[i]) j += 1;
        runs.push(`${j - i}${term[i]}`);
        i = j;
    }
    return { next: runs.join(""), runs };
}

const approach1 = {
    name: "Approach 1: Recursive Run-Length Encoding (C)",
    subtitle:
        "Recurses down to `n == 1` (`\"1\"`), allocates `strlen(prevStart) * 2 + 1`, encodes runs into `result`, and calls `free(prevStart)` with zero memory leaks.",
    code: [
        "char* countAndSay(int n) {",
        "    if (n == 1) {",
        "        char *result = malloc(2);",
        "        result[0] = '1'; result[1] = '\\0';",
        "        return result;",
        "    }",
        "    char *prevStart = countAndSay(n - 1);",
        "    const char *prev = prevStart;",
        "    char *result = malloc(strlen(prevStart) * 2 + 1);",
        "    char currentChar = *prev; int count = 0, idx = 0;",
        "    while (*prev) {",
        "        if (*prev == currentChar) count++;",
        "        else {",
        "            result[idx++] = count + '0'; result[idx++] = currentChar;",
        "            currentChar = *prev; count = 1;",
        "        }",
        "        prev++;",
        "    }",
        "    result[idx++] = count + '0'; result[idx++] = currentChar;",
        "    result[idx] = '\\0';",
        "    free(prevStart);",
        "    return result;",
        "}",
    ],
    trace(input) {
        const n = validateN(input);
        const steps = [];
        const callStack = [];

        function stackQueue() {
            return callStack.map((f, idx) => ({
                value: f,
                tag: idx === callStack.length - 1 ? "top" : undefined,
                state: idx === callStack.length - 1 ? "active" : "default",
            }));
        }

        function solve(cur) {
            callStack.push(`countAndSay(${cur})`);
            if (cur === 1) {
                steps.push({
                    title: "Base case `n == 1` — Return `\"1\"` (`malloc(2)`)",
                    note: "Reached bottom of recursion; begin unwinding, encoding, and freeing intermediate buffers.",
                    activeLine: 4,
                    vars: { n: 1, result: "1" },
                    views: [
                        { type: "kv", label: "Recursion State", items: [{ label: "n", value: 1 }, { label: "Return", value: "1", accent: true }] },
                        { type: "array", label: "result", items: [{ value: "1", state: "found" }] },
                        { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                    ],
                });
                callStack.pop();
                return "1";
            }

            steps.push({
                title: `Descend: \`countAndSay(${cur})\` calls \`countAndSay(${cur - 1})\``,
                note: `Wait for \`prevStart = countAndSay(${cur - 1})\` before allocating \`2 * len + 1\`.`,
                activeLine: 6,
                vars: { n: cur, depth: callStack.length },
                views: [
                    { type: "kv", label: "Recursion State", items: [{ label: "Current n", value: cur }, { label: "Calling", value: `n = ${cur - 1}` }] },
                    { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                ],
            });

            const prev = solve(cur - 1);
            const { next, runs } = rleEncode(prev);

            steps.push({
                title: `Unwind \`n = ${cur}\`: encode \`"${prev}"\` $\\to$ \`"${next}"\`, \`free(prevStart)\``,
                note: `Grouped into \`${runs.length}\` run(s): \`[${runs.join(", ")}]\`; freed \`prevStart\`.`,
                activeLine: 20,
                vars: { n: cur, prev, result: next, allocBytes: prev.length * 2 + 1 },
                views: [
                    {
                        type: "kv",
                        label: "Run-Length Encode",
                        items: [
                            { label: "n", value: cur },
                            { label: "prev", value: prev },
                            { label: "Alloc Bytes", value: prev.length * 2 + 1 },
                            { label: "result", value: next, accent: true },
                        ],
                    },
                    { type: "array", label: `prev (freed after encode)`, items: [...prev].map((c) => ({ value: c, state: "highlight" })) },
                    { type: "array", label: `result (length ${next.length})`, items: [...next].map((c) => ({ value: c, state: "found" })) },
                    { type: "queue", label: "Call Stack", frontLabel: "Bottom", backLabel: "Top", items: stackQueue() },
                ],
            });

            callStack.pop();
            return next;
        }

        solve(n);
        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Iterative Run-Length Encoding (C++)",
    subtitle:
        "Starts with `s = \"1\"` and iteratively applies `nextTerm(s)` `n - 1` times without recursion.",
    code: [
        "string nextTerm(const string& s) {",
        "    string result; char prevChar = s[0]; int count = 1;",
        "    for (int i = 1; i < s.size(); ++i) {",
        "        if (s[i] == prevChar) ++count;",
        "        else {",
        "            result += to_string(count); result.push_back(prevChar);",
        "            prevChar = s[i]; count = 1;",
        "        }",
        "    }",
        "    result += to_string(count); result.push_back(prevChar);",
        "    return result;",
        "}",
        "string countAndSay(int n) {",
        "    string s = \"1\";",
        "    while (--n) s = nextTerm(s);",
        "    return s;",
        "}",
    ],
    trace(input) {
        const n = validateN(input);
        const steps = [];
        let s = "1";

        steps.push({
            title: "Init `s = \"1\"` (term 1)",
            note: n === 1 ? "`--n` becomes `0`; return `\"1\"`." : `Apply \`nextTerm\` \`${n - 1}\` time(s).`,
            activeLine: 13,
            vars: { step: 1, s },
            views: [
                { type: "kv", label: "Term Progress", items: [{ label: "Term", value: `1 / ${n}` }, { label: "s", value: s, accent: true }] },
                { type: "array", label: "s", items: [{ value: "1", state: "found" }] },
            ],
        });

        for (let term = 2; term <= n; term += 1) {
            const { next, runs } = rleEncode(s);
            steps.push({
                title: `Term ${term}: \`nextTerm("${s}")\` $\\to$ \`"${next}"\``,
                note: `Runs emitted: \`[${runs.join(", ")}]\`.`,
                activeLine: 14,
                vars: { term, prev: s, next },
                views: [
                    {
                        type: "kv",
                        label: "Term Progress",
                        items: [
                            { label: "Term", value: `${term} / ${n}` },
                            { label: "prev", value: s },
                            { label: "s (updated)", value: next, accent: true },
                        ],
                    },
                    { type: "array", label: "prev s", items: [...s].map((c) => ({ value: c, state: "highlight" })) },
                    { type: "array", label: "new s", items: [...next].map((c) => ({ value: c, state: "found" })) },
                ],
            });
            s = next;
        }

        steps.push({
            title: `Return \`"${s}"\``,
            note: `Completed ${n}-th term of the Count and Say sequence iteratively.`,
            activeLine: 15,
            vars: { n, result: s },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Term", value: n }, { label: "Result", value: s, accent: true }] },
                { type: "array", label: "s", items: [...s].map((c) => ({ value: c, state: "found" })) },
            ],
        });

        return steps;
    },
};

export default {
    id: 38,
    title: "38. Count and Say",
    presets: [
        { name: "n = 4", input: { n: 4 } },
        { name: "n = 5", input: { n: 5 } },
        { name: "n = 6", input: { n: 6 } },
        { name: "n = 1", input: { n: 1 } },
    ],
    fields: [
        { key: "n", label: "n (1 to 8)", type: "number", min: 1, max: 8, placeholder: "4" },
    ],
    approaches: [approach1, approach2],
};
