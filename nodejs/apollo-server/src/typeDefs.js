const fs = require('fs');
const path = require('path');

const schemaPath = path.join(__dirname, '../../../schema/schema.graphql');
const typeDefs = fs.readFileSync(schemaPath, 'utf8');

module.exports = typeDefs;