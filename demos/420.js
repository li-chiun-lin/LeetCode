import { PALETTE as P, TONES, createAtelierCanvas, drawAtelierHeader,
    drawPill, drawCard, drawArrowSegment, svgEl } from "../site/atelier_svg.js";

function renderSvg({password,flag,missing,i,j,repl,del1,del2,phase,note}) {
    const svg=createAtelierCanvas(920,457,note);
    drawAtelierHeader(svg,{title:"420. Strong Password Checker",badgeText:phase,
        badgeTone:phase==="COMPLETE"?"emerald":phase==="DELETE"?"crimson":"brass"});
    drawCard(svg,25,71,870,167);
    const cols=Math.min(25,password.length),d=Math.min(48,820/cols);
    const x=k=>460+(k%cols-(cols-1)/2)*d;
    const y=k=>119+69*Math.floor(k/cols);
    [...password].forEach((c,k)=>{
        const active=k>=i&&k<j;
        drawPill(svg,x(k),y(k),d-3,30,c,{...(active?(j-i>=3?TONES.crimson:TONES.brass):TONES.neutral),fontSize:16});
    });
    if(j>i) {
        drawArrowSegment(svg,[x(i),y(i)-40],[x(i),y(i)-17],P.brass);
        for(let start=i;start<j;){
            const end=Math.min(j,start+cols-start%cols);
            svg.appendChild(svgEl("path",{d:"M"+(x(start)-10)+" "+(y(start)+18)+" v6 H"+(x(end-1)+10)+" v-6",
                stroke:P.brass,fill:"none","stroke-width":2}));
            start=end;
        }
    }
    drawCard(svg,25,255,355,115);
    ["a-z","A-Z","0-9"].forEach((t,k)=>drawPill(svg,96+k*106,289,92,31,t,flag&(1<<k)?TONES.emerald:TONES.crimson));
    drawPill(svg,202,338,265,28,"Missing classes   "+missing,TONES.neutral);
    drawCard(svg,396,255,499,115);
    drawPill(svg,645,286,376,29,"Repeat replacements   "+Math.max(0,repl),TONES.indigo);
    drawPill(svg,526,336,224,28,"1-delete budget   "+del1,TONES.teal);
    drawPill(svg,763,336,224,28,"2-delete budget   "+del2,TONES.teal);
    drawPill(svg,460,415,860,43,note,{...TONES[phase==="COMPLETE"?"emerald":"neutral"],fontSize:14});
    return svg;
}

export default {
    stageOnly: true,
    id: 420,
    title: "420. Strong Password Checker \u2014 Run repair",
    subtitle: "Combine missing character classes with run lengths and prioritize deletions in $O(n)$ time and $O(1)$ space.",
    fields: [{ "key": "password", "label": "password", "type": "text", "placeholder": "a" }],
    presets: [{ "name": "Example 1", "input": { "password": "a" } },
        { "name": "Example 2", "input": { "password": "aA1" } },
        { "name": "Example 3", "input": { "password": "aaaBBB111" } },
        { "name": "Example 4", "input": { "password": "aaaaaaaaaaaaaaaaaaaaa" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        const word = n => Array.from({ length: n }, () => "abc"[r(3)]).join("");
        return { password: "aaaBBBB" + word(6 + r(13)) + "11" };
    },
    code: [
        "class Solution {",
        "public:",
        "    int strongPasswordChecker(string password) {",
        "        int flag = 0;",
        "",
        "        // Bits 0, 1 and 2 record lowercase, uppercase and digits independently.",
        "        for (char c : password)",
        "        {",
        "            if (islower(c))",
        "                flag |= 1;",
        "            else if (isupper(c))",
        "                flag |= 2;",
        "            else if (isdigit(c))",
        "                flag |= 4;",
        "        }",
        "",
        "        int missing = 0;",
        "",
        "        if ((flag & 0x01) == 0x00)",
        "            ++ missing;",
        "",
        "        if ((flag & 0x02) == 0x00)",
        "            ++ missing;",
        "",
        "        if ((flag & 0x04) == 0x00)",
        "            ++ missing;",
        "",
        "        int n = password.size();",
        "",
        "        if (n < 6)",
        "            return max(missing, 6 - n);",
        "",
        "        int repl = 0;",
        "        int del1 = 0;",
        "        int del2 = 0;",
        "",
        "        int i = 0;",
        "        int j = 0;",
        "",
        "        while (i < n)",
        "        {",
        "            j = i + 1;",
        "",
        "            while (j < n && password[i] == password[j])",
        "                ++ j;",
        "",
        "            int len = j - i;",
        "",
        "            if (len >= 3)",
        "            {",
        "                repl += len / 3;",
        "",
        "                if (len % 3 == 0)",
        "                    del1 += 1;",
        "                else if (len % 3 == 1)",
        "                    del2 += 2;",
        "            }",
        "",
        "            i = j;",
        "        }",
        "",
        "        if (n <= 20)",
        "            return max(missing, repl);",
        "",
        "        int dcnt = n - 20;",
        "",
        "        repl -= min(dcnt, del1);",
        "        repl -= min(max(dcnt - del1, 0), del2) / 2;",
        "        repl -= max(dcnt - del1 - del2, 0) / 3;",
        "",
        "        return dcnt + max(missing, repl);",
        "    }",
        "};"
    ],
    trace({password}) {
        if(typeof password!=="string"||!/^[a-zA-Z0-9.!]{1,50}$/.test(password))
            throw Error("password needs 1 to 50 English letters, digits, periods or exclamation marks.");
        const steps=[],n=password.length;
        let flag=0,repl=0,del1=0,del2=0;
        for(const c of password)flag|=/[a-z]/.test(c)?1:/[A-Z]/.test(c)?2:/[0-9]/.test(c)?4:0;
        const missing=[1,2,4].filter(bit=>!(flag&bit)).length;
        function record(phase,note,i=0,j=0) {
            const snap={password,flag,missing,i,j,repl,del1,del2,phase,note};
            steps.push({title:phase,note,views:[{type:"custom",frameless:true,
                render(host){host.appendChild(renderSvg(snap));}}]});
        }
        record("CLASSES","Length "+n+". Red classes still need a character.");
        function finish(answer) {
            record("COMPLETE","Minimum edits = "+answer+". Changes can also supply missing classes.");
            steps.at(-1).result=answer;
            steps.at(-1).computationComplete=true;
            return steps;
        }
        if(n<6)return finish(Math.max(missing,6-n));
        for(let i=0,j;i<n;i=j) {
            j=i+1;
            while(j<n&&password[i]===password[j])j++;
            const len=j-i;
            if(len>=3) {
                repl+=Math.floor(len/3);
                if(len%3===0)del1++;
                else if(len%3===1)del2+=2;
            }
            record("RUN","Run length "+len+" adds "+Math.floor(len/3)+" replacements.",i,j);
        }
        if(n<=20)return finish(Math.max(missing,repl));
        const dcnt=n-20;
        repl-=Math.min(dcnt,del1);
        record("DELETE","First use one deletion per run whose length is divisible by three.");
        repl-=Math.floor(Math.min(Math.max(dcnt-del1,0),del2)/2);
        record("DELETE","Next use two deletions for runs with remainder one.");
        repl-=Math.floor(Math.max(dcnt-del1-del2,0)/3);
        record("DELETE","Every three remaining deletions can save one more replacement.");
        return finish(dcnt+Math.max(missing,repl));
    }
};
