function fmtBound(val) {
    if (val === -Infinity) return "-∞";
    if (val === Infinity) return "+∞";
    return String(val);
}

function isSortedAsc(arr) {
    for (let i = 1; i < arr.length; i += 1) {
        if (arr[i] < arr[i - 1]) return false;
    }
    return true;
}

function buildPartitionItems(arr, cut, stateLeft = "active") {
    return arr.map((v, idx) => ({
        value: v,
        state: idx < cut ? stateLeft : "default",
    }));
}

export default {
    id: 4,
    title: "4. Median of Two Sorted Arrays — Partition Binary Search",
    subtitle:
        "Binary-searches `cut1` on the shorter array so the left partition holds `halfLen` $= \\lfloor(len_1 + len_2)/2\\rfloor$ elements with `leftMax1 <= rightMin2` and `leftMax2 <= rightMin1`.",
    presets: [
        { name: "Odd Total", input: { nums1: [1, 3], nums2: [2] } },
        { name: "Even Total", input: { nums1: [1, 2], nums2: [3, 4] } },
        { name: "Swap Shorter", input: { nums1: [2, 4, 6, 8, 10], nums2: [1, 3] } },
        { name: "Boundary Split", input: { nums1: [1, 2], nums2: [3, 4, 5, 6] } },
    ],
    fields: [
        { key: "nums1", label: "nums1 (sorted integers)", type: "array", placeholder: "1, 3" },
        { key: "nums2", label: "nums2 (sorted integers)", type: "array", placeholder: "2" },
    ],
    code: [
        "if (len1 > len2) return findMedianSortedArrays(nums2, nums1);",
        "int left = 0, right = len1, halfLen = (len1 + len2) / 2;",
        "while (left <= right) {",
        "    int cut1 = left + (right - left) / 2, cut2 = halfLen - cut1;",
        "    int leftMax1 = cut1 == 0 ? INT_MIN : nums1[cut1 - 1];",
        "    int leftMax2 = cut2 == 0 ? INT_MIN : nums2[cut2 - 1];",
        "    int rightMin1 = cut1 == len1 ? INT_MAX : nums1[cut1];",
        "    int rightMin2 = cut2 == len2 ? INT_MAX : nums2[cut2];",
        "    if (leftMax1 > rightMin2) right = cut1 - 1;",
        "    else if (leftMax2 > rightMin1) left = cut1 + 1;",
        "    else return (len1 + len2) % 2 ? min(rightMin1, rightMin2)",
        "        : ((double)max(leftMax1, leftMax2) + min(rightMin1, rightMin2)) / 2;",
        "}",
    ],
    trace(input) {
        let a = input?.nums1;
        let b = input?.nums2;
        if (!Array.isArray(a) || !Array.isArray(b) || a.length + b.length === 0) {
            throw new Error("At least one array must be non-empty.");
        }
        if (a.length > 20 || b.length > 20) {
            throw new Error("Please enter at most 20 elements per array.");
        }
        if (!a.every((x) => Number.isInteger(x)) || !b.every((x) => Number.isInteger(x))) {
            throw new Error("All array elements must be integers.");
        }
        if (!isSortedAsc(a) || !isSortedAsc(b)) {
            throw new Error("Both nums1 and nums2 must be sorted in non-decreasing order.");
        }

        const steps = [];
        let swapped = false;
        if (a.length > b.length) {
            [a, b] = [b, a];
            swapped = true;
            steps.push({
                title: "Swap `nums1` and `nums2` so `len1 <= len2`",
                note: "Since `len1 > len2`, recurse on `(nums2, nums1)` so binary search runs on the shorter array of length `len1` $= " + a.length + "$.",
                activeLine: 0,
                vars: { len1: a.length, len2: b.length },
                views: [
                    {
                        type: "kv",
                        label: "Setup",
                        items: [
                            { label: "Swapped?", value: "Yes", accent: true },
                            { label: "len1 (shorter)", value: a.length },
                            { label: "len2", value: b.length },
                        ],
                    },
                    { type: "array", label: "nums1 (now shorter)", items: a },
                    { type: "array", label: "nums2", items: b },
                ],
            });
        }

        const len1 = a.length;
        const len2 = b.length;
        const halfLen = Math.floor((len1 + len2) / 2);
        let left = 0;
        let right = len1;

        steps.push({
            title: "Initialize binary search range `[left, right] = [0, " + len1 + "]`",
            note: "Total elements `len1 + len2` $= " + (len1 + len2) + "$, so left partition size is `halfLen` $= \\lfloor(" + len1 + " + " + len2 + ")/2\\rfloor = " + halfLen + "$.",
            activeLine: 1,
            vars: { left, right, halfLen, swapped: String(swapped) },
            views: [
                {
                    type: "kv",
                    label: "Partition Target",
                    items: [
                        { label: "[left, right]", value: `[${left}, ${right}]` },
                        { label: "halfLen", value: halfLen, accent: true },
                        { label: "len1 + len2", value: len1 + len2 },
                    ],
                },
                { type: "array", label: "nums1", items: a },
                { type: "array", label: "nums2", items: b },
            ],
        });

        while (left <= right) {
            const cut1 = Math.floor((left + right) / 2);
            const cut2 = halfLen - cut1;
            const leftMax1 = cut1 === 0 ? -Infinity : a[cut1 - 1];
            const leftMax2 = cut2 === 0 ? -Infinity : b[cut2 - 1];
            const rightMin1 = cut1 === len1 ? Infinity : a[cut1];
            const rightMin2 = cut2 === len2 ? Infinity : b[cut2];

            const ptr1 = [];
            if (cut1 > 0) ptr1.push({ index: cut1 - 1, name: "leftMax1", position: "top" });
            if (cut1 < len1) ptr1.push({ index: cut1, name: "rightMin1", position: "bottom" });

            const ptr2 = [];
            if (cut2 > 0) ptr2.push({ index: cut2 - 1, name: "leftMax2", position: "top" });
            if (cut2 < len2) ptr2.push({ index: cut2, name: "rightMin2", position: "bottom" });

            if (leftMax1 > rightMin2) {
                const nextRight = cut1 - 1;
                steps.push({
                    title: "Cut `(cut1=" + cut1 + ", cut2=" + cut2 + ")`: `leftMax1 > rightMin2` — Move left",
                    note: "`leftMax1` $= " + fmtBound(leftMax1) + " >$ `rightMin2` $= " + fmtBound(rightMin2) + "$, so `cut1` is too large. Shrink `right = cut1 - 1 = " + nextRight + "`.",
                    activeLine: 8,
                    vars: { left, right, cut1, cut2, leftMax1: fmtBound(leftMax1), rightMin2: fmtBound(rightMin2) },
                    views: [
                        {
                            type: "kv",
                            label: "Cut Evaluation",
                            items: [
                                { label: "cut1 / cut2", value: `${cut1} / ${cut2}` },
                                { label: "leftMax1 | rightMin1", value: `${fmtBound(leftMax1)} | ${fmtBound(rightMin1)}` },
                                { label: "leftMax2 | rightMin2", value: `${fmtBound(leftMax2)} | ${fmtBound(rightMin2)}` },
                                { label: "Decision", value: "right = cut1 - 1", accent: true },
                            ],
                        },
                        { type: "array", label: "nums1 (left partition)", items: buildPartitionItems(a, cut1, "highlight"), pointers: ptr1 },
                        { type: "array", label: "nums2 (left partition)", items: buildPartitionItems(b, cut2, "active"), pointers: ptr2 },
                    ],
                });
                right = nextRight;
            } else if (leftMax2 > rightMin1) {
                const nextLeft = cut1 + 1;
                steps.push({
                    title: "Cut `(cut1=" + cut1 + ", cut2=" + cut2 + ")`: `leftMax2 > rightMin1` — Move right",
                    note: "`leftMax2` $= " + fmtBound(leftMax2) + " >$ `rightMin1` $= " + fmtBound(rightMin1) + "$, so `cut1` is too small. Advance `left = cut1 + 1 = " + nextLeft + "`.",
                    activeLine: 9,
                    vars: { left, right, cut1, cut2, leftMax2: fmtBound(leftMax2), rightMin1: fmtBound(rightMin1) },
                    views: [
                        {
                            type: "kv",
                            label: "Cut Evaluation",
                            items: [
                                { label: "cut1 / cut2", value: `${cut1} / ${cut2}` },
                                { label: "leftMax1 | rightMin1", value: `${fmtBound(leftMax1)} | ${fmtBound(rightMin1)}` },
                                { label: "leftMax2 | rightMin2", value: `${fmtBound(leftMax2)} | ${fmtBound(rightMin2)}` },
                                { label: "Decision", value: "left = cut1 + 1", accent: true },
                            ],
                        },
                        { type: "array", label: "nums1 (left partition)", items: buildPartitionItems(a, cut1, "active"), pointers: ptr1 },
                        { type: "array", label: "nums2 (left partition)", items: buildPartitionItems(b, cut2, "highlight"), pointers: ptr2 },
                    ],
                });
                left = nextLeft;
            } else {
                const isOdd = (len1 + len2) % 2 === 1;
                const median = isOdd
                    ? Math.min(rightMin1, rightMin2)
                    : (Math.max(leftMax1, leftMax2) + Math.min(rightMin1, rightMin2)) / 2;
                const formulaNote = isOdd
                    ? "Total length is odd, so median $= \\min(" + fmtBound(rightMin1) + ", " + fmtBound(rightMin2) + ") = " + median + "$."
                    : "Total length is even, so median $= (\\max(" + fmtBound(leftMax1) + ", " + fmtBound(leftMax2) + ") + \\min(" + fmtBound(rightMin1) + ", " + fmtBound(rightMin2) + ")) / 2 = " + median + "$.";

                steps.push({
                    title: "Valid Partition Found — Median `= " + median + "`",
                    note: "`leftMax1 <= rightMin2` and `leftMax2 <= rightMin1` both hold at `(cut1=" + cut1 + ", cut2=" + cut2 + ")`. " + formulaNote,
                    activeLine: 10,
                    vars: {
                        cut1,
                        cut2,
                        leftMax1: fmtBound(leftMax1),
                        rightMin1: fmtBound(rightMin1),
                        leftMax2: fmtBound(leftMax2),
                        rightMin2: fmtBound(rightMin2),
                        median,
                    },
                    views: [
                        {
                            type: "kv",
                            label: "Valid Partition",
                            items: [
                                { label: "cut1 / cut2", value: `${cut1} / ${cut2}` },
                                { label: "max(leftMax1, leftMax2)", value: fmtBound(Math.max(leftMax1, leftMax2)) },
                                { label: "min(rightMin1, rightMin2)", value: fmtBound(Math.min(rightMin1, rightMin2)) },
                                { label: "Median", value: median, accent: true },
                            ],
                        },
                        { type: "array", label: "nums1 (green = left partition)", items: buildPartitionItems(a, cut1, "found"), pointers: ptr1 },
                        { type: "array", label: "nums2 (green = left partition)", items: buildPartitionItems(b, cut2, "found"), pointers: ptr2 },
                    ],
                });
                return steps;
            }
        }

        return steps;
    },
};
