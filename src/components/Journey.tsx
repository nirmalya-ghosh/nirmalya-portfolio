"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, Award, GraduationCap, Code2, BriefcaseBusiness, ShieldCheck, Trophy, Radio } from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";
import { EditorialHeading } from "./EditorialHeading";
import { LiquidCard } from "./LiquidCard";

export function Journey() {
  const {content, reducedMotion} = usePortfolio();
  const track = useRef<HTMLOListElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const education = [...content.education].reverse();
  const milestones = [
    ...education.map((school,i) => ({
      date: school.period, label: i === 0 ? "Secondary education" : school.id === "kiit" ? "University" : "School",
      title: school.institution, icon: GraduationCap, detail: school.degree + ". " + school.details.join(" "), href: "",
    })),
    {date:"August 2025", label:"First project", title:"A festival storefront", icon:Code2, detail:"I used HTML, CSS and JavaScript to build a festival store demo with Team Bit Busters. The project connected page layout with shopper interactions.", href:"https://github.com/nirmalya-ghosh/FIRST-PROJECT"},
    {date:"October 2025", label:"Hackathon", title:"NASA Space Apps Challenge", icon:Award,
     detail:"With Team Xplorex, I worked on Terra Stories to turn Earth observation data into interactive stories about environmental change.", href:"https://github.com/nirmalya-ghosh/TERRA"},
    {date:"Dec 2025 – Jan 2026", label:"Internship", title:"Oasis Infobyte", icon:BriefcaseBusiness,
     detail:"I built responsive web interfaces during a month-long web development internship and received Star Performer recognition.", href:"#internships"},
    {date:"2026", label:"Competition", title:"Echelon winner", icon:Trophy,
     detail:"Our team, Decoders, built StructureX to show how four risk signals contribute to an infrastructure assessment.", href:"/projects/structure-x"},
    {date:"11 June 2026", label:"Security research", title:"NASA Letter of Recognition", icon:ShieldCheck,
     detail:"NASA recognized my responsible disclosure of a security vulnerability through its Vulnerability Disclosure Policy.", href:"/achievements#recognition"},
    {date:"Ongoing", label:"Problem solving", title:"LeetCode Knight", icon:Code2,
     detail:"I practice algorithms through timed contests and revisit problems to compare approaches and their complexity.", href:"#proof"},
    {date:"Now", label:"Year 2 · Semester 4", title:"Open to new opportunities", icon:Radio,
     detail:"I’m interested in cybersecurity, AI/ML and software engineering. I welcome internships, research, open-source work and other engineering opportunities.", href:"#contact"}
  ];
  useEffect(()=>{
    const el=track.current;
    const line = rail.current;
    if (!el || !line) return;
    const rows=Array.from(el.children) as HTMLElement[];
    let frame = 0;
    let points: {top: number; middle: number}[] = [];
    let height = 0;
    let active = -1;
    let progress = -1;
    function paint() {
      frame = 0;
      if (!el || !line || !height) return;
      const center = innerHeight * .56 - el.getBoundingClientRect().top;
      let current = -1;
      points.forEach(({top, middle}, i) => {
        const row = rows[i];
        if (center >= middle) current = i;
        row.toggleAttribute("data-reached", reducedMotion || center >= middle);
        if (!row.dataset.visible && (reducedMotion || center + innerHeight * .44 + 100 > top ||
            row.contains(document.activeElement))) row.dataset.visible = "true";
      });
      if (active !== current) {
        rows[active]?.removeAttribute("data-active");
        rows[current]?.setAttribute("data-active", "");
        active = current;
      }
      if (!el.dataset.ready) el.dataset.ready = "true";
      // The isolated progress rail keeps per-frame style changes out of the cards.
      const next = reducedMotion ? 1 : Math.min(1, Math.max(0, center / height));
      if (progress !== next) {
        line.style.setProperty("--fill", String(next));
        progress = next;
      }
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const resize = new ResizeObserver(() => {
      height = el.offsetHeight;
      points = rows.map(row => ({top: row.offsetTop, middle: row.offsetTop + row.offsetHeight / 2}));
      queue();
    });
    resize.observe(el);
    rows.forEach(row => resize.observe(row));
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !reducedMotion) window.addEventListener("scroll", queue, {passive:true});
      else window.removeEventListener("scroll", queue);
      queue();
    }, {rootMargin:"200px"});
    visibility.observe(el);
    el.addEventListener("focusin", queue);
    return () => {
      resize.disconnect();
      visibility.disconnect();
      rows[active]?.removeAttribute("data-active");
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      el.removeEventListener("focusin", queue);
    };
  },[reducedMotion,education.length]);
  return <section id="journey" className="scroll-mt-28">
    <div className="mb-8 text-center">
      <p className="mb-2 text-xs uppercase tracking-[.2em]">From curiosity to engineering.</p>
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl"><EditorialHeading text="My Engineering Journey" /></h2>
    </div>
    <div className="journey-shell">
    <div aria-hidden="true" className="journey-rail" ref={rail}><span /></div>
    <ol className="journey" ref={track}>
      {milestones.map(({date,label,title,detail,href,icon:Icon},i)=>
        <li key={title}>
          <div className="journey-entry">
            <LiquidCard tilt={false} className="p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest">
                <Icon size={18} className={Icon===Trophy||Icon===Award||Icon===ShieldCheck?"gold-icon":""} />
                {String(i+1).padStart(2,"0")} · {label}
              </div>
              <h3 className="my-2 text-xl font-bold tracking-tight">{title}</h3>
              <p className="text-sm leading-relaxed opacity-85">{detail}</p>
              {href && <a className="mt-4 inline-flex items-center gap-1 text-sm font-semibold hover:underline" href={href}>
                {href==="#contact"?"Contact me":href==="#proof"?"Coding activity":href==="#internships"?"Experience":href.includes("achievements")?"Read the letter":href.startsWith("https")?"View repository":"Case study"} <ArrowUpRight size={15}/></a>}
            </LiquidCard>
          </div>
          <span className="journey-date">{date}</span>
        </li>)}
    </ol>
    </div>
  </section>;
}

