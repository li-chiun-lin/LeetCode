import { createAtelierCanvas, drawAtelierHeader, drawPill, drawCard, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1317. Convert Integer to the Sum of Two No-Zero Integers";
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
                const { rows } = state;
                const cols = Math.max(1, ...rows.map(([, cells]) => cells.length));
                const pitch = Math.min(76, (width - 112) / cols);
                const height = 156 + rows.length * 50;
                const svg = createAtelierCanvas(width, height, note);
                drawCard(svg, 12, 64, width - 24, height - 134);
                const left = (width - pitch * cols + 76) / 2;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 75 + r * 50 + 22;
                    drawPill(svg, left - 40, y, 70, 28, label, TONES.indigo);
                    cells.forEach((value, c) => {
                        const x = left + pitch * (c + 0.5);
                        drawPill(svg, x, y, pitch - 3, Math.min(38, pitch), value,
                            { ...(TONES[colors[c]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 18 });
                    });
                });
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 119, 33, 206, 28, state.caption, { ...TONES.indigo, fontSize: 14 });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function check(x) {
    while (x) {
        if (x % 10 === 0) return false;
        x = Math.floor(x / 10);
    }
    return true;
}

function trace({ n }) {
    if (!Number.isInteger(n) || n < 2 || n > 10000) throw Error("Use a sum from 2 to 10000.");
    const show = playback();
    for (let i = 1; i <= Math.floor(n / 2); i++) {
        const b = n - i;
        const ok = check(i) && check(b);
        const build = () => ({
            caption: i + " + " + b + " = " + n,
            rows: [i, b].map((v, j) => {
                const digits = [...String(v).padStart(String(n).length)];
                return [j ? "B" : "A", digits, digits.map(d => d === "0" ? "crimson"
                    : d === " " ? "neutral" : ok ? "emerald" : "brass")];
            })
        });
        if (ok) return show("FOUND", "Both numbers contain only nonzero digits.", build, [i, b]);
        show("REJECT", "A zero rules out this pair. Increase A by one.", build);
    }
    return show("COMPLETE", "No pair found.", () => ({ caption: "No match", rows: [] }), [0, 0]);
}

export default {
    id: 1317, title, stageOnly: true,
    subtitle: "Test complementary pairs in order and reject zero digits.",
    fields: [
        {"key":"n","type":"number","label":"Sum","placeholder":"11"}
    ],
    presets: [
        {"name":"Skip ten","input":{"n":11}},
        {"name":"Several zeros","input":{"n":1010}},
        {"name":"Smallest sum","input":{"n":2}}
    ],
    randomInput() {
        return { n: 100 * (1 + roll(90)) + roll(10) };
    },
    code: `class Solution {
public:
    bool check(int x)
    {
        while (x)
        {
            if (x % 10 == 0)
                return false;

            x /= 10;
        }

        return true;
    }
    vector<int> getNoZeroIntegers(int n) {
        int n2 = n / 2;

        for (int i = 1; i <= n2; ++i)
        {
            if (check(i) && check(n - i))
                return {i, n - i};
        }

        return {0, 0};
    }
};`.split("\n"),
    trace
};
