import { createAtelierCanvas, drawAtelierHeader, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "1226. The Dining Philosophers";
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
                const height = 485;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                plot(svg, width, pill, state);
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

const actions = [[1, 1], [2, 1], [0, 3], [2, 2], [1, 2]];
const labels = ["Pick left", "Pick right", "Eat", "Put right", "Put left"];

function plot(svg, width, pill, { owner, meals, p, round, event }) {
    const mid = width / 2;
    pill(99, 33, 160, "Round " + round, "indigo");
    svg.appendChild(svgEl("circle", { cx: mid, cy: 242, r: 122,
        fill: TONES.neutral.fill, stroke: TONES.neutral.border }));
    for (let j = 0; j < 5; j++) {
        const angle = j * 2 * Math.PI / 5;
        const fork = angle - Math.PI / 5;
        pill(mid + 146 * Math.sin(angle), 242 - 146 * Math.cos(angle), 94,
            "P" + j + " · " + meals[j], j === p ? "brass" : "indigo");
        pill(mid + 111 * Math.sin(fork), 242 - 111 * Math.cos(fork), 84,
            "F" + j + (owner[j] < 0 ? "" : "→P" + owner[j]), owner[j] < 0 ? "neutral" : "teal", 29);
    }
    pill(mid, 242, 114, event, p < 0 ? "emerald" : "brass");
}

function trace({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 4) throw Error("Use 1 to 4 rounds.");
    const show = playback(), result = [], owner = Array(5).fill(-1), meals = Array(5).fill(0);
    // Give each thread one runnable operation per sweep. Blocked locks wait.
    for (let round = 1; round <= n; round++) {
        const pc = Array(5).fill(0);
        while (pc.some(stage => stage < 7)) {
            for (let p = 0; p < 5; p++) {
                const stage = pc[p];
                if (stage === 7) continue;
                const right = (p + 1) % 5;
                const [first, second] = p % 2 ? [right, p] : [p, right];
                if (stage < 2) {
                    const fork = stage ? second : first;
                    if (owner[fork] !== -1) continue;
                    owner[fork] = p;
                    show("LOCK", "P" + p + " locks F" + fork + (stage ? " second." : " first."),
                        () => ({ owner, meals, p, round, event: "Lock F" + fork }));
                } else {
                    const event = labels[stage - 2];
                    result.push([p, ...actions[stage - 2]]);
                    if (stage === 4) meals[p]++;
                    show("CALLBACK", "P" + p + " · " + event + "   [" + result.at(-1) + "]",
                        () => ({ owner, meals, p, round, event }));
                    if (stage === 6) owner[second] = owner[first] = -1;
                }
                pc[p]++;
            }
        }
    }
    return show("COMPLETE", "Each philosopher ate " + n + (n === 1 ? " meal." : " meals."),
        () => ({ owner, meals, p: -1, round: n, event: "All free" }), result);
}

export default {
    id: 1226, title, stageOnly: true,
    subtitle: "Acquire mutexes in parity order, then run the five callbacks while both forks are locked.",
    fields: [
        {"key":"n","type":"number","label":"Rounds per philosopher (1–4)","placeholder":"1"}
    ],
    presets: [
        {"name":"One round","input":{"n":1}},
        {"name":"Two rounds","input":{"n":2}},
        {"name":"Four rounds","input":{"n":4}}
    ],
    randomInput() {
        return { n: 1 + roll(4) };
    },
    code: `class DiningPhilosophers {
    static const int n = 5;
    vector<mutex> mu;
public:
    DiningPhilosophers() {
        mu = vector<mutex>(n);
    }

    void wantsToEat(int philosopher,
                    function<void()> pickLeftFork,
                    function<void()> pickRightFork,
                    function<void()> eat,
                    function<void()> putLeftFork,
                    function<void()> putRightFork) {

        int l = philosopher;
        int r = (l + 1) % n;

        if (l % 2)
            swap(l, r);

        unique_lock<mutex> lck1(mu[l], defer_lock);
        unique_lock<mutex> lck2(mu[r], defer_lock);

        lck1.lock();
        lck2.lock();

        pickLeftFork();
        pickRightFork();

        eat();

        putRightFork();
        putLeftFork();
    }
};`.split("\n"),
    trace
};
