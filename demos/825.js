import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "825. Friends Of Appropriate Ages";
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
        const rows = build().flatMap(([label, values, colors = []]) => {
            const cells = values.length ? values : ["∅"];
            const longest = Math.max(...cells.map(v => String(v).length));
            const count = Math.min(8, Math.max(1, Math.floor(284 / (20 + 7 * longest))));
            return Array.from({ length: Math.ceil(cells.length / count) }, (_, i) => {
                const start = i * count;
                return [i ? "…" : label, cells.slice(start, start + count), colors.slice(start, start + count)];
            });
        });
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ ages }) {
    const show = playback(), hit = new Map();
    let oldest = 0, total = 0, x = 0, lb = 0, gain = 0;
    for (const age of ages) {
        hit.set(age, (hit.get(age) ?? 0) + 1);
        oldest = Math.max(oldest, age);
    }
    const acc = Array(oldest + 1).fill(0);
    const keys = [...hit.keys()].sort((a, b) => a - b);
    function rows() {
        const start = Math.max(0, keys.indexOf(x) - 5);
        const range = keys.slice(start, start + 7);
        const colors = range.map(a => a === x ? "brass" : lb < a && a < x ? "teal" : "neutral");
        return [
            ["Age", range, colors], ["People", range.map(a => hit.get(a)), colors],
            ["Prefix", range.map(a => acc[a]), colors],
            ["Window", [x ? lb + " < age ≤ " + x : "—"], ["brass"]],
            ["Requests", ["+" + gain, "Total " + total], ["teal", "emerald"]]
        ];
    }
    for (let i = 1; i <= oldest; i++) acc[i] = acc[i - 1] + (hit.get(i) ?? 0);
    show("PREFIX SUM", "Count everyone at or below each age.", rows);
    for (x of keys) {
        lb = Math.floor(0.5 * x + 7);
        gain = 0;
        if (lb < x) {
            const count = acc[x] - acc[lb];
            gain = hit.get(x) * (count - 1);
            total += gain;
            show("SEND", hit.get(x) + " × (" + count + " − 1) excludes each sender.", rows);
        } else show("SKIP", "The recipient window is empty.", rows);
    }
    return show("COMPLETE", "Directed requests · " + total, rows, total);
}

export default {
    id: 825, title, stageOnly: true,
    subtitle: "Use cumulative age counts to find eligible recipients and subtract each sender.",
    fields: [
        {"key":"ages","type":"array","label":"Ages","placeholder":"16,16"}
    ],
    presets: [
        {"name":"Same age","input":{"ages":[16,16]}},
        {"name":"Age window","input":{"ages":[16,17,18]}},
        {"name":"Older senders","input":{"ages":[20,30,100,110,120]}},
        {"name":"Too young","input":{"ages":[12,14,14]}}
    ],
    randomInput() {
        return { ages: Array.from({ length: 7 }, () => 13 + roll(15)) };
    },
    code: `class Solution {
public:
    int numFriendRequests(vector<int>& ages) {
        map<int, int> hit;
        int oldest = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int a : ages)
        {
            ++ hit[a];
            oldest = max(oldest, a);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> acc(oldest + 1);
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i <= oldest; ++i)
            acc[i] = acc[i - 1] + hit[i];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& h : hit)
        {
            if (h.second == 0)
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            int x = h.first;
            int lb = 0.5 * x + 7;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (lb < x)
            {
                int cnt_y = acc[h.first] - acc[lb];
                ret += h.second * (cnt_y - 1);
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
