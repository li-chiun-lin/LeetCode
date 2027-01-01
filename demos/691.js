import {
    createAtelierCanvas, drawAtelierHeader, drawPill,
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
                drawAtelierHeader(svg, {width, title: "691. Stickers to Spell Word", badgeText: title,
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

function paint({target,remaining,sticker,cache}, w, pill) {
    const needed = counts(remaining);
    const columns = w === 420 ? 8 : 15;
    const pitch = Math.min(54,(w-30)/columns);
    pill(w/2,88,324,"Target · 1 means covered","indigo");
    for (let i = 0; i < target.length; i++) {
        const x = w/2 + (i%columns-(Math.min(columns,target.length)-1)/2)*pitch;
        const y = 135+83*Math.floor(i/columns);
        const missing = needed[target.charCodeAt(i)-97]-- > 0;
        pill(x,y,pitch-4,target[i],missing ? "neutral" : "teal");
        pill(x,y+32,pitch-4,missing ? 0 : 1,missing ? "neutral" : "emerald",22,13);
    }
    const y = 143+83*Math.ceil(target.length/columns);
    pill(w/2,y,w-50,"Sticker   " + (sticker || "–"),"brass");
    pill(w/2,y+48,w-50,"Remaining   " + (remaining || "∅"),"indigo");
    pill(w/2,y+96,w-50,"Memoized states   " + cache,"teal");
    return y+130;
}

function counts(word) {
    const freq = Array(26).fill(0);
    for (const c of word) freq[c.charCodeAt(0)-97]++;
    return freq;
}

export default {
    id: 691,
    title: "691. Stickers to Spell Word",
    subtitle: "Subtract sticker counts and memoize the remaining letters.",
    stageOnly: true,
    fields: [
        {"key":"stickers","label":"stickers","type":"text","placeholder":"with,example,science"},
        {"key":"target","label":"target","type":"text","placeholder":"thehat"}
    ],
    presets: [
        {"name":"Reuse a sticker","input":{"stickers":"with,example,science","target":"thehat"}},
        {"name":"Missing letter","input":{"stickers":"notice,possible","target":"basicbasic"}},
        {"name":"Repeated letters","input":{"stickers":"aa,ab,bc","target":"aaaabc"}},
        {"name":"Single sticker","input":{"stickers":"abc,xyz","target":"cab"}}
    ],
    randomInput() {
        const word = n => Array.from({length:n}, () => "abcd"[roll(4)]).join("");
        return {stickers:[word(3),word(4),word(3)].join(","),target:word(4+roll(5))};
    },
    code: `class Solution {
    int dfs(vector<vector<int>>& mp, string t, unordered_map<string, int>& dp)
    {
        if (t.empty())
            return 0;

        if (dp.count(t))
            return dp[t];

        int ret = 1e9;
        int n = mp.size();
        vector<int> tt(26);

        for (char c : t)
            ++ tt[c - 'a'];

        for (int i = 0; i < n; ++i)
        {
            if (mp[i][t[0] - 'a'] == 0)
                continue;

            string s = "";

            for (int j = 0; j < 26; ++j)
                if (tt[j] - mp[i][j] > 0)
                    s += string(tt[j] - mp[i][j], 'a' + j);

            int r = dfs(mp, s, dp);

            if (r != -1)
                ret = min(ret, r + 1);
        }

        return dp[t] = ret == 1e9 ? -1 : ret;
    }

public:
    int minStickers(vector<string>& stickers, string target) {
        int n = stickers.size();
        vector<vector<int>> mp(n, vector<int>(26));
        unordered_map<string, int> dp;

        for (int i = 0; i < n; ++i)
            for (char c : stickers[i])
                ++ mp[i][c - 'a'];

        dp[""] = 0;

        return dfs(mp, target, dp);
    }
};`.split("\n"),
    trace({stickers,target}) {
        const words = stickers.trim() ? stickers.split(",").map(s => s.trim()) : [];
        check(words.every(s => /^[a-z]+$/.test(s)) && /^[a-z]{0,15}$/.test(target),
            "Use lowercase words and at most 15 target letters.");
        const mp = words.map(counts), dp = new Map([["",0]]), show = playback();
        const state = (remaining,sticker) => ({target,remaining,sticker,cache:dp.size});
        function dfs(t) {
            if (!t) return 0;
            if (dp.has(t)) {
                show("REUSE","Cached minimum = " + dp.get(t),state(t));
                return dp.get(t);
            }
            const tt = counts(t);
            let ret = 1e9;
            for (let i = 0; i < mp.length; i++) {
                if (!mp[i][t.charCodeAt(0)-97]) continue;
                let s = "";
                for (let j = 0; j < 26; j++) {
                    const diff = tt[j]-mp[i][j];
                    if (diff > 0) s += String.fromCharCode(97+j).repeat(diff);
                }
                show("SUBTRACT","Cover " + t[0] + " and subtract all matching letters.",state(s,words[i]));
                const r = dfs(s);
                if (r !== -1) ret = Math.min(ret,r+1);
            }
            dp.set(t,ret === 1e9 ? -1 : ret);
            show("MEMO","Save the minimum for " + t + " = " + dp.get(t),state(t));
            return dp.get(t);
        }
        show("START","Only try stickers containing the first needed letter.",state(target));
        const result = dfs(target);
        return show("COMPLETE",result < 0 ? "The target cannot be covered." : "Minimum stickers = " + result,
            state(result < 0 ? target : ""),result);
    }
};
