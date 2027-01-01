import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "853. Car Fleet";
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
                const svg = createAtelierCanvas(width, 370, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, 232);
                const pill = (x, y, w, text, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                pill(117, 33, 198, state.metric, "indigo", 28);
                plot(svg, width, state, pill);
                drawPill(svg, width / 2, 332, width - 32, 42, note, { ...TONES[done ? "emerald" : "teal"], fontSize: width === 420 ? 14 : 17 });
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

const fmt = t => Number(t.toPrecision(6));

function plot(svg, width, { cars, target, t0 }, pill) {
    pill(width / 2, 94, width - 80, "Target " + target + "    ·    Fleet time " + fmt(t0), "indigo");
    const focus = cars.findIndex(car => car[3] === "brass");
    const start = Math.max(0, Math.min(focus - 1, cars.length - 3));
    const visible = width === 420 ? cars.slice(start, start + 3) : cars;
    const pitch = (width - 56) / visible.length;
    visible.forEach(([p, speed, time, tone], i) => {
        const x = 28 + (i + 0.5) * pitch;
        pill(x, 145, pitch - 6, p + " mi", tone);
        pill(x, 197, pitch - 6, speed + " mph");
        pill(x, 249, pitch - 6, time + " h", tone);
    });
}

function trace({ target, position, speed }) {
    if (!position.length || position.length !== speed.length || !speed.every(v => v > 0) ||
        !position.every(p => p >= 0 && p < target)) throw Error("Pair each position before the target with a positive speed.");
    const cars = position.map((p, i) => [p, speed[i]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const show = playback();
    let fleet = 0, t0 = 0, i = cars.length - 1;
    function build() {
        const start = Math.max(0, Math.min(i - 1, cars.length - 5));
        return { metric: "Fleets " + fleet, t0, target, cars: cars.slice(start, start + 5).map(([p, v, t, lead], k) =>
            [p, v, t == null ? "?" : fmt(t), start + k === i ? "brass" : t == null ? "neutral" : lead ? "teal" : "indigo"]) };
    }
    show("SORT", "Read starting positions from right to left.", build);
    for (; i >= 0; --i) {
        const [p, v] = cars[i];
        const t = Math.fround(Math.fround(target - p) / Math.fround(v));
        const lead = t > t0, prev = t0;
        cars[i].push(t, lead);
        if (lead) {
            ++fleet;
            t0 = t;
        }
        show(lead ? "NEW FLEET" : "MERGE", fmt(t) + (lead ? " > " : " ≤ ") + fmt(prev) + " hours", build);
    }
    return show("COMPLETE", "Fleets reaching the target · " + fleet, build, fleet);
}

export default {
    id: 853, title, stageOnly: true,
    subtitle: "Scan from the target backward. A car joins the fleet ahead if it arrives no later.",
    fields: [
        { key: "target", type: "number", label: "Destination" },
        { key: "position", type: "array", label: "Starting positions" },
        { key: "speed", type: "array", label: "Speeds" }
    ],
    presets: [
        { name: "Three fleets", input: {"target":12,"position":[10,8,0,5,3],"speed":[2,4,1,1,3]} },
        { name: "Meet at target", input: {"target":10,"position":[0,5],"speed":[2,1]} },
        { name: "No catches", input: {"target":9,"position":[1,3,6],"speed":[2,2,2]} }
    ],
    randomInput() {
        return { target: 20, position: [1, 4, 8, 11, 16, 18], speed: Array.from({ length: 6 }, () => 1 + roll(6)) };
    },
    code: `class Solution {
public:
    int carFleet(int target, vector<int>& position, vector<int>& speed) {
        int n = position.size();
        vector<pair<int, int>> vec(n);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            vec[i] = {position[i], speed[i]};
\x20\x20\x20\x20\x20\x20\x20\x20
        // sort by the initial position
        sort(begin(vec), end(vec));
\x20\x20\x20\x20\x20\x20\x20\x20
        int fleet = 0;
        float t0 = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = n - 1; i >= 0; --i)
        {
            // compute the distance away from target and\x20
            // how much time it takes to reach target
            float d = target - vec[i].first;
            float t = d / vec[i].second;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // if it takes sooner than the previous fleet,\x20
            // it must slow down
            if (t <= t0)
            {
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            }
            // otherwise, it become another fleet
            else
            {
                ++ fleet;
                t0 = t;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return fleet;
    }
};`.split("\n"),
    trace
};
