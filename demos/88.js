export default {
    id: 88,
    title: "88. Merge Sorted Array",
    subtitle:
        "Merges `nums1` and `nums2` from back to front using `writeIdx`, placing the larger tail element without overwriting unread values.",
    presets: [
        { name: "Example 1", input: { nums1: [1, 2, 3, 0, 0, 0], m: 3, nums2: [2, 5, 6], n: 3 } },
        { name: "Example 2 (Empty nums2)", input: { nums1: [1], m: 1, nums2: [], n: 0 } },
        { name: "Example 3 (m = 0)", input: { nums1: [0], m: 0, nums2: [1], n: 1 } },
        { name: "Interleaved", input: { nums1: [4, 5, 6, 0, 0, 0], m: 3, nums2: [1, 2, 3], n: 3 } },
    ],
    fields: [
        { key: "nums1", label: "nums1 (length m + n)", type: "array", placeholder: "1, 2, 3, 0, 0, 0" },
        { key: "m", label: "m (valid elements in nums1)", type: "number", placeholder: "3" },
        { key: "nums2", label: "nums2 (length n)", type: "array", placeholder: "2, 5, 6" },
        { key: "n", label: "n (elements in nums2)", type: "number", placeholder: "3" },
    ],
    code: [
        "void merge(vector<int>& nums1, int m, vector<int>& nums2, int n) {",
        "    int writeIdx = m + n - 1;",
        "    --m;",
        "    --n;",
        "    while (m >= 0 && n >= 0)",
        "        nums1[writeIdx--] = nums1[m] > nums2[n]",
        "            ? nums1[m--]",
        "            : nums2[n--];",
        "    while (m >= 0)",
        "        nums1[writeIdx--] = nums1[m--];",
        "    while (n >= 0)",
        "        nums1[writeIdx--] = nums2[n--];",
        "}",
    ],
    trace(input) {
        const raw1 = input?.nums1;
        const raw2 = input?.nums2;
        const mInit = input?.m;
        const nInit = input?.n;
        if (!Number.isInteger(mInit) || mInit < 0 || !Number.isInteger(nInit) || nInit < 0) {
            throw new Error("m and n must be non-negative integers.");
        }
        if (mInit + nInit > 16) {
            throw new Error("m + n must be at most 16.");
        }
        if (!Array.isArray(raw1) || raw1.length !== mInit + nInit || !raw1.every((v) => Number.isInteger(v))) {
            throw new Error("nums1 must contain exactly m + n integers.");
        }
        if (!Array.isArray(raw2) || raw2.length !== nInit || !raw2.every((v) => Number.isInteger(v))) {
            throw new Error("nums2 must contain exactly n integers.");
        }

        const nums1 = [...raw1];
        const nums2 = [...raw2];
        let m = mInit;
        let n = nInit;
        let writeIdx = m + n - 1;
        m -= 1;
        n -= 1;
        const steps = [];

        const buildNums1View = (writtenIdx = -1) => {
            const pointers = [];
            if (m >= 0) pointers.push({ index: m, name: "m", position: "top" });
            if (writeIdx >= 0 && writeIdx < nums1.length) {
                pointers.push({ index: writeIdx, name: "writeIdx", position: "bottom", color: "highlight" });
            }
            return {
                type: "array",
                label: "nums1",
                items: nums1.map((v, idx) => {
                    if (idx === writtenIdx) return { value: v, state: "found" };
                    if (idx > writeIdx) return { value: v, state: "highlight" };
                    if (idx === m) return { value: v, state: "active" };
                    if (idx >= mInit && idx <= writeIdx) return { value: v, state: "muted" };
                    return { value: v, state: "default" };
                }),
                pointers,
            };
        };

        const buildNums2View = () => ({
            type: "array",
            label: "nums2",
            items: nums2.map((v, idx) => ({
                value: v,
                state: idx > n ? "muted" : idx === n ? "active" : "default",
            })),
            pointers: n >= 0 ? [{ index: n, name: "n", position: "top" }] : [],
        });

        steps.push({
            title: "Initialize `writeIdx`, `m`, and `n`",
            note: `Start writing at index \`${writeIdx}\`, reading from \`m = ${m}\` and \`n = ${n}\`.`,
            activeLine: 3,
            vars: { writeIdx, m, n },
            views: [
                {
                    type: "kv",
                    label: "Pointers",
                    items: [
                        { label: "writeIdx", value: writeIdx, accent: true },
                        { label: "m", value: m },
                        { label: "n", value: n },
                    ],
                },
                buildNums1View(),
                buildNums2View(),
            ],
        });

        while (m >= 0 && n >= 0) {
            const pickFirst = nums1[m] > nums2[n];
            const val = pickFirst ? nums1[m] : nums2[n];
            const writtenAt = writeIdx;
            nums1[writeIdx] = val;
            writeIdx -= 1;
            if (pickFirst) m -= 1;
            else n -= 1;

            steps.push({
                title: `Write \`${val}\` from ${pickFirst ? "`nums1`" : "`nums2`"} to \`nums1[${writtenAt}]\``,
                note: pickFirst
                    ? `\`nums1[m]\` was larger, so move it to \`nums1[${writtenAt}]\` and decrement \`m\` and \`writeIdx\`.`
                    : `\`nums2[n]\` was larger or equal, so copy it to \`nums1[${writtenAt}]\` and decrement \`n\` and \`writeIdx\`.`,
                activeLine: pickFirst ? 6 : 7,
                vars: { writeIdx, m, n, placed: val },
                views: [
                    {
                        type: "kv",
                        label: "Merge Step",
                        items: [
                            { label: "Placed", value: val, accent: true },
                            { label: "At index", value: writtenAt },
                            { label: "next m", value: m },
                            { label: "next n", value: n },
                        ],
                    },
                    buildNums1View(writtenAt),
                    buildNums2View(),
                ],
            });
        }

        while (m >= 0) {
            const val = nums1[m];
            const writtenAt = writeIdx;
            nums1[writeIdx] = val;
            writeIdx -= 1;
            m -= 1;
            steps.push({
                title: `Copy remaining \`nums1\` element \`${val}\` to index \`${writtenAt}\``,
                note: `\`nums2\` is exhausted; copy remaining \`nums1[m]\` into \`nums1[${writtenAt}]\`.`,
                activeLine: 9,
                vars: { writeIdx, m, n, placed: val },
                views: [
                    {
                        type: "kv",
                        label: "Remaining nums1",
                        items: [
                            { label: "Placed", value: val, accent: true },
                            { label: "At index", value: writtenAt },
                            { label: "next m", value: m },
                        ],
                    },
                    buildNums1View(writtenAt),
                    buildNums2View(),
                ],
            });
        }

        while (n >= 0) {
            const val = nums2[n];
            const writtenAt = writeIdx;
            nums1[writeIdx] = val;
            writeIdx -= 1;
            n -= 1;
            steps.push({
                title: `Copy remaining \`nums2\` element \`${val}\` to index \`${writtenAt}\``,
                note: `\`nums1\` prefix is exhausted; copy remaining \`nums2[n]\` into \`nums1[${writtenAt}]\`.`,
                activeLine: 11,
                vars: { writeIdx, m, n, placed: val },
                views: [
                    {
                        type: "kv",
                        label: "Remaining nums2",
                        items: [
                            { label: "Placed", value: val, accent: true },
                            { label: "At index", value: writtenAt },
                            { label: "next n", value: n },
                        ],
                    },
                    buildNums1View(writtenAt),
                    buildNums2View(),
                ],
            });
        }

        steps.push({
            title: `Merged: [${nums1.join(", ")}]`,
            note: `All \`${mInit + nInit}\` elements are merged in place inside \`nums1\`.`,
            activeLine: 12,
            vars: { resultLength: nums1.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Length", value: nums1.length, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums1 (sorted)",
                    items: nums1.map((v) => ({ value: v, state: "found" })),
                },
            ],
        });

        return steps;
    },
};
