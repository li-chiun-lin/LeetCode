import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, fitFontSize, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1419. Minimum Number of Frogs Croaking";
const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    return function show(phase, note, build, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 90) {
            truncated = true;
            return;
        }
        const snapshot = build();
        const rows = structuredClone(snapshot.slice(0, 24).map(([label, cells, tones = [], count]) =>
            cells.length <= 36 ? [label, cells, tones, count] :
                [label, [...cells.slice(0, 17), "…", ...cells.slice(-17)],
                    [...tones.slice(0, 17), "neutral", ...tones.slice(-17)]]));
        const step = { title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const width = globalThis.matchMedia?.("(max-width: 640px)").matches ? 420 : 920;
                const mobile = width === 420;
                const left = mobile ? 106 : 154;
                const space = width - left - 26;
                let top = 76;
                const bands = rows.map(([label, cells, tones = [], count = cells.length]) => {
                    const size = Math.max(32, ...cells.map(v => String(v).length * 9 + 16));
                    const columns = Math.max(1, Math.min(count, Math.floor(space / size)));
                    const y = top + 22;
                    top += 44 * Math.max(1, Math.ceil(cells.length / columns)) + 6;
                    return { label, cells, tones, columns, y };
                });
                const svg = createAtelierCanvas(width, top + 80, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                svg.appendChild(svgEl("text", {
                    x: 24, y: 39, fill: TONES.brass.fg, "font-family": FONT_MONO,
                    "font-size": mobile ? 14 : 19, "font-weight": 700
                }, "1419 · Frog chorus"));
                drawCard(svg, 16, 64, width - 32, top - 56);
                function pill(x, y, w, value, tone = "neutral", h = 34) {
                    const text = String(value);
                    const limit = Math.max(2, Math.floor((w - 12) / 5.6));
                    drawPill(svg, x, y, w, h, text.length > limit ? text.slice(0, limit - 1) + "…" : text,
                        { ...TONES[tone], fontFamily: FONT_MONO, fontSize: fitFontSize(text, w - 12, mobile ? 14 : 17) });
                }
                for (const { label, cells, tones, columns, y } of bands) {
                    pill((left + 22) / 2, y, left - 32, label, "indigo", 30);
                    const pitch = space / columns;
                    if (!cells.length) pill(left + 34, y, 60, "∅");
                    cells.forEach((v, i) => pill(left + (i % columns + 0.5) * pitch,
                        y + 44 * Math.floor(i / columns), pitch - 5, v, tones[i]));
                }
                pill(width / 2, top + 42, width - 32, note, done ? "emerald" : "teal", 42);
                host.appendChild(svg);
                if (mobile && host.parentElement) host.parentElement.style.minWidth = "0";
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

function trace({ croakOfFrogs }) {
    const show = playback();
    const seq = [..."croak"], hit = [0, 0, 0, 0, 0];
    let peak = 0, pos = 0, index = -1;
    function build() {
        const start = Math.max(0, pos - 14);
        const stream = [...croakOfFrogs.slice(start, start + 15)];
        const colors = seq.map((_, i) => i === index ? "brass" : hit[i] ? "teal" : "neutral");
        return [
            ["Stream", stream, stream.map((_, i) => i + start === pos ? "brass" : i + start < pos ? "teal" : "neutral")],
            ["Letter", seq, colors], ["Hits", hit, colors], ["Peak", [peak], ["emerald"]]
        ];
    }
    for (const c of croakOfFrogs) {
        index = seq.indexOf(c);
        if (index < 0) throw Error("Use only c, r, o, a and k.");
        peak = Math.max(peak, ++hit[index]);
        show("HEAR", "Count " + c + " before checking earlier letters.", build);
        for (let i = index - 1; i >= 0; --i)
            if (hit[i] < hit[index])
                return show("INVALID", "Too few " + seq[i] + " before " + c + ". Return −1.", build, -1);
        if (c === "k") {
            for (let i = 0; i < hit.length; ++i) --hit[i];
            show("RELEASE", "Remove one complete call. A frog is free.", build);
        }
        ++pos;
    }
    index = -1;
    if (hit.some(Boolean)) return show("UNFINISHED", "An unfinished call remains. Return −1.", build, -1);
    return show("COMPLETE", "Minimum frogs = " + peak, build, peak);
}

export default {
    id: 1419, title, stageOnly: true,
    subtitle: "Count letters in unfinished calls. Check every earlier letter before releasing a frog at k.",
    fields: [
        {"key":"croakOfFrogs","type":"text","label":"Croaking sequence","placeholder":"crcoakroak"}
    ],
    presets: [
        {"name":"Overlap","input":{"croakOfFrogs":"crcoakroak"}},
        {"name":"Reuse","input":{"croakOfFrogs":"croakcroak"}},
        {"name":"Wrong order","input":{"croakOfFrogs":"croakcrook"}},
        {"name":"Unfinished","input":{"croakOfFrogs":"croa"}}
    ],
    randomInput() {
        return { croakOfFrogs: ["croak", "ccrrooaakk", "crcoakroak"][roll(3)] + ["croak", "", "cro"][roll(3)] };
    },
    code: `class Solution {
public:
    int minNumberOfFrogs(string croakOfFrogs) {
        int ret = 0;
        string seq = "croak";
        map<char, int> hit;
        map<char, int> idx;

        // for convenience
        for (int i = 0; i < seq.size(); ++i)
            idx[seq[i]] = i;

        for (char c : croakOfFrogs)
        {
            ++ hit[c];

            // the is the core idea: the maximum frogs singing simultaneously
            ret = max(ret, hit[c]);

            // the frequency of any symbol comes before, must be larger or equal to
            // the frequency of the current symbol,
            // or otherwise it means some frogs must singing something other than "croak",
            // which is bad.
            for (int i = idx[c] - 1; i >= 0; --i)
                if (hit[seq[i]] < hit[c])
                    return -1;

            // this symbol ends a "croak", which mean a frog is free for next "croak"
            if (c == 'k')
                for (char d : seq)
                    -- hit[d];
        }

        // any unfinished "croak" is illegal
        for (char d : seq)
            if (hit[d])
                return -1;

        return ret;
    }
};`.split("\n"),
    trace
};
