import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(await readFile(resolve(root, "profile/config.json"), "utf8"));
const data = JSON.parse(await readFile(resolve(root, "profile/data/github.json"), "utf8"));
const out = resolve(root, "profile/cards");
await mkdir(out, { recursive: true });

const esc = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
const p = config.palette;
const font = "JetBrains Mono, ui-monospace, SFMono-Regular, Consolas, monospace";
const baseStyle = `
  <style>
    text{font-family:${font};fill:${p.text}}
    .muted{fill:${p.muted}} .cyan{fill:${p.cyan}} .purple{fill:${p.purple}} .lime{fill:${p.lime}}
    .label{font-size:11px;letter-spacing:2px;fill:${p.muted}}
    .value{font-size:25px;font-weight:700}
    .panel{fill:${p.surface};stroke:#253653;stroke-width:1}
    .glow{filter:drop-shadow(0 0 7px ${p.cyan}66)}
    @keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}
    @keyframes drift{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
    @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
    @media(prefers-color-scheme:light){.panel{fill:#F4F7FF;stroke:#C9D5E8}text{fill:#10172B}.muted,.label{fill:#52647D}}
  </style>`;
const svg = (width, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">${baseStyle}<rect width="100%" height="100%" rx="18" class="panel"/>${body}</svg>`;
const save = async (name, content) => writeFile(resolve(out, name), content + "\n");

const header = svg(920, 190, `
  <defs><linearGradient id="line" x1="0" x2="1"><stop stop-color="${p.cyan}"/><stop offset=".55" stop-color="${p.purple}"/><stop offset="1" stop-color="${p.lime}"/></linearGradient></defs>
  <rect x="0" y="0" width="920" height="5" rx="3" fill="url(#line)"/>
  <g opacity=".18" fill="${p.cyan}">${Array.from({length:42},(_,i)=>`<rect x="${610+(i%7)*42}" y="${18+Math.floor(i/7)*25}" width="5" height="5" rx="1"/>`).join("")}</g>
  <text x="34" y="49" class="label">GITHUB PROFILE // SYSTEM ONLINE</text>
  <text x="30" y="116" font-size="64" font-weight="800" letter-spacing="-3" class="glow">SIM<tspan class="cyan">_</tspan></text>
  <text x="35" y="150" font-size="14" class="muted">${esc(config.tagline)}</text>
  <circle cx="756" cy="41" r="4" fill="${p.lime}"><animate attributeName="opacity" values=".35;1;.35" dur="1.8s" repeatCount="indefinite"/></circle><text x="884" y="45" text-anchor="end" font-size="12" class="lime">PROFILE SYSTEM // ONLINE</text>
  <text x="884" y="165" text-anchor="end" font-size="12" class="muted">${esc(config.location)}  /  @${esc(config.username)}</text>
`);
await save("header.svg", header);

const about = svg(920, 154, `
  <text x="28" y="34" class="label">01 / OPERATOR PROFILE</text>
  <text x="30" y="70" font-size="17" font-weight="700">Developer. Builder. Curious by default.</text>
  <text x="30" y="98" font-size="12" class="muted">I build desktop and mobile apps, experiment with Linux, and explore practical AI integrations.</text>
  <text x="30" y="128" font-size="10" class="cyan">FOCUS</text>
  <text x="104" y="128" font-size="10">C# / .NET  ·  React Native  ·  PHP  ·  Linux  ·  AI experiments</text>
  <text x="890" y="128" text-anchor="end" font-size="10" class="muted">${esc(config.location)}</text>
`);
await save("about.svg", about);

const stats = svg(920, 190, `
  <text x="28" y="34" class="label">01 / GITHUB TELEMETRY</text>
  ${[
    ["REPOSITORIES",data.totals.repositories,p.cyan],
    ["STARS",data.totals.stars,p.purple],
    ["FORKS",data.totals.forks,p.lime],
    ["FOLLOWERS",data.user.followers,p.cyan]
  ].map(([label,value,color],i)=>`<g transform="translate(${28+i*224},58)"><rect width="200" height="102" rx="12" fill="${color}" opacity=".09"/><text x="18" y="29" class="label">${label}</text><text x="18" y="72" class="value" fill="${color}">${Number(value).toLocaleString("en-US")}</text><rect x="18" y="85" width="164" height="2" rx="1" fill="${color}" opacity=".65"/></g>`).join("")}
  <text x="890" y="179" text-anchor="end" font-size="9" class="muted">LIVE PUBLIC GITHUB DATA · UPDATED ${esc(new Date(data.fetchedAt).toISOString().slice(0,10))}</text>
`);
await save("stats.svg", stats);

const totalLanguageBytes = Math.max(1, data.languages.reduce((sum,item)=>sum+item.bytes,0));
const languageRows = data.languages.length ? data.languages : [{name:"No public language data yet",bytes:1}];
const languageHeight = Math.max(240, 90 + languageRows.length*29);
const languages = svg(920, languageHeight, `
  <text x="28" y="34" class="label">02 / LANGUAGE DISTRIBUTION</text>
  ${languageRows.map((item,i)=>{const y=68+i*29;const pct=item.bytes/totalLanguageBytes*100;const barWidth=560*pct/100;const colors=[p.cyan,p.purple,p.lime,"#5F8CFF","#FF72C6","#FFC857"];return `<text x="30" y="${y}" font-size="12">${esc(item.name)}</text><rect x="260" y="${y-11}" width="560" height="10" rx="5" fill="#26354D"/><rect x="260" y="${y-11}" width="${Math.max(3,barWidth)}" height="10" rx="5" fill="${colors[i%colors.length]}"><animate attributeName="width" from="0" to="${Math.max(3,barWidth)}" dur="1.1s" fill="freeze"/></rect><text x="875" y="${y}" text-anchor="end" font-size="11" class="muted">${pct.toFixed(1)}% · ${(item.bytes/1024).toFixed(1)} KB</text>`}).join("")}
  <text x="890" y="${languageHeight-18}" text-anchor="end" font-size="9" class="muted">SHARE OF ALL DETECTED PUBLIC REPOSITORY LANGUAGE BYTES</text>
`);
await save("languages.svg", languages);

const projectCards = config.projects.map((project,i)=>{
  const x=28+(i%2)*442, y=58+Math.floor(i/2)*148;
  const color=p[project.accent] ?? p.cyan;
  const isPublic=Boolean(project.url);
  const link=isPublic ? `<a href="${esc(project.url)}"><text x="18" y="112" font-size="11" class="cyan">OPEN REPOSITORY ↗</text></a>` : `<text x="18" y="112" font-size="11" class="muted">PRIVATE / NOT PUBLISHED</text>`;
  return `<g transform="translate(${x},${y})"><rect width="416" height="126" rx="12" fill="${color}" fill-opacity=".055" stroke="${color}" stroke-opacity=".5"/><rect x="0" y="0" width="4" height="126" rx="2" fill="${color}"/><circle cx="22" cy="25" r="4" fill="${color}"><animate attributeName="opacity" values=".35;1;.35" dur="2.4s" repeatCount="indefinite"/></circle><text x="36" y="31" font-size="19" font-weight="700">${esc(project.name)}</text><rect x="252" y="13" width="146" height="23" rx="11" fill="${color}" fill-opacity=".12"/><text x="325" y="28" text-anchor="middle" font-size="8" fill="${color}">${esc(project.status)}</text><text x="18" y="57" font-size="10" class="muted">${esc(project.type)}</text><text x="18" y="81" font-size="11">${esc(project.description)}</text>${link}</g>`;
}).join("");
await save("projects.svg", svg(920, 380, `<text x="28" y="34" class="label">03 / SELECTED BUILDS</text>${projectCards}`));

const activeProjects = config.projects.filter(project => /IN DEVELOPMENT|PROTOTYPE|ACTIVE|BUILDING/i.test(project.status));
const nowRows = activeProjects.map((project,i)=>{
  const y=70+i*39, color=p[project.accent] ?? p.cyan;
  return `<g><circle cx="42" cy="${y-4}" r="4" fill="${color}"><animate attributeName="opacity" values=".35;1;.35" dur="${1.5+i*.25}s" repeatCount="indefinite"/></circle><text x="60" y="${y}" font-size="13" font-weight="700">${esc(project.name)}</text><text x="300" y="${y}" font-size="10" class="muted">${esc(project.type)}</text><text x="875" y="${y}" text-anchor="end" font-size="10" fill="${color}">${esc(project.status)}</text></g>`;
}).join("");
const nowCard = svg(920, Math.max(190,105+activeProjects.length*39), `
  <text x="28" y="34" class="label">04 / CURRENTLY BUILDING</text>
  ${nowRows || '<text x="30" y="85" font-size="12" class="muted">No active builds listed in profile/config.json.</text>'}
  <text x="890" y="${Math.max(190,105+activeProjects.length*39)-16}" text-anchor="end" font-size="9" class="muted">PROJECT STATUS IS MAINTAINED IN profile/config.json</text>
`);
await save("now.svg", nowCard);

const stack = svg(920, 150, `
  <text x="28" y="34" class="label">04 / TOOLKIT</text>
  ${config.stack.map((item,i)=>{const col=i%5,row=Math.floor(i/5);const x=28+col*178,y=54+row*42;return `<g><rect x="${x}" y="${y}" width="160" height="29" rx="7" fill="${[p.cyan,p.purple,p.lime][i%3]}" opacity=".12" stroke="${[p.cyan,p.purple,p.lime][i%3]}" stroke-opacity=".55"/><text x="${x+80}" y="${y+19}" text-anchor="middle" font-size="11">${esc(item)}</text></g>`}).join("")}
`);
await save("stack.svg", stack);

const events = [...(data.activity ?? [])].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
const dayCounts = new Map();
for (const event of events) {
  if (!event.createdAt) continue;
  const day = event.createdAt.slice(0, 10);
  dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
}
const today = new Date();
today.setUTCHours(0,0,0,0);
const activityCells = Array.from({length:91},(_,index)=>{
  const date = new Date(today);
  date.setUTCDate(today.getUTCDate() - (90-index));
  const key = date.toISOString().slice(0,10);
  const count = dayCounts.get(key) ?? 0;
  const x = 30 + Math.floor(index/7)*24;
  const y = 82 + (index%7)*24;
  const level = count===0 ? 0 : count===1 ? 1 : count<=3 ? 2 : count<=6 ? 3 : 4;
  const fills = ["#202B42", "#17465A", "#087D99", p.cyan, p.lime];
  return `<rect x="${x}" y="${y}" width="17" height="17" rx="4" fill="${fills[level]}" opacity="${level===0?".75":"1"}"><title>${key}: ${count} public commits</title></rect>`;
}).join("");
const recentEvents = [...events].slice(0,5).map((event,i)=>{
  const label = (event.type ?? "Event").replace("Event","");
  const repoName = (typeof event.repo === "string" ? event.repo : event.repo?.name ?? "GitHub").replace("Sim1700/","");
  return `<text x="370" y="${87+i*31}" font-size="11" class="cyan">${esc(label.toUpperCase())}</text><text x="370" y="${101+i*31}" font-size="10" class="muted">${esc(repoName)} · ${esc((event.createdAt ?? event.created_at ?? "").slice(0,10))}</text>`;
}).join("");
const activity = svg(920, 280, `
  <text x="28" y="34" class="label">05 / ACTIVITY SIGNAL</text>
  <text x="30" y="62" font-size="10" class="muted">PUBLIC COMMITS · LAST 90 DAYS</text>
  ${activityCells}
  <text x="30" y="264" font-size="9" class="muted">LESS</text>
  ${["#202B42","#17465A","#087D99",p.cyan,p.lime].map((c,i)=>`<rect x="${75+i*20}" y="251" width="13" height="13" rx="3" fill="${c}"/>`).join("")}
  <text x="184" y="262" font-size="9" class="muted">MORE</text>
  <text x="370" y="62" font-size="10" class="muted">LATEST PUBLIC SIGNALS</text>
  ${recentEvents || '<text x="370" y="92" font-size="11" class="muted">No recent public events found.</text>'}
  <text x="890" y="264" text-anchor="end" font-size="9" class="muted">ONLY PUBLIC REPOSITORY COMMITS ARE COUNTED</text>
`);
await save("activity.svg", activity);

const links = svg(920, 112, `
  <text x="28" y="34" class="label">06 / FIND ME</text>
  <a href="https://github.com/${esc(config.username)}"><text x="30" y="76" font-size="15" class="cyan">GITHUB ↗</text></a>
  <a href="https://szymonlinek.pl"><text x="250" y="76" font-size="15" class="purple">SZYMONLINEK.PL ↗</text></a>
  <text x="890" y="76" text-anchor="end" font-size="10" class="muted">OPEN TO COOL PROJECTS</text>
`);
await save("links.svg", links);

const publicRepos = (data.repositories ?? []).filter(repo => repo.name !== config.username).slice(0,4);
const repoCards = publicRepos.map((repo,i)=>{
  const x=28+(i%2)*442, y=58+Math.floor(i/2)*94;
  const accent=[p.cyan,p.purple,p.lime][i%3];
  return `<a href="${esc(repo.url)}"><g transform="translate(${x},${y})"><rect width="416" height="76" rx="11" fill="${accent}" fill-opacity=".07" stroke="${accent}" stroke-opacity=".45"/><circle cx="20" cy="22" r="4" fill="${accent}"/><text x="34" y="27" font-size="15" font-weight="700">${esc(repo.name)}</text><text x="18" y="53" font-size="10" class="muted">${esc(repo.language ?? "Repository")} · ${Number(repo.stars ?? 0)} stars</text><text x="395" y="52" text-anchor="end" font-size="10" class="cyan">OPEN ↗</text></g></a>`;
}).join("");
const reposCard = svg(920, 260, `
  <text x="28" y="34" class="label">07 / PUBLIC REPOSITORIES</text>
  ${repoCards || '<text x="30" y="85" font-size="12" class="muted">No public repositories found.</text>'}
  <text x="890" y="244" text-anchor="end" font-size="9" class="muted">AUTO-DISCOVERED FROM GITHUB · CLICK A CARD TO OPEN</text>
`);
await save("repositories.svg", reposCard);

const terminalLines = [
  ["sim@github", "whoami", "SIM · developer · Warsaw, Poland"],
  ["sim@github", "ls ./projects", publicRepos.map(repo => repo.name).join("  ") || "No public projects found"],
  ["sim@github", "profile status", `${config.projects.length} projects tracked · ${activeProjects.length} active`],
  ["sim@github", "echo $MODE", "BUILD / TEST / REPEAT"]
];
const terminal = svg(920, 236, `
  <text x="28" y="34" class="label">08 / LIVE TERMINAL</text>
  <rect x="28" y="52" width="864" height="158" rx="12" fill="#060A15" stroke="#263653"/>
  <circle cx="48" cy="70" r="4" fill="#FF6B7A"/><circle cx="63" cy="70" r="4" fill="#FFC857"/><circle cx="78" cy="70" r="4" fill="${p.lime}"/>
  <text x="460" y="74" text-anchor="middle" font-size="9" fill="#8FA3BD">sim@github: ~/profile</text>
  ${terminalLines.map((line,i)=>`<text x="48" y="${103+i*27}" font-size="11" fill="${p.cyan}">${esc(line[0])} <tspan fill="${p.lime}">❯</tspan> ${esc(line[1])}</text><text x="380" y="${103+i*27}" font-size="10" fill="#B7C7DA">${esc(line[2])}</text>`).join("")}
  <rect x="48" y="193" width="7" height="12" fill="${p.cyan}"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></rect>
  <text x="890" y="226" text-anchor="end" font-size="9" class="muted">TERMINAL-STYLE DISPLAY · REAL REPOSITORY NAMES</text>
`);
await save("terminal.svg", terminal);


const contributionWeeks = data.contributions?.weeks ?? [];
const contributionDays = contributionWeeks.flatMap(week => week.contributionDays ?? []);
const contributionTotal = data.contributions?.totalContributions ?? 0;
const activeDays = contributionDays.filter(day => day.contributionCount > 0).length;
let bestStreak = 0, currentStreak = 0;
for (const day of contributionDays) {
  if (day.contributionCount > 0) {
    currentStreak++;
    bestStreak = Math.max(bestStreak, currentStreak);
  } else currentStreak = 0;
}
const contributionCells = contributionWeeks.map((week,weekIndex) =>
  (week.contributionDays ?? []).map(day => {
    const count = day.contributionCount ?? 0;
    const level = count===0 ? 0 : count===1 ? 1 : count<=3 ? 2 : count<=6 ? 3 : 4;
    const fills = ["#202B42", "#17465A", "#087D99", p.cyan, p.lime];
    const x = 30 + weekIndex*16;
    const y = 91 + day.weekday*16;
    return `<rect x="${x}" y="${y}" width="11" height="11" rx="3" fill="${fills[level]}"><animate attributeName="opacity" from=".2" to="1" dur=".45s" begin="${weekIndex*12}ms" fill="freeze"/><title>${esc(day.date)}: ${count} contributions</title></rect>`;
  }).join("")
).join("");
const contributionsCard = svg(920, 230, `
  <text x="28" y="34" class="label">05 / CONTRIBUTION MATRIX</text>
  <text x="30" y="68" font-size="25" font-weight="700" class="cyan">${contributionTotal.toLocaleString("en-US")}</text>
  <text x="145" y="67" font-size="10" class="muted">CONTRIBUTIONS IN THE LAST YEAR</text>
  <text x="890" y="67" text-anchor="end" font-size="10" class="muted">${activeDays} ACTIVE DAYS · BEST STREAK ${bestStreak} DAYS</text>
  ${contributionCells || '<text x="30" y="112" font-size="12" class="muted">Contribution calendar unavailable — check workflow permissions.</text>'}
  <text x="30" y="218" font-size="9" class="muted">LESS</text>
  ${["#202B42","#17465A","#087D99",p.cyan,p.lime].map((c,i)=>`<rect x="${75+i*20}" y="207" width="12" height="12" rx="3" fill="${c}"/>`).join("")}
  <text x="184" y="218" font-size="9" class="muted">MORE</text>
  <text x="890" y="218" text-anchor="end" font-size="9" class="muted">SOURCE: GITHUB GRAPHQL CONTRIBUTIONS COLLECTION</text>
`);
await save("contributions.svg", contributionsCard);

const contributionBreakdown = [
  ["COMMITS", data.contributions?.totalCommitContributions ?? 0, p.cyan],
  ["PULL REQUESTS", data.contributions?.totalPullRequestContributions ?? 0, p.purple],
  ["ISSUES", data.contributions?.totalIssueContributions ?? 0, p.lime],
  ["CODE REVIEWS", data.contributions?.totalPullRequestReviewContributions ?? 0, p.cyan]
];
const breakdownCard = svg(920, 160, `
  <text x="28" y="34" class="label">06 / CONTRIBUTION BREAKDOWN</text>
  ${contributionBreakdown.map(([label,value,color],i)=>`<g transform="translate(${28+i*224},55)"><rect width="200" height="82" rx="11" fill="${color}" opacity=".09"/><text x="15" y="25" class="label">${label}</text><text x="15" y="62" font-size="25" font-weight="700" fill="${color}">${Number(value).toLocaleString("en-US")}</text></g>`).join("")}
  <text x="890" y="148" text-anchor="end" font-size="9" class="muted">GITHUB GRAPHQL · LAST 365 DAYS · PUBLIC CONTRIBUTIONS</text>
`);
await save("contribution-breakdown.svg", breakdownCard);


const footer = svg(920, 92, `
  <text x="28" y="34" class="label">END OF TRANSMISSION</text>
  <text x="28" y="62" font-size="13"><tspan class="cyan">const</tspan> next = "something interesting"; <tspan class="lime">// always shipping</tspan></text>
  <text x="890" y="58" text-anchor="end" font-size="11" class="muted">SIM1700 · ${new Date().getUTCFullYear()}</text>
`);
await save("footer.svg", footer);

const readme = `<!-- GENERATED FILE — edit profile/config.json and run node profile/fetch.mjs && node profile/render.mjs -->\n\n<p align="center"><img src="profile/cards/header.svg" alt="SIM — GitHub profile header" width="100%"></p>\n\n<p align="center"><img src="profile/cards/about.svg" alt="About SIM" width="100%"></p>\n\n<p align="center">\n  <img src="profile/cards/stats.svg" alt="GitHub stats" width="100%">\n</p>\n\n<p align="center"><img src="profile/cards/stack.svg" alt="Technology stack" width="100%"></p>\n\n<p align="center"><img src="profile/cards/languages.svg" alt="Language distribution" width="100%"></p>\n\n<p align="center"><img src="profile/cards/projects.svg" alt="Selected projects" width="100%"></p>\n\n<p align="center"><img src="profile/cards/now.svg" alt="Currently building" width="100%"></p>\n\n<p align="center"><img src="profile/cards/contributions.svg" alt="GitHub contribution calendar" width="100%"></p>\n\n<p align="center"><img src="profile/cards/contribution-breakdown.svg" alt="GitHub contribution breakdown" width="100%"></p>\n\n<p align="center"><img src="profile/cards/activity.svg" alt="Recent public GitHub activity" width="100%"></p>\n\n<p align="center"><img src="profile/cards/links.svg" alt="Links" width="100%"></p>\n\n<p align="center"><img src="profile/cards/repositories.svg" alt="Public repositories" width="100%"></p>\n\n<p align="center"><img src="profile/cards/terminal.svg" alt="Terminal" width="100%"></p>\n\n<p align="center"><img src="profile/cards/footer.svg" alt="End of transmission" width="100%"></p>\n`;
await writeFile(resolve(root, "README.generated.md"), readme);
console.log("Rendered profile SVG cards and README.generated.md");
