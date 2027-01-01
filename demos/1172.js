import { svgEl, createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1172. Dinner Plate Stacks";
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
        const { rows, data } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 294;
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
                plot(svg, width, data);
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = Math.min(180, space / columns);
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

function plot(svg, width, { start, index, capacity, stacks }) {
    const pitch = Math.min(110, (width - 54) / stacks.length);
    stacks.forEach((stack, i) => {
        const x = width / 2 + (i + .5 - stacks.length / 2) * pitch;
        const active = i + start === index;
        for (let j = 0; j < Math.min(5, capacity); j++) {
            const tone = j >= stack.length ? TONES.neutral : active ? TONES.brass : TONES.teal;
            drawPill(svg, x, 225 - j * 33, pitch - 8, 28, stack[j] ?? "·", { ...tone, fontSize: 15 });
        }
        svg.appendChild(svgEl("line", { x1: x - pitch * .44, x2: x + pitch * .44, y1: 245, y2: 245,
            stroke: active ? TONES.brass.border : TONES.indigo.border, "stroke-width": 3 }));
        drawPill(svg, x, 266, pitch - 6, 25, "#" + (start + i), active ? TONES.brass : TONES.indigo);
    });
}

function offer(heap, value) {
    let i = heap.length;
    while (i > 0) {
        const parent = (i - 1) >> 1;
        if (heap[parent] <= value) break;
        heap[i] = heap[parent];
        i = parent;
    }
    heap[i] = value;
}

function removeMin(heap) {
    const last = heap.pop();
    if (!heap.length) return;
    let i = 0;
    while (2 * i + 1 < heap.length) {
        let child = 2 * i + 1;
        if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
        if (heap[child] >= last) break;
        heap[i] = heap[child];
        i = child;
    }
    heap[i] = last;
}

export function trace({ capacity, ops }) {
    if (!Number.isInteger(capacity) || capacity < 1) throw Error("Enter a positive capacity.");
    const stacks = [[]], heap = [0], show = playback(), result = [];
    let last = -1, index = 0;
    function build() {
        const start = Math.max(0, Math.min(index - 2, stacks.length - 6));
        return {
            data: { start, index, capacity, stacks: stacks.slice(start, start + 6).map(s => s.slice(-5)) },
            rows: [
                ["Next push", [heap[0] ?? stacks.length], ["teal"]],
                ["Rightmost", [last], ["indigo"]],
                [result.length > 7 ? "Last 7" : "Returns", result.slice(-7).map(String)]
            ]
        };
    }
    for (const raw of ops.split(";")) {
        if (!raw.trim()) continue;
        const m = /^(push|pop|popAtStack)\(\s*(\d*)\s*\)$/.exec(raw.trim());
        if (!m || (m[1] === "pop") !== (m[2] === "")) throw Error("Use push(v), pop() or popAtStack(i).");
        const op = m[1], arg = Number(m[2]);
        let value = null;
        if (op === "push") {
            if (!heap.length) {
                offer(heap, stacks.length);
                stacks.push([]);
            }
            index = heap[0];
            stacks[index].push(arg);
            last = Math.max(last, index);
            if (stacks[index].length === capacity) removeMin(heap);
        } else {
            index = op === "pop" ? last : arg;
            value = -1;
            if (index >= 0 && index <= last && stacks[index].length) {
                if (stacks[index].length === capacity) offer(heap, index);
                value = stacks[index].pop();
                while (last >= 0 && !stacks[last].length) last--;
            }
        }
        result.push(value);
        show(op.toUpperCase(), value === null ? "Place " + arg + " on stack " + index + "."
            : value === -1 ? "No plate available. Return −1." : "Take " + value + " from stack " + index + ".", build);
    }
    return show("COMPLETE", result.length + " operations processed.", build, result);
}

export default {
    id: 1172, title, stageOnly: true,
    subtitle: "A min-heap tracks stacks with room. The rightmost occupied stack serves pop().",
    fields: [
        {"key":"capacity","type":"number","label":"Stack capacity","placeholder":"2"},
        {"key":"ops","type":"text","label":"Commands separated by semicolons","placeholder":"push(1); push(2); push(3); popAtStack(0); push(4); pop(); pop()"}
    ],
    presets: [
        {"name":"Fill a gap","input":{"capacity":2,"ops":"push(1); push(2); push(3); popAtStack(0); push(4); pop(); pop()"}},
        {"name":"Single plates","input":{"capacity":1,"ops":"push(8); push(9); popAtStack(0); pop(); pop()"}},
        {"name":"Missing stack","input":{"capacity":3,"ops":"pop(); push(2); popAtStack(4); pop()"}}
    ],
    randomInput() {
        const push = () => "push(" + (1 + roll(20)) + ")";
        return { capacity: 1 + roll(3), ops: [push(), push(), push(), "popAtStack(0)", push(), "pop()", "pop()"].join("; ") };
    },
    code: `class DinnerPlates {
    priority_queue<int, vector<int>, greater<>> availiable_idx;
    vector<stack<int>> sta;
    int n;
    int last_idx;

public:
    DinnerPlates(int capacity) {
        n = capacity;
        availiable_idx.push(0);
        sta.push_back({});
        last_idx = -1;
    }

    void push(int val) {
        // extend a new stack
        if (availiable_idx.empty())
        {
            availiable_idx.push(sta.size());
            last_idx = sta.size();
            sta.push_back({});
        }

        auto i = availiable_idx.top();

        sta[i].push(val);
        last_idx = max(last_idx, i);

        // the stack is full
        if (sta[i].size() == n)
            availiable_idx.pop();
    }

    int pop() {
        return last_idx == -1 ? -1 : popAtStack(last_idx);
    }

    int popAtStack(int index) {
        if (index > last_idx || sta[index].empty())
            return -1;

        int val = sta[index].top();

        // the stack was full
        if (sta[index].size() == n)
            availiable_idx.push(index);

        sta[index].pop();

        // update the last_idx
        while (last_idx >= 0 && sta[last_idx].empty())
            -- last_idx;

        return val;
    }
};`.split("\n"),
    trace
};
