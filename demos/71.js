function buildQueueItems(dirs, highlightEnd = null, highlightState = "active") {
    return dirs.map((name, idx) => {
        let state = "default";
        if (highlightEnd === "back" && idx === dirs.length - 1) state = highlightState;
        if (highlightEnd === "front" && idx === 0) state = highlightState;
        return {
            value: name,
            tag: idx === 0 ? "front" : idx === dirs.length - 1 ? "back" : undefined,
            state,
        };
    });
}

function buildTokenItems(tokens, currentIdx, statesByIdx = {}) {
    return tokens.map((tok, idx) => ({
        value: tok,
        state: statesByIdx[idx] ?? (idx < currentIdx ? "muted" : idx === currentIdx ? "active" : "default"),
    }));
}

export default {
    id: 71,
    title: "71. Simplify Path — Deque Normalization",
    subtitle:
        "Replaces `/` with spaces to split directory tokens, pushes/pops on `dirs`, then drains from the front to build `result` in $O(n)$.",
    presets: [
        { name: "Nested with Parent", input: { path: "/a/./b/../../c/" } },
        { name: "Trailing & Multi Slash", input: { path: "/home//foo/" } },
        { name: "Above Root", input: { path: "/../" } },
        { name: "Triple Dot Name", input: { path: "/a/.../b/./c/../d" } },
    ],
    fields: [
        {
            key: "path",
            label: "path (Unix absolute path)",
            type: "text",
            placeholder: "/a/./b/../../c/",
        },
    ],
    code: [
        "std::replace(path.begin(), path.end(), '/', ' ');",
        "stringstream ss(path);",
        "string token = \"\";",
        "deque<string> dirs;",
        "",
        "while (ss >> token) {",
        "    if (token == \"..\") {",
        "        if (dirs.size()) dirs.pop_back();",
        "    } else if (token == \".\") {",
        "    } else {",
        "        dirs.push_back(token);",
        "    }",
        "}",
        "",
        "if (dirs.empty()) return \"/\";",
        "",
        "string result = \"\";",
        "while (dirs.size()) {",
        "    result += \"/\" + dirs.front();",
        "    dirs.pop_front();",
        "}",
        "return result;",
    ],
    trace(input) {
        const path = input?.path;
        if (typeof path !== "string" || path.trim().length === 0) {
            throw new Error("path must be a non-empty Unix path string.");
        }
        if (path.length > 80) {
            throw new Error("Please keep path length at most 80 characters for clear visualization.");
        }
        if (!path.startsWith("/")) {
            throw new Error("path must be an absolute path starting with '/'.");
        }

        const replaced = path.replaceAll("/", " ");
        const tokens = replaced.split(/\s+/).filter((t) => t.length > 0);
        const dirs = [];
        const steps = [];

        steps.push({
            title: "Replace `'/'` with `' '` and Tokenize",
            note: "Turning slashes into spaces yields $" + tokens.length + "$ non-empty tokens: " + (tokens.length ? tokens.map((t) => "`" + t + "`").join(", ") : "none") + ".",
            activeLine: 1,
            vars: { path, tokenCount: tokens.length, "dirs.size()": 0 },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Tokenize" },
                        { label: "path", value: path },
                        { label: "Tokens", value: tokens.length },
                        { label: "result", value: '""' },
                    ],
                },
                {
                    type: "array",
                    label: "Extracted Tokens (ss >> token)",
                    items: tokens.length ? buildTokenItems(tokens, -1) : [{ value: "(none)", state: "muted" }],
                },
                {
                    type: "queue",
                    label: "dirs (deque)",
                    frontLabel: "front",
                    backLabel: "back",
                    emptyText: "Empty deque",
                    items: [],
                },
            ],
        });

        for (let i = 0; i < tokens.length; i += 1) {
            const token = tokens[i];
            if (token === "..") {
                const popped = dirs.length > 0 ? dirs.pop() : null;
                steps.push({
                    title: "Token `\"..\"` — " + (popped ? "Pop `\"" + popped + "\"` from Back" : "Already at Root"),
                    note: popped
                        ? "Moved up one level by removing `\"" + popped + "\"` from the back of `dirs`."
                        : "`dirs` is empty, so `\"..\"` cannot go above `/`.",
                    activeLine: 7,
                    vars: { token, popped: popped ?? "none", "dirs.size()": dirs.length },
                    views: [
                        {
                            type: "kv",
                            label: "Execution State",
                            items: [
                                { label: "Phase", value: "Process Token" },
                                { label: "token", value: `"${token}"` },
                                { label: "Action", value: popped ? `pop_back("${popped}")` : "no-op (empty)", accent: Boolean(popped) },
                                { label: "dirs.size()", value: dirs.length },
                            ],
                        },
                        {
                            type: "array",
                            label: "Extracted Tokens (ss >> token)",
                            items: buildTokenItems(tokens, i, { [i]: "removed" }),
                            pointers: [{ index: i, name: "token", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "dirs (deque)",
                            frontLabel: "front",
                            backLabel: "back",
                            emptyText: "Empty deque",
                            items: buildQueueItems(dirs),
                        },
                    ],
                });
            } else if (token === ".") {
                steps.push({
                    title: "Token `\".\"` — Ignore Current Directory",
                    note: "A single period refers to the current directory, so `dirs` stays unchanged.",
                    activeLine: 8,
                    vars: { token, "dirs.size()": dirs.length },
                    views: [
                        {
                            type: "kv",
                            label: "Execution State",
                            items: [
                                { label: "Phase", value: "Process Token" },
                                { label: "token", value: `"${token}"` },
                                { label: "Action", value: "ignore" },
                                { label: "dirs.size()", value: dirs.length },
                            ],
                        },
                        {
                            type: "array",
                            label: "Extracted Tokens (ss >> token)",
                            items: buildTokenItems(tokens, i, { [i]: "muted" }),
                            pointers: [{ index: i, name: "token", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "dirs (deque)",
                            frontLabel: "front",
                            backLabel: "back",
                            emptyText: "Empty deque",
                            items: buildQueueItems(dirs),
                        },
                    ],
                });
            } else {
                dirs.push(token);
                steps.push({
                    title: "Token `\"" + token + "\"` — Push to Back of `dirs`",
                    note: "`\"" + token + "\"` is a valid directory or file name, so append it to the back of `dirs`.",
                    activeLine: 10,
                    vars: { token, "dirs.size()": dirs.length },
                    views: [
                        {
                            type: "kv",
                            label: "Execution State",
                            items: [
                                { label: "Phase", value: "Process Token" },
                                { label: "token", value: `"${token}"` },
                                { label: "Action", value: `push_back("${token}")`, accent: true },
                                { label: "dirs.size()", value: dirs.length },
                            ],
                        },
                        {
                            type: "array",
                            label: "Extracted Tokens (ss >> token)",
                            items: buildTokenItems(tokens, i, { [i]: "found" }),
                            pointers: [{ index: i, name: "token", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "dirs (deque)",
                            frontLabel: "front",
                            backLabel: "back",
                            emptyText: "Empty deque",
                            items: buildQueueItems(dirs, "back", "active"),
                        },
                    ],
                });
            }
        }

        if (dirs.length === 0) {
            steps.push({
                title: "Empty `dirs` — Return `\"/\"`",
                note: "No directories remain after processing all tokens, so the canonical path is the root `\"/\"`.",
                activeLine: 14,
                vars: { "dirs.size()": 0, result: "/" },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Phase", value: "Finished" },
                            { label: "dirs.size()", value: 0 },
                            { label: "result", value: "/", accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "Extracted Tokens (ss >> token)",
                        items: tokens.length ? buildTokenItems(tokens, tokens.length) : [{ value: "(none)", state: "muted" }],
                    },
                    {
                        type: "queue",
                        label: "dirs (deque)",
                        frontLabel: "front",
                        backLabel: "back",
                        emptyText: "Empty deque",
                        items: [],
                    },
                ],
            });
            return steps;
        }

        let result = "";
        while (dirs.length > 0) {
            const front = dirs.shift();
            result += "/" + front;
            steps.push({
                title: "Pop Front `\"" + front + "\"` — Append to `result`",
                note: "Draining from the front preserves root-to-target order: `result` is now `\"" + result + "\"`.",
                activeLine: 18,
                vars: { front, result, "dirs.size()": dirs.length },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Phase", value: "Assemble" },
                            { label: "Popped front", value: `"${front}"` },
                            { label: "dirs.size()", value: dirs.length },
                            { label: "result", value: `"${result}"`, accent: true },
                        ],
                    },
                    {
                        type: "queue",
                        label: "dirs (deque)",
                        frontLabel: "front",
                        backLabel: "back",
                        emptyText: "Empty deque",
                        items: buildQueueItems(dirs, "front", "highlight"),
                    },
                ],
            });
        }

        steps.push({
            title: "Return Canonical Path `\"" + result + "\"`",
            note: "All directory segments have been joined with single leading slashes and no trailing slash.",
            activeLine: 21,
            vars: { result },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Solved" },
                        { label: "Original", value: path },
                        { label: "result", value: `"${result}"`, accent: true },
                    ],
                },
                {
                    type: "queue",
                    label: "dirs (deque)",
                    frontLabel: "front",
                    backLabel: "back",
                    emptyText: "Drained",
                    items: [],
                },
            ],
        });

        return steps;
    },
};
