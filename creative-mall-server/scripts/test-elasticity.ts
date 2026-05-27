import { runElasticityUpdate } from '../src/services/elasticityCalculator';

async function main() {
  console.log('Running elasticity calculation...');
  try {
    const result = await runElasticityUpdate('default-baseline');
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error:', error);
  }
}

main().then(() => process.exit(0)).catch(() => process.exit(1));