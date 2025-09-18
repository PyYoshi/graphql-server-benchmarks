const fs = require('fs');
const path = require('path');

const loadJsonData = (filename) => {
  const filePath = path.join(__dirname, '../../../data', filename);
  const data = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(data);
};

const users = loadJsonData('users.json');
const posts = loadJsonData('posts.json');
const comments = loadJsonData('comments.json');

const findById = (data, id) => data.find(item => item.id === id);
const findByIds = (data, ids) => data.filter(item => ids.includes(item.id));
const findByField = (data, field, value) => data.filter(item => item[field] === value);

const paginate = (data, limit = 10, offset = 0) => {
  const start = offset;
  const end = start + limit;
  return data.slice(start, end);
};

module.exports = {
  users,
  posts,
  comments,
  findById,
  findByIds,
  findByField,
  paginate
};