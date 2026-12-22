import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { loadEnvConfig } from "@next/env";
import { and, eq, inArray, sql } from "drizzle-orm";
import sharp from "sharp";
import { applicationOptions } from "../src/lib/admin-actions";
import { point } from "../src/lib/distance";
import { types } from "../src/lib/catalog";
import { account, audit, decisions, profiles, serviceCategories, user } from "../src/db/schema";

// Synthetic service addresses near city centres. No customer or workshop data.
const cities = [
  ["Mumbai","Maharashtra","400001",18.934,72.836],
  ["Pune","Maharashtra","411001",18.527,73.874],
  ["Nashik","Maharashtra","422001",19.998,73.79],
  ["Nagpur","Maharashtra","440001",21.154,79.078],
  ["Indore","Madhya Pradesh","452001",22.714,75.876],
  ["Bhopal","Madhya Pradesh","462001",23.261,77.403],
  ["Ujjain","Madhya Pradesh","456001",23.183,75.776],
  ["Mandsaur","Madhya Pradesh","458001",24.071,75.071],
  ["Delhi","Delhi","110001",28.631,77.217],
  ["Jaipur","Rajasthan","302001",26.919,75.813],
  ["Jodhpur","Rajasthan","342001",26.282,73.021],
  ["Ahmedabad","Gujarat","380001",23.026,72.585],
  ["Surat","Gujarat","395003",21.201,72.833],
  ["Vadodara","Gujarat","390001",22.302,73.204],
  ["Bengaluru","Karnataka","560001",12.981,77.596],
  ["Mysuru","Karnataka","570001",12.31,76.653],
  ["Chennai","Tamil Nadu","600001",13.095,80.286],
  ["Coimbatore","Tamil Nadu","641001",10.995,76.961],
  ["Hyderabad","Telangana","500001",17.391,78.474],
  ["Visakhapatnam","Andhra Pradesh","530001",17.705,83.298],
  ["Kolkata","West Bengal","700001",22.573,88.347],
  ["Lucknow","Uttar Pradesh","226001",26.851,80.945],
  ["Kanpur","Uttar Pradesh","208001",26.469,80.354],
  ["Patna","Bihar","800001",25.611,85.137],
  ["Ranchi","Jharkhand","834001",23.369,85.326],
] as const;
const first="Aarav Rohan Aditya Vivek Anil Kabir Vishal Deepak Arjun Karan Nikhil Ravi Aman Gaurav Dev Rohit Ishan Sameer Manish Rahul Akash Mohan Rishi Rajesh Sunil Aditi Neha Kavya Divya Priya Sneha Riya Pooja Nisha Ananya Meera Nandini Simran Varsha Preeti Anjali Isha Tanvi Kirti Sakshi Jaya Swati Diya Rekha Pallavi".split(" ");
const last="Shah Joshi Patil Deshmukh Jain Verma Sharma Rathore Gupta Singh Mehta Patel Desai Trivedi Rao Gowda Rajan Kumar Reddy Naidu Sen Mishra Yadav Sinha Das".split(" ");
const skills=[
  ["General Repair","Vehicle Maintenance","Oil Change"],
  ["Engine Repair","General Repair","Brake Repair"],
  ["Electrical Issues","Battery Problems","AC Repair"],
  ["Tyre Puncture","Emergency Assistance","Towing"],
  ["Brake Repair","Vehicle Maintenance","Oil Change"],
];
const roles=["MECHANIC","CUSTOMER","ADMIN"] as const;
const digest=(s:string)=>createHash("sha256").update(s).digest("hex");
const inventory=["docs/TEST_ACCOUNTS.md","test-accounts.csv"];
const fixtures=roles.flatMap((role,r)=>Array.from({length:r===2?3:50},(_,i)=>{
  const email="mnqa."+role.toLowerCase()+String(i+1).padStart(2,"0")+"@yopmail.com";
  const id="mnqa"+digest(email).slice(0,28);
  const [city,state,postalCode,lat,lng]=cities[i%25];
  const shift=(i<25?-1:1)*(r+1)*0.002;
  const coords=(lat+shift).toFixed(5)+","+(lng-shift).toFixed(5);
  const name=first[(i+17*r)%50]+" "+last[(i+7*r)%25];
  const mobile="+91900000"+String(1000+r*50+i);
  const address=(10+i)+", "+(r===0?"Workshop Lane":"Garden Enclave")+", "+city+", "+state+" "+postalCode+", India";
  const mechanic=r===0;
  const pending=mechanic && i>=45;
  const services=skills[(i+Math.floor(i/25))%skills.length];
  const vehicles=services.includes("AC Repair")?["Car"]:i%2?["Car","Truck"]:["Bike","Scooter","Car"];
  const data:Record<string,string>={city,state,postalCode,country:"India",address,location:city,point:coords};
  if(mechanic)Object.assign(data,{business:last[i%25]+(i<25?" Auto Care":" Roadside Motors"),
    detail:address,type:types[i%3],years:String(2+i%20),specialization:services[0],
    services:services.join(", "),vehicles:vehicles.join(", "),radius:String(8+i%12)});
  return {id,email,role,name,mobile,data,mechanic,pending,online:mechanic&&i<35,services,vehicles};
}));

