import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1306. Jump Game III";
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
                    const pitch = Math.min(space / columns, Math.max(78, ...cells.map(v => String(v).length * 11 + 26)));
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 48 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 45, width - 32, note, done ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (width === 420 && host.parentElement?.style) host.parentElement.style.minWidth = "0";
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

export function trace({ arr, start }) {
    const a = [...arr], queue = [start], show = playback();
    if (!Number.isInteger(start) || start < 0 || start >= a.length || !a.every(x => Number.isInteger(x) && x >= 0))
        throw Error("Enter nonnegative jumps and a valid start index.");
    let head = 0, u = start;
    function build() {
        const base = Math.max(0, Math.min(u - 3, a.length - 7));
        const cells = a.slice(base, base + 7);
        const indices = cells.map((_, i) => base + i);
        const colors = indices.map(i => i === u ? "brass" : a[i] === -1 ? "teal" : a[i] === 0 ? "emerald" : "neutral");
        return [["Index", indices, colors], ["Jump", cells, colors], ["Queue", queue.slice(head, head + 8), ["indigo"]]];
    }
    show("START", "Queue the starting index.", build);
    while (head < queue.length) {
        u = queue[head++];
        const d = a[u];
        if (d === 0) return show("REACHED", "Found zero at index " + u + ".", build, true);
        if (d === -1) {
            show("SKIP", "Index " + u + " was already expanded.", build);
            continue;
        }
        if (u - d >= 0) queue.push(u - d);
        if (u + d < a.length) queue.push(u + d);
        a[u] = -1;
        show("JUMP", "Queue valid targets of " + u + " ± " + d + " and mark visited.", build);
    }
    return show("EXHAUSTED", "The queue emptied without reaching zero.", build, false);
}

export default {
    id: 1306, title, stageOnly: true,
    subtitle: "Jump left then right from each dequeued index. Mark expanded positions with −1.",
    fields: [
        {"key":"arr","type":"array","label":"Jump lengths","placeholder":"4,2,3,0,3,1,2"},
        {"key":"start","type":"number","label":"Start index","placeholder":"5"}
    ],
    presets: [
        {"name":"Reach zero","input":{"arr":[4,2,3,0,3,1,2],"start":5}},
        {"name":"Cycle","input":{"arr":[3,0,2,1,2],"start":2}},
        {"name":"Already there","input":{"arr":[0,1],"start":0}}
    ],
    randomInput() {
        return { arr: Array.from({length: 7}, () => roll(4)), start: roll(7) };
    },
    code: `class Solution {
public:
    bool canReach(vector<int>& arr, int start) {
        int n = arr.size();
        queue<int> que;
        que.push(start);

        while (que.size())
        {
            int u = que.front();
            que.pop();

            if (arr[u] == 0)
                return true;

            if (arr[u] == -1)
                continue;

            if (u - arr[u] >= 0)
                que.push(u - arr[u]);

            if (u + arr[u] < n)
                que.push(u + arr[u]);

            // as visited
            arr[u] = -1;
        }

        return false;
    }
};`.split("\n"),
    trace
};
