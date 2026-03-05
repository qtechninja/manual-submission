const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { status, resource_type, search } = req.query;
    let query = `SELECT i.*, p.name as project_name FROM infrastructure i
                 LEFT JOIN projects p ON i.project_id = p.id`;
    const params = [];
    const conditions = [];

    if (status) {
      params.push(status);
      conditions.push(`i.status = $${params.length}`);
    }
    if (resource_type) {
      params.push(resource_type);
      conditions.push(`i.resource_type = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(i.name ILIKE $${params.length} OR i.resource_type ILIKE $${params.length})`);
    }
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY i.monthly_cost DESC';

    const { rows } = await req.app.locals.db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch infrastructure resources' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await req.app.locals.db.query(
      `SELECT i.*, p.name as project_name FROM infrastructure i
       LEFT JOIN projects p ON i.project_id = p.id WHERE i.id = $1`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Resource not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch resource' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, resource_type, provider, region, status, monthly_cost, project_id, iac_managed, tags } = req.body;
    if (!name || !resource_type) {
      return res.status(400).json({ error: 'Name and resource type are required' });
    }

    const { rows } = await req.app.locals.db.query(
      `INSERT INTO infrastructure (name, resource_type, provider, region, status, monthly_cost, project_id, iac_managed, tags)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [name, resource_type, provider || 'Azure', region || '', status || 'running', monthly_cost || 0, project_id || null, iac_managed !== false, tags || []]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create resource' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, resource_type, provider, region, status, monthly_cost, project_id, iac_managed, tags } = req.body;
    if (!name || !resource_type) {
      return res.status(400).json({ error: 'Name and resource type are required' });
    }

    const { rows } = await req.app.locals.db.query(
      `UPDATE infrastructure SET name=$1, resource_type=$2, provider=$3, region=$4, status=$5, monthly_cost=$6, project_id=$7, iac_managed=$8, tags=$9, updated_at=NOW()
       WHERE id=$10 RETURNING *`,
      [name, resource_type, provider, region, status, monthly_cost, project_id, iac_managed, tags, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Resource not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update resource' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await req.app.locals.db.query('DELETE FROM infrastructure WHERE id = $1 RETURNING *', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Resource not found' });
    res.json({ message: 'Resource deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete resource' });
  }
});

module.exports = router;
