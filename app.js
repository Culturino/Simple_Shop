const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express()

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'ilovesatan',
  database: 'nodejs_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const expressLayouts = require('express-ejs-layouts');
app.use(expressLayouts);
app.set('layout', 'layout');

app.use(bodyParser.urlencoded({ extended: false }));
app.use(
  session({
    secret: 'secret-key',
    resave: false,
    saveUninitialized: true
  })
);

app.use((req, res, next) => {
  res.locals.message = req.session.message || null;
  delete req.session.messages;

  const cart = req.session.cart || []
  res.locals.cartCount = cart.length;

  next();
});

function ensureCart(req) {
  if (!req.session.cart) {
    req.session.cart = [];
  }
  return req.session.cart;
}

app.get('/', async (req, res, next) => {
  try {
    let [products] = await pool.query('SELECT id, name, price FROM products');

    products = products.map(p => ({
      ...p,
      price: Number(p.price)
    
    }));

    res.render('index', { products });

  } catch (err) {
    next(err);
  }
});


app.post('/add-to-cart', async (req, res, next) => {

  try {
    const productId = parseInt(req.body.productId, 10);

    const [rows] = await pool.query(
      'SELECT id, name, price FROM products WHERE id = ?',
      [productId]
    );

    if (rows.length === 0) {
      req.session.message = "That product is no longer available.";
      return res.redirect('/');
    }

    rows[0].price = Number(rows[0].price);

    const cart = ensureCart(req);

    const exists = cart.some(item => item.id === rows[0].id);
    if (exists) {
      req.session.message = `You have already stated your interest in buying "${rows[0].name}`;
      return res.redirect('/');
    }

    cart.push(rows[0]);

    req.session.message = `I see you wish to buy "${rows[0].name}"`;
    res.redirect('/');

  } catch (err) {
    next(err);
  }

});

app.get('/cart', (req, res) => {
  const cart = ensureCart(req);
  res.render('cart', { cart });
});

app.post('/cart/remove', (req, res) => {
  const  index = parseInt(req.body.index, 10);
  const cart = ensureCart(req);

  const removed = cart.splice(index, 1)[0];
  req.session.message = `your interest in purchasing "${removed.name}" is gone, pity`
  res.redirect('/cart');
});

app.post('/cart/clear', (req, res) => {
  req.session.cart = [];
  req.session.message = 'Your cart has been emptied, a pity indeed'
  res.redirect('/');
});

app.post('/cart/checkout', async (req, res, next) => {
  const cart = ensureCart(req);

  if (cart.length === 0) {
    req.session.message = 'You wish to buy nothing';
    return res.redirect('/cart');
  }

  const connection = await pool.getConnection();
  try {

    await connection.beginTransaction();

    for (const item of cart) {
      const [results] = await connection.query(
        'DELETE FROM products WHERE id = ?',
        [item.id]
      );

      if (results.affectedRows === 0) {
        await connection.rollback();
        connection.release();

        const filtered = cart.filter(c => c.id !== item.id);
        req.session.cart = filtered;

        req.session.message = `Unfortunately, "${item.name}" is not in my hands anymore`;
        
        return res.redirect('/cart');
      }
    }
  

    await connection.commit();
    connection.release();

    req.session.cart = [];
    req.session.message = 'Nice doing business with ya';
    res.redirect('/');

    } catch (err) {
      await connection.rollback();
      connection.release();
      next(err);
    }
  });


app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Somethings wrong, I can feel it');
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`quick link: http://localhost:${PORT}`)
});



