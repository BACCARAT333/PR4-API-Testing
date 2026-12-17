const { api, setupDatabase, userData, makeUser, makeShop, makeOrder, makeItem, User } = require('./helpers/setup');
setupDatabase();

describe('Пользователи API', () => {
  test('01. POST: роль customer по умолчанию', async () => {
    const data = userData();
    const res = await api.post('/api/users').send(data).expect(201);
    expect(res.body).toMatchObject({ success: true, data: { id: expect.any(Number), email: data.email, role: 'customer' } });
  });

  test('02. POST: сохраняется явно заданная роль admin', async () => {
    const res = await api.post('/api/users').send(userData({ role: 'admin' })).expect(201);
    expect(res.body).toMatchObject({ success: true, data: { role: 'admin' } });
    const saved = await User.findByPk(res.body.data.id);
    expect(saved.role).toBe('admin');
  });

  test('03. GET: пользователь с заказами и позициями', async () => {
    const { user, product } = await makeShop();
    const order = await makeOrder(user.id);
    const item = await makeItem(order.id, product.id, { quantity: 3 });
    const res = await api.get(`/api/users/${user.id}`).expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(user.id);
    expect(res.body.data.orders).toHaveLength(1);
    expect(res.body.data.orders[0].id).toBe(order.id);
    expect(res.body.data.orders[0].items).toHaveLength(1);
    expect(res.body.data.orders[0].items[0]).toMatchObject({ id: item.id, quantity: 3, productId: product.id });
  });

  test('04. GET: отсутствующий пользователь возвращает 404', async () => {
    const res = await api.get('/api/users/99999').expect(404);
    expect(res.body.success).toBe(false);
  });

  test('05. DELETE: статус 204 и запись удалена', async () => {
    const user = await makeUser();
    const res = await api.delete(`/api/users/${user.id}`).expect(204);
    expect(res.text).toBe('');
    expect(await User.findByPk(user.id)).toBeNull();
  });
});
