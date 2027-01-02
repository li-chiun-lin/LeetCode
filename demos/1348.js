import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1348. Tweet Counts Per Frequency";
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
                    const pitch = space / columns;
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

function trace({ ops }) {
    const show = playback(), tweets = new Map(), result = [];
    const returns = () => [result.length > 6 ? "Last 6" : "Returns", result.slice(-6).map(v =>
        v?.length > 10 ? "[" + v.slice(0, 8).join(",") + ",…]" : JSON.stringify(v))];
    for (const raw of ops.split(";")) {
        const call = raw.trim();
        if (!call) continue;
        const record = /^recordTweet\(\s*([\w.-]+)\s*,\s*(\d+)\s*\)$/.exec(call);
        const query = /^getTweetCountsPerFrequency\(\s*(minute|hour|day)\s*,\s*([\w.-]+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(call);
        if (!record && !query) throw Error("Use recordTweet(name,t) or getTweetCountsPerFrequency(freq,name,s,e).");
        const name = record ? record[1] : query[2];
        if (!tweets.has(name)) tweets.set(name, []);
        const times = tweets.get(name);
        if (record) {
            times.push(Number(record[2]));
            result.push(null);
            show("RECORD", "Append the timestamp in arrival order.", () => [
                ["Name", [name], ["indigo"]], ["Times", times.slice(-8)], returns()
            ]);
            continue;
        }
        const period = query[1] === "minute" ? 60 : query[1] === "hour" ? 3600 : 86400;
        const start = Number(query[3]), end = Number(query[4]);
        if (end < start || end - start > 100000) throw Error("Use a time span from 0 to 100000 seconds.");
        const counts = Array(Math.floor((end - start) / period) + 1).fill(0);
        let bucket = -1;
        const build = () => {
            const first = Math.max(0, bucket - 4);
            const part = counts.slice(first, first + 9);
            return [
                ["Query", [name, query[1], start + " … " + end], ["indigo"]],
                ["Starts", part.map((_, i) => start + (first + i) * period)],
                ["Counts", part, part.map((_, i) => first + i === bucket ? "brass" : "teal")],
                returns()
            ];
        };
        for (const time of times) {
            bucket = -1;
            if (start <= time && time <= end) {
                bucket = Math.floor((time - start) / period);
                counts[bucket]++;
            }
            show("SCAN", time + (bucket < 0 ? " is outside the interval." : " seconds → bucket " + bucket), build);
        }
        result.push(counts);
        show("QUERY", "Return " + counts.length + " counts, including empty buckets.", build);
    }
    return show("COMPLETE", result.length + " operations processed.", () => [["Names", [tweets.size]], returns()], result);
}

export default {
    id: 1348, title, stageOnly: true,
    subtitle: "Scan the selected name’s timestamps and count inclusive intervals starting at the query time.",
    fields: [
        {"key":"ops","type":"text","label":"Commands separated by semicolons","placeholder":"recordTweet(a,60); recordTweet(a,0); recordTweet(a,10); getTweetCountsPerFrequency(minute,a,0,60)"}
    ],
    presets: [
        {"name":"Minute boundary","input":{"ops":"recordTweet(a,60); recordTweet(a,0); recordTweet(a,10); getTweetCountsPerFrequency(minute,a,0,60)"}},
        {"name":"Offset hours","input":{"ops":"recordTweet(b,5); recordTweet(b,3605); getTweetCountsPerFrequency(hour,b,5,3700)"}},
        {"name":"Separate names","input":{"ops":"recordTweet(a,1); recordTweet(b,2); getTweetCountsPerFrequency(day,a,0,90000)"}}
    ],
    randomInput() {
        const calls = Array.from({ length: 5 }, () => "recordTweet(x," + roll(240) + ")");
        return { ops: [...calls, "getTweetCountsPerFrequency(minute,x,20,200)"].join("; ") };
    },
    code: `class TweetCounts {
    map<string, vector<int>> tweet;
public:
    TweetCounts() {

    }

    void recordTweet(string tweetName, int time) {
        tweet[tweetName].push_back(time);
    }

    vector<int> getTweetCountsPerFrequency(string freq, string tweetName, int startTime, int endTime) {
        auto& rec = tweet[tweetName];
        int period = freq == "minute" ? 60 :
            freq == "hour" ? 3600 : 86400;

        vector<int> ans((endTime - startTime) / period + 1);

        for (auto t : rec)
            if (startTime <= t && t <= endTime)
                ++ ans[(t - startTime) / period];

        return ans;
    }
};`.split("\n"),
    trace
};
