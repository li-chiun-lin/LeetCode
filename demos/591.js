import { createAtelierCanvas, drawAtelierHeader, drawCard, drawPill, svgEl, TONES, PALETTE, FONT_MONO } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random() * n);

function playback() {
    const steps = [];
    let truncated = false;
    function show(title, note, paint, complete = false) {
        if (!complete && steps.length >= 100) {
            truncated = true;
            return;
        }
        steps.push({ title, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920, mid = width / 2;
                const svg = createAtelierCanvas(width, 450, note);
                drawAtelierHeader(svg, { width, title: mobile ? "591 · Tags" : "591. Tag Validator",
                    badgeText: title, badgeTone: complete ? "emerald" : "brass" });
                drawCard(svg, 16, 72, width - 32, 302);
                const pill = (x, y, w, value, tone = "neutral", h = 32) =>
                    drawPill(svg, x, y, w, h, value, { ...TONES[tone], fontFamily: FONT_MONO, fontSize: 16 });
                const shape = (tag, attrs) => svg.appendChild(svgEl(tag, attrs));
                paint({ svg, mobile, width, mid, pill, shape });
                pill(mid, 410, width - 32, note, complete ? "emerald" : "teal", 44);
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }] });
    }
    function finish(result, note, paint) {
        show("COMPLETE", note, paint, true);
        Object.assign(steps.at(-1), { result, computationComplete: true });
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return { show, finish, get full() { return steps.length >= 100; } };
}

export default {
    id: 591,
    title: "591. Tag Validator",
    subtitle: "Follow the recursive parser and match each closing name to its opening tag.",
    stageOnly: true,
    fields: [
        {"key":"code","type":"text","label":"Source","placeholder":"<DIV>hi<![CDATA[<bad>]]><B></B></DIV>"}
    ],
    presets: [
        {"name":"Opaque content","input":{"code":"<DIV>hi<![CDATA[<bad>]]><B></B></DIV>"}},
        {"name":"Crossed tags","input":{"code":"<A><B></A></B>"}},
        {"name":"Second root","input":{"code":"<A></A><B></B>"}},
        {"name":"Long name","input":{"code":"<ABCDEFGHIJ></ABCDEFGHIJ>"}}
    ],
    randomInput() {
        const name = ["DIV", "A", "BOX"][roll(3)];
        return { code: "<" + name + "><B>DATA</B>" + (roll(2) ? "<![CDATA[<>]]>" : "") +
            "</" + (roll(4) ? name : "X") + ">" };
    },
    code: `class Solution {
    int tag_len(string& s, int&i)
    {
        if (s[i] != '<')
            return 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        int j = s.find('>', i);

        if (j == string::npos)
            return 0;

        int len = j - i - 1;

        if (len < 1 || 9 < len)
            return 0;

        for (int k = i + 1; k < j; ++ k)
            if (s[k] <'A' || 'Z' < s[k])
                return 0;

        ++ i;
        return len;
    }

    bool text(string& s, int& i)
    {
        int j = i;

        while (i < s.size() && s[i] != '<')
            ++ i;

        return i != j;
    }

    bool cdata(string& s, int& i)
    {
        if (s.find("<![CDATA[", i) != i)
            return false;

        int j = s.find("]]>", i);

        if (j == string::npos)
            return false;

        i = j + 3;
        return true;
    }

    bool tag(string& s, int& i)
    {
        int j = i;
        int jj = i;
        int t_len = tag_len(s, j);

        if (t_len == 0)
            return false;

        while (j < s.size())
            if (! text(s, j) && ! cdata(s, j) && ! tag(s, j))
                break;

        int k = j + t_len + 2;

        if (k >= s.size())
            return false;

        if (s[j] != '<' || s[j + 1] != '/')
            return false;

        if (s[k] != '>')
            return false;

        for (int l = 0; l < t_len; ++l)
            if (s[jj + 1 + l] != s[j + 2 + l])
                return false;

        i = k + 1;
        return true;
    }
public:
    bool isValid(string code) {
        int i = 0;
        return tag(code, i) && i == code.size();
    }
};`.split("\n"),
    trace(input) {
        const player = playback();
        const s = input.code, stack = [];
        function scene(i) {
            const names = stack.slice(-4).reverse(), depth = stack.length;
            return ({ mid, width, pill }) => {
                const left = Math.max(0, i - 10);
                pill(mid, 108, width - 62, s.slice(left, i) + "▸" + (s.slice(i, i + 20) || "EOF"), "brass");
                pill(mid, 157, 256, "cursor " + i + " / " + s.length, "indigo");
                names.forEach((name, k) => pill(mid, 342 - 41 * k, 235,
                    "#" + (depth - k) + "   <" + name + ">", k ? "neutral" : "teal"));
                if (!depth) pill(mid, 268, 228, "Empty call stack");
            };
        }
        // Failed child calls leave the caller's cursor unchanged.
        function tag(start) {
            if (s[start] !== "<") return -1;
            const end = s.indexOf(">", start);
            const name = s.slice(start + 1, end);
            if (end < 0 || !/^[A-Z]{1,9}$/.test(name)) return -1;
            let j = start + 1;
            stack.push(name);
            player.show("OPEN", "Read <" + name + ">. Advance past the first <.", scene(j));
            while (j < s.length) {
                if (s[j] !== "<") {
                    while (j < s.length && s[j] !== "<") j++;
                    player.show("TEXT", "Scan up to the next < or end of input.", scene(j));
                } else if (s.startsWith("<![CDATA[", j) && s.indexOf("]]>", j) >= 0) {
                    j = s.indexOf("]]>", j) + 3;
                    player.show("CDATA", "Skip the entire CDATA section.", scene(j));
                } else {
                    const next = tag(j);
                    if (next < 0) break;
                    j = next;
                }
            }
            const k = j + name.length + 2;
            const ok = k < s.length && s.startsWith("</", j) && s[k] === ">" &&
                s.slice(j + 2, k) === name;
            player.show(ok ? "CLOSE" : "MISMATCH", "Expect </" + name + "> at position " + j + ".", scene(j));
            stack.pop();
            return ok ? k + 1 : -1;
        }
        player.show("START", "Parse exactly one outer tag.", scene(0));
        const i = tag(0), valid = i === s.length;
        return player.finish(valid, valid ? "True · the root consumed all input." :
            i < 0 ? "False · the root could not be parsed." : "False · extra content follows the root.", scene(Math.max(0, i)));
    }
};
