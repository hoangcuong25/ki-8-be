const express = require('express');
const router = express.Router();
const ProductModel = require('../models/ProductModel');
const CategoryModel = require('../models/CategoryModel');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { isLogin, authorizeRoles } = require('../middlewares/auth');

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'public/uploads'),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const fileName = Date.now() + '-' + Math.round(Math.random() * 1E9) + ext;
        cb(null, fileName);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype;
    if (allowedTypes.test(ext) && allowedTypes.test(mime)) cb(null, true);
    else cb(new Error('Only image files are allowed!'));
};

const upload = multer({ storage, fileFilter });

router.get('/', isLogin, async (req, res) => {
    try {
        const { category, keyword, sort } = req.query;
        let query = {};

        if (category && category !== 'all') query.category = category;
        if (keyword && keyword.trim() !== '')
            query.name = { $regex: keyword.trim(), $options: 'i' };

        let sortOption = {};
        if (sort === 'asc') sortOption.name = 1;
        else if (sort === 'desc') sortOption.name = -1;
        else sortOption._id = -1;

        const categories = await CategoryModel.find();
        const productList = await ProductModel.find(query)
            .populate('category')
            .sort(sortOption);

        res.render('product/index', {
            title: 'Product List',
            productList,
            categories,
            selectedCategory: category || 'all',
            keyword: keyword || '',
            sort: sort || '',
            user: req.session.user
        });
    } catch (err) {
        console.error('❌ Error loading product list:', err);
        res.status(500).send('Internal Server Error');
    }
});

router.get('/add', isLogin, authorizeRoles('admin'), async (req, res) => {
    try {
        const categories = await CategoryModel.find();
        res.render('product/add', { title: 'Add Product', categories });
    } catch (err) {
        console.error('❌ Error loading add form:', err);
        res.status(500).send('Error loading add form');
    }
});

router.post('/add', isLogin, authorizeRoles('admin'), upload.single('image'), async (req, res) => {
    try {
        const { name, price, category } = req.body;
        if (!name || !price || !category)
            return res.status(400).send('Missing required fields');

        const image = req.file ? req.file.filename : '';
        const newProduct = new ProductModel({ name, price, category, image });

        await newProduct.save();
        res.redirect('/product');
    } catch (err) {
        console.error('❌ Error adding product:', err);
        res.status(500).send('Error adding product');
    }
});

router.get('/edit/:id', isLogin, authorizeRoles('admin'), async (req, res) => {
    try {
        const product = await ProductModel.findById(req.params.id);
        const categories = await CategoryModel.find();

        if (!product) return res.status(404).send('Product not found');

        res.render('product/edit', {
            title: 'Edit Product',
            product,
            categories
        });
    } catch (err) {
        console.error('❌ Error loading edit form:', err);
        res.status(500).send('Error loading edit form');
    }
});

router.post('/edit/:id', isLogin, authorizeRoles('admin'), upload.single('image'), async (req, res) => {
    try {
        const { name, price, category } = req.body;
        const product = await ProductModel.findById(req.params.id);

        if (!product) return res.status(404).send('Product not found');

        if (req.file) {
            if (product.image) {
                const oldPath = path.join(__dirname, '../public/uploads', product.image);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            }
            product.image = req.file.filename;
        }

        product.name = name;
        product.price = price;
        product.category = category;

        await product.save();
        res.redirect('/product');
    } catch (err) {
        console.error('❌ Error updating product:', err);
        res.status(500).send('Error updating product');
    }
});

router.get('/delete/:id', isLogin, authorizeRoles('admin'), async (req, res) => {
    try {
        const product = await ProductModel.findById(req.params.id);
        if (!product) return res.status(404).send('Product not found');

        if (product.image) {
            const filePath = path.join(__dirname, '../public/uploads', product.image);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }

        await ProductModel.findByIdAndDelete(req.params.id);
        res.redirect('/product');
    } catch (err) {
        console.error('❌ Error deleting product:', err);
        res.status(500).send('Error deleting product');
    }
});

router.get('/api', async (req, res) => {
    try {
        const products = await ProductModel.find().populate('category');
        res.json({ success: true, count: products.length, data: products });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.delete('/api/:id', async (req, res) => {
    try {
        const product = await ProductModel.findById(req.params.id);
        if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

        // Xóa ảnh trong thư mục uploads
        if (product.image) {
            const filePath = path.join(__dirname, '../public/uploads', product.image);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }

        await ProductModel.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: '✅ Product deleted successfully' });
    } catch (err) {
        console.error('❌ Error deleting product via API:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

router.put('/api/:id', upload.single('image'), async (req, res) => {
    try {
        const { name, price, category } = req.body;
        const product = await ProductModel.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        // Nếu có ảnh mới => xóa ảnh cũ rồi cập nhật ảnh mới
        if (req.file) {
            if (product.image) {
                const oldPath = path.join(__dirname, '../public/uploads', product.image);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            }
            product.image = req.file.filename;
        }

        // Cập nhật thông tin khác
        if (name) product.name = name;
        if (price) product.price = price;
        if (category) product.category = category;

        await product.save();

        res.json({
            success: true,
            message: '✅ Product updated successfully',
            data: product
        });
    } catch (err) {
        console.error('❌ Error updating product via API:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/api', upload.single('image'), async (req, res) => {
    try {
        const { name, price, category } = req.body;

        // Kiểm tra dữ liệu đầu vào
        if (!name || !price || !category) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields (name, price, category)'
            });
        }

        // Lấy tên ảnh nếu có upload
        const image = req.file ? req.file.filename : '';

        // Tạo sản phẩm mới
        const newProduct = new ProductModel({
            name,
            price,
            category,
            image
        });

        await newProduct.save();

        res.status(201).json({
            success: true,
            message: '✅ Product added successfully',
            data: newProduct
        });
    } catch (err) {
        console.error('❌ Error adding product via API:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});


module.exports = router;
