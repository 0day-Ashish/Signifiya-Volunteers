import "dotenv/config";
import bcrypt from "bcrypt";
import { prisma } from "../server/db";

async function main() {
  const admins: { email: string; password: string; name: string }[] = [];
  for (let i = 1; i <= 50; i++) {
    const email = process.env[`ADMIN_${i}_EMAIL`]?.trim();
    const password = process.env[`ADMIN_${i}_PASSWORD`];
    const name = process.env[`ADMIN_${i}_NAME`]?.trim();
    if (email && password && name) admins.push({ email, password, name });
  }
  if (admins.length === 0) {
    console.error("Set at least ADMIN_1_EMAIL, ADMIN_1_PASSWORD, ADMIN_1_NAME in .env");
    process.exit(1);
  }

  for (const a of admins) {
    const passwordHash = await bcrypt.hash(a.password, 10);
    await prisma.admin.upsert({
      where: { email: a.email },
      create: { email: a.email, passwordHash, name: a.name },
      update: { passwordHash, name: a.name },
    });
    console.log(`Seeded admin: ${a.email}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
