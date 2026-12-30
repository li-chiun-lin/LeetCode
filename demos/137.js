/**
 * Interactive visualization for LeetCode #137: Single Number II.
 * Grounded strictly in `0/137. Single Number II.md`:
 *   - unsigned int mask = 1; int result = 0;
 *   - while (mask) { int bitCount = 0; for (int num : nums) if (num & mask) ++bitCount; if (bitCount % 3) result |= mask; mask <<= 1; }
 *   - return result;
 */

function toHex32(val) {
    return `0x${(val >>> 0).toString(16).toUpperCase().padStart(8, "0")}`;
}

function buildBitGrid(result, activeBit, bitCounts) {
    const highHeaders = Array.from({ length: 16 }, (_, k) => `${31 - k}`);
    const lowHeaders = Array.from({ length: 16 }, (_, k) => `${15 - k}`);

    const bitVal = (bit) => (((result >>> bit) & 1) ? "1" : "0");
    const countVal = (bit) => (bitCounts[bit] === null ? "." : String(bitCounts[bit]));
    const stateFor = (bit) => {
        if (bit === activeBit) return "highlight";
        if (bitCounts[bit] === null) return "default";
        return ((result >>> bit) & 1) ? "found" : "muted";
    };

    const rows = [
        highHeaders.map((h) => countVal(Number(h))),
        highHeaders.map((h) => bitVal(Number(h))),
        lowHeaders.map((h) => countVal(Number(h))),
        lowHeaders.map((h) => bitVal(Number(h))),
    ];
    const states = [
        highHeaders.map((h) => stateFor(Number(h))),
        highHeaders.map((h) => stateFor(Number(h))),
        lowHeaders.map((h) => stateFor(Number(h))),
        lowHeaders.map((h) => stateFor(Number(h))),
    ];

    return {
        type: "grid",
        label: "32-bit Register (high bits 31..16 above, low bits 15..0 below)",
        colHeaders: highHeaders.map((h, i) => `${h}/${lowHeaders[i]}`),
        rowHeaders: ["cnt [31..16]", "res [31..16]", "cnt [15..0]", "res [15..0]"],
        rows,
        states,
    };
}

