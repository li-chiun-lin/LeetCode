import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "744. Find Smallest Letter Greater Than Target";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(phase, note, snapshot) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({ title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 432, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase,
                    badgeTone: phase === "COMPLETE" ? "emerald" : "brass" });
                function pill(x, y, size, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, size, h, String(value), {
                        ...TONES[tone], fontSize: width === 420 ? 15 : 17, fontFamily: FONT_MONO
                    });
                }
                drawCard(svg, 16, 65, width - 32, 289);
                function row(y, values, tone, h = 36) {
                    const pitch = Math.min(106, (width - 52) / values.length);
                    values.forEach((v, i) => pill(mid + (i - (values.length - 1) / 2) * pitch,
                        y, pitch - 4, v, tone(i), h));
                }
                draw({ mid, pill, row }, state);
                pill(width / 2, 391, width - 32, note, phase === "COMPLETE" ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish };
}

function draw({ mid, row, pill }, { target, left, right, index, start, values, done, upper }) {
    pill(mid, 108, 180, "Target  " + target, "indigo");
    row(171, values, i => i + start === index ? done ? "emerald" : "brass" :
        i + start >= left && i + start < right ? "teal" : "neutral", 48);
    row(226, values.map((_, i) => start + i), () => "neutral");
    pill(mid, 300, 300, done ? "Return index " + index :
        "Search [" + left + ", " + (upper ? right + ")" : (right - 1) + "]"), "teal");
}

function trace({ letters, target }, upper) {
    const { show, finish } = playback();
    const n = letters.length;
    if (!n || !/^[a-z]$/.test(target)) throw Error("Enter letters and a single lowercase target.");
    let left = 0, right = upper ? n : n - 1;
    const frame = (index, done = false) => () => {
        const start = Math.max(0, Math.min(index - 3, n - 7));
        return { left, right: upper ? right : right + 1, upper, target, index, done, start,
            values: letters.slice(start, start + 7) };
    };
    while (upper ? left < right : left <= right) {
        const mid = Math.floor((left + right) / 2);
        const greater = target < letters[mid];
        show(upper ? "UPPER BOUND" : "BISECT", letters[mid] + (greater ?
            " > " + target + " · candidate, search earlier." : " ≤ " + target + " · search later."), frame(mid));
        if (greater) right = upper ? mid : mid - 1;
        else left = mid + 1;
    }
    const index = upper ? (left === n ? 0 : left) : left % n;
    return finish(letters[index], (left === n ? "Wrap to " : "First greater letter is ") + letters[index] + ".", frame(index, true));
}

export default {
    id: 744, title, stageOnly: true,
    subtitle: "Locate the first strictly greater letter and wrap at the end.",
    fields: [
        {"key":"letters","type":"array","label":"Sorted letters","placeholder":"c,f,j"},
        {"key":"target","type":"text","label":"Target letter","placeholder":"c"}
    ],
    presets: [
        {"name":"Exact match","input":{"letters":["c","f","j"],"target":"c"}},
        {"name":"Wrap around","input":{"letters":["c","f","j"],"target":"j"}},
        {"name":"Repeated letters","input":{"letters":["a","b","b","e"],"target":"b"}}
    ],
    randomInput() {
        const letters = ["a", "z", ...Array.from({ length: 5 }, () => String.fromCharCode(97 + roll(26)))];
        return { letters: letters.sort(), target: String.fromCharCode(97 + roll(26)) };
    },
    approaches: [{
        name: "C++ · Binary search",
        subtitle: "Search inclusive bounds and reduce the insertion index modulo length.",
        code: `class Solution {
public:
    char nextGreatestLetter(vector<char>& letters, char target) {
        int s = letters.size();
        int left = 0;
        int right = s - 1;
        int mid = 0;

        while (left <= right)
        {
            mid = (left + right) / 2;

            if (target < letters[mid])
                right = mid - 1;
            else
                left = mid + 1;
        }

        return letters[left % s];
    }
};`.split("\n"),
        trace: input => trace(input, false)
    }, {
        name: "C++ · upper_bound",
        subtitle: "Search a half-open range and wrap the end iterator to the first letter.",
        code: `class Solution {
public:
    char nextGreatestLetter(vector<char>& letters, char target) {
        auto ub = upper_bound(begin(letters), end(letters), target);

        if (ub == end(letters))
            return letters[0];
        else
            return *ub;
    }
};`.split("\n"),
        trace: input => trace(input, true)
    }]
};
