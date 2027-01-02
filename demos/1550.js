import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1550. Three Consecutive Odds";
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

function trace({ arr }) {
    const show = playback();
    let end = -1;
    const build = () => {
        const tones = arr.map((v, i) => i < end - 2 || i > end ? "neutral" : v % 2 === 1 ? "emerald" : "brass");
        return [["Values", arr, tones], ["Mod 2", arr.map(v => v % 2), tones],
            ["Window", end < 0 ? [] : arr.slice(end - 2, end + 1)]];
    };
    if (arr.length < 3) return show("FALSE", "Fewer than three values.", build, false);
    for (end = 2; end < arr.length; end++) {
        if (arr[end - 2] % 2 === 1 && arr[end - 1] % 2 === 1 && arr[end] % 2 === 1)
            return show("TRUE", "All three remainders equal one.", build, true);
        show("CHECK", "At least one remainder differs from one.", build);
    }
    end = -1;
    return show("FALSE", "No window contains three odd values.", build, false);
}

export default {
    id: 1550, title, stageOnly: true,
    subtitle: "Slide a window of three values and stop at the first all-odd triple.",
    fields: [
        {"key":"arr","type":"array","label":"Numbers","placeholder":"2,6,4,1,3,5,8"}
    ],
    presets: [
        {"name":"Late match","input":{"arr":[2,6,4,1,3,5,8]}},
        {"name":"Interrupted","input":{"arr":[1,3,2,5,7]}},
        {"name":"Too short","input":{"arr":[1,3]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 7 }, () => 1 + roll(15)) };
    },
    code: `class Solution {
public:
    bool threeConsecutiveOdds(vector<int>& arr) {
        int n = arr.size();
        if (n < 3)
            return false;

        // Iterate through the array starting from index 2
        for (int i = 2; i < n; ++i) {
            // Check if the current and previous two numbers are all odd
            if (arr[i - 2] % 2 == 1 &&
                arr[i - 1] % 2 == 1 &&
                arr[i] % 2 == 1)
            {
                return true;
            }
        }

        return false;
    }
};`.split("\n"),
    trace
};
