import { createAtelierCanvas, drawAtelierHeader, drawPill, svgEl, TONES, FONT_MONO } from "../site/atelier_svg.js";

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

function renderSvg({k, dq}, phase, note, mobile) {
    const w = mobile ? 420 : 920, mid = w / 2;
    const svg = createAtelierCanvas(w, 496, note);
    drawAtelierHeader(svg, {width: w, title: "641. Design Circular Deque", badgeText: phase,
        badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});
    function pill(x, y, width, value, tone = "neutral", size = 16) {
        drawPill(svg, x, y, width, 34, String(value), {...TONES[tone], fontSize: size, fontFamily: FONT_MONO});
    }
    pill(123, 33, 214, "Bounded deque", "indigo", 14);
    const slots = Math.min(k, 12);
    svg.appendChild(svgEl("circle", {cx:mid, cy:219, r:128, fill:"none", stroke:TONES.neutral.border, "stroke-width":3}));
    for (let i = 0; i < slots; ++i) {
        const angle = 2*Math.PI*i/slots;
        const index = k > slots && i === slots-1 ? Math.max(i, dq.length-1) : i;
        const v = k > slots && i === slots-2 ? "…" : dq[index] ?? "·";
        pill(mid + 128*Math.sin(angle), 219 - 128*Math.cos(angle), 59, v,
            index === 0 && dq.length ? "brass" : index === dq.length-1 ? "teal" : "neutral");
    }
    pill(mid, 195, 156, dq.length + " / " + k, "indigo");
    pill(mid, 242, 156, "↻ clockwise");
    pill(mid/2+10, 399, mid-34, "Front " + (dq[0] ?? "—"), "brass");
    pill(1.5*mid-10, 399, mid-34, "Rear " + (dq.at(-1) ?? "—"), "teal");
    pill(mid, 460, w - 36, note, "emerald", 16);
    return svg;
}

export default {
    id: 641,
    title: "641. Design Circular Deque",
    subtitle: "Read the deque clockwise from front to rear. Reject inserts at capacity and deletions when empty.",
    stageOnly: true,
    fields: [
        {"key":"k","type":"number","label":"Capacity","placeholder":"3"},
        {"key":"ops","type":"text","label":"Operations separated by semicolons","placeholder":"insertLast(1); insertLast(2); insertFront(3); insertFront(4); getRear(); isFull(); deleteLast(); insertFront(4); getFront()"}
    ],
    presets: [
        {"name":"At capacity","input":{"k":3,"ops":"insertLast(1); insertLast(2); insertFront(3); insertFront(4); getRear(); isFull(); deleteLast(); insertFront(4); getFront()"}},
        {"name":"One slot","input":{"k":1,"ops":"isEmpty(); insertFront(9); isFull(); getRear(); deleteFront(); getFront()"}},
        {"name":"Underflow","input":{"k":4,"ops":"deleteLast(); getRear(); insertLast(0); getFront(); deleteFront(); isEmpty()"}}
    ],
    randomInput() {
        const names = ["insertLast","insertFront","deleteLast","deleteFront","getFront","getRear","isFull","isEmpty"];
        return {k: 1 + roll(5), ops: Array.from({length: 10}, (_, i) => {
            const name = names[roll(i < 2 ? 2 : names.length)];
            return name + "(" + (name.startsWith("insert") ? roll(100) : "") + ")";
        }).join("; ")};
    },
    code: `class MyCircularDeque {
    deque<int> dq;
    int size;
public:
    MyCircularDeque(int k) {
        size = k;
    }
\x20\x20\x20\x20
    bool insertFront(int value) {
        if (dq.size() == size)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        dq.push_front(value);
        return true;
    }
\x20\x20\x20\x20
    bool insertLast(int value) {
        if (dq.size() == size)
            return false;
\x20\x20\x20\x20\x20\x20\x20\x20
        dq.push_back(value);
        return true;
    }
\x20\x20\x20\x20
    bool deleteFront() {
        if(dq.size())
        {
            dq.pop_front();
            return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
\x20\x20\x20\x20
    bool deleteLast() {
        if(dq.size())
        {
            dq.pop_back();
            return true;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return false;
    }
\x20\x20\x20\x20
    int getFront() {
        if (dq.size())
            return dq.front();
\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
\x20\x20\x20\x20
    int getRear() {
        if (dq.size())
            return dq.back();
\x20\x20\x20\x20\x20\x20\x20\x20
        return -1;
    }
\x20\x20\x20\x20
    bool isEmpty() {
        return dq.empty();
    }
\x20\x20\x20\x20
    bool isFull() {
        return dq.size() == size;
    }
};`.split("\n"),
    trace({k, ops}) {
        const {show, finish} = playback();
        if (!Number.isInteger(k) || k < 1) throw Error("Capacity must be positive.");
        const dq = [], result = [];
        let op = "", value;
        const snap = () => ({k, dq: dq.slice()});
        show("EMPTY", "Start with " + k + " free slots.", snap);
        for (op of ops.split(";").map(s => s.trim()).filter(Boolean)) {
            const match = /^(\w+)\(\s*(-?\d+)?\s*\)$/.exec(op);
            if (!match) throw Error("Use method(value) or method().");
            const [, name, arg] = match;
            switch (name) {
                case "insertFront":
                case "insertLast":
                    if (arg == null) throw Error("Supply an integer.");
                    value = dq.length !== k;
                    if (value && name === "insertFront") dq.unshift(Number(arg));
                    else if (value) dq.push(Number(arg));
                    break;
                case "deleteFront":
                case "deleteLast":
                    value = dq.length > 0;
                    if (value && name === "deleteFront") dq.shift();
                    else if (value) dq.pop();
                    break;
                case "getFront": value = dq[0] ?? -1; break;
                case "getRear": value = dq.at(-1) ?? -1; break;
                case "isEmpty": value = !dq.length; break;
                case "isFull": value = dq.length === k; break;
                default: throw Error("Unknown deque operation.");
            }
            result.push(value);
            show("CALL", op + " → " + value, snap);
        }
        return finish(result, result.length + " operations · " + dq.length + " stored", snap);
    }
};