export default {
    id: 137,
    title: "137. Single Number II — Bit Count mod 3",
    subtitle:
        "Counts set bits across all 32 positions using `unsigned int mask`. Triplets add multiples of 3, so `bitCount % 3` isolates the unique element's bits.",
    presets: [
        { name: "Example 1", input: { nums: [2, 2, 3, 2] } },
        { name: "Example 2", input: { nums: [0, 1, 0, 1, 0, 1, 99] } },
        { name: "With Negatives", input: { nums: [-2, -2, 1, 1, 4, 1, 4, 4, -4, -2] } },
        { name: "Triplet Sevens", input: { nums: [7, 7, 7, 13] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers, triples + one unique)",
            type: "array",
            placeholder: "2, 2, 3, 2",
        },
    ],
    code: [
        "unsigned int mask = 1;",
        "int result = 0;",
        "",
        "while (mask) {",
        "    int bitCount = 0;",
        "",
        "    for (int num : nums)",
        "        if (num & mask)",
        "            ++bitCount;",
        "",
        "    if (bitCount % 3)",
        "        result |= mask;",
        "",
        "    mask <<= 1;",
        "}",
        "",
        "return result;",
    ],
    randomInput() {
        const triples = 1 + Math.floor(Math.random() * 4);
        const pool = new Set();
        while (pool.size < triples + 1) {
            pool.add(Math.floor(Math.random() * 24) - 4);
        }
        const unique = [...pool];
        const nums = [unique[0]];
        for (let i = 1; i < unique.length; i += 1) {
            nums.push(unique[i], unique[i], unique[i]);
        }
        for (let i = nums.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [nums[i], nums[j]] = [nums[j], nums[i]];
        }
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 22) {
            throw new Error("Please enter at most 22 elements for clear inspection.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const steps = [];
        const bitCounts = Array(32).fill(null);
        let result = 0;
        let mask = 1;

        steps.push({
            title: "Initialize `mask = 1`, `result = 0`",
            note: "We scan all 32 bit positions (`bit = 0..31`) using an unsigned left-shifted `mask`.",
            vars: { mask: toHex32(mask), result, bit: 0 },
            views: [
                {
                    type: "kv",
                    label: "Registers",
                    items: [
                        { label: "bit", value: "0" },
                        { label: "mask", value: toHex32(mask) },
                        { label: "bitCount", value: "-" },
                        { label: "result", value: "0", accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: nums.map((v) => ({ value: v, state: "default" })),
                },
                buildBitGrid(result, 0, bitCounts),
            ],
        });

        for (let bit = 0; bit < 32; bit += 1) {
            mask = (1 << bit) >>> 0;
            let bitCount = 0;
            const hits = nums.map((n) => ((n | 0) & mask) !== 0);
            for (const h of hits) {
                if (h) bitCount += 1;
            }
            bitCounts[bit] = bitCount;
            const mod3 = bitCount % 3;
            const prevResult = result;
            if (mod3 !== 0) {
                result = (result | mask) | 0;
            }

            // Show full detail for active/non-zero bit positions and first 4 bits; compact step for empty high bits.
            const isInteresting = bitCount > 0 || bit < 4 || bit === 31;
            if (isInteresting) {
                const action = mod3 !== 0
                    ? `bitCount % 3 = ${mod3} -> result |= mask (${prevResult} -> ${result})`
                    : `bitCount % 3 = 0 -> keep bit ${bit} as 0`;
                steps.push({
                    title: `Bit ${bit}: bitCount = ${bitCount} (${mod3 !== 0 ? "set bit" : "skip"})`,
                    note: `mask = \`${toHex32(mask)}\`. ${action}.`,
                    vars: { bit, mask: toHex32(mask), bitCount, "bitCount % 3": mod3, result },
                    views: [
                        {
                            type: "kv",
                            label: `Bit ${bit} Inspection`,
                            items: [
                                { label: "bit", value: `${bit}` },
                                { label: "mask", value: toHex32(mask) },
                                { label: "bitCount", value: `${bitCount} (mod 3 = ${mod3})` },
                                { label: "result", value: `${result}`, accent: mod3 !== 0 },
                            ],
                        },
                        {
                            type: "array",
                            label: `nums (highlighted where num & ${toHex32(mask)} != 0)`,
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: hits[idx] ? (mod3 !== 0 ? "found" : "active") : "muted",
                            })),
                        },
                        buildBitGrid(result, bit, bitCounts),
                    ],
                });
            }
        }

        const counts = new Map();
        for (const v of nums) counts.set(v, (counts.get(v) || 0) + 1);

        steps.push({
            title: `Mask overflowed to 0 -> return result = ${result}`,
            note: `All 32 bit positions inspected. Every triplet contributed a multiple of 3; reconstructed \`result = ${result}\`.`,
            vars: { mask: "0x00000000", result },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "return", value: `${result}`, accent: true },
                        { label: "hex (32-bit)", value: toHex32(result) },
                        { label: "time", value: "O(32n) = O(n)" },
                        { label: "space", value: "O(1)" },
                    ],
                },
                {
                    type: "array",
                    label: "nums (single value highlighted)",
                    items: nums.map((v) => ({
                        value: v,
                        state: v === result ? "found" : "muted",
                    })),
                },
                {
                    type: "map",
                    label: "Frequency Verification",
                    entries: [...counts.entries()].map(([k, c]) => ({
                        key: `${k}`,
                        value: `${c}× (${c % 3 === 0 ? "triplet" : "unique"})`,
                        state: c % 3 !== 0 ? "found" : "muted",
                    })),
                },
                buildBitGrid(result, -1, bitCounts),
            ],
        });

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
