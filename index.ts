import test from '@src/test.ts';

const [ action, sorted ] = process.argv.slice(2);

if (!action) throw new Error('Missing action');

if (action !== 'test') throw new Error(`Invalid action: ${action}. Expected 'test'.`)

test(sorted === 'sorted');