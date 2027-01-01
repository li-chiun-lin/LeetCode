import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1053. Previous Permutation With One Swap";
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
    const show = playback(), a = [...arr];
    let i = a.length - 2, j = -1;
    function build() {
        const start = Math.max(0, Math.min(i - 2, a.length - 9));
        const values = a.slice(start, start + 9);
        const indices = values.map((_, k) => start + k);
        if (j >= start + 9) {
            indices.push("…", j);
            values.push("…", a[j]);
        }
        const colors = indices.map(k => k === i ? "brass" : k === j ? "teal" : "neutral");
        return [["Index", indices, colors], ["Array", values, colors], ["Pointers", ["i = " + i, "j = " + j], ["brass", "teal"]]];
    }
    for (; i >= 0; --i) {
        j = i + 1;
        show("SCAN", a[i] > a[j] ? "The rightmost descent fixes the pivot." : "No descent here. Move left.", build);
        if (a[i] <= a[j]) continue;
        for (j = a.length - 1; j > i; --j) {
            if (a[i] > a[j] && a[j] !== a[j - 1]) {
                show("SELECT", "Swap the pivot with this smaller value.", build);
                [a[i], a[j]] = [a[j], a[i]];
                return show("COMPLETE", `Swapped indices ${i} and ${j}.`, build, a);
            }
            show("SKIP", a[i] <= a[j] ? "Candidate is too large." : "An equal copy sits farther left.", build);
        }
    }
    return show("COMPLETE", "No smaller permutation exists.", () => [["Unchanged", a.slice(0, 12)]], a);
}

export default {
    id: 1053, title, stageOnly: true,
    subtitle: "Find the rightmost descent, then swap with the first copy of the largest smaller value.",
    fields: [
        {"key":"arr","type":"array","label":"Positive integers","placeholder":"3,1,1,3"}
    ],
    presets: [
        {"name":"Repeated candidates","input":{"arr":[3,1,1,3]}},
        {"name":"Late descent","input":{"arr":[1,9,4,6,7]}},
        {"name":"Already smallest","input":{"arr":[1,1,5]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => 1 + roll(5)) };
    },
    code: `class Solution {
public:
    vector<int> prevPermOpt1(vector<int>& arr) {
        int n = size(arr);

        for (int i = n - 2; i >= 0; --i)
            if (arr[i] > arr[i + 1])
                for (int j = n - 1; j > i; --j)
                    if (arr[i] > arr[j] && arr[j] != arr[j - 1])
                    {
                        swap(arr[i], arr[j]);
                        return arr;
                    }

        return arr;
    }
};`.split("\n"),
    trace
};
