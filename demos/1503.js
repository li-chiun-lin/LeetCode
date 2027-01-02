import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1503. Last Moment Before All Ants Fall Out of a Plank";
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
        if (done) rows.push(["Return", [result], ["emerald"]]);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 112 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(34, ...cells.map(v => String(v).length * 9 + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 4;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO,
                        fontSize: Math.min(width === 420 ? 13 : 16, (w - 10) / (0.63 * String(value).length))
                    });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ n, left, right }) {
    if (!Number.isInteger(n) || n < 1 || ![...left, ...right].every(x => Number.isInteger(x) && x >= 0 && x <= n))
        throw Error("Use integer positions between 0 and n.");
    const show = playback(), times = [];
    const positions = n <= 12 ? Array.from({ length: n + 1 }, (_, i) => i) :
        [...new Set([0, ...left, ...right, n])].sort((a, b) => a - b);
    let best = 0, active = -1, exit = -1;
    const build = () => {
        const colors = positions.map(x => x === active ? "brass" : x === exit ? "emerald" :
            x > Math.min(active, exit) && x < Math.max(active, exit) ? "teal" : "neutral");
        return [
            ["Position", positions, colors],
            ["Ants", positions.map(x => left.includes(x) ? "←" : right.includes(x) ? "→" : "·"), colors],
            ["Trips", times], ["Last (s)", [best], ["emerald"]]
        ];
    };
    show("PLANK", "At a collision, swap identities.", build);
    for (const x of left) {
        active = x;
        exit = 0;
        best = Math.max(best, x);
        times.push(x);
        show("LEFT", "From " + x + " to 0 takes " + x + " s.", build);
    }
    for (const x of right) {
        active = x;
        exit = n;
        best = Math.max(best, n - x);
        times.push(n - x);
        show("RIGHT", n + " − " + x + " = " + (n - x) + " s", build);
    }
    active = exit = -1;
    return show("COMPLETE", "Last fall at " + best + " s.", build, best);
}

export default {
    id: 1503, title, stageOnly: true,
    subtitle: "Treat turns as ants exchanging identities. The longest straight trip gives the last fall time.",
    fields: [
        {"key":"n","type":"number","label":"Plank length","placeholder":"4"},
        {"key":"left","type":"array","label":"Moving left","placeholder":"4,3"},
        {"key":"right","type":"array","label":"Moving right","placeholder":"0,1"}
    ],
    presets: [
        {"name":"Opposing ants","input":{"n":4,"left":[4,3],"right":[0,1]}},
        {"name":"Only right","input":{"n":7,"left":[],"right":[2,5]}},
        {"name":"Already at exits","input":{"n":6,"left":[0],"right":[6]}}
    ],
    randomInput() {
        const n = 5 + roll(4), left = [], right = [];
        for (let x = 0; x <= n; x++) (roll(2) ? left : right).push(x);
        return { n, left, right };
    },
    code: `class Solution {
public:
    int getLastMoment(int n, vector<int>& left, vector<int>& right) {
        int m = 0;

        for (int x : left)
            m = max(m, x);

        for (int x : right)
            m = max(m, n - x);

        return m;
    }
};`.split("\n"),
    trace
};
