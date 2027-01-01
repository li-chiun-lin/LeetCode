import {
    createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment,
    TONES, FONT_MONO
} from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, state, result) {
        const done = result !== undefined;
        if (!done && steps.length >= 180) {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(state);
        const step = {title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const svg = createAtelierCanvas(width, 440, note);
                drawAtelierHeader(svg, {width, title: "682. Baseball Game", badgeText: title,
                    badgeTone: done ? "emerald" : "brass"});
                const pill = (x, y, w, value, tone = "neutral", h = 34, size = 16) =>
                    drawPill(svg, x, y, w, h, String(value), {...TONES[tone], fontFamily: FONT_MONO, fontSize: size});
                const bottom = paint(snapshot, width, pill, svg);
                const lines = note.match(mobile ? /.{1,36}(?:\s|$)|\S+/g : /.{1,84}(?:\s|$)|\S+/g) || [];
                lines.forEach((line, i) => pill(width/2, bottom + 24 + i*36, width-36,
                    line.trim(), done ? "emerald" : "teal", 32, 15));
                svg.setAttribute("viewBox", "0 0 " + width + " " + (bottom + 26 + lines.length*36));
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]};
        if (done) {
            Object.assign(step, {result, computationComplete: true});
            if (truncated) step.playbackTruncated = true;
        }
        steps.push(step);
        return steps;
    }
    return show;
}

function paint({ops, i, stack, depth, sum}, w, pill, svg) {
    const start = Math.max(0, Math.min(i-3, ops.length-7));
    const pitch = Math.min(95, (w-30)/7);
    ops.slice(start,start+7).forEach((op,j) => pill(w/2+(j-3)*pitch, 91, pitch-4, op,
        start+j === i ? "brass" : start+j < i ? "teal" : "neutral"));
    const x = w*0.29;
    stack.forEach((v,j) => pill(x, 365-j*39, 144, v, j === stack.length-1 ? "brass" : "indigo"));
    if (stack.length) {
        const y = 404-stack.length*39;
        drawArrowSegment(svg, [x+108,y], [x+76,y], TONES.brass.border);
    }
    pill(x, 406, 164, "Depth " + depth, "neutral");
    pill(w*0.75, 235, 155, "Running sum", "teal");
    pill(w*0.75, 282, 155, sum, "emerald", 42, 20);
    return 440;
}

export default {
    id: 682,
    title: "682. Baseball Game",
    subtitle: "Apply each operation to the score stack, then pop and sum.",
    stageOnly: true,
    fields: [
        {"key":"operations","label":"operations","type":"text","placeholder":"5,2,C,D,+"}
    ],
    presets: [
        {"name":"Undo and double","input":{"operations":"5,2,C,D,+"}},
        {"name":"Negative scores","input":{"operations":"5,-2,4,C,D,9,+,+"}},
        {"name":"Clear stack","input":{"operations":"1,C"}}
    ],
    randomInput() {
        const ops = [];
        let depth = 0;
        for (let i = 0; i < 9; i++) {
            const op = [String(roll(21)-10), "D", "C", "+"][roll(depth > 1 ? 4 : depth ? 3 : 1)];
            ops.push(op);
            depth += op === "C" ? -1 : 1;
        }
        return {operations: ops.join(",")};
    },
    code: `class Solution {
public:
    int calPoints(vector<string>& ops) {
        stack<int> sta;
\x20\x20\x20\x20\x20\x20\x20\x20
        for(int i = 0; i < ops.size(); ++i)
        {
            if (ops[i][0] == '+')
            {
                int a = sta.top();
                sta.pop();          // pop a
                int b = sta.top();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                sta.push(a);        // push a back
                sta.push(a + b);
            }
            else if (ops[i][0] == 'D')
                sta.push(sta.top() * 2);
            else if (ops[i][0] == 'C')
                sta.pop();
            else
                sta.push(stoi(ops[i]));
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        int sum = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        while (sta.size())
        {
            sum += sta.top();
            sta.pop();
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return sum;
    }
};`.split("\n"),
    trace({operations}) {
        const ops = operations.trim() ? operations.split(",").map(x => x.trim()) : [];
        const stack = [], show = playback();
        let sum = 0, i = 0;
        const frame = (title, note, result) => show(title, note,
            {ops, i, stack: stack.slice(-6), depth: stack.length, sum}, result);
        for (const op of ops) {
            check(stack.length >= (op === "+" ? 2 : ["C","D"].includes(op) ? 1 : 0),
                "Too few scores for " + op);
            if (op === "+") {
                const a = stack.pop(), b = stack.at(-1);
                frame("PEEK", "Lift " + a + " to read " + b + " underneath.");
                stack.push(a, a+b);
                frame("ADD", "Restore " + a + " and push " + (a+b) + ".");
            } else if (op === "C") {
                const old = stack.pop();
                frame("CANCEL", "Discard " + old + ".");
            } else {
                check(op === "D" || /^-?\d+$/.test(op), "Enter scores, C, D or +.");
                stack.push(op === "D" ? stack.at(-1)*2 : Number(op));
                frame(op === "D" ? "DOUBLE" : "PUSH", "Record " + stack.at(-1) + ".");
            }
            i++;
        }
        while (stack.length) {
            const v = stack.pop();
            sum += v;
            frame("SUM", "Pop " + v + " into the running sum.");
        }
        return frame("COMPLETE", "Final score = " + sum, sum);
    }
};
