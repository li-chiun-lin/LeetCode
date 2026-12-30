/**
 * Interactive universal-view module for LeetCode #318: Maximum Product of Word Lengths.
 * Grounded strictly in `0/318. Maximum Product of Word Lengths.md`.
 */

function computeMask(word) {
    let mask = 0;
    for (const ch of word) {
        mask |= 1 << (ch.charCodeAt(0) - 97);
    }
    return mask;
}

function formatMaskLetters(mask) {
    let out = "";
    for (let b = 0; b < 26; b += 1) {
        if ((mask & (1 << b)) !== 0) out += String.fromCharCode(97 + b);
    }
    return out || "∅";
}

function formatMaskHex(mask) {
    return "0x" + mask.toString(16).toUpperCase();
}

function makeStep(title, note, { words, masks, i, j, sharedMask, prod, maxProd, bestPair, phase, vars }) {
    const wordItems = words.map((w, idx) => {
        let state = "default";
        if (phase === "mask") {
            if (idx === i) state = "active";
            else if (idx < i) state = "muted";
        } else if (phase === "done") {
            if (bestPair && (idx === bestPair[0] || idx === bestPair[1])) state = "found";
            else state = "muted";
        } else {
            if (idx === i || idx === j) {
                state = sharedMask === 0 ? "found" : "removed";
            } else if (bestPair && (idx === bestPair[0] || idx === bestPair[1])) {
                state = "highlight";
            }
        }
        return { value: `${w} (${w.length})`, state };
    });

    const pointers = [];
    if (i !== null && i >= 0 && i < words.length) {
        pointers.push({ name: "i", index: i, color: "highlight" });
    }
    if (j !== null && j >= 0 && j < words.length) {
        pointers.push({ name: "j", index: j, position: "bottom", color: "#0f766e" });
    }

    const mapEntries = words.map((w, idx) => {
        const built = masks[idx] !== null;
        let state = "muted";
        if (built) {
            if (phase === "mask" && idx === i) state = "active";
            else if ((idx === i || idx === j) && phase === "pair") state = sharedMask === 0 ? "found" : "removed";
            else if (phase === "done" && bestPair && (idx === bestPair[0] || idx === bestPair[1])) state = "found";
            else state = "default";
        }
        const val = built ? `{${formatMaskLetters(masks[idx])}}  ${formatMaskHex(masks[idx])}` : "pending";
        return { key: `masks[${idx}] "${w}"`, value: val, state };
    });

    const sharedText =
        sharedMask === null
            ? "—"
            : sharedMask === 0
              ? "0 (disjoint)"
              : `${formatMaskHex(sharedMask)} (${formatMaskLetters(sharedMask)})`;

    const kvItems = [
        { label: "Pair (i, j)", value: i !== null && j !== null ? `(${i}, ${j})` : "—", accent: phase === "pair" },
        { label: "masks[i] & masks[j]", value: sharedText, accent: sharedMask === 0 },
        { label: "Candidate Product", value: prod !== null ? `${prod}` : "—" },
        { label: "maxProd", value: `${maxProd}`, accent: phase === "done" || (prod !== null && prod === maxProd && maxProd > 0) },
        {
            label: "Best Pair",
            value: bestPair ? `"${words[bestPair[0]]}" × "${words[bestPair[1]]}"` : "none yet",
        },
    ];

    return {
        title,
        note,
        vars,
        views: [
            { type: "array", label: "words (length)", items: wordItems, pointers },
            { type: "map", label: "26-bit letter masks (getBitmask)", entries: mapEntries },
            { type: "kv", label: "Bitwise comparison & result", items: kvItems },
        ],
    };
}

