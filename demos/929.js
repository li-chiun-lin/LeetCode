import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "929. Unique Email Addresses";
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
                const top = 64;
                const height = top + rows.length * 60 + 92;
                const svg = createAtelierCanvas(width, height, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, top, width - 32, rows.length * 60 + 16);
                const left = width === 420 ? 110 : 166;
                rows.forEach(([label, values, colors = []], r) => {
                    const y = top + 38 + r * 60;
                    drawPill(svg, (left + 20) / 2, y, left - 30, 30, label, { ...TONES.indigo, fontSize: 14 });
                    const pitch = (width - left - 24) / values.length;
                    values.forEach((v, i) => {
                        const x = left + (i + 0.5) * pitch;
                        drawPill(svg, x, y, pitch - 4, 38, String(v), {
                            ...(TONES[colors[i]] ?? TONES.neutral), fontFamily: FONT_MONO, fontSize: width === 420 ? 14 : 17
                        });
                    });
                });
                drawPill(svg, width / 2, height - 38, width - 32, 44, note, {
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

function trace({ emails }) {
    const list = JSON.parse(emails), seen = new Set(), show = playback();
    if (!Array.isArray(list) || !list.length || !list.every(e => typeof e === "string" && /^[^@]+@[^@]+$/.test(e)))
        throw Error("Enter a JSON array of email addresses.");
    const short = s => s.length > 42 ? s.slice(0, 22) + "…" + s.slice(-19) : s;
    for (const email of list) {
        const at = email.indexOf("@"), domain = email.slice(at);
        let local = email.slice(0, at);
        const build = () => [
            ["Original", [short(email)]], ["Local", [short(local)], ["brass"]],
            ["Domain", [short(domain)], ["indigo"]], ["Address", [short(local + domain)], ["teal"]],
            ["Unique", [seen.size], ["emerald"]]
        ];
        local = local.replaceAll(".", "");
        show("DOTS", "Remove periods only before the @ sign.", build);
        local = local.split("+", 1)[0];
        const before = seen.size;
        seen.add(local + domain);
        show("INSERT", seen.size > before ? "Keep this new address without its plus tag." : "This address is already in the set.", build);
    }
    return show("COMPLETE", seen.size + " distinct recipients.", () => [
        ...[...seen].sort().slice(0, 5).map((e, i) => ["#" + (i + 1), [short(e)], ["teal"]]),
        ["Total", [seen.size], ["emerald"]]
    ], seen.size);
}

export default {
    id: 929, title, stageOnly: true,
    subtitle: "Remove local dots and plus tags while preserving the complete domain.",
    fields: [
        {"key":"emails","type":"text","label":"Email addresses (JSON)","placeholder":"[\"a.b+x@mail.com\",\"ab@mail.com\",\"ab@work.com\"]"}
    ],
    presets: [
        {"name":"Aliases","input":{"emails":"[\"a.b+x@mail.com\",\"ab@mail.com\",\"ab@work.com\"]"}},
        {"name":"Domain dots","input":{"emails":"[\"a@b.c.com\",\"a@bc.com\"]"}},
        {"name":"Tags","input":{"emails":"[\"cat+red@x.com\",\"cat+blue@x.com\"]"}}
    ],
    randomInput() {
        const emails = Array.from({ length: 5 }, () =>
            ["a.b", "ab+shop", "pat", "p.at+tag"][roll(4)] + (roll(2) ? "@x.com" : "@y.com"));
        return { emails: JSON.stringify(emails) };
    },
    code: `class Solution {
public:
    int numUniqueEmails(vector<string>& emails) {
        set<string> ss;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (string &e : emails)
        {
            int idx = e.find('@');
            string ln = e.substr(0, idx);
            string dn = e.substr(idx);
            ln.erase(std::remove(ln.begin(), ln.end(), '.'), ln.end());
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ln = ln.substr(0, ln.find('+'));
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            ss.insert(ln + dn);
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ss.size();
    }
};`.split("\n"),
    trace
};
