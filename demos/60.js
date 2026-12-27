const MAX_TRACE_STEPS = 120;

function factorial(n) {
    let res = 1;
    for (let i = 2; i <= n; i += 1) res *= i;
    return res;
}

function nextPermutation(arr) {
    let pivot = arr.length - 2;
    while (pivot >= 0 && arr[pivot] >= arr[pivot + 1]) pivot -= 1;
    if (pivot < 0) return { changed: false, pivot: -1, swapIdx: -1 };

    let swapIdx = arr.length - 1;
    while (arr[swapIdx] <= arr[pivot]) swapIdx -= 1;
    [arr[pivot], arr[swapIdx]] = [arr[swapIdx], arr[pivot]];

    let left = pivot + 1;
    let right = arr.length - 1;
    while (left < right) {
        [arr[left], arr[right]] = [arr[right], arr[left]];
        left += 1;
        right -= 1;
    }
    return { changed: true, pivot, swapIdx };
}

export default {
    id: 60,
    title: "60. Permutation Sequence — next_permutation Loop",
    subtitle:
        "Builds `seq = \"12...n\"` and invokes `next_permutation(begin(seq), end(seq))` inside `while (--k)` until reaching the $k$-th sequence.",
    presets: [
        { name: "n = 3, k = 3", input: { n: 3, k: 3 } },
        { name: "n = 4, k = 9", input: { n: 4, k: 9 } },
        { name: "n = 3, k = 1", input: { n: 3, k: 1 } },
        { name: "n = 4, k = 24", input: { n: 4, k: 24 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (1–7)",
            type: "number",
            placeholder: "4",
            min: 1,
            max: 7,
        },
        {
            key: "k",
            label: "k (1 to n!)",
            type: "number",
            placeholder: "9",
            min: 1,
        },
    ],
    code: [
        "string getPermutation(int n, int k) {",
        "    string seq = \"\";",
        "    for (int i = 1; i <= n; ++i)",
        "        seq.push_back(i + '0');",
        "    while (--k)",
        "        next_permutation(begin(seq), end(seq));",
        "    return seq;",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        const kInit = input?.k;
        if (!Number.isInteger(n) || n < 1 || n > 7) {
            throw new Error("n must be an integer between 1 and 7.");
        }
        const totalPerms = factorial(n);
        if (!Number.isInteger(kInit) || kInit < 1 || kInit > totalPerms) {
            throw new Error(`k must be an integer between 1 and ${n}! = ${totalPerms}.`);
        }

        const seq = Array.from({ length: n }, (_, i) => String(i + 1));
        const steps = [];
        let truncated = false;

        const pushStep = (step) => {
            if (steps.length >= MAX_TRACE_STEPS) {
                truncated = true;
                return;
            }
            steps.push(step);
        };

        pushStep({
            title: `Build initial seq = "${seq.join("")}" (rank 1 of ${totalPerms})`,
            note: `Start with digits \`1..${n}\` in ascending order. Loop \`next_permutation\` exactly \`${kInit - 1}\` time${kInit - 1 === 1 ? "" : "s"}.`,
            activeLine: 3,
            vars: { n, k: kInit, rank: 1, seq: seq.join("") },
            views: [
                {
                    type: "kv",
                    label: "Permutation State",
                    items: [
                        { label: "Rank", value: `1 / ${kInit}` },
                        { label: "Remaining k", value: kInit },
                        { label: "seq", value: `"${seq.join("")}"`, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "seq",
                    items: seq.map((ch) => ({ value: ch, state: "default" })),
                },
            ],
        });

        let k = kInit;
        let rank = 1;
        while (k - 1 > 0) {
            k -= 1;
            const info = nextPermutation(seq);
            rank += 1;

            pushStep({
                title: `Step ${rank - 1}: seq = "${seq.join("")}" (rank ${rank})`,
                note: `\`next_permutation\` pivoted at index \`${info.pivot}\`, swapped with \`${info.swapIdx}\`, and reversed the suffix \`[${info.pivot + 1}..${n - 1}]\`.`,
                activeLine: 5,
                vars: { k, rank, pivot: info.pivot, seq: seq.join("") },
                views: [
                    {
                        type: "kv",
                        label: "Permutation State",
                        items: [
                            { label: "Rank", value: `${rank} / ${kInit}` },
                            { label: "Remaining k", value: k },
                            { label: "pivot", value: info.pivot },
                            { label: "seq", value: `"${seq.join("")}"`, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "seq (active = pivot, highlight = reversed suffix)",
                        items: seq.map((ch, idx) => {
                            if (idx === info.pivot) return { value: ch, state: "active" };
                            if (idx > info.pivot) return { value: ch, state: "highlight" };
                            return { value: ch, state: "default" };
                        }),
                        pointers:
                            info.pivot >= 0
                                ? [{ index: info.pivot, name: "pivot", position: "top" }]
                                : [],
                    },
                ],
            });
        }

        const resultStr = seq.join("");
        steps.push({
            title: `Return "${resultStr}"`,
            note: truncated
                ? `Trace capped at ${MAX_TRACE_STEPS} steps; completed all \`${kInit - 1}\` calls to \`next_permutation\` and returned \`"${resultStr}"\`.`
                : `Reached rank \`${kInit}\` after \`${kInit - 1}\` call${kInit - 1 === 1 ? "" : "s"} to \`next_permutation\`.`,
            activeLine: 6,
            vars: { n, k: kInit, result: resultStr },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "n", value: n },
                        { label: "k", value: kInit },
                        { label: "Result", value: `"${resultStr}"`, accent: true },
                        { label: "Trace Capped", value: truncated ? "Yes" : "No" },
                    ],
                },
                {
                    type: "array",
                    label: "seq",
                    items: seq.map((ch) => ({ value: ch, state: "found" })),
                },
            ],
        });

        return steps;
    },
};
