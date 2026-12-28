import {TONES, PALETTE as P, drawPill, drawAtelierHeader, createAtelierCanvas, drawArrowSegment, svgEl} from "../site/atelier_svg.js";

const colors={R:P.crimsonBright,G:P.emerald,B:P.indigo,Y:P.brassBright,W:P.text};

function renderSvg({s,hist,phase,note,index,path,size}) {
    const svg=createAtelierCanvas(920,458,note);
    drawAtelierHeader(svg,{title:"488. Zuma Game",badgeText:phase,badgeTone:phase==="COMPLETE"?"emerald":"brass"});
    const w=Math.min(56,840/s.length),x=i=>460+w*(i-(s.length-1)/2);
    function ball(cx,cy,c,r) {
        svg.appendChild(svgEl("circle",{cx,cy,r,fill:colors[c],stroke:P.borderStrong,"stroke-width":2}));
        svg.appendChild(svgEl("text",{x:cx,y:cy+5,fill:P.bg,"font-weight":700,"text-anchor":"middle"},c));
    }
    svg.appendChild(svgEl("path",{d:"M38 146 H882",stroke:P.borderStrong,"stroke-width":5}));
    [...s].forEach((c,i)=>c==="#"?drawPill(svg,x(i),146,w-4,35,"#",TONES.neutral):ball(x(i),146,c,w*.43));
    if(index>=0)drawArrowSegment(svg,[x(index),82],[x(index),115],P.brass);
    drawPill(svg,460,209,440,28,"Remaining hand    |    "+size+" cached boards and hands",TONES.indigo);
    Object.keys(colors).forEach((c,i)=>{
        ball(187+137*i,258,c,17);
        drawPill(svg,231+137*i,258,42,28,hist[c]||0,TONES.neutral);
    });
    drawPill(svg,460,318,748,35,"Insertions (color @ index)    "+(path.join("    /    ")||"none"),TONES.indigo);
    drawPill(svg,460,397,852,44,note,phase==="COMPLETE"?TONES.emerald:TONES.teal);
    return svg;
}

export default {
    id: 488,
    title: "488. Zuma Game \u2014 Memoized insertion search",
    subtitle: "Memoize board and hand after chain reactions in $O(SL^2\\log(S+1))$ time and $O(SL)$ space for $S$ states.",
    stageOnly: true,
    fields: [{ "key": "board", "label": "board", "type": "text", "placeholder": "WRRBBW" },
        { "key": "hand", "label": "hand", "type": "text", "placeholder": "RB" }],
    presets: [{ "name": "Example 1", "input": { "board": "WRRBBW", "hand": "RB" } },
        { "name": "Example 2", "input": { "board": "WWRRBBWW", "hand": "WRBRW" } },
        { "name": "Example 3", "input": { "board": "G", "hand": "GGGGG" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const palette="RYBGW",i=r(5),a=palette[i],b=palette[(i+1+r(4))%5];
        return {board:a+a+b+b+a, hand:b+a+palette[r(5)]};
    },
    code: [
        "class Solution {",
        "    string shrink(string& s)",
        "    {",
        "        string t = \"\";",
        "",
        "        // A change of color closes the previous run, including the run before the sentinel.",
        "        for (char c : s)",
        "        {",
        "            if (t.size() && t.back() != c)",
        "            {",
        "                char cc = t.back();",
        "",
        "                if (t.size() >= 3 &&",
        "                    cc == t[t.size() - 2] &&",
        "                    cc == t[t.size() - 3])",
        "                {",
        "                    while (t.size() && t.back() == cc)",
        "                        t.pop_back();",
        "                }",
        "            }",
        "",
        "            t.push_back(c);",
        "        }",
        "",
        "        return t;",
        "    }",
        "",
        "    string serialize(map<char, int>& hist)",
        "    {",
        "        string key = \"\";",
        "",
        "        for(auto& [k, v] : hist)",
        "            if(v)",
        "                key += to_string(k) + to_string(v);",
        "",
        "        return key;",
        "    }",
        "",
        "    int dfs(string s, map<char, int>& hist, map<string, int>& dp)",
        "    {",
        "        if (s == \"#\")",
        "            return 0;",
        "",
        "        string key = s + serialize(hist);",
        "",
        "        if (dp.find(key) != end(dp))",
        "            return dp[key];",
        "",
        "        int result = 1e9;",
        "",
        "        for (int i = 0; i < s.size(); ++i)",
        "        {",
        "            for (auto& [k, v] : hist)",
        "            {",
        "                if (v == 0)",
        "                    continue;",
        "",
        "                bool flag = false;",
        "",
        "                if (s[i] == k)",
        "                    flag = true;",
        "                else if (i && s[i] == s[i - 1] && s[i] != k)",
        "                    flag = true;",
        "",
        "                if (! flag)",
        "                    continue;",
        "",
        "                -- v;",
        "                string t = s.substr(0, i) + string(1, k) + s.substr(i);",
        "                t = shrink(t);",
        "                int r = dfs(t, hist, dp);",
        "                result = min(result, r + 1);",
        "                ++ v;",
        "            }",
        "        }",
        "",
        "        return dp[key] = result;",
        "    }",
        "",
        "public:",
        "    int findMinStep(string board, string hand) {",
        "        map<char, int> hist;",
        "        map<string, int> dp;",
        "",
        "        for (char h : hand)",
        "            ++ hist[h];",
        "",
        "        board.push_back('#');",
        "",
        "        int result = dfs(board, hist, dp);",
        "",
        "        return result == 1e9 ? -1 : result;",
        "    }",
        "};"
    ],
    trace({board,hand}) {
        if(typeof board!=="string"||!/^[RYBGW]{1,10}$/.test(board)||/(.)\1\1/.test(board))
            throw Error("board needs 1 to 10 letters R, Y, B, G or W with no initial triple.");
        if(typeof hand!=="string"||!/^[RYBGW]{1,5}$/.test(hand))throw Error("hand needs 1 to 5 balls from R, Y, B, G and W.");
        const hist={},dp=new Map(),steps=[],path=[],infinity=1e9;
        for(const h of hand)hist[h]=(hist[h]||0)+1;
        const keys=Object.keys(hist).sort();
        let solution=null;
        function frame(s,phase,note,index=-1) {
            if(steps.length>=179&&phase!=="COMPLETE")return;
            const snap={s,phase,note,index,hist:{...hist},path:[...path],size:dp.size};
            steps.push({title:phase+" at depth "+path.length,note,views:[{type:"custom",frameless:true,render(host){host.appendChild(renderSvg(snap));}}]});
        }
        function shrink(s) {
            let t="";
            for(const c of s) {
                const last=t.at(-1);
                if(last!==c&&t.length>=3&&last===t.at(-2)&&last===t.at(-3))
                    while(t.endsWith(last))t=t.slice(0,-1);
                t+=c;
            }
            return t;
        }
        function dfs(s) {
            if(s==="#") {
                if(!solution||path.length<solution.length)solution=[...path];
                frame(s,"CLEAR","Only the sentinel remains. Return zero additional moves.");
                return 0;
            }
            const key=s+keys.filter(c=>hist[c]).map(c=>String(c.charCodeAt(0))+hist[c]).join("");
            if(dp.has(key)) {
                frame(s,"REUSE","This board and hand have already been searched.");
                return dp.get(key);
            }
            let result=infinity;
            for(let i=0;i<s.length;i++)for(const k of keys) {
                if(!hist[k]||!(s[i]===k||i&&s[i]===s[i-1]&&s[i]!==k))continue;
                --hist[k];
                path.push(k+"@"+i);
                const inserted=s.slice(0,i)+k+s.slice(i),t=shrink(inserted);
                frame(inserted,"INSERT","Spend one "+k+" at index "+i+". The sentinel closes the last run.",i);
                if(t!==inserted)frame(t,"COLLAPSE","Remove "+(inserted.length-t.length)+" balls across the chain reaction.");
                result=Math.min(result,dfs(t)+1);
                ++hist[k];
                path.pop();
                frame(s,"RESTORE","Restore "+k+". Best cost here = "+(result===infinity?"unreachable":result)+".");
            }
            dp.set(key,result);
            return result;
        }
        frame(board+"#","START","Append # and count the available colors.");
        const cost=dfs(board+"#"),result=cost===infinity?-1:cost;
        if(solution)for(const move of solution){path.push(move);--hist[move[0]];}
        frame(solution?"#":board+"#","COMPLETE",solution?"Minimum insertions = "+result+". The board is clear.":"No sequence clears this board. Return -1.");
        steps.at(-1).result=result;
        return steps;
    }
};
