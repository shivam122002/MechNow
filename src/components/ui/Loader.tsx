import { Wrench } from "lucide-react";
import "./loader.css";

function Mechanism(){
  return <svg className="mn-drive" viewBox="-50 -50 100 100" aria-hidden="true">
    <g className="mn-gear" fill="currentColor">
      {Array.from({length:12},(_,i)=><path key={i} transform={`rotate(${i*30})`} d="M-8-36 -6-46 Q-6-48-4-48 H4 Q6-48 6-46 L8-36Z"/>)}
      <circle r="34" fill="none" stroke="currentColor" strokeWidth="11"/>
    </g>
    <g className="mn-tool"><Wrench x="-22" y="-22" width="44" height="44" strokeWidth={2.5}/></g>
  </svg>;
}

type Props = {label?:string};
export function ButtonLoader(){
  return <span className="mn-button" role="status"><Mechanism/><span className="sr-only">Working…</span></span>;
}
export function InlineLoader({label="Loading…"}:Props){
  return <span role="status" className="mn-inline"><Mechanism/>{label}</span>;
}
export function SectionLoader({label}:Props){
  return <div className="grid min-h-28 place-items-center p-4"><InlineLoader label={label}/></div>;
}
export function ContentSkeleton(){
  return <div aria-hidden="true" className="mn-skeleton">
    {[0,1,2].map(i=><div key={i}><i/><span/><span/></div>)}
  </div>;
}
function Signature({full=false,label}:Props & {full?:boolean}){
  return <div className={full?"mn-signature mn-full":"mn-signature"} role="status">
    <Mechanism/>
    <strong aria-hidden="true">MechNow</strong>
    <div className="mn-rail" aria-hidden="true"/>
    <span className={full?"sr-only":"text-sm"}>{label}</span>
    {!full && <ContentSkeleton/>}
  </div>;
}
export function FullScreenLoader(){return <Signature full label="Loading MechNow…"/>}
export function PageLoader({label="Loading your workspace…"}:Props){return <Signature label={label}/>}
