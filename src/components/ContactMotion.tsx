"use client";
import { useEffect } from "react";
import { usePortfolio } from "./PortfolioProvider";

export function ContactMotion(){
  const {reducedMotion,isTouchDevice}=usePortfolio();
  useEffect(()=>{
    if(reducedMotion||isTouchDevice||!matchMedia("(hover:hover)").matches)return;
    const items=document.querySelectorAll<HTMLElement>('#contact a, #contact button:not([type="submit"]), #hero button[aria-label="Resume"], a[href="/resume/download"]');
    const reset=(el:HTMLElement)=>{el.style.translate=""};
    function move(event:PointerEvent){
      const el=event.currentTarget as HTMLElement;
      const r=el.getBoundingClientRect();
      const x=event.clientX-r.left-r.width/2, y=event.clientY-r.top-r.height/2;
      const scale=5/Math.max(45,Math.hypot(x,y));
      el.style.translate=x*scale+"px "+y*scale+"px";
    }
    function leave(event:PointerEvent){reset(event.currentTarget as HTMLElement)}
    items.forEach(el=>{
      el.classList.add("magnetic-link");
      el.addEventListener("pointermove",move);
      el.addEventListener("pointerleave",leave);
    });
    return ()=>items.forEach(el=>{
      el.removeEventListener("pointermove",move);
      el.removeEventListener("pointerleave",leave);
      el.classList.remove("magnetic-link");
      reset(el);
    });
  },[reducedMotion,isTouchDevice]);
  return null;
}