const signed = new Set<string>();

// Centerlines for the Allura lettering at 100px in the 620 ? 136 viewBox.
const penStrokes = [
  ["M15 91 Q29 119 53 62 Q63 35 66 31 Q57 46 44 47",155,0],
  ["M65 31 C62 66 72 99 88 89 Q109 72 103 27 Q110 40 117 43",225,24],
  ["M108 80 L122 62 C96 110 135 81 148 47 L136 59 L159 58 Q123 112 169 64 L156 90 Q208 33 178 81 Q215 45 198 75 Q193 102 223 68",430,32],
  ["M248 62 Q237 48 214 76 Q207 100 246 63 Q225 113 276 57 Q307 18 282 31 Q235 116 281 74",310,12],
  ["M291 64 Q286 53 277 77 Q273 103 311 55 Q279 140 267 119 Q262 108 319 76",245,10],
  ["M348 62 Q335 47 314 76 Q307 100 346 63 Q326 109 363 70",150,0],
  ["M125 53 L133 43",55,80],
  ["M442 39 C444 10 365 41 380 78 Q402 101 448 52 L441 59 C418 152 349 129 433 82 L448 80",390,145],
  ["M449 78 Q508 22 486 29 Q471 32 451 90 Q497 35 475 77 Q474 100 502 64",240,22],
  ["M516 63 C503 45 481 96 503 85 Q516 75 514 61 Q529 75 541 52",165,0],
  ["M551 62 Q565 41 533 60 Q526 67 541 75 Q547 84 522 92 L530 82",150,8],
  ["M549 78 Q606 22 586 29 Q573 30 550 90 Q595 35 574 77 Q571 101 599 69",285,12],
] as const;

export function Ink({name,font,large=false}:{name:string;font:string;large?:boolean}){
  const id=useId().replace(/[^a-z0-9]/gi,"");
  const ref=useRef<SVGSVGElement>(null);
  const {reducedMotion}=usePortfolio();
  useEffect(()=>{
    const svg=ref.current;
    if(!svg || reducedMotion) return;
    const key=large?"footer":"about";
    if (signed.has(key)) {
      svg.classList.add("already-signed");
      return;
    }
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      signed.add(key);
      svg.classList.add("written");
      observer.disconnect();
    },{threshold:.25});
    observer.observe(svg);
    return ()=>observer.disconnect();
  },[reducedMotion,large]);
  const replay = () => {
    const svg = ref.current;
    if (!svg || reducedMotion) return;
    svg.classList.remove("already-signed", "written");
    // Flush the previous animation before restarting all strokes together.
    svg.getBoundingClientRect();
    svg.classList.add("written");
  };
  let elapsed = 0;
  return <button type="button" className={"signature-replay"+(large?" centered":"")}
    disabled={reducedMotion} onClick={replay}
    aria-label={reducedMotion ? name : "Replay "+name+" signature"}
    title={reducedMotion ? undefined : "Replay signature"}>
    <svg ref={ref} viewBox="0 0 620 136" aria-hidden="true"
    className={"personal-signature ink "+font+(large?" large":"")}>
    <defs><mask id={"ink"+id} maskUnits="userSpaceOnUse" x="0" y="0" width="620" height="136">
      <g stroke="white" fill="none" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round">
        {name.trim() === "Nirmalya Ghosh" ? penStrokes.map(([d, duration, pause], index) => {
          const delay = elapsed + pause;
          elapsed = delay + duration;
          const easing = index === penStrokes.length - 1
            ? "cubic-bezier(.28,.12,.32,1)"
            : pause > 20 || index === 0
              ? "cubic-bezier(.34,.15,.56,.96)"
              : "cubic-bezier(.32,.28,.58,.84)";
          return <path key={d} d={d} pathLength="1" style={{animationDelay: delay+"ms", animationDuration: duration+"ms", animationTimingFunction:easing}} />;
        }) : <path d="M-90 67 H710" strokeWidth="143" pathLength="1" />}
      </g>
    </mask></defs>
    {large && name.trim()==="Nirmalya Ghosh" && <path className="ink-tail" fill="currentColor" stroke="none" d="M446 108 Q506 92 601 98 Q509 96 451 110 Q442 112 446 108"/>}
    <text x="310" y="87" textAnchor="middle" fontSize="100" letterSpacing="-3.5" fill="currentColor" mask={"url(#ink"+id+")"}>{name}</text>
  </svg>
  </button>
}

