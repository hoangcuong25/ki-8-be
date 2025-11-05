const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const UserModel = require('../models/UserModel');

router.get('/register', (req, res) => {
    res.render('auth/register', { title: 'Register' });
});

router.post('/register', async (req, res) => {
    try {
        const { username, password, role } = req.body;

        const existingUser = await UserModel.findOne({ username });
        if (existingUser) {
            return res.render('auth/register', {
                error: '⚠ Username already exists!',
                title: 'Register',
                username
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new UserModel({
            username,
            password: hashedPassword,
            role: role || 'user', // Mặc định là user
        });

        await newUser.save();
        res.redirect('/auth/login');
    } catch (err) {
        console.error('Error registering user:', err);
        res.status(500).send('Error registering user');
    }
});

router.get('/login', (req, res) => {
    res.render('auth/login', { title: 'Login' });
});

router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const user = await UserModel.findOne({ username });
        if (!user) {
            return res.render('auth/login', {
                error: '⚠ User not found!',
                title: 'Login',
                username
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.render('auth/login', {
                error: '❌ Incorrect password!',
                title: 'Login',
                username
            });
        }

        // ✅ Lưu session
        req.session.user = {
            id: user._id,
            username: user.username,
            role: user.role
        };

        console.log('✅ User logged in:', req.session.user);
        res.redirect('/');
    } catch (err) {
        console.error('❌ Error logging in:', err);
        res.status(500).send('Error logging in');
    }
});

router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) console.error('❌ Error destroying session:', err);
        res.redirect('/auth/login');
    });
});

router.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await UserModel.findOne({ username });

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Incorrect password' });
        }

        res.json({
            success: true,
            message: '✅ Login successful',
            user: {
                id: user._id,
                username: user.username,
                role: user.role
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});


module.exports = router;
