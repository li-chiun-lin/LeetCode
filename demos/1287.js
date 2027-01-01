import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1287. Element Appearing More Than 25% In Sorted Array";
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
                const left = width === 420 ? 112 : 168;
                const space = width - left - 26;
                let top = 78;
                const bands = rows.map(([label, cells, tones = []]) => {
                    const size = Math.max(44, ...cells.map(v => String(v).length * 10 + 22));
                    const columns = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 24;
                    top += 48 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 84, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 6);
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

export function trace({ arr }) {
    if (!arr.length || arr.some((v, i) => !Number.isInteger(v) || v < arr[i - 1]))
        throw Error("Enter sorted integers.");
    const show = playback(), gap = Math.floor(arr.length / 4);
    for (let i = 0; i + gap < arr.length; i++) {
        const j = i + gap, match = arr[i] === arr[j];
        const rows = () => {
            const indices = gap > 7 ? [i, i + 1, "…", j - 1, j] :
                Array.from({ length: gap + 1 }, (_, k) => i + k);
            const colors = indices.map(k => k === i || k === j ? "brass" : "neutral");
            return [
                ["Offset", [gap, "Span " + (gap + 1)]],
                ["Index", indices, colors],
                ["Value", indices.map(k => arr[k] ?? "…"), match ? indices.map(() => "emerald") : colors]
            ];
        };
        show("COMPARE", match ? "Equal endpoints guarantee a constant run." : "Different endpoints. Advance one index.", rows);
        if (match) return show("COMPLETE", arr[i] + " occupies more than one quarter.", rows, arr[i]);
    }
    return show("COMPLETE", "No matching endpoints.", () => [["Return", [0]]], 0);
}

export default {
    id: 1287, title, stageOnly: true,
    subtitle: "Compare sorted entries a quarter of the array apart.",
    fields: [
        {"key":"arr","type":"array","label":"Sorted integers","placeholder":"1,2,2,6,6,6,6,7,10"}
    ],
    presets: [
        {"name":"Middle run","input":{"arr":[1,2,2,6,6,6,6,7,10]}},
        {"name":"Last run","input":{"arr":[1,2,3,4,5,8,8,8]}},
        {"name":"Singleton","input":{"arr":[5]}}
    ],
    randomInput() {
        const x = 1 + roll(5);
        const arr = Array.from({ length: 7 }, (_, i) => i + 1);
        arr.splice(x, 0, x, x, x);
        return { arr };
    },
    code: `class Solution {
public:
    int findSpecialInteger(vector<int>& arr) {
        int n4 = arr.size() / 4;

        for (int i = 0; i < arr.size() - n4; ++i)
            if (arr[i] == arr[i + n4])
                return arr[i];
        return 0;
    }
};`.split("\n"),
    trace
};
