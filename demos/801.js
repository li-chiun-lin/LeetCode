import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "801. Minimum Swaps To Make Sequences Increasing";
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
                const height = 154 + rows.length * 54;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const left = width === 420 ? 110 : 176;
                const pill = (x, y, w, text, tone = "neutral", h = 36) => {
                    const limit = Math.max(1, Math.floor((w - 14) / 5.2));
                    const s = String(text);
                    drawPill(svg, x, y, w, h, s.length > limit ? s.slice(0, limit - 1) + "…" : s,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                };
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 98 + r * 54;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y, pitch - 4, v, tones[i]));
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

function trace({ nums1, nums2 }) {
    const n = nums1.length;
    if (!n || n !== nums2.length || !nums1.every(Number.isInteger) || !nums2.every(Number.isInteger))
        throw Error("Enter two integer sequences of equal length.");
    const show = playback(), swap = Array(n).fill(n), dont = Array(n).fill(n);
    let i = 0;
    function rows() {
        const start = Math.max(0, Math.min(i - 2, n - 5));
        const indices = nums1.slice(start, start + 5).map((_, j) => start + j);
        const colors = indices.map(j => j === i ? "brass" : j < i ? "teal" : "neutral");
        const costs = a => indices.map(j => j > i ? "·" : a[j]);
        return [
            ["Index", indices, colors],
            ["nums1", indices.map(j => nums1[j]), colors],
            ["nums2", indices.map(j => nums2[j]), colors],
            ["Keep", costs(dont), colors],
            ["Swap", costs(swap), colors]
        ];
    }
    swap[0] = 1;
    dont[0] = 0;
    show("START", "Keeping the first pair costs 0. Swapping costs 1.", rows);
    for (i = 1; i < n; i++) {
        const straight = nums1[i - 1] < nums1[i] && nums2[i - 1] < nums2[i];
        const cross = nums1[i - 1] < nums2[i] && nums2[i - 1] < nums1[i];
        if (straight) {
            swap[i] = swap[i - 1] + 1;
            dont[i] = dont[i - 1];
        }
        if (cross) {
            swap[i] = Math.min(swap[i], dont[i - 1] + 1);
            dont[i] = Math.min(dont[i], swap[i - 1]);
        }
        show("PAIR " + i, straight && cross ? "Both orientations work. Take each cheaper path." :
            cross ? "Switch orientation from the previous pair." : "Keep the previous orientation.", rows);
    }
    i = n - 1;
    const best = Math.min(swap[i], dont[i]);
    return show("COMPLETE", "Minimum swaps · " + best, rows, best);
}

export default {
    id: 801, title, stageOnly: true,
    subtitle: "Track the minimum cost of keeping or swapping each pair.",
    fields: [
        { key: "nums1", type: "array", label: "First sequence", placeholder: "1,3,5,4" },
        { key: "nums2", type: "array", label: "Second sequence", placeholder: "1,2,3,7" }
    ],
    presets: [
        { name: "Last swap", input: {"nums1":[1,3,5,4],"nums2":[1,2,3,7]} },
        { name: "Already rising", input: {"nums1":[0,2,4],"nums2":[1,3,5]} },
        { name: "Alternating", input: {"nums1":[1,6,3,8],"nums2":[5,2,7,4]} }
    ],
    randomInput() {
        const nums1 = [], nums2 = [];
        for (let i = 0; i < 6; i++) {
            const flip = roll(2);
            nums1.push(i + flip * 4);
            nums2.push(i + (1 - flip) * 4);
        }
        return { nums1, nums2 };
    },
    code: `class Solution {
public:
    int minSwap(vector<int>& nums1, vector<int>& nums2) {
        int n = nums1.size();
        vector<int> swap(n, n), dont(n, n);
        swap[0] = 1;
        dont[0] = 0;

        for (int i = 1; i < n; ++i)
        {
            if (nums1[i - 1] < nums1[i] && nums2[i - 1] < nums2[i])
            {
                swap[i] = swap[i - 1] + 1;
                dont[i] = dont[i - 1];
            }

            if (nums1[i - 1] < nums2[i] && nums2[i - 1] < nums1[i])
            {
                swap[i] = min(swap[i], dont[i - 1] + 1);
                dont[i] = min(dont[i], swap[i - 1]);
            }
        }

        return min(swap[n - 1], dont[n - 1]);
    }
};`.split("\n"),
    trace
};
