const MAX_TRACE_STEPS = 140;

function parseBoard(text) {
    if (typeof text !== "string" || text.trim().length === 0) {
        throw new Error("board must be provided as semicolon-separated rows.");
    }
    const rawRows = text
        .split(/[;\n|]+/)
        .map((r) => r.trim())
        .filter((r) => r.length > 0);
    const board = rawRows.map((rowStr, ri) => {
        const tokens = rowStr.includes(",") || /\s/.test(rowStr)
            ? rowStr.split(/[\s,]+/).filter((t) => t.length > 0)
            : rowStr.split("");
        if (tokens.length === 0 || tokens.some((t) => t.length !== 1)) {
            throw new Error(`Row ${ri} must contain single characters.`);
        }
        if (tokens.some((t) => !/^[A-Za-z]$/.test(t))) {
            throw new Error(`Row ${ri} must contain only English letters (A-Z, a-z).`);
        }
        return tokens;
    });
    const cols = board[0].length;
    if (board.some((r) => r.length !== cols)) {
        throw new Error("All rows in board must have the same length.");
    }
    if (board.length > 6 || cols > 6) {
        throw new Error("Please keep board dimensions at most 6 x 6 for clear visualization.");
    }
    return board;
}

function makeBoardView(board, origBoard, states) {
    return {
        type: "grid",
        label: "board (visited marked '-')",
        colHeaders: board[0].map((_, c) => `c${c}`),
        rowHeaders: board.map((_, r) => `r${r}`),
        rows: board.map((row, r) => row.map((ch, c) => (ch === "-" ? `- (${origBoard[r][c]})` : ch))),
        states,
    };
}

function makeWordView(word, index, done = false) {
    return {
        type: "array",
        label: "word",
        items: word.split("").map((ch, i) => ({
            value: ch,
            state: done ? "found" : i < index ? "found" : i === index ? "active" : "default",
        })),
        pointers: !done && index >= 0 && index < word.length ? [{ index, name: "index", position: "top" }] : [],
    };
}

