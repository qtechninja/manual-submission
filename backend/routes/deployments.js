const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { status, environment, project_id } = req.query;
    let query = `SELECT d.*, p.name as project_name FROM deployments d
                 LEFT JOIN projects p ON d.project_id = p.id`;
    const params = [];
    const conditions = [];

    if (status) {
      params.push(status);
      conditions.push(`d.status = $${params.length}`);
    }
    if (environment) {
      params.push(environment);
      conditions.push(`d.environment = $${params.length}`);
    }
    if (project_id) {
      params.push(project_id);
      conditions.push(`d.project_id = $${params.length}`);
    }
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY d.deployed_at DESC';

    const { rows } = await req.app.locals.db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch deployments' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await req.app.locals.db.query(
      `SELECT d.*, p.name as project_name FROM deployments d
       LEFT JOIN projects p ON d.project_id = p.id WHERE d.id = $1`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Deployment not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch deployment' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { project_id, environment, version, status, deployed_by, commit_hash, duration_seconds, notes } = req.body;
    if (!project_id || !environment || !version) {
      return res.status(400).json({ error: 'Project, environment, and version are required' });
    }

    const { rows } = await req.app.locals.db.query(
      `INSERT INTO deployments (project_id, environment, version, status, deployed_by, commit_hash, duration_seconds, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [project_id, environment, version, status || 'pending', deployed_by || '', commit_hash || '', duration_seconds || null, notes || '']
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create deployment' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { project_id, environment, version, status, deployed_by, commit_hash, duration_seconds, notes } = req.body;
    if (!project_id || !environment || !version) {
      return res.status(400).json({ error: 'Project, environment, and version are required' });
    }

    const { rows } = await req.app.locals.db.query(
      `UPDATE deployments SET project_id=$1, environment=$2, version=$3, status=$4, deployed_by=$5, commit_hash=$6, duration_seconds=$7, notes=$8, updated_at=NOW()
       WHERE id=$9 RETURNING *`,
      [project_id, environment, version, status, deployed_by, commit_hash, duration_seconds, notes, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Deployment not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update deployment' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await req.app.locals.db.query('DELETE FROM deployments WHERE id = $1 RETURNING *', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Deployment not found' });
    res.json({ message: 'Deployment deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete deployment' });
  }
});

module.exports = router;
