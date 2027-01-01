import { TONES, createAtelierCanvas, drawAtelierHeader, drawPill, drawArrowSegment, drawCard, svgEl } from "../site/atelier_svg.js";

function check(valid, message) {
    if (!valid) throw Error(message);
}
function ints(a, lo, hi, max = 10) {
    check(Array.isArray(a) && a.length && a.length <= max && [...a].every(x => Number.isInteger(x) && x >= lo && x <= hi), "Use 1 to "+max+" integers from "+lo+" to "+hi+".");
}
function grid(s, pattern = /^[01]+$/) {
    check(typeof s === "string" && s.length <= 29, "Use up to five rows separated by /.");
    const rows = s.split("/");
    check(rows.length <= 5 && rows.every(r => r.length === rows[0].length && r.length <= 5 && pattern.test(r)), "Use equal rows of 1–5 cells matching "+pattern+".");
    return rows.map(r => [...r]);
}
const roll = n => Math.floor(Math.random()*n);

function renderSvg({phase, note, rows, detail}) {
    const compact = globalThis.matchMedia?.("(max-width: 640px)").matches;
    const lines = note.match(/.{1,39}(?:\s|$)|\S+/g) ?? [note];
    const top = 290;
    const layout = rows.map(([,data]) => {
        const longest = Math.max(1, ...[...data].map(v => String(v).length));
        const columns = Math.max(1, Math.floor(396 / Math.max(33, 22 + 11*longest)));
        return {columns, height: 40 + 43*Math.max(1, Math.ceil(data.length/columns))};
    });
    const footer = top + layout.reduce((sum, r) => sum+r.height, 0);
    const svg = createAtelierCanvas(compact?420:920, compact?footer+lines.length*23+30:530, note);
    if (compact) drawAtelierHeader(svg, {width:420, title:"529 · Reveal queue", badgeText:phase, badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    else drawAtelierHeader(svg, {title: "529. Minesweeper", badgeText: phase, badgeTone: phase === "COMPLETE" ? "emerald" : "brass"});

    const {board,active,seen=[]}=detail, size=Math.min(54,208/board.length);
    board.forEach((row,i)=>row.forEach((v,j)=>{
        const x=(compact?210:460)+(j-(row.length-1)/2)*size,y=176+(i-(board.length-1)/2)*size;
        const tone=active===i+","+j?TONES.brass:seen.includes(i+","+j)?TONES.teal:v==="M"||v==="X"?TONES.crimson:v==="E"||v===-1?TONES.neutral:TONES.indigo;
        drawCard(svg,x-size/2+2,y-size/2+2,size-4,size-4,tone.border,2,tone.fill,6);
        svg.appendChild(svgEl("text",{x,y:y+6,fill:tone.fg,"font-size":18,"text-anchor":"middle"},v));
    }));
    if (compact) {
        let y = top;
        rows.forEach(([label, data, focus, marked=[]], r) => {
            const {columns, height} = layout[r];
            drawPill(svg,210,y+15,204,29,label,{...TONES.indigo,fontSize:16});
            [...data].forEach((v,i) => {
                const count = Math.min(columns, data.length - Math.floor(i/columns)*columns);
                const pitch = Math.min(216,396/count);
                const x = 210 + (i%columns - (count-1)/2)*pitch;
                const tone = i===focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
                drawPill(svg,x,y+55+43*Math.floor(i/columns),pitch-3,34,v,{...tone,fontSize:17});
            });
            y += height;
        });
        lines.forEach((line,i) => svg.appendChild(svgEl("text", {
            x:210, y:footer+22+23*i, "text-anchor":"middle", "font-size":16,
            "font-family":"Segoe UI, sans-serif", fill:TONES.teal.fg
        },line.trim())));
        return svg;
    }
    const space = (530 - top - 78) / rows.length;
    rows.forEach(([label, data, focus, marked = []], r) => {
        const cells = [...data], y = top + (r + 0.5)*space;
        const pitch = Math.min(700 / Math.max(1,cells.length), cells.length===1?265:150);
        drawPill(svg, 105, y, 158, 36, label, {...TONES.indigo, fontSize:16});
        cells.forEach((value, i) => {
            const x = 548 + (i - (cells.length-1)/2)*pitch;
            const tone = i === focus ? TONES.brass : marked.includes(i) ? TONES.teal : TONES.neutral;
            drawPill(svg, x, y, pitch-6, 38, String(value), {...tone, fontSize:19});
            if (i === focus) drawArrowSegment(svg, [x,y-37], [x,y-22], tone.border);
        });
    });
    drawPill(svg, 460, 490, 866, 48, note, {...(phase === "COMPLETE" ? TONES.emerald : TONES.teal), fontSize:17});
    return svg;
}

export default {
    id: 529,
    title: "529. Minesweeper — Reveal queue",
    subtitle: "Count eight neighbors before expanding a blank in $O(mn)$ time.",
    stageOnly: true,
    fields: [
        {"key":"board","label":"Rows of E and M separated by /","type":"text","placeholder":"EEEE/EEME/EEEE"},
        {"key":"click","label":"Row, column (zero-based)","type":"array","placeholder":"0,0"}
    ],
    presets: [
        {"name":"Cascade","input":{"board":"EEEE/EEME/EEEE","click":[0,0]}},
        {"name":"Mine","input":{"board":"ME/EE","click":[0,0]}},
        {"name":"Number","input":{"board":"EM/ME","click":[1,1]}}
    ],
    randomInput() {
        return {board:'EEEE/EMEE/EEEE',click:[roll(3),roll(4)]};
    },
    code: `class Solution {
public:
    vector<vector<char>> updateBoard(vector<vector<char>>& board, vector<int>& click) {
        int m = board.size();
        int n = board[0].size();

        queue<pair<int, int>> que;
        que.push({click[0], click[1]});

        while (que.size())
        {
            auto [i, j] = que.front();
            que.pop();

            if (board[i][j] == 'M')
            {
                board[i][j] = 'X';
                break;
            }
            else if (board[i][j] == 'E')
            {
                int cnt = 0;

                for (int d1 = -1; d1 <= 1; ++d1)
                    for (int d2 = -1; d2 <= 1; ++d2)
                    {
                        if (d1 == 0 && d2 == 0)
                            continue;

                        int ii = i + d1;
                        int jj = j + d2;

                        if (0 <= ii && ii < m && 0 <= jj && jj < n && board[ii][jj] == 'M')
                            ++ cnt;
                    }

                if (cnt)
                {
                    board[i][j] = cnt + '0';
                }
                else
                {
                    board[i][j] = 'B';

                    for (int d1 = -1; d1 <= 1; ++d1)
                        for (int d2 = -1; d2 <= 1; ++d2)
                        {
                            if (d1 == 0 && d2 == 0)
                                continue;

                            int ii = i + d1;
                            int jj = j + d2;

                            if (0 <= ii && ii < m && 0 <= jj && jj < n && (board[ii][jj] == 'M' || board[ii][jj] == 'E'))
                                que.push({ii, jj});
                        }
                }
            }
        }

        return board;
    }
};`.split("\n"),
    trace(input) {
        check(input && typeof input === "object", "Supply the requested inputs.");
        const {board,click} = input, steps = [];
        function show(phase, note, rows, detail) {
            const snap = structuredClone({phase, note, rows, detail});
            steps.push({title: phase, note, views: [{
                type: "custom", frameless: true,
                render(host) {
                    host.appendChild(renderSvg(snap));
                    // The player attaches the frameless wrapper after render returns.
                    if (globalThis.matchMedia?.("(max-width: 640px)").matches)
                        queueMicrotask(() => {
                            if (host.parentElement) host.parentElement.style.minWidth = "0";
                        });
                }
            }]});
        }
        function finish(result) {
            steps.at(-1).result = result;
            return steps;
        }
        const b=grid(board,/^[EMB1-8]+$/);
        ints(click,0,4,2);
        check(click.length===2 && ["E","M"].includes(b[click[0]]?.[click[1]]),"Click an unrevealed E or M inside the board.");
        const q=[click];
        function frame(phase,note,p){
            show(phase,note,[["Queue · "+q.length,q.slice(0,7).map(String),0],["Row, column",p?[String(p)]:[]]],{board:b,active:String(p),seen:q.map(String)});
        }
        frame("START","Queue the click. Teal marks pending cells.");
        while(q.length){
            const p=q.shift(),[i,j]=p;
            if(b[i][j]==="M"){b[i][j]="X";frame("MINE","Mark the mine and stop.",p);break;}
            if(b[i][j]!=="E"){frame("SKIP","This repeated queue entry is already revealed.",p);continue;}
            const neighbors=[];
            for(let x=i-1;x<=i+1;x++)for(let y=j-1;y<=j+1;y++)
                if((x!==i||y!==j)&&b[x]?.[y])neighbors.push([x,y]);
            const count=neighbors.filter(([x,y])=>b[x][y]==="M").length;
            b[i][j]=count?String(count):"B";
            if(!count)for(const [x,y] of neighbors)if("ME".includes(b[x][y]))q.push([x,y]);
            frame(count?"NUMBER":"BLANK",count?count+" adjacent mines. Stop this branch.":"Enqueue unrevealed neighbors in row order. Showing the first seven.",p);
        }
        frame("COMPLETE","Return the updated board.");
        return finish(b);
    }
};
