import nodemailer from "nodemailer";

export function smtpTransport(){
  const host=process.env.SMTP_HOST?.trim();
  const port=Number(process.env.SMTP_PORT);
  const user=process.env.SMTP_USER?.trim();
  const pass=process.env.SMTP_PASS;
  if(!host||!user||!pass||!Number.isInteger(port)||port<1||port>65535)
    throw new Error("Incomplete SMTP configuration");
  return nodemailer.createTransport({
    host,port,secure:port===465,requireTLS:true,
    auth:{user,pass},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000,
    disableFileAccess:true,disableUrlAccess:true,
  });
}

export async function sendAccountMail(to:string,url:string,subject:string){
  const from=process.env.SMTP_FROM?.trim()||process.env.SMTP_USER?.trim();
  const transport=smtpTransport();
  try{
    const result=await transport.sendMail({from,to,subject,text:subject+"\n\n"+url+"\n\nIf you did not request this, ignore this email."});
    if(!result.accepted.length)throw new Error();
  }catch{
    throw new Error("SMTP account email delivery failed");
  }
}
