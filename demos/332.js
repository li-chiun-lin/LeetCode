/**
 * Interactive atelier SVG visualization for LeetCode #332: Reconstruct Itinerary.
 * Grounded strictly in `0/332. Reconstruct Itinerary.md`:
 *   - Build sorted adjacency lists map<string, vector<string>> adj
 *   - Start at "JFK", backtrack DFS marking used destination as ""
 *   - First path with remaining == 0 is lexicographically smallest
 */

import {
    FONT_MONO,
    FONT_UI,
    PALETTE,
    createAtelierCanvas,
    drawArrowhead,
    drawAtelierHeader,
    drawCard,
    drawPill,
    drawVectorIcon,
    estTextWidth,
    fitFontSize,
    quadBezierPoint,
    svgEl,
} from "../site/atelier_svg.js";

function parseTickets(text) {
    const cleaned = String(text ?? "").trim();
    if (!cleaned) return [];
    const parts = cleaned.split(",").map((s) => s.trim()).filter(Boolean);
    const tickets = [];
    for (const part of parts) {
        const match = part.match(/^([A-Za-z0-9]+)\s*(?:->|-)\s*([A-Za-z0-9]+)$/);
        if (!match) {
            throw new Error(`Invalid ticket "${part}". Use FROM-TO format, e.g. JFK-MUC.`);
        }
        tickets.push([match[1].toUpperCase(), match[2].toUpperCase()]);
    }
    return tickets;
}

function layoutAirports(airports, cx, cy, rx, ry) {
    const pos = new Map();
    const n = airports.length;
    if (n === 1) {
        pos.set(airports[0], [cx, cy]);
        return pos;
    }
    // Pin JFK at top-left / 12 o'clock for immediate orientation
    const ordered = airports.includes("JFK")
        ? ["JFK", ...airports.filter((a) => a !== "JFK")]
        : [...airports];
    ordered.forEach((code, idx) => {
        const angle = -Math.PI / 2 + (idx / n) * Math.PI * 2;
        pos.set(code, [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry]);
    });
    return pos;
}

