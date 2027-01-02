import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1545. Find Kth Bit in Nth Binary String";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) return;
        const rows = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const left = mobile ? 110 : 160;
                const space = width - left - 28;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(39, ...cells.map(v => String(v).length * (mobile ? 9 : 10) + 18));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 22;
                    top += 46 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const fontSize = Math.min(mobile ? 14 : 16, (w - 12) / (0.63 * Math.max(1, text.length)));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
            }
        }] };
        if (done) {
            Object.assign(step, { result, computationComplete: true });
            if (steps.length >= 100) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    };
}

function trace({ n, k }) {
    const show = playback();
    if (!Number.isInteger(n) || n < 1 || n > 20 || !Number.isInteger(k) || k < 1 || k >= 2 ** n)
        throw Error("Use n from 1 to 20 and k from 1 to 2^n - 1.");
    function rev(level, index) {
        const len = 2 ** level - 1, mid = (len - 1) / 2;
        const right = index > mid;
        const next = right ? len - 1 - index : index;
        let bit = level === 1 ? 0 : index === mid ? 1 : null;
        const build = () => [
            ["Call", ["n = " + level, "index = " + index]],
            ["Range", [mid ? "0…" + (mid - 1) : "∅", mid, mid ? (mid + 1) + "…" + (len - 1) : "∅"],
                [index < mid ? "brass" : "neutral", index === mid ? "brass" : "neutral", right ? "brass" : "neutral"]],
            ["Bit", [bit ?? "?"], ["teal"]]
        ];
        if (bit === null) {
            show(right ? "MIRROR" : "LEFT", right ? "Reflect to index " + next + ", then invert." : "Keep the index in the previous level.", build);
            const child = rev(level - 1, next);
            bit = right ? 1 - child : child;
            show(right ? "INVERT" : "RETURN", right ? "1 - " + child + " = " + bit : "Copy bit " + bit + " from the left half.", build);
        } else {
            show("BASE", level === 1 ? "S1 contains only zero." : "The center bit is one.", build);
        }
        return bit;
    }
    const result = String(rev(n, k - 1));
    return show("COMPLETE", "Position " + k + " has bit " + result + ".", () => [
        ["Level", [n]], ["Index", [k - 1]], ["Bit", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1545, title, stageOnly: true,
    subtitle: "Reflect right-side indices and invert their bits as recursion returns.",
    fields: [
        {"key":"n","type":"number","label":"Level n","placeholder":"4"},
        {"key":"k","type":"number","label":"Position k (1-based)","placeholder":"11"}
    ],
    presets: [
        {"name":"Two mirrors","input":{"n":4,"k":11}},
        {"name":"Center","input":{"n":3,"k":4}},
        {"name":"Base","input":{"n":1,"k":1}}
    ],
    randomInput() {
        const n = 2 + roll(5);
        return { n, k: 1 + roll(2 ** n - 1) };
    },
    code: `class Solution {
public:
    int rev(int n, int k)
    {
        if (n == 1)
            return 0;

        int len = (1 << n) - 1;
        int mid = (1 << (n - 1)) - 1;

        if (k < mid)
        {
            return rev(n - 1, k);
        }
        else if (k > mid)
        {
            return 1 - rev(n - 1, len - 1 - k);
        }
        else
        {
            return 1;
        }
    }

    char findKthBit(int n, int k) {
        return rev(n, k - 1) + '0';
    }
};`.split("\n"),
    trace
};
