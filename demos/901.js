import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "901. Online Stock Span";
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
                const left = width === 420 ? 110 : 166;
                const room = width - left - 26;
                let y = 80;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(42, ...cells.map(v => 22 + String(v).length * 8));
                    const cols = Math.min(cells.length, Math.max(1, Math.floor(room / size)));
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 12;
                    return { label, cells, colors, cols, top };
                });
                const svg = createAtelierCanvas(width, y + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, cy, w, h, value, tone = "neutral") =>
                    drawPill(svg, x, cy, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                drawCard(svg, 16, 64, width - 32, y - 64);
                for (const { label, cells, colors, cols, top } of bands) {
                    pill((left + 20) / 2, top + 20, left - 32, 30, label, "indigo");
                    const pitch = room / cols;
                    cells.forEach((v, i) => pill(left + (i % cols + 0.5) * pitch,
                        top + 20 + 44 * Math.floor(i / cols), pitch - 5, 36, v, colors[i]));
                }
                pill(width / 2, y + 36, width - 32, 44, note, done ? "emerald" : "teal");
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

function trace({ ops }) {
    const show = playback(), stack = [], spans = [];
    let price, count;
    const build = () => [
        ["Today", [price, "Span " + count], ["brass", "teal"]],
        ["Price", stack.slice(-8).map(pair => pair[0])],
        ["Span", stack.slice(-8).map(pair => pair[1]), stack.slice(-8).map(() => "teal")],
        ["Returns", spans.slice(-12), spans.slice(-12).map(() => "emerald")]
    ];
    for (const call of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^next\(\s*(\d+)\s*\)$/.exec(call);
        if (!match || +match[1] < 1 || +match[1] > 100000) throw Error("Use next(price) with 1 ≤ price ≤ 100000.");
        price = Number(match[1]);
        count = 1;
        show("QUOTE", "Day " + (spans.length + 1) + " starts with a span of one.", build);
        while (stack.length && stack.at(-1)[0] <= price) {
            const [top, span] = stack.pop();
            count += span;
            show("MERGE", top + " ≤ " + price + " · absorb " + span + " more days.", build);
        }
        stack.push([price, count]);
        spans.push(count);
        show("PUSH", "next(" + price + ") returns " + count, build);
    }
    if (!spans.length) throw Error("Enter at least one next(price) call.");
    return show("COMPLETE", spans.length + " calls · latest span " + count, build, spans);
}

export default {
    id: 901, title, stageOnly: true,
    subtitle: "Merge consecutive price spans until the stack top exceeds today's quote.",
    fields: [
        { key: "ops", type: "text", label: "Calls separated by semicolons", placeholder: "next(100); next(80); next(60); next(70); next(60); next(75); next(85)" }
    ],
    presets: [
        { name: "Recovery", input: {"ops":"next(100); next(80); next(60); next(70); next(60); next(75); next(85)"} },
        { name: "Equal prices", input: {"ops":"next(5); next(5); next(5)"} },
        { name: "New high", input: {"ops":"next(9); next(6); next(3); next(10)"} }
    ],
    randomInput() {
        return { ops: Array.from({ length: 7 }, () => "next(" + (10 + roll(91)) + ")").join("; ") };
    },
    code: `class StockSpanner {
    stack<pair<int, int>> sta;
public:
    StockSpanner() {
\x20\x20\x20\x20\x20\x20\x20\x20
    }
\x20\x20\x20\x20
    int next(int price) {
        int cnt = 1;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (sta.size() && sta.top().first <= price)
        {
            cnt += sta.top().second;
            sta.pop();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        sta.push({price, cnt});
\x20\x20\x20\x20\x20\x20\x20\x20
        return cnt;
    }
};`.split("\n"),
    trace
};
