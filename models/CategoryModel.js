var mongoose = require('mongoose');

var CategorySchema = new mongoose.Schema({
    name: String,
    description: String
});

var CategoryModel = mongoose.model('category', CategorySchema, 'category');
module.exports = CategoryModel;