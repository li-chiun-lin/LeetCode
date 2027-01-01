import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1282. Group the People Given the Group Size They Belong To";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, paint, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const height = 460;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 138);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                    });
                }
                paint(pill, width, svg);
                pill(width / 2, height - 38, width - 32, note, done ? "emerald" : "teal", 42);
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

function trace({ groupSizes }) {
    if (!Array.isArray(groupSizes) || !groupSizes.length ||
        !groupSizes.every(v => Number.isInteger(v) && v >= 1 && v <= groupSizes.length))
        throw Error("Enter positive sizes up to the number of people.");
    const groups = new Map(), result = [], show = playback();
    function frame(size, ids, complete) {
        const recent = ids.slice(-8);
        const rows = result.filter(group => group.length === groupSizes[group[0]]).slice(-3);
        return (pill, width) => {
            pill(112, 33, 178, "Groups · " + complete, "indigo", 28);
            pill(width / 2, 101, width - 70, "Size " + size + " · " + ids.length + " IDs", "indigo");
            const pitch = Math.min(72, (width - 56) / recent.length);
            recent.forEach((id, i) => pill(width / 2 + (i - (recent.length - 1) / 2) * pitch,
                153, pitch - 4, id, i === recent.length - 1 ? "brass" : "teal"));
            pill(width / 2, 205, width - 70, "Recently filled groups", "indigo", 28);
            rows.forEach((group, i) => pill(width / 2, 252 + i * 44, width - 70,
                "[" + group.slice(0, 7).join(", ") + (group.length > 7 ? ", …" : "") + "]", "emerald"));
        };
    }
    groupSizes.forEach((size, id) => {
        if (!groups.has(size)) groups.set(size, []);
        const bucket = groups.get(size);
        bucket.push(id);
        show("COLLECT", "Person " + id + " requests size " + size, frame(size, bucket.slice(), 0));
    });
    result.push([]);
    for (const size of [...groups.keys()].sort((a, b) => a - b)) {
        const ids = groups.get(size);
        if (ids.length % size) throw Error("Every size must form whole groups.");
        let count = 0;
        for (const id of ids) {
            const group = result.at(-1);
            group.push(id);
            if (++count === size) {
                result.push([]);
                count = 0;
            }
            show(count ? "FILL" : "SEAL", "Place person " + id + " · " + group.length + " of " + size,
                frame(size, group.slice(), result.length - 1));
        }
    }
    while (result.length && !result.at(-1).length) result.pop();
    const last = result.at(-1);
    return show("COMPLETE", result.length + " groups · everyone assigned", frame(last.length, last, result.length), result);
}

export default {
    id: 1282, title, stageOnly: true,
    subtitle: "Collect IDs by requested size, then fill groups in ascending size order.",
    fields: [
        {"key":"groupSizes","type":"array","label":"Group sizes","placeholder":"3,3,3,3,3,1,3"}
    ],
    presets: [
        {"name":"Two triples","input":{"groupSizes":[3,3,3,3,3,1,3]}},
        {"name":"Mixed sizes","input":{"groupSizes":[2,1,3,3,3,2]}},
        {"name":"Singles","input":{"groupSizes":[1,1,1]}}
    ],
    randomInput() {
        const groupSizes = [];
        for (let i = 0; i < 4; i++) {
            const size = 1 + roll(4);
            groupSizes.push(...Array(size).fill(size));
        }
        for (let i = groupSizes.length - 1; i > 0; i--) {
            const j = roll(i + 1);
            [groupSizes[i], groupSizes[j]] = [groupSizes[j], groupSizes[i]];
        }
        return { groupSizes };
    },
    code: `class Solution {
public:
    vector<vector<int>> groupThePeople(vector<int>& groupSizes) {
        int n = groupSizes.size();
        map<int, vector<int>> grp;
        vector<vector<int>> ret;

        for (int i = 0; i < n; ++i)
            grp[groupSizes[i]].push_back(i);

        ret.push_back({});

        for (auto& p : grp)
        {
            int cnt = 0;

            for (int i : p.second)
            {
                ret.back().push_back(i);

                if (++ cnt == p.first)
                {
                    ret.push_back({});
                    cnt = 0;
                }
            }
        }

        while (ret.size() && ret.back().empty())
            ret.pop_back();

        return ret;
    }
};`.split("\n"),
    trace
};
