import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "854. K-Similar Strings";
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

function plot(svg, width, { rows }, pill) {
    const left = width === 420 ? 114 : 178;
    rows.forEach(([label, values, tones = []], r) => {
        const y = 180 + (r - (rows.length - 1) / 2) * 52;
        pill((left + 24) / 2, y, left - 34, label, "indigo", 28);
        const pitch = (width - left - 26) / (values.length || 1);
        if (!values.length) pill(left + 28, y, 52, "∅");
        values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
    });
}


function trace({ s1, s2 }) {
    if (s1.length > 20 || [...s1].sort().join("") !== [...s2].sort().join("")) throw Error("Use two anagrams of up to 20 letters.");
    const show = playback(), queue = [], visited = new Set();
    let head = 0, depth = 0, current = s1;
    function build(candidate = current, i = -1, j = -1) {
        const indices = Array.from({ length: current.length }, (_, k) => k);
        const visible = indices.length <= 8 ? indices : [...new Set([i, j, ...indices].filter(k => k >= 0))].slice(0, 8).sort((a, b) => a - b);
        const letters = str => visible.map(k => str[k]);
        const focus = visible.map(k => k === i || k === j ? "brass" : "neutral");
        return { metric: "Depth " + depth, rows: [
            ["Index", visible, focus], ["From", letters(current), focus],
            ["State", letters(candidate), visible.map(k => candidate[k] === s2[k] ? "teal" : "crimson")],
            ["Goal", letters(s2)]
        ] };
    }
    if (s1 === s2) return show("COMPLETE", "Already equal · 0 swaps", build, 0);
    queue.push(s1);
    visited.add(s1);
    show("START", "Red letters differ from the goal.", build);
    while (head < queue.length) {
        const end = queue.length;
        ++depth;
        while (head < end) {
            current = queue[head++];
            const u = [...current];
            const i = u.findIndex((c, k) => c !== s2[k]);
            for (let j = i + 1; j < u.length; ++j) {
                if (u[j] !== s2[i]) continue;
                [u[i], u[j]] = [u[j], u[i]];
                const next = u.join("");
                const frame = () => build(next, i, j);
                if (next === s2) return show("COMPLETE", "First match · minimum swaps " + depth, frame, depth);
                if (!visited.has(next)) {
                    visited.add(next);
                    queue.push(next);
                    show("ENQUEUE", "Swap " + i + " and " + j + " · queue size " + (queue.length - head), frame);
                }
                [u[i], u[j]] = [u[j], u[i]];
            }
        }
    }
    return show("COMPLETE", "No reachable match", build, -1);
}

export default {
    id: 854, title, stageOnly: true,
    subtitle: "Explore one swap per breadth-first layer, fixing the first mismatch.",
    fields: [
        { key: "s1", type: "text", label: "Start" },
        { key: "s2", type: "text", label: "Target anagram" }
    ],
    presets: [
        { name: "One swap", input: {"s1":"ab","s2":"ba"} },
        { name: "Branching", input: {"s1":"aabc","s2":"abca"} },
        { name: "Two choices", input: {"s1":"abcca","s2":"cacba"} },
        { name: "Equal", input: {"s1":"abc","s2":"abc"} }
    ],
    randomInput() {
        const letters = Array.from({ length: 7 }, () => "abcd"[roll(4)]);
        const s1 = letters.join("");
        for (let i = 6; i > 0; --i) {
            const j = roll(i + 1);
            [letters[i], letters[j]] = [letters[j], letters[i]];
        }
        return { s1, s2: letters.join("") };
    },
    code: `class Solution {
public:
    int kSimilarity(string s1, string s2) {
        set<string> visited;
        queue<string> que;
        int step = 0;
        int n = size(s1);

        if (s1 == s2)
            return 0;

        que.push(s1);
        visited.insert(s1);

        while (int s = size(que))
        {
            ++ step;

            while (s --)
            {
                auto u = que.front();
                que.pop();

                for (int i = 0; i < n; ++i)
                    if (u[i] != s2[i])
                    {
                        for (int j = i + 1; j < n; ++j)
                            if (u[j] == s2[i])
                            {
                                swap(u[i], u[j]);

                                if (u == s2)
                                    return step;

                                if (visited.count(u) == 0)
                                {
                                    visited.insert(u);
                                    que.push(u);
                                }
                                swap(u[i], u[j]);
                            }

                        break;
                    }
            }
        }

        return -1;
    }
};`.split("\n"),
    trace
};
