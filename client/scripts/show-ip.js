// Run with: npm run net
import { networkInterfaces } from 'os';

const nets = networkInterfaces();
const results = [];

for (const name of Object.keys(nets)) {
  for (const net of nets[name]) {
    // Skip internal and non-IPv4 addresses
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
console.log('\n📝 Copy one of these IPs to client/.env');
console.log('Example: VITE_SERVER_IP=192.168.1.100\n');