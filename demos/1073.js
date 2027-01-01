import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1073. Adding Two Negabinary Numbers";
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

export function trace({ arr1, arr2 }) {
    const show = playback(), ret = [];
    let i = arr1.length - 1, j = arr2.length - 1, carry = 0;
    function add(x, y) {
        const before = carry, v = (x ?? 0) + (y ?? 0) + before;
        ret.push(v & 1);
        carry = -(v >> 1) || 0;
        show(x == null && y == null ? "CARRY" : "ADD", `Total ${v} = ${v & 1} + (−2) × ${carry}`, () => [
            ["A / B", [x ?? "–", y ?? "–"], ["indigo", "indigo"]],
            ["Carry", [before, "→", carry], ["brass", "neutral", "teal"]],
            ["Low first", ret.slice(-10), ret.slice(-10).map((_, k, a) => k === a.length - 1 ? "brass" : "neutral")]
        ]);
    }
    while (i >= 0 && j >= 0) add(arr1[i--], arr2[j--]);
    while (i >= 0) add(arr1[i--]);
    while (j >= 0) add(null, arr2[j--]);
    while (carry) add();
    while (ret.length > 1 && ret.at(-1) === 0) ret.pop();
    ret.reverse();
    return show("COMPLETE", "Trim high zeros and reverse the digits.", () => [
        ["A", arr1.slice(0, 10)], ["B", arr2.slice(0, 10)], ["Sum", ret.slice(0, 10), ret.slice(0, 10).map(() => "emerald")]
    ], ret);
}

export default {
    id: 1073, title, stageOnly: true,
    subtitle: "Add from the right. Keep the low bit and negate the arithmetic right shift for the next carry.",
    fields: [
        {"key":"arr1","type":"array","label":"First bit array","placeholder":"1,1,1,1,1"},
        {"key":"arr2","type":"array","label":"Second bit array","placeholder":"1,0,1"}
    ],
    presets: [
        {"name":"Alternating carry","input":{"arr1":[1,1,1,1,1],"arr2":[1,0,1]}},
        {"name":"Cancellation","input":{"arr1":[1,1],"arr2":[1]}},
        {"name":"Extra digits","input":{"arr1":[1],"arr2":[1]}}
    ],
    randomInput() {
        const bits = () => [1, ...Array.from({ length: roll(7) }, () => roll(2))];
        return { arr1: bits(), arr2: bits() };
    },
    code: `class Solution {
public:
    vector<int> addNegabinary(vector<int>& arr1, vector<int>& arr2) {
        int carry = 0;
        int i = arr1.size() - 1;
        int j = arr2.size() - 1;
        vector<int> ret;

        while (i >= 0 && j >= 0)
        {
            int v = arr1[i --] + arr2[j --] + carry;
            ret.push_back(v & 1);
            carry = (v >> 1) * -1;
        }

        while (i >= 0)
        {
            int v = arr1[i --] + carry;
            ret.push_back(v & 1);
            carry = (v >> 1) * -1;
        }

        while (j >= 0)
        {
            int v = arr2[j --] + carry;
            ret.push_back(v  & 1);
            carry = (v >> 1) * -1;
        }

        while (carry)
        {
            ret.push_back(carry & 1);
            carry = (carry >> 1) * -1;
        }

        while (ret.size() > 1 && ret.back() == 0)
            ret.pop_back();

        reverse(begin(ret), end(ret));

        return ret;
    }
};`.split("\n"),
    trace
};
