import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, svgEl, drawArrowSegment } from "../site/atelier_svg.js";

const title = "565. Array Nesting";
const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;

    function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(build());
        const step = {title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const w = mobile ? 420 : 920;
                const {rows, height = 0} = snapshot;
                const bottom = 72 + height + rows.length * 49;
                const svg = createAtelierCanvas(w, bottom + 72, note);
                drawAtelierHeader(svg, {width: w, title, badgeText: phase, badgeTone: done ? "emerald" : "brass"});
                drawPill(svg, 116, 33, 190, 28, "Permutation cycles", {...TONES.indigo, fontSize: 14});
                drawDiagram(svg, w, snapshot);
                rows.forEach(([label, cells, focus, marks = []], r) => {
                    const y = 96 + height + r * 49;
                    const left = mobile ? 110 : 184;
                    drawPill(svg, left / 2, y, left - 16, 34, label, {...TONES.indigo, fontSize: mobile ? 14 : 16});
                    const pitch = (w - left - 12) / Math.max(1, cells.length);
                    cells.forEach((value, i) => {
                        const tone = i === focus ? TONES.brass : marks.includes(i) ? TONES.teal : TONES.neutral;
                        drawPill(svg, left + (i + .5) * pitch, y, pitch - 4, 36, String(value),
                            {...tone, fontSize: mobile ? 15 : 18});
                    });
                });
                drawPill(svg, w / 2, bottom + 32, w - 32, 44, note,
                    {...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function drawDiagram(svg, w, {values, start, active, seen}) {
    const points = values.map((_, i) => {
        const a = 2 * Math.PI * i / values.length;
        return [w / 2 + 132 * Math.sin(a), 207 - 102 * Math.cos(a)];
    });
    values.forEach((next, i) => {
        const [x, y] = points[i], target = points[next - start];
        if (!target) return;
        const color = (active === i + start ? TONES.brass : TONES.teal).border;
        const [u, v] = target;
        if (next === i + start) {
            svg.appendChild(svgEl("path", {d: `M${x+12} ${y} c50 -48 50 48 12 9`, fill: "none", stroke: color, "stroke-width": 2}));
            drawArrowSegment(svg, [x+32,y+16], [x+20,y+6], color);
            return;
        }
        const len = Math.hypot(u-x, v-y), dx = (u-x)/len, dy = (v-y)/len;
        drawArrowSegment(svg, [x+20*dx-5*dy,y+20*dy+5*dx], [u-22*dx-5*dy,v-22*dy+5*dx], color);
    });
    points.forEach(([x,y], i) => drawPill(svg, x, y, 40, 36, String(start+i),
        i + start === active ? TONES.brass : seen[i] ? TONES.teal : TONES.neutral));
}

function trace({nums}) {
    check(Array.isArray(nums) && new Set(nums).size === nums.length &&
        nums.every(x => Number.isInteger(x) && x >= 0 && x < nums.length), "Use a permutation of 0 through n − 1.");
    const show = playback(), visited = Array(nums.length).fill(false);
    let best = 0, count = 0;
    function frame(active = -1) {
        const start = Math.max(0, Math.min(active - 4, nums.length - 8));
        const values = nums.slice(start, start + 8);
        return {height: 276, values, start, active, seen: visited.slice(start, start + 8),
            rows: [["Index", values.map((_, i) => start + i), active - start],
                ["Next", values, active - start], ["Length", [count]], ["Longest", [best]]]};
    }
    for (let i = 0; i < nums.length; i++) {
        if (visited[i]) continue;
        let idx = i;
        count = 0;
        while (!visited[idx]) {
            visited[idx] = true;
            count++;
            const from = idx;
            idx = nums[idx];
            show("FOLLOW", "Visit " + from + " and follow its arrow to " + idx + ".", () => frame(from));
        }
        best = Math.max(best, count);
        show("CLOSED", "Index " + idx + " was already visited.", () => frame(idx));
    }
    return show("COMPLETE", "Longest cycle = " + best, () => frame(), best);
}

export default {
    id: 565, title, stageOnly: true,
    subtitle: "Follow index arrows until a visited index closes the cycle.",
    fields: [
        {"key":"nums","label":"nums","type":"array","placeholder":"5,4,0,3,1,6,2"}
    ],
    presets: [
        {"name":"Three cycles","input":{"nums":[5,4,0,3,1,6,2]}},
        {"name":"Fixed points","input":{"nums":[0,1,2]}},
        {"name":"One loop","input":{"nums":[1,2,3,0]}},
        {"name":"Singleton","input":{"nums":[0]}}
    ],
    randomInput() {
        const nums = Array.from({length: 3 + roll(6)}, (_, i) => i);
        for (let i = nums.length - 1; i > 0; i--) {
            const j = roll(i + 1);
            [nums[i], nums[j]] = [nums[j], nums[i]];
        }
        return {nums};
    },
    code: `class Solution {
public:
    int arrayNesting(vector<int>& nums) {
        int size = nums.size();
        vector<bool> visited(size);
\x20\x20\x20\x20\x20\x20\x20\x20
        int ret = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < size; ++i)
        {
            if (visited[i])
                continue;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            int idx = i;
            int cnt = 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (! visited[idx])
            {
                visited[idx] = true;
                ++ cnt;
                idx = nums[idx];
            }
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ret = max(ret, cnt);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace: trace
};
