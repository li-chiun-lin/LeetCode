import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1019. Next Greater Node In Linked List";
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

export function trace({ head }) {
    const show = playback(), stack = [], idx = new Map();
    function rows(i, popped, result) {
        const start = Math.max(0, i - 8);
        const cells = head.slice(start, start + 9);
        const colors = cells.map((_, k) => start + k === popped ? "teal" : start + k === i ? "brass" : "neutral");
        const top = stack.slice(-6);
        return [
            ["Index", cells.map((_, k) => start + k), colors],
            ["Nodes", cells, colors],
            ["Stack", top.map(([v, j]) => v + "@" + j), top.map((_, k) => k === top.length - 1 ? "brass" : "indigo")],
            ["Greater", cells.map((_, k) => result?.[start + k] ?? idx.get(start + k) ?? "·"),
                cells.map((_, k) => idx.has(start + k) ? "emerald" : "neutral")]
        ];
    }
    for (let i = 0; i < head.length; i++) {
        const v = head[i];
        while (stack.length && stack.at(-1)[0] < v) {
            const [old, j] = stack.pop();
            idx.set(j, v);
            show("POP", v + " > " + old + ". Set answer[" + j + "] to " + v + ".", () => rows(i, j));
        }
        stack.push([v, i]);
        show("PUSH", "Push " + v + " at index " + i + ". Equal values stay on the stack.", () => rows(i));
    }
    const result = Array(head.length).fill(0);
    for (const [j, value] of idx) result[j] = value;
    return show("COMPLETE", "Unresolved nodes keep zero · " + stack.length + " remaining.",
        () => rows(-1, undefined, result), result);
}

export default {
    id: 1019, title, stageOnly: true,
    subtitle: "Keep unresolved nodes in a decreasing stack. A larger value resolves every smaller node on top.",
    fields: [
        {"key":"head","type":"array","label":"Node values","placeholder":"2,1,5"}
    ],
    presets: [
        {"name":"Two pops","input":{"head":[2,1,5]}},
        {"name":"Mixed heights","input":{"head":[2,7,4,3,5]}},
        {"name":"Equal neighbors","input":{"head":[3,3,2,4]}},
        {"name":"Descending","input":{"head":[5,4,3,2]}}
    ],
    randomInput() {
        return { head: Array.from({ length: 3 + roll(7) }, () => 1 + roll(9)) };
    },
    code: `class Solution {
public:
    vector<int> nextLargerNodes(ListNode* head) {
        stack<pair<int, int>> sta;
        int i = 0;
        map<int, int> idx;

        while (head)
        {
            while (sta.size() && sta.top().first < head->val)
            {
                idx[sta.top().second] = head->val;
                sta.pop();
            }

            sta.push({head->val, i});
            ++ i;
            head = head->next;
        }

        vector<int> ret(i);

        for (auto& h : idx)
            ret[h.first] = h.second;

        return ret;
    }
};`.split("\n"),
    trace
};
