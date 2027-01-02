import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1524. Number of Sub-arrays With Odd Sum";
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
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = cells.reduce((w, v) => Math.max(w, String(v).length * 10 + 22), mobile ? 32 : 46);
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 8;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const limit = Math.floor((w - 10) / 6);
                    const text = String(value).length > limit ? String(value).slice(0, limit - 1) + "…" : String(value);
                    drawPill(svg, x, y, w, h, text, {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 10, mobile ? 14 : 17)
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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
    const show = playback();
    if (arr.some(x => !Number.isInteger(x) || x < 0)) throw Error("Use nonnegative integers.");
    const parity = [0], counts = [0, 0];
    let count = 0, active = 0;
    const build = () => [
        ["Values", ["∅", ...arr]],
        ["Parity", Array.from({ length: arr.length + 1 }, (_, k) => parity[k] ?? "·"),
            parity.map((p, k) => k === active ? "brass" : k < active && p !== parity[active] ? "teal" : "neutral")],
        ["Seen", ["Even " + counts[0], "Odd " + counts[1]]],
        ["Pairs", [count], ["emerald"]]
    ];
    show("EMPTY", "The empty prefix is even (0).", build);
    for (let i = 0; i < arr.length; ++i) {
        parity.push((parity[i] + arr[i]) % 2);
        active = i + 1;
        show("PREFIX", "(" + parity[i] + " + " + arr[i] + ") mod 2 = " + parity[active], build);
    }
    for (active = 0; active < parity.length; ++active) {
        const p = parity[active], add = counts[1 - p];
        count += add;
        ++counts[p];
        show("PAIR", "Add " + add + " earlier " + (p ? "even" : "odd") + " prefixes in teal.", build);
    }
    const result = count % 1000000007;
    return show("COMPLETE", "Odd sums modulo 1,000,000,007 = " + result, build, result);
}

export default {
    id: 1524, title, stageOnly: true,
    subtitle: "Pair each prefix with earlier prefixes of opposite parity.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"1,3,5"}
    ],
    presets: [
        {"name":"All odd","input":{"arr":[1,3,5]}},
        {"name":"All even","input":{"arr":[2,4,6]}},
        {"name":"Mixed","input":{"arr":[1,2,3,4,5,6]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => 1 + roll(9)) };
    },
    code: `class Solution {
public:
    int numOfSubarrays(vector<int>& arr) {
        int n = arr.size();
        int mod = 1e9 + 7;
        vector<int> prefixSumParity(n + 1, 0);

        // Compute prefix sum parity (odd/even only)
        for (int i = 0; i < n; ++i) {
            prefixSumParity[i + 1] = (prefixSumParity[i] + arr[i]) % 2;
        }

        long long count = 0;
        int prefixCount[2] = {0}; // prefixCount[0]: even count, prefixCount[1]: odd count

        // Iterate through prefix sum parity values
        for (int i = 0; i <= n; ++i) {
            // If current prefix sum is odd, add the count of even prefix sums
            // If current prefix sum is even, add the count of odd prefix sums
            count += prefixCount[1 - prefixSumParity[i]];

            // Increment the count of current parity prefix sum
            ++prefixCount[prefixSumParity[i]];
        }

        return count % mod;
    }
};`.split("\n"),
    trace
};
