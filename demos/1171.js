import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1171. Remove Zero Sum Consecutive Nodes from Linked List";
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
                    const pitch = Math.min(180, space / columns);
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
    const show = playback(), hit = new Map();
    const dummy = { value: 0, next: null };
    let tail = dummy, sum = 0;
    for (const value of head) {
        tail.next = { value, next: null };
        tail = tail.next;
    }
    function build(current, prior) {
        const nodes = [];
        let removing = false;
        for (let p = dummy; p; p = p.next) {
            nodes.push([p === dummy ? "D" : p.value, removing ? "crimson"
                : p === current ? "brass" : p === prior ? "teal" : "neutral"]);
            if (p === prior) removing = true;
            if (p === current) removing = false;
        }
        const start = Math.max(0, nodes.findIndex(([, tone]) => tone !== "neutral") - 2);
        const visible = nodes.slice(start, start + 10);
        return [
            [nodes.length > 10 ? "Window" : "List", visible.map(n => n[0]), visible.map(n => n[1])],
            ["Prefix", [sum], ["brass"]],
            [hit.size > 8 ? "Last 8" : "Stored", [...hit.keys()].slice(-8)]
        ];
    }
    for (let p = dummy; p; p = p.next) {
        sum += p.value;
        const prior = hit.get(sum);
        if (prior) {
            show("REPEAT", "Sum " + sum + " repeats. Remove the red nodes.", () => build(p, prior));
            let j = prior.next, a = sum + j.value;
            while (j !== p) {
                hit.delete(a);
                j = j.next;
                a += j.value;
            }
            prior.next = p.next;
            show("RELINK", "Link the earlier node to the next survivor.", () => build(prior));
        } else {
            hit.set(sum, p);
            show("STORE", p === dummy ? "D marks the dummy node at sum 0." : "Remember prefix " + sum + ".",
                () => build(p));
        }
    }
    const result = [];
    for (let p = dummy.next; p; p = p.next) result.push(p.value);
    return show("COMPLETE", result.length + " nodes remain.", () => [
        [result.length > 12 ? "First 12" : "List", result.slice(0, 12), result.slice(0, 12).map(() => "emerald")]
    ], result);
}

export default {
    id: 1171, title, stageOnly: true,
    subtitle: "A repeated prefix sum bounds a zero-sum run. Clear its internal sums and bypass the run.",
    fields: [
        {"key":"head","type":"array","label":"List values","placeholder":"1,2,-3,3,1"}
    ],
    presets: [
        {"name":"Overlapping runs","input":{"head":[1,2,-3,3,1]}},
        {"name":"Nested","input":{"head":[1,2,3,-3,-2]}},
        {"name":"Empty result","input":{"head":[0,4,-4]}}
    ],
    randomInput() {
        return { head: Array.from({ length: 8 }, () => roll(7) - 3) };
    },
    code: `class Solution {
public:
    ListNode* removeZeroSumSublists(ListNode* head) {
        ListNode *dummy = new ListNode(0, head);
        int acc = 0;
        map<int, ListNode*> hit;

        for (ListNode *i = dummy; i; i = i->next)
        {
            acc += i->val;

            // if we have seen same prefix sum,
            if (hit[acc])
            {
                // erase records in-between
                ListNode* j = hit[acc]->next;
                int a = acc + j->val;
                while (j != i)
                {
                    hit[a] = NULL;
                    j = j->next;
                    a += j->val;
                }

                // jump over the removed elements
                hit[acc]->next = i->next;
            }
            else
            {
                hit[acc] = i;
            }
        }

        return dummy->next;
    }
};`.split("\n"),
    trace
};
