/**
 * Parametric exercise generators for Amortized Analysis.
 * Strictly follows algorithms/amortized-analysis.md:
 *   - dynamic array starts empty (capacity 0), sets capacity = 1 on the first push
 *   - doubles capacity (cap * 2) whenever size == capacity before writing
 *   - each push costs 1 write + (size copied if resized)
 *   - accounting method charges 3 coins per push (1 write, 2 banked; resize spends oldCap coins)
 */

import { parseIntInput, pick, randInt } from "./helpers.js?v=65012c739a";

function simulateDoubling(n) {
    let size = 0;
    let capacity = 0;
    let totalWrites = 0;
    let totalCopies = 0;
    let maxStep = 0;
    let bank = 0;
    const resizes = [];

    for (let pushNum = 1; pushNum <= n; pushNum += 1) {
        let copied = 0;
        const oldCap = capacity;
        if (size === capacity) {
            const newCap = capacity === 0 ? 1 : capacity * 2;
            copied = size;
            totalCopies += copied;
            bank -= copied;
            capacity = newCap;
            resizes.push([pushNum, `${oldCap} -> ${newCap}`, copied, copied + 1]);
        }
        size += 1;
        totalWrites += 1;
        // Accounting: charge 3 coins, spend 1 for write, bank 2 (resize already deducted copied).
        bank += 2;
        const stepCost = 1 + copied;
        if (stepCost > maxStep) maxStep = stepCost;
    }

    return {
        n,
        finalCapacity: capacity,
        totalWrites,
        totalCopies,
        totalWork: totalWrites + totalCopies,
        maxStep,
        bank,
        resizes,
    };
}

function choosePushCount(rng) {
    const mode = pick(rng, ["boundary", "after-boundary", "general"]);
    if (mode === "boundary") return pick(rng, [8, 16, 32]);
    if (mode === "after-boundary") return pick(rng, [5, 9, 17, 33]);
    return randInt(rng, 6, 31);
}

export default {
    slug: "amortized-analysis",
    title: "Amortized Analysis",
    generators: [
        {
            id: "doubling-total-work",
            label: "Total copies or work",
            generate(rng) {
                const n = choosePushCount(rng);
                const askTotal = rng() < 0.5;
                const sim = simulateDoubling(n);
                const expected = askTotal ? sim.totalWork : sim.totalCopies;
                const metric = askTotal ? "total operations (`writes + copies`)" : "total element copies";

                return {
                    promptBlocks: [
                        {
                            type: "text",
                            text: `Start with an empty dynamic array (\`capacity = 0\`). Push \`n = ${n}\` items one at a time. When the buffer is full (\`size == capacity\`), allocate capacity \`1\` (on the first push) or \`2 * capacity\`, copying all existing elements before writing the new item.`,
                        },
                        {
                            type: "text",
                            text: `What is the exact number of ${metric} across all \`${n}\` pushes?`,
                        },
                    ],
                    input: {
                        placeholder: "e.g. 24",
                        hint: "Non-negative integer",
                        check(raw) {
                            const parsed = parseIntInput(raw);
                            if (parsed === null || parsed < 0) {
                                return { status: "invalid", message: "Enter a non-negative integer." };
                            }
                            if (parsed === expected) {
                                return { status: "correct", message: `Correct — exact count is ${expected}.` };
                            }
                            return {
                                status: "incorrect",
                                message: `Not quite (you entered ${parsed}). Sum the resize copy sizes at pushes 2, 3, 5, 9, 17, ... up to ${n}.`,
                            };
                        },
                    },
                    answerSummary: String(expected),
                    explanationBlocks: [
                        {
                            type: "table",
                            caption: "Resize events during the sequence",
                            headers: ["Push #", "Capacity", "Elements copied", "Step cost"],
                            rows: sim.resizes.map((row) => row.map(String)),
                        },
                        {
                            type: "text",
                            text: `Writes = \`${sim.totalWrites}\`, copies = \`${sim.totalCopies}\`, total work = \`${sim.totalWrites} + ${sim.totalCopies} = ${sim.totalWork}\` (final capacity = \`${sim.finalCapacity}\`, max single step = \`${sim.maxStep}\`).`,
                        },
                    ],
                    meta: {
                        kind: "doubling-total-work",
                        n,
                        askTotal,
                        expected,
                    },
                };
            },
        },
        {
            id: "accounting-coin-bank",
            label: "Accounting coin bank",
            generate(rng) {
                const n = choosePushCount(rng);
                const sim = simulateDoubling(n);
                const expected = sim.bank;

                return {
                    promptBlocks: [
                        {
                            type: "text",
                            text: `In the **accounting method** for a doubling dynamic array (starts empty at \`capacity = 0\`, allocates \`1\` on the first push, doubles on overflow), every push charges **3 coins**: \`1\` coin pays to write the new item, \`2\` coins are banked, and each resize spends \`oldCapacity\` coins to copy the existing elements.`,
                        },
                        {
                            type: "text",
                            text: `How many coins remain in the bank right after push \`${n}\` completes?`,
                        },
                    ],
                    input: {
                        placeholder: "e.g. 3",
                        hint: "Non-negative integer",
                        check(raw) {
                            const parsed = parseIntInput(raw);
                            if (parsed === null || parsed < 0) {
                                return { status: "invalid", message: "Enter a non-negative integer." };
                            }
                            if (parsed === expected) {
                                return { status: "correct", message: `Correct — ${expected} coins remain banked.` };
                            }
                            return {
                                status: "incorrect",
                                message: `Not quite (you entered ${parsed}). Hint: banked coins = 3 * n - (writes + copies).`,
                            };
                        },
                    },
                    answerSummary: `${expected} coins`,
                    explanationBlocks: [
                        {
                            type: "text",
                            text: `Total coins charged = \`3 * ${n} = ${3 * n}\`.`,
                        },
                        {
                            type: "text",
                            text: `Actual work paid = \`${sim.totalWrites}\` writes + \`${sim.totalCopies}\` copies = \`${sim.totalWork}\`.`,
                        },
                        {
                            type: "text",
                            text: `Remaining bank balance = \`${3 * n} - ${sim.totalWork} = ${expected}\` coins (always non-negative, confirming \`O(1)\` amortized cost).`,
                        },
                    ],
                    meta: {
                        kind: "accounting-coin-bank",
                        n,
                        expected,
                    },
                };
            },
        },
    ],
};
