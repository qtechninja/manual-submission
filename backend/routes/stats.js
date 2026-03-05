const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [projects, contractors, deployments, infra] = await Promise.all([
      db.query(`SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE status = 'planning') as planning,
        COUNT(*) FILTER (WHERE status = 'on_hold') as on_hold
      FROM projects`),
      db.query(`SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE availability = 'full_time') as full_time,
        COUNT(*) FILTER (WHERE availability = 'part_time') as part_time,
        COUNT(*) FILTER (WHERE availability = 'available') as available_count
      FROM contractors`),
      db.query(`SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'success') as successful,
        COUNT(*) FILTER (WHERE status = 'failed') as failed,
        COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress,
        COUNT(*) FILTER (WHERE status = 'pending') as pending
      FROM deployments`),
      db.query(`SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'running') as running,
        COUNT(*) FILTER (WHERE status = 'stopped') as stopped,
        COALESCE(SUM(monthly_cost), 0) as total_monthly_cost,
        COUNT(*) FILTER (WHERE iac_managed = true) as iac_managed
      FROM infrastructure`)
    ]);

    res.json({
      projects: projects.rows[0],
      contractors: contractors.rows[0],
      deployments: deployments.rows[0],
      infrastructure: infra.rows[0]
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = router;
