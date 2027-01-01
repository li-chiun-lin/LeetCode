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

function plot({roots,out,word,path,hit},{row}) {
    row("Dictionary",roots,i=>hit&&roots[i]===path?"teal":"neutral");
    if (word) {
        row("Current word",[word],()=>"brass");
        row("Trie path",["○",...path],i=>i===path.length&&hit?"emerald":"indigo");
    }
    row("Output",out,i=>i===out.length-1?"teal":"neutral");
}

const solve = ({dictionary,sentence},{show,finish})=>{
    const node=()=>({len:0,next:Array(26)});
    const root=node(), roots=[], out=[];
    const state=(word="",path="",hit=false)=>()=>({roots:roots.slice(-8),out:out.slice(-8),word,path:path.slice(-12),hit});
    for (const word of dictionary.split(",").map(w=>w.trim()).filter(Boolean)) {
        let p=root;
        for (const c of word) p=p.next[c.charCodeAt(0)-97]??=node();
        p.len=word.length;
        roots.push(word);
        show("INSERT","Mark depth "+p.len+" as terminal.",state(word,word,true));
    }
    for (const word of sentence.match(/\S+/g)??[]) {
        let p=root, path="", len=0;
        for (const c of word) {
            p=p.next[c.charCodeAt(0)-97];
            if (!p) break;
            path+=c;
            len=p.len;
            show("FOLLOW",len?"Stop at the first terminal.":"Follow the next letter.",state(word,path,!!len));
            if (len) break;
        }
        out.push(len?word.slice(0,len):word);
        show(len?"REPLACE":"KEEP",len?"Use the shortest root.":"No terminal found. Keep the word.",state(word,path,!!len));
    }
    return finish(out.join(" "),"Joined "+out.length+" words with single spaces.",state());
};

export default {
    id: 648,
    title: "648. Replace Words",
    subtitle: "Insert roots into a trie. Stop each lookup at the first terminal node.",
    stageOnly: true,
    fields: [
        {"key":"dictionary","label":"Comma-separated roots","type":"text","placeholder":"cat,bat,rat"},
        {"key":"sentence","label":"Sentence","type":"text","placeholder":"the cattle was rattled by the battery"}
    ],
    presets: [
        {"name":"Animals","input":{"dictionary":"cat,bat,rat","sentence":"the cattle was rattled by the battery"}},
        {"name":"Nested","input":{"dictionary":"abc,ab,a","sentence":"abcd abc ab a"}},
        {"name":"Unmatched","input":{"dictionary":"blue,green","sentence":"red gold"}}
    ],
    randomInput: ()=>{
        const roots=["sun","rain","star","moon","snow"].filter(()=>roll(2));
        return {dictionary:roots.length?roots.join(","):"sun",sentence:"sunrise rainfall starlight moonbeam snowfall"};
    },
    code: `class Solution {
    struct trie
    {
        int len;
        struct trie* next[26];
    };
\x20\x20\x20\x20
    void insert(trie* obj, string& s)
    {
        for (char c : s)
        {
            int i = c - 'a';
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (! obj->next[i])
                obj->next[i] = new trie();
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            obj = obj->next[i];
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        obj->len = s.size();
    }
\x20\x20\x20\x20
    int query(trie* obj, string& s)
    {
        for (char c : s)
        {
            int i = c - 'a';
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (! obj->next[i])
                return 0;
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            obj = obj->next[i];
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (obj->len)
                return obj->len;
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        return 0;
    }
\x20\x20\x20\x20
public:
    string replaceWords(vector<string>& dictionary, string sentence) {
        string ret = "";
        stringstream ss(sentence);
        string tok = "";
        trie* obj = new trie();
\x20\x20\x20\x20\x20\x20\x20\x20
        for (auto& w : dictionary)
            insert(obj, w);
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ss >> tok)
        {
            int len = query(obj, tok);
\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20
            if (len)
                ret += tok.substr(0, len) + " ";
            else
                ret += tok + " ";
        }
\x20\x20\x20\x20\x20\x20\x20\x20
        while (ret.size() && ret.back() == ' ')
            ret.pop_back();
\x20\x20\x20\x20\x20\x20\x20\x20
        return ret;
    }
};`.split("\n"),
    trace(input) {
        return solve(input, playback("648. Replace Words"));
    }
};
