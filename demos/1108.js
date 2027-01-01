import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1108. Defanging an IP Address";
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
                    const size = Math.max(38, ...cells.map(v => String(v).length * 10 + 22));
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

export function trace({ address }) {
    const tokens = address.split("."), show = playback();
    if (tokens.length !== 4 || tokens.some(t => !/^(0|[1-9]\d{0,2})$/.test(t) || +t > 255))
        throw Error("Enter four octets from 0 to 255.");
    let ret = tokens[0], i = 0;
    const rows = () => [
        ["Octets", tokens, tokens.map((_, j) => j === i ? "brass" : j < i ? "teal" : "neutral")],
        ["Token", [tokens[i] ?? "end"], ["brass"]],
        ["Output", [ret], ["emerald"]]
    ];
    show("FIRST READ", "Copy the first octet directly.", rows);
    for (i = 1; i < tokens.length; ++i) {
        ret += "[.]" + tokens[i];
        show("APPEND", "Append [.] followed by " + tokens[i] + ".", rows);
    }
    return show("COMPLETE", "All three separators are bracketed.", rows, ret);
}

export default {
    id: 1108, title, stageOnly: true,
    subtitle: "Read the first octet, then append each remaining token with a bracketed dot.",
    fields: [
        {"key":"address","type":"text","label":"IPv4 address","placeholder":"192.168.0.1"}
    ],
    presets: [
        {"name":"Local","input":{"address":"192.168.0.1"}},
        {"name":"Repeated","input":{"address":"1.1.1.1"}},
        {"name":"Broadcast","input":{"address":"255.255.255.255"}}
    ],
    randomInput() {
        return { address: Array.from({ length: 4 }, () => roll(256)).join(".") };
    },
    code: `class Solution {
public:
    string defangIPaddr(string address) {
        stringstream ss(address);
        string ret = "";
        string tok = "";
\x20\x20\x20\x20\x20\x20\x20\x20
        getline(ss, ret, '.');
\x20\x20\x20\x20\x20\x20\x20\x20
        while (getline(ss, tok, '.'))
            ret += "[.]" + tok;
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace
};
