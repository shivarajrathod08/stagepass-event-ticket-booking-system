const { PrismaClient, Role } = require('@prisma/client');
const bcrypt = require('bcrypt');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

async function createAdmin() {
  const rawEmail = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = (process.env.ADMIN_NAME || 'StagePass Admin').trim();

  if (!rawEmail || !EMAIL_PATTERN.test(rawEmail.trim())) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }

  if (!password || !STRONG_PASSWORD_PATTERN.test(password)) {
    throw new Error(
      'ADMIN_PASSWORD must be 8-128 characters with uppercase, lowercase, number, and special character.',
    );
  }

  if (!name) {
    throw new Error('ADMIN_NAME must not be empty.');
  }

  const email = rawEmail.trim().toLowerCase();
  const prisma = new PrismaClient();

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await prisma.user.upsert({
      where: { email },
      update: {
        name,
        passwordHash,
        role: Role.ADMIN,
      },
      create: {
        name,
        email,
        passwordHash,
        role: Role.ADMIN,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    process.stdout.write(
      `Provisioned ADMIN account: ${admin.email} (${admin.id})\n`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin().catch((error) => {
  process.stderr.write(
    `Admin provisioning failed: ${error instanceof Error ? error.message : 'Unknown error'}\n`,
  );
  process.exit(1);
});
