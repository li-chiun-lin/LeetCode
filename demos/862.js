import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "862. Shortest Subarray with Sum at Least K";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 100 : 158;
                let y = 72;
                const bands = state.rows.map(([label, values, tones = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const span = width - left - 24;
                    const size = Math.max(36, ...cells.map(v => 20 + String(v).length * 8));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(span / size)));
                    const top = y;
                    y += 46 * Math.ceil(cells.length / cols) + 8;
                    return { label, cells, tones, top, cols, pitch: span / cols };
                });
                const svg = createAtelierCanvas(width, y + 74, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 116, 33, 196, 28, state.caption, TONES.indigo);
                drawCard(svg, 14, 58, width - 28, y - 52);
                for (const { label, cells, tones, top, cols, pitch } of bands) {
                    drawPill(svg, left / 2 + 9, top + 21, left - 28, 30, label, TONES.indigo);
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        const cy = top + Math.floor(i / cols) * 46 + 21;
                        drawPill(svg, x, cy, Math.min(240, pitch - 4), 36, v, {
                            ...TONES[tones[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, y + 39, width - 30, 40, note, {
                    ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ nums, k }) {
    const show = playback(), prefix = [], deque = [];
    let best = nums.length + 1, head = 0, i = 0, end = -1;
    for (const v of nums) prefix.push((prefix.at(-1) ?? 0) + v);
    function build() {
        const first = Math.max(0, i - 7);
        const sums = prefix.slice(first, i + 1);
        const indices = deque.slice(Math.max(head, deque.length - 8));
        return { caption: "Sum ≥ " + k, rows: [
            ["Index", sums.map((_, j) => first + j), sums.map((_, j) => first + j === i ? "brass" : "neutral")],
            ["Numbers", nums.slice(first, i + 1), sums.map((_, j) => first+j <= end && first+j > end-best ? "emerald" : "neutral")],
            ["Prefix", sums, sums.map((_, j) => indices.includes(first+j) ? "teal" : "neutral")],
            ["Deque", indices, indices.map(() => "teal")],
            ["Shortest", [end < 0 ? "—" : best], ["emerald"]]
        ] };
    }
    function consider(length) {
        if (length < best) {
            best = length;
            end = i;
        }
    }
    for (; i < nums.length; i++) {
        if (prefix[i] >= k) consider(i + 1);
        while (head < deque.length && prefix[i] - prefix[deque[head]] >= k) {
            const start = deque[head++];
            consider(i - start);
            show("POP FRONT", "Valid window from " + (start + 1) + " through " + i, build);
        }
        while (head < deque.length && prefix[i] <= prefix[deque.at(-1)]) {
            deque.pop();
            show("POP BACK", "A later, smaller or equal prefix gives a shorter window.", build);
        }
        deque.push(i);
        show("APPEND", "Store index " + i + " with prefix sum " + prefix[i], build);
    }
    i = end < 0 ? nums.length - 1 : end;
    return show("COMPLETE", end < 0 ? "No qualifying window." : "Shortest length · " + best,
        build, best <= nums.length ? best : -1);
}

export default {
    id: 862, title, stageOnly: true,
    subtitle: "Keep increasing prefix sums in a deque. Remove valid starts from the front and dominated sums from the back.",
    fields: [
        { key: "nums", type: "array", label: "Numbers", placeholder: "2,-1,2" },
        { key: "k", type: "number", label: "Minimum sum", placeholder: "3" }
    ],
    presets: [
        { name: "Negative dip", input: { nums: [2,-1,2], k: 3 } },
        { name: "Shorter suffix", input: { nums: [84,-37,32,40,95], k: 167 } },
        { name: "Out of reach", input: { nums: [1,2], k: 4 } }
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => roll(13) - 5), k: 1 + roll(15) };
    },
    code: `class Solution {
public:
    int shortestSubarray(vector<int>& nums, int k) {
        int n = nums.size();               // Length of the input array
        int result = n + 1;                // Initialize the answer to a value larger than any possible subarray length
        deque<int> dq;                     // Deque to store indices for prefix sums
        vector<long long> prefixSum(n);    // Prefix sum array (using long long to avoid overflow)

        // Compute the prefix sum
        prefixSum[0] = nums[0];
        for (int i = 1; i < n; ++i)
            prefixSum[i] = prefixSum[i - 1] + nums[i];

        for (int i = 0; i < n; ++i) {
            // Check if the current prefix sum itself is enough
            if (prefixSum[i] >= k)
                result = min(result, i + 1); // Update result with the subarray length from the start to \`i\`

            // Remove indices from the front of the deque if they form valid subarrays with sum >= k
            while (!dq.empty() && prefixSum[i] - prefixSum[dq.front()] >= k) {
                result = min(result, i - dq.front());
                dq.pop_front(); // Remove the index as it's processed
            }

            // Maintain the deque in increasing order of prefix sums
            while (!dq.empty() && prefixSum[i] <= prefixSum[dq.back()])
                dq.pop_back();

            // Add the current index to the deque
            dq.push_back(i);
        }

        // Return the result, or -1 if no valid subarray was found
        return result <= n ? result : -1;
    }
};`.split("\n"),
    trace
};
