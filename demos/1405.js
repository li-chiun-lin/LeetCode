import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1405. Longest Happy String";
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
                const left = width === 420 ? 120 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 26));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / (width === 420 ? 8.5 : 10.5));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ a, b, c }) {
    if (![a, b, c].every(x => Number.isInteger(x) && x >= 0 && x <= 100))
        throw Error("Use integer counts from 0 to 100.");
    const show = playback();
    const rank = (x, y) => y.n - x.n || y.ch.charCodeAt(0) - x.ch.charCodeAt(0);
    const heap = [a, b, c].map((n, i) => ({ n, ch: "abc"[i] })).filter(x => x.n).sort(rank);
    let ret = "", chunk = "";
    const build = () => [
        ["Priority", heap.map(x => x.ch + " × " + x.n), ["brass", "teal"]],
        ["Append", [...chunk], ["brass", "brass", "teal"]],
        ["String", [...ret], [...ret].map((_, i) => i >= ret.length - chunk.length ? "emerald" : "neutral")]
    ];
    show("QUEUE", "Order by count, then c before b before a.", build);
    while (heap.length > 1) {
        const [x, y] = heap.splice(0, 2);
        const xx = Math.min(x.n, 2);
        const yy = x.n - xx >= y.n ? 1 : 0;
        chunk = x.ch.repeat(xx) + y.ch.repeat(yy);
        ret += chunk;
        x.n -= xx;
        y.n -= yy;
        if (x.n) heap.push(x);
        if (y.n) heap.push(y);
        heap.sort(rank);
        show("REFILL", yy ? "Add " + y.ch + " to separate runs of " + x.ch + "." : "Append " + chunk + " and reorder the counts.", build);
    }
    if (heap.length) {
        const z = heap[0];
        chunk = z.ch.repeat(Math.min(z.n, 2));
        ret += chunk;
        show("LAST", "Use at most two of the last letter.", build);
    }
    return show("COMPLETE", "Happy string length = " + ret.length, build, ret);
}

export default {
    id: 1405, title, stageOnly: true,
    subtitle: "Take the two largest counts. Equal counts favor the larger letter.",
    fields: [
        {"key":"a","type":"number","label":"Count of a","placeholder":"1"},
        {"key":"b","type":"number","label":"Count of b","placeholder":"1"},
        {"key":"c","type":"number","label":"Count of c","placeholder":"7"}
    ],
    presets: [
        {"name":"Dominant c","input":{"a":1,"b":1,"c":7}},
        {"name":"Equal counts","input":{"a":3,"b":3,"c":3}},
        {"name":"One letter","input":{"a":5,"b":0,"c":0}},
        {"name":"Short supply","input":{"a":7,"b":1,"c":0}}
    ],
    randomInput() {
        return { a: 1 + roll(5), b: roll(6), c: roll(6) };
    },
    code: `class Solution {
public:
    string longestDiverseString(int a, int b, int c) {
        priority_queue<pair<int, char>> pq;
        string ret = "";

        if (a)
            pq.push({a, 'a'});
        if (b)
            pq.push({b, 'b'});
        if (c)
            pq.push({c, 'c'});

        while (pq.size() > 1)
        {
            auto x = pq.top();
            pq.pop();
            auto y = pq.top();
            pq.pop();

            int xx = min(x.first, 2);
            int yy = x.first - xx >= y.first ? 1 : 0;

            ret += string(xx, x.second) + string(yy, y.second);

            if (x.first -= xx)
                pq.push(x);

            if (y.first -= yy)
                pq.push(y);
        }

        if (pq.size())
        {
            auto z = pq.top();
            int c = min(z.first, 2);
            ret += string(c, z.second);
        }

        return ret;
    }
};`.split("\n"),
    trace
};
