// One-time migration: update existing applicantId and staffId to 9-char format
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();

function generate9CharId(prefix, existingSet) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id;
  do {
    id = prefix;
    for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
  } while (existingSet.has(id));
  return id;
}

async function migrate() {
  console.log('Starting ID migration...\n');

  // Get all users
  const users = await prisma.user.findMany();
  const existingApplicantIds = new Set(users.map(u => u.applicantId).filter(Boolean));
  const existingStaffIdsSet = new Set(users.map(u => u.staffId).filter(Boolean));

  console.log(`Found ${users.length} users`);
  console.log(`Existing applicantIds: ${existingApplicantIds.size}`);
  console.log(`Existing staffIds: ${existingStaffIdsSet.size}\n`);

  // Step 1: Fix duplicate staffIds
  const staffIdCount = {};
  for (const u of users) {
    if (u.staffId) {
      staffIdCount[u.staffId] = (staffIdCount[u.staffId] || 0) + 1;
    }
  }
  let fixedDups = 0;
  for (const u of users) {
    if (u.staffId && staffIdCount[u.staffId] > 1) {
      const newId = generate9CharId('MEN', existingStaffIdsSet);
      await prisma.user.update({ where: { id: u.id }, data: { staffId: newId } });
      existingStaffIdsSet.add(newId);
      console.log(`  Duplicate: ${u.email}: ${u.staffId} -> ${newId}`);
      fixedDups++;
    }
  }
  if (fixedDups) console.log(`\nFixed ${fixedDups} duplicate staffIds.\n`);

  // Rebuild set after dedup
  const usersAfterDedup = await prisma.user.findMany();
  const existingStaffIds = new Set(usersAfterDedup.map(u => u.staffId).filter(Boolean));

  let migrated = 0;

  for (const user of usersAfterDedup) {
    const updates = {};

    // Migrate applicantId to 9-char INT prefix
    if (user.applicantId && user.applicantId.length !== 9) {
      const newId = generate9CharId('INT', existingApplicantIds);
      updates.applicantId = newId;
      existingApplicantIds.add(newId);
      console.log(`  Intern ${user.email}: ${user.applicantId} -> ${newId}`);
    }

    // Migrate staffId to 9-char MEN prefix
    if (user.staffId && user.staffId.length !== 9) {
      const newId = generate9CharId('MEN', existingStaffIds);
      updates.staffId = newId;
      existingStaffIds.add(newId);
      console.log(`  Mentor ${user.email}: ${user.staffId} -> ${newId}`);
    }

    if (Object.keys(updates).length) {
      await prisma.user.update({ where: { id: user.id }, data: updates });
      migrated++;
    }
  }

  console.log(`\nMigrated ${migrated} users.`);

  // Also normalize staffIds in batches.json
  const batchPath = path.resolve(__dirname, '../../applicant-portal/batches.json');
  if (fs.existsSync(batchPath)) {
    let batchData = fs.readFileSync(batchPath, 'utf-8');
    const batchBak = batchData;
    // Replace any non-MEN-prefixed staffId with proper MEN prefix
    batchData = batchData.replace(/"staffId":\s*"([^"]+)"/g, (match, id) => {
      if (!id.startsWith('MEN')) {
        const newId = generate9CharId('MEN', existingStaffIds);
        existingStaffIds.add(newId);
        console.log(`  batches.json: ${id} -> ${newId}`);
        return `"staffId": "${newId}"`;
      }
      return match;
    });
    if (batchData !== batchBak) {
      fs.writeFileSync(batchPath, batchData, 'utf-8');
      console.log('  batches.json updated.');
    }
  }

  await prisma.$disconnect();
}

migrate().catch(e => {
  console.error('Migration failed:', e);
  process.exit(1);
});
