import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1534. Count Good Triplets";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 114 : 164;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = []]) => {
                    if (!cells.length) cells = ["–"];
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 23;
                    top += 46 * Math.ceil(cells.length / columns) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const fontSize = Math.min(mobile ? 14 : 17, (w - 14) / (0.63 * String(value).length));
                    drawPill(svg, x, y, w, h, String(value), { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) Object.assign(step, { result, computationComplete: true });
        steps.push(step);
        return steps;
    };
}

function trace({ arr, a, b, c }) {
    const show = playback();
    let count = 0;
    function test(i, j, k, gaps, pass) {
        const names = ["i–j", "j–k", "i–k"], limits = [a, b, c];
        show(pass ? "COUNT" : k == null ? "SKIP PAIR" : "REJECT",
            pass ? "All three distances fit." : names[gaps.length - 1] + " exceeds its limit.", () => [
                ["Array", arr, arr.map((_, p) => p === i ? "brass" : p === j ? "teal" : p === k ? "indigo" : "neutral")],
                ["Indices", ["i=" + i, "j=" + j, "k=" + (k ?? "–")], ["brass", "teal", "indigo"]],
                ["Pairs", names],
                ["Gap/limit", limits.map((v, p) => (gaps[p] ?? "–") + "/" + v),
                    gaps.map((x, p) => x <= limits[p] ? "emerald" : "crimson")],
                ["Good", [count]]
            ]);
    }
    for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
            const x = Math.abs(arr[i] - arr[j]);
            if (x > a) {
                test(i, j, null, [x], false);
                continue;
            }
            for (let k = j + 1; k < arr.length; k++) {
                const y = Math.abs(arr[j] - arr[k]);
                if (y > b) {
                    test(i, j, k, [x, y], false);
                    continue;
                }
                const z = Math.abs(arr[i] - arr[k]);
                if (z <= c) count++;
                test(i, j, k, [x, y, z], z <= c);
            }
        }
    }
    return show("TOTAL", "Good index triples = " + count, () => [
        ["Array", arr], ["Limits", [a, b, c]], ["Good", [count], ["emerald"]]
    ], count);
}

export default {
    id: 1534, title, stageOnly: true,
    subtitle: "Reject an entire pair before trying third indices, then test the two remaining distances.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"3,0,1,1,9,7"},
        {"key":"a","type":"number","label":"Limit i–j","placeholder":"7"},
        {"key":"b","type":"number","label":"Limit j–k","placeholder":"2"},
        {"key":"c","type":"number","label":"Limit i–k","placeholder":"3"}
    ],
    presets: [
        {"name":"Mixed limits","input":{"arr":[3,0,1,1,9,7],"a":7,"b":2,"c":3}},
        {"name":"Equal values","input":{"arr":[2,2,2,2],"a":0,"b":0,"c":0}},
        {"name":"No matches","input":{"arr":[1,4,8],"a":1,"b":2,"c":3}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 6 }, () => roll(9)), a: roll(6), b: roll(6), c: roll(6) };
    },
    code: `class Solution {
public:
    // Counts the number of good triplets (i, j, k) such that:
    // 0 <= i < j < k < arr.size()
    // and the following conditions hold:
    // |arr[i] - arr[j]| <= a
    // |arr[j] - arr[k]| <= b
    // |arr[i] - arr[k]| <= c
    int countGoodTriplets(vector<int>& arr, int a, int b, int c) {
        int count = 0;
        int n = arr.size();

        // Iterate over all triplets (i, j, k) where i < j < k
        for (int i = 0; i < n; ++i) {
            for (int j = i + 1; j < n; ++j) {
                // Early skip if the first condition fails
                if (abs(arr[i] - arr[j]) > a)
                    continue;

                for (int k = j + 1; k < n; ++k) {
                    // Early skip if any condition fails
                    if (abs(arr[j] - arr[k]) > b)
                        continue;
                    if (abs(arr[i] - arr[k]) > c)
                        continue;

                    // All conditions met; count this triplet
                    ++count;
                }
            }
        }

        return count;
    }
};`.split("\n"),
    trace
};
