import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1385. Find the Distance Value Between Two Arrays";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, rows, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(rows);
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const left = width === 420 ? 108 : 158;
                const space = width - left - 26;
                let top = 78;
                const bands = snapshot.map(([label, cells, tones = []]) => {
                    const size = Math.max(35, ...cells.map(v => String(v).length * 9 + 18));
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
                    const fontSize = Math.min(width === 420 ? 14 : 17, (w - 12) / (0.64 * text.length));
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 46 * Math.floor(i / columns), pitch - 5, v, tones[i]));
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

function trace({ arr1, arr2, d }) {
    const show = playback(), marks = arr1.map(() => "neutral");
    let count = 0;
    function rows(j, gaps = []) {
        return [["First", arr1, marks], ["Second", arr2, arr2.map((_, b) => b === j ? "brass" : "neutral")],
            ["Gaps", gaps, gaps.map(g => g <= d ? "crimson" : "teal")], ["Limit", [d]], ["Count", [count], ["emerald"]]];
    }
    for (const [i, a] of arr1.entries()) {
        const gaps = [];
        marks[i] = "brass";
        let flag = true;
        for (const [j, b] of arr2.entries()) {
            const gap = Math.abs(a - b);
            gaps.push(gap);
            if (gap <= d) {
                flag = false;
                marks[i] = "crimson";
                show("BREAK", "Gap " + gap + " ≤ " + d + ". Reject " + a + ".", rows(j, gaps));
                break;
            }
            show("COMPARE", "|" + a + " − (" + b + ")| = " + gap + " > " + d, rows(j, gaps));
        }
        if (flag) {
            count++;
            marks[i] = "emerald";
            show("COUNT", "All gaps exceed " + d + ". Count " + a + ".", rows(undefined, gaps));
        }
    }
    return show("COMPLETE", "Distance value = " + count, rows(), count);
}

export default {
    id: 1385, title, stageOnly: true,
    subtitle: "Compare each first-array value with the second array until a gap is at most d.",
    fields: [
        {"key":"arr1","type":"array","label":"First array","placeholder":"4,5,8"},
        {"key":"arr2","type":"array","label":"Second array","placeholder":"10,9,1,8"},
        {"key":"d","type":"number","label":"Distance limit","placeholder":"2"}
    ],
    presets: [
        {"name":"Near miss","input":{"arr1":[4,5,8],"arr2":[10,9,1,8],"d":2}},
        {"name":"Exact matches","input":{"arr1":[1,2,2,3],"arr2":[2],"d":0}},
        {"name":"Boundary","input":{"arr1":[-4,0,6],"arr2":[-2,4],"d":2}}
    ],
    randomInput() {
        const values = () => Array.from({ length: 4 }, () => roll(17) - 8);
        return { arr1: values(), arr2: values(), d: roll(4) };
    },
    code: `class Solution {
public:
    int findTheDistanceValue(vector<int>& arr1, vector<int>& arr2, int d) {
        int r = 0;

        for (int a : arr1)
        {
            bool flag = true;
            for (int b : arr2)
            {
                int c = abs(a - b);

                if (c <= d)
                {
                    flag = false;
                    break;
                }
            }

            r += flag;
        }

        return r;
    }
};`.split("\n"),
    trace
};
