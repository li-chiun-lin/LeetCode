import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "762. Prime Number of Set Bits in Binary Representation";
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
                const height = 156 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 138);
                const left = width === 420 ? 120 : 180;
                rows.forEach(([label, values, colors = [], size = 160], r) => {
                    const y = 100 + r * 54;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const cells = values.length ? values : ["∅"];
                    const pitch = Math.min(size, (width - left - 24) / cells.length);
                    cells.forEach((value, i) => {
                        const x = (left + width - 24) / 2 + (i + 0.5 - cells.length / 2) * pitch;
                        drawPill(svg, x, y, pitch - 4, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: 16
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

const primes = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31]);

function trace({ left, right }) {
    if (![left, right].every(Number.isInteger) || left < 1 || left > right || right > 1e6)
        throw Error("Require 1 ≤ left ≤ right ≤ 1,000,000.");
    const show = playback();
    let count = 0, bits, ones, current;
    const build = () => {
        const rows = [["Number", [current], ["indigo"]]];
        for (let i = 0; i < bits.length; i += 10) {
            const group = bits.slice(i, i + 10);
            rows.push([i ? "Low bits" : "Binary", group, group.map(b => b === "1" ? "brass" : "neutral"), 46]);
        }
        return [...rows, ["Set bits", [ones, primes.has(ones) ? "prime" : "not prime"],
            ["brass", primes.has(ones) ? "emerald" : "crimson"]], ["Count", [count], ["teal"]]];
    };
    for (let i = left; i <= right; i++) {
        current = i;
        bits = [...i.toString(2)];
        ones = bits.filter(b => b === "1").length;
        const hit = primes.has(ones);
        if (hit) count++;
        show(hit ? "COUNT" : "SKIP", i + " has " + ones + " set bit(s). " + (hit ? "Increment the count." : "Keep the count."), build);
    }
    return show("COMPLETE", "Prime bit counts in [" + left + ", " + right + "] · " + count, build, count);
}

export default {
    id: 762, title, stageOnly: true,
    subtitle: "Scan both endpoints and count a number only when its population count is prime.",
    fields: [
        {"key":"left","type":"number","label":"Left","placeholder":"6"},
        {"key":"right","type":"number","label":"Right","placeholder":"10"}
    ],
    presets: [
        {"name":"Across eight","input":{"left":6,"right":10}},
        {"name":"Four bits","input":{"left":10,"right":15}},
        {"name":"Power of two","input":{"left":32,"right":32}}
    ],
    randomInput() {
        const left = 1 + roll(120);
        return { left, right: left + 4 + roll(8) };
    },
    code: `bool isp[] = {false, false, true, true, false, true, false, true, false, false, false,
             true, false, true, false, false, false, true, false, true, false,
              false, false, true, false, false, false, false, false, true, false, true, false};

class Solution {
public:
    int countPrimeSetBits(int left, int right) {
        int cnt = 0;

        for (int i = left; i <= right; ++i)
            if (isp[__builtin_popcount(i)])
                ++ cnt;

        return cnt;
    }
};`.split("\n"),
    trace
};
