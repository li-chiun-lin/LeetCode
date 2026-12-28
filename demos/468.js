export default {
    id: 468,
    title: "468. Validate IP Address \u2014 Address parsing",
    subtitle: "Check separator counts and validate decimal or hexadecimal groups in $O(n)$ time and space.",
    fields: [{ "key": "queryIP", "label": "queryIP", "type": "text", "placeholder": "172.16.254.1" }],
    presets: [{ "name": "Example 1", "input": { "queryIP": "172.16.254.1" } },
        { "name": "Example 2", "input": { "queryIP": "2001:0db8:85a3:0:0:8A2E:0370:7334" } },
        { "name": "Example 3", "input": { "queryIP": "256.256.256.256" } }],
    randomInput() {
        const r = limit => Math.floor(Math.random() * limit);
        return { queryIP: r(2) ? Array.from({length:8},()=>r(65536).toString(16)).join(":")
            : [r(256),r(256),r(256),r(300)].join(".") };
    },
    code: [
        "class Solution {",
        "    vector<string> split(string str, char sep)",
        "    {",
        "        vector<string> tokens;",
        "        string token;",
        "        istringstream in(str);",
        "",
        "        // Preserve empty groups between consecutive separators for validation.",
        "        while (getline(in, token, sep))",
        "            tokens.push_back(token);",
        "",
        "        return tokens;",
        "    }",
        "",
        "    bool isIPv4(string& token)",
        "    {",
        "        if (token.size() == 0 || token.size() > 3)",
        "            return false;",
        "",
        "        if (token.size() > 1 && token[0] == '0')",
        "            return false;",
        "",
        "        for (auto c : token)",
        "            if (! isdigit(c))",
        "                return false;",
        "",
        "        int v = stoi(token);",
        "",
        "        return 0 <= v && v <= 255;",
        "    }",
        "",
        "    bool isIPv6(string& token)",
        "    {",
        "        if (token.size() == 0 || token.size() > 4)",
        "            return false;",
        "",
        "        for (auto c : token)",
        "        {",
        "            if (isdigit(c))",
        "                ;",
        "            else if ('a' <= c && c <= 'f')",
        "                ;",
        "            else if ('A' <= c && c <= 'F')",
        "                ;",
        "            else",
        "                return false;",
        "        }",
        "",
        "        return true;",
        "    }",
        "",
        "public:",
        "    string validIPAddress(string queryIP) {",
        "        if (count(begin(queryIP), end(queryIP), '.') == 3)",
        "        {",
        "            auto ipv4 = split(queryIP, '.');",
        "",
        "            if (ipv4.size() == 4)",
        "            {",
        "                for (auto& t : ipv4)",
        "                    if (! isIPv4(t))",
        "                        return \"Neither\";",
        "",
        "                return \"IPv4\";",
        "            }",
        "        }",
        "",
        "        if (count(begin(queryIP), end(queryIP), ':') == 7)",
        "        {",
        "            auto ipv6 = split(queryIP, ':');",
        "",
        "            if (ipv6.size() == 8)",
        "            {",
        "                for (auto& t : ipv6)",
        "                    if (! isIPv6(t))",
        "                        return \"Neither\";",
        "",
        "                return \"IPv6\";",
        "            }",
        "        }",
        "",
        "        return \"Neither\";",
        "    }",
        "};"
    ],
    trace({queryIP}) {
        if(typeof queryIP!=="string"||queryIP.length>100)throw Error("queryIP must be an address string of at most 100 characters.");
        const dots=queryIP.split(".").length-1,colons=queryIP.split(":").length-1,steps=[];
        let groups=[],checks=[];
        function report(title,note) {
            steps.push({title,note,vars:{dots,colons},views:[
                {type:"grid",label:"Separator counts",colHeaders:["Separator","Found","Required"],rows:[[".",dots,3],[":",colons,7]]},
                {type:"grid",colHeaders:["Group","Token","Check"],rows:groups.map((t,i)=>[i+1,t||"(empty)",checks[i]||"-"])}
            ]});
        }
        report("Count separators","IPv4 needs three dots. IPv6 needs seven colons.");
        let result="Neither",reason="No complete set of address groups.";
        for(const [sep,count,needed] of [[".",dots,4],[":",colons,8]]) {
            if(count!==needed-1)continue;
            groups=queryIP.split(sep);
            if(queryIP.endsWith(sep))groups.pop();
            checks=[];
            report("Split on "+sep,"Read "+groups.length+" of "+needed+" required groups.");
            if(groups.length!==needed)continue;
            const decimal=needed===4;
            for(const t of groups) {
                reason=!t.length?"Empty group":t.length>(decimal?3:4)?"Too long":
                    decimal&&t.length>1&&t[0]==="0"?"Leading zero":
                    decimal&&!/^[0-9]+$/.test(t)?"Expected digits":
                    decimal&&Number(t)>255?"Above 255":
                    !decimal&&!/^[a-fA-F0-9]+$/.test(t)?"Invalid hex digit":"Valid";
                checks.push(reason);
                report("Check group "+checks.length,reason+" in group "+checks.length+".");
                if(reason!=="Valid")break;
            }
            if(reason==="Valid"){result=decimal?"IPv4":"IPv6";reason="All groups passed.";}
            break;
        }
        report("Return "+result,reason);
        steps.at(-1).result=result;
        return steps;
    }
};
