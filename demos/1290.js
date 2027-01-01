import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1290. Convert Binary Number in a Linked List to Integer";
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

export function trace({ head }) {
    if (!head.length || head.length > 30 || head.some(v => v !== 0 && v !== 1))
        throw Error("Enter 1 to 30 binary digits.");
    const show = playback();
    let result = 0;
    for (let i = 0; i < head.length; i++) {
        const before = result;
        result = (result << 1) | head[i];
        show("SHIFT + OR", "Read node " + i + " and advance to the next link.", () => {
            const start = Math.max(0, i - 3), nodes = head.slice(start, start + 6);
            return [
                ["List", nodes.map((v, j) => v + (start + j + 1 < head.length ? " →" : "")),
                    nodes.map((_, j) => start + j === i ? "brass" : start + j < i ? "teal" : "neutral")],
                ["Shift", [before + " << 1", before << 1]],
                ["Insert", [(before << 1) + " | " + head[i], result], ["brass", "emerald"]]
            ];
        });
    }
    return show("COMPLETE", "All nodes consumed.", () => [
        ["Binary", [head.join("")], ["teal"]], ["Decimal", [result], ["emerald"]]
    ], result);
}

export default {
    id: 1290, title, stageOnly: true,
    subtitle: "Shift the accumulated value left and insert the next bit.",
    fields: [
        {"key":"head","type":"array","label":"List bits from head to tail","placeholder":"1,0,1"}
    ],
    presets: [
        {"name":"Five","input":{"head":[1,0,1]}},
        {"name":"Leading zeros","input":{"head":[0,0,1,1]}},
        {"name":"Zero","input":{"head":[0]}}
    ],
    randomInput() {
        return { head: Array.from({ length: 4 + roll(6) }, () => roll(2)) };
    },
    code: `class Solution {
public:
    int getDecimalValue(ListNode* head) {
        int result = 0;

        // Traverse the linked list and treat it as a binary number
        while (head) {
            result = (result << 1) | head->val;  // Shift left and add current bit
            head = head->next;                   // Move to the next node
        }

        return result;
    }
};`.split("\n"),
    trace
};
