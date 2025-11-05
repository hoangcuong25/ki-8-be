var mongoose = require('mongoose');
var ProductSchema = new mongoose.Schema({
    name: String,
    price: Number,
    image: String, // viết thường (trùng DB)
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'category' } // viết thường
});
var ProductModel = mongoose.model('product', ProductSchema, 'product');
module.exports = ProductModel;
