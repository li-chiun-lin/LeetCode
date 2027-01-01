import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "765. Couples Holding Hands";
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

function trace(input) {
    const data = typeof input.row === "string" ? JSON.parse(input.row) : input.row;
    if (!Array.isArray(data) || !data.length || data.length % 2 || new Set(data).size !== data.length ||
        !data.every(v => Number.isInteger(v) && v >= 0 && v < data.length))
        throw Error("Enter an even-length permutation starting at zero.");
    const row = [...data], ptn = [], pos = [], show = playback();
    let swaps = 0;
    for (let i = 0; i < row.length; i++) {
        ptn[i] = i + (i % 2 ? -1 : 1);
        pos[row[i]] = i;
    }
    const build = (i = -1, j = -1) => {
        const rows = [];
        for (let start = 0; start < row.length; start += 6) {
            const people = row.slice(start, start + 6);
            rows.push(["Seats " + start + "–" + (start + people.length - 1), people.map((p, k) => k % 2 ? p + "]" : "[" + p), people.map((p, k) => {
                const seat = start + k;
                if (seat === i || seat === j) return "brass";
                if (row[ptn[seat]] === ptn[p]) return "emerald";
                return Math.floor(seat / 2) % 2 ? "indigo" : "neutral";
            }), 64]);
        }
        if (i >= 0) rows.push(["Partner", [ptn[row[i]], "Seat " + pos[ptn[row[i]]]], ["teal", "indigo"]]);
        return [...rows, ["Swaps", [swaps], ["brass"]]];
    };
    show("INDEX", "Green seats already hold a couple.", build);
    for (let i = 0; i < row.length; i++) {
        for (let j = ptn[pos[ptn[row[i]]]]; i !== j; j = ptn[pos[ptn[row[i]]]]) {
            show("LOCATE", "Swap seats " + i + " and " + j + " to reunite " + row[i] + " with " + ptn[row[i]] + ".", () => build(i, j));
            [row[i], row[j]] = [row[j], row[i]];
            [pos[row[i]], pos[row[j]]] = [pos[row[j]], pos[row[i]]];
            swaps++;
            show("SWAP", "Update both positions and recheck seat " + i + ".", build);
        }
    }
    return show("COMPLETE", "All couples together · " + swaps + " swaps.", build, swaps);
}

export default {
    id: 765, title, stageOnly: true,
    subtitle: "Find the seat beside the current person’s partner. Swap into that seat and update both positions.",
    fields: [
        {"key":"row","type":"text","label":"Seat order (JSON)","placeholder":"[0,2,1,3]"}
    ],
    presets: [
        {"name":"One swap","input":{"row":"[0,2,1,3]"}},
        {"name":"Chain","input":{"row":"[0,2,4,1,3,5]"}},
        {"name":"Together","input":{"row":"[3,2,0,1]"}}
    ],
    randomInput() {
        const row = Array.from({ length: 4 + 2 * roll(4) }, (_, i) => i);
        for (let i = row.length - 1; i > 0; i--) {
            const j = roll(i + 1);
            [row[i], row[j]] = [row[j], row[i]];
        }
        return { row: JSON.stringify(row) };
    },
    code: `class Solution {
public:
    int minSwapsCouples(vector<int>& row) {
        int ret = 0;
        int n = row.size();
        vector<int> ptn(n), pos(n);

        for (int i = 0; i < n; ++i)
        {
            ptn[i] = i + (i % 2 ? -1 : 1);
            pos[row[i]] = i;
        }

        for (int i = 0; i < n; ++i)
        {
            for (int j = ptn[pos[ptn[row[i]]]]; i != j; j = ptn[pos[ptn[row[i]]]])
            {
                swap(row[i], row[j]);
                swap(pos[row[i]], pos[row[j]]);
                ++ ret;
            }
        }

        return ret;
    }
};`.split("\n"),
    trace
};
