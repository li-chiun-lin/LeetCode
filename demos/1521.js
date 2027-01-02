import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1521. Find a Value of a Mysterious Function Closest to Target";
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

function trace({ arr, target }) {
    const show = playback();
    if (!arr.length || !arr.every(Number.isInteger) || !Number.isInteger(target)) throw Error("Enter integers.");
    const sets = Array.from({ length: arr.length + 1 }, () => []);
    let best = 2147483647, i, current;
    const build = () => [
        ["Values", arr, arr.map((_, k) => k === i ? "brass" : "neutral")],
        ["Next set", sets[i + 1] ?? []],
        ["AND at " + i, sets[i], sets[i].map(x => x === current ? "brass" : "teal")],
        ["Target", [target]], ["Best gap", [best === 2147483647 ? "∞" : best], ["emerald"]]
    ];
    for (i = arr.length - 1; i >= 0; --i) {
        const values = new Set([arr[i]]);
        for (const x of sets[i + 1]) values.add(x & arr[i]);
        sets[i] = [...values].sort((a, b) => a - b);
        show("BUILD", "Keep " + arr[i] + " and AND it with each next value.", build);
    }
    for (i = 0; i < arr.length; ++i) {
        for (current of sets[i]) {
            const gap = Math.abs(current - target);
            best = Math.min(best, gap);
            show("COMPARE", "|" + current + " − " + target + "| = " + gap, build);
        }
    }
    return show("COMPLETE", "Minimum distance = " + best,
        () => [["Values", arr], ["Target", [target]], ["Best gap", [best], ["emerald"]]], best);
}

export default {
    id: 1521, title, stageOnly: true,
    subtitle: "Build distinct AND values from the right, then compare their distances.",
    fields: [
        {"key":"arr","type":"array","label":"Values","placeholder":"9,12,3,7,15"},
        {"key":"target","type":"number","label":"Target","placeholder":"5"}
    ],
    presets: [
        {"name":"Nearest","input":{"arr":[9,12,3,7,15],"target":5}},
        {"name":"Exact","input":{"arr":[1,2,4],"target":0}},
        {"name":"Single","input":{"arr":[8],"target":3}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 6 }, () => 1 + roll(31)), target: roll(32) };
    },
    code: `class Solution {
public:
    int closestToTarget(vector<int>& arr, int target) {
        int ans = INT_MAX;
        int n = size(arr);
        vector<set<int>> ss(n + 1);

        for (int i = n - 1; i >= 0; --i)
        {
            ss[i].insert(arr[i]);

            for (auto x : ss[i + 1])
                ss[i].insert(x & arr[i]);
        }

        for (int i = 0; i < n; ++i)
            for (auto x : ss[i])
                ans = min(ans, abs(x - target));

        return ans;
    }
};`.split("\n"),
    trace
};
