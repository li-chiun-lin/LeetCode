import { createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, snapshot, complete = false) {
        if (!complete && steps.length >= 180) {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                host.appendChild(renderSvg(state, title, note, mobile));
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot, true);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function renderSvg({list, i, heap, acc}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 430, note);
    drawAtelierHeader(svg, {width: w, title: "630. Course Schedule III", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "Deadline sweep", "indigo", 14);
    function row(y, label, values, focus = -1, first = -1, last = first) {
        const left = mobile ? 104 : 166;
        pill(left / 2 + 5, y, left - 16, label, "indigo", mobile ? 13 : 16);
        const count = Math.min(values.length, mobile ? 4 : 8);
        const start = Math.max(0, Math.min(values.length - count, focus - Math.floor(count / 2)));
        const pitch = (w - left - 14) / Math.max(count, 1);
        values.slice(start, start + count).forEach((v, j) => {
            const i = start + j, x = left + (j + .5) * pitch;
            pill(x, y, pitch - 4, v, i === focus ? "brass" : i >= first && i <= last ? "teal" : "neutral");
            if (i === focus) drawArrowSegment(svg, [x, y - 31], [x, y - 19], TONES.brass.border);
        });
    }
    row(98, "Duration", list.map(c => c[0]), i);
    row(153, "Deadline", list.map(c => c[1]), i);
    const deadline = list[i]?.[1] ?? 0;
    const x = t => 30 + (w - 60) * t / Math.max(1, deadline, acc);
    svg.appendChild(svgEl("rect", {x: 30, y: 214, width: w - 60, height: 14, fill: TONES.neutral.border}));
    svg.appendChild(svgEl("rect", {x: 30, y: 214, width: x(acc) - 30, height: 14, fill: TONES.teal.border}));
    drawArrowSegment(svg, [x(deadline), 189], [x(deadline), 212], TONES.brass.border);
    pill(mid, 265, w - 60, acc + " days used  /  deadline " + deadline, "teal");
    row(332, "Max heap", heap, 0);
    pill(mid, 394, w - 36, note, "emerald", 16);
    return svg;
}

function priorityQueue(before) {
    const data = [];
    function swap(i, j) {
        [data[i], data[j]] = [data[j], data[i]];
    }
    function push(value) {
        data.push(value);
        let i = data.length - 1;
        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (!before(data[i], data[parent])) break;
            swap(i, parent);
            i = parent;
        }
    }
    function pop() {
        swap(0, data.length - 1);
        const top = data.pop();
        let i = 0;
        while (2 * i + 1 < data.length) {
            let j = 2 * i + 1;
            if (j + 1 < data.length && before(data[j + 1], data[j])) j++;
            if (!before(data[j], data[i])) break;
            swap(i, j);
            i = j;
        }
        return top;
    }
    return {data, push, pop};
}

export default {
    id: 630,
    title: "630. Course Schedule III",
    subtitle: "Process deadlines in order. Replace the longest accepted duration when a shorter course frees time.",
    stageOnly: true,
    fields: [
        {"key":"courses","type":"text","label":"Courses [duration, deadline]","placeholder":"[[100,200],[200,1300],[1000,1250],[2000,3200]]"}
    ],
    presets: [
        {"name":"Four deadlines","input":{"courses":"[[100,200],[200,1300],[1000,1250],[2000,3200]]"}},
        {"name":"Trade down","input":{"courses":"[[5,5],[3,6],[2,7],[1,8]]"}},
        {"name":"Too late","input":{"courses":"[[4,2],[6,5]]"}}
    ],
    randomInput() {
        return {courses: JSON.stringify(Array.from({length: 6}, () => [1 + roll(9), 2 + roll(20)]))};
    },
    code: `
bool cmp(vector<int> &a, vector<int> &b)
{
    return a[1] < b[1];
}

class Solution {
public:
    int scheduleCourse(vector<vector<int>>& courses) {
        priority_queue<int> pq;
        int acc = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        // sort by the deadline.
        sort(begin(courses), end(courses), cmp);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &c : courses)
        {
            // if we still have enough time for this courses, take it.
            if (acc + c[0] <= c[1])
            {
                acc += c[0];
                pq.push(c[0]);
            }
            // or otherwise, we give up the course with longest duration from what we have taken
            // in this way we still take the same number of courses, but will lesser time.
            // this is the gready part.
            else
            {
                if (pq.size() && pq.top() > c[0])
                {
                    acc += c[0] - pq.top();
                    pq.pop();
                    pq.push(c[0]);
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return pq.size();
    }
};`.split("\n"),
    trace({courses}) {
        const {show, finish} = playback();
        const list = JSON.parse(courses).sort((a, b) => a[1] - b[1]);
        const pq = priorityQueue((a, b) => a > b);
        let acc = 0, i = 0;
        const snap = () => ({list, i, acc, heap: pq.data.slice(0, 8)});
        show("SORT", "Read courses by increasing deadline.", snap);
        for (const [index, [days, end]] of list.entries()) {
            i = index;
            if (acc + days <= end) {
                acc += days;
                pq.push(days);
                show("ACCEPT", "Keep " + days + " days within the deadline.", snap);
            } else if (pq.data.length && pq.data[0] > days) {
                const longest = pq.pop();
                acc += days - longest;
                pq.push(days);
                show("REPLACE", "Swap " + longest + " for " + days + " days.", snap);
            } else show("SKIP", "No feasible improvement.", snap);
        }
        return finish(pq.data.length, "Accepted courses · " + pq.data.length, snap);
    }
};
