"use client";
import { useEffect, useRef, useState } from "react";
import { usePortfolio } from "./PortfolioProvider";

const paths = {
  "astra-x":["Frames","Source injection","Detection","Matching"],
  "sentinel-swarm":["Alert","Evidence","Human review","Audit history"],
  "structure-x": ["Sensor data","Features","Autoencoder · LSTM · XGBoost","Risk fusion","Dashboard"],
  pransetu: ["Citizen SOS","Local storage","Network sync","Command centre"],
  aws_glitch: ["User","API Gateway","Lambda","DynamoDB"]
};

export function EngineeringFlow({slug}:{slug:string}){
  const {reducedMotion}=usePortfolio();
  const stages=paths[slug as keyof typeof paths];
  const [offline,toggle]=useState(false);
  const [position,set]=useState(0);
  const [paused,pause]=useState(false);
  const root=useRef<HTMLElement>(null);
  const [visible,show]=useState(false);
  useEffect(()=>{
    if(!root.current)return;
    const observer=new IntersectionObserver(([e])=>show(e.isIntersecting));
    observer.observe(root.current);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!stages||!visible||paused||reducedMotion||offline)return;
    const id=setInterval(()=>set(i=>(i+1)%stages.length),1500);
    return ()=>clearInterval(id);
  },[stages,visible,offline,paused,reducedMotion]);
  if(!stages)return null;
  const current=offline?1:position;
  return <section id="request-flow" ref={root} className="scroll-mt-28 liquid-glass space-y-4 rounded-3xl p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-bold">Request flow · Simulation</h2>
      <div className="flex flex-wrap gap-2">
        {slug==="pransetu"&&<button className="liquid-pill rounded-full px-4 py-2 text-sm font-semibold" onClick={()=>{set(1);toggle(!offline);pause(false)}}>{offline?"Restore connection":"Simulate network loss"}</button>}
        {!offline&&<button className="liquid-pill rounded-full px-4 py-2 text-sm" onClick={()=>reducedMotion?set((current+1)%stages.length):pause(!paused)}>{reducedMotion?"Next stage":paused?"Play":"Pause"}</button>}
      </div>
    </div>
    <ol className="flow-strip" data-running={!paused&&!offline&&!reducedMotion&&visible}>
      {stages.map((stage,i)=><li key={stage} aria-current={i===current?"step":undefined}>{stage.includes(" · ")?<span className="model-branches">{stage.split(" · ").map(model=><span key={model}>{model}</span>)}</span>:stage}</li>)}
    </ol>
    {slug==="pransetu"&&<p aria-live="polite" className="text-sm">{offline?"Offline · The SOS stays on this device until a network path returns.":"Online · The queued SOS can reach the command centre."}</p>}
  </section>
}

const steps=[
  ["Discover","Identify the user, the problem and what could go wrong."],
  ["Design","Map the data flow and decide where the system must handle failure."],
  ["Develop","Build a working path from the interface to storage."],
  ["Validate","Test edge cases, compare results and document limitations."],
  ["Deploy","Release the change, check the live experience and monitor failures."]
];
export function ProcessRail(){
  const ref=useRef<HTMLOListElement>(null);
  const [current,set]=useState(0);
  const {reducedMotion}=usePortfolio();
  useEffect(()=>{
    const el=ref.current;
    if(!el||reducedMotion)return;
    function update(){
      if(!el)return;
      const rect=el.getBoundingClientRect();
      const progress=(innerHeight*.8-rect.top)/(rect.height+innerHeight*.35);
      set(Math.min(4,Math.max(0,Math.floor(progress*5))));
    }
    update();
    window.addEventListener("scroll",update,{passive:true});
    return ()=>window.removeEventListener("scroll",update);
  },[reducedMotion]);
  return <ol className="process-rail" ref={ref}>
    {steps.map(([name,detail],i)=><li key={name} data-complete={i<=current||reducedMotion}>
      <button type="button" className="text-left font-semibold" aria-current={i===current?"step":undefined} onClick={()=>set(i)}>0{i+1} · {name}</button>
      <p className="mt-2 text-sm leading-relaxed">{detail}</p>
    </li>)}
  </ol>
}
