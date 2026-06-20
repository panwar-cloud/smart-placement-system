const bcrypt = require('bcryptjs');

const seedHash = '$2b$10$vI8aWBnd2M8c./hKkZqjM.oP9wG28aI1F3iXm6G9s6Z0Kz/fB/832';
const ramHash = '$2a$10$Esu.zLPTpCejkOnA4I.Xhukeqi5G/SzDRynr/.GW59Dm4Hex4PDaC';

const passwordsToTest = ['password123', 'Password123', 'ram123', 'ram', 'Ram', '123456'];

async function run() {
  console.log('Testing seed hash:');
  for (const pw of passwordsToTest) {
    const match = await bcrypt.compare(pw, seedHash);
    console.log(`  "${pw}": ${match}`);
  }

  console.log('\nTesting Ram hash:');
  for (const pw of passwordsToTest) {
    const match = await bcrypt.compare(pw, ramHash);
    console.log(`  "${pw}": ${match}`);
  }
}

run();
