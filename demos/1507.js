import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, FONT_MONO, TONES } from "../site/atelier_svg.js";

const title = "1507. Reformat Date";
const roll = n => Math.floor(Math.random() * n);

function playback(caption) {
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
                const left = width === 420 ? 110 : 154;
                const space = width - left - 24;
                let top = 74;
                const bands = rows.map(([label, values, colors = []]) => {
                    const cells = values.length ? values : ["∅"];
                    const size = Math.max(35, ...cells.map(v => 16 + String(v).length * 9));
                    const cols = Math.max(1, Math.min(cells.length, Math.floor(space / size)));
                    const y = top + 20;
                    top += 40 * Math.ceil(cells.length / cols) + 6;
                    return { label, cells, colors, cols, y };
                });
                const svg = createAtelierCanvas(width, top + 76, note);
                drawAtelierHeader(svg, { title, width, badgeText: phase, badgeTone: done ? "emerald" : "brass" });
                drawPill(svg, 118, 33, 198, 28, caption, { ...TONES.indigo, fontSize: 14 });
                drawCard(svg, 14, 66, width - 28, top - 60);
                for (const { label, cells, colors, cols, y } of bands) {
                    drawPill(svg, (left + 18) / 2, y, left - 26, 28, label, { ...TONES.indigo, fontSize: 13 });
                    const pitch = space / cols;
                    cells.forEach((v, i) => {
                        const tone = typeof colors === "string" ? colors : colors[i];
                        drawPill(svg, left + (i % cols + 0.5) * pitch, y + 40 * Math.floor(i / cols),
                            pitch - 4, 32, String(v), { ...(TONES[tone] ?? TONES.neutral), fontFamily: FONT_MONO,
                                fontSize: Math.min(15, (pitch - 12) / (0.62 * String(v).length || 1)) });
                    });
                }
                drawPill(svg, width / 2, top + 40, width - 28, 40, note, {
                    ...(done ? TONES.emerald : TONES.teal), fontSize: Math.min(width === 420 ? 14 : 17, (width - 56) / (note.length * 0.62))
                });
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

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

function trace({ date }) {
    const show = playback("Date fields");
    const size = date.length === 13 ? 2 : 1;
    const day = date.slice(0, size), month = date.slice(size + 3, size + 6), year = date.slice(size + 7);
    if (!/^\d{1,2}(st|nd|rd|th) [A-Z][a-z]{2} \d{4}$/.test(date) || !months.includes(month))
        throw Error("Use a date such as 6th Jun 1933.");
    const parts = [year, "MM", "DD"];
    const build = () => [["Source", [day, date.slice(size, size + 2), month, year], ["teal", "neutral", "brass", "indigo"]],
        ["ISO date", parts, ["indigo", "brass", "teal"]]];
    show("SLICE", date.length + " characters place the year at index " + (size + 7), build);
    parts[1] = String(months.indexOf(month) + 1).padStart(2, "0");
    show("LOOKUP", month + " maps to " + parts[1], build);
    parts[2] = day.padStart(2, "0");
    show("DAY", size === 1 ? "Prefix the day with zero." : "Keep both day digits.", build);
    return show("COMPLETE", parts.join("-"), build, parts.join("-"));
}

export default {
    id: 1507, title, stageOnly: true,
    subtitle: "Use the input length to locate each field, then pad the day and translate the month.",
    fields: [
        {"key":"date","type":"text","label":"Ordinal date","placeholder":"20th Oct 2052"}
    ],
    presets: [
        {"name":"Two digits","input":{"date":"20th Oct 2052"}},
        {"name":"Pad day","input":{"date":"6th Jun 1933"}},
        {"name":"December","input":{"date":"31st Dec 2100"}}
    ],
    randomInput() {
        const d = 1 + roll(28);
        const suffix = d >= 11 && d <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[d % 10] || "th");
        return { date: d + suffix + " " + months[roll(12)] + " " + (1900 + roll(201)) };
    },
    code: `class Solution {
public:
    string reformatDate(string date) {
        string res;
        if(date.length()==13)
            res=date.substr(9,4)+'-'+ret(date.substr(5,3))+'-'+date.substr(0,2);
        else
            res=date.substr(8,4)+'-'+ret(date.substr(4,3))+'-'+'0'+date.substr(0,1);
        return res;
    }
    string ret(string s){
        if(s=="Jan")    return "01";
        else if(s=="Feb")   return "02";
        else if(s=="Mar")   return "03";
        else if(s=="Apr")   return "04";
        else if(s=="May")   return "05";
        else if(s=="Jun")   return "06";
        else if(s=="Jul")   return "07";
        else if(s=="Aug")   return "08";
        else if(s=="Sep")   return "09";
        else if(s=="Oct")   return "10";
        else if(s=="Nov")   return "11";
        else        return "12";
    }
};`.split("\n"),
    trace
};
