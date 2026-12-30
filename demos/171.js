/**
 * Interactive step-by-step visualization for LeetCode #171: Excel Sheet Column Number.
 * Grounded strictly in `0/171. Excel Sheet Column Number.md`:
 *   int columnNumber = 0;
 *   int digitOffset = 0;
 *   for (int i = 0; i < columnTitle.size(); ++i) {
 *       digitOffset = columnTitle[i] - 'A';
 *       columnNumber *= 26;
 *       columnNumber += digitOffset + 1;
 *   }
 *   return columnNumber;
 */

function makeViews(chars, activeIdx, done, kvItems, termEntries) {
    return [
        {
            type: "array",
            label: "columnTitle characters",
            items: chars.map((ch, idx) => ({
                value: `'${ch}'`,
                state:
                    done
                        ? "found"
                        : idx === activeIdx
                          ? "active"
                          : idx < activeIdx
                            ? "muted"
                            : "default",
            })),
            pointers:
                activeIdx !== null && !done
                    ? [{ index: activeIdx, name: `i = ${activeIdx}`, color: "var(--accent)" }]
                    : [],
        },
        {
            type: "kv",
            label: "Accumulator State",
            items: kvItems,
        },
        {
            type: "map",
            label: "Step History (character -> columnNumber)",
            emptyText: "No characters processed yet",
            entries: termEntries,
        },
    ];
}

export default {
    id: 171,
    title: "171. Excel Sheet Column Number",
    subtitle:
        "Reads `columnTitle` left-to-right using Horner's rule in bijective base-26: `columnNumber = columnNumber * 26 + (ch - 'A' + 1)`.",
    presets: [
        { name: "ZY -> 701", input: { columnTitle: "ZY" } },
        { name: "AB -> 28", input: { columnTitle: "AB" } },
        { name: "A -> 1", input: { columnTitle: "A" } },
        { name: "FXSHRXW -> INT_MAX", input: { columnTitle: "FXSHRXW" } },
    ],
    fields: [
        {
            key: "columnTitle",
            label: "columnTitle (uppercase letters A-Z)",
            type: "text",
            placeholder: "ZY",
        },
    ],
    code: [
        "int columnNumber = 0;",
        "int digitOffset = 0;",
        "",
        "for (int i = 0; i < columnTitle.size(); ++i) {",
        "    digitOffset = columnTitle[i] - 'A';",
        "    columnNumber *= 26;",
        "    columnNumber += digitOffset + 1;",
        "}",
        "",
        "return columnNumber;",
    ],
    randomInput() {
        const len = 1 + Math.floor(Math.random() * 5);
        let title = "";
        for (let i = 0; i < len; i += 1) {
            title += String.fromCharCode(65 + Math.floor(Math.random() * 26));
        }
        return { columnTitle: title };
    },
    trace(input) {
        const raw = String(input?.columnTitle ?? "").trim().toUpperCase();
        if (!/^[A-Z]{1,7}$/.test(raw)) {
            throw new Error("columnTitle must contain 1 to 7 uppercase letters (A-Z).");
        }
        let checkVal = 0;
        for (let i = 0; i < raw.length; i += 1) {
            checkVal = checkVal * 26 + (raw.charCodeAt(i) - 65 + 1);
        }
        if (checkVal > 2147483647) {
            throw new Error("columnTitle exceeds 32-bit signed integer maximum (FXSHRXW = 2147483647).");
        }

        const chars = raw.split("");
        const steps = [];
        const history = [];
        let columnNumber = 0;

        steps.push({
            title: "Initialize columnNumber = 0, digitOffset = 0",
            note: `Process \`"${raw}"\` left to right in bijective base-26 (\`'A' = 1\` ... \`'Z' = 26\`).`,
            vars: { columnNumber: 0, digitOffset: 0, length: chars.length },
            views: makeViews(
                chars,
                null,
                false,
                [
                    { label: "columnNumber", value: 0, accent: true },
                    { label: "digitOffset", value: 0 },
                    { label: "columnNumber * 26", value: "-" },
                    { label: "digitOffset + 1", value: "-" },
                ],
                []
            ),
        });

        for (let i = 0; i < chars.length; i += 1) {
            const ch = chars[i];
            const digitOffset = ch.charCodeAt(0) - 65;
            const shifted = columnNumber * 26;
            const digitVal = digitOffset + 1;
            const nextVal = shifted + digitVal;
            columnNumber = nextVal;

            history.push({
                key: `'${ch}' (+${digitVal})`,
                value: `${shifted} + ${digitVal} = ${columnNumber}`,
                state: "active",
            });

            steps.push({
                title: `i = ${i}: '${ch}' -> ${shifted} + ${digitVal} = ${columnNumber}`,
                note: `\`digitOffset = '${ch}' - 'A' = ${digitOffset}\`, then \`columnNumber = ${shifted} + (${digitOffset} + 1) = ${columnNumber}\`.`,
                vars: { i, ch: `'${ch}'`, digitOffset, shifted, columnNumber },
                views: makeViews(
                    chars,
                    i,
                    false,
                    [
                        { label: "i / char", value: `${i} ('${ch}')` },
                        { label: "digitOffset", value: digitOffset },
                        { label: "columnNumber * 26", value: shifted },
                        { label: "digitOffset + 1", value: digitVal },
                        { label: "columnNumber", value: columnNumber, accent: true },
                    ],
                    history.map((e, idx) => ({ ...e, state: idx === history.length - 1 ? "active" : "default" }))
                ),
            });
        }

        steps.push({
            title: `Complete: return ${columnNumber}`,
            note: `Excel column \`"${raw}"\` maps to column number \`${columnNumber}\`.`,
            vars: { columnTitle: `"${raw}"`, columnNumber },
            views: makeViews(
                chars,
                null,
                true,
                [
                    { label: "columnTitle", value: `"${raw}"` },
                    { label: "length", value: chars.length },
                    { label: "returned columnNumber", value: columnNumber, accent: true },
                ],
                history.map((e) => ({ ...e, state: "found" }))
            ),
        });

        Object.assign(steps.at(-1), { result: columnNumber, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
