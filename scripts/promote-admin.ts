// Usage: npm run admin:promote -- you@example.com            (make someone an admin)
//        npm run admin:promote -- you@example.com --remove   (back to a normal user)
import { projectHost, supabase } from "./client";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const role = process.argv.includes("--remove") ? "user" : "admin";
  if (!email?.includes("@")) throw new Error("Usage: npm run admin:promote -- you@example.com");

  const { data, error } = await supabase.from("profiles").select("id, email, role").ilike("email", email.replace(/[\\%_]/g, "\\$&"));
  if (error) throw new Error(error.message);
  if (data.length !== 1) throw new Error(data.length ? "More than one account has this email." : `No account found for ${email}. Sign in on the website once with this Google account, then run this again.`);
  const update = await supabase.from("profiles").update({ role }).eq("id", data[0].id);
  if (update.error) throw new Error(update.error.message);
  console.log(`${data[0].email} now has the role "${role}" on ${projectHost}.`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
