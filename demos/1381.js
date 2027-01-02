import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1381. Design a Stack With Increment Operation";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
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

function trace({ maxSize, ops }) {
    const show = playback(), stack = [], result = [];
    function rows(call, tones = []) {
        return [["Call", [call]], ["Capacity", [maxSize]], ["Stack", stack, tones],
            ["Returns", result.map(v => v ?? "null"), result.map(v => v === null ? "neutral" : "teal")]];
    }
    for (const call of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const push = /^push\(\s*(-?\d+)\s*\)$/.exec(call);
        const inc = /^inc(?:rement)?\(\s*(\d+)\s*,\s*(-?\d+)\s*\)$/.exec(call);
        if (push) {
            const full = stack.length === maxSize;
            if (!full) stack.push(Number(push[1]));
            result.push(null);
            show("PUSH", full ? "Capacity reached. Ignore this push." : "Append at the top.",
                rows(call, stack.map((_, i) => !full && i === stack.length - 1 ? "brass" : "neutral")));
        } else if (/^pop\(\s*\)$/.test(call)) {
            const empty = !stack.length;
            result.push(empty ? -1 : stack.pop());
            show("POP", empty ? "Empty stack returns -1." : "Remove and return " + result.at(-1) + ".", rows(call));
        } else if (inc) {
            const m = Math.min(Number(inc[1]), stack.length);
            for (let i = 0; i < m; i++) stack[i] += Number(inc[2]);
            result.push(null);
            show("INCREMENT", "Add " + inc[2] + " to the first " + m + " entries.",
                rows(call, stack.map((_, i) => i < m ? "brass" : "neutral")));
        } else throw Error("Use push(x), pop() or increment(k, val).");
    }
    return show("COMPLETE", result.length + " operations processed.", rows("Finished"), result);
}

export default {
    id: 1381, title, stageOnly: true,
    subtitle: "Push up to capacity, pop from the right, and increment the bottom prefix.",
    fields: [
        {"key":"maxSize","type":"number","label":"Capacity","placeholder":"3"},
        {"key":"ops","type":"text","label":"Commands separated by semicolons","placeholder":"push(1); push(2); push(3); increment(2, 10); pop(); pop()"}
    ],
    presets: [
        {"name":"Bottom two","input":{"maxSize":3,"ops":"push(1); push(2); push(3); increment(2, 10); pop(); pop()"}},
        {"name":"At capacity","input":{"maxSize":1,"ops":"push(7); push(8); inc(5, 2); pop(); pop()"}},
        {"name":"Empty","input":{"maxSize":2,"ops":"pop(); increment(3, 4)"}}
    ],
    randomInput() {
        return { maxSize: 1 + roll(3), ops: ["push(" + roll(10) + ")", "push(5)", "push(7)",
            "increment(" + (1 + roll(4)) + ", 3)", "pop()", "pop()"].join("; ") };
    },
    code: `class CustomStack {
    vector<int> sta;
    int limit;
public:
    CustomStack(int maxSize) {
        limit = maxSize;
    }

    void push(int x) {
        if (sta.size() == limit)
            return ;

        sta.push_back(x);
    }

    int pop() {
        if (sta.empty())
            return -1;

        int v = sta.back();
        sta.pop_back();

        return v;
    }

    void increment(int k, int val) {
        int m = min(k, (int)sta.size());

        for (int i = 0; i < m; ++i)
            sta[i] += val;
    }
};`.split("\n"),
    trace
};
