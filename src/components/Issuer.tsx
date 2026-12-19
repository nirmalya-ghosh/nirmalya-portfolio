import Image from "next/image";
import { Award } from "lucide-react";

// Monochrome provider marks from Simple Icons 11.15.0, licensed under CC0.
const marks = ["googlecloud","google","oracle","amazonaws","nasa","intel","linkedin","databricks","geeksforgeeks","hackerrank","nvidia","ibm","microsoft","qualcomm","leetcode"];

export function Issuer({name}:{name:string}) {
  const normalized=name.toLowerCase().replaceAll(" ","").replace(/^aws/,"amazonaws").replace(/^gdg/,"google");
  const mark=marks.find(key=>normalized.startsWith(key));
  return <span className="flex min-w-0 items-center gap-2 text-xs font-semibold">
    {mark?<Image src={"/issuers/"+mark+".svg"} alt="" width={24} height={24} className="size-6 shrink-0 rounded-md bg-white/85 p-1"/>:<Award size={18}/>}
    <span className="truncate">{name}</span>
  </span>;
}
