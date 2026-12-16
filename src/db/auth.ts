import { boolean, pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
const time = (name: string) => timestamp(name, {withTimezone:true});
const stamps = () => ({createdAt: time("created_at").defaultNow().notNull(), updatedAt: time("updated_at").defaultNow().notNull()});
export const role = pgEnum("user_role", ["CUSTOMER","MECHANIC","ADMIN"]);
export const user = pgTable("auth_user", {
 id:text("id").primaryKey(), email:text("email").unique().notNull(), name:text("name").notNull(),
 emailVerified:boolean("email_verified").default(false).notNull(), image:text("image"), mobile:text("mobile"), role:role("role").default("CUSTOMER").notNull(), ...stamps()
});
const owner = () => text("user_id").notNull().references(()=>user.id,{onDelete:"cascade"});
export const session = pgTable("auth_session", {
 id:text("id").primaryKey(), userId:owner(), token:text("token").unique().notNull(), expiresAt:time("expires_at").notNull(),
 ipAddress:text("ip_address"), userAgent:text("user_agent"), ...stamps()
});
export const account = pgTable("auth_account", {
 id:text("id").primaryKey(), userId:owner(), providerId:text("provider_id").notNull(), accountId:text("account_id").notNull(),
 password:text("password"), accessToken:text("access_token"), refreshToken:text("refresh_token"), idToken:text("id_token"),
 accessTokenExpiresAt:time("access_token_expires_at"),refreshTokenExpiresAt:time("refresh_token_expires_at"),scope:text("scope"), ...stamps()
});
export const verification = pgTable("auth_verification",{id:text("id").primaryKey(),identifier:text("identifier").notNull(),value:text("value").notNull(),expiresAt:time("expires_at").notNull(),...stamps()});
