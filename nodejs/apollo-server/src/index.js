const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express5');
const { ApolloServerPluginDrainHttpServer } = require('@apollo/server/plugin/drainHttpServer');
const express = require('express');
const http = require('http');
const cors = require('cors');
const typeDefs = require('./typeDefs');
const resolvers = require('./resolvers');

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    introspection: true,
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
  });

  await server.start();

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', server: 'apollo-server' });
  });

  // GraphQL endpoint
  app.use(
    '/graphql',
    cors(),
    express.json(),
    expressMiddleware(server)
  );

  const port = process.env.PORT || 8000;
  await new Promise((resolve) => httpServer.listen({ port }, resolve));
  
  console.log(`🚀 Apollo Server ready at http://localhost:${port}/graphql`);
  console.log(`📊 GraphQL Playground available at http://localhost:${port}/graphql`);
  console.log(`💚 Health check available at http://localhost:${port}/health`);
}

startServer().catch(error => {
  console.error('Error starting server:', error);
  process.exit(1);
});