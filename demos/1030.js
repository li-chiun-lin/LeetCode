import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1030. Matrix Cells in Distance Order";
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
        const state = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 160;
                const space = width - left - 24;
                let top = 76 + 240;
                const bands = state.rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(40, ...cells.map(v => String(v).length * 10 + 22));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 21;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                plot(svg, width, state);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, TONES.indigo);
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 32, y, 56, 32, "∅", TONES.neutral);
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + .5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 5, 34, v,
                        { ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18 }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: 15 });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function plot(svg, width, { rowsCount: rows, cols, rCenter, cCenter, output, count }) {
    const pitch = Math.min(48, (width - 60) / cols, 230 / rows);
    const visited = new Set(output.map(([r, c]) => r * cols + c));
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const key = r * cols + c;
            const d = Math.abs(r - rCenter) + Math.abs(c - cCenter);
            const x = width / 2 + (c - cols / 2) * pitch;
            const y = 192 + (r - rows / 2) * pitch;
            const active = output.length ? output.at(-1)[0] === r && output.at(-1)[1] === c : key === count - 1;
            const tone = active ? TONES.brass : visited.has(key) ? TONES.teal : key < count ? TONES.indigo : TONES.neutral;
            svg.appendChild(svgEl("rect", { x, y, width: pitch * .92, height: pitch * .92,
                rx: pitch * .16, fill: pitch < 18 ? tone.border : tone.fill, stroke: tone.border }));
            if (pitch >= 18) svg.appendChild(svgEl("text", { x: x + pitch * .46, y: y + pitch * .6,
                "text-anchor": "middle", fill: tone.fg, "font-size": pitch * .4, "font-family": FONT_MONO }, d));
        }
    }
}

// The priority queue compares distances only.
function push(heap, item) {
    let i = heap.length;
    while (i > 0) {
        const parent = (i - 1) >> 1;
        if (heap[parent][0] <= item[0]) break;
        heap[i] = heap[parent];
        i = parent;
    }
    heap[i] = item;
}

function pop(heap) {
    const first = heap[0], last = heap.pop();
    if (heap.length) {
        let i = 0;
        while (2 * i + 1 < heap.length) {
            let child = 2 * i + 1;
            if (child + 1 < heap.length && heap[child + 1][0] <= heap[child][0]) child++;
            if (last[0] <= heap[child][0]) break;
            heap[i] = heap[child];
            i = child;
        }
        heap[i] = last;
    }
    return first;
}

function trace({ rows, cols, rCenter, cCenter }, heap) {
    if (![rows, cols, rCenter, cCenter].every(Number.isInteger) || rows > 100 || cols > 100 ||
        rCenter < 0 || rCenter >= rows || cCenter < 0 || cCenter >= cols) throw Error("Use a valid grid and center.");
    const show = playback(), items = [], output = [];
    let count = 0;
    const build = () => ({ rowsCount: rows, cols, rCenter, cCenter, count, output, rows: [
        ["Center", [rCenter + "," + cCenter, "Stored " + count], ["indigo", "teal"]],
        ["Last cells", output.slice(-6).map(p => p.join(",")), output.slice(-6).map(() => "teal")]
    ] });
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const d = Math.abs(r - rCenter) + Math.abs(c - cCenter);
            if (heap) push(items, [d, r, c]);
            else items.push([d, r, c]);
            count++;
            show(heap ? "PUSH" : "APPEND", "Store (" + r + ", " + c + ") at distance " + d + ".", build);
        }
    }
    if (!heap) {
        items.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
        show("SORT", "Sort by distance, then row, then column.", build);
    }
    while (output.length < count) {
        const [d, r, c] = heap ? pop(items) : items[output.length];
        output.push([r, c]);
        show(heap ? "POP MIN" : "READ", "Emit (" + r + ", " + c + ") · distance " + d, build);
    }
    return show("COMPLETE", count + " cells in distance order.", build, output);
}

export default {
    id: 1030, title, stageOnly: true,
    subtitle: "Order grid coordinates by Manhattan distance to the center.",
    fields: [
        {"key":"rows","type":"number","label":"Rows","placeholder":"3"},
        {"key":"cols","type":"number","label":"Columns","placeholder":"5"},
        {"key":"rCenter","type":"number","label":"Center row","placeholder":"1"},
        {"key":"cCenter","type":"number","label":"Center column","placeholder":"2"}
    ],
    presets: [
        {"name":"Interior","input":{"rows":3,"cols":5,"rCenter":1,"cCenter":2}},
        {"name":"Corner","input":{"rows":3,"cols":4,"rCenter":0,"cCenter":0}},
        {"name":"One row","input":{"rows":1,"cols":5,"rCenter":0,"cCenter":3}}
    ],
    randomInput() {
        const rows = 2 + roll(4), cols = 2 + roll(5);
        return { rows, cols, rCenter: roll(rows), cCenter: roll(cols) };
    },
    approaches: [{
        name: "C++ · Min heap",
        subtitle: "Remove the nearest remaining cell from the priority queue.",
        code: `class cmp
{
public:
    bool operator() (tuple<int, int, int> &a, tuple<int, int, int> &b)
    {
        return get<0>(a) > get<0>(b);
    }
};

class Solution {
public:
    vector<vector<int>> allCellsDistOrder(int rows, int cols, int rCenter, int cCenter) {
        priority_queue<
            tuple<int, int, int>,
            vector<tuple<int, int, int>>,
            cmp > pq;
        vector<vector<int>> ret(rows * cols, vector<int>(2));

        for (int i = 0; i < rows; ++i)
        {
            for (int j = 0; j < cols; ++j)
            {
                pq.push(make_tuple(abs(i - rCenter) + abs(j - cCenter), i, j));
            }
        }

        int idx = 0;
        while (pq.size())
        {
            auto a = pq.top();
            pq.pop();
            ret[idx][0] = get<1>(a);
            ret[idx][1] = get<2>(a);
            ++ idx;
        }

        return ret;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }, {
        name: "C++ · Sort triples",
        subtitle: "Break distance ties by row, then column.",
        code: `class Solution {
public:
    vector<vector<int>> allCellsDistOrder(int rows, int cols, int rCenter, int cCenter) {
        vector<vector<int>> vec;

        for (int i = 0; i < rows; ++i)
            for (int j = 0; j < cols; ++j)
                vec.push_back({abs(i - rCenter) + abs(j - cCenter), i, j});

        sort(begin(vec), end(vec));

        vector<vector<int>> ret;

        for (auto& v : vec)
            ret.push_back({v[1], v[2]});

        return ret;
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }]
};
