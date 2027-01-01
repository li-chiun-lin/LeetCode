import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "873. Length of Longest Fibonacci Subsequence";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 60;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 103 + 60 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ arr }) {
    if (!arr.every((v, i) => Number.isInteger(v) && v > (arr[i - 1] ?? 0)))
        throw Error("Enter increasing positive integers.");
    const show = playback(), index = new Map(arr.map((v, i) => [v, i]));
    const dp = arr.map(() => new Uint16Array(arr.length).fill(2));
    let best = 0, pair = [];
    for (let j = 1; j < arr.length; j++) {
        for (let i = 0; i < j; i++) {
            const prev = arr[j] - arr[i], k = index.get(prev);
            if (k < i) dp[i][j] = Math.max(dp[i][j], dp[k][i] + 1);
            if (dp[i][j] > best) {
                best = dp[i][j];
                pair = [arr[i], arr[j]];
            }
            show(k < i ? "EXTEND" : "PAIR", k < i ? "Extend the pair ending at k and i." : "No matching value before i.", () => [
                ["i → j", [i, j]], ["End pair", [arr[i], arr[j]], ["indigo", "brass"]],
                ["Need", [prev, k == null ? "absent" : "k = " + k], [k < i ? "teal" : "crimson"]],
                ["Length", [dp[i][j], "Best " + best], ["brass", "teal"]]
            ]);
        }
    }
    const result = best > 2 ? best : 0;
    return show("COMPLETE", result ? "Longest chain · " + best : "No triple found.", () => [
        ["End pair", pair], ["Return", [result], ["emerald"]]
    ], result);
}

export default {
    id: 873, title, stageOnly: true,
    subtitle: "Extend an ending pair only when its missing predecessor occurs earlier.",
    fields: [
        {key: "arr", type: "array", label: "Strictly increasing values", placeholder: "1, 2, 3, 4, 5, 6, 7, 8"}
    ],
    presets: [
        {name: "Long chain", input: {arr: [1, 2, 3, 4, 5, 6, 7, 8]}},
        {name: "No triple", input: {arr: [1, 4, 10]}},
        {name: "Gaps", input: {arr: [1, 3, 7, 11, 12, 14, 18]}}
    ],
    randomInput() {
        let x = 0;
        return { arr: Array.from({ length: 7 }, () => x += 1 + roll(4)) };
    },
    code: `class Solution {
public:
    int lenLongestFibSubseq(vector<int>& arr) {
        int n = arr.size();
        map<int, int> indexMap; // Stores the index of each element in arr

        // Populate the index map for quick lookups
        for (int i = 0; i < n; ++i) {
            indexMap[arr[i]] = i;
        }

        // DP table where dp[i][j] represents the length of the longest Fibonacci-like subsequence ending at indices i and j
        vector<vector<int>> dp(n, vector<int>(n, 2));
        int maxLength = 0;

        // Iterate through all pairs of indices (i, j) where i < j
        for (int j = 1; j < n; ++j) {
            for (int i = 0; i < j; ++i) {
                int prev = arr[j] - arr[i]; // The expected previous number in a Fibonacci-like sequence

                // Check if the previous number exists and is located before index i
                if (indexMap.find(prev) != indexMap.end() && indexMap[prev] < i) {
                    int k = indexMap[prev]; // Get the index of prev
                    dp[i][j] = max(dp[i][j], dp[k][i] + 1);
                }

                // Update the maximum length found so far
                maxLength = max(maxLength, dp[i][j]);
            }
        }

        return maxLength > 2 ? maxLength : 0; // If maxLength is still 2, no valid sequence was found
    }
};`.split("\n"),
    trace
};
