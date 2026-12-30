/**
 * Interactive universal obsidian atelier views for LeetCode #258: Add Digits.
 * Grounded strictly in `0/258. Add Digits.md`:
 *   Approach 1 (Recursive): sum digits into digitSum; return digitSum < 10 ? digitSum : addDigits(digitSum).
 *   Approach 2 (Iterative): while (num >= 10), sum digits into digitSum, assign num = digitSum; return num.
 */

function validateInput(input) {
    const raw = input?.num;
    if (!Number.isInteger(raw) || raw < 0 || raw > 2147483647) {
        throw new Error("num must be a non-negative 32-bit integer (0..2147483647).");
    }
    return raw;
}

function digitCells(num, highlightLast = false, done = false) {
    const str = String(num);
    return [...str].map((ch, idx) => ({
        value: ch,
        state: done ? "found" : highlightLast && idx === str.length - 1 ? "active" : "default",
    }));
}

function buildViews(num, digitSum, round, extraLabel, extraVal, options = {}) {
    const { extracted = [], done = false, highlightLast = false } = options;
    const views = [
        {
            type: "kv",
            label: "Variables",
            items: [
                { label: "round", value: String(round) },
                { label: "num", value: String(num), accent: !done },
                { label: "digitSum", value: String(digitSum), accent: done },
                { label: extraLabel, value: String(extraVal) },
            ],
        },
        {
            type: "array",
            label: "Digits of num",
            items: digitCells(num, highlightLast, done),
            pointers: highlightLast && String(num).length > 0 ? [{ index: String(num).length - 1, name: "% 10", color: "accent" }] : [],
        },
    ];
    if (extracted.length > 0) {
        views.push({
            type: "array",
            label: `Extracted digits summing to ${digitSum}`,
            items: extracted.map((d) => ({ value: String(d), state: "highlight" })),
        });
    }
    return views;
}

function traceRecursive(input) {
    const startNum = validateInput(input);
    const steps = [];

    function recurse(num, depth) {
        let cur = num;
        let digitSum = 0;
        const extracted = [];

        steps.push({
            title: `Call addDigits(${num}) (depth ${depth})`,
            note: `Initialize \`digitSum = 0\` and extract base-10 digits of \`${num}\`.`,
            vars: { depth, num, digitSum },
            views: buildViews(cur, digitSum, depth, "condition", "digitSum < 10 ?"),
        });

        while (cur > 0) {
            const digit = cur % 10;
            digitSum += digit;
            extracted.push(digit);
            const nextCur = Math.floor(cur / 10);

            steps.push({
                title: `Extract ${digit}: digitSum = ${digitSum}`,
                note: `\`${cur} % 10 = ${digit}\`, \`digitSum += ${digit}\` -> \`${digitSum}\`, \`num = ${cur} / 10 = ${nextCur}\`.`,
                vars: { depth, digit, num: nextCur, digitSum },
                views: buildViews(cur, digitSum, depth, "extracted", `${digit} (next: ${nextCur})`, {
                    extracted: [...extracted],
                    highlightLast: true,
                }),
            });
            cur = nextCur;
        }

        if (digitSum < 10) {
            steps.push({
                title: `Base case: return ${digitSum}`,
                note: `\`digitSum = ${digitSum} < 10\`, so recursion stops and returns \`${digitSum}\`.`,
                vars: { depth, digitSum, return: digitSum },
                views: buildViews(digitSum, digitSum, depth, "result", `${digitSum} (< 10)`, {
                    extracted: [...extracted],
                    done: true,
                }),
            });
            return digitSum;
        }

        steps.push({
            title: `Recurse: addDigits(${digitSum})`,
            note: `\`digitSum = ${digitSum} >= 10\`, so call \`addDigits(${digitSum})\`.`,
            vars: { depth, digitSum, nextCall: digitSum },
            views: buildViews(digitSum, digitSum, depth, "condition", `${digitSum} >= 10`, {
                extracted: [...extracted],
            }),
        });
        return recurse(digitSum, depth + 1);
    }

    const result = recurse(startNum, 0);
    Object.assign(steps.at(-1), { result, computationComplete: true });
    return steps;
}

