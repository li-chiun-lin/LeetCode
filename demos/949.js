import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "949. Largest Time for Given Digits";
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
                const left = width === 420 ? 110 : 168;
                const height = 154 + rows.length * 56;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = 99 + r * 56;
                    pill((left + 22) / 2, y, left - 30, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, colors[i]));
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

function nextPermutation(a) {
    let i = a.length - 2;
    while (i >= 0 && a[i] >= a[i + 1]) i--;
    if (i < 0) return false;
    let j = a.length - 1;
    while (a[j] <= a[i]) j--;
    [a[i], a[j]] = [a[j], a[i]];
    for (let l = i + 1, r = a.length - 1; l < r; l++, r--)
        [a[l], a[r]] = [a[r], a[l]];
    return true;
}

const pad = n => String(n).padStart(2, "0");
const time = t => t < 0 ? "" : pad(Math.floor(t / 60)) + ":" + pad(t % 60);

function trace({ arr }) {
    if (arr.length !== 4 || !arr.every(d => Number.isInteger(d) && d >= 0 && d <= 9))
        throw Error("Enter exactly four digits.");
    const a = [...arr].sort((a, b) => a - b), show = playback();
    let mt = -1;
    do {
        const h = a[0] * 10 + a[1], m = a[2] * 10 + a[3];
        const valid = h < 24 && m < 60;
        if (valid) mt = Math.max(mt, h * 60 + m);
        show(valid ? "VALID" : "REJECT", valid ? h + " × 60 + " + m + " = " + (60 * h + m) + " minutes" :
            h >= 24 ? "Hours must be below 24." : "Minutes must be below 60.", () => [
            ["Digits", a, ["indigo", "indigo", "brass", "brass"]],
            ["HH : MM", [pad(h), pad(m)], [h < 24 ? "teal" : "crimson", m < 60 ? "teal" : "crimson"]],
            ["Latest", [time(mt) || "—"], ["emerald"]]
        ]);
    } while (nextPermutation(a));
    return show("COMPLETE", mt < 0 ? "No valid time · return an empty string." : "Latest time · " + time(mt),
        () => [["Minutes", [mt]], ["Return", [time(mt) || '""'], ["emerald"]]], time(mt));
}

export default {
    id: 949, title, stageOnly: true,
    subtitle: "Try distinct permutations in ascending order and keep the latest valid minute.",
    fields: [
        {"key":"arr","type":"array","label":"Four digits","placeholder":"1,2,3,4"}
    ],
    presets: [
        {"name":"Mixed","input":{"arr":[1,2,3,4]}},
        {"name":"Impossible","input":{"arr":[5,5,5,5]}},
        {"name":"Midnight","input":{"arr":[0,0,0,0]}},
        {"name":"Leading zero","input":{"arr":[0,0,1,9]}}
    ],
    randomInput() {
        return { arr: Array.from({ length: 4 }, () => roll(10)) };
    },
    code: `class Solution {
public:
    string largestTimeFromDigits(vector<int>& arr) {
        int mt = -1;
        string ret = "";
\x20\x20\x20\x20\x20\x20\x20\x20
        sort(begin(arr), end(arr));
\x20\x20\x20\x20\x20\x20\x20\x20
        do
        {
            int h = arr[0] * 10 + arr[1];
            int m = arr[2] * 10 + arr[3];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (h < 24 && m < 60)
                mt = max(mt, h * 60 + m);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
        } while (next_permutation(begin(arr), end(arr)));
\x20\x20\x20\x20\x20\x20\x20\x20
        if (mt != -1)
        {
            ret = "00:00";
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            int h = mt / 60;
            int m = mt % 60;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret[0] += h / 10;
            ret[1] += h % 10;
            ret[3] += m / 10;
            ret[4] += m % 10;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
