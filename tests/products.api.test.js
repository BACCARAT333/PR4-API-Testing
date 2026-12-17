const { api, setupDatabase, productData, makeCategory, makeProduct, Product } = require('./helpers/setup');
setupDatabase();

describe('Товары API', () => {
  test('01. GET: active=false возвращает только неактивные товары', async () => {
    const category = await makeCategory();
    await makeProduct(category.id, { active: true });
    const hidden = await makeProduct(category.id, { active: false });
    const res = await api.get('/api/products').query({ active: 'false' }).expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ id: hidden.id, active: false });
  });

  test('02. GET: фильтр по slug и вложенная категория', async () => {
    const a = await makeCategory();
    const b = await makeCategory();
    const first = await makeProduct(a.id);
    const second = await makeProduct(a.id);
    await makeProduct(b.id);
    const res = await api.get('/api/products').query({ category: a.slug }).expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.map(p => p.id)).toEqual(expect.arrayContaining([first.id, second.id]));
    for (const p of res.body.data) {
      expect(p.category).toMatchObject({ id: a.id, slug: a.slug, name: a.name });
    }
  });

  test('03. GET: товар с вложенной категорией', async () => {
    const category = await makeCategory();
    const product = await makeProduct(category.id);
    const res = await api.get(`/api/products/${product.id}`).expect(200);
    expect(res.body).toMatchObject({ success: true, data: { id: product.id, category: { name: category.name } } });
  });

  test('04. GET: отсутствующий товар возвращает 404', async () => {
    const res = await api.get('/api/products/99999').expect(404);
    expect(res.body.success).toBe(false);
  });

  test('05. POST: повторный SKU возвращает 409', async () => {
    const category = await makeCategory();
    const data = productData(category.id);
    await api.post('/api/products').send(data).expect(201);
    const res = await api.post('/api/products').send(productData(category.id, { sku: data.sku })).expect(409);
    expect(res.body.success).toBe(false);
    expect(await Product.count()).toBe(1);
  });
});
