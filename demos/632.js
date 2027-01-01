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

function renderSvg({rows, low, high, best}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 446, note);
    drawAtelierHeader(svg, {width: w, title: "632. Smallest Range Covering Elements from K Lists", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "List pointers", "indigo", 14);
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
    rows.forEach(({a, i, j}, r) => row(98 + r * 54, "L" + i + " · " + j, a, j));
    pill(mid, 318, w - 48, "Current  [" + low + ", " + high + "]   Δ " + (high - low), "teal");
    pill(mid, 363, w - 48, "Best  [" + best.join(", ") + "]", "brass");
    pill(mid, 410, w - 36, note, "emerald", 16);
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
    id: 632,
    title: "632. Smallest Range Covering Elements from K Lists",
    subtitle: "Keep one entry per list in a min-heap. Advance the smallest value and track the largest.",
    stageOnly: true,
    fields: [
        {"key":"nums","type":"text","label":"Sorted lists (JSON)","placeholder":"[[4,10,15,24,26],[0,9,12,20],[5,18,22,30]]"}
    ],
    presets: [
        {"name":"Three lists","input":{"nums":"[[4,10,15,24,26],[0,9,12,20],[5,18,22,30]]"}},
        {"name":"Shared endpoint","input":{"nums":"[[-5,2],[2,3],[1,2]]"}},
        {"name":"Single list","input":{"nums":"[[-2,0,8]]"}},
        {"name":"Equal widths","input":{"nums":"[[1,3],[2,4]]"}}
    ],
    randomInput() {
        return {nums: JSON.stringify(Array.from({length: 3}, () =>
            Array.from({length: 5}, () => roll(31) - 10).sort((a, b) => a - b)))};
    },
    code: `class Solution {
public:
    vector<int> smallestRange(vector<vector<int>>& nums) {
        auto cmp = [&](pair<int, int>& a, pair<int, int>& b)
        {
            return nums[a.first][a.second] > nums[b.first][b.second];
        };

        priority_queue<
            pair<int, int>,\x20
            vector<pair<int, int>>,\x20
            decltype(cmp)> pq(cmp);

        int h = INT_MIN;

        for (int i = 0; i < nums.size(); ++i)
        {
            pq.push({i, 0});
            h = max(h, nums[i][0]);
        }

        int l = nums[pq.top().first][pq.top().second];

        vector<int> ret = {l, h};
        int d = h - l;

        while(true)
        {
            auto [i, j] = pq.top();
            pq.pop();

            if (j == nums[i].size() - 1)
                break;

            ++ j;
            pq.push({i, j});
            h = max(h, nums[i][j]);
            l = nums[pq.top().first][pq.top().second];

            if (d > h - l)
            {
                d = h - l;
                ret = {l, h};
            }
        }

        return ret;
    }
};`.split("\n"),
    trace({nums}) {
        const {show, finish} = playback();
        const lists = JSON.parse(nums);
        if (!lists.length || lists.some(a => !a.length)) throw Error("Use nonempty lists.");
        const value = ([i, j]) => lists[i][j];
        const pq = priorityQueue((a, b) => value(a) < value(b));
        let high = -Infinity;
        lists.forEach((a, i) => {
            pq.push([i, 0]);
            high = Math.max(high, a[0]);
        });
        let low = value(pq.data[0]), best = [low, high], d = high - low;
        const snap = () => ({
            rows: pq.data.slice(0, 4).map(([i, j]) => ({a: lists[i], i, j})),
            low, high, best
        });
        show("SEED", "The first heap row holds the minimum.", snap);
        while (true) {
            const [i, j] = pq.pop();
            if (j === lists[i].length - 1) {
                return finish(best, "List " + i + " exhausted · keep [" + best.join(", ") + "]", () => {
                    const state = snap();
                    state.rows = [{a: lists[i], i, j}, ...state.rows.slice(0, 3)];
                    return state;
                });
            }
            pq.push([i, j + 1]);
            high = Math.max(high, lists[i][j + 1]);
            low = value(pq.data[0]);
            if (high - low < d) {
                d = high - low;
                best = [low, high];
                show("NARROW", "Advancing list " + i + " reduced the width to " + d + ".", snap);
            } else show("ADVANCE", "Move list " + i + " forward. Keep the earlier best.", snap);
        }
    }
};
