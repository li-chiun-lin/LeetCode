import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "704. Binary Search";
const roll = n => Math.floor(Math.random() * n);

function numbers(value) {
    if (Array.isArray(value)) return value;
    const raw = value.trim();
    return JSON.parse(raw.startsWith("[") ? raw : "[" + raw + "]");
}

function playback(snapshot) {
    const steps = [];
    let truncated = false;
    return function show(phase, note, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mid = width / 2;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 66, width - 32, 294);
                const pill = (x, y, w, value, tone = "neutral", h = 34) =>
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                draw({ svg, width, mid, pill }, state);
                pill(mid, 400, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ width, mid, pill }, { cells, start, left, right, m, target }) {
    pill(mid, 105, 200, "Target " + target, "indigo");
    const pitch = Math.min(96, (width - 52) / Math.max(1, cells.length));
    cells.forEach((v, j) => {
        const i = start + j, x = mid + (j - (cells.length - 1) / 2) * pitch;
        pill(x, 163, pitch - 4, i, "indigo", 28);
        const tone = i === m ? (v === target ? "emerald" : "brass") :
            i >= left && i <= right ? "teal" : "neutral";
        pill(x, 213, pitch - 4, v, tone, 48);
        const marks = [i === left && "L", i === m && "M", i === right && "R"].filter(Boolean);
        if (marks.length) pill(x, 264, pitch - 4, marks.join(""), tone, 30);
    });
    pill(mid, 318, 320, left > right ? "Empty interval" : "left " + left + "   ·   right " + right, "teal");
}

function trace({ nums, target }) {
    nums = numbers(nums);
    let left = 0, right = nums.length - 1, m = -1;
    const show = playback(() => {
        const start = Math.max(0, Math.min(nums.length - 7, (m < 0 ? left : m) - 3));
        return { cells: nums.slice(start, start + 7), start, left, right, m, target };
    });
    show("INITIALIZE", "Search the full inclusive interval.");
    while (left <= right) {
        m = Math.floor((left + right) / 2);
        if (nums[m] < target) {
            show("GO RIGHT", nums[m] + " < " + target + " · set left to " + (m + 1));
            left = m + 1;
        } else if (nums[m] > target) {
            show("GO LEFT", nums[m] + " > " + target + " · set right to " + (m - 1));
            right = m - 1;
        } else return show("COMPLETE", "Match at index " + m, m);
    }
    m = -1;
    return show("COMPLETE", "No match · return -1", -1);
}

export default {
    id: 704, title, stageOnly: true,
    subtitle: "Compare the middle value and discard half of the inclusive search interval.",
    fields: [
        {"key":"nums","type":"array","label":"Sorted integers","placeholder":"-1,0,3,5,9,12"},
        {"key":"target","type":"number","label":"Target","placeholder":"9"}
    ],
    presets: [
        {"name":"Found","input":{"nums":[-1,0,3,5,9,12],"target":9}},
        {"name":"Gap","input":{"nums":[1,3,7,9],"target":5}},
        {"name":"Left edge","input":{"nums":[2,4,8],"target":2}}
    ],
    randomInput() {
        const nums = Array.from({ length: 7 }, (_, i) => 4 * i + roll(3));
        return { nums, target: roll(2) ? nums[roll(7)] : 11 };
    },
    code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int left = 0;
        int right = nums.size() - 1;
        int mid = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (left <= right)
        {
            mid = (left + right) / 2;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (nums[mid] < target)
                left = mid + 1;
            else if (nums[mid] > target)
                right = mid - 1;
            else
                return mid;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
};`.split("\n"),
    trace
};
