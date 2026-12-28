import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawCard, drawPill, svgEl } from "../site/atelier_svg.js";

function renderSvg({bank,start,end,adj,entry,queue,visited,path,count,phase,note}) {
    const svg=createAtelierCanvas(920,535,note);
    drawAtelierHeader(svg,{title:"433. Minimum Genetic Mutation",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    drawCard(svg,20,69,510,379);
    drawCard(svg,548,69,350,379);
    const position=i=>{
        if(i<0)return [274,256];
        const angle=2*Math.PI*i/bank.length-Math.PI/2;
        return [274+190*Math.cos(angle),256+145*Math.sin(angle)];
    };
    function edge(i,j,hot) {
        const [x,y]=position(i),[a,b]=position(j);
        // Diametrically opposite bank entries would otherwise pass through S.
        if(i>=0 && Math.abs(i-j)*2===bank.length) {
            const len=Math.hypot(a-x,b-y);
            const u=(a-x)/len,v=(b-y)/len;
            const side=i<j?1:-1;
            svg.appendChild(svgEl("path",{
                d:"M"+x+" "+y+" Q"+(274-86*v*side)+" "+(256+86*u*side)+" "+a+" "+b,
                stroke:hot?P.brass:P.borderStrong,fill:"none","stroke-width":hot?3:1.5
            }));
            return;
        }
        const f=22/Math.hypot(x-a,y-b);
        svg.appendChild(svgEl("line",{x1:x+(a-x)*f,y1:y+(b-y)*f,x2:a+(x-a)*f,y2:b+(y-b)*f,
            stroke:hot?P.brass:P.borderStrong,"stroke-width":hot?3:1.5,"stroke-dasharray":i<0&&!hot?"4 3":null}));
    }
    entry.forEach(i=>edge(-1,i,false));
    adj.forEach((list,i)=>list.forEach(j=>{if(i<j)edge(i,j,false);}));
    for(let k=1;k<path.length;k++)edge(path[k-1],path[k],true);
    [start,...bank].forEach((value,index)=>{
        const i=index-1,[cx,cy]=position(i);
        const tone=path.includes(i)?TONES.brass:queue.includes(i)?TONES.indigo:visited[i]?TONES.teal:TONES.neutral;
        svg.appendChild(svgEl("circle",{cx,cy,r:21,fill:tone.fill,stroke:value===end?P.emerald:tone.border,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:cx,y:cy+4,fill:tone.fg,"font-size":13,"text-anchor":"middle"},i<0?"S":i));
        drawPill(svg,723,91+index*25,305,22,(i<0?"Start":i)+"    "+value+(value===end?"   target":""),tone);
    });
    drawPill(svg,723,380,300,24,"BFS level "+count+"   |   target "+end,TONES.teal);
    drawPill(svg,723,418,315,30,"Queue   "+(queue.join("  ")||"empty"),TONES.indigo);
    drawPill(svg,460,492,855,41,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    id: 433,
    title: "433. Minimum Genetic Mutation \u2014 Mutation graph",
    subtitle: "Build a graph of one-character changes and search by distance in $O(n^2)$ time and space.",
    stageOnly: true,
    fields: [{ "key": "start", "label": "start", "type": "text", "placeholder": "AACCGGTT" },
        { "key": "end", "label": "end", "type": "text", "placeholder": "AAACGGTA" },
        { "key": "bank", "label": "bank", "type": "text", "placeholder": "AACCGGTA,AACCGCTA,AAACGGTA" }],
    presets: [{ "name": "Example 1", "input": { "start": "AACCGGTT", "end": "AAACGGTA", "bank": "AACCGGTA,AACCGCTA,AAACGGTA" } },
        { "name": "Example 2", "input": { "start": "AACCGGTT", "end": "AACCGGTA", "bank": "AACCGGTA" } },
        { "name": "Example 3", "input": { "start": "AAAAAAAA", "end": "CCCCCCCC", "bank": "AAAAAAAC" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const c="CGT"[r(3)];
        return {start:"AAAAAAAA",end:"AAAAA"+c.repeat(3),
            bank:["AAAAAAA"+c,"AAAAAA"+c.repeat(2),"AAAAA"+c.repeat(3),"CAAAAAAA","CCAAAAAA"].join(",")};
    },
    code: [
        "class Solution {",
        "public:",
        "    bool dis(string &s, string &t)",
        "    {",
        "        int count = 0;",
        "",
        "        // A second mismatch rules out a direct edge, so stop comparing there.",
        "        for (int i = 0; i < s.size() && count < 2; ++i)",
        "            count += s[i] != t[i];",
        "",
        "        return count == 1;",
        "    }",
        "",
        "    int minMutation(string start, string end, vector<string>& bank) {",
        "        int n = bank.size();",
        "        vector<vector<int>> adj(n);",
        "",
        "        for (int i = 0; i < n; ++i)",
        "            for (int j = i + 1; j < n; ++j)",
        "                if (dis(bank[i], bank[j]))",
        "                {",
        "                    adj[i].push_back(j);",
        "                    adj[j].push_back(i);",
        "                }",
        "",
        "        int s = 0;",
        "        int count = 1;",
        "",
        "        queue<int> queue;",
        "        vector<bool> visited(n);",
        "",
        "        for (int i = 0; i < n; ++i)",
        "        {",
        "            if (dis(start, bank[i]))",
        "            {",
        "                visited[i] = true;",
        "                queue.push(i);",
        "            }",
        "        }",
        "",
        "        while (s = queue.size())",
        "        {",
        "            while (s --)",
        "            {",
        "                int u = queue.front();",
        "                queue.pop();",
        "",
        "                if (bank[u] == end)",
        "                    return count;",
        "",
        "                for (int v : adj[u])",
        "                {",
        "                    if (! visited[v])",
        "                    {",
        "                        visited[v] = true;",
        "                        queue.push(v);",
        "                    }",
        "                }",
        "            }",
        "",
        "            ++ count;",
        "        }",
        "",
        "        return -1;",
        "    }",
        "};"
    ],
    trace({start,end,bank}) {
        const valid=s=>typeof s==="string"&&/^[ACGT]{8}$/.test(s);
        if(!valid(start))throw Error("start needs exactly eight letters from A, C, G and T.");
        if(!valid(end)||end===start)throw Error("end needs eight A/C/G/T letters and must differ from start.");
        if(typeof bank!=="string")throw Error("Enter bank as comma-separated eight-letter strings.");
        bank=bank.trim()?bank.split(",").map(v=>v.trim()):[];
        if(bank.length>10||!bank.every(valid))throw Error("bank accepts up to ten comma-separated strings of eight A/C/G/T letters.");
        function dis(s,t) {
            let count=0;
            for(let i=0;i<s.length&&count<2;i++)count+=Number(s[i]!==t[i]);
            return count===1;
        }
        const steps=[],adj=bank.map(()=>[]),entry=[],queue=[],visited=bank.map(()=>false),paths=[];
        for(let i=0;i<bank.length;i++)for(let j=i+1;j<bank.length;j++)if(dis(bank[i],bank[j])) {
            adj[i].push(j);
            adj[j].push(i);
        }
        let count=1;
        function frame(phase,note,path=[-1]) {
            const snap={phase,note,bank,start,end,adj,entry,path,count,queue:queue.slice(),visited:visited.slice()};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        for(let i=0;i<bank.length;i++)if(dis(start,bank[i])) {
            entry.push(i);
            visited[i]=true;
            queue.push(i);
            paths[i]=[-1,i];
        }
        frame("SEED","Dashed edges connect the start to all entries at distance one.");
        while(queue.length) {
            let size=queue.length;
            while(size--) {
                const u=queue.shift();
                if(bank[u]===end) {
                    frame("COMPLETE","Return "+count+". The gold path is a shortest sequence.",paths[u]);
                    steps.at(-1).result=count;
                    return steps;
                }
                for(const v of adj[u])if(!visited[v]) {
                    visited[v]=true;
                    queue.push(v);
                    paths[v]=[...paths[u],v];
                }
                frame("EXPAND","Visit "+bank[u]+" at distance "+count+". Append unseen neighbors.",paths[u]);
            }
            count++;
        }
        frame("COMPLETE","No bank path reaches "+end+". Return -1.");
        steps.at(-1).result=-1;
        return steps;
    }
};
