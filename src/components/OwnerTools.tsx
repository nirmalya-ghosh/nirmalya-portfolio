"use client";
import dynamic from "next/dynamic";
import { usePortfolio } from "./PortfolioProvider";
const Studio=dynamic(()=>import("./OwnerInlineBar").then(m=>m.OwnerInlineBar),{ssr:false});
export function OwnerTools(){
 const {auth}=usePortfolio();
 return auth.authenticated?<Studio/>:null;
}