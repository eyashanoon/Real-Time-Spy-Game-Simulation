// Run with: npm run net
const { networkInterfaces } = require('os');

const nets = networkInterfaces();
const results = [];

for (const name of Object.keys(nets)) {
  for (const net of nets[name]) {
    if (net.family === 'IPv4' && !net.internal) {
      results.push({
        interface: name,
        address: net.address
      });
    }
  }
}

console.log('\n🌐 Your Network IP Addresses:');
console.log('===============================');
results.forEach(({ interface: iface, address }) => {
  console.log(`📡 ${iface}: ${address}`);
});
console.log('\n📝 Update client/.env with one of these IPs');
console.log('Example: VITE_SERVER_IP=192.168.1.100\n');