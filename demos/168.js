/**
 * Interactive step-by-step visualization for LeetCode #168: Excel Sheet Column Title.
 * Grounded strictly in `0/168. Excel Sheet Column Title.md`:
 *   return columnNumber == 0
 *       ? ""
 *       : convertToTitle((columnNumber - 1) / 26)
 *           + static_cast<char>((columnNumber - 1) % 26 + 'A');
 */

function makeViews(frames, builtChars, kvItems) {
    return [
        {
            type: "kv",
            label: "Current Frame Math",
            items: kvItems,
        },
        {
            type: "queue",
            label: "Recursion Call Stack",
            frontLabel: "Top Call",
            backLabel: "Deepest",
            emptyText: "Stack empty",
            items: frames.map((f) => ({
                value: `convertToTitle(${f.n})`,
                tag: f.tag,
                state: f.state,
            })),
        },
        {
            type: "array",
            label: "Assembled Column Title",
            items:
                builtChars.length === 0
                    ? [{ value: '""', state: "muted" }]
                    : builtChars.map((ch, idx) => ({
                          value: ch,
                          state: idx === builtChars.length - 1 ? "found" : "active",
                      })),
        },
    ];
}

export default {
    id: 168,
    title: "168. Excel Sheet Column Title",
    subtitle:
        "Recursively converts `columnNumber` to bijective base-26 (`A..Z`) by shifting `columnNumber - 1` before dividing and taking `% 26`.",
    presets: [
        { name: "701 -> ZY", input: { columnNumber: 701 } },
        { name: "28 -> AB", input: { columnNumber: 28 } },
        { name: "1 -> A", input: { columnNumber: 1 } },
        { name: "INT_MAX -> FXSHRXW", input: { columnNumber: 2147483647 } },
    ],
    fields: [
        {
            key: "columnNumber",
            label: "columnNumber (positive integer)",
            type: "number",
            min: 1,
            max: 2147483647,
            placeholder: "701",
        },
    ],
    code: [
        "string convertToTitle(int columnNumber) {",
        "    return columnNumber == 0",
        '        ? ""',
        "        : convertToTitle((columnNumber - 1) / 26)",
        "            + static_cast<char>((columnNumber - 1) % 26 + 'A');",
        "}",
    ],
    randomInput() {
        const useLarge = Math.random() < 0.35;
        const maxVal = useLarge ? 500000 : 1200;
        return { columnNumber: 1 + Math.floor(Math.random() * maxVal) };
    },
    trace(input) {
        const columnNumber = input?.columnNumber;
        if (!Number.isInteger(columnNumber) || columnNumber < 1 || columnNumber > 2147483647) {
            throw new Error("columnNumber must be an integer between 1 and 2147483647.");
        }

        const steps = [];
        const stack = [];
        const built = [];

        // Wind down: push recursive frames
        let cur = columnNumber;
        while (true) {
            if (cur === 0) {
                stack.push({ n: 0, zeroBased: null, q: null, rem: null, ch: null, tag: 'base -> ""', state: "highlight" });
                steps.push({
                    title: 'Base case: convertToTitle(0) -> ""',
                    note: 'Reached `columnNumber == 0`. Begin unwinding and appending each saved letter.',
                    vars: { columnNumber: 0, depth: stack.length - 1, result: '""' },
                    views: makeViews(
                        stack.map((f, i) => ({ ...f, state: i === stack.length - 1 ? "found" : "muted" })),
                        [],
                        [
                            { label: "columnNumber", value: 0, accent: true },
                            { label: "columnNumber - 1", value: "base" },
                            { label: "quotient", value: "-" },
                            { label: "remainder", value: "-" },
                            { label: "returned", value: '""', accent: true },
                        ]
                    ),
                });
                break;
            }

            const zeroBased = cur - 1;
            const q = Math.floor(zeroBased / 26);
            const rem = zeroBased % 26;
            const ch = String.fromCharCode(65 + rem);
            stack.push({ n: cur, zeroBased, q, rem, ch, tag: `append '${ch}'`, state: "active" });

            steps.push({
                title: `Call convertToTitle(${cur}): save '${ch}', recurse on ${q}`,
                note: `Shifting \`${cur} - 1 = ${zeroBased}\` yields quotient \`${q}\` and remainder \`${rem}\` -> \`'${ch}'\`.`,
                vars: { columnNumber: cur, shifted: zeroBased, quotient: q, rem, letter: `'${ch}'` },
                views: makeViews(
                    stack.map((f, i) => ({ ...f, state: i === stack.length - 1 ? "active" : "default" })),
                    [],
                    [
                        { label: "columnNumber", value: cur, accent: true },
                        { label: "columnNumber - 1", value: zeroBased },
                        { label: "quotient (/ 26)", value: q },
                        { label: "remainder (% 26)", value: rem },
                        { label: "letter", value: `'${ch}'`, accent: true },
                    ]
                ),
            });
            cur = q;
        }

        // Unwind: pop base case first
        stack.pop();
        while (stack.length > 0) {
            const frame = stack.pop();
            built.push(frame.ch);
            const partial = built.join("");
            const isFinal = stack.length === 0;
            steps.push({
                title: isFinal
                    ? `Complete: return "${partial}"`
                    : `Unwind (${frame.n}): append '${frame.ch}' -> "${partial}"`,
                note: `Concatenate prefix with \`static_cast<char>(${frame.rem} + 'A') = '${frame.ch}'\`.`,
                vars: { columnNumber: frame.n, letter: `'${frame.ch}'`, title: `"${partial}"` },
                views: makeViews(
                    stack.map((f) => ({ ...f, state: "muted" })),
                    [...built],
                    [
                        { label: "columnNumber", value: frame.n },
                        { label: "columnNumber - 1", value: frame.zeroBased },
                        { label: "remainder", value: frame.rem },
                        { label: "appended", value: `'${frame.ch}'`, accent: true },
                        { label: "title so far", value: `"${partial}"`, accent: true },
                    ]
                ),
            });
        }

        Object.assign(steps.at(-1), { result: built.join(""), computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
