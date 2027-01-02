import { randInt, pick, randUniqueInts, formatArray, normalizeToken, parseIntInput } from "./helpers.js?v=65012c739a";

function integerInput(expected) {
    return {
        placeholder: "Integer",
        hint: "Enter a single whole number.",
        check(raw) {
            const value = parseIntInput(raw);
            if (value === null) return { status: "invalid", message: "Enter an integer." };
            return value === expected
                ? { status: "correct", message: "Correct!" }
                : { status: "incorrect", message: "Check your calculation." };
        },
    };
}

function moveSet(rng) {
    const count = randInt(rng, 2, 3);
    const first = rng() < 0.5 ? [1] : [];
    return first.concat(randUniqueInts(rng, count - first.length, 2, 5)).sort((a, b) => a - b);
}

function grundyTable(moves, n) {
    const table = [];
    const rows = [];
    for (let k = 0; k <= n; ++k) {
        const states = moves.filter(s => s <= k).map(s => k - s);
        const values = states.map(x => table[x]);
        let mex = 0;
        while (values.includes(mex)) ++mex;
        table.push(mex);
        rows.push([k, states.join(", ") || "None", values.join(", ") || "None", mex]);
    }
    return { table, rows };
}

function rules(moves) {
    return { type: "text", text: `Each turn, remove exactly one amount from S = {${moves.join(", ")}} from a single pile without going below zero. A player with no legal move loses.` };
}

function compute(rng) {
    const moves = moveSet(rng);
    const n = randInt(rng, 4, 10);
    const { table, rows } = grundyTable(moves, n);
    const expected = table[n];
    return {
        promptBlocks: [rules(moves), { type: "text", text: `What is the Grundy value g(${n}) for a single pile of size ${n}?` }],
        input: integerInput(expected),
        answerSummary: String(expected),
        explanationBlocks: [
            { type: "text", text: "For each size k, take the smallest nonnegative integer missing from the reachable Grundy values. An empty set gives zero." },
            { type: "table", headers: ["k", "Reachable states", "Reachable g-values", "mex = g(k)"], rows },
        ],
        meta: { kind: "compute-grundy-value", moves, n, table, expected },
    };
}

function verdict(rng) {
    const moves = moveSet(rng);
    const { table } = grundyTable(moves, 7);
    const count = randInt(rng, 2, 3);
    const wantLoss = rng() < 0.45;
    const candidates = [];
    function enumerate(piles, xor) {
        if (piles.length === count) {
            if ((xor === 0) === wantLoss) candidates.push(piles);
            return;
        }
        for (let size = 1; size <= 7; ++size) enumerate([...piles, size], xor ^ table[size]);
    }
    enumerate([], 0);
    const piles = pick(rng, candidates);
    const grundies = piles.map(size => table[size]);
    const xorValue = grundies.reduce((a, b) => a ^ b);
    const expected = xorValue ? "win" : "loss";
    const winning = [];
    piles.forEach((size, i) => {
        for (const s of moves) {
            if (s <= size && (xorValue ^ grundies[i] ^ table[size - s]) === 0) {
                winning.push(`Pile ${i + 1}: remove ${s} → size ${size - s} (g = ${table[size - s]}).`);
            }
        }
    });
    const explanationBlocks = [
        { type: "text", text: piles.map((size, i) => `g(${size}) = ${grundies[i]}`).join(", ") + "." },
        { type: "text", text: `${grundies.join(" XOR ")} = ${xorValue}. ` + (xorValue
            ? "Nonzero XOR means a win. All moves leaving zero XOR are listed below."
            : "Zero XOR means a loss because every legal move leaves nonzero XOR.") },
    ];
    if (winning.length) explanationBlocks.push({ type: "list", items: winning });
    return {
        promptBlocks: [rules(moves), { type: "text", text: `Piles in order from pile 1: ${formatArray(piles)}. With optimal play, is this a win or loss for the first player?` }],
        input: {
            placeholder: "win or loss",
            hint: "Give the outcome for the player to move.",
            check(raw) {
                const token = normalizeToken(raw).toLowerCase();
                const win = ["win", "winning", "first"].includes(token);
                if (!win && !["loss", "losing", "lose", "second"].includes(token)) {
                    return { status: "invalid", message: "Enter win or loss." };
                }
                return win === Boolean(xorValue)
                    ? { status: "correct", message: "Correct!" }
                    : { status: "incorrect", message: "Recheck the XOR of the Grundy values." };
            },
        },
        answerSummary: expected,
        explanationBlocks,
        meta: { kind: "nim-xor-verdict", moves, piles, grundies, xorValue, expected },
    };
}

export default {
    slug: "spraguegrundy-theorem",
    title: "Sprague–Grundy Theorem",
    generators: [
        { id: "compute-grundy-value", label: "Grundy value g(n)", generate: compute },
        { id: "nim-xor-verdict", label: "Win or loss", generate: verdict },
    ],
};
