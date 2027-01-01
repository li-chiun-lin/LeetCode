import { TONES, FONT_MONO, createAtelierCanvas, drawAtelierHeader, drawPill, svgEl } from "../site/atelier_svg.js";

const roll = n => Math.floor(Math.random()*n);

function playback(title) {
    const steps = [];
    let truncated = false;

    function show(phase, note, state) {
        if (steps.length >= 100 && phase !== "COMPLETE") {
            truncated = true;
            return;
        }
        const snapshot = structuredClone(state());
        steps.push({title: phase, note, views: [{
            type: "custom", frameless: true,
            render(host) {
                const mobile = globalThis.matchMedia?.("(max-width: 640px)").matches;
                const width = mobile ? 420 : 920;
                const body = svgEl("g");
                let y = 70;
                function pill(x, cy, w, value, tone = "neutral", h = 34) {
                    const limit = Math.max(2, Math.floor((w - 14) / 5.2));
                    const s = String(value);
                    const label = s.length > limit ? s.slice(0, limit - 1) + "…" : s;
                    drawPill(body, x, cy, w, h, label, {...TONES[tone], fontSize: 16, fontFamily: FONT_MONO});
                }
                function line(x1, y1, x2, y2, tone = "neutral") {
                    body.appendChild(svgEl("line", {x1,y1,x2,y2,stroke:TONES[tone].border,"stroke-width":2}));
                }
                function row(label, values, color = () => "neutral") {
                    pill(width/2, y+14, Math.min(width-40, 290), label, "indigo", 28);
                    y += 38;
                    const cells = values.length ? values : ["∅"];
                    const cols = Math.max(1, Math.floor((width-32) / Math.min(180, Math.max(42, ...cells.map(v => 22 + String(v).length*10)))));
                    cells.forEach((v,i) => {
                        const count = Math.min(cols, cells.length - i + i%cols);
                        const pitch = Math.min(300, (width-32)/count);
                        pill(width/2 + (i%cols - (count-1)/2)*pitch, y+18+42*Math.floor(i/cols), pitch-5, v, color(i));
                    });
                    y += 42*Math.ceil(cells.length/cols)+10;
                }
                plot(snapshot, {width, mobile, row, pill, line, advance(d) { y += d; }, get top() { return y; }});
                const done = phase === "COMPLETE";
                const svg = createAtelierCanvas(width, y+70, note);
                drawAtelierHeader(svg, {title, width, badgeText:phase, badgeTone:done?"emerald":"brass"});
                svg.appendChild(body);
                drawPill(svg, width/2, y+26, width-32, 44, note, {...(done?TONES.emerald:TONES.teal),fontSize:16});
                host.appendChild(svg);
                if (mobile) queueMicrotask(() => {
                    if (host.parentElement) host.parentElement.style.minWidth = "0";
                });
            }
        }]});
    }

    function finish(result, note, state) {
        show("COMPLETE", note, state);
        Object.assign(steps.at(-1), {result, computationComplete:true});
        if (truncated) steps.at(-1).playbackTruncated = true;
        return steps;
    }
    return {show, finish};
}

function plot({s,i,j,cells,ret},{width,top,row,pill,advance,line}) {
    pill(width/2,top+14,264,"Endpoints · count "+ret,"indigo",28);
    const pitch=Math.min(60,(width-48)/(s.length+1)), x=k=>width/2+(k-s.length/2)*pitch;
    const y=top+178;
    [...s].forEach((c,k)=>pill(x(k+1),top+54,pitch-4,c,
        k===i||k===j?"brass":k>j&&k<i&&j>=0?"teal":"neutral"));
    if (j>=0) {
        line(x(j+1),y-92,x(i+1),y-92,"brass");
        pill((x(j+1)+x(i+1))/2,y-92,22,"•","brass",20);
    }
    pill(width/2,y-69,300,"End ↓   /   Start →","indigo",28);
    cells.forEach((r,a)=>{
        pill(x(a+1),y-34,pitch-4,s[a],"indigo",28);
        pill(x(0),y+35*a,pitch-4,s[a],"indigo",28);
        r.forEach((v,b)=>{
            if (b>a) return;
            const ready=a===b||a<i||(a===i&&b<=j);
            const tone=a===i&&b===j?"brass":a===i-1&&b===j+1&&j>=0&&s[i]===s[j]?"indigo":ready&&v?"teal":"neutral";
            pill(x(b+1),y+35*a,pitch-4,ready?v:"·",tone,30);
        });
    });
    advance(171+35*s.length);
}

const solve = ({s},{show,finish})=>{
    const n=s.length, dp=Array.from({length:n},()=>new Uint8Array(n).fill(1));
    let ret=n;
    const state = (i=n,j=-1) => () => {
        const start=Math.max(0,Math.min(i,n-1)-7);
        return {s:s.slice(start,start+8),i:i-start,j:j-start,ret,
            cells:dp.slice(start,start+8).map(r=>Array.from(r.slice(start,start+8)))};
    };
    show("SEED","Each single letter counts once.",state(0));
    for (let i=0; i<n; ++i) {
        for (let j=0; j<i; ++j) {
            dp[i][j]=s[i]===s[j] ? (j+1===i ? 1 : dp[i-1][j+1]) : 0;
            ret+=dp[i][j];
            show(dp[i][j]?"MATCH":"SKIP","dp["+i+"]["+j+"] = "+dp[i][j]+"   ·   Total "+ret,state(i,j));
        }
    }
    return finish(ret,"Palindromic occurrences · "+ret,state());
};

export default {
    id: 647,
    title: "647. Palindromic Substrings",
    subtitle: "Count single letters first. Match endpoints and reuse the inner palindrome cell.",
    stageOnly: true,
    fields: [
        {"key":"s","label":"Lowercase string","type":"text","placeholder":"ababa"}
    ],
    presets: [
        {"name":"Nested","input":{"s":"ababa"}},
        {"name":"Even","input":{"s":"abba"}},
        {"name":"Repeated","input":{"s":"aaa"}},
        {"name":"Single","input":{"s":"z"}}
    ],
    randomInput: ()=>({s:Array.from({length:4+roll(5)},()=>"abc"[roll(3)]).join("")}),
    code: `class Solution {
public:
    int countSubstrings(string s) {
        int n = s.size();
        vector<vector<int>> dp(n, vector<int>(n, 1));
        int ret = n;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < i; ++j)
            {
                if (j + 1 == i)
                    dp[i][j] = s[i] == s[j];
                else
                    dp[i][j] = s[i] == s[j] ? dp[i - 1][j + 1] : 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                ret += dp[i][j];
            }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("647. Palindromic Substrings"));
    }
};
