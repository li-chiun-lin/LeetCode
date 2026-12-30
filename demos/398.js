/**
 * Interactive universal atelier visualization for LeetCode #398: Random Pick Index.
 * Grounded strictly in `0/398. Random Pick Index.md`:
 *   - Reservoir sampling in pick(int target):
 *     count = 0, pickedIdx = 0
 *     if (nums[i] == target) { ++count; if (rand() % count == 0) pickedIdx = i; }
 */

function makeRng(seed) {
    let state = (seed >>> 0) || 1;
    return () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state;
    };
}

function makeViews(nums, target, scanIdx, count, pickedIdx, matchIndices, lastRoll, done) {
    const arrItems = nums.map((val, i) => {
        let state = "default";
        if (i === pickedIdx && count > 0) state = "found";
        else if (i === scanIdx && !done) state = val === target ? "highlight" : "active";
        else if (val === target && i < (done ? nums.length : scanIdx)) state = "muted";
        return { value: val, state };
    });

    const pointers = [];
    if (!done && scanIdx >= 0 && scanIdx < nums.length) {
        pointers.push({ index: scanIdx, name: "i", position: "top", color: "highlight" });
    }
    if (count > 0 && pickedIdx >= 0 && pickedIdx < nums.length) {
        pointers.push({ index: pickedIdx, name: "pickedIdx", position: "bottom", color: "#15803d" });
    }

    const barItems = matchIndices.map((mIdx) => ({
        value: count > 0 ? Math.round((100 / count) * 10) / 10 : 0,
        label: `[${mIdx}]`,
        state: mIdx === pickedIdx ? "found" : "default",
    }));

    const views = [
        {
            type: "array",
            label: `nums (target = ${target})`,
            items: arrItems,
            pointers,
        },
        {
            type: "kv",
            label: "Reservoir Sampling State",
            items: [
                { label: "target", value: target },
                { label: "count", value: count, accent: true },
                { label: "pickedIdx", value: count > 0 ? pickedIdx : "none", accent: count > 0 },
                { label: "keep prob", value: count > 0 ? `1/${count} (${(100 / count).toFixed(1)}%)` : "-" },
                { label: "rand()%count", value: lastRoll !== null ? lastRoll : "-" },
            ],
        },
    ];

    if (barItems.length > 0) {
        views.push({
            type: "bars",
            label: "Current uniform survival probability (%) across seen matches",
            items: barItems,
            maxValue: 100,
        });
    }

    return views;
}

export default {
    id: 398,
    title: "398. Random Pick Index — Reservoir Sampling",
    subtitle:
        "Selects a uniformly random index matching `target` in one pass with $O(1)$ extra space by keeping the `count`-th match with probability $1/\\text{count}$.",
    presets: [
        { name: "Example 1 (target=3)", input: { nums: [1, 2, 3, 3, 3], target: 3, seed: 7 } },
        { name: "Alternate Seed", input: { nums: [1, 2, 3, 3, 3], target: 3, seed: 42 } },
        { name: "Spread Out", input: { nums: [4, 1, 4, 2, 4, 3, 4], target: 4, seed: 19 } },
        { name: "Unique Target", input: { nums: [1, 2, 3, 3, 3], target: 2, seed: 5 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 2, 3, 3, 3" },
        { key: "target", label: "target", type: "number", placeholder: "3" },
        { key: "seed", label: "PRNG seed (reproducible draw)", type: "number", min: 1, max: 99999, placeholder: "7" },
    ],
    code: [
        "int pick(int target) {",
        "    int count = 0;",
        "    int pickedIdx = 0;",
        "    for (int i = 0; i < (int)nums.size(); ++i) {",
        "        if (nums[i] == target) {",
        "            ++count;",
        "            if (rand() % count == 0)",
        "                pickedIdx = i;",
        "        }",
        "    }",
        "    return pickedIdx;",
        "}",
    ],
    randomInput() {
        const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
        const n = randInt(6, 10);
        const nums = Array.from({ length: n }, () => randInt(1, 3));
        const target = nums[randInt(0, n - 1)];
        const seed = randInt(1, 9999);
        return { nums, target, seed };
    },
    trace(input) {
        const nums = input?.nums;
        const target = Number(input?.target);
        const seed = Number(input?.seed ?? 7);

        if (!Array.isArray(nums) || nums.length < 1 || !nums.every((x) => Number.isInteger(x))) {
            throw new Error("nums must be a non-empty array of integers.");
        }
        if (nums.length > 20) throw new Error("Please enter at most 20 elements in nums.");
        if (!Number.isInteger(target)) throw new Error("target must be an integer.");
        if (!nums.includes(target)) throw new Error(`target (${target}) must appear at least once in nums.`);
        if (!Number.isInteger(seed) || seed < 1) throw new Error("seed must be a positive integer.");

        const rng = makeRng(seed);
        const steps = [];
        const matchIndices = [];
        let count = 0;
        let pickedIdx = 0;

        steps.push({
            title: `Start pick(${target}) with seed = ${seed}`,
            note: "Initialized `count = 0` and `pickedIdx = 0`. Each matching index will be selected with probability `1 / count`.",
            views: makeViews(nums, target, 0, count, pickedIdx, matchIndices, null, false),
        });

        for (let i = 0; i < nums.length; i += 1) {
            if (nums[i] === target) {
                count += 1;
                matchIndices.push(i);
                const roll = rng() % count;
                const replaced = roll === 0;
                if (replaced) pickedIdx = i;

                steps.push({
                    title: `i = ${i}: match #${count} — ${replaced ? "SELECT" : "keep"} index ${pickedIdx}`,
                    note: replaced
                        ? `\`rand() % ${count} == 0\` hit! Updated \`pickedIdx = ${i}\`. Every seen match now has exact probability \`1/${count}\`.`
                        : `\`rand() % ${count} == ${roll} != 0\`. Kept \`pickedIdx = ${pickedIdx}\`. Every seen match still has probability \`1/${count}\`.`,
                    views: makeViews(nums, target, i, count, pickedIdx, [...matchIndices], roll, false),
                });
            } else {
                steps.push({
                    title: `i = ${i}: skip (${nums[i]} != ${target})`,
                    note: `Element \`nums[${i}] = ${nums[i]}\` does not equal \`target = ${target}\`.`,
                    views: makeViews(nums, target, i, count, pickedIdx, [...matchIndices], null, false),
                });
            }
        }

        steps.push({
            title: `Complete: return pickedIdx = ${pickedIdx}`,
            note: `Scanned all ${nums.length} elements and found ${count} occurrences of \`${target}\`, returning \`${pickedIdx}\` uniformly (1/${count} each).`,
            views: makeViews(nums, target, -1, count, pickedIdx, [...matchIndices], null, true),
        });

        Object.assign(steps[steps.length - 1], { result: pickedIdx, computationComplete: true });
        return steps;
    },
};
