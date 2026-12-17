const { api, setupDatabase, categoryData, makeCategory, makeProduct, Category } = require('./helpers/setup');
setupDatabase();

describe('Категории API', () => {
  test('01. POST: категория создаётся, статус 201', async () => {
    const data = categoryData();
    const res = await api.post('/api/categories').send(data).expect(201);
    expect(res.body).toMatchObject({ success: true, data: { id: expect.any(Number), slug: data.slug, name: data.name } });
  });

  test('02. POST: повторный slug с другим именем возвращает 409', async () => {
    const category = await makeCategory();
    const res = await api.post('/api/categories').send(categoryData({ slug: category.slug })).expect(409);
    expect(res.body.success).toBe(false);
    expect(await Category.count()).toBe(1);
  });

  test('03. DELETE: отсутствующая категория возвращает 404', async () => {
    const res = await api.delete('/api/categories/99999').expect(404);
    expect(res.body.success).toBe(false);
  });

  test('04. DELETE: RESTRICT не позволяет удалить категорию с товарами', async () => {
    const category = await makeCategory();
    await makeProduct(category.id);
    const res = await api.delete(`/api/categories/${category.id}`).expect(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/products/i);
    expect(await Category.findByPk(category.id)).not.toBeNull();
  });
});
