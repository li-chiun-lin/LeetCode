import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "923. 3Sum With Multiplicity";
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
                const top = 64;
                const height = top + rows.length * 60 + 92;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, top, width - 32, rows.length * 60 + 16);
                const left = width === 420 ? 110 : 166;
                rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 38 + r * 60;
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 24) / values.length;
                    values.forEach((v, i) => {
                        const x = left + (i + 0.5) * pitch;
                        drawPill(svg, x, y, pitch - 4, 38, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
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

function strip(label, data, focus, color, limit = 10) {
    const start = Math.max(0, Math.min(focus - Math.floor(limit / 2), data.length - limit));
    const cells = Array.from(data.slice(start, start + limit));
    return [data.length > limit ? label + " @" + start : label, cells, cells.map((_, k) => color(start + k))];
}

function trace({ arr, target }) {
    const show = playback(), hit = new Map();
    for (const v of arr) hit.set(v, (hit.get(v) ?? 0) + 1);
    // Missing map entries have zero multiplicity and contribute nothing.
    const keys = [...hit.keys()].sort((a, b) => a - b);
    let count = 0, x, y, z, formula = "—";
    const build = () => {
        const row = strip("Value", keys, keys.indexOf(x), v =>
            keys[v] === y ? "brass" : keys[v] === x || keys[v] === z ? "teal" : "neutral", 6);
        return [
            row, ["Count", row[1].map(v => hit.get(v)), row[2]],
            ["Target", [x == null ? target : x + " + " + y + " + " + z + " = " + target], ["brass"]],
            ["Choices", [formula], ["teal"]], ["Total", [count], ["emerald"]]
        ];
    };
    show("FREQUENCIES", "Count the occurrences of each distinct value.", build);
    for (x of keys) {
        for (let k = keys.length - 1; k >= 0; k--) {
            z = keys[k];
            y = target - x - z;
            const a = hit.get(x), b = hit.get(y), c = hit.get(z);
            if (!b || x > y || y > z) {
                formula = "skip";
                show("FILTER", !b ? "The middle value is absent." : "Require x ≤ y ≤ z.", build);
                continue;
            }
            let add;
            if (x === y && y === z) {
                add = b * (b - 1) * (b - 2) / 6;
                formula = "C(" + b + ",3)";
            } else if (x === y) {
                add = c * b * (b - 1) / 2;
                formula = "C(" + b + ",2) × " + c;
            } else if (y === z) {
                add = a * b * (b - 1) / 2;
                formula = a + " × C(" + b + ",2)";
            } else {
                add = a * b * c;
                formula = [a, b, c].join(" × ");
            }
            count = (count + add) % 1000000007;
            show("ACCUMULATE", "Add " + add + " choices and reduce modulo 10⁹ + 7.", build);
        }
    }
    return show("COMPLETE", "Triples modulo 10⁹ + 7 = " + count, build, count);
}

export default {
    id: 923, title, stageOnly: true,
    subtitle: "Scan ordered value triples and count index choices from their frequencies.",
    fields: [
        {"key":"arr","type":"array","label":"Values from 0 to 100","placeholder":"1,1,2,2,3,3,4,4,5,5"},
        {"key":"target","type":"number","label":"Target sum","placeholder":"8"}
    ],
    presets: [
        {"name":"Mixed triples","input":{"arr":[1,1,2,2,3,3,4,4,5,5],"target":8}},
        {"name":"Three equal","input":{"arr":[2,2,2,2],"target":6}},
        {"name":"Pair","input":{"arr":[1,1,2,2,2],"target":5}},
        {"name":"No match","input":{"arr":[0,1,2],"target":6}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 10 }, () => roll(6)), target: roll(16) };
    },
    code: `class Solution {
public:
    int threeSumMulti(vector<int>& arr, int target) {
        int m = 1e9 + 7;
        long long c = 0;
        map<int, long long> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : arr)
            ++ hit[x];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto x = hit.begin(); x != hit.end(); ++x)
        {
            for (auto z = hit.rbegin(); z != hit.rend(); ++z)
            {
                int y = target - x->first - z->first;
                long long y2 = hit[y];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (y2 && x->first <= y && y <= z->first)
                {
                    if (x->first == y && y == z->first)
                        c += y2 * (y2 - 1) * (y2 - 2) / 6;
                    else if (x->first == y)
                        c += z->second * y2 * (y2 - 1) / 2;
                    else if (y == z->first)
                        c += x->second * y2 * (y2 - 1) / 2;
                    else
                        c += x->second * y2 * z->second;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    c %= m;
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return c;
    }
};`.split("\n"),
    trace
};
