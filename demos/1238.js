import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1238. Circular Permutation in Binary Representation";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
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
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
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

function trace({ n, start }) {
    if (![n,start].every(Number.isInteger) || n < 1 || n > 16 || start < 0 || start >= 1 << n)
        throw Error("Use 1–16 bits and a start that fits.");
    const show = playback(), data = [[], [0]];
    let cur = 0, prv = 1;
    const rows = (values, split) => {
        const cells = values.length > 12 ? [...values.slice(0,6), "…", ...values.slice(-5)] : values;
        const colors = cells.map((v,i) => v === start ? "emerald" : v === "…" ? "neutral"
            : (i > 6 ? values.length - cells.length + i : i) < split ? "indigo" : "brass");
        return [
            ["Decimal", cells, colors],
            ["Binary", cells.map(v => v === "…" ? v : v.toString(2).padStart(n,"0")), colors],
            ["Cycle", ["Start " + start, "Size " + values.length], ["emerald","teal"]]
        ];
    };
    for (let i = 0; i < n; ++i) {
        data[cur] = [...data[prv]];
        const mask = 1 << i;
        for (let j = data[prv].length - 1; j >= 0; --j) data[cur].push(mask | data[prv][j]);
        show("REFLECT", "Append the reversed copy with bit " + i + " set.", () => rows(data[cur], mask));
        prv = cur;
        cur = 1 - cur;
    }
    const values = data[prv], idx = values.length - values.indexOf(start);
    const build = () => rows(values, idx);
    function reverse(l,r) {
        for (--r; l < r; ++l, --r) [values[l], values[r]] = [values[r], values[l]];
    }
    reverse(0, values.length);
    show("REVERSE", "Reverse the entire sequence.", build);
    reverse(0,idx);
    show("PREFIX", "Reverse the first " + idx + " entries.", build);
    reverse(idx,values.length);
    return show("SUFFIX", "Reverse the remainder · start at " + start, build, values);
}

export default {
    id: 1238, title, stageOnly: true,
    subtitle: "Reflect the sequence with a new high bit, then rotate it using three reversals.",
    fields: [
        {"key":"n","type":"number","label":"Bits (1–16)","placeholder":"2"},
        {"key":"start","type":"number","label":"Starting value","placeholder":"3"}
    ],
    presets: [
        {"name":"Two bits","input":{"n":2,"start":3}},
        {"name":"Shifted cycle","input":{"n":3,"start":2}},
        {"name":"Zero start","input":{"n":4,"start":0}}
    ],
    randomInput() {
        const n = 1 + roll(5);
        return { n, start: roll(1 << n) };
    },
    code: `class Solution {
public:
    vector<int> circularPermutation(int n, int start) {
        vector<vector<int>> data(2);
        int cur = 0;
        int prv = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        // gray code
        data[prv].push_back(0);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
        {
            data[cur] = data[prv];
            int mask = 1 << i;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            for (int j = data[prv].size() - 1; j >= 0; --j)
                data[cur].push_back(mask | data[prv][j]);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            prv = cur;
            cur = 1 - cur;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        // rotate toward right
        int idx = find(begin(data[prv]), end(data[prv]), start) - begin(data[prv]);
        idx = data[prv].size() - idx;
\x20\x20\x20\x20\x20\x20\x20\x20
        reverse(begin(data[prv]), end(data[prv]));
        reverse(begin(data[prv]), begin(data[prv]) + idx);
        reverse(begin(data[prv]) + idx, end(data[prv]));
\x20\x20\x20\x20\x20\x20\x20\x20
        return data[prv];
    }
};`.split("\n"),
    trace
};
