import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES, svgEl } from "../site/atelier_svg.js";

const title = "838. Push Dominoes";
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
                const height = 244 + state.rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral") =>
                    drawPill(svg, x, y, w, 34, String(text), { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                plot(svg, width, state, pill);
                const left = width === 420 ? 106 : 164;
                state.rows.forEach(([label, values, colors = []], r) => {
                    const y = 188 + r * 58;
                    pill((left + 22) / 2, y, left - 34, label, "indigo");
                    const pitch = (width - left - 26) / (values.length || 1);
                    values.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal");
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

function plot(svg, width, { line, colors, overview }) {
    const pitch = (width - (overview ? 72 : 132)) / line.length;
    line.forEach((v, i) => {
        const x = (overview ? 36 : 106) + (i + .5) * pitch;
        const tilt = v === "." ? 0 : v === "R" ? 18 : -18;
        svg.appendChild(svgEl("rect", { x: x - 5, y: 87, width: 10, height: 48, rx: 3,
            transform: "rotate(" + tilt + " " + x + " 135)", fill: TONES[colors[i]].fg }));
    });
}

function trace({ dominoes }) {
    if (!/^[LR.]+$/.test(dominoes)) throw Error("Use L, R and dots.");
    const n = dominoes.length, force = Array(n).fill(0), line = [...dominoes], show = playback();
    const build = i => () => {
        const start = Math.max(0, Math.min(i - 4, n - 9));
        const values = force.slice(start, start + 9);
        const color = (v, index) => index === i ? "brass" : v > 0 ? "teal" : v < 0 ? "indigo" : "neutral";
        const colors = values.map((v, j) => color(v, start + j));
        const overview = n > 9 && n <= 16;
        return { line: overview ? line : line.slice(start, start + 9), colors: overview ? force.map(color) : colors, overview, rows: [
            ["Index", values.map((_, j) => j + start), colors],
            ["Force", values, colors],
            ["State", line.slice(start, start + 9), colors]
        ] };
    };
    let right = 0, left = 0;
    show("START", "Each push starts with strength " + n, build(-1));
    for (let i = 0; i < n; i++) {
        right = line[i] === "R" ? n : line[i] === "L" ? 0 : Math.max(right - 1, 0);
        force[i] += right;
        show("RIGHT →", "Index " + i + " · add " + right, build(i));
    }
    for (let i = n - 1; i >= 0; i--) {
        left = line[i] === "L" ? n : line[i] === "R" ? 0 : Math.max(left - 1, 0);
        force[i] -= left;
        show("← LEFT", "Index " + i + " · subtract " + left, build(i));
    }
    for (let i = 0; i < n; i++) {
        line[i] = force[i] > 0 ? "R" : force[i] < 0 ? "L" : ".";
        show("RESOLVE", "Index " + i + " · " + (line[i] === "." ? "balanced" : "fall " + line[i]), build(i));
    }
    const result = line.join("");
    return show("COMPLETE", n <= 36 ? result : "Final state · first nine shown", build(-1), result);
}

export default {
    id: 838, title, stageOnly: true,
    subtitle: "Add rightward force, subtract leftward force, then resolve each net force by sign.",
    fields: [
        { key: "dominoes", type: "string", label: "Dominoes (L, R, .)" }
    ],
    presets: [
        { name: "Balance", input: {"dominoes":"R...L"} },
        { name: "Mixed pushes", input: {"dominoes":".L.R...LR..L.."} },
        { name: "Outward", input: {"dominoes":"L...R"} }
    ],
    randomInput() {
        return { dominoes: Array.from({ length: 9 }, () => "LR..."[roll(5)]).join("") };
    },
    code: `class Solution {
public:
    string pushDominoes(string dominoes) {
        int n = dominoes.size();
        vector<int> force(n, 0);  // net force applied at each position
        int forceFromRight = 0;

        // First pass: simulate force from rightward 'R' dominoes
        for (int i = 0; i < n; ++i) {
            if (dominoes[i] == 'R') {
                forceFromRight = n;  // max force when we see 'R'
            } else if (dominoes[i] == 'L') {
                forceFromRight = 0;  // reset force when we see 'L'
            } else {
                forceFromRight = max(forceFromRight - 1, 0);  // decay force over distance
            }
            force[i] += forceFromRight;
        }

        int forceFromLeft = 0;

        // Second pass: simulate force from leftward 'L' dominoes
        for (int i = n - 1; i >= 0; --i) {
            if (dominoes[i] == 'L') {
                forceFromLeft = n;
            } else if (dominoes[i] == 'R') {
                forceFromLeft = 0;
            } else {
                forceFromLeft = max(forceFromLeft - 1, 0);
            }
            force[i] -= forceFromLeft;  // subtract because left force is in opposite direction
        }

        // Final pass: determine result based on net force
        for (int i = 0; i < n; ++i) {
            if (force[i] > 0) {
                dominoes[i] = 'R';  // more force from right
            } else if (force[i] < 0) {
                dominoes[i] = 'L';  // more force from left
            } else {
                dominoes[i] = '.';  // balanced or no force
            }
        }

        return dominoes;
    }
};`.split("\n"),
    trace
};