const tech = [
  ["Python","I use Python to prepare telemetry and run model inference.", "StructureX","ASTRA-X"],
  ["PyTorch","I use neural networks to detect unusual signals and classify image candidates.","StructureX","ASTRA-X"],
  ["FastAPI","I expose model outputs and scan histories through Python endpoints.","StructureX","Vitalis"],
  ["React","I build dashboards that respond to updates in the underlying data.","Vitalis","AWS GLITCH"],
  ["AWS","I connect reimbursement requests to Lambda and DynamoDB through API Gateway.","AWS GLITCH"],
  ["Supabase","I use persistent incident IDs to track offline SOS requests through delivery.","PRANSETU"],
  ["Docker","I package application dependencies for reproducible environments.","ASTRA-X"],
  ["Git","I use branches and pull requests to document architecture and review changes.","PRANSETU","StructureX"]
];
const urls:Record<string,string>={StructureX:"/projects/structure-x",Vitalis:"/projects/vitalis",PRANSETU:"/projects/pransetu","ASTRA-X":"https://github.com/nirmalya-ghosh/ASTRA-X","AWS GLITCH":"/projects/aws_glitch"};
const points=[[50,10],[79,22],[81,49],[79,76],[50,90],[21,76],[19,49],[21,22]];
const edges=[[0,1],[0,2],[0,6],[1,6],[2,3],[2,6],[3,4],[3,5],[4,6],[4,7],[5,7],[6,7]];
export function Constellation(){
  const [active,set]=useState(0);
  const network = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = network.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-visible", entry.isIntersecting);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const connected = edges.filter(pair => pair.includes(active)).map(([a,b]) => a === active ? b : a);
  return <LiquidCard className="p-5 md:col-span-5 self-start" tilt={false}>
    <h3 className="text-xl font-bold">How my tools connect</h3>
    <p className="mt-1 text-sm opacity-80">Choose a tool to see where I used it.</p>
    <div ref={network} className="skill-network relative mx-auto my-3 aspect-square max-w-96">
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        {edges.map(([a,b])=><line key={a+"-"+b} x1={points[a][0]} y1={points[a][1]} x2={points[b][0]} y2={points[b][1]}
          className={a===active||b===active?"network-lit":""} stroke="currentColor" strokeOpacity=".22" strokeWidth=".45"/>)}
        <g key={active} aria-hidden="true">
          {connected.map(i => (
            <line key={i} className="network-signal" pathLength="100"
              x1={points[active][0]} y1={points[active][1]} x2={points[i][0]} y2={points[i][1]} />
          ))}
        </g>
      </svg>
      {tech.map(([tool],i)=><button key={tool} aria-pressed={i===active} type="button" onMouseEnter={()=>set(i)} onFocus={()=>set(i)} onClick={()=>set(i)}
        style={{left:points[i][0]+"%",top:points[i][1]+"%"}} data-related={connected.includes(i)}
        className="network-node absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-3 text-xs font-semibold">{tool}</button>)}
    </div>
    {/* Share a grid cell so switching tools never shifts the next section. */}
    <div aria-live="polite" className="grid min-h-40 rounded-2xl border border-white/40 bg-white/10 p-4">
      {tech.map(([name,description,...projects],i) => (
        <div key={name} className="network-detail" inert={i !== active} aria-hidden={i !== active}>
          <h4 className="font-bold">{name}</h4><p className="mt-1 text-sm leading-relaxed">{description}</p>
          <div className="mt-3 flex flex-wrap gap-3">{projects.map(project=><a className="inline-flex items-center text-sm font-semibold hover:underline" key={project} href={urls[project]}>{project} <ArrowUpRight size={14}/></a>)}</div>
        </div>
      ))}
    </div>
  </LiquidCard>
}
