/**
 * Interactive step visualization for LeetCode #263: Ugly Number.
 * Grounded strictly in `0/263. Ugly Number.md`:
 *   if (n == 0) return false;
 *   while (n % 5 == 0) n /= 5;
 *   while (n % 3 == 0) n /= 3;
 *   while (n % 2 == 0) n /= 2;
 *   return n == 1;
 */

function makeViews({ history, activeDivisor, remaining, counts, result, checkText }) {
    const views = [
        {
            type: "kv",
            label: "Current State",
            items: [
                { label: "n", value: String(remaining), accent: true },
                { label: "active divisor", value: activeDivisor === null ? "—" : String(activeDivisor) },
                { label: "check", value: checkText },
                { label: "return", value: result === null ? "pending" : String(result), accent: result !== null },
            ],
        },
        {
            type: "array",
            label: "Reduction Trail (values of n)",
            items: history.map((entry, idx) => {
                const isLast = idx === history.length - 1;
                let state = "default";
                if (isLast && result === true) state = "found";
                else if (isLast && result === false) state = "removed";
                else if (isLast) state = "active";
                else state = "muted";
                return {
                    value: entry.tag ? `${entry.val} (${entry.tag})` : String(entry.val),
                    state,
                };
            }),
            pointers: [{ name: "n", index: history.length - 1, color: "brass" }],
        },
        {
            type: "map",
            label: "Stripped Prime Factor Counts",
            entries: [
                {
                    key: "÷ 5",
                    value: `${counts[5]}×`,
                    state: activeDivisor === 5 ? "active" : counts[5] > 0 ? "found" : "default",
                },
                {
                    key: "÷ 3",
                    value: `${counts[3]}×`,
                    state: activeDivisor === 3 ? "active" : counts[3] > 0 ? "found" : "default",
                },
                {
                    key: "÷ 2",
                    value: `${counts[2]}×`,
                    state: activeDivisor === 2 ? "active" : counts[2] > 0 ? "found" : "default",
                },
            ],
        },
    ];
    return views;
}

export default {
    id: 263,
    title: "263. Ugly Number",
    subtitle: "Repeatedly divides out factors of `5`, `3`, and `2`, then checks whether the remaining value equals `1`.",
    presets: [
        { name: "Example 1 (n = 6, true)", input: { n: 6 } },
        { name: "Example 2 (n = 1, true)", input: { n: 1 } },
        { name: "Example 3 (n = 14, false)", input: { n: 14 } },
        { name: "Zero Edge (n = 0, false)", input: { n: 0 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (integer, -1000000..1000000)",
            type: "number",
            min: -1000000,
            max: 1000000,
            placeholder: "6",
        },
    ],
    randomInput() {
        const roll = Math.random();
        if (roll < 0.12) return { n: 0 };
        if (roll < 0.25) return { n: -(1 + Math.floor(Math.random() * 60)) };
        if (roll < 0.65) {
            const p5 = Math.floor(Math.random() * 3);
            const p3 = Math.floor(Math.random() * 4);
            const p2 = Math.floor(Math.random() * 5);
            return { n: (5 ** p5) * (3 ** p3) * (2 ** p2) };
        }
        return { n: 2 + Math.floor(Math.random() * 200) };
    },
    code: [
        "bool isUgly(int n) {",
        "    if (n == 0)",
        "        return false;",
        "",
        "    while (n % 5 == 0)",
        "        n /= 5;",
        "",
        "    while (n % 3 == 0)",
        "        n /= 3;",
        "",
        "    while (n % 2 == 0)",
        "        n /= 2;",
        "",
        "    return n == 1;",
        "}",
    ],
    trace(input) {
        const rawN = input?.n;
        if (!Number.isInteger(rawN) || rawN < -1000000 || rawN > 1000000) {
            throw new Error("n must be an integer between -1000000 and 1000000.");
        }

        let n = rawN;
        const steps = [];
        const history = [{ val: n, tag: "start" }];
        const counts = { 5: 0, 3: 0, 2: 0 };

        steps.push({
            title: `Start with n = ${n}`,
            note: "Guard against `n == 0`, then strip all factors of `5`, `3`, and `2` in that order.",
            vars: { n, result: "pending" },
            views: makeViews({
                history: [...history],
                activeDivisor: null,
                remaining: n,
                counts: { ...counts },
                result: null,
                checkText: `n == 0 ? ${n === 0}`,
            }),
        });

        if (n === 0) {
            steps.push({
                title: "n == 0 -> return false",
                note: "Zero is divisible by every prime factor, so return `false` immediately to avoid an infinite loop.",
                vars: { n: 0, result: false },
                views: makeViews({
                    history: [...history],
                    activeDivisor: null,
                    remaining: 0,
                    counts: { ...counts },
                    result: false,
                    checkText: "0 == 0 (true)",
                }),
            });
            Object.assign(steps[steps.length - 1], { result: false, computationComplete: true });
            return steps;
        }

        for (const divisor of [5, 3, 2]) {
            let divided = false;
            while (n % divisor === 0) {
                const prev = n;
                n = Math.trunc(n / divisor);
                counts[divisor] += 1;
                divided = true;
                history.push({ val: n, tag: `÷${divisor}` });
                steps.push({
                    title: `${prev} % ${divisor} == 0 -> n = ${n}`,
                    note: `Divided out a factor of \`${divisor}\`: \`${prev} / ${divisor} = ${n}\`.`,
                    vars: { divisor, prev, n, factorCount: counts[divisor] },
                    views: makeViews({
                        history: [...history],
                        activeDivisor: divisor,
                        remaining: n,
                        counts: { ...counts },
                        result: null,
                        checkText: `${prev} % ${divisor} == 0`,
                    }),
                });
            }

            const rem = n % divisor;
            steps.push({
                title: `Stop dividing by ${divisor} (n = ${n})`,
                note: divided
                    ? `Removed ${counts[divisor]} factor${counts[divisor] === 1 ? "" : "s"} of \`${divisor}\`. Now \`${n} % ${divisor} = ${rem} != 0\`.`
                    : `\`${n} % ${divisor} = ${rem} != 0\`, so no factor of \`${divisor}\` is removed.`,
                vars: { divisor, n, remainder: rem },
                views: makeViews({
                    history: [...history],
                    activeDivisor: divisor,
                    remaining: n,
                    counts: { ...counts },
                    result: null,
                    checkText: `${n} % ${divisor} = ${rem}`,
                }),
            });
        }

        const isUgly = n === 1;
        steps.push({
            title: `Return n == 1 -> ${isUgly}`,
            note: isUgly
                ? `All prime factors of \`${rawN}\` were limited to 2, 3, and 5, leaving \`n = 1\`.`
                : rawN < 0
                    ? `Negative input kept its sign and stopped at \`${n} != 1\`, so return \`false\`.`
                    : `Leftover factor \`${n} != 1\` contains a prime outside {2, 3, 5}, so return \`false\`.`,
            vars: { initialN: rawN, n, result: isUgly },
            views: makeViews({
                history: [...history],
                activeDivisor: null,
                remaining: n,
                counts: { ...counts },
                result: isUgly,
                checkText: `${n} == 1 (${isUgly})`,
            }),
        });

        Object.assign(steps[steps.length - 1], { result: isUgly, computationComplete: true });
        return steps;
    },
};
