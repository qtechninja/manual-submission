const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { status, availability, search } = req.query;
    let query = 'SELECT * FROM contractors';
    const params = [];
    const conditions = [];

    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (availability) {
      params.push(availability);
      conditions.push(`availability = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(name ILIKE $${params.length} OR role ILIKE $${params.length} OR email ILIKE $${params.length})`);
    }
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY name ASC';

    const { rows } = await req.app.locals.db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch contractors' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await req.app.locals.db.query('SELECT * FROM contractors WHERE id = $1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Contractor not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch contractor' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, email, role, skills, hourly_rate, availability, location, status } = req.body;
    if (!name || !email || !role) {
      return res.status(400).json({ error: 'Name, email, and role are required' });
    }

    const { rows } = await req.app.locals.db.query(
      `INSERT INTO contractors (name, email, role, skills, hourly_rate, availability, location, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [name, email, role, skills || [], hourly_rate || 0, availability || 'available', location || '', status || 'active']
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'A contractor with this email already exists' });
    }
    res.status(500).json({ error: 'Failed to create contractor' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, email, role, skills, hourly_rate, availability, location, status } = req.body;
    if (!name || !email || !role) {
      return res.status(400).json({ error: 'Name, email, and role are required' });
    }

    const { rows } = await req.app.locals.db.query(
      `UPDATE contractors SET name=$1, email=$2, role=$3, skills=$4, hourly_rate=$5, availability=$6, location=$7, status=$8, updated_at=NOW()
       WHERE id=$9 RETURNING *`,
      [name, email, role, skills || [], hourly_rate, availability, location, status, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Contractor not found' });
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'A contractor with this email already exists' });
    }
    res.status(500).json({ error: 'Failed to update contractor' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await req.app.locals.db.query('DELETE FROM contractors WHERE id = $1 RETURNING *', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Contractor not found' });
    res.json({ message: 'Contractor deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete contractor' });
  }
});

module.exports = router;
