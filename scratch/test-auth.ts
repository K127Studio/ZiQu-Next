
import { fetchInternal } from './lib/api-utils';

async function test() {
    const data = await fetchInternal('/api/auth/session');
    console.log('Session data:', data);
}

test();
