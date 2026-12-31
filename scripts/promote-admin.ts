// Usage: npm run admin:promote -- you@example.com            (make someone an admin)
//        npm run admin:promote -- you@example.com --remove   (back to a normal user)
import { closeDb, db } from "../src/lib/db";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const role = process.argv.includes("--remove") ? "user" : "admin";
  if (!email?.includes("@")) throw new Error("Usage: npm run admin:promote -- you@example.com");

  const people = await db.rows<{ id: string; email: string }>("select id, email from profiles where lower(email) = ?", [email]);
  if (people.length !== 1) throw new Error(people.length ? "More than one account has this email." : `No account found for ${email}. Sign in on the website once with this Google account, then run this again.`);
  await db.run("update profiles set role = ? where id = ?", [role, people[0].id]);
  console.log(`${people[0].email} now has the role "${role}".`);
}

main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(closeDb);
