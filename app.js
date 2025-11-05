// ====== Import thư viện ======
var mongoose = require('mongoose');
var database = 'mongodb://localhost:27017/web';

var bodyParser = require('body-parser');
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var hbs = require('hbs');
var session = require('express-session');
var cors = require('cors');

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var categoryRouter = require('./routes/category');
var productRouter = require('./routes/product');
var authRouter = require('./routes/auth');

var app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

mongoose.connect(database, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ Failed to connect to MongoDB', err));

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'hbs');

hbs.registerPartials(path.join(__dirname, '/views/component'));

hbs.registerHelper('eq', (a, b) => a == b);

hbs.registerHelper('ifCond', function (v1, v2, options) {
  return (v1 == v2) ? options.fn(this) : options.inverse(this);
});

hbs.registerHelper('inc', function (value) {
  return parseInt(value) + 1;
});

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: false }));

app.use(session({
  secret: 'mySecretKey',
  resave: false,
  saveUninitialized: true
}));

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

const bcrypt = require('bcryptjs');
const UserModel = require('./models/UserModel');

(async () => {
  try {
    const adminUser = await UserModel.findOne({ username: 'vunguyen' });
    if (!adminUser) {
      const hashedPassword = await bcrypt.hash('123123', 10);
      const newAdmin = new UserModel({
        username: 'vunguyen',
        password: hashedPassword,
        role: 'admin'
      });
      await newAdmin.save();
      console.log('Default admin created: vunguyen / 123123');
    } else {
      console.log('Default admin already exists.');
    }
  } catch (err) {
    console.error('Error creating default admin:', err);
  }
})();

app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/category', categoryRouter);
app.use('/product', productRouter);
app.use('/auth', authRouter); 

app.use(function (req, res, next) {
  next(createError(404));
});

app.use(function (err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};
  res.status(err.status || 500);
  res.render('error');
});

app.listen(4000, () => {
  console.log('🚀 Server is running at: http://localhost:4000');
});

module.exports = app;
