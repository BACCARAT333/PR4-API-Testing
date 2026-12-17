const { api, setupDatabase, makeShop, makeOrder, makeItem, Order, OrderItem, Product } = require('./helpers/setup');
setupDatabase();

describe('Заказы API', () => {
  test('01. POST: заказ создан, сумма рассчитана, stock уменьшен', async () => {
    const { user, product } = await makeShop();
    const res = await api.post('/api/orders').send({ userId: user.id, items: [{ productId: product.id, quantity: 3 }] }).expect(201);
    expect(res.body.success).toBe(true);
    const order = res.body.data;
    expect(order.status).toBe('pending');
    expect(Number(order.totalAmount)).toBe(300);
    expect(order.items).toHaveLength(1);
    expect(order.items[0]).toMatchObject({ productId: product.id, quantity: 3 });
    expect(Number(order.items[0].unitPrice)).toBe(100);
    await product.reload();
    expect(product.stock).toBe(7);
  });

  test('02. POST: несуществующий userId, статус 400 и пустые таблицы', async () => {
    const { product } = await makeShop();
    const res = await api.post('/api/orders').send({ userId: 99999, items: [{ productId: product.id, quantity: 1 }] }).expect(400);
    expect(res.body.success).toBe(false);
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
  });

  test('03. POST: несуществующий второй товар, полный откат транзакции', async () => {
    const { user, product } = await makeShop();
    const res = await api.post('/api/orders').send({ userId: user.id, items: [
      { productId: product.id, quantity: 2 }, { productId: 99999, quantity: 1 }
    ] }).expect(400);
    expect(res.body.success).toBe(false);
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
    await product.reload();
    expect(product.stock).toBe(10);
  });

  test('04. GET: заказ с пользователем, позициями и товарами', async () => {
    const { user, product } = await makeShop();
    const order = await makeOrder(user.id);
    await makeItem(order.id, product.id);
    const res = await api.get(`/api/orders/${order.id}`).expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(user.email);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].product).toMatchObject({ sku: product.sku, name: product.name });
  });

  test('05. DELETE: 204, каскадное удаление позиций, товар сохранён', async () => {
    const { user, product } = await makeShop();
    const order = await makeOrder(user.id);
    await makeItem(order.id, product.id);
    await api.delete(`/api/orders/${order.id}`).expect(204);
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
    expect(await Product.count()).toBe(1);
    expect(await Product.findByPk(product.id)).not.toBeNull();
  });

  test('06. POST: отсутствующий userId возвращает 400', async () => {
    const { product } = await makeShop();
    const res = await api.post('/api/orders').send({ items: [{ productId: product.id, quantity: 1 }] }).expect(400);
    expect(res.body.success).toBe(false);
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
  });

  test('07. POST: недостаточный stock, остаток и таблицы не изменились', async () => {
    const { user, product } = await makeShop();
    await product.update({ stock: 5 });
    const res = await api.post('/api/orders').send({ userId: user.id, items: [{ productId: product.id, quantity: 10 }] }).expect(400);
    expect(res.body.success).toBe(false);
    await product.reload();
    expect(product.stock).toBe(5);
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
  });
});
