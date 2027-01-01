import { createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, svgEl, TONES, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, snapshot, complete = false) {
        if (!complete && steps.length >= 180) {
            truncated = true;
            return;
        }
        const state = snapshot();
        steps.push({title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                host.appendChild(renderSvg(state, title, note, mobile));
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }
    function finish(result, note, snapshot) {
        show("COMPLETE", note, snapshot, true);
        Object.assign(steps.at(-1), {result, computationComplete: true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function renderSvg({stack, ret, spans, t1, id}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 409, note);
    drawAtelierHeader(svg, {width: w, title: "636. Exclusive Time of Functions", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "CPU ownership", "indigo", 14);
    function row(y, label, values, focus = -1, first = -1, last = first) {
        const left = mobile ? 104 : 166;
        pill(left / 2 + 5, y, left - 16, label, "indigo", mobile ? 13 : 16);
        const count = Math.min(values.length, mobile ? 4 : 8);
        const start = Math.max(0, Math.min(values.length - count, focus - Math.floor(count / 2)));
        const pitch = (w - left - 14) / Math.max(count, 1);
        values.slice(start, start + count).forEach((v, j) => {
            const i = start + j, x = left + (j + .5) * pitch;
            pill(x, y, pitch - 4, v, i === focus ? "brass" : i >= first && i <= last ? "teal" : "neutral");
            if (i === focus) drawArrowSegment(svg, [x, y - 31], [x, y - 19], TONES.brass.border);
        });
    }
    pill(mid, 91, w - 60, "CPU intervals · next tick " + t1, "indigo");
    const start = spans[0]?.[0] ?? 0;
    const x = t => 22 + (w - 44) * (t - start) / Math.max(1, t1 - start);
    spans.forEach(([a, b, f]) => {
        const width = x(b) - x(a);
        if (width >= 32) pill(x(a) + width/2, 146, width - 2, "f" + f, f % 2 ? "brass" : "teal");
        else svg.appendChild(svgEl("rect", {x:x(a), y:132, width, height:28, fill:TONES.teal.border}));
    });
    row(210, "Stack", stack.length ? stack : ["empty"], stack.length - 1);
    row(268, "Function", ret.map((_, i) => "f" + i), id);
    row(326, "Ticks", ret, id);
    pill(mid, 373, w - 36, note, "emerald", 16);
    return svg;
}

export default {
    id: 636,
    title: "636. Exclusive Time of Functions",
    subtitle: "Charge the running stack top before a push. An end timestamp includes its final tick.",
    stageOnly: true,
    fields: [
        {"key":"n","type":"number","label":"Function count","placeholder":"2"},
        {"key":"logs","type":"text","label":"Call events","placeholder":"0:start:0, 1:start:2, 1:end:5, 0:end:6"}
    ],
    presets: [
        {"name":"Nested calls","input":{"n":2,"logs":"0:start:0, 1:start:2, 1:end:5, 0:end:6"}},
        {"name":"Recursion","input":{"n":1,"logs":"0:start:0,0:start:2,0:end:3,0:end:6"}},
        {"name":"Idle gap","input":{"n":2,"logs":"1:start:2,1:end:2,0:start:6,0:end:8"}}
    ],
    randomInput() {
        const n = 1 + roll(4), a = roll(n), b = roll(n), t = 2 + roll(5);
        return {n, logs: [a+":start:0", b+":start:1", b+":end:"+t, a+":end:"+(t+1+roll(4))].join(", ")};
    },
    code: `class Solution {
public:
    vector<int> exclusiveTime(int n, vector<string>& logs) {
        vector<int> ret(n);
        stack<int> sta;
        int t1 = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& l : logs)
        {
            stringstream ss(l);
            string tok = "";
            char d = ':';
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            getline(ss, tok, d);
            int id = stoi(tok);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            getline(ss, tok, d);
            string type = tok;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            getline(ss, tok, d);
            int t2 = stoi(tok);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            // start a call
            if (type == "start")
            {
                // if there are any running call,\x20
                // we conclude the time frame till now.
                if (sta.size())
                    ret[sta.top()] += t2 - t1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                // start a new call and set the timestamp
                sta.push(id);
                t1 = t2;
            }
            // end a call
            else
            {
                // conclude the curret running call
                ret[sta.top()] += t2 - t1 + 1;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                // restore the previous call, if there are any,
                // and set the timestampe.
                // mind that the current time slot has already been used by the ended call,
                // so we have to set the timestamp + 1.
                sta.pop();
                t1 = t2 + 1;
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace({n, logs}) {
        const {show, finish} = playback();
        const stack = [], spans = [], ret = Array(n).fill(0);
        let t1 = 0, id = -1;
        const snap = () => ({stack: stack.slice(), ret: ret.slice(), spans: spans.slice(-10), t1, id});
        show("READY", "No function owns the CPU yet.", snap);
        for (const log of logs.split(",").map(x => x.trim()).filter(Boolean)) {
            const [key, type, time] = log.split(":");
            id = Number(key);
            const end = type === "end", next = Number(time) + Number(end);
            const running = stack.at(-1);
            if (!(id >= 0 && id < n) || (end && running !== id) || next < t1)
                throw Error("Check call order and function IDs.");
            const ticks = next - t1;
            if (stack.length) {
                ret[running] += ticks;
                if (ticks) spans.push([t1, next, running]);
            }
            if (end) stack.pop();
            else stack.push(id);
            t1 = next;
            show(end ? "POP" : "PUSH", log + (running == null ? "" : " · f" + running + " gains " + ticks), snap);
        }
        if (stack.length) throw Error("Close all calls.");
        return finish(ret, "All calls closed · totals by function ID.", snap);
    }
};
