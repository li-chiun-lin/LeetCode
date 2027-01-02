import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1552. Magnetic Force Between Two Balls";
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
                const left = mobile ? 110 : 160;
                const space = width - left - 28;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * (mobile ? 9 : 10) + 18));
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
                    const fontSize = Math.min(mobile ? 14 : 16, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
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
            if (steps.length >= 100) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ position, m }) {
    const show = playback();
    const sorted = [...position].sort((a, b) => a - b);
    if (!Number.isInteger(m) || m < 2 || m > sorted.length) throw Error("Choose 2 to " + sorted.length + " balls.");
    let l = 0, r = sorted.at(-1) - sorted[0];
    const placed = new Set();
    function count(d) {
        placed.clear();
        let cur = -d;
        for (const p of sorted) {
            if (p - cur >= d) {
                placed.add(p);
                cur = p;
            }
        }
        return placed.size;
    }
    const build = d => [
        ["Baskets", sorted, sorted.map(p => placed.has(p) ? "teal" : "neutral")],
        ["Search", ["l = " + l, "r = " + r]],
        ["Gap", [d], ["brass"]], ["Fit", [placed.size + " / " + m], [placed.size >= m ? "emerald" : "brass"]]
    ];
    while (l < r) {
        const mid = r - Math.floor((r - l) / 2);
        if (count(mid) >= m) {
            show("FEASIBLE", "Enough fit. Raise l to " + mid + ".", () => build(mid));
            l = mid;
        } else {
            show("TOO WIDE", "Too few fit. Lower r to " + (mid - 1) + ".", () => build(mid));
            r = mid - 1;
        }
    }
    count(l);
    return show("COMPLETE", "Largest feasible gap: " + l, () => build(l), l);
}

export default {
    id: 1552, title, stageOnly: true,
    subtitle: "Binary search the gap and count greedy placements from left to right.",
    fields: [
        {"key":"position","type":"array","label":"Basket positions","placeholder":"1,2,3,4,7"},
        {"key":"m","type":"number","label":"Balls","placeholder":"3"}
    ],
    presets: [
        {"name":"Three balls","input":{"position":[1,2,3,4,7],"m":3}},
        {"name":"Endpoints","input":{"position":[8,2,15,4],"m":2}},
        {"name":"All baskets","input":{"position":[1,4,6,10],"m":4}}
    ],
    randomInput() {
        const position = Array.from({ length: 6 }, (_, i) => 1 + 5 * i + roll(5));
        return { position, m: 2 + roll(5) };
    },
    code: `class Solution {
public:
    int maxDistance(vector<int>& position, int m) {
        auto count = [&](int d)
        {
            int ans = 0;
            int cur = -d;

            for (int p : position)
                if (p - cur >= d)
                {
                    ++ ans;
                    cur = p;
                }

            return ans;
        };

        sort(begin(position), end(position));
        int l = 0, r = position.back() - position.front();

        while (l < r)
        {
            int mid = r - (r - l) / 2;

            if (count(mid) >= m)
                l = mid;
            else
                r = mid - 1;
        }

        return l;
    }
};`.split("\n"),
    trace
};
