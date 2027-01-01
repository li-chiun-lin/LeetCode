import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill } from "../site/atelier_svg.js";

const title = "575. Distribute Candies";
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
                drawPill(svg, 116, 33, 190, 28, "Type frequencies", {...TONES.indigo, fontSize: 14});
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

function trace({candyType}) {
    check(Array.isArray(candyType) && candyType.length % 2 === 0 && candyType.every(Number.isInteger),
        "Enter an even number of integers.");
    const show = playback(), hit = new Map(), limit = candyType.length / 2;
    function frame(i = -1) {
        const keys = [...hit.keys()].sort((a,b) => a-b);
        const index = keys.indexOf(candyType[i]);
        const start = Math.max(0,i-7), offset = Math.max(0,index-7);
        const types = keys.slice(offset,offset+8);
        return {rows: [["Candies", candyType.slice(start,start+8), i-start],
            ["Type", types, index-offset], ["Count", types.map(x => hit.get(x)), index-offset],
            ["Distinct", [hit.size]], ["Allowed", [limit]],
            ["Choice", Array.from({length: Math.min(8,limit)}, (_,j) => j < hit.size ? "✓" : "·"),
                -1, Array.from({length: Math.min(8,hit.size)}, (_,j) => j)]]};
    }
    for (const [i,x] of candyType.entries()) {
        hit.set(x, (hit.get(x) || 0) + 1);
        show("COUNT", "Type " + x + " now occurs " + hit.get(x) + (hit.get(x) === 1 ? " time." : " times."), () => frame(i));
    }
    const result = Math.min(limit,hit.size);
    return show("COMPLETE", "min(" + limit + ", " + hit.size + ") = " + result, () => frame(), result);
}

export default {
    id: 575, title, stageOnly: true,
    subtitle: "Count each type in key order and limit the choice to half the candies.",
    fields: [
        {"key":"candyType","label":"candyType","type":"array","placeholder":"1,1,2,2,3,3"}
    ],
    presets: [
        {"name":"Balanced","input":{"candyType":[1,1,2,2,3,3]}},
        {"name":"All unique","input":{"candyType":[1,2,3,4]}},
        {"name":"One type","input":{"candyType":[7,7]}},
        {"name":"Signed","input":{"candyType":[-2,0,-2,3,3,3,3,3]}}
    ],
    randomInput() {
        return {candyType: Array.from({length: 2 + 2*roll(4)}, () => roll(6)-2)};
    },
    code: `class Solution {
public:
    int distributeCandies(vector<int>& candyType) {
        map<int, int> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int x : candyType)
            ++ hit[x];
\x20\x20\x20\x20\x20\x20\x20\x20
        return min(candyType.size() / 2, hit.size());
    }
};`.split("\n"),
    trace: trace
};
