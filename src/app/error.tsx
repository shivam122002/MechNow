"use client";
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="panel"><p role="alert">This page could not load.</p><button onClick={reset}>Try again</button></main>}
