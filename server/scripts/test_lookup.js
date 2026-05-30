const { lookupTariff } = require('../controllers/authController');

// Mock request and response
const runTest = async (testName, body) => {
  const req = { body };
  let jsonResponse = null;
  const res = {
    status: (code) => {
      return {
        json: (data) => {
          jsonResponse = { code, data };
        }
      };
    }
  };

  await lookupTariff(req, res);
  console.log(`Test [${testName}] input:`, JSON.stringify(body));
  console.log('Result:', JSON.stringify(jsonResponse));
  console.log('--------------------------------------------------');
};

async function main() {
  await runTest('Maharashtra state lookup', { state: 'Maharashtra' });
  await runTest('Karnataka state lookup', { state: 'Karnataka' });
  await runTest('Bengaluru city lookup', { city: 'Bengaluru' });
  await runTest('Noida city lookup', { city: 'Noida' });
  await runTest('Unknown location lookup', { state: 'Some place else' });
  await runTest('Empty lookup', {});
}

main();
