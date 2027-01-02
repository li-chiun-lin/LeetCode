import { randInt, formatArray, parseIntInput } from "./helpers.js?v=65012c739a";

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

function drawItem(rng, limit = 5) {
    return { weight: randInt(rng, 1, limit), value: randInt(rng, 1, 9) };
}

function update(dp, { weight, value }) {
    for (let w = dp.length - 1; w >= weight; --w) {
        dp[w] = Math.max(dp[w], dp[w - weight] + value);
    }
}

function optimal(rng) {
    const capacity = randInt(rng, 5, 8);
    const items = Array.from({ length: randInt(rng, 3, 4) }, () => drawItem(rng));
    const dp = Array(capacity + 1).fill(0);
    const rows = [dp.slice()];
    for (const item of items) {
        update(dp, item);
        rows.push(dp.slice());
    }
    const expected = dp[capacity];
    const chosen = [];
    let w = capacity;
    for (let i = items.length; i > 0; --i) {
        if (rows[i][w] > rows[i - 1][w]) {
            chosen.unshift(i);
            w -= items[i - 1].weight;
        }
    }
    return {
        promptBlocks: [
            { type: "text", text: `Choose each item at most once. What is the maximum total value with total weight at most W = ${capacity}?` },
            { type: "table", headers: ["Item", "Weight", "Value"],
                rows: items.map(({ weight, value }, i) => [i + 1, weight, value]) },
        ],
        input: integerInput(expected),
        answerSummary: String(expected),
        explanationBlocks: [
            { type: "text", text: "Start at zero. For each item, scan w from W down to its weight so dp[w - weight] still comes from the previous row." },
            { type: "table", headers: ["After item", ...dp.map((_, i) => `dp[${i}]`)],
                rows: rows.map((row, i) => [i || "Start", ...row]) },
            { type: "text", text: `Trace back where the value increased. Choose item numbers ${chosen.join(", ")} for weight ${capacity - w} and value ${expected}.` },
        ],
        meta: { kind: "max-value", capacity, items, expected },
    };
}

function reverseStep(rng) {
    const capacity = randInt(rng, 5, 8);
    const prevDp = Array(capacity + 1).fill(0);
    for (let count = randInt(rng, 1, 2); count > 0; --count) update(prevDp, drawItem(rng));
    const item = drawItem(rng, Math.floor(capacity / 2));
    const { weight, value } = item;
    const targetW = rng() < 0.6 ? randInt(rng, 2 * weight, capacity) : randInt(rng, weight, 2 * weight - 1);
    const source = targetW - weight;
    const expected = Math.max(prevDp[targetW], prevDp[source] + value);
    const forward = prevDp.slice();
    for (let w = weight; w <= targetW; ++w) {
        forward[w] = Math.max(forward[w], forward[w - weight] + value);
    }
    const explanationBlocks = [
        { type: "text", text: `Scanning downward preserves dp[${source}] from the previous row. Thus dp[${targetW}] = max(${prevDp[targetW]}, ${prevDp[source]} + ${value}) = ${expected}.` },
    ];
    if (forward[source] !== prevDp[source]) {
        explanationBlocks.push({ type: "text", text: `Scanning upward would read the updated dp[${source}] = ${forward[source]}, allowing repeated use and giving dp[${targetW}] = ${forward[targetW]}.` });
    }
    return {
        promptBlocks: [
            { type: "text", text: `For weights at most w, the previous dp[0..${capacity}] is ${formatArray(prevDp)}. Process one new item of weight ${weight} and value ${value} at most once. What is dp[${targetW}] after the reverse pass?` },
        ],
        input: integerInput(expected),
        answerSummary: String(expected),
        explanationBlocks,
        meta: { kind: "single-item-reverse-step", capacity, prevDp, item, targetW, expected },
    };
}

export default {
    slug: "0-1-knapsack",
    title: "0-1 Knapsack",
    generators: [
        { id: "max-value", label: "Optimal value", generate: optimal },
        { id: "single-item-reverse-step", label: "Reverse-pass update", generate: reverseStep },
    ],
};
