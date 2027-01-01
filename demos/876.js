import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "876. Middle of the Linked List";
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
                const height = 158 + rows.length * 60;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, height - 140);
                const pill = (x, y, w, text, tone = "neutral", h = 36) =>
                    drawPill(svg, x, y, w, h, text, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17 });
                const left = width === 420 ? 122 : 186;
                rows.forEach(([label, cells, tones = []], r) => {
                    const y = 103 + 60 * r;
                    pill((left + 22) / 2, y, left - 34, label, "indigo", 30);
                    const pitch = (width - left - 26) / (cells.length || 1);
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i + 0.5) * pitch, y,
                        pitch - 4, String(v), tones[i], 40));
                });
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
                    if (host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

function trace({ head }) {
    const nodes = JSON.parse(head);
    if (!Array.isArray(nodes) || !nodes.every(Number.isInteger)) throw Error("Use a JSON array of integers.");
    const show = playback();
    let slow = 0, fast = 0;
    function build() {
        const rows = [];
        for (let start = 0; start < nodes.length; start += 6) {
            const cells = nodes.slice(start, start + 6);
            rows.push(["From " + start, cells, cells.map((_, i) =>
                start + i === slow ? "brass" : start + i === fast ? "teal" : "neutral")]);
        }
        return [...rows, ["Slow", [slow], ["brass"]], ["Fast", [fast < nodes.length ? fast : "null"], ["teal"]]];
    }
    show("HEAD", "Both pointers start at index 0.", build);
    while (fast + 1 < nodes.length) {
        slow++;
        fast += 2;
        show("ADVANCE", "Slow takes one link. Fast takes two.", build);
    }
    return show("COMPLETE", "Return the list from index " + slow + ".", build, nodes.slice(slow));
}

export default {
    id: 876, title, stageOnly: true,
    subtitle: "Advance slow by one link and fast by two. Return the suffix at slow.",
    fields: [
        {key: "head", type: "text", label: "List values (JSON)", placeholder: "[1,2,3,4,5]"}
    ],
    presets: [
        {name: "Odd length", input: {head: "[1,2,3,4,5]"}},
        {name: "Second middle", input: {head: "[1,2,3,4,5,6]"}},
        {name: "Singleton", input: {head: "[9]"}}
    ],
    randomInput() {
        return { head: JSON.stringify(Array.from({ length: 3 + roll(6) }, () => 1 + roll(99))) };
    },
    code: `class Solution {
public:
    ListNode* middleNode(ListNode* head) {
        ListNode *slow = head;
        ListNode *fast = head;

        while (fast && fast->next)
        {
            slow = slow->next;
            fast = fast->next->next;
        }

        return slow;
    }
};`.split("\n"),
    trace
};