export default {
    id: 318,
    title: "318. Maximum Product of Word Lengths — 26-Bit Masks",
    subtitle:
        "Encodes each word into a 26-bit `masks[i]` integer so disjointness checks run in $O(1)$ via `masks[i] & masks[j] == 0`.",
    presets: [
        { name: "Example 1", input: { words: ["abcw", "baz", "foo", "bar", "xtfn", "abcdef"] } },
        { name: "Example 2", input: { words: ["a", "ab", "abc", "d", "cd", "bcd", "abcd"] } },
        { name: "All Overlap", input: { words: ["a", "aa", "aaa", "aaaa"] } },
        { name: "Disjoint Pair", input: { words: ["xyz", "pqrst", "abx"] } },
    ],
    fields: [
        {
            key: "words",
            label: "words (comma-separated lowercase strings)",
            type: "array",
            placeholder: "abcw, baz, foo, bar, xtfn, abcdef",
        },
    ],
    code: [
        "int getBitmask(string &word) {",
        "    int mask = 0;",
        "    for (char ch : word)",
        "        mask |= 1 << (ch - 'a');",
        "    return mask;",
        "}",
        "int maxProduct(vector<string>& words) {",
        "    int n = words.size();",
        "    vector<int> masks(n);",
        "    for (int i = 0; i < n; ++i)",
        "        masks[i] = getBitmask(words[i]);",
        "    int maxProd = 0;",
        "    for (int i = 0; i < n; ++i)",
        "        for (int j = i + 1; j < n; ++j) {",
        "            if (masks[i] & masks[j]) continue;",
        "            maxProd = max(maxProd, (int)(words[i].size() * words[j].size()));",
        "        }",
        "    return maxProd;",
        "}",
    ],
    randomInput() {
        const pool = "abcdefghijklm";
        const count = 4 + Math.floor(Math.random() * 4);
        const words = [];
        for (let k = 0; k < count; k += 1) {
            const len = 2 + Math.floor(Math.random() * 5);
            let w = "";
            for (let c = 0; c < len; c += 1) {
                w += pool[Math.floor(Math.random() * pool.length)];
            }
            words.push(w);
        }
        return { words };
    },
    trace(input) {
        const raw = input?.words;
        if (!Array.isArray(raw) || raw.length < 2) {
            throw new Error("words must contain at least 2 strings.");
        }
        if (raw.length > 12) {
            throw new Error("Please enter at most 12 words so all pairs stay readable.");
        }
        const words = raw.map((w) => String(w).trim().toLowerCase());
        if (words.some((w) => w.length === 0 || !/^[a-z]+$/.test(w))) {
            throw new Error("Every word must be non-empty lowercase English letters ('a'-'z').");
        }

        const n = words.length;
        const masks = new Array(n).fill(null);
        const steps = [];
        let maxProd = 0;
        let bestPair = null;

        steps.push(
            makeStep(
                "Initialize masks array",
                `Allocate \`masks\` of size ${n} and set \`maxProd = 0\`.`,
                { words, masks: [...masks], i: null, j: null, sharedMask: null, prod: null, maxProd, bestPair, phase: "init", vars: { n, maxProd } }
            )
        );

        for (let i = 0; i < n; i += 1) {
            const m = computeMask(words[i]);
            masks[i] = m;
            steps.push(
                makeStep(
                    `Encode masks[${i}] for "${words[i]}"`,
                    `\`getBitmask("${words[i]}")\` sets bits for {${formatMaskLetters(m)}} -> ${formatMaskHex(m)}.`,
                    {
                        words,
                        masks: [...masks],
                        i,
                        j: null,
                        sharedMask: null,
                        prod: null,
                        maxProd,
                        bestPair,
                        phase: "mask",
                        vars: { i, word: words[i], mask: formatMaskHex(m), maxProd },
                    }
                )
            );
        }

        for (let i = 0; i < n; i += 1) {
            for (let j = i + 1; j < n; j += 1) {
                const sharedMask = masks[i] & masks[j];
                if (sharedMask !== 0) {
                    steps.push(
                        makeStep(
                            `Skip ("${words[i]}", "${words[j]}") — shared letters`,
                            `\`masks[${i}] & masks[${j}] = ${formatMaskHex(sharedMask)}\` (shared {${formatMaskLetters(sharedMask)}}) -> \`continue\`.`,
                            {
                                words,
                                masks: [...masks],
                                i,
                                j,
                                sharedMask,
                                prod: null,
                                maxProd,
                                bestPair,
                                phase: "pair",
                                vars: { i, j, shared: formatMaskLetters(sharedMask), maxProd },
                            }
                        )
                    );
                } else {
                    const prod = words[i].length * words[j].length;
                    const improved = prod > maxProd;
                    if (improved) {
                        maxProd = prod;
                        bestPair = [i, j];
                    }
                    steps.push(
                        makeStep(
                            improved ? `New maxProd = ${maxProd}!` : `Disjoint pair product = ${prod}`,
                            improved
                                ? `\`masks[${i}] & masks[${j}] == 0\`. Product ${words[i].length} × ${words[j].length} = ${prod} beats previous max.`
                                : `\`masks[${i}] & masks[${j}] == 0\`. Product ${words[i].length} × ${words[j].length} = ${prod} <= maxProd (${maxProd}).`,
                            {
                                words,
                                masks: [...masks],
                                i,
                                j,
                                sharedMask: 0,
                                prod,
                                maxProd,
                                bestPair,
                                phase: "pair",
                                vars: { i, j, prod, maxProd },
                            }
                        )
                    );
                }
            }
        }

        steps.push(
            makeStep(
                `Return maxProd = ${maxProd}`,
                bestPair
                    ? `Best disjoint pair is "${words[bestPair[0]]}" (${words[bestPair[0]].length}) and "${words[bestPair[1]]}" (${words[bestPair[1]].length}).`
                    : "No pair of words had disjoint letter sets, so return 0.",
                {
                    words,
                    masks: [...masks],
                    i: null,
                    j: null,
                    sharedMask: null,
                    prod: maxProd,
                    maxProd,
                    bestPair,
                    phase: "done",
                    vars: { return: maxProd },
                }
            )
        );

        Object.assign(steps[steps.length - 1], { result: maxProd, computationComplete: true });
        return steps;
    },
};
