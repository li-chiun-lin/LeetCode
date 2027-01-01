import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "933. Number of Recent Calls";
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
                const top = 64, height = top + 98 + state.rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                const pill = (x, y, w, value, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                drawCard(svg, 16, top, width - 32, height - top - 74);
                const left = width === 420 ? 120 : 176;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 39 + 54 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (values.length || 1);
                    if (!values.length) pill(left + 36, y, 64, "∅");
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 5, v, colors[i]));
                });
                pill(width / 2, height - 37, width - 32, note, done ? "emerald" : "teal", 42);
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
    const show = playback(), queue = [], result = [];
    let head = 0, t = 0;
    function build() {
        const recent = result.slice(-5);
        return { rows: [
            ["Window", ["[" + (t - 3000) + ", " + t + "]"], ["brass"]],
            ["Front", queue.slice(head, head + 1), [queue[head] < t - 3000 ? "crimson" : "teal"]],
            ["Back", queue.slice(-1), ["teal"]],
            ["Size", [queue.length - head], ["brass"]],
            ["Returns", recent, recent.map(() => "emerald")]
        ] };
    }
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^ping\(\s*(\d+)\s*\)$/.exec(op);
        if (!match || +match[1] <= t || +match[1] > 1e9)
            throw Error("Use strictly increasing ping(t) calls with 1 ≤ t ≤ 10⁹.");
        t = +match[1];
        queue.push(t);
        show("PUSH", "Append " + t + " to the queue.", build);
        while (head < queue.length && queue[head] + 3000 < t) {
            const expired = queue[head++];
            show("EXPIRE", expired + " falls before the window.", build);
        }
        result.push(queue.length - head);
        show("COUNT", "ping(" + t + ") returns " + result.at(-1), build);
    }
    return show("COMPLETE", result.length + " calls · latest counts shown", build, result);
}

export default {
    id: 933, title, stageOnly: true,
    subtitle: "Push each request and remove timestamps strictly before the inclusive window.",
    fields: [
        {"key":"ops","type":"text","label":"Ping calls separated by semicolons","placeholder":"ping(1); ping(100); ping(3001); ping(3002)"}
    ],
    presets: [
        {"name":"Inclusive edge","input":{"ops":"ping(1); ping(100); ping(3001); ping(3002)"}},
        {"name":"Long gap","input":{"ops":"ping(10); ping(11); ping(5000)"}},
        {"name":"Single call","input":{"ops":"ping(42)"}}
    ],
    randomInput() {
        let t = 0;
        return { ops: Array.from({ length: 7 }, () => "ping(" + (t += 1 + roll(2000)) + ")").join("; ") };
    },
    code: `class RecentCounter {
    queue<int> q;
public:
    RecentCounter() {
\x20\x20\x20\x20\x20\x20\x20\x20
    }
\x20\x20\x20\x20
    int ping(int t) {
        q.push(t);
\x20\x20\x20\x20\x20\x20\x20\x20
        while (q.size() && q.front() + 3000 < t)
            q.pop();
\x20\x20\x20\x20\x20\x20\x20\x20
        return q.size();
    }
};`.split("\n"),
    trace
};
