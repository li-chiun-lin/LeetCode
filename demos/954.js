import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "954. Array of Doubled Pairs";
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
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 170;
                const space = width - left - 26;
                let bottom = 76;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(34, ...cells.map(v => 20 + String(v).length * 9));
                    const count = Math.min(cells.length, Math.max(1, Math.floor(space / size)));
                    const top = bottom;
                    bottom += Math.ceil(cells.length / count) * 44 + 8;
                    return { label, cells, colors, count, top };
                });
                const svg = createAtelierCanvas(width, bottom + 72, note);
                const tone = done ? result === false ? "crimson" : "emerald" : "brass";
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: tone });
                drawCard(svg, 16, 64, width - 32, bottom - 62);
                const pill = (x, y, w, value, color = "neutral") =>
                    drawPill(svg, x, y, w, 32, value, { ...TONES[color], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                for (const { label, cells, colors, count, top } of bands) {
                    pill((left + 22) / 2, top + 20, left - 30, label, "indigo");
                    const pitch = space / count;
                    cells.forEach((v, i) => pill(left + (i % count + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / count), pitch - 4, v, colors[i]));
                }
                drawPill(svg, width / 2, bottom + 36, width - 32, 42, note,
                    { ...TONES[done ? tone : "teal"], fontSize: width === 420 ? 14 : 17 });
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
    const positive = new Map(), negative = new Map(), show = playback();
    let zeros = 0;
    for (const x of arr) {
        if (x === 0) ++zeros;
        else {
            const map = x > 0 ? positive : negative;
            map.set(x, (map.get(x) ?? 0) + 1);
        }
    }
    let pair = [];
    const build = () => [
        ["Positive", [...positive].filter(([, n]) => n).slice(0, 5).map(([x, n]) => x + " × " + n)],
        ["Negative", [...negative].filter(([, n]) => n).slice(0, 5).map(([x, n]) => x + " × " + n)],
        ["x → 2x", pair, ["brass", "teal"]],
        ["Zeros", [zeros], [zeros % 2 ? "crimson" : "indigo"]]
    ];
    show("PARTITION", "Separate signs and count zeros.", build);
    for (const map of [positive, negative]) {
        const keys = [...map.keys()].sort((a, b) => map === positive ? a - b : b - a);
        for (const x of keys) {
            const need = map.get(x);
            if (!need) continue;
            pair = [x, 2 * x];
            const have = map.get(2 * x) ?? 0;
            if (have < need)
                return show("RETURN FALSE", "Need " + need + " copies of " + 2*x + ", found " + have + ".", build, false);
            map.set(2 * x, have - need);
            map.set(x, 0);
            show("PAIR", "Consume " + need + " pair(s) starting at " + x + ".", build);
        }
    }
    const result = zeros % 2 === 0;
    return show("RETURN " + result, result ? "Every zero has a partner." : "One zero is unpaired.", build, result);
}

export default {
    id: 954, title, stageOnly: true,
    subtitle: "Consume positive and negative doubles separately, then check zero parity.",
    fields: [
        {"key":"arr","type":"array","label":"Even-length array","placeholder":"4,-2,2,-4"}
    ],
    presets: [
        {"name":"Both signs","input":{"arr":[4,-2,2,-4]}},
        {"name":"Missing double","input":{"arr":[3,1,3,6]}},
        {"name":"Zero pair","input":{"arr":[0,0,1,2,2,4]}}
    ],
    randomInput() {
        const x = 1 + roll(6), y = -1 - roll(6);
        return { arr: [x, y, 2*x, 2*y, 0, roll(2)] };
    },
    code: String.raw`class Solution {
public:
    bool canReorderDoubled(vector<int>& arr) {
        map<int, int> hit, hit2;
        int hit0;

        // we separate arr into 3 groups: positive, negative and zero's.
        for (int x : arr)
        {
            if (x > 0)
                ++ hit[x];
            else if (x < 0)
                ++ hit2[x];
            else
                ++ hit0;
        }

        // for positive elements, we iterate from smaller to larger
        for (auto h = begin(hit); h != end(hit); ++h)
        {
            if (h->second == 0)
                continue;

            if (hit[h->first * 2] < h->second)
                return false;

            hit[h->first * 2] -= h->second;
            h->second = 0;
        }

        // for negative elements, we iterate from larger to smaller
        for (auto h = rbegin(hit2); h != rend(hit2); ++h)
        {
            if (h->second == 0)
                continue;

            if (hit2[h->first * 2] < h->second)
                return false;

            hit2[h->first * 2] -= h->second;
            h->second = 0;
        }

        // finally we check if there are even zero's
        return hit0 % 2 == 0;
    }
};`.split("\n"),
    trace
};
