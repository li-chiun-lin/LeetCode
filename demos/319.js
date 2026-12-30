/**
 * Interactive universal-view module for LeetCode #319: Bulb Switcher.
 * Grounded strictly in `0/319. Bulb Switcher.md`:
 *   return sqrt(n);
 * Walks through rounds (for small windows) to show why only perfect squares stay ON.
 */

function makeStep(title, note, { n, displayN, bulbs, activeRound, isDone, vars }) {
    const answer = Math.floor(Math.sqrt(n));
    const onShown = bulbs.filter(Boolean).length;
    const truncated = n > displayN;

    const bulbItems = bulbs.map((isOn, idx) => {
        const bulbNum = idx + 1;
        const isSquare = Number.isInteger(Math.sqrt(bulbNum));
        let state = isOn ? "found" : "muted";
        if (isDone && isOn) state = "found";
        else if (!isDone && activeRound !== null && bulbNum % activeRound === 0) {
            state = isOn ? "active" : "removed";
        }
        const label = isDone && isSquare ? `${bulbNum}★` : `${bulbNum}`;
        return { value: `${label}:${isOn ? "ON" : "off"}`, state };
    });

    const pointers = [];
    if (!isDone && activeRound !== null && activeRound >= 1 && activeRound <= displayN) {
        pointers.push({ name: `r=${activeRound}`, index: activeRound - 1, color: "highlight" });
    }

    const squaresList = [];
    for (let k = 1; k * k <= n && squaresList.length < 8; k += 1) {
        squaresList.push(k * k);
    }
    const squaresText =
        squaresList.length === 0
            ? "none"
            : answer > squaresList.length
              ? `${squaresList.join(", ")}, ..., ${answer * answer}`
              : squaresList.join(", ");

    const views = [];
    if (displayN > 0) {
        views.push({
            type: "array",
            label: truncated ? `Bulbs 1..${displayN} (preview of n = ${n})` : `Bulbs 1..${n}`,
            items: bulbItems,
            pointers,
        });
    }
    views.push({
        type: "kv",
        label: "Divisor parity & closed-form result",
        items: [
            { label: "n (bulbs)", value: `${n}` },
            { label: "Round", value: isDone ? `done (${n})` : activeRound === null ? "0 (initial)" : `${activeRound}` },
            { label: truncated ? "ON in preview" : "Bulbs ON", value: `${onShown}`, accent: isDone && !truncated },
            { label: "Perfect squares ≤ n", value: squaresText },
            { label: "floor(sqrt(n))", value: `${answer}`, accent: isDone },
        ],
    });

    return { title, note, vars, views };
}

export default {
    id: 319,
    title: "319. Bulb Switcher — Perfect Squares",
    subtitle:
        "A bulb ends ON iff it has an odd number of divisors, which holds only for perfect squares — so the answer is $\\lfloor\\sqrt{n}\\rfloor$.",
    presets: [
        { name: "n = 9 (3 squares)", input: { n: 9 } },
        { name: "n = 16 (4 squares)", input: { n: 16 } },
        { name: "n = 3 (Example 1)", input: { n: 3 } },
        { name: "n = 0 (Edge Case)", input: { n: 0 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (number of bulbs, 0–1000)",
            type: "number",
            min: 0,
            max: 1000,
            placeholder: "9",
        },
    ],
    code: [
        "class Solution {",
        "public:",
        "    int bulbSwitch(int n) {",
        "        // Only perfect squares have an odd number of divisors and remain on",
        "        return sqrt(n);",
        "    }",
        "};",
    ],
    randomInput() {
        return { n: 1 + Math.floor(Math.random() * 25) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 0 || n > 1000) {
            throw new Error("n must be an integer between 0 and 1000.");
        }

        const answer = Math.floor(Math.sqrt(n));
        const displayN = Math.min(n, 25);
        const bulbs = new Array(displayN).fill(false);
        const steps = [];

        if (n === 0) {
            steps.push(
                makeStep(
                    "Edge case: n = 0 -> return 0",
                    "There are no bulbs to toggle, so `sqrt(0) = 0`.",
                    { n, displayN: 0, bulbs: [], activeRound: null, isDone: true, vars: { n: 0, return: 0 } }
                )
            );
            Object.assign(steps[steps.length - 1], { result: answer, computationComplete: true });
            return steps;
        }

        steps.push(
            makeStep(
                `Initial state: all ${n} bulbs OFF`,
                "Before round 1, every bulb is off. In round `r`, every multiple of `r` is toggled.",
                { n, displayN, bulbs: [...bulbs], activeRound: null, isDone: false, vars: { n, round: 0, "sqrt(n)": answer } }
            )
        );

        const simRounds = Math.min(displayN, 25);
        for (let r = 1; r <= simRounds; r += 1) {
            const toggled = [];
            for (let b = r; b <= displayN; b += r) {
                bulbs[b - 1] = !bulbs[b - 1];
                toggled.push(b);
            }
            const shownList = toggled.length > 6 ? `${toggled.slice(0, 6).join(", ")}, ...` : toggled.join(", ");
            steps.push(
                makeStep(
                    `Round ${r}: toggle multiples of ${r}`,
                    `Toggled bulb(s) {${shownList}} in the preview. Notice each bulb toggles once per divisor.`,
                    {
                        n,
                        displayN,
                        bulbs: [...bulbs],
                        activeRound: r,
                        isDone: false,
                        vars: { round: r, toggledCount: toggled.length, onShown: bulbs.filter(Boolean).length },
                    }
                )
            );
        }

        steps.push(
            makeStep(
                `Return floor(sqrt(${n})) = ${answer}`,
                n > displayN
                    ? `Across all ${n} bulbs, only the ${answer} perfect squares (1, 4, 9, ..., ${answer * answer}) have an odd number of divisors and remain ON.`
                    : `Only the perfect squares (marked with ★) were toggled an odd number of times, matching \`sqrt(${n}) = ${answer}\`.`,
                {
                    n,
                    displayN,
                    bulbs: [...bulbs],
                    activeRound: null,
                    isDone: true,
                    vars: { n, return: answer },
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: answer, computationComplete: true, playbackTruncated: n > displayN });
        return steps;
    },
};
