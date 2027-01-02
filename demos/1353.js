import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1353. Maximum Number of Events That Can Be Attended";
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
        const [metric, ...rows] = structuredClone(build());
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
                pill(110, 33, 184, metric, "indigo", 28);
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 36) {
                    const text = String(value);
                    const limit = Math.floor((w - 16) / 5.3);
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

function siftDown(heap) {
    let i = 0;
    while (2 * i + 1 < heap.length) {
        let j = 2 * i + 1;
        if (j + 1 < heap.length && heap[j + 1] < heap[j]) j++;
        if (heap[i] <= heap[j]) break;
        [heap[i], heap[j]] = [heap[j], heap[i]];
        i = j;
    }
}

export function trace({ events }) {
    const list = typeof events === "string" ? JSON.parse(events) : structuredClone(events);
    if (!Array.isArray(list) || !list.every(e => Array.isArray(e) && e.length === 2 &&
        e.every(Number.isSafeInteger) && 1 <= e[0] && e[0] <= e[1] && e[1] <= 100000))
        throw Error("Enter pairs of start and end days from 1 to 100000.");
    list.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const show = playback(), heap = [], schedule = [];
    let day = 1, index = 0, attended = 0;
    const build = () => ["Day " + day,
        ["Upcoming", list.slice(index, index + 5).map(e => e.join("–")), ["brass"]],
        ["Min heap", heap.slice(0, 8), ["teal"]],
        ["Recent days", schedule.slice(-6)],
        ["Attended", [attended], ["emerald"]]
    ];
    function pop() {
        const end = heap[0], last = heap.pop();
        if (heap.length) {
            heap[0] = last;
            siftDown(heap);
        }
        return end;
    }
    show("SORT", "Order events by start day, then end day.", build);
    while (index < list.length || heap.length) {
        if (!heap.length) day = list[index][0];
        while (index < list.length && list[index][0] === day) {
            const end = list[index++][1];
            let i = heap.length;
            while (i && heap[(i - 1) >> 1] > end) {
                heap[i] = heap[(i - 1) >> 1];
                i = (i - 1) >> 1;
            }
            heap[i] = end;
            show("OPEN", "Queue deadline " + end + " for day " + day + ".", build);
        }
        while (heap.length && heap[0] < day)
            show("EXPIRE", "Discard deadline " + pop() + " before day " + day + ".", build);
        if (heap.length) {
            const end = pop();
            attended++;
            schedule.push(day);
            show("ATTEND", "Choose the earliest deadline · " + end, build);
        }
        day++;
    }
    return show("COMPLETE", "Maximum events attended · " + attended, () => ["Finished", ...build().slice(1)], attended);
}

export default {
    id: 1353, title, stageOnly: true,
    subtitle: "Sort by start day and reserve each day for the earliest available deadline.",
    fields: [
        {key: "events", type: "text", label: "Events [start, end] (JSON)"}
    ],
    presets: [
        {name: "Overlapping", input: {events: "[[1,2],[2,3],[3,4],[1,2]]"}},
        {name: "Expired", input: {events: "[[1,1],[1,1],[1,3]]"}},
        {name: "Gap", input: {events: "[[8,9],[1,1],[8,8]]"}}
    ],
    randomInput() {
        const events = Array.from({ length: 7 }, () => {
            const start = 1 + roll(6);
            return [start, start + roll(4)];
        });
        return { events: JSON.stringify(events) };
    },
    code: `class Solution {
public:
    int maxEvents(vector<vector<int>>& events) {
        // Step 1: Sort events by their start day
        sort(events.begin(), events.end());

        // Step 2: Use a min-heap (priority queue) to store event end days
        priority_queue<int, vector<int>, greater<>> minHeap;

        int day = 1;
        int eventIndex = 0;
        int totalEvents = events.size();
        int attended = 0;

        // Step 3: Loop through days up to the last possible event day
        // We loop as long as there are unprocessed events or pending events in the heap
        while (eventIndex < totalEvents || !minHeap.empty()) {
            // If the heap is empty, fast forward to the next available event's start day
            if (minHeap.empty() && eventIndex < totalEvents)
                day = events[eventIndex][0];

            // Step 4: Add all events starting on this day to the heap
            while (eventIndex < totalEvents && events[eventIndex][0] == day) {
                minHeap.push(events[eventIndex][1]); // push end day
                ++eventIndex;
            }

            // Step 5: Remove events that have already expired
            while (!minHeap.empty() && minHeap.top() < day)
                minHeap.pop();

            // Step 6: Attend the event that ends earliest (greedy)
            if (!minHeap.empty()) {
                minHeap.pop();  // Attend this event
                ++attended;     // Count it
            }

            // Move to the next day
            ++day;
        }

        return attended;
    }
};`.split("\n"),
    trace
};
