import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "911. Online Election";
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
        const { rows } = structuredClone(build());
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 112 : 172;
                let y = 82;
                const bands = rows.map(([label, values, colors = [], size = 36]) => {
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width - left - 26) / size));
                    const pitch = (width - left - 26) / Math.min(cols, cells.length);
                    const top = y;
                    y += Math.ceil(cells.length / cols) * 44 + 10;
                    return { label, cells, colors, cols, pitch, top };
                });
                const svg = createAtelierCanvas(width, y + 78, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 64, width - 32, y - 58);
                for (const { label, cells, colors, cols, pitch, top } of bands) {
                    drawPill(svg, (left + 20) / 2, top + 18, left - 30, 30, label, { ...TONES.indigo, fontSize: mobile ? 13 : 16 });
                    cells.forEach((value, i) => {
                        const x = left + (i % cols + 0.5) * pitch;
                        drawPill(svg, x, top + 18 + 44 * Math.floor(i / cols), pitch - 5, 36, value, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: mobile ? 15 : 18
                        });
                    });
                }
                drawPill(svg, width / 2, y + 42, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: mobile ? 14 : 17
                });
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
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

function trace({ persons, times, ops }) {
    if (!times.length || times.length !== persons.length || !persons.every(Number.isInteger) ||
        times.some((t, i) => !Number.isInteger(t) || t < 0 || (i && t <= times[i - 1])))
        throw Error("Match each vote to a strictly increasing time.");
    const show = playback(), counts = new Map(), leaders = [], result = [];
    let lead = -1, focus = 0;
    function build() {
        const start = Math.max(0, Math.min(focus - 3, times.length - 7));
        const window = times.slice(start, start + 7);
        const size = window.some(t => t >= 10000) ? 80 : 40;
        const colors = window.map((_, i) => i + start === focus ? "brass" : "neutral");
        return { rows: [
            ["Time", window, colors, size],
            ["Vote", persons.slice(start, start + 7), colors, size],
            ["Leader", window.map((_, i) => leaders[start + i] ?? "·"), colors, size],
            ["Answers", result.slice(-8), result.slice(-8).map(() => "teal"), 50]
        ] };
    }
    for (let i = 0; i < persons.length; i++) {
        focus = i;
        const p = persons[i], count = (counts.get(p) ?? 0) + 1;
        counts.set(p, count);
        if (count >= (counts.get(lead) ?? 0)) lead = p;
        leaders.push(lead);
        show("VOTE", "Candidate " + p + " has " + count + " votes. Latest vote breaks ties.", build);
    }
    for (const op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
        const match = /^q\(\s*(\d+)\s*\)$/.exec(op);
        if (!match || +match[1] < times[0]) throw Error("Use q(t) at or after the first vote.");
        const t = +match[1];
        let lo = 0, hi = times.length;
        while (lo < hi) {
            focus = Math.floor((lo + hi) / 2);
            const included = times[focus] <= t;
            show("UPPER BOUND", times[focus] + (included ? " ≤ " : " > ") + t + (included ? " · search right" : " · search left"), build);
            if (included) lo = focus + 1;
            else hi = focus;
        }
        focus = lo - 1;
        result.push(leaders[focus]);
        show("QUERY", "q(" + t + ") uses time " + times[focus] + " → " + leaders[focus], build);
    }
    return show("COMPLETE", result.length + " queries answered in order.", build, result);
}

export default {
    id: 911, title, stageOnly: true,
    subtitle: "Record the leader at each vote. Search for the last vote at or before each query.",
    fields: [
        {"key":"persons","type":"array","label":"Candidates","placeholder":"0,1,1,0,0,1,0"},
        {"key":"times","type":"array","label":"Increasing vote times","placeholder":"0,5,10,15,20,25,30"},
        {"key":"ops","type":"text","label":"Queries","placeholder":"q(3); q(12); q(25)"}
    ],
    presets: [
        {"name":"Changing lead","input":{"persons":[0,1,1,0,0,1,0],"times":[0,5,10,15,20,25,30],"ops":"q(3); q(12); q(25)"}},
        {"name":"Latest vote wins","input":{"persons":[1,0,1,0],"times":[2,4,6,8],"ops":"q(4); q(6); q(8)"}},
        {"name":"One vote","input":{"persons":[0],"times":[7],"ops":"q(8); q(7)"}}
    ],
    randomInput() {
        return { persons: Array.from({ length: 7 }, () => roll(3)), times: [0,4,8,12,16,20,24],
            ops: Array.from({ length: 4 }, () => "q(" + roll(30) + ")").join("; ") };
    },
    code: `class TopVotedCandidate {
    map<int, int> mp;

public:
    TopVotedCandidate(vector<int>& persons, vector<int>& times) {
        int n = size(persons);
        int lead = -1;
        map<int, int> cnt;

        for (int i = 0; i < n; ++i)
        {
            lead = ++ cnt[persons[i]] >= cnt[lead] ? persons[i] : lead;
            mp[times[i]] = lead;
        }
    }
\x20\x20\x20\x20
    int q(int t) {
        return prev(mp.upper_bound(t))->second;
    }
};`.split("\n"),
    trace
};
