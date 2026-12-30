/**
 * Interactive visualization for LeetCode #292: Nim Game.
 * Grounded strictly in `0/292. Nim Game.md`:
 *   - return n % 4;
 */

function randInt(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
}

function buildResidueStrip(n, highlightTarget) {
    const start = n <= 16 ? 1 : Math.max(1, n - 7);
    const end = n <= 16 ? Math.max(8, n) : n;
    const items = [];
    const pointers = [];

    for (let k = start; k <= end; k += 1) {
        const isLosing = k % 4 === 0;
        const isTarget = k === n;
        let state = isLosing ? "removed" : "found";
        if (highlightTarget && isTarget) {
            state = isLosing ? "removed" : "active";
        }
        items.push({ value: `${k}:${isLosing ? "L" : "W"}`, state });
        if (isTarget) {
            pointers.push({
                index: k - start,
                name: "n",
                color: isLosing ? "var(--hard)" : "var(--easy)",
                position: "top",
            });
        }
    }
    return {
        items,
        pointers,
        label: n <= 16 ? "Position States (1..max(8, n))" : `Position States Window (${start}..${end})`,
    };
}

function buildMovePairGrid(n, rem) {
    if (rem === 0) {
        return {
            type: "grid",
            label: "Optimal Response When You Start at a Multiple of 4",
            colHeaders: ["You take", "Friend takes", "Round total", "Remaining"],
            rows: [
                ["1", "3", "4", `${n - 4}`],
                ["2", "2", "4", `${n - 4}`],
                ["3", "1", "4", `${n - 4}`],
            ],
            states: [
                ["removed", "found", "highlight", "removed"],
                ["removed", "found", "highlight", "removed"],
                ["removed", "found", "highlight", "removed"],
            ],
        };
    }

    const left = n - rem;
    return {
        type: "grid",
        label: "Your Winning Mirror Strategy After First Move",
        colHeaders: ["Friend takes", "You take", "Round total", "Effect"],
        rows: [
            ["1", "3", "4", "stays mod 4 = 0"],
            ["2", "2", "4", "stays mod 4 = 0"],
            ["3", "1", "4", "stays mod 4 = 0"],
        ],
        states: [
            ["default", "found", "active", "found"],
            ["default", "found", "active", "found"],
            ["default", "found", "active", "found"],
        ],
    };
}

export default {
    id: 292,
    title: "292. Nim Game",
    subtitle:
        "By induction on small heaps, multiples of `4` are losing states (`L`) and all other counts are winning states (`W`), so the answer is `bool(n % 4)`.",
    presets: [
        { name: "Losing (n = 4)", input: { n: 4 } },
        { name: "Winning (n = 5)", input: { n: 5 } },
        { name: "Winning (n = 7)", input: { n: 7 } },
        { name: "Large Losing (n = 100)", input: { n: 100 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (number of stones, 1..2147483647)",
            type: "number",
            min: 1,
            max: 2147483647,
            placeholder: "4",
        },
    ],
    code: [
        "bool canWinNim(int n) {",
        "    return n % 4;",
        "}",
    ],
    randomInput() {
        if (Math.random() < 0.32) {
            return { n: randInt(1, 12) * 4 };
        }
        let n = randInt(1, 40);
        if (n % 4 === 0) n += 1;
        return { n };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 2147483647) {
            throw new Error("n must be an integer between 1 and 2147483647.");
        }

        const rem = n % 4;
        const canWin = rem !== 0;
        const strip = buildResidueStrip(n, true);
        const rounds = Math.floor(n / 4);

        return [
            {
                title: `Compute n % 4 for n = ${n}`,
                note: `Divide \`${n}\` by \`4\`: \`${n} = 4 * ${rounds} + ${rem}\`. The remainder determines whether you can force a multiple of \`4\` on your opponent.`,
                vars: { n, "n % 4": rem },
                views: [
                    {
                        type: "kv",
                        label: "Modular Decomposition",
                        items: [
                            { label: "n (stones)", value: `${n}`, accent: true },
                            { label: "full groups of 4", value: `${rounds}` },
                            { label: "n % 4", value: `${rem}`, accent: true },
                            { label: "complexity", value: "O(1) time | O(1) space" },
                        ],
                    },
                    {
                        type: "array",
                        label: "Mod-4 Winning / Losing Cycle (W, W, W, L)",
                        items: [
                            { value: "mod 1: W", state: rem === 1 ? "active" : "found" },
                            { value: "mod 2: W", state: rem === 2 ? "active" : "found" },
                            { value: "mod 3: W", state: rem === 3 ? "active" : "found" },
                            { value: "mod 0: L", state: rem === 0 ? "removed" : "muted" },
                        ],
                        pointers: [{ index: rem === 0 ? 3 : rem - 1, name: `n=${n}`, color: canWin ? "var(--easy)" : "var(--hard)", position: "top" }],
                    },
                ],
            },
            {
                title: "Inspect winning (W) vs losing (L) states",
                note: `Every fourth position (\`4, 8, 12, ...\`) is a losing state (\`L\`) because any move of \`1..3\` stones leaves a winning state (\`W\`) for the opponent.`,
                vars: { n, "n % 4": rem, position: canWin ? "W" : "L" },
                views: [
                    {
                        type: "array",
                        label: strip.label,
                        items: strip.items,
                        pointers: strip.pointers,
                    },
                    {
                        type: "kv",
                        label: "Base Case Summary",
                        items: [
                            { label: "n = 1, 2, 3", value: "Win immediately (take n)" },
                            { label: "n = 4", value: "Lose (leave 3, 2, or 1)" },
                            { label: "general rule", value: "Lose iff n % 4 == 0", accent: true },
                        ],
                    },
                ],
            },
            {
                title: canWin ? `First move: take ${rem} stone${rem === 1 ? "" : "s"}` : "Every first move gives friend a winning state",
                note: canWin
                    ? `Removing \`${rem}\` stones leaves your friend with \`${n - rem}\` (a multiple of \`4\`). Afterward, mirror every move \`k\` with \`4 - k\`.`
                    : `Since \`${n}\` is a multiple of \`4\`, your friend mirrors every move \`k\` with \`4 - k\` and eventually takes the last stone.`,
                vars: { n, "n % 4": rem, firstMove: canWin ? `take ${rem}` : "any (loses)" },
                views: [
                    {
                        type: "kv",
                        label: "Optimal Play",
                        items: [
                            { label: "your first move", value: canWin ? `take ${rem}` : "no winning move", accent: true },
                            { label: "stones left after", value: canWin ? `${n - rem} (mod 4 = 0)` : `${n - 1}, ${n - 2}, or ${n - 3}` },
                            { label: "mirror rounds", value: `${rounds}` },
                        ],
                    },
                    buildMovePairGrid(n, rem),
                ],
            },
            {
                result: canWin,
                computationComplete: true,
                title: `Return ${canWin} (bool(${rem}))`,
                note: `In C++, \`return n % 4;\` converts \`${rem}\` to \`${canWin}\`.`,
                vars: { n, "n % 4": rem, result: canWin },
                views: [
                    {
                        type: "kv",
                        label: "Final Result",
                        items: [
                            { label: "input n", value: `${n}` },
                            { label: "n % 4", value: `${rem}` },
                            { label: "canWinNim(n)", value: String(canWin), accent: true },
                            { label: "outcome", value: canWin ? "You win with optimal play" : "Friend wins with optimal play" },
                        ],
                    },
                ],
            },
        ];
    },
};
