const pool = require('../config/db');
const { seedPayments } = require('./seedData');

const runSeed = async () => {
    try {
        console.log('Starting payment seeding...');

        await seedPayments();

        console.log('Payment seeding finished successfully!');

    } catch (error) {
        console.error('Seeding failed:', error.message);
        process.exitCode = 1;

    } finally {
        await pool.end();
        console.log('Database connection closed.');
    }
};

runSeed();