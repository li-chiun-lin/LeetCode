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
                plot(snapshot, {width, mobile, row, pill, advance(d) { y += d; }, get top() { return y; }});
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

function plot({nums,pos,key,hist,ret},{row}) {
    const first = Math.max(0,(pos??0)-6);
    const start = Math.max(0,(key??1)-6);
    row("Input",nums.slice(first,first+12),i=>i+first===pos?"brass":"neutral");
    row("Value → frequency",hist.slice(start,start+12).map((x,i)=>start+i+1+" → "+x),i=>start+i+1===key?"brass":ret.includes(start+i+1)?"teal":"neutral");
    row("Duplicate   /   Missing",ret.map(x=>x||"?"),i=>ret[i]?"emerald":"neutral");
}

const solve = ({nums}, {show,finish})=>{
    const hist = Array(nums.length+1).fill(0), ret = [0,0];
    const state = (pos,key) => () => ({nums,pos,key,hist:hist.slice(1),ret});
    nums.forEach((n,i)=>{
        ++hist[n];
        show("COUNT", "Value "+n+" now occurs "+hist[n]+" time(s).", state(i,n));
    });
    for (let i=1; i<hist.length; ++i) {
        if (hist[i]===2) ret[0]=i;
        else if (!hist[i]) ret[1]=i;
        show("SCAN", "hist["+i+"] = "+hist[i], state(-1,i));
    }
    return finish(ret,"Duplicate "+ret[0]+" · Missing "+ret[1],state());
};

export default {
    id: 645,
    title: "645. Set Mismatch",
    subtitle: "Count each value, then scan for counts of two and zero.",
    stageOnly: true,
    fields: [
        {"key":"nums","label":"Values from 1 to n","type":"array","placeholder":"1,2,2,4"}
    ],
    presets: [
        {"name":"Classic","input":{"nums":[1,2,2,4]}},
        {"name":"Boundary","input":{"nums":[5,3,4,2,5]}},
        {"name":"Minimum","input":{"nums":[1,1]}}
    ],
    randomInput: ()=>{
        const n = 3+roll(7), nums = Array.from({length:n},(_,i)=>i+1);
        const i = roll(n);
        nums[i] = nums[(i+1+roll(n-1))%n];
        return {nums};
    },
    code: `class Solution {
public:
    vector<int> findErrorNums(vector<int>& nums) {
        vector<int> hist(nums.size() + 1);
        vector<int> ret(2);
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int n : nums)
            ++ hist[n];
\x20\x20\x20\x20\x20\x20\x20\x20
        for (int i = 1; i < hist.size(); ++i)
        {
            if (hist[i] == 2)
                ret[0] = i;
            else if (hist[i] == 0)
                ret[1] = i;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("645. Set Mismatch"));
    }
};
