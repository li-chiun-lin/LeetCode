import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "817. Linked List Components";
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
                const top = 62;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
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

function trace({ head, nums }) {
    const nodes = typeof head === "string" ? JSON.parse(head) : head;
    if (!Array.isArray(nodes) || !nodes.every(Number.isInteger)) throw Error("Enter a list of integers.");
    const hit = new Set(nums), groups = [0], show = playback();
    let i = -1;
    function rows() {
        const start = Math.max(0, Math.min(i - 2, nodes.length - 6));
        const list = nodes.slice(start, start + 6);
        return [
            ["List →", list, list.map((x, j) => start + j === i ? "brass" : hit.has(x) ? "teal" : "neutral")],
            ["Selected", list.map(x => hit.has(x) ? "yes" : "–"), list.map(x => hit.has(x) ? "teal" : "neutral")],
            ["Run sizes", groups.slice(-6), groups.slice(-6).map(v => v ? "emerald" : "indigo")]
        ];
    }
    show("INDEX", "Teal nodes belong to the selected set.", rows);
    for (i = 0; i < nodes.length; i++) {
        if (!hit.has(nodes[i])) {
            show("SKIP", "Move past unselected node " + nodes[i], rows);
            continue;
        }
        groups[groups.length - 1]++;
        const gap = i + 1 < nodes.length && !hit.has(nodes[i + 1]);
        if (gap) groups.push(0);
        show(gap ? "END RUN" : "EXTEND", gap ? "The next node is a gap. Open an empty group." : "Add this node to the current group.", rows);
    }
    while (groups.at(-1) === 0) {
        groups.pop();
        show("TRIM", "Remove the empty trailing group.", rows);
    }
    return show("COMPLETE", "Connected components · " + groups.length, rows, groups.length);
}

export default {
    id: 817, title, stageOnly: true,
    subtitle: "Grow the current group on each hit. Start an empty group before a gap and trim it at the end.",
    fields: [
        {"key":"head","type":"text","label":"Linked list (JSON)","placeholder":"[0,1,2,3]"},
        {"key":"nums","type":"array","label":"Selected values","placeholder":"0,1,3"}
    ],
    presets: [
        {"name":"Two runs","input":{"head":"[0,1,2,3]","nums":[0,1,3]}},
        {"name":"Tail gap","input":{"head":"[4,0,2,1,3]","nums":[0,2]}},
        {"name":"One run","input":{"head":"[2,0,1]","nums":[1,0,2]}}
    ],
    randomInput() {
        const nodes = [0, 1, 2, 3, 4, 5];
        return { head: JSON.stringify(nodes), nums: nodes.filter(i => !i || roll(2)) };
    },
    code: `class Solution {
public:
    int numComponents(ListNode* head, vector<int>& nums) {
        map<int, bool> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : nums)
            hit[x] = true;
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<int> grp = {0};
\x20\x20\x20\x20\x20\x20\x20\x20
        while (head)
        {
            if (hit[head->val])
            {
                ++ grp.back();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                if (head->next && ! hit[head->next->val])
                    grp.push_back(0);
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            head = head->next;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (grp.size() && grp.back() == 0)
            grp.pop_back();
\x20\x20\x20\x20\x20\x20\x20\x20
        return grp.size();
    }
};`.split("\n"),
    trace
};
