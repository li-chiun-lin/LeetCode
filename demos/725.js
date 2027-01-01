import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO, drawArrowSegment } from "../site/atelier_svg.js";

const title = "725. Split Linked List in Parts";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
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
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ svg, mid, width, pill }, { sizes, offset, nodes, index, k, n, dummy }) {
    pill(mid, 97, width - 70, n + " nodes  ·  " + k + " parts  ·  " + n % k + " extra", "indigo");
    const pitch = Math.min(94, (width - 54) / sizes.length);
    sizes.forEach((size, j) => pill(mid + (j - (sizes.length - 1) / 2) * pitch, 154, pitch - 5,
        size, offset + j === index ? "brass" : offset + j < index ? "teal" : "neutral"));
    pill(mid, 206, 250, index < 0 ? "Planned sizes" : "Part " + (index + 1) + " of " + k, "indigo", 28);
    const gap = Math.min(108, (width - 52) / nodes.length);
    nodes.forEach((v, j) => {
        const x = mid + (j - (nodes.length - 1) / 2) * gap;
        if (j) drawArrowSegment(svg, [x - gap / 2 - 7, 255], [x - gap / 2 + 7, 255], TONES.teal.border);
        pill(x, 255, gap - 18, v, "teal", 36);
    });
    if (!nodes.length) pill(mid, 255, 112, "[]");
    pill(mid, 308, 286, dummy ? "Cut before each part" : "Cut after each part", "brass", 28);
}

function split({ head, k }, dummy) {
    if (typeof head === "string") head = JSON.parse(head);
    if (!Array.isArray(head) || !head.every(Number.isInteger) || !Number.isInteger(k) || k < 1 || k > 50)
        throw Error("Enter an integer list and 1–50 parts.");
    const show = playback();
    let first = null;
    for (let i = head.length - 1; i >= 0; --i) first = { val: head[i], next: first };
    let n = 0;
    for (let ptr = first; ptr; ptr = ptr.next) ++n;
    const len = Array(k).fill(Math.floor(n / k)), parts = Array(k).fill(null);
    for (let i = 0; i < n % k; ++i) ++len[i];
    const sizes = len.slice();
    function snapshot(index = -1) {
        const offset = Math.max(0, Math.min(index - 3, k - 7));
        const nodes = [];
        let ptr = index < 0 ? first : parts[index];
        const count = index < 0 ? n : sizes[index];
        for (let j = 0; j < Math.min(count, 6); ++j) {
            nodes.push(j === 5 && count > 6 ? "…" : ptr.val);
            ptr = ptr.next;
        }
        return { sizes: sizes.slice(offset, offset + 7), offset, nodes, index, k, n, dummy };
    }
    show("PLAN", "Give one extra node to each of the first " + n % k + " parts.", snapshot);
    if (dummy) {
        let ptr = { val: -1, next: first };
        for (let i = 0; i < k && ptr; ++i) {
            parts[i] = ptr.next;
            ptr.next = null;
            ptr = parts[i];
            while (--len[i] && ptr && ptr.next) ptr = ptr.next;
            show("DETACH", ptr ? "Cut the previous link and seek this tail." : "Leave remaining parts empty.", () => snapshot(i));
        }
    } else {
        let ptr = first;
        for (let i = 0; i < k; ++i) {
            let prev = null;
            parts[i] = ptr;
            while (len[i]-- && ptr) {
                prev = ptr;
                ptr = ptr.next;
            }
            if (prev) prev.next = null;
            show("SPLIT", prev ? "Sever the link after " + prev.val + "." : "No nodes left for this part.", () => snapshot(i));
        }
    }
    const result = parts.map(node => {
        const values = [];
        for (; node; node = node.next) values.push(node.val);
        return values;
    });
    return show("COMPLETE", "Return " + k + " parts in list order.", () => snapshot(k - 1), result);
}

export default {
    id: 725, title, stageOnly: true,
    subtitle: "Count nodes and distribute the remainder to the earliest parts before cutting links.",
    fields: [
        {"key":"head","label":"Linked list (JSON)","type":"text","placeholder":"[1,2,3,4,5,6,7]"},
        {"key":"k","label":"Parts","type":"number","placeholder":"3"}
    ],
    presets: [
        {"name":"Extra node","input":{"head":"[1,2,3,4,5,6,7]","k":3}},
        {"name":"Empty tails","input":{"head":"[1,2,3]","k":5}},
        {"name":"Even split","input":{"head":"[4,3,2,1]","k":2}},
        {"name":"Empty list","input":{"head":"[]","k":3}}
    ],
    randomInput() {
        return { head: JSON.stringify(Array.from({ length: roll(10) }, () => roll(50))), k: 1 + roll(6) };
    },
    approaches: [{
        name: "C++ · Previous node",
        subtitle: "Save the next head before cutting the tail.",
        code: `class Solution {
public:
    vector<ListNode*> splitListToParts(ListNode* head, int k) {
        int n = 0;
        ListNode* ptr = head;

        while (ptr)
        {
            ++ n;
            ptr = ptr->next;
        }

        vector<int> len(k, n / k);
        vector<ListNode*> ret(k);

        for (int i = 0; i < n % k; ++i)
            ++ len[i];

        ptr = head;

        for (int i = 0; i < k; ++i)
        {
            ListNode* prv = NULL;
            ret[i] = ptr;

            while (len[i] -- && ptr)
            {
                prv = ptr;
                ptr = ptr->next;
            }

            if (prv)
                prv->next = NULL;
        }

        return ret;
    }
};`.split("\n"),
        trace: input => split(input, false)
    }, {
        name: "C++ · Dummy head",
        subtitle: "Detach each new part from the previous tail.",
        code: `class Solution {
public:
    vector<ListNode*> splitListToParts(ListNode* head, int k) {
        int n = 0;
        ListNode* ptr = head;

        while (ptr)
        {
            ++ n;
            ptr = ptr->next;
        }

        vector<int> len(k, n / k);
        vector<ListNode*> ret(k);

        for (int i = 0; i < n % k; ++i)
            ++ len[i];

        ListNode* dummy = new ListNode(-1, head);
        ptr = dummy;

        for (int i = 0; i < k && ptr; ++i)
        {
            ret[i] = ptr->next;
            ptr->next = NULL;
            ptr = ret[i];

            while (-- len[i] && ptr && ptr->next)
                ptr = ptr->next;
        }

        return ret;
    }
};`.split("\n"),
        trace: input => split(input, true)
    }]
};
