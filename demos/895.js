import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "895. Maximum Frequency Stack";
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
        const state = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 110 : 170;
                let bottom = 78;
                const bands = state.rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(39, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.floor((width - left - 28) / size));
                    const pitch = Math.min(Math.max(86, size + 32), (width - left - 28) / Math.min(cols, cells.length));
                    const y = bottom + 24;
                    bottom += 48 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, pitch, y };
                });
                const svg = createAtelierCanvas(width, bottom + 84, note);
                drawAtelierHeader(svg, { width, title, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, bottom - 54);
                for (const { label, cells, colors, cols, pitch, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 30, 29, label, { ...TONES.indigo, fontSize: 13 });
                    cells.forEach((v, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, y + Math.floor(i / cols) * 48, pitch - 5, 36, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                        });
                    });
                }
                drawPill(svg, width / 2, bottom + 46, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontFamily: FONT_MONO, fontSize: 15
                });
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

function trace({ ops }) {
    const freq = new Map(), stacks = new Map(), result = [], show = playback();
    let peak = 0;
    function build() {
        const rows = [["Max freq", [peak], ["brass"]]];
        for (let f = peak; f > Math.max(0, peak - 4); f--) {
            const values = stacks.get(f).slice(-6);
            rows.push(["Freq " + f, values, values.map((_, i) => i === values.length - 1 ? f === peak ? "brass" : "teal" : "neutral")]);
        }
        const recent = result.slice(-10);
        rows.push(["Returns", recent.map(x => x ?? "null"), recent.map(x => x === null ? "neutral" : "teal")]);
        return { rows };
    }
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^push\(\s*(\d+)\s*\)$/.exec(op);
        if (match) {
            const v = Number(match[1]), f = (freq.get(v) ?? 0) + 1;
            freq.set(v, f);
            peak = Math.max(peak, f);
            if (!stacks.has(f)) stacks.set(f, []);
            stacks.get(f).push(v);
            result.push(null);
            show("PUSH", "Push " + v + " onto frequency stack " + f + ".", build);
        } else if (/^pop\(\s*\)$/.test(op)) {
            if (!peak) throw Error("Push before popping an empty stack.");
            const top = stacks.get(peak);
            const v = top.pop();
            freq.set(v, freq.get(v) - 1);
            if (!top.length) peak--;
            result.push(v);
            show("POP", "Most recent at the highest frequency → " + v, build);
        } else throw Error("Use push(value) or pop().");
    }
    return show("COMPLETE", result.length + " operations processed", build, result);
}

export default {
    id: 895, title, stageOnly: true,
    subtitle: "Each frequency has a stack. Its rightmost item wins a tie.",
    fields: [
        { key: "ops", type: "text", label: "Operations separated by semicolons", placeholder: "push(5); push(7); push(5); push(7); push(4); push(5); pop(); pop(); pop(); pop()" }
    ],
    presets: [
        { name: "Frequency tie", input: {"ops":"push(5); push(7); push(5); push(7); push(4); push(5); pop(); pop(); pop(); pop()"} },
        { name: "Recency", input: {"ops":"push(1); push(2); pop(); pop()"} },
        { name: "Repeated value", input: {"ops":"push(3); push(3); pop(); push(3); pop()"} }
    ],
    randomInput() {
        const calls = Array.from({ length: 6 }, () => "push(" + roll(4) + ")");
        return { ops: calls.concat("pop()", "pop()", "pop()").join("; ") };
    },
    code: `class FreqStack {
    map<int, int> freq;
    map<int, stack<int>> sta;
    int m_freq;
public:
    FreqStack() {
        m_freq = 0;
    }
\x20\x20\x20\x20
    void push(int val) {
        m_freq = max(m_freq, ++ freq[val]);
        sta[freq[val]].push(val);
    }
\x20\x20\x20\x20
    int pop() {
        int v = sta[m_freq].top();
        sta[m_freq].pop();
\x20\x20\x20\x20\x20\x20\x20\x20
        -- freq[v];
\x20\x20\x20\x20\x20\x20\x20\x20
        if (sta[m_freq].empty())
            -- m_freq;
\x20\x20\x20\x20\x20\x20\x20\x20
        return v;
    }
};`.split("\n"),
    trace
};
