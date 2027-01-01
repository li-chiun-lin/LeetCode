import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "811. Subdomain Visit Count";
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
                const top = 62;
                const height = top + 90 + rows.length * 58;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, height - 134);
                const left = width === 420 ? 115 : 170;
                rows.forEach(([label, cells, colors = []], r) => {
                    const y = top + 37 + r * 58;
                    drawPill(svg, (left + 20) / 2, y, left - 32, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 26) / (cells.length || 1);
                    (cells.length ? cells : ["∅"]).forEach((value, i) => {
                        const limit = Math.floor((pitch - 20) / 5.3);
                        const raw = String(value);
                        const text = raw.length > limit ? raw.slice(0, limit - 1) + "…" : raw;
                        drawPill(svg, left + (i + 0.5) * pitch, y, pitch - 4, 36, text, {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 36, width - 32, 42, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: width === 420 ? 14 : 17
                });
                host.appendChild(svg);
                if (width === 420) queueMicrotask(() => {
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

function trace({ cpdomains }) {
    const records = typeof cpdomains === "string" ? JSON.parse(cpdomains) : cpdomains;
    const hit = new Map(), show = playback();
    let record = "", focus = "";
    function rows() {
        const keys = [...hit.keys()].sort();
        const start = Math.max(0, keys.indexOf(focus) - 4);
        return [
            ["Record", [record], ["indigo"]],
            ...keys.slice(start, start + 6).map(key =>
                ["Visits", [key, hit.get(key)], [key === focus ? "brass" : "neutral", "teal"]])
        ];
    }
    for (record of records) {
        const [count, domain] = record.trim().split(/\s+/);
        if (!domain || !/^\d+$/.test(count)) throw Error("Enter a count followed by a domain.");
        for (let i = 0; i >= 0;) {
            focus = domain.slice(i);
            hit.set(focus, (hit.get(focus) ?? 0) + Number(count));
            show(i ? "PARENT" : "DOMAIN", "Add " + count + " visits · total " + hit.get(focus), rows);
            const dot = domain.indexOf(".", i);
            if (dot < 0) break;
            i = dot + 1;
        }
    }
    const result = [...hit.keys()].sort().map(key => hit.get(key) + " " + key);
    return show("COMPLETE", result.length + " domains in lexical order.",
        () => result.slice(0, 7).map((v, i) => ["Entry " + (i + 1), [v], ["emerald"]]), result);
}

export default {
    id: 811, title, stageOnly: true,
    subtitle: "Add each visit count to the full domain and every suffix after a dot.",
    fields: [
        {"key":"cpdomains","type":"text","label":"Visit records (JSON)","placeholder":"[\"9001 discuss.leetcode.com\"]"}
    ],
    presets: [
        {"name":"Parents","input":{"cpdomains":"[\"9001 discuss.leetcode.com\"]"}},
        {"name":"Shared suffix","input":{"cpdomains":"[\"12 a.site.org\",\"5 site.org\",\"2 b.site.org\"]"}},
        {"name":"Two roots","input":{"cpdomains":"[\"8 mail.com\",\"4 mail.net\"]"}}
    ],
    randomInput() {
        return { cpdomains: JSON.stringify(["a.web.org", "web.org", "b.net"].map(d => (1 + roll(90)) + " " + d)) };
    },
    code: `class Solution {
public:
    vector<string> subdomainVisits(vector<string>& cpdomains) {
        map<string, int> hit;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (string &domain : cpdomains)
        {
            string cnt = "";
            string dom = "";
            stringstream ss(domain);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ss >> cnt >> dom;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            int c = stoi(cnt);
            auto idx = dom.find(".");
            hit[dom] += c;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            while (idx != string::npos)
            {
                hit[dom.substr(idx + 1)] += c;
                idx = dom.find(".", idx + 1, 1);
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        vector<string> ret;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto &h : hit)
            ret.push_back(to_string(h.second) + " " + h.first);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
