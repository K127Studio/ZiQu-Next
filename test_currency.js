async function testCurrency() {
    const baseUrl = 'http://localhost:3000/api/subscription';
    
    const currencies = ['usd', 'eur', 'cny'];
    
    for (const curr of currencies) {
        try {
            const res = await fetch(`${baseUrl}?currency=${curr}`);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const data = await res.json();
            console.log(`\n--- Currency: ${curr.toUpperCase()} ---`);
            data.forEach(plan => {
                console.log(`Plan: ${plan.name}`);
                console.log(`Monthly: ${plan.priceMonthly}`);
                console.log(`Annual: ${plan.priceAnnual}`);
            });
        } catch (err) {
            console.error(`Error fetching for ${curr}:`, err.message);
        }
    }
}

testCurrency();
