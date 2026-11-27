require("dotenv/config");

const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { randomBytes, scrypt } = require("node:crypto");
const { promisify } = require("node:util");

const prisma = new PrismaClient({ adapter: new PrismaPg(process.env.DATABASE_URL) });
const scryptAsync = promisify(scrypt);
const password = process.env.SEED_PASSWORD ?? "Mailbox123!";

if (process.env.NODE_ENV === "production" && !process.env.SEED_PASSWORD) {
  throw new Error("SEED_PASSWORD is required when seeding production.");
}

const users = [
  { name: "Alice Admin", email: "admin@mailboxes.local", role: "ADMIN" },
  { name: "Chris Customer", email: "chris@mailboxes.local", role: "USER" },
  { name: "Dana Customer", email: "dana@mailboxes.local", role: "USER" },
  { name: "Mina Customer", email: "mina@mailboxes.local", role: "USER" },
  { name: "Sam Customer", email: "sam@mailboxes.local", role: "USER" },
];

async function hashPassword(value) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(value, salt, 64);

  return `scrypt$${salt}$${hash.toString("hex")}`;
}

async function main() {
  const hashedPassword = await hashPassword(password);

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      create: { ...user, password: hashedPassword, status: "ACTIVE" },
      update: { ...user, password: hashedPassword, status: "ACTIVE" },
    });
  }
}

main()
  .then(() => console.log("Seeded 1 admin and 4 customer users."))
  .finally(() => prisma.$disconnect());
