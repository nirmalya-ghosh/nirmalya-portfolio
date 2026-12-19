import {ImageResponse} from "next/og";
import {readFile} from "node:fs/promises";
import {caseStudies,getCaseStudy} from "@/lib/showcase";
export function generateStaticParams(){return [{slug:"profile"},...caseStudies.map(({slug})=>({slug}))]}
export async function GET(_:Request,{params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const study=getCaseStudy(slug);
  if(!study&&slug!=="profile")return new Response(null,{status:404});
  const photo=await readFile(process.cwd()+"/public/nirmalya-cutout.png","base64");
  return new ImageResponse(<div style={{display:"flex",width:"100%",height:"100%",background:"linear-gradient(125deg,#041935,#184bb7)",color:"white",alignItems:"center"}}>
    <div style={{display:"flex",flexDirection:"column",paddingLeft:72,width:745}}>
      <div style={{fontSize:26,letterSpacing:4,color:"#76e7ff"}}>{study?"NIRMALYA GHOSH  /  CASE STUDY":"NIRMALYA GHOSH  /  PORTFOLIO"}</div>
      <div style={{fontSize:study && study.title.length>14?64:82,fontWeight:700,marginTop:44,letterSpacing:-3}}>{study?.title??"Nirmalya Ghosh"}</div>
      <div style={{fontSize:36,marginTop:16}}>{study?.field??"Cybersecurity, AI/ML and software engineering"}</div>
      <div style={{fontSize:24,marginTop:56,color:"#badeff"}}>{study?.stack.slice(0,3).join("  ·  ")??"KIIT University  ·  Computer Science"}</div>
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img alt="" width="610" height="492" style={{position:"absolute",right:-55,bottom:0}} src={"data:image/png;base64,"+photo}/>
  </div>,{width:1200,height:630});
}