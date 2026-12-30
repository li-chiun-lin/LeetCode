import { PALETTE as P, TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader,
    drawCard, drawPill, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({ num, i, digits, k, phase, note, result }) {
    const complete = phase === "COMPLETE";
    const svg = createAtelierCanvas(920, 443, note);
    drawAtelierHeader(svg, { title: "402. Remove K Digits", badgeText: phase,
        badgeTone: complete ? "emerald" : phase === "POP" ? "crimson" : "brass" });
    const text = (x,y,t,color=P.text,size=15) => svg.appendChild(svgEl("text",
        { x,y,fill:color,"font-family":FONT_MONO,"font-size":size,"text-anchor":"middle" },t));
    drawCard(svg,28,72,864,132);
    const pitch = Math.min(55,800/num.length), left = 460 - pitch*(num.length-1)/2;
    [...num].forEach((d,j) => {
        const x = left+j*pitch;
        drawCard(svg,x-pitch/2+2,120,pitch-4,45,j===i?P.brass:P.border,1.5,
            j===i?P.brassBg:j<i?P.cardInner:P.card);
        text(x,149,d,j===i?P.brassBright:j<i?P.textMuted:P.text,20);
        text(x,186,j,P.textSubtle,11);
    });
    if (i<num.length) {
        text(left+i*pitch,93,"c",P.brassBright);
        drawArrowSegment(svg,[left+i*pitch,97],[left+i*pitch,117],P.brass);
    }
    drawCard(svg,28,220,660,126);
    text(155,248,"STACK   bottom to top",P.tealBright);
    const gap = Math.min(45,590/Math.max(1,digits.length));
    digits.forEach((d,j) => {
        const top = j===digits.length-1;
        drawCard(svg,51+j*gap,274,gap-3,44,top?P.brass:P.teal,1,top?P.brassBg:P.tealBg,6);
        text(50+(j+.5)*gap,302,d);
    });
    if (digits.length) {
        const x = 50+(digits.length-.5)*gap;
        drawArrowSegment(svg,[x,336],[x,320],P.brass);
    } else text(360,302,"empty",P.textMuted);
    drawCard(svg,704,220,188,126);
    text(798,256,"REMOVALS LEFT",P.textMuted);
    text(798,311,k,P.brassBright,36);
    drawPill(svg,460,394,860,46,complete?"Smallest number = "+result:note,
        { ...TONES[complete?"emerald":"neutral"],fontSize:15 });
    return svg;
}

export default {
    id: 402,
    title: "402. Remove K Digits \u2014 Increasing stack",
    subtitle: "Use a monotone stack to remove costly leading digits in $O(n)$ time and $O(n)$ space.",
    stageOnly: true,
    fields: [{ "key": "num", "label": "num", "type": "text", "placeholder": "1432219" },
        { "key": "k", "label": "k", "type": "number", "placeholder": "3" }],
    presets: [{ name: "Repeated pops", input: { num: "1432219", k: 3 } },
        { name: "Leading zeros", input: { num: "10200", k: 1 } },
        { name: "Remove all", input: { num: "10", k: 2 } },
        { name: "Keep every digit", input: { num: "3021", k: 0 } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { num: String(10000 + r(90000)), k: 1 + r(3) };
    },
    code: [
        "class Solution {",
        "public:",
        "    string removeKdigits(string num, int k) {",
        "        stack<char> digits;",
        "",
        "        for (char c : num)",
        "        {",
        "            // Replacing a larger prefix digit matters more than any later digit.",
        "            while (k && digits.size() && digits.top() > c)",
        "            {",
        "                digits.pop();",
        "                -- k;",
        "            }",
        "",
        "            digits.push(c);",
        "        }",
        "",
        "        while (k --)",
        "            digits.pop();",
        "",
        "        string result = \"\";",
        "",
        "        while (digits.size())",
        "        {",
        "            result += digits.top();",
        "            digits.pop();",
        "        }",
        "",
        "        while (!result.empty() && result.back() == '0')",
        "            result.pop_back();",
        "",
        "        reverse(result.begin(), result.end());",
        "",
        "        return result.size() ? result : \"0\";",
        "",
        "    }",
        "};"
    ],
    trace({ num, k }) {
        if (typeof num !== "string" || !/^(0|[1-9][0-9]{0,23})$/.test(num))
            throw Error("num needs 1 to 24 digits without leading zeros, except 0 itself.");
        if (!Number.isInteger(k) || k < 0 || k > num.length)
            throw Error("k must be a whole number from 0 to " + num.length + ".");
        const steps = [], digits = [];
        let i = 0;
        function frame(phase, note, result) {
            const snap = { phase, note, result, num, i, k, digits: [...digits] };
            steps.push({ title: phase, note, views: [{ type: "custom", frameless: true,
                render(host) { host.appendChild(renderSvg(snap)); } }] });
        }
        for (const c of num) {
            while (k && digits.length && digits.at(-1) > c) {
                const removed = digits.pop();
                k--;
                frame("POP", removed + " > " + c + " so discard " + removed + " before pushing " + c + ".");
            }
            digits.push(c);
            frame("PUSH", "Keep " + c + " at the top. Remaining deletions = " + k + ".");
            i++;
        }
        while (k > 0) {
            k--;
            frame("TRIM", "Digits are ordered. Discard the last digit " + digits.pop() + ".");
        }
        // Keep a snapshot of the selected subsequence while the C++ stack drains.
        const kept = [...digits];
        let result = "";
        while (digits.length) result += digits.pop();
        while (result.endsWith("0")) result = result.slice(0,-1);
        result = [...result].reverse().join("") || "0";
        digits.push(...kept);
        frame("COMPLETE", "Remove leading zeros. Return " + result + ".", result);
        steps.at(-1).result=result;
        steps.at(-1).computationComplete=true;
        return steps;
    }
};
