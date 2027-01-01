import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1013. Partition Array Into Three Parts With Equal Sum";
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
                const left = width === 420 ? 106 : 160;
                const space = width - left - 24;
                let top = 76;
                const bands = rows.map(([label, cells, colors = []]) => {
                    const size = Math.max(29, ...cells.map(v => String(v).length * 8 + 18));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 44 * Math.max(1, Math.ceil(cells.length / cols)) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, top - 56);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 20) / 2, y, left - 28, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = space / cols;
                    if (!cells.length) drawPill(svg, left + 30, y, 52, 32, "∅");
                    cells.forEach((v, i) => drawPill(svg, left + (i % cols + 0.5) * pitch,
                        y + 44 * Math.floor(i / cols), pitch - 4, 34, String(v), {
                            ...TONES[colors[i] ?? "neutral"], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 18
                        }));
                }
                drawPill(svg, width / 2, top + 42, width - 32, 42, note,
                    { ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17 });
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
    const show = playback(), acc = [];
    let sum = 0;
    function rows(i, j = -1) {
        const focus = Math.max(i, j);
        const start = Math.max(0, Math.min(focus - 4, arr.length - 9));
        const cells = arr.slice(start, start + 9);
        const colors = cells.map((_, k) => k + start <= i ? "teal" : k + start <= j ? "brass" : "neutral");
        return [
            ["Index", cells.map((_, k) => k + start), colors],
            ["Array", cells, colors],
            ["Prefix", cells.map((_, k) => acc[start + k] ?? "·"), colors],
            acc.length < arr.length || sum % 3 ? ["Sum", [sum]] :
                ["Targets", [sum / 3, 2 * sum / 3], ["teal", "brass"]]
        ];
    }
    for (let i = 0; i < arr.length; i++) {
        sum += arr[i];
        acc.push(sum);
        show("ACCUMULATE", "Prefix through index " + i + " sums to " + sum + ".", () => rows(i));
    }
    if (sum % 3) return show("COMPLETE", sum + " is not divisible by three. Return false.", () => rows(-1), false);
    const t = sum / 3, t2 = 2 * t;
    for (let i = 0; i < arr.length; i++) {
        if (acc[i] !== t) continue;
        show("FIRST CUT", "Prefix ends at " + i + " with sum " + t + ".", () => rows(i));
        for (let j = i + 1; j < arr.length - 1; j++) {
            if (acc[j] === t2)
                return show("COMPLETE", "Cut after " + i + " and " + j + ". All three sums equal " + t + ".", () => rows(i, j), true);
            if (j <= i + 100) show("SECOND CUT", "Prefix at " + j + " misses " + t2 + ".", () => rows(i, j));
        }
    }
    return show("COMPLETE", "No valid pair of cuts. Return false.", () => rows(-1), false);
}

export default {
    id: 1013, title, stageOnly: true,
    subtitle: "Build prefix sums and search for two cuts that leave a nonempty third part.",
    fields: [
        {"key":"arr","type":"array","label":"Integers","placeholder":"0,2,1,-1,1,2,3,0"}
    ],
    presets: [
        {"name":"Mixed signs","input":{"arr":[0,2,1,-1,1,2,3,0]}},
        {"name":"No cuts","input":{"arr":[1,2,6]}},
        {"name":"Zero target","input":{"arr":[1,-1,0,0]}},
        {"name":"Remainder","input":{"arr":[1,1,2]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 3 + roll(7) }, () => roll(9) - 3) };
    },
    code: `class Solution {
public:
    bool canThreePartsEqualSum(vector<int>& arr) {
        int n = arr.size();
        int n1 = n - 1;
        vector<int> acc(n);
        int sum = 0;

        for (int i = 0; i < n; ++i)
        {
            sum += arr[i];
            acc[i] = sum;
        }

        if (sum % 3 != 0)
            return false;

        int t = sum / 3;
        int t2 = t * 2;

        for (int i = 0; i < n; ++i)
            if (acc[i] == t)
                for (int j = i + 1; j < n1; ++j)
                    if (acc[j] == t2)
                        return true;

        return false;
    }
};`.split("\n"),
    trace
};
