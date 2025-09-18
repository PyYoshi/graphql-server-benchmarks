const express = require('express');
const { graphql } = require('graphql');
const { schema, root } = require('./schema');

const app = express();
const port = process.env.PORT || 8001;

app.use(express.json());

app.post('/graphql', async (req, res) => {
  try {
    const { query, variables, operationName } = req.body;
    
    const result = await graphql({
      schema,
      source: query,
      rootValue: root,
      variableValues: variables,
      operationName
    });
    
    res.json(result);
  } catch (error) {
    console.error('GraphQL execution error:', error);
    res.status(500).json({
      errors: [{ message: error.message }]
    });
  }
});

app.get('/graphql', (req, res) => {
  res.json({
    message: 'GraphQL.js server is running',
    endpoint: '/graphql',
    method: 'POST'
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', server: 'graphql-js' });
});

app.listen(port, () => {
  console.log(`🚀 GraphQL.js server ready at http://localhost:${port}/graphql`);
  console.log(`📊 Send POST requests to http://localhost:${port}/graphql`);
});