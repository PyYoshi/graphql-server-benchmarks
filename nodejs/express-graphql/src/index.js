const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const { schema, root } = require('./schema');

const app = express();
const port = process.env.PORT || 8002;

app.use('/graphql', graphqlHTTP({
  schema: schema,
  rootValue: root,
  graphiql: true,
  customFormatErrorFn: (error) => ({
    message: error.message,
    locations: error.locations,
    stack: error.stack ? error.stack.split('\n') : [],
    path: error.path,
  })
}));

app.get('/', (req, res) => {
  res.json({
    message: 'Express + express-graphql server is running',
    graphql: '/graphql',
    playground: '/graphql (GraphiQL)'
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', server: 'express-graphql' });
});

app.listen(port, () => {
  console.log(`🚀 Express + express-graphql server ready at http://localhost:${port}/graphql`);
  console.log(`📊 GraphiQL available at http://localhost:${port}/graphql`);
});