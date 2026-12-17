const request = require('supertest');
const app = require('../../app');
const { sequelize, User, Category, Product, Order, OrderItem } = require('../../models');

// Каждый набор тестов работает только с временной БД.
function setupDatabase() {
  beforeAll(async () => {
    if (sequelize.options.storage !== ':memory:') {
      throw new Error('Tests require an in-memory database');
    }
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
  });
  beforeEach(async () => {
    for (const model of [OrderItem, Order, Product, Category, User]) {
      await model.destroy({ where: {} });
    }
  });
  afterAll(async () => {
    await sequelize.close();
  });
}

let n = 0;
function userData(overrides = {}) {
  const id = ++n;
  return { name: `User ${id}`, email: `user${id}@example.com`, ...overrides };
}
function categoryData(overrides = {}) {
  const id = ++n;
  return { name: `Category ${id}`, slug: `category-${id}`, ...overrides };
}
function productData(categoryId, overrides = {}) {
  const id = ++n;
  return { name: `Product ${id}`, sku: `SKU-${id}`, price: 100, stock: 10, categoryId, ...overrides };
}
const makeUser = (overrides) => User.create(userData(overrides));
const makeCategory = (overrides) => Category.create(categoryData(overrides));
const makeProduct = (categoryId, overrides) => Product.create(productData(categoryId, overrides));
const makeOrder = (userId, overrides = {}) => Order.create({ userId, ...overrides });
const makeItem = (orderId, productId, overrides = {}) => OrderItem.create({ orderId, productId, quantity: 1, unitPrice: 100, ...overrides });
async function makeShop() {
  const user = await makeUser();
  const category = await makeCategory();
  const product = await makeProduct(category.id);
  return { user, category, product };
}
module.exports = { api: request(app), setupDatabase, userData, categoryData, productData,
  makeUser, makeCategory, makeProduct, makeOrder, makeItem, makeShop,
  User, Category, Product, Order, OrderItem };
