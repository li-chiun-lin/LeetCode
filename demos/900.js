import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "900. RLE Iterator";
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
                const pairedSize = Math.max(39, ...state.rows.slice(0, 2).flatMap(([, values]) =>
                    values.map(v => String(v).length * 8 + 18)));
                const bands = state.rows.map(([label, values, colors = []], row) => {
                    const cells = values.length ? values : ["∅"];
                    const size = row < 2 ? pairedSize : Math.max(39, ...cells.map(v => String(v).length * 8 + 18));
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

function trace({ encoding, ops }) {
    if (!Array.isArray(encoding) || encoding.length % 2 || !encoding.every(x => Number.isInteger(x) && x >= 0))
        throw Error("Use nonnegative count and value pairs.");
    const lengths = [], runs = [], result = [], show = playback();
    for (let i = 0; i + 1 < encoding.length; i += 2) {
        lengths.push(encoding[i]);
        runs.push(encoding[i + 1]);
    }
    let head = 0, need = 0;
    const build = () => ({ rows: [
        ["Value", runs.slice(head, head + 5), ["brass"]],
        ["Count", lengths.slice(head, head + 5), ["brass"]],
        ["Needed", [need], ["indigo"]],
        ["Returns", result.slice(-8), result.slice(-8).map(v => v < 0 ? "crimson" : "teal")]
    ] });
    show("QUEUE", "Gold marks the front of both queues.", build);
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^next\(\s*(\d+)\s*\)$/.exec(op);
        if (!match || !Number(match[1])) throw Error("Use next(n) with a positive integer.");
        need = Number(match[1]);
        show("NEXT", "Consume " + need + " elements.", build);
        while (head < lengths.length && lengths[head] < need) {
            need -= lengths[head++];
            show("ADVANCE", "Discard the short run and reduce the request.", build);
        }
        if (head < lengths.length) {
            lengths[head] -= need;
            need = 0;
            result.push(runs[head]);
            show("RETURN", "Last consumed value → " + runs[head], build);
        } else {
            result.push(-1);
            show("EXHAUSTED", "No run remains. Return −1.", build);
        }
    }
    return show("COMPLETE", result.length + " requests processed", build, result);
}

export default {
    id: 900, title, stageOnly: true,
    subtitle: "Keep counts and values in parallel queues. Advance only when the front count is too small.",
    fields: [
        { key: "encoding", type: "array", label: "Count and value pairs", placeholder: "3,8,0,9,2,5" },
        { key: "ops", type: "text", label: "Requests separated by semicolons", placeholder: "next(2); next(1); next(1); next(2)" }
    ],
    presets: [
        { name: "Empty run", input: {"encoding":[3,8,0,9,2,5],"ops":"next(2); next(1); next(1); next(2)"} },
        { name: "Exact match", input: {"encoding":[2,4,1,6],"ops":"next(2); next(1); next(1)"} },
        { name: "Cross runs", input: {"encoding":[1,2,2,3,4,7],"ops":"next(5); next(2)"} }
    ],
    randomInput() {
        const encoding = Array.from({ length: 4 }, () => [roll(5), roll(10)]).flat();
        return { encoding, ops: Array.from({ length: 4 }, () => "next(" + (1 + roll(4)) + ")").join("; ") };
    },
    code: `class RLEIterator {
    queue<int> run;
    queue<int> length;
public:
    RLEIterator(vector<int>& encoding) {
        for (int i = 0; i + 1 < encoding.size(); i += 2)
        {
            length.push(encoding[i]);
            run.push(encoding[i + 1]);
        }
    }
\x20\x20\x20\x20
    int next(int n) {
        while (length.size() && length.front() < n)
        {
            n -= length.front();
            length.pop();
            run.pop();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (length.size())
        {
            length.front() -= n;
            return run.front();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
};`.split("\n"),
    trace
};
