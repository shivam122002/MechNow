// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {afterEach,expect,it,vi} from "vitest";
import {Recovery,WidgetBoundary,RouteFailure} from "@/components/errors/Recovery";
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it.each(["denied","missing","server","maintenance","offline","unexpected"] as const)("offers recovery for %s",kind=>{
  render(<Recovery kind={kind}/>);
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(screen.getByRole("link",{name:"Return to MechNow"}).getAttribute("href")).toBe("/return-home");
});
it("retries without rendering raw errors",()=>{
  const retry=vi.fn();
  render(<RouteFailure error={new Error("private detail")} retry={retry}/>);
  expect(screen.queryByText("private detail")).toBeNull();
  fireEvent.click(screen.getByText("Try again"));
  expect(retry).toHaveBeenCalledOnce();
});
it("isolates and retries a widget failure",()=>{
  vi.spyOn(console,"error").mockImplementation(()=>{});
  let broken=true;
  function Widget(){if(broken)throw new Error("private");return <span>Recovered</span>;}
  render(<WidgetBoundary label="Messages"><Widget/></WidgetBoundary>);
  broken=false;
  fireEvent.click(screen.getByText("Try again"));
  expect(screen.getByText("Recovered")).toBeTruthy();
});

it("renders the root layout failure without exposing its cause",async()=>{
  const {default:GlobalError}=await import("@/app/global-error");
  const {renderToStaticMarkup}=await import("react-dom/server");
  const html=renderToStaticMarkup(<GlobalError error={Object.assign(new Error("private details"),{digest:"12345"})}/>);
  expect(html).toContain("Support reference 12345");
  expect(html).not.toContain("private details");
});
