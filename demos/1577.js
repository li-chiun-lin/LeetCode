import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1577. Number of Ways Where Square of Number Is Equal to Product of Two Numbers";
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
        const snapshot = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ nums1, nums2 }) {
    const show = playback();
    const arrays = [nums1, nums2], maps = [new Map(), new Map()];
    let total = 0;
    function rows(t, j = -1, k = -1, key) {
        const map = maps[t];
        return [
            ...arrays.map((a, p) => ["Nums " + (p + 1), a, a.map((x, i) =>
                p === t ? x * x === key ? "emerald" : "neutral" : i === j || i === k ? "brass" : "neutral")]),
            ["Square", [...map.keys()], [...map.keys()].map(x => x === key ? "emerald" : "neutral")],
            ["Count", [...map.values()]], ["Total", [total], ["emerald"]]
        ];
    }
    arrays.forEach((a, t) => {
        for (const x of a) {
            const key = x * x;
            maps[t].set(key, (maps[t].get(key) || 0) + 1);
            show("MAP " + (t + 1), x + "² now occurs " + maps[t].get(key) + " times.", () => rows(t, -1, -1, key));
        }
    });
    for (const t of [0, 1]) {
        const a = arrays[1 - t];
        for (let j = 0; j < a.length; ++j) {
            for (let k = j + 1; k < a.length; ++k) {
                const key = a[j] * a[k], hits = maps[t].get(key) || 0;
                total += hits;
                show("TYPE " + (t + 1), a[j] + " × " + a[k] + " = " + key + " adds " + hits, () => rows(t, j, k, key));
            }
        }
    }
    return show("COMPLETE", "Triplets of both types = " + total, () => rows(1), total);
}

export default {
    id: 1577, title, stageOnly: true,
    subtitle: "Count each square, then look up every pair product in the opposite frequency map.",
    fields: [
        {"key":"nums1","type":"array","label":"First array","placeholder":"7,4"},
        {"key":"nums2","type":"array","label":"Second array","placeholder":"5,2,8,9"}
    ],
    presets: [
        {"name":"One match","input":{"nums1":[7,4],"nums2":[5,2,8,9]}},
        {"name":"Repeated squares","input":{"nums1":[1,1],"nums2":[1,1,1]}},
        {"name":"No pairs","input":{"nums1":[3],"nums2":[5]}}
    ],
    randomInput() {
        const values = () => Array.from({ length: 5 }, () => 1 + roll(5));
        return { nums1: values(), nums2: values() };
    },
    code: `class Solution {
public:
    int numTriplets(vector<int>& nums1, vector<int>& nums2) {
        map<long long, int> f1, f2;

        for (int x : nums1)
            ++ f1[(long long)x * x];

        for (int x : nums2)
            ++ f2[(long long)x * x];

        int ret = 0;

        // type 1
        for (int j = 0; j < nums2.size(); ++j)
            for (int k = j + 1; k < nums2.size(); ++k)
                ret += f1[(long long)nums2[j] * nums2[k]];

        // type 2
        for (int j = 0; j < nums1.size(); ++j)
            for (int k = j + 1; k < nums1.size(); ++k)
                ret += f2[(long long)nums1[j] * nums1[k]];

        return ret;
    }
};`.split("\n"),
    trace
};