async function avatar(text:string){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#12304A"/><circle cx="64" cy="64" r="55" fill="#00775F"/><text x="64" y="79" text-anchor="middle" fill="white" font-size="38" font-family="Arial">'+text+'</text></svg>';
  return "data:image/png;base64,"+(await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}

async function main(){
  assert(process.env.NODE_ENV!=="production" && !process.env.VERCEL && !process.env.RENDER,"local execution only");
  loadEnvConfig(process.cwd(),true);
  const url=new URL(process.env.DATABASE_URL!);
  const fingerprint=digest(url.host+url.pathname).slice(0,12);
  assert(["development","test",undefined].includes(process.env.NODE_ENV));
  assert(url.hostname.endsWith(".neon.tech") && url.pathname==="/MechNow_db" &&
    fingerprint==="0ef34f7d6b7c" && process.argv[2]==="--confirm-test="+fingerprint,"unconfirmed test database");
  assert([...url.searchParams.keys()].every(k=>["sslmode","channel_binding"].includes(k)));
  url.searchParams.set("sslmode","verify-full");
  process.env.DATABASE_URL=url.href;
  const password=process.env.MECHNOW_SEED_PASSWORD;
  assert(password && /^[a-zA-Z0-9][a-zA-Z0-9@!._-]{9,63}$/.test(password),"supply the test password privately");
  for(const path of inventory) execFileSync("git",["check-ignore","--",path],{stdio:"ignore"});
  const {getDatabase}=await import("../src/db");
  const db=getDatabase();
  try {
    const {hash,verify}=(await (await import("../src/server/auth")).auth().$context).password;
    const ids=fixtures.map(f=>f.id);
    const emails=fixtures.map(f=>f.email);
    assert.equal(new Set(emails).size,103);
    const actors=fixtures.filter(f=>f.role==="ADMIN");
    const existing=await db.select({id:user.id}).from(user).where(inArray(user.id,ids));
    const known=new Set(existing.map(u=>u.id));
    const fresh=fixtures.filter(f=>!known.has(f.id));
    const credentials:(typeof account.$inferInsert)[]=[];
    const images=new Map<string,string>();
    for(const f of fresh){
      credentials.push({id:f.id,userId:f.id,accountId:f.id,providerId:"credential",password:await hash(password)});
      if(f.role!=="ADMIN")images.set(f.id,await avatar(f.name.split(" ").map(p=>p[0]).join("")));
    }
    const proof=await avatar("TEST");
    const inserted=await db.transaction(async tx=>{
      const check=await tx.execute(sql`select current_database() as db,pg_advisory_xact_lock(481505)`);
      assert.equal(check.rows[0].db,"MechNow_db");
      const catalog=await tx.select().from(serviceCategories).where(eq(serviceCategories.active,true));
      for(const f of fixtures.filter(f=>f.mechanic))for(const name of f.services)
        assert(catalog.some(c=>c.name===name&&f.vehicles.every(t=>c.types.includes(t))),"unsupported catalogue");
      const prior=await tx.select().from(user).where(inArray(sql`lower(${user.email})`,emails));
      const skip=new Set(prior.map(u=>u.id));
      for(const row of prior){
        assert(fixtures.some(f=>f.id===row.id&&f.email===row.email&&f.role===row.role),"pre-existing email collision, no changes");
      }
      const create=fresh.filter(f=>!skip.has(f.id));
      if(create.length){
        await tx.insert(user).values(create.map(({id,email,name,mobile,role})=>({id,email,name,mobile,role,emailVerified:true})));
        await tx.insert(account).values(credentials.filter(c=>!skip.has(c.id)));
        const people=create.filter(f=>f.role!=="ADMIN");
        if(people.length)await tx.insert(profiles).values(people.map(f=>({
          id:f.id,data:f.data,step:f.mechanic?8:4,state:f.mechanic?"PENDING_VERIFICATION" as const:"COMPLETE" as const,
          submitted:f.mechanic?new Date():null,
          files:{photo:images.get(f.id)!,...(f.mechanic?{identity:proof,support:proof}:{})}
        })));
        const approved=create.filter(f=>f.mechanic&&!f.pending);
        if(approved.length){
          assert(applicationOptions("PENDING_VERIFICATION").includes("APPROVED"));
          const note="Synthetic QA approval - test documents only";
          const actor=actors[0].id;
          const changed=await tx.update(profiles).set({state:"APPROVED",revision:1,note})
            .where(and(inArray(profiles.id,approved.map(f=>f.id)),eq(profiles.state,"PENDING_VERIFICATION"))).returning({id:profiles.id});
          assert.equal(changed.length,approved.length);
          await tx.insert(decisions).values(approved.map(f=>({actor,applicant:f.id,state:"APPROVED" as const,note})));
          await tx.insert(audit).values(approved.map(f=>({actor,entity:"applications",target:f.id,action:"APPROVED",note})));
          const online=approved.filter(f=>f.online);
          if(online.length)await tx.update(profiles).set({online:true}).where(inArray(profiles.id,online.map(f=>f.id)));
        }
      }
      return new Set(create.map(f=>f.id));
    });
    const rows=await db.select({id:user.id,email:user.email,role:user.role,verified:user.emailVerified,
      hash:account.password,profile:profiles.id,data:profiles.data,state:profiles.state,online:profiles.online})
      .from(user).innerJoin(account,and(eq(account.userId,user.id),eq(account.providerId,"credential"),eq(account.accountId,user.id)))
      .leftJoin(profiles,eq(user.id,profiles.id)).where(inArray(user.id,ids));
    assert.equal(rows.length,103);
    const pins=new Set<string>();
    for(const f of fixtures){
      const row=rows.find(r=>r.id===f.id);
      assert(row && row.email===f.email && row.role===f.role && row.verified && row.hash);
      assert(await verify({hash:row.hash,password}),"existing password mismatch, no password reset");
      if(f.role==="ADMIN"){assert.equal(row.profile,null);continue;}
      assert(row.profile===row.id && row.data && point(row.data.point));
      pins.add(row.data.point);
      if(inserted.has(f.id)){
        assert.equal(row.state,f.mechanic?f.pending?"PENDING_VERIFICATION":"APPROVED":"COMPLETE");
        assert.equal(row.online,f.online);
      }
    }
    assert.equal(pins.size,100);
    const {discover}=await import("../src/server/customer");
    const results=await discover({});
    const visible=results.filter(r=>ids.includes(r.id));
    const eligible=rows.filter(r=>r.role==="MECHANIC"&&r.state==="APPROVED"&&r.online);
    assert.equal(visible.length,eligible.length);
    assert(eligible.every(r=>visible.some(v=>v.id===r.id&&v.coords&&v.skills.length)));
    const columns=["Name","Email","Password","Role","City","State","AccountId","CreationStatus"];
    const records=fixtures.map(f=>[f.name,f.email,password,f.role,f.data.city,f.data.state,f.id,inserted.has(f.id)?"Created":"Pre-existing"]);
    const table=[columns,columns.map(()=>"---"),...records].map(r=>"| "+r.join(" | ")+" |").join("\n");
    writeFileSync(inventory[0],"# MechNow isolated QA accounts\n\nPrivate test credentials. AccountId is also the customer or mechanic profile ID. Admin city is an inventory label only.\n\n"+table+"\n",{mode:0o600});
    writeFileSync(inventory[1],[columns,...records].map(r=>r.join(",")).join("\r\n")+"\r\n",{mode:0o600});
    console.table(roles.map(role=>{
      const group=fixtures.filter(f=>f.role===role);
      const created=group.filter(f=>inserted.has(f.id)).length;
      return {role,created,skipped:group.length-created,verified:group.length};
    }));
    console.log("Verified profiles:",pins.size,"Visible mechanics:",visible.length,"Cities:",cities.length);
  } finally {await db.$client.end();}
}
main().catch((err:unknown)=>{
  const error=err as {code?:string;cause?:{code?:string};stack?:string};
  const code=error.cause?.code??error.code??"UNKNOWN";
  console.error("Seed stopped",/^[A-Z0-9_]+$/.test(code)?code:"UNKNOWN",
    error.stack?.match(/seed-test-accounts.ts:\d+:\d+/)?.[0]??"Check target, configuration and test password.");
  process.exitCode=1;
});
