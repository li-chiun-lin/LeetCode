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

function plot({n,present,buf,best,moves},{row}) {
    const letters=count=>count>10?["A × "+count]:Array(count).fill("A");
    row("Screen · target "+n,letters(present),()=>present>n?"crimson":"teal");
    row("Clipboard",letters(buf),()=>"indigo");
    row("C copy   /   P paste",moves,i=>moves[i]==="C"?"brass":"teal");
    row("Best so far",[Number.isFinite(best)?best:"∞"],()=>"emerald");
}

const solve = ({n},{show,finish})=>{
    if (!Number.isInteger(n)||n<1) throw Error("Use a positive integer.");
    let best=Infinity, solution=[];
    const path=[];
    const state=(present,buf,moves=path)=>()=>({n,present,buf,best,moves:moves.slice(-10)});
    function dfs(step,buf,present,action) {
        if (present>n) {
            show("PRUNE","Paste exceeds "+n+". Backtrack.",state(present,buf));
            return;
        }
        if (present===n) {
            if (step<best) {
                best=step;
                solution=path.slice();
            }
            show("TARGET","Reached "+n+" in "+step+" steps.",state(present,buf));
            return;
        }
        show(action,"Step "+step+" · "+present+" of "+n,state(present,buf));
        if (buf) {
            path.push("P");
            dfs(step+1,buf,present+buf,"PASTE");
            path.pop();
        }
        if (buf!==present) {
            path.push("C");
            dfs(step+1,present,present,"COPY");
            path.pop();
        }
    }
    dfs(0,0,1,"START");
    const last=solution.lastIndexOf("C");
    return finish(best,"Minimum operations · "+best,state(n,last<0?0:n/(solution.length-last),solution));
};

export default {
    id: 650,
    title: "650. 2 Keys Keyboard",
    subtitle: "Search paste before copy. Discard overshoots and minimize steps at the target.",
    stageOnly: true,
    fields: [
        {"key":"n","label":"Target number of A characters","type":"number","placeholder":"6"}
    ],
    presets: [
        {"name":"Composite","input":{"n":6}},
        {"name":"Square","input":{"n":9}},
        {"name":"Prime","input":{"n":7}},
        {"name":"Ready","input":{"n":1}}
    ],
    randomInput: ()=>({n:1+roll(16)}),
    code: `class Solution {
    void dfs(int n, int step, int buf, int present, int& ret)
    {
        if (present > n)
            return ;
\x20\x20\x20\x20\x20\x20\x20\x20
        if (present == n)
        {
            ret = min(ret, step);
            return ;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        if (buf)
            dfs(n, step + 1, buf, present + buf, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        if (buf != present)
            dfs(n, step + 1, present, present, ret);
    }
\x20\x20\x20\x20
public:
    int minSteps(int n) {
        int ret = INT_MAX;
\x20\x20\x20\x20\x20\x20\x20\x20
        dfs(n, 0, 0, 1, ret);
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("650. 2 Keys Keyboard"));
    }
};
