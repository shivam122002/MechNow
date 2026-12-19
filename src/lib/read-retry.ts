/** One bounded retry for transient reads only. Never pass mutations here. */
export async function readWithRetry(url:string, signal:AbortSignal){
  const first=await fetch(url,{cache:"no-store",signal});
  if(![502,503,504].includes(first.status)||first.headers.has("Retry-After"))return first;
  await first.body?.cancel();
  await new Promise<void>((resolve,reject)=>{
    signal.throwIfAborted();
    const timer=setTimeout(()=>{signal.removeEventListener("abort",stop);resolve();},300+Math.random()*300);
    function stop(){clearTimeout(timer);reject(signal.reason);}
    signal.addEventListener("abort",stop,{once:true});
  });
  return fetch(url,{cache:"no-store",signal});
}