function traceIterative(input) {
    let num = validateInput(input);
    let digitSum = 0;
    let round = 0;
    const steps = [];

    steps.push({
        title: `Start with num = ${num}`,
        note: `Loop while \`num >= 10\`, summing digits each round.`,
        vars: { round, num, digitSum },
        views: buildViews(num, digitSum, round, "loop", num >= 10 ? "num >= 10 (enter)" : "num < 10 (skip)"),
    });

    while (num >= 10) {
        round += 1;
        digitSum = 0;
        const extracted = [];

        steps.push({
            title: `Round ${round}: reset digitSum = 0`,
            note: `\`num = ${num} >= 10\`, so extract all digits into \`digitSum\`.`,
            vars: { round, num, digitSum },
            views: buildViews(num, digitSum, round, "loop", "inner while (num)"),
        });

        while (num > 0) {
            const digit = num % 10;
            digitSum += digit;
            extracted.push(digit);
            const nextNum = Math.floor(num / 10);

            steps.push({
                title: `Extract ${digit}: digitSum = ${digitSum}`,
                note: `\`${num} % 10 = ${digit}\`, \`digitSum += ${digit}\` -> \`${digitSum}\`, \`num = ${nextNum}\`.`,
                vars: { round, digit, num: nextNum, digitSum },
                views: buildViews(num, digitSum, round, "extracted", `${digit} (next: ${nextNum})`, {
                    extracted: [...extracted],
                    highlightLast: true,
                }),
            });
            num = nextNum;
        }

        num = digitSum;
        steps.push({
            title: `Assign num = ${num}`,
            note: `Finished round ${round}; check \`num >= 10\` (${num >= 10 ? "continue" : "exit loop"}).`,
            vars: { round, num, digitSum },
            views: buildViews(num, digitSum, round, "loop", num >= 10 ? `${num} >= 10` : `${num} < 10`, {
                extracted: [...extracted],
            }),
        });
    }

    steps.push({
        title: `Complete: return ${num}`,
        note: `Single digit reached after ${round} round${round === 1 ? "" : "s"}.`,
        vars: { round, num, return: num },
        views: buildViews(num, num, round, "result", `${num} (< 10)`, { done: true }),
    });

    Object.assign(steps.at(-1), { result: num, computationComplete: true });
    return steps;
}

export default {
    id: 258,
    title: "258. Add Digits",
    subtitle: "Repeatedly sums the base-10 digits of `num` until a single digit remains (recursive and iterative).",
    presets: [
        { name: "Example 1", input: { num: 38 } },
        { name: "Three Rounds", input: { num: 9999 } },
        { name: "Already Single", input: { num: 7 } },
        { name: "Zero", input: { num: 0 } },
    ],
    fields: [
        {
            key: "num",
            label: "num (non-negative 32-bit integer)",
            type: "number",
            min: 0,
            max: 2147483647,
            placeholder: "38",
        },
    ],
    randomInput() {
        const tiers = [99, 9999, 999999];
        const max = tiers[Math.floor(Math.random() * tiers.length)];
        return { num: Math.floor(Math.random() * max) };
    },
    approaches: [
        {
            name: "Approach 1: Recursive",
            subtitle: "Sums digits once into `digitSum` and recurses if `digitSum >= 10`.",
            code: [
                "int addDigits(int num) {",
                "    int digitSum = 0;",
                "",
                "    while (num) {",
                "        digitSum += num % 10;",
                "        num /= 10;",
                "    }",
                "",
                "    return digitSum < 10 ? digitSum : addDigits(digitSum);",
                "}",
            ],
            trace: traceRecursive,
        },
        {
            name: "Approach 2: Iterative",
            subtitle: "Loops while `num >= 10`, replacing `num` with `digitSum` in constant extra space.",
            code: [
                "int addDigits(int num) {",
                "    int digitSum = 0;",
                "",
                "    while (num >= 10) {",
                "        digitSum = 0;",
                "",
                "        while (num) {",
                "            digitSum += num % 10;",
                "            num /= 10;",
                "        }",
                "",
                "        num = digitSum;",
                "    }",
                "",
                "    return num;",
                "}",
            ],
            trace: traceIterative,
        },
    ],
};
