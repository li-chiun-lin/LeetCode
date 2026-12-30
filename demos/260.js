/**
 * Interactive bit-level universal obsidian atelier views for LeetCode #260: Single Number III.
 * Grounded strictly in `0/260. Single Number III.md`:
 *   - unsigned int xorAll = 0; for (int num : nums) xorAll ^= num;
 *   - unsigned int diffBit = (xorAll & (xorAll - 1)) ^ xorAll;
 *   - unsigned int first = 0; for (int num : nums) if (num & diffBit) first ^= num;
 *   - return {(int)first, (int)(first ^ xorAll)};
 */

function toBin32(val) {
    return (val >>> 0).toString(2).padStart(32, "0");
}

function toHex32(val) {
    return "0x" + (val >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

function chooseBitWidth(nums) {
    const hasNeg = nums.some((n) => n < 0);
    if (hasNeg) return 32;
    const maxVal = nums.reduce((m, n) => Math.max(m, n), 0);
    if (maxVal <= 0xff) return 8;
    if (maxVal <= 0xffff) return 16;
    return 32;
}

function makeBitRows(rowsSpec, width, highlightBitPos = null) {
    const makeBlock = (hi, lo, label) => {
        const headers = [];
        for (let pos = hi; pos >= lo; pos -= 1) headers.push(`b${pos}`);
        const rowHeaders = rowsSpec.map((r) => r.name);
        const rows = rowsSpec.map((r) => {
            const bits = toBin32(r.val);
            const slice = [];
            for (let pos = hi; pos >= lo; pos -= 1) {
                slice.push(bits[31 - pos]);
            }
            return slice;
        });
        const states = rowsSpec.map((r) => {
            const bits = toBin32(r.val);
            const rowStates = [];
            for (let pos = hi; pos >= lo; pos -= 1) {
                const bit = bits[31 - pos];
                if (highlightBitPos === pos) {
                    rowStates.push(bit === "1" ? "found" : "removed");
                } else {
                    rowStates.push(bit === "1" ? r.oneState || "active" : "default");
                }
            }
            return rowStates;
        });
        return { type: "grid", label, colHeaders: headers, rowHeaders, rows, states };
    };

    if (width <= 16) return [makeBlock(width - 1, 0, `${width}-bit view`)];
    return [makeBlock(31, 16, "Upper 16 bits (b31..b16)"), makeBlock(15, 0, "Lower 16 bits (b15..b0)")];
}

function validateNums(input) {
    const nums = input?.nums;
    if (!Array.isArray(nums) || nums.length < 2 || nums.length % 2 !== 0) {
        throw new Error("nums must contain an even number of integers (at least 2).");
    }
    if (nums.length > 20) {
        throw new Error("Please enter at most 20 integers in nums.");
    }
    if (!nums.every((x) => Number.isInteger(x) && x >= -2147483648 && x <= 2147483647)) {
        throw new Error("All elements in nums must be 32-bit signed integers.");
    }
    const freq = new Map();
    for (const x of nums) freq.set(x, (freq.get(x) ?? 0) + 1);
    const singles = [...freq.values()].filter((c) => c === 1).length;
    const allValidCounts = [...freq.values()].every((c) => c === 1 || c === 2);
    if (singles !== 2 || !allValidCounts) {
        throw new Error("Exactly two elements must appear once and all others must appear exactly twice.");
    }
    return nums;
}

export default {
    id: 260,
    title: "260. Single Number III",
    subtitle: "XORs all numbers to isolate `a ^ b`, extracts the lowest differing bit, and partitions into two XOR groups in `O(1)` space.",
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 1, 3, 2, 5] } },
        { name: "With Negative", input: { nums: [-1, 0] } },
        { name: "Larger Values", input: { nums: [4, 1, 2, 1, 2, 9] } },
        { name: "Unordered Pairs", input: { nums: [7, 12, 5, 7, 14, 5] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (two unique integers, all others in pairs)",
            type: "array",
            placeholder: "1, 2, 1, 3, 2, 5",
        },
    ],
    randomInput() {
        const pairCount = 2 + Math.floor(Math.random() * 3);
        const pool = new Set();
        while (pool.size < pairCount + 2) {
            pool.add(Math.floor(Math.random() * 30) + 1);
        }
        const unique = [...pool];
        const nums = [unique[0], unique[1]];
        for (let i = 2; i < unique.length; i += 1) {
            nums.push(unique[i], unique[i]);
        }
        for (let i = nums.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [nums[i], nums[j]] = [nums[j], nums[i]];
        }
        return { nums };
    },
    code: [
        "vector<int> singleNumber(vector<int>& nums) {",
        "    unsigned int xorAll = 0;",
        "",
        "    for (int num : nums)",
        "        xorAll ^= num;",
        "",
        "    unsigned int diffBit = (xorAll & (xorAll - 1)) ^ xorAll;",
        "    unsigned int first = 0;",
        "",
        "    for (int num : nums)",
        "        if (num & diffBit)",
        "            first ^= num;",
        "",
        "    return {(int)first, (int)(first ^ xorAll)};",
        "}",
    ],
    trace(input) {
        const nums = validateNums(input);
        const width = chooseBitWidth(nums);
        const steps = [];

        let xorAll = 0;
        steps.push({
            title: "Initialize xorAll = 0",
            note: "Pass 1: XOR every element in `nums` so all duplicate pairs cancel out.",
            vars: { pass: 1, xorAll: toHex32(xorAll) },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "phase", value: "Pass 1 (XOR all)" },
                        { label: "xorAll", value: "0", accent: true },
                        { label: "diffBit", value: "-" },
                        { label: "first", value: "-" },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: nums.map((v) => ({ value: String(v), state: "default" })),
                },
                ...makeBitRows([{ name: "xorAll", val: xorAll }], width),
            ],
        });

        for (let i = 0; i < nums.length; i += 1) {
            const val = nums[i];
            const prev = xorAll;
            xorAll = (xorAll ^ (val >>> 0)) >>> 0;
            steps.push({
                title: `Pass 1 [${i}]: xorAll ^= ${val} -> ${xorAll}`,
                note: `Running XOR: \`${toHex32(prev)} ^ ${toHex32(val)} = ${toHex32(xorAll)}\`.`,
                vars: { pass: 1, i, num: val, xorAll: toHex32(xorAll) },
                views: [
                    {
                        type: "kv",
                        label: "State",
                        items: [
                            { label: "phase", value: `Pass 1 (i = ${i})` },
                            { label: "num", value: String(val) },
                            { label: "xorAll", value: `${xorAll | 0} (${toHex32(xorAll)})`, accent: true },
                            { label: "diffBit", value: "-" },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums",
                        items: nums.map((v, idx) => ({ value: String(v), state: idx === i ? "active" : idx < i ? "muted" : "default" })),
                        pointers: [{ index: i, name: "num", color: "accent" }],
                    },
                    ...makeBitRows(
                        [
                            { name: "num", val: val >>> 0, oneState: "highlight" },
                            { name: "xorAll", val: xorAll, oneState: "active" },
                        ],
                        width
                    ),
                ],
            });
        }

        // Isolate lowest set bit
        const cleared = (xorAll & ((xorAll - 1) >>> 0)) >>> 0;
        const diffBit = (cleared ^ xorAll) >>> 0;
        const bitPos = 31 - Math.clz32(diffBit);

        steps.push({
            title: `Isolate diffBit = 2^${bitPos} (${diffBit})`,
            note: `\`xorAll & (xorAll - 1)\` clears bit \`b${bitPos}\`; XORing back with \`xorAll\` isolates only \`b${bitPos}\`.`,
            vars: { xorAll: toHex32(xorAll), diffBit: toHex32(diffBit), bitPos },
            views: [
                {
                    type: "kv",
                    label: "Lowest Differing Bit",
                    items: [
                        { label: "xorAll", value: `${xorAll | 0} (${toHex32(xorAll)})` },
                        { label: "xorAll & (xorAll - 1)", value: `${toHex32(cleared)}` },
                        { label: "diffBit", value: `${diffBit} (b${bitPos})`, accent: true },
                        { label: "meaning", value: "a and b differ here" },
                    ],
                },
                ...makeBitRows(
                    [
                        { name: "xorAll", val: xorAll, oneState: "active" },
                        { name: "cleared", val: cleared, oneState: "highlight" },
                        { name: "diffBit", val: diffBit, oneState: "found" },
                    ],
                    width,
                    bitPos
                ),
            ],
        });

        let first = 0;
        for (let i = 0; i < nums.length; i += 1) {
            const val = nums[i];
            const inGroup = ((val >>> 0) & diffBit) !== 0;
            if (inGroup) first = (first ^ (val >>> 0)) >>> 0;

            steps.push({
                title: inGroup ? `Pass 2 [${i}]: ${val} matches b${bitPos} -> first ^= ${val}` : `Pass 2 [${i}]: ${val} skips (b${bitPos} == 0)`,
                note: inGroup ? `\`${val} & diffBit != 0\`, so include \`${val}\` in \`first\`.` : `\`${val} & diffBit == 0\`, so \`${val}\` belongs to the second group.`,
                vars: { pass: 2, i, num: val, inGroup, first: first | 0 },
                views: [
                    {
                        type: "kv",
                        label: "Partitioning Pass",
                        items: [
                            { label: "phase", value: `Pass 2 (i = ${i})` },
                            { label: "diffBit", value: `b${bitPos} (${diffBit})` },
                            { label: "num & diffBit", value: inGroup ? "non-zero (group 1)" : "0 (group 2)" },
                            { label: "first", value: `${first | 0} (${toHex32(first)})`, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums (green = b" + bitPos + " is 1)",
                        items: nums.map((v, idx) => {
                            const g1 = ((v >>> 0) & diffBit) !== 0;
                            if (idx === i) return { value: String(v), state: g1 ? "found" : "highlight" };
                            if (idx < i) return { value: String(v), state: g1 ? "active" : "muted" };
                            return { value: String(v), state: "default" };
                        }),
                        pointers: [{ index: i, name: "num", color: inGroup ? "found" : "muted" }],
                    },
                    ...makeBitRows(
                        [
                            { name: "num", val: val >>> 0, oneState: "highlight" },
                            { name: "diffBit", val: diffBit, oneState: "found" },
                            { name: "first", val: first, oneState: "active" },
                        ],
                        width,
                        bitPos
                    ),
                ],
            });
        }

        const firstSigned = first | 0;
        const secondSigned = ((first ^ xorAll) >>> 0) | 0;
        steps.push({
            title: `Complete: return {${firstSigned}, ${secondSigned}}`,
            note: `Second unique value is \`first ^ xorAll = ${firstSigned} ^ (${xorAll | 0}) = ${secondSigned}\`.`,
            vars: { first: firstSigned, second: secondSigned },
            views: [
                {
                    type: "kv",
                    label: "Return Pair",
                    items: [
                        { label: "first", value: String(firstSigned), accent: true },
                        { label: "first ^ xorAll", value: String(secondSigned), accent: true },
                        { label: "return", value: `{${firstSigned}, ${secondSigned}}`, accent: true },
                        { label: "space", value: "O(1)" },
                    ],
                },
                {
                    type: "array",
                    label: "Unique Elements Found",
                    items: nums.map((v) => ({
                        value: String(v),
                        state: v === firstSigned || v === secondSigned ? "found" : "muted",
                    })),
                },
                ...makeBitRows(
                    [
                        { name: "first", val: first, oneState: "found" },
                        { name: "xorAll", val: xorAll, oneState: "active" },
                        { name: "second", val: secondSigned >>> 0, oneState: "found" },
                    ],
                    width,
                    bitPos
                ),
            ],
        });

        Object.assign(steps.at(-1), { result: [firstSigned, secondSigned], computationComplete: true });
        return steps;
    },
};
