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

function plot({queue,bans,u},{row}) {
    row("Front → back",queue,i=>i===0?"brass":queue[i]==="R"?"teal":"crimson");
    row("Acting senator",[u??"—"],()=>"brass");
    row("Pending bans",["R × "+bans.R,"D × "+bans.D],i=>i?"crimson":"teal");
}

const solve = ({senate},{show,finish})=>{
    if (!/^[RD]+$/.test(senate)) throw Error("Enter a non-empty sequence of R and D.");
    const que=[...senate], bans={R:0,D:0};
    let head=0;
    const state=u=>()=>({queue:que.slice(head,head+12),bans,u});
    show("SEAT","The leftmost senator acts first.",state());
    while (que.length-head>1) {
        const u=que[head++], opponent=u==="D"?"R":"D";
        if (bans[u]) {
            --bans[u];
            show("REMOVE",u+" loses this turn and leaves the queue.",state(u));
        } else {
            if (++bans[opponent]>que.length-head) {
                show("STOP","Pending bans exceed the remaining queue.",state(u));
                break;
            }
            que.push(u);
            show("ROTATE",u+" bans one "+opponent+" and moves to the back.",state(u));
        }
    }
    const winner=que[head]==="D"?"Dire":"Radiant";
    return finish(winner,winner+" wins.",state());
};

export default {
    id: 649,
    title: "649. Dota2 Senate",
    subtitle: "Rotate one queue and spend pending bans when the targeted party reaches the front.",
    stageOnly: true,
    fields: [
        {"key":"senate","label":"Senators in order (R or D)","type":"text","placeholder":"RDD"}
    ],
    presets: [
        {"name":"Reversal","input":{"senate":"RDD"}},
        {"name":"Rounds","input":{"senate":"DRRDRDDRR"}},
        {"name":"Unopposed","input":{"senate":"DDD"}},
        {"name":"Single","input":{"senate":"R"}}
    ],
    randomInput: ()=>({senate:Array.from({length:1+roll(10)},()=>"RD"[roll(2)]).join("")}),
    code: `class Solution {
public:
    string predictPartyVictory(string senate) {
        queue<char> que;
        int banR = 0;
        int banD = 0;
\x20\x20\x20\x20\x20\x20\x20\x20
        for (char c : senate)
            que.push(c);
\x20\x20\x20\x20\x20\x20\x20\x20
        while (que.size() > 1)
        {
            char u = que.front();
            que.pop();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (u == 'D')
            {
                // this senate of 'D' has been banned.
                if (banD)
                    -- banD;
                // this senate of 'D' can still exercise his/her rights, and he/she will excercise his/her right.
                else
                {
                    // if there are no more senate of opposite party to ban.
                    if (++ banR > que.size())
                        break;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
                    // this senate survive this round.
                    que.push(u);
                }
            }
            else
            {
                if (banR)
                    -- banR;
                else
                {
                    if (++ banD > que.size())
                        break;
                    que.push(u);
                }
            }
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return que.front() == 'D' ? "Dire" : "Radiant";
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("649. Dota2 Senate"));
    }
};
