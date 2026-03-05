const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = 'SELECT * FROM projects';
    const params = [];
    const conditions = [];

    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(name ILIKE $${params.length} OR description ILIKE $${params.length})`);
    }
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY updated_at DESC';

    const { rows } = await req.app.locals.db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await req.app.locals.db.query('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Project not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description, tech_stack, status, environment, repository_url } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const { rows } = await req.app.locals.db.query(
      `INSERT INTO projects (name, description, tech_stack, status, environment, repository_url)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name, description || '', tech_stack || [], status || 'planning', environment || 'development', repository_url || '']
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create project' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, description, tech_stack, status, environment, repository_url } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const { rows } = await req.app.locals.db.query(
      `UPDATE projects SET name=$1, description=$2, tech_stack=$3, status=$4, environment=$5, repository_url=$6, updated_at=NOW()
       WHERE id=$7 RETURNING *`,
      [name, description, tech_stack || [], status, environment, repository_url, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Project not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update project' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await req.app.locals.db.query('DELETE FROM projects WHERE id = $1 RETURNING *', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Project not found' });
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

module.exports = router;