export default {
    id: 79,
    title: "79. Word Search — Backtracking DFS",
    subtitle:
        "Starts `dfs` from cells matching `word[0]`, marks visited cells with `'-'`, explores 4 neighbors, and restores on backtrack.",
    presets: [
        { name: "Found: ABCCED", input: { board: "ABCE; SFCS; ADEE", word: "ABCCED" } },
        { name: "Found: SEE", input: { board: "ABCE; SFCS; ADEE", word: "SEE" } },
        { name: "Not Found: ABCB", input: { board: "ABCE; SFCS; ADEE", word: "ABCB" } },
        { name: "Single Cell Match", input: { board: "A", word: "A" } },
    ],
    fields: [
        {
            key: "board",
            label: "board (rows separated by ';')",
            type: "text",
            placeholder: "ABCE; SFCS; ADEE",
        },
        {
            key: "word",
            label: "word",
            type: "text",
            placeholder: "ABCCED",
        },
    ],
    code: [
        "bool dfs(vector<vector<char>>& board, string &word, int row, int col, int index) {",
        "    if (row < 0 || col < 0 || row >= board.size() || col >= board[0].size() ||",
        "        board[row][col] != word[index])",
        "        return false;",
        "    if (index == word.size() - 1) return true;",
        "    ++index;",
        "    board[row][col] = '-';",
        "    bool found = dfs(board, word, row + 1, col, index) ||",
        "                 dfs(board, word, row - 1, col, index) ||",
        "                 dfs(board, word, row, col + 1, index) ||",
        "                 dfs(board, word, row, col - 1, index);",
        "    board[row][col] = word[index - 1];",
        "    return found;",
        "}",
        "bool exist(vector<vector<char>>& board, string word) {",
        "    int m = board.size(), n = board[0].size();",
        "    for (int i = 0; i < m; ++i)",
        "        for (int j = 0; j < n; ++j)",
        "            if (board[i][j] == word[0] && dfs(board, word, i, j, 0))",
        "                return true;",
        "    return false;",
        "}",
    ],
    trace(input) {
        const origBoard = parseBoard(input?.board);
        const word = String(input?.word ?? "").trim();
        if (word.length === 0) {
            throw new Error("word must be a non-empty string.");
        }
        if (!/^[A-Za-z]+$/.test(word)) {
            throw new Error("word must contain only English letters (A-Z, a-z).");
        }
        if (word.length > 16) {
            throw new Error("Please keep word length at most 16 characters for clear visualization.");
        }

        const board = origBoard.map((r) => [...r]);
        const m = board.length;
        const n = board[0].length;
        const steps = [];
        let truncated = false;
        let path = [];

        const pushStep = (buildStep) => {
            if (steps.length < MAX_TRACE_STEPS - 1) steps.push(buildStep());
            else truncated = true;
        };

        const makeStates = (activeCell = null, mode = "active", winningPath = null) => {
            const winSet = winningPath ? new Set(winningPath.map(([r, c]) => `${r},${c}`)) : null;
            return board.map((row, r) =>
                row.map((ch, c) => {
                    if (winSet && winSet.has(`${r},${c}`)) return "found";
                    if (activeCell && r === activeCell[0] && c === activeCell[1]) return mode;
                    if (ch === "-") return "highlight";
                    return "default";
                })
            );
        };

        pushStep(() => ({
            title: `Scan \`board\` for Starting Letter '${word[0]}'`,
            note: "Launch `dfs(board, word, i, j, 0)` from every cell matching `word[0]`.",
            activeLine: 18,
            vars: { m, n, word, startChar: word[0] },
            views: [
                {
                    type: "kv",
                    label: "Search State",
                    items: [
                        { label: "Phase", value: "Scan" },
                        { label: "word", value: word },
                        { label: "Grid", value: `${m} × ${n}` },
                    ],
                },
                makeWordView(word, 0),
                makeBoardView(board, origBoard, makeStates()),
            ],
        }));

        let winningPath = null;

        function dfs(row, col, index) {
            if (row < 0 || col < 0 || row >= m || col >= n || board[row][col] !== word[index]) {
                return false;
            }

            path.push([row, col]);

            if (index === word.length - 1) {
                winningPath = path.map((p) => [...p]);
                pushStep(() => ({
                    title: `Matched Final Letter '${word[index]}' at \`(${row}, ${col})\``,
                    note: "Completed `" + word + "` along path " + winningPath.map(([r, c]) => `(${r},${c})`).join(" → ") + ".",
                    activeLine: 4,
                    vars: { row, col, index, result: true },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Phase", value: "Found" },
                                { label: "Cell", value: `(${row}, ${col})` },
                                { label: "index", value: `${index} / ${word.length - 1}`, accent: true },
                            ],
                        },
                        makeWordView(word, index, true),
                        makeBoardView(board, origBoard, makeStates([row, col], "found", winningPath)),
                    ],
                }));
                path.pop();
                return true;
            }

            const nextIndex = index + 1;
            board[row][col] = "-";
            pushStep(() => ({
                title: `Match '${word[index]}' at \`(${row}, ${col})\` — Mark \`'-'\``,
                note: "Explore down, up, right, and left looking for `word[" + nextIndex + "] = '" + word[nextIndex] + "'`.",
                activeLine: 6,
                vars: { row, col, index: nextIndex, nextChar: word[nextIndex] },
                views: [
                    {
                        type: "kv",
                        label: "Search State",
                        items: [
                            { label: "Phase", value: "Expand" },
                            { label: "Cell", value: `(${row}, ${col})` },
                            { label: "Next char", value: `'${word[nextIndex]}'`, accent: true },
                        ],
                    },
                    makeWordView(word, nextIndex),
                    makeBoardView(board, origBoard, makeStates([row, col], "active")),
                ],
            }));

            const found =
                dfs(row + 1, col, nextIndex) ||
                dfs(row - 1, col, nextIndex) ||
                dfs(row, col + 1, nextIndex) ||
                dfs(row, col - 1, nextIndex);

            board[row][col] = word[nextIndex - 1];
            path.pop();

            if (!found) {
                pushStep(() => ({
                    title: `Backtrack from \`(${row}, ${col})\` — Restore '${word[index]}'`,
                    note: "None of the four neighbors matched the remainder of `word`; restore cell so other paths may reuse it.",
                    activeLine: 11,
                    vars: { row, col, index, restored: word[index] },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Phase", value: "Backtrack" },
                                { label: "Restored", value: `(${row}, ${col}) = '${word[index]}'` },
                                { label: "index", value: index },
                            ],
                        },
                        makeWordView(word, index),
                        makeBoardView(board, origBoard, makeStates([row, col], "removed")),
                    ],
                }));
            }

            return found;
        }

        let exists = false;
        for (let i = 0; i < m && !exists; i += 1) {
            for (let j = 0; j < n && !exists; j += 1) {
                if (board[i][j] === word[0] && dfs(i, j, 0)) {
                    exists = true;
                }
            }
        }

        const noteSuffix = truncated ? " (Intermediate steps capped for playback; search ran to completion.)" : "";
        steps.push({
            title: exists ? `Return \`true\` — Found "${word}"` : `Return \`false\` — "${word}" Not Found`,
            note: (exists
                ? "Path: " + winningPath.map(([r, c]) => `(${r},${c})`).join(" → ") + "."
                : "Checked every starting cell matching `'" + word[0] + "'` with no complete match.") + noteSuffix,
            activeLine: exists ? 19 : 20,
            vars: { word, result: exists },
            views: [
                {
                    type: "kv",
                    label: "Result",
                    items: [
                        { label: "Phase", value: "Solved" },
                        { label: "word", value: word },
                        { label: "Result", value: String(exists), accent: true },
                    ],
                },
                makeWordView(word, exists ? word.length : 0, exists),
                makeBoardView(origBoard, origBoard, makeStates(null, "default", winningPath)),
            ],
        });

        return steps;
    },
};
