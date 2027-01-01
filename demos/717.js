import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, TONES, FONT_MONO } from "../site/atelier_svg.js";

const title = "717. 1-bit and 2-bit Characters";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, snapshot, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 100) {
            truncated = true;
            return;
        }
        const state = snapshot();
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const svg = createAtelierCanvas(width, 420, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawCard(svg, 16, 62, width - 32, 280);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    drawPill(svg, x, y, w, h, String(value), {
                        ...TONES[tone], fontFamily: FONT_MONO, fontSize: width === 420 ? 15 : 17
                    });
                }
                draw({ svg, width, mid: width / 2, pill }, state);
                pill(width / 2, 380, width - 32, note, done ? "emerald" : "teal", 44);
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

function draw({ mid, width, pill }, { bits, i, from, groups }) {
    const start = Math.max(0, Math.min(i - 4, bits.length - 9));
    const cells = bits.slice(start, start + 9);
    const pitch = Math.min(76, (width - 52) / cells.length);
    pill(mid, 100, 246, "i = " + i + "   ·   last = " + (bits.length - 1), "indigo");
    cells.forEach((bit, j) => {
        const k = j + start, x = mid + (j - (cells.length - 1) / 2) * pitch;
        pill(x, 156, pitch - 4, k, k === i ? "brass" : "neutral", 26);
        pill(x, 204, pitch - 4, bit, k === i ? "brass" : k >= from && k < i ? "teal" : "neutral", 44);
    });
    pill(mid, 260, 200, "Decoded groups", "indigo", 28);
    groups.forEach((v, j) => pill(mid + (j - (groups.length - 1) / 2) * 58, 303, 52, v, "teal"));
}

function trace({ bits }) {
    if (typeof bits === "string") bits = bits.replace(/[\s,\[\]]/g, "").split("").map(Number);
    if (bits.at(-1) !== 0 || bits.some(b => b !== 0 && b !== 1)) throw Error("Enter bits ending in 0.");
    const show = playback(), groups = [], last = bits.length - 1;
    let i = 0, from = 0;
    const snapshot = () => ({ bits, i, from, groups: groups.slice(-6) });
    show("START", "Gold marks the next character.", snapshot);
    while (i < last) {
        from = i;
        if (bits[i]) ++i;
        ++i;
        groups.push(bits.slice(from, i).join(""));
        show("ADVANCE", "Read " + groups.at(-1) + " · advance " + (i - from), snapshot);
    }
    return show("COMPLETE", i === last ? "true · the last zero stands alone." : "false · the last zero belongs to 10.", snapshot, i === last);
}

export default {
    id: 717, title, stageOnly: true,
    subtitle: "Advance by one bit for 0 and two bits for 1. Check where the cursor stops.",
    fields: [
        {"key":"bits","label":"Bits ending in 0","type":"array","placeholder":"1,0,0"}
    ],
    presets: [
        {"name":"Single ending","input":{"bits":[1,0,0]}},
        {"name":"Paired ending","input":{"bits":[1,1,1,0]}},
        {"name":"One bit","input":{"bits":[0]}}
    ],
    randomInput() {
        return { bits: [...Array.from({ length: 7 }, () => roll(2)), 0] };
    },
    code: `class Solution {
public:
    bool isOneBitCharacter(vector<int>& bits) {
        int i = 0;
        int n1 = bits.size() - 1;

        while (i < n1)
        {
            if (bits[i])
                ++ i;

            ++ i;
        }

        return i == n1;
    }
};`.split("\n"),
    trace
};
