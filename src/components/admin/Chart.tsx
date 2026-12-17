import type {Row} from "@/server/admin";
import {caption} from "./Table";

function csv(value:string){
  const text=String(value??"");
  return '"'+(/^\s*[=+@-]/.test(text)?"'":"")+text.replaceAll('"','""')+'"';
}

export function Chart({items,title}:{items:Row[];title:string}){
  if(!items.length)return null;
  const [label,...series]=Object.keys(items[0]);
  const values=label==="month"?items.slice().reverse():items;
  const max=Math.max(1,...values.flatMap(row=>series.map(k=>Number(row[k]))));
  const colors=["#00866A","#12304A"];
  const columns=[label,...series];
  const data=[columns.map(caption),...values.map(row=>columns.map(k=>row[k]))].map(row=>row.map(csv).join(",")).join("\r\n");
  return <div className="space-y-4 p-5">
    <div className="flex flex-wrap items-center gap-3 text-sm">
      {series.map((key,i)=><span key={key}><span style={{backgroundColor:colors[i]}} className="mr-1 inline-block size-3 rounded-sm"/>{caption(key)}</span>)}
      <a className="ml-auto font-bold text-brand-700" download={title.toLowerCase().replaceAll(" ","-")+".csv"} href={"data:text/csv;charset=utf-8,%EF%BB%BF"+encodeURIComponent(data)}>Export CSV</a>
    </div>
    <div className="space-y-2">
      {values.map((row,i)=><div key={i} className="grid grid-cols-[minmax(5rem,28%)_minmax(0,1fr)] items-center gap-2 text-xs">
        <span>{row[label]||"Unspecified"}</span>
        <div className="min-w-0">{series.map((k,j)=><div key={k} className="group relative flex items-center gap-2">
          <svg tabIndex={0} className="h-4 w-0 min-w-0 flex-1" role="img" aria-label={caption(k)+" "+row[k]}>
            
            <rect y="2" height="12" rx="3" fill={colors[j]} width={Number(row[k])*100/max+"%"}/>
          </svg><span className="pointer-events-none absolute bottom-full left-0 z-10 hidden rounded bg-ink p-2 text-white group-hover:block group-focus-within:block">{row[label]} · {caption(k)} · {row[k]}</span><span className="min-w-8 text-right tabular-nums">{row[k]}</span>
        </div>)}</div>
      </div>)}
    </div>
  </div>;
}