function renderItinerarySvg(snap) {
    const { airports, edges, adjSnapshot, itinerary, currentAirport, remaining, action, activeEdgeId, rejectEdgeId, totalTickets } = snap;
    const adjRows = Math.max(3, Math.min(7, adjSnapshot.length));
    const midY = 58;
    const midH = Math.max(316, 56 + adjRows * 38 + 20);

    const pathY = midY + midH + 12;
    const pathH = 74;

    const returnY = pathY + pathH + 12;
    const totalH = returnY + 64 + 22;

    const svg = createAtelierCanvas(920, totalH, `Reconstruct Itinerary state: ${snap.badgeText}`);

    drawAtelierHeader(svg, {
        title: "332. Reconstruct Itinerary",
        subtitle: `|  start = "JFK"  |  remaining = ${remaining} / ${totalTickets}`,
        badgeText: snap.badgeText,
        badgeTone: snap.badgeTone,
        badgeIcon: snap.badgeIcon,
    });

    // 1. Left Card: Directed Graph
    const graphW = 500;
    const adjX = 32 + graphW + 16;
    const adjW = 340;
    drawCard(svg, 32, midY, graphW, midH, action === "done" ? PALETTE.emerald : PALETTE.border, action === "done" ? 1.7 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "FLIGHT GRAPH  (DIRECTED TICKETS)"));

    const gcx = 32 + graphW / 2;
    const gcy = midY + midH / 2 + 12;
    const pos = layoutAirports(airports, gcx, gcy, airports.length <= 2 ? 120 : 158, airports.length <= 2 ? 40 : 108);
    const nodeR = airports.length <= 5 ? 24 : 20;

    // Group edges by unordered pair to curve parallel or bidirectional edges cleanly
    const pairBuckets = new Map();
    edges.forEach((e) => {
        const key = e.from < e.to ? `${e.from}|${e.to}` : `${e.to}|${e.from}`;
        if (!pairBuckets.has(key)) pairBuckets.set(key, []);
        pairBuckets.get(key).push(e);
    });

    // Draw edges
    for (const bucket of pairBuckets.values()) {
        bucket.forEach((edge, bi) => {
            const p0 = pos.get(edge.from);
            const p2 = pos.get(edge.to);
            if (!p0 || !p2) return;

            const isUsed = edge.order !== null;
            const isActive = edge.id === activeEdgeId;
            const isRejected = edge.id === rejectEdgeId;

            let color = PALETTE.borderStrong;
            let sw = 1.6;
            let dashed = null;
            if (isRejected) {
                color = PALETTE.crimson;
                sw = 2.4;
                dashed = "5 4";
            } else if (action === "done" && isUsed) {
                color = PALETTE.emerald;
                sw = 2.5;
            } else if (isActive) {
                color = PALETTE.brassBright;
                sw = 2.8;
            } else if (isUsed) {
                color = PALETTE.teal;
                sw = 2.2;
            }

            if (edge.from === edge.to) {
                // Self-loop fallback
                const lx = p0[0];
                const ly = p0[1] - nodeR - 22;
                svg.appendChild(svgEl("circle", { cx: lx, cy: ly, r: 18, fill: "none", stroke: color, "stroke-width": sw, "stroke-dasharray": dashed }));
                return;
            }

            const dx = p2[0] - p0[0];
            const dy = p2[1] - p0[1];
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;
            const nx = -uy;
            const ny = ux;

            const count = bucket.length;
            const spread = count === 1 ? 0 : (bi - (count - 1) / 2) * 34;
            const curveSign = edge.from < edge.to ? 1 : -1;
            const offset = spread === 0 ? 0 : spread * curveSign;
            const ctrl = [(p0[0] + p2[0]) / 2 + nx * offset, (p0[1] + p2[1]) / 2 + ny * offset];

            const startPt = [p0[0] + ux * (nodeR + 1), p0[1] + uy * (nodeR + 1)];
            const endPt = [p2[0] - ux * (nodeR + 3), p2[1] - uy * (nodeR + 3)];
            const d = `M ${startPt[0]} ${startPt[1]} Q ${ctrl[0]} ${ctrl[1]} ${endPt[0]} ${endPt[1]}`;

            svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": sw, "stroke-dasharray": dashed, "stroke-linecap": "round" }));
            const nearEnd = quadBezierPoint(startPt, ctrl, endPt, 0.84);
            drawArrowhead(svg, nearEnd, endPt, color, 8.5, 4.4);

            if (isUsed) {
                const mid = quadBezierPoint(startPt, ctrl, endPt, 0.5);
                drawPill(svg, mid[0], mid[1], 24, 16, `#${edge.order}`, {
                    fill: action === "done" ? PALETTE.emeraldBg : isActive ? PALETTE.brassBg : PALETTE.tealBg,
                    border: color,
                    fg: color,
                    fontFamily: FONT_MONO,
                    fontSize: 9.2,
                    fontWeight: 700,
                });
            }
        });
    }

    // Draw airport nodes
    for (const code of airports) {
        const [nx, ny] = pos.get(code);
        const isCurrent = code === currentAirport;
        const isStart = code === "JFK";
        let fill = PALETTE.cardInner;
        let border = isStart ? PALETTE.indigo : PALETTE.borderStrong;
        let fg = isStart ? PALETTE.indigo : PALETTE.text;
        let sw = 1.6;

        if (action === "done") {
            fill = isStart ? PALETTE.emeraldBg : PALETTE.cardInner;
            border = PALETTE.emerald;
            fg = PALETTE.emerald;
            sw = 1.8;
        } else if (isCurrent && action === "backtrack") {
            svg.appendChild(svgEl("circle", { cx: nx, cy: ny, r: nodeR + 4, fill: "none", stroke: PALETTE.crimsonGlow, "stroke-width": 4 }));
            fill = PALETTE.crimsonBg;
            border = PALETTE.crimson;
            fg = PALETTE.crimsonBright;
            sw = 2.2;
        } else if (isCurrent) {
            svg.appendChild(svgEl("circle", { cx: nx, cy: ny, r: nodeR + 4, fill: "none", stroke: PALETTE.brassGlow, "stroke-width": 4 }));
            fill = PALETTE.brassBg;
            border = PALETTE.brass;
            fg = PALETTE.brassBright;
            sw = 2.2;
        }

        svg.appendChild(svgEl("circle", { cx: nx, cy: ny, r: nodeR, fill, stroke: border, "stroke-width": sw }));
        svg.appendChild(svgEl("text", { x: nx, y: ny, fill: fg, "font-family": FONT_MONO, "font-size": fitFontSize(code, nodeR * 1.65, 11.5, 8.5, true), "font-weight": 700, "text-anchor": "middle", "dominant-baseline": "central" }, code));
    }

    // 2. Right Card: Sorted Adjacency Lists
    drawCard(svg, adjX, midY, adjW, midH);
    svg.appendChild(svgEl("text", { x: adjX + 18, y: midY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "SORTED adj  (\"\" = USED)"));

    const visibleAdj = adjSnapshot.slice(0, 7);
    visibleAdj.forEach((row, idx) => {
        const ry = midY + 42 + idx * 38;
        const isCur = row.from === currentAirport;
        drawCard(svg, adjX + 14, ry, adjW - 28, 30, isCur ? PALETTE.brass : PALETTE.border, isCur ? 1.4 : 1.0, PALETTE.cardInner, 7);
        svg.appendChild(svgEl("text", { x: adjX + 26, y: ry + 15, fill: isCur ? PALETTE.brassBright : PALETTE.text, "font-family": FONT_MONO, "font-size": 11.5, "font-weight": 700, "dominant-baseline": "central" }, row.from));
        drawVectorIcon(svg, adjX + 64, ry + 15, "right", PALETTE.textSubtle, 0.72);

        const pillAreaX = adjX + 78;
        const maxSlots = Math.min(row.dests.length, 4);
        const slotW = Math.min(54, Math.floor((adjW - 102) / Math.max(1, maxSlots)) - 4);
        row.dests.slice(0, maxSlots).forEach((d, di) => {
            const px = pillAreaX + di * (slotW + 4) + slotW / 2;
            const used = d.val === "";
            const isChosen = row.from === snap.activeFrom && di === snap.activeDestIdx;
            const isBad = row.from === snap.rejectFrom && di === snap.rejectDestIdx;
            drawPill(svg, px, ry + 15, slotW, 20, used ? '""' : d.val, {
                fill: isBad ? PALETTE.crimsonBg : isChosen ? PALETTE.brassBg : used ? PALETTE.card : PALETTE.indigoBg,
                border: isBad ? PALETTE.crimson : isChosen ? PALETTE.brass : used ? PALETTE.border : PALETTE.indigo,
                fg: isBad ? PALETTE.crimsonBright : isChosen ? PALETTE.brassBright : used ? PALETTE.textSubtle : PALETTE.text,
                fontFamily: FONT_MONO,
                fontSize: 9.8,
                fontWeight: 700,
                dashed: used ? "3 2" : null,
            });
        });
        if (row.dests.length > maxSlots) {
            svg.appendChild(svgEl("text", { x: adjX + adjW - 22, y: ry + 15, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 10, "text-anchor": "end", "dominant-baseline": "central" }, `+${row.dests.length - maxSlots}`));
        }
    });

    // 3. Itinerary Strip
    drawCard(svg, 32, pathY, 856, pathH, action === "done" ? PALETTE.emerald : PALETTE.border, action === "done" ? 1.6 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: pathY + 18, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "CURRENT itinerary"));

    const maxItinShow = 10;
    const shownItin = itinerary.slice(-maxItinShow);
    const hiddenCount = itinerary.length - shownItin.length;
    const pillW = Math.min(72, Math.floor((760 - (shownItin.length - 1) * 18) / Math.max(1, shownItin.length)));
    const startX = 56 + (hiddenCount > 0 ? 44 : 0);
    if (hiddenCount > 0) {
        svg.appendChild(svgEl("text", { x: 56, y: pathY + 46, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 11, "dominant-baseline": "central" }, `+${hiddenCount}`));
    }
    shownItin.forEach((code, idx) => {
        const cx = startX + idx * (pillW + 18) + pillW / 2;
        const isLast = idx === shownItin.length - 1;
        drawPill(svg, cx, pathY + 46, pillW, 24, code, {
            fill: action === "done" ? PALETTE.emeraldBg : isLast ? PALETTE.brassBg : PALETTE.tealBg,
            border: action === "done" ? PALETTE.emerald : isLast ? PALETTE.brass : PALETTE.teal,
            fg: action === "done" ? PALETTE.emerald : isLast ? PALETTE.brassBright : PALETTE.tealBright,
            fontFamily: FONT_MONO,
            fontSize: 11,
            fontWeight: 700,
        });
        if (!isLast) {
            drawVectorIcon(svg, cx + pillW / 2 + 9, pathY + 46, "right", PALETTE.textSubtle, 0.72);
        }
    });

    // 4. Bottom Return Card
    const retCy = returnY + 32;
    drawCard(svg, 32, returnY, 856, 64, action === "done" ? PALETTE.emerald : PALETTE.border, action === "done" ? 1.8 : 1.4);
    svg.appendChild(svgEl("text", { x: 52, y: retCy, fill: PALETTE.textMuted, "font-family": FONT_UI, "font-size": 11, "font-weight": 700, "letter-spacing": "0.06em", "dominant-baseline": "central" }, "RETURN"));
    svg.appendChild(svgEl("text", { x: 118, y: retCy, fill: PALETTE.textSubtle, "font-family": FONT_MONO, "font-size": 12, "dominant-baseline": "central" }, "findItinerary(tickets)"));

    const retText = action === "done" ? itinerary.join(" -> ") : `${totalTickets - remaining} / ${totalTickets} tickets used`;
    const retW = Math.max(170, Math.min(440, Math.ceil(estTextWidth(retText, 12, true) + 32)));
    drawPill(svg, 540, retCy, retW, 34, retText, {
        fill: action === "done" ? PALETTE.emeraldBg : PALETTE.cardInner,
        border: action === "done" ? PALETTE.emerald : PALETTE.borderStrong,
        fg: action === "done" ? PALETTE.emerald : PALETTE.textMuted,
        fontFamily: FONT_MONO,
        fontSize: 11.5,
        fontWeight: 700,
        icon: action === "done" ? "check" : null,
    });

    return svg;
}

function makeStep(title, note, snap) {
    return {
        title,
        note,
        views: [
            {
                type: "custom",
                frameless: true,
                render(host) {
                    host.appendChild(renderItinerarySvg(snap));
                },
            },
        ],
    };
}

export default {
    id: 332,
    title: "332. Reconstruct Itinerary — Lexicographical DFS",
    subtitle:
        "Sorts outgoing flights per airport and runs backtracking DFS from `\"JFK\"`, marking used destinations as `\"\"` until `remaining == 0`.",
    stageOnly: true,
    presets: [
        { name: "Backtrack Trap", input: { ticketsText: "JFK-KUL, JFK-NRT, NRT-JFK" } },
        { name: "Linear Chain", input: { ticketsText: "MUC-LHR, JFK-MUC, SFO-SJC, LHR-SFO" } },
        { name: "Two Cycles", input: { ticketsText: "JFK-SFO, JFK-ATL, SFO-ATL, ATL-JFK, ATL-SFO" } },
        { name: "Parallel Tickets", input: { ticketsText: "JFK-A, A-JFK, JFK-A" } },
    ],
    fields: [
        { key: "ticketsText", label: "tickets (FROM-TO, comma-separated)", type: "text", placeholder: "JFK-KUL, JFK-NRT, NRT-JFK" },
    ],
    code: [
        "bool dfs(string& airport, map<string, vector<string>>& adj, int remaining, vector<string>& itinerary) {",
        "    if (remaining == 0) return true;",
        "    for (auto& dest : adj[airport]) {",
        "        if (dest.empty()) continue;",
        "        itinerary.push_back(dest);",
        "        dest = \"\";",
        "        if (dfs(itinerary.back(), adj, remaining - 1, itinerary)) return true;",
        "        dest = itinerary.back();",
        "        itinerary.pop_back();",
        "    }",
        "    return false;",
        "}",
        "",
        "vector<string> findItinerary(vector<vector<string>>& tickets) {",
        "    vector<string> itinerary; map<string, vector<string>> adj;",
        "    for (auto& t : tickets) adj[t[0]].push_back(t[1]);",
        "    for (auto& e : adj) sort(begin(e.second), end(e.second));",
        "    string start = \"JFK\"; itinerary.push_back(start);",
        "    dfs(start, adj, tickets.size(), itinerary);",
        "    return itinerary;",
        "}",
    ],
    randomInput() {
        const pool = ["ATL", "SFO", "NRT", "MUC", "LHR", "ORD"];
        const chosen = ["JFK", ...pool.sort(() => Math.random() - 0.5).slice(0, 3)];
        const flightCount = 4 + Math.floor(Math.random() * 2); // 4..5
        const tickets = [];
        let cur = "JFK";
        for (let k = 0; k < flightCount; k += 1) {
            const others = chosen.filter((a) => a !== cur);
            const nxt = others[Math.floor(Math.random() * others.length)];
            tickets.push(`${cur}-${nxt}`);
            cur = nxt;
        }
        // Shuffle tickets so input isn't already ordered
        tickets.sort(() => Math.random() - 0.5);
        return { ticketsText: tickets.join(", ") };
    },
    trace(input) {
        const tickets = parseTickets(input?.ticketsText);
        if (tickets.length === 0) {
            throw new Error("Please enter at least 1 ticket (e.g. JFK-KUL, JFK-NRT, NRT-JFK).");
        }
        if (tickets.length > 10) {
            throw new Error("Please enter at most 10 tickets for clear graph layout.");
        }

        const airportSet = new Set();
        const adj = new Map();
        for (const [from, to] of tickets) {
            airportSet.add(from);
            airportSet.add(to);
            if (!adj.has(from)) adj.set(from, []);
            adj.get(from).push(to);
        }
        if (!airportSet.has("JFK")) {
            throw new Error('Tickets must include starting airport "JFK".');
        }

        const airports = [...airportSet].sort();
        const sortedKeys = [...adj.keys()].sort();
        const edges = [];
        let eid = 0;
        for (const key of sortedKeys) {
            adj.get(key).sort();
            adj.set(
                key,
                adj.get(key).map((to) => {
                    const edge = { id: eid++, from: key, to, order: null };
                    edges.push(edge);
                    return { val: to, edgeId: edge.id };
                })
            );
        }

        const snapAdj = () =>
            sortedKeys.map((from) => ({
                from,
                dests: adj.get(from).map((d) => ({ val: d.val })),
            }));
        const snapEdges = () => edges.map((e) => ({ ...e }));

        const steps = [];
        const itinerary = ["JFK"];
        const totalTickets = tickets.length;

        const record = (title, note, extra) => {
            if (steps.length >= 175) return;
            steps.push(
                makeStep(title, note, {
                    airports,
                    edges: snapEdges(),
                    adjSnapshot: snapAdj(),
                    itinerary: [...itinerary],
                    totalTickets,
                    activeEdgeId: null,
                    rejectEdgeId: null,
                    activeFrom: null,
                    activeDestIdx: -1,
                    rejectFrom: null,
                    rejectDestIdx: -1,
                    ...extra,
                })
            );
        };

        record("Build sorted `adj` & start at `\"JFK\"`", `Sorted outgoing destinations guarantee the first valid path is lexicographically smallest.`, {
            currentAirport: "JFK",
            remaining: totalTickets,
            action: "init",
            badgeText: "BUILD ADJ",
            badgeTone: "neutral",
            badgeIcon: null,
        });

        let truncated = false;
        function dfs(airport, remaining, depth) {
            if (steps.length >= 174) {
                truncated = true;
                return false;
            }
            if (remaining === 0) {
                return true;
            }
            const list = adj.get(airport) || [];
            for (let idx = 0; idx < list.length; idx += 1) {
                const slot = list[idx];
                if (slot.val === "") continue;
                const dest = slot.val;
                const edgeObj = edges.find((e) => e.id === slot.edgeId);

                itinerary.push(dest);
                slot.val = "";
                if (edgeObj) edgeObj.order = depth + 1;

                record(`Take ${airport} -> ${dest} (rem = ${remaining - 1})`, `Mark ticket used ("") and recurse from "${dest}".`, {
                    currentAirport: dest,
                    remaining: remaining - 1,
                    action: "explore",
                    activeEdgeId: slot.edgeId,
                    activeFrom: airport,
                    activeDestIdx: idx,
                    badgeText: `${airport} -> ${dest}`,
                    badgeTone: "brass",
                    badgeIcon: "right",
                });

                if (dfs(dest, remaining - 1, depth + 1)) {
                    return true;
                }
                if (truncated) return false;

                // Backtrack
                slot.val = dest;
                itinerary.pop();
                if (edgeObj) edgeObj.order = null;

                record(`Backtrack from ${dest} -> ${airport}`, `Dead end with ${remaining} ticket(s) left; restore "${dest}" in adj["${airport}"].`, {
                    currentAirport: airport,
                    remaining,
                    action: "backtrack",
                    rejectEdgeId: slot.edgeId,
                    rejectFrom: airport,
                    rejectDestIdx: idx,
                    badgeText: "BACKTRACK",
                    badgeTone: "crimson",
                    badgeIcon: "left",
                });
            }
            return false;
        }

        const solved = dfs("JFK", totalTickets, 0);
        if (solved) {
            record("Complete: all tickets used", `Valid itinerary: ${itinerary.join(" -> ")}`, {
                currentAirport: itinerary[itinerary.length - 1],
                remaining: 0,
                action: "done",
                badgeText: "COMPLETE",
                badgeTone: "emerald",
                badgeIcon: "check",
            });
        } else {
            record(
                truncated ? "Trace step limit reached" : "No valid itinerary found",
                truncated ? "Stopped early to keep the interactive replay responsive." : "Check that tickets form a valid Eulerian path from JFK.",
                {
                    currentAirport: "JFK",
                    remaining: totalTickets - (itinerary.length - 1),
                    action: "backtrack",
                    badgeText: truncated ? "CAPPED" : "NO PATH",
                    badgeTone: "crimson",
                    badgeIcon: "cross",
                }
            );
        }

        return steps;
    },
};
