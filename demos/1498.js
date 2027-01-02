import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1498. Number of Subsequences That Satisfy the Given Sum Condition";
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
        const rows = structuredClone(build());
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ nums, target }) {
    if (!nums.every(Number.isInteger) || !Number.isInteger(target)) throw Error("Use integer inputs.");
    const show = playback(), mod = 1000000007, a = [...nums].sort((x, y) => x - y);
    const power = Array(a.length).fill(1);
    for (let i = 1; i < a.length; i++) power[i] = power[i - 1] * 2 % mod;
    let left = 0, right = a.length - 1, total = 0;
    const build = () => [
        ["Sorted", a, a.map((_, i) => i < left || i > right ? "neutral" :
            i === left || i === right ? "brass" : "teal")],
        ["Bounds", ["L=" + left, "R=" + right, "≤ " + target]],
        ["2^i", power, power.map((_, i) => i === right - left ? "teal" : "neutral")],
        ["Total", [total], ["emerald"]]
    ];
    show("SORT", "Precompute powers of two modulo 10⁹+7.", build);
    while (left <= right) {
        const sum = a[left] + a[right];
        if (sum > target) {
            show("SHRINK", sum + " > " + target + ". Decrease R.", build);
            right--;
        } else {
            total = (total + power[right - left]) % mod;
            show("COUNT", sum + " ≤ " + target + ". Add 2^" + (right - left) + " and advance L.", build);
            left++;
        }
    }
    return show("COMPLETE", "The pointers have crossed.", build, total);
}

export default {
    id: 1498, title, stageOnly: true,
    subtitle: "Sort and move two pointers. Fix the minimum and count all choices of optional elements.",
    fields: [
        {"key":"nums","type":"array","label":"Numbers","placeholder":"3,5,6,7"},
        {"key":"target","type":"number","label":"Sum limit","placeholder":"9"}
    ],
    presets: [
        {"name":"Shrink maximum","input":{"nums":[3,5,6,7],"target":9}},
        {"name":"Duplicates","input":{"nums":[6,3,3,8],"target":10}},
        {"name":"None fit","input":{"nums":[4,5],"target":7}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 7 }, () => 1 + roll(10)), target: 5 + roll(12) };
    },
    code: `class Solution {
public:
    int numSubseq(vector<int>& nums, int target) {
        const int MOD = 1e9 + 7;
        int n = nums.size();
        int result = 0;

        // Sort to apply two-pointer technique
        sort(nums.begin(), nums.end());

        // Precompute powers of 2 up to n - 1
        vector<int> power(n, 1);
        for (int i = 1; i < n; ++i)
            power[i] = (power[i - 1] * 2LL) % MOD;

        int left = 0, right = n - 1;

        while (left <= right) {
            if (nums[left] + nums[right] > target) {
                --right;  // Too large, decrease max element
            } else {
                // All subsets between left and right are valid
                result = (result + power[right - left]) % MOD;
                ++left;
            }
        }

        return result;
    }
};`.split("\n"),
    trace
};
