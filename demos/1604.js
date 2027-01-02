import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1604. Alert Using Same Key-Card Three or More Times in a One Hour Period";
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
                const left = width === 420 ? 126 : 168;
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
                    const limit = Math.floor((w - 16) / (width === 420 ? 8 : 10));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 13 : 16 });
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

function trace({ keyName, keyTime }) {
    const show = playback();
    if (keyName.length !== keyTime.length) throw Error("Supply one time per name.");
    const hit = new Map(), alerts = [];
    keyName.forEach((name, i) => {
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(keyTime[i])) throw Error("Use HH:MM times.");
        const [h, m] = keyTime[i].split(":").map(Number);
        if (!hit.has(name)) hit.set(name, []);
        hit.get(name).push(h * 60 + m);
    });
    let name = "", times = [], left = 0, right = -1;
    const build = () => [
        ["Worker", [name], ["indigo"]],
        ["Minutes", times, times.map((_, i) => i >= left && i <= right ? "brass" : "neutral")],
        ["In hour", [right - left + 1]],
        ["Alerts", alerts, alerts.map(() => "crimson")]
    ];
    for (name of [...hit.keys()].sort()) {
        times = hit.get(name);
        left = 0;
        right = -1;
        if (times.length < 3) {
            show("SKIP", "Fewer than three swipes.", build);
            continue;
        }
        times.sort((a, b) => a - b);
        for (right = 0; right < times.length; right++) {
            while (times[right] - times[left] > 60) left++;
            if (right - left >= 2) {
                alerts.push(name);
                show("ALERT", "Three swipes within one hour.", build);
                break;
            }
            show("WINDOW", "Span: " + (times[right] - times[left]) + " minutes.", build);
        }
        right = Math.min(right, times.length - 1);
    }
    return show("COMPLETE", "Workers flagged: " + alerts.length, build, alerts);
}

export default {
    id: 1604, title, stageOnly: true,
    subtitle: "Group swipes by name and sort by minute. Alert once when three swipes fit within 60 minutes.",
    fields: [
        {"key":"keyName","type":"array","label":"Names separated by commas","placeholder":"zoe,amy,zoe,zoe"},
        {"key":"keyTime","type":"array","label":"Times separated by commas","placeholder":"10:30,09:20,10:00,11:00"}
    ],
    presets: [
        {"name":"Inclusive hour","input":{"keyName":["zoe","amy","zoe","zoe"],"keyTime":["10:30","09:20","10:00","11:00"]}},
        {"name":"Outside window","input":{"keyName":["ben","ben","ben"],"keyTime":["08:00","08:59","09:01"]}},
        {"name":"Alphabetical","input":{"keyName":["zoe","amy","zoe","amy","zoe","amy"],"keyTime":["11:10","07:30","11:00","07:00","11:20","07:20"]}}
    ],
    randomInput() {
        const start = roll(40);
        return { keyName: ["amy","ben","amy","amy","amy"],
            keyTime: [start, 5, 48, 60 + roll(30), 115].map(t => (t < 60 ? "08:" : "09:") + String(t % 60).padStart(2, "0")) };
    },
    code: `class Solution {
    int toTime(string &s)
    {
        int h = (s[0] - '0') * 10 + (s[1] - '0');
        int m = (s[3] - '0') * 10 + (s[4] - '0');

        return h * 60 + m;
    }

public:
    vector<string> alertNames(vector<string>& keyName, vector<string>& keyTime) {
        int n = keyName.size();
        vector<pair<int, string>> vec(n);
        map<string, vector<int>> hit;
        vector<string> ret;

        // hashmap, collect the keyTime for each keyName.
        for (int i = 0; i < n; ++i)
            hit[keyName[i]].push_back(toTime(keyTime[i]));

        for (auto &h : hit)
        {
            if (h.second.size() < 3)
                continue;

            sort(begin(h.second), end(h.second));

            // sliding window
            int j = 0;

            for (int i = 0; i < h.second.size(); ++i)
            {
                while (h.second[i] - h.second[j] > 60)
                    ++ j;

                if (i - j >= 2)
                {
                    ret.push_back(h.first);
                    break;
                }
            }
        }

        return ret;
    }
};`.split("\n"),
    trace
};
