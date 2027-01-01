import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "621. Task Scheduler";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const svg = createAtelierCanvas(w, 420, note);
                drawAtelierHeader(svg, { title, width: w, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, width, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, width, h, String(value), {
                        ...TONES[tone], fontSize: mobile ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, w - 32, 420 - 143);
                draw({ svg, w, pill }, state);
                pill(w / 2, 420 - 41, w - 32, note, "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ w, pill }, { entries, most, n, length, bound, tail }) {
    const pitch = Math.min(98, (w - 52) / entries.length);
    entries.forEach(([key, count], i) => {
        const x = w / 2 + (i - (entries.length - 1) / 2) * pitch;
        const tone = count === most ? "brass" : "neutral";
        pill(x, 103, pitch - 5, key, tone);
        pill(x, 145, pitch - 5, count, tone);
    });
    pill(w / 2, 200, w - 64, "Peak " + most + "  ·  Span " + (n + 1), "indigo");
    const slots = Math.min(10, Math.max(0, bound));
    const step = Math.min(74, (w - 52) / slots);
    for (let i = 0; i < slots; i++) {
        const last = i >= (most - 1) * (n + 1);
        const label = last ? tail[i - (most - 1) * (n + 1)] : i % (n + 1) === 0 ? entries.find(e => e[1] === most)[0] : "·";
        pill(w / 2 + (i - (slots - 1) / 2) * step, 250, step - 3, label, last ? "teal" : label === "·" ? "neutral" : "brass");
    }
    pill(w / 2, 302, w - 64, "Tasks " + length + "  ·  Bound " + bound, "teal");
}

function trace({ tasks, n }) {
    if (!/^[A-Z]*$/.test(tasks) || !Number.isInteger(n) || n < 0) throw Error("Use A–Z and a nonnegative cooldown.");
    const { show, finish } = playback();
    const hit = new Map();
    let most = 0, bound = 0, tail = "";
    const snapshot = () => ({
        entries: [...hit].sort().sort((a, b) => b[1] - a[1]).slice(0, 9),
        most, bound, tail, n, length: tasks.length
    });
    for (const c of tasks) {
        hit.set(c, (hit.get(c) ?? 0) + 1);
        show("COUNT", c + " appears " + hit.get(c) + " times so far.", snapshot);
    }
    const keys = [...hit.keys()].sort();
    for (const c of keys) most = Math.max(most, hit.get(c));
    bound = (most - 1) * (n + 1);
    show("SPANS", "(peak − 1) × (n + 1) = " + bound, snapshot);
    for (const c of keys) if (most === hit.get(c)) {
        bound++;
        tail += c;
        show("TAIL", "Add one final slot for " + c + ".", snapshot);
    }
    const result = Math.max(tasks.length, bound);
    return finish(result, "max(" + tasks.length + ", " + bound + ") = " + result, snapshot);
}

export default {
    id: 621, title, stageOnly: true,
    subtitle: "Count the busiest letters, build cooldown spans and compare against task count.",
    fields: [
        {"key":"tasks","type":"text","label":"Tasks · A–Z","placeholder":"AAABBB"},
        {"key":"n","type":"number","label":"Cooldown","placeholder":"2"}
    ],
    presets: [
        {"name":"Idle slots","input":{"tasks":"AAABBB","n":2}},
        {"name":"Dense","input":{"tasks":"AAABBBCDEF","n":2}},
        {"name":"No cooldown","input":{"tasks":"AAA","n":0}},
        {"name":"Tied leaders","input":{"tasks":"AABBCC","n":3}}
    ],
    randomInput() {
        return { tasks: Array.from({ length: 9 }, () => "ABCDE"[roll(5)]).join(""), n: roll(5) };
    },
    code: `class Solution {
public:
    int leastInterval(vector<char>& tasks, int n) {
        map<char, int> hit;
        int most = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : tasks)
            ++ hit[c];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& h : hit)
            most = max(most, h.second);
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = (most - 1) * (n + 1);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& h : hit)
            if (most == h.second)
                ++ ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        return max((int)tasks.size(), ret);
    }
};`.split("\n"),
    trace
};
