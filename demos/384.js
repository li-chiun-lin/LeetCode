/**
 * Interactive visualization for LeetCode #384: Shuffle an Array.
 * Grounded strictly in `0/384. Shuffle an Array.md`:
 *   - vector<int> original, current;
 *   - Solution(nums): srand(0); original = nums; current = nums;
 *   - shuffle(): for i in [0, n), j = rand() % n; swap(current[i], current[j]);
 *   - reset(): current = original; return current;
 */

function nextRand(state) {
    // Deterministic 31-bit LCG mirroring C rand()
    const next = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return next;
}

function makeSnapshotStep({ title, note, phase, original, current, i = null, j = null, swapped = false, rngState = 0, lastRand = null, returned = null }) {
    const origItems = original.map((val) => ({
        value: val,
        state: phase === "reset" ? "found" : "muted",
    }));

    const currItems = current.map((val, idx) => {
        if (phase === "reset") return { value: val, state: "found" };
        if (phase === "shuffled") return { value: val, state: "found" };
        if (i !== null && j !== null) {
            if (idx === i && idx === j) return { value: val, state: swapped ? "found" : "active" };
            if (idx === i) return { value: val, state: swapped ? "highlight" : "active" };
            if (idx === j) return { value: val, state: swapped ? "highlight" : "highlight" };
        }
        return { value: val, state: "default" };
    });

    const pointers = [];
    if (i !== null) pointers.push({ index: i, name: "i", color: "#d9a04e", position: "top" });
    if (j !== null) pointers.push({ index: j, name: "j", color: "#4db8ac", position: "bottom" });

    const kvItems = [
        { label: "Operation", value: phase === "init" ? "Solution(nums)" : phase === "reset" ? "reset()" : "shuffle()", accent: true },
        { label: "n", value: String(current.length) },
        { label: "i", value: i === null ? "-" : String(i) },
        { label: "j = rand() % n", value: j === null ? "-" : `${j}` },
        { label: "rand()", value: lastRand === null ? `seed=${rngState}` : String(lastRand) },
    ];
    if (returned !== null) {
        kvItems.push({ label: "Return", value: `[${returned.join(", ")}]`, accent: true });
    }

    return {
        title,
        note,
        vars: {
            n: current.length,
            i: i === null ? "-" : i,
            j: j === null ? "-" : j,
            lastRand: lastRand === null ? "-" : lastRand,
            phase,
        },
        views: [
            { type: "kv", label: "Object State & Operation", items: kvItems },
            { type: "array", label: "original (immutable snapshot)", items: origItems },
            { type: "array", label: "current (mutated in place)", items: currItems, pointers },
        ],
    };
}

export default {
    id: 384,
    title: "384. Shuffle an Array — Design & Swap Trace",
    subtitle:
        "Keeps an immutable `original` copy alongside `current`, executing `shuffle()` via full-range swaps and restoring in $O(n)$ with `reset()`.",
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 3], seed: 0 } },
        { name: "Five Elements", input: { nums: [1, 2, 3, 4, 5], seed: 7 } },
        { name: "With Negatives", input: { nums: [-4, 0, 9, 12], seed: 42 } },
        { name: "Single Element", input: { nums: [5], seed: 1 } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "1, 2, 3",
        },
        {
            key: "seed",
            label: "PRNG seed (integer)",
            type: "number",
            min: 0,
            max: 99999,
            placeholder: "0",
        },
    ],
    code: [
        "class Solution {",
        "    vector<int> original;",
        "    vector<int> current;",
        "",
        "public:",
        "    Solution(vector<int>& nums) {",
        "        srand(0);  // Deterministic PRNG seed",
        "        original = nums;",
        "        current = nums;",
        "    }",
        "",
        "    vector<int> reset() {",
        "        current = original;",
        "        return current;",
        "    }",
        "",
        "    vector<int> shuffle() {",
        "        int n = current.size();",
        "        for (int i = 0; i < n; ++i) {",
        "            int j = rand() % n;",
        "            swap(current[i], current[j]);",
        "        }",
        "        return current;",
        "    }",
        "};",
    ],
    randomInput() {
        const len = 3 + Math.floor(Math.random() * 6);
        const pool = new Set();
        while (pool.size < len) {
            pool.add(Math.floor(Math.random() * 61) - 20);
        }
        return {
            nums: [...pool],
            seed: Math.floor(Math.random() * 100),
        };
    },
    trace(input) {
        const nums = input?.nums;
        const rawSeed = input?.seed ?? 0;

        if (!Array.isArray(nums) || nums.length < 1) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 15) {
            throw new Error("Please enter at most 15 elements in nums for clear inspection.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        const seed = Number.isInteger(rawSeed) && rawSeed >= 0 ? rawSeed : 0;

        const original = [...nums];
        const current = [...nums];
        let rng = seed;
        const steps = [];

        steps.push(
            makeSnapshotStep({
                title: "Construct Solution(nums)",
                note: `Seed PRNG with seed = ${seed} (srand(0) in C++). Copy nums into both \`original\` and \`current\`.`,
                phase: "init",
                original,
                current: [...current],
                rngState: rng,
            })
        );

        const n = current.length;
        for (let i = 0; i < n; i += 1) {
            rng = nextRand(rng);
            const j = rng % n;
            const a = current[i];
            const b = current[j];

            steps.push(
                makeSnapshotStep({
                    title: `shuffle() — i = ${i}: pick j = ${j}`,
                    note: `\`rand()\` produced ${rng}; \`j = ${rng} % ${n} = ${j}\`. Next: swap \`current[${i}] = ${a}\` with \`current[${j}] = ${b}\`.`,
                    phase: "shuffle",
                    original,
                    current: [...current],
                    i,
                    j,
                    swapped: false,
                    rngState: rng,
                    lastRand: rng,
                })
            );

            current[i] = b;
            current[j] = a;

            steps.push(
                makeSnapshotStep({
                    title: i === j ? `i = ${i}: self-swap (no change)` : `i = ${i}: swap current[${i}] ↔ current[${j}]`,
                    note:
                        i === j
                            ? `Indices match (${i} == ${j}), so \`current[${i}]\` stays ${a}.`
                            : `Swapped values ${a} and ${b}. \`original\` remains untouched.`,
                    phase: "shuffle",
                    original,
                    current: [...current],
                    i,
                    j,
                    swapped: true,
                    rngState: rng,
                    lastRand: rng,
                })
            );
        }

        steps.push(
            makeSnapshotStep({
                title: `shuffle() returns [${current.join(", ")}]`,
                note: `Finished all ${n} swaps. Returning \`current\`. Note: picking j in [0, n) differs from Fisher–Yates [i, n).`,
                phase: "shuffled",
                original,
                current: [...current],
                rngState: rng,
                returned: [...current],
            })
        );

        const restored = [...original];
        steps.push(
            makeSnapshotStep({
                title: `reset() returns [${restored.join(", ")}]`,
                note: "Copied `original` back into `current`, restoring the initial configuration in O(n) time.",
                phase: "reset",
                original,
                current: restored,
                rngState: rng,
                returned: [...restored],
            })
        );

        Object.assign(steps[steps.length - 1], { result: current.slice(), computationComplete: true });
        return steps;
    },
};
