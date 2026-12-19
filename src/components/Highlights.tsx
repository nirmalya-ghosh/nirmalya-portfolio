"use client";
import {useEffect,useRef} from "react";
import {usePortfolio} from "./PortfolioProvider";

export function Count({value}:{value:number}){
  const ref=useRef<HTMLSpanElement>(null);
  const {reducedMotion}=usePortfolio();
  useEffect(()=>{
    const el=ref.current;
    if(!el||reducedMotion||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    let frame=0;
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      observer.disconnect();
      const start=performance.now();
      function tick(now:number){
        const t=Math.min(1,Math.max(0,(now-start)/750));
        if(el) el.textContent=String(Math.round(value*(1-(1-t)**3)));
        if(t<1)frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    });
    observer.observe(el);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame);el.textContent=String(value)};
  },[value,reducedMotion]);
  return <span className="tabular-nums" ref={ref}>{value}</span>
}

export function Highlights(){
  const {content,githubStats,leetcode}=usePortfolio();
  return <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 border-y border-current/15 py-4 text-xs">
    {[
      ["Echelon 2026","Winner","/projects/structure-x"],
      ["NASA","Recognition","/achievements#recognition"],
      ["LeetCode",<span key="lc">{leetcode.badgeName}{leetcode.source==="live" && <> · <Count value={leetcode.totalSolved}/> solved</>}</span>,content.contact.leetcodeUrl],
      ["GitHub",githubStats?.source==="live" && githubStats.repoCount>0?<span key="gh"><Count value={githubStats.repoCount}/> repos</span>:"Repositories",content.contact.githubUrl],
    ].map(([title,detail,url])=><a key={String(title)} href={String(url)} className="hover:underline underline-offset-4">
      <span className="opacity-75">{title} ↗</span><strong className="block mt-1">{detail}</strong>
    </a>)}
  </div>
}
