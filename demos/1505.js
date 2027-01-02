import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1505. Minimum Possible Integer After at Most K Adjacent Swaps On Digits";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ num, k }, window) {
    if (!/^\d+$/.test(num) || !Number.isInteger(k) || k < 0) throw Error("Enter digits and a nonnegative swap budget.");
    const show = playback(window ? "Window shift" : "Digit search");
    const a = [...num];
    function build(i, budget, p) {
        return () => [
            ["Digits", a, a.map((_, j) => j === p ? "brass" : j < i ? "emerald" : j <= i + budget ? "teal" : "neutral")],
            ["Fixed", a.slice(0, i), "emerald"],
            ["Swaps", [budget + " left"], "indigo"]
        ];
    }
    function remove(s, budget) {
        const i = a.length - s.length;
        if (budget <= 0) return s;
        if (budget >= s.length * (s.length + 1) / 2) {
            if (s.length) show("SORT", "Enough swaps to sort the entire suffix.", build(i, budget));
            return [...s].sort().join("");
        }
        for (let d = 0; d <= 9; d++) {
            const p = s.indexOf(String(d));
            if (p < 0 || p > budget) continue;
            show("SELECT", "First reachable digit from 0 through 9 is " + d, build(i, budget, i + p));
            a.splice(i, 0, ...a.splice(i + p, 1));
            show("REMOVE", "Fix " + d + " for " + p + " swaps.", build(i + 1, budget - p));
            return s[p] + remove(s.slice(0, p) + s.slice(p + 1), budget - p);
        }
        return s;
    }
    function dfs(i, budget) {
        if (!budget || i === a.length) return;
        let p = i;
        for (let j = i + 1; j < Math.min(i + budget + 1, a.length); j++)
            if (a[p] > a[j]) p = j;
        const digit = a[p];
        show("MINIMUM", "Leftmost minimum in teal window is " + digit, build(i, budget, p));
        for (let j = p; j > i; j--) a[j] = a[j - 1];
        a[i] = digit;
        show("SHIFT", "Move " + digit + " left by " + (p - i), build(i + 1, budget - (p - i)));
        dfs(i + 1, budget - (p - i));
    }
    if (window) dfs(0, k);
    const result = window ? a.join("") : remove(num, k);
    return show("COMPLETE", "Smallest digit sequence", () => [["Input", [...num]], ["Minimum", [...result], "emerald"]], result);
}

export default {
    id: 1505, title, stageOnly: true,
    subtitle: "Bring the smallest reachable digit to the front and spend one swap per position.",
    fields: [
        {"key":"num","type":"text","label":"Digits","placeholder":"4321"},
        {"key":"k","type":"number","label":"Swap budget","placeholder":"4"}
    ],
    presets: [
        {"name":"Descending","input":{"num":"4321","k":4}},
        {"name":"Leading zero","input":{"num":"100","k":1}},
        {"name":"Full sort","input":{"num":"321","k":6}},
        {"name":"No swaps","input":{"num":"312","k":0}}
    ],
    randomInput() {
        return { num: String(10000 + roll(90000)), k: roll(11) };
    },
    approaches: [
        { name: "Greedy digit search and removal", stageOnly: true, trace: input => trace(input, false), code: `class Solution {
public:
    string minInteger(string num, int k) {
        if (k <= 0)
            return num;

        int n = size(num);

        if (k >= n * (n + 1) / 2)
        {
            sort(begin(num), end(num));
            return num;
        }

        for (int d = 0; d <= 9; ++d)
        {
            int p = num.find('0' + d);

            if (p >= 0 && p <= k)
                return num[p] + minInteger(num.substr(0, p) + num.substr(p + 1), k - p);
        }
        
        return num;
    }
};`.split("\n") },
        { name: "Recursive minimum shift", stageOnly: true, trace: input => trace(input, true), code: `class Solution {
public:
    string minInteger(string num, int k) {
        int n = size(num);

        function<void(int, int)> dfs = [&](int i, int k)
        {
            if (k == 0 || i == n)
                return ;

            char min_char = num[i];
            int min_idx = i;

            // find the smallest digit reachable by k steps, 
            for (int j = i + 1; j < min(i + k + 1, n); ++j)
                if (min_char > num[j])
                {
                    min_char = num[j];
                    min_idx = j;
                }

            // shift 
            for (int j = min_idx; j > i; --j)
                num[j] = num[j - 1];

            // set the smallest digit
            num[i] = min_char;

            // process next position
            dfs(i + 1, k - (min_idx - i));
        };

        dfs(0, k);

        return num;
    }
};`.split("\n") }
    ]
};
