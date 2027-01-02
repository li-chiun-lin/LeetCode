import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1590. Make Sum Divisible by P";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        const bands = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 120 : 168, space = width - left - 26;
                let top = 78;
                const layout = bands.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["–"];
                    const size = Math.max(34, ...cells.map(v => String(v).length * 10 + 20));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 82, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 58);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, colors, cols, y } of layout) {
                    pill((left + 20) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, v, colors[i]));
                }
                pill(width / 2, top + 44, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ nums, p }) {
    if (!Number.isInteger(p) || p < 1 || !nums.length || nums.length > 20 ||
        !nums.every(x => Number.isInteger(x) && x > 0)) throw Error("Use 1 to 20 positive integers and a positive divisor.");
    const show = playback(), n = nums.length, right = new Map([[0, -1]]);
    const sum = nums.reduce((a, b) => a + b, 0) % p;
    let acc = 0, best = n, start = 0;
    const rows = (i, rem) => [
        ["Values", nums, nums.map((_, j) => j === i ? "brass" :
            best < n && j >= start && j < start + best ? "teal" : "neutral")],
        ["Mod " + p, ["total " + sum, "prefix " + acc]],
        ["Rem→idx", [...right].map(([r, j]) => r + "→" + j), [...right.keys()].map(r => r === rem ? "brass" : "neutral")],
        ["Shortest", [best === n ? "–" : best], ["emerald"]]
    ];
    show("SEED", "The empty prefix ends at index −1.", rows());
    for (let i = 0; i < n; i++) {
        acc = (acc + nums[i]) % p;
        right.set(acc, i);
        const rem = (acc - sum + p) % p;
        const j = right.get(rem);
        if (j !== undefined && i - j < best) {
            best = i - j;
            start = j + 1;
        }
        show("LOOKUP", "Need " + rem + (j === undefined ? " with no match." : " at index " + j + ", length " + (i - j)), rows(i, rem));
    }
    const result = best === n ? -1 : best;
    return show("COMPLETE", result < 0 ? "Only the whole array works. Return −1." :
        "Minimum removal length = " + result, rows(), result);
}

export default {
    id: 1590, title, stageOnly: true,
    subtitle: "Store the latest index for each prefix remainder to minimize the removal length.",
    fields: [
        {"key":"nums","type":"array","label":"Positive integers","placeholder":"3,1,4,2"},
        {"key":"p","type":"number","label":"Divisor","placeholder":"6"}
    ],
    presets: [
        {"name":"Remove one","input":{"nums":[3,1,4,2],"p":6}},
        {"name":"Remove two","input":{"nums":[6,3,5,2],"p":9}},
        {"name":"Already divisible","input":{"nums":[1,2,3],"p":3}},
        {"name":"Whole array forbidden","input":{"nums":[1,2,3],"p":7}}
    ],
    randomInput() {
        return { nums: Array.from({ length: 6 }, () => 1 + roll(10)), p: 2 + roll(10) };
    },
    code: `class Solution {
public:
    int minSubarray(vector<int>& nums, int p) {
        int n = size(nums);
        int ans = n;
        int sum = accumulate(begin(nums), end(nums), 0LL) % p;
        int acc = 0;
        map<int, int> right;

        right[0] = -1;

        for (int i = 0; i < n; ++i)
        {
            acc = (acc + nums[i]) % p;
            right[acc] = i;
            int rem = (acc - sum + p) % p;

            if (right.count(rem))
                ans = min(ans, i - right[rem]);
        }

        return ans == n ? -1 : ans;
    }
};`.split("\n"),
    trace
};
