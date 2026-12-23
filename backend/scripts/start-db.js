import { MongoMemoryServer } from 'mongodb-memory-server';

const server = await MongoMemoryServer.create({
  instance: { port: 27017, ip: '127.0.0.1' },
});
console.log(`Database running at ${server.getUri()}`);
console.log('Keep this window open. Press Ctrl+C to stop.');

process.on('SIGINT', async () => {
  await server.stop();
  process.exit(0);
});