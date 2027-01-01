import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "779. K-th Symbol in Grammar";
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
        const rows = build();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 158 + rows.length * 66;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 110 : 176;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 106 + 66 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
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

function trace({ n, k }) {
    if (!Number.isInteger(n) || n < 1 || n > 30 || !Number.isInteger(k) || k < 1 || k > 2 ** (n - 1))
        throw Error("Choose row 1–30 and a position within that row.");
    const show = playback();
    function dfs(row, pos, half) {
        const right = pos > half;
        const rows = bit => [
            ["Row", [row], ["indigo"]],
            ["Position", [pos], ["brass"]],
            ["Ranges", row === 1 ? ["1"] : ["1–" + half, (half + 1) + "–" + (2 * half)],
                row === 1 ? ["teal"] : right ? ["neutral", "brass"] : ["brass", "neutral"]],
            ["Symbol", [bit ?? "?"], ["teal"]]
        ];
        if (row === 1) {
            show("BASE", "Row one contains only zero.", () => rows(0));
            return 0;
        }
        show(right ? "RIGHT" : "LEFT", right ? "Subtract half the row length and recurse." : "Keep the position in the shorter row.", () => rows());
        const child = dfs(row - 1, right ? pos - half : pos, Math.floor(half / 2));
        const bit = right ? 1 - child : child;
        show(right ? "FLIP" : "KEEP", right ? "1 − " + child + " = " + bit : "Copy the left half unchanged.", () => rows(bit));
        return bit;
    }
    const result = dfs(n, k, Math.floor(2 ** (n - 2)));
    return show("COMPLETE", "Requested symbol · " + result, () => [
        ["Row", [n]], ["Position", [k]], ["Symbol", [result], ["emerald"]]
    ], result);
}

export default {
    id: 779, title, stageOnly: true,
    subtitle: "Recurse into one half of the row. Flip the returned bit for each right half.",
    fields: [
        { key: "n", type: "number", label: "Row", placeholder: "4" },
        { key: "k", type: "number", label: "Position (1-based)", placeholder: "5" }
    ],
    presets: [
        { name: "Right then left", input: {"n":4,"k":5} },
        { name: "Double flip", input: {"n":3,"k":4} },
        { name: "First row", input: {"n":1,"k":1} }
    ],
    randomInput() {
        const n = 3 + roll(5);
        return { n, k: 1 + roll(2 ** (n - 1)) };
    },
    code: `class Solution {
    int dfs(int N, int K, long half) {
        if (N == 1)
            return 0;

        if (K <= half)
            return dfs(N - 1, K, half / 2);
        else
            return 1 - dfs(N - 1, K - half, half / 2);
    }
\x20\x20\x20\x20
public:
    int kthGrammar(int N, int K){
        return dfs(N, K, pow(2, N - 2));
    }
};`.split("\n"),
    trace
};
