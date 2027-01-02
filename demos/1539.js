import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1539. Kth Missing Positive Number";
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

function trace({ arr, k }) {
    const show = playback();
    let val = 1, i = 0;
    const build = () => [
        ["Array", arr, arr.map((_, p) => p === i ? "brass" : p < i ? "teal" : "neutral")],
        ["Next val", [val], ["teal"]], ["Rank left", [k], ["indigo"]]
    ];
    show("START", "Look for missing values from 1 onward.", build);
    for (; i < arr.length; i++, val++) {
        if (val < arr[i]) {
            const d = Math.min(arr[i] - val, k), start = val;
            val += d;
            k -= d;
            show("GAP", "Use " + d + " missing values from " + start + " to " + (val - 1) + ".", build);
            if (k === 0) break;
        }
        show("PRESENT", val + " is present. Advance by one.", build);
    }
    const result = val + k - 1;
    return show("MISSING", val + " + " + k + " − 1 = " + result, build, result);
}

export default {
    id: 1539, title, stageOnly: true,
    subtitle: "Walk the array and spend the remaining rank on whole gaps or part of a gap.",
    fields: [
        {"key":"arr","type":"array","label":"Increasing positive values","placeholder":"2,3,4,7,11"},
        {"key":"k","type":"number","label":"Missing rank","placeholder":"5"}
    ],
    presets: [
        {"name":"Between values","input":{"arr":[2,3,4,7,11],"k":5}},
        {"name":"Beyond end","input":{"arr":[1,2,3,4],"k":2}},
        {"name":"Before first","input":{"arr":[6,8,10],"k":3}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 6 }, (_, i) => i * 3 + 1 + roll(3)), k: 1 + roll(14) };
    },
    code: `class Solution {
public:
    int findKthPositive(vector<int>& arr, int k) {
        int val = 1;

        for (int i = 0; i < arr.size(); ++i, ++ val)
        {
            if (val < arr[i])
            {
                int d = min(arr[i] - val, k);
                val += d;
                k -= d;

                if (k == 0)
                    break;
            }
        }

        return val + k - 1;
    }
};`.split("\n"),
    trace
};
