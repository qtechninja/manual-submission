const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        tech_stack TEXT[] DEFAULT '{}',
        status VARCHAR(50) DEFAULT 'active',
        environment VARCHAR(50) DEFAULT 'development',
        repository_url VARCHAR(500),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS contractors (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        role VARCHAR(100) NOT NULL,
        skills TEXT[] DEFAULT '{}',
        hourly_rate DECIMAL(10,2),
        availability VARCHAR(50) DEFAULT 'available',
        location VARCHAR(255),
        status VARCHAR(50) DEFAULT 'active',
        joined_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS deployments (
        id SERIAL PRIMARY KEY,
        project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
        environment VARCHAR(50) NOT NULL,
        version VARCHAR(50) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        deployed_by VARCHAR(255),
        commit_hash VARCHAR(40),
        duration_seconds INTEGER,
        notes TEXT,
        deployed_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS infrastructure (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        resource_type VARCHAR(100) NOT NULL,
        provider VARCHAR(50) DEFAULT 'Azure',
        region VARCHAR(100),
        status VARCHAR(50) DEFAULT 'running',
        monthly_cost DECIMAL(10,2),
        project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
        iac_managed BOOLEAN DEFAULT true,
        tags TEXT[] DEFAULT '{}',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Check if seed data exists
    const { rows } = await client.query('SELECT COUNT(*) FROM projects');
    if (parseInt(rows[0].count) === 0) {
      await seedData(client);
    }

    await client.query('COMMIT');
    console.log('Database initialized successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Database initialization error:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

async function seedData(client) {
  // Seed projects
  await client.query(`
    INSERT INTO projects (name, description, tech_stack, status, environment, repository_url, created_at) VALUES
    ('Insurance Portal Web App', 'Customer-facing portal for policy management, claims submission, and premium payments', ARRAY['React', 'TypeScript', 'Redux', 'Tailwind CSS'], 'active', 'production', 'https://dev.azure.com/acme-insurance/portal-web', '2025-08-15'),
    ('Claims Processing API', 'REST API for automated claims intake, validation, and routing to adjusters', ARRAY['.NET Core', 'C#', 'Entity Framework', 'Azure SQL'], 'active', 'production', 'https://dev.azure.com/acme-insurance/claims-api', '2025-06-20'),
    ('Agent Mobile App', 'Flutter mobile application for insurance agents to manage clients and policies on the go', ARRAY['Flutter', 'Dart', 'Firebase', 'REST API'], 'active', 'staging', 'https://dev.azure.com/acme-insurance/agent-mobile', '2025-10-01'),
    ('Underwriting Engine', 'Automated risk assessment and policy pricing engine with ML models', ARRAY['.NET Core', 'Python', 'Azure ML', 'Redis'], 'active', 'development', 'https://dev.azure.com/acme-insurance/underwriting', '2025-11-10'),
    ('Admin Dashboard', 'Internal admin panel for managing users, roles, and system configuration', ARRAY['React', 'TypeScript', 'Redux', 'Material UI'], 'active', 'production', 'https://dev.azure.com/acme-insurance/admin-dash', '2025-05-01'),
    ('Document Management Service', 'Microservice for policy document generation, storage, and retrieval', ARRAY['.NET Core', 'Azure Blob Storage', 'Azure Functions'], 'on_hold', 'staging', 'https://dev.azure.com/acme-insurance/doc-service', '2025-09-15'),
    ('Analytics Platform', 'Business intelligence dashboard for claims analytics and KPI tracking', ARRAY['React', 'TypeScript', 'D3.js', 'Azure Synapse'], 'planning', 'development', 'https://dev.azure.com/acme-insurance/analytics', '2026-01-20'),
    ('CI/CD Pipeline Infra', 'Infrastructure-as-Code for build, test, and deployment pipelines', ARRAY['Terraform', 'Bicep', 'Azure DevOps', 'Docker'], 'active', 'production', 'https://dev.azure.com/acme-insurance/infra-cicd', '2025-04-10')
  `);

  // Seed contractors
  await client.query(`
    INSERT INTO contractors (name, email, role, skills, hourly_rate, availability, location, status, joined_at) VALUES
    ('Sarah Chen', 'sarah.chen@contractor.io', 'Senior Full Stack Developer', ARRAY['React', 'TypeScript', 'Redux', '.NET Core', 'Azure'], 85.00, 'full_time', 'Toronto, Canada', 'active', '2025-06-01'),
    ('Marcus Rodriguez', 'marcus.r@devmail.com', 'Cloud Infrastructure Engineer', ARRAY['Terraform', 'Bicep', 'Azure DevOps', 'Docker', 'Kubernetes'], 95.00, 'full_time', 'Vancouver, Canada', 'active', '2025-05-15'),
    ('Priya Patel', 'priya.patel@techwork.co', 'Mobile Developer', ARRAY['Flutter', 'Dart', 'React Native', 'Firebase'], 75.00, 'part_time', 'Mumbai, India', 'active', '2025-08-20'),
    ('James O''Brien', 'james.ob@freelance.dev', 'Backend Engineer', ARRAY['.NET Core', 'C#', 'Azure SQL', 'Redis', 'RabbitMQ'], 90.00, 'full_time', 'Dublin, Ireland', 'active', '2025-07-10'),
    ('Elena Volkov', 'elena.v@codecraft.io', 'DevOps Engineer', ARRAY['Azure DevOps', 'Terraform', 'Docker', 'GitHub Actions', 'ARM Templates'], 88.00, 'available', 'Berlin, Germany', 'active', '2025-09-01'),
    ('David Kim', 'david.kim@devpro.co', 'Frontend Developer', ARRAY['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Redux'], 72.00, 'full_time', 'Seoul, South Korea', 'active', '2025-10-15'),
    ('Aisha Mohammed', 'aisha.m@techbridge.io', 'QA & Automation Engineer', ARRAY['Playwright', 'Cypress', 'Jest', 'Azure Test Plans'], 65.00, 'part_time', 'Nairobi, Kenya', 'active', '2025-11-01'),
    ('Lucas Fernandez', 'lucas.f@stackdev.com', 'Full Stack Developer', ARRAY['React', '.NET Core', 'TypeScript', 'Azure Functions', 'SQL Server'], 80.00, 'unavailable', 'Sao Paulo, Brazil', 'on_leave', '2025-06-20')
  `);

  // Seed deployments
  await client.query(`
    INSERT INTO deployments (project_id, environment, version, status, deployed_by, commit_hash, duration_seconds, notes, deployed_at) VALUES
    (1, 'production', 'v2.4.1', 'success', 'Sarah Chen', 'a1b2c3d4', 187, 'Hotfix: payment gateway timeout handling', '2026-03-04 14:30:00'),
    (1, 'staging', 'v2.5.0-rc1', 'success', 'David Kim', 'e5f6g7h8', 203, 'New policy comparison feature', '2026-03-05 09:15:00'),
    (2, 'production', 'v3.1.0', 'success', 'James O''Brien', 'i9j0k1l2', 145, 'Auto-adjudication for small claims', '2026-03-03 11:00:00'),
    (2, 'staging', 'v3.2.0-beta', 'failed', 'James O''Brien', 'm3n4o5p6', 312, 'Database migration timeout - rollback initiated', '2026-03-05 08:45:00'),
    (3, 'staging', 'v1.2.0', 'success', 'Priya Patel', 'q7r8s9t0', 95, 'Offline mode for policy lookups', '2026-03-04 16:00:00'),
    (4, 'development', 'v0.8.0', 'in_progress', 'Sarah Chen', 'u1v2w3x4', NULL, 'ML model v2 integration', '2026-03-05 10:30:00'),
    (5, 'production', 'v4.0.2', 'success', 'David Kim', 'y5z6a7b8', 167, 'Role-based access control update', '2026-03-02 13:45:00'),
    (8, 'production', 'v1.9.0', 'success', 'Marcus Rodriguez', 'c9d0e1f2', 234, 'Terraform state migration to Azure backend', '2026-03-01 10:00:00'),
    (1, 'production', 'v2.4.0', 'success', 'Sarah Chen', 'g3h4i5j6', 195, 'Premium calculator redesign', '2026-02-28 15:30:00'),
    (3, 'development', 'v1.3.0-alpha', 'pending', 'Priya Patel', 'k7l8m9n0', NULL, 'Push notification integration', '2026-03-05 11:00:00')
  `);

  // Seed infrastructure
  await client.query(`
    INSERT INTO infrastructure (name, resource_type, provider, region, status, monthly_cost, project_id, iac_managed, tags) VALUES
    ('acme-portal-app-service', 'App Service (P1v3)', 'Azure', 'Canada Central', 'running', 285.00, 1, true, ARRAY['production', 'web', 'portal']),
    ('acme-claims-api-service', 'App Service (P1v3)', 'Azure', 'Canada Central', 'running', 285.00, 2, true, ARRAY['production', 'api', 'claims']),
    ('acme-sql-primary', 'Azure SQL (S3)', 'Azure', 'Canada Central', 'running', 450.00, NULL, true, ARRAY['production', 'database', 'primary']),
    ('acme-sql-replica', 'Azure SQL (S2)', 'Azure', 'Canada East', 'running', 300.00, NULL, true, ARRAY['production', 'database', 'replica']),
    ('acme-redis-cache', 'Azure Cache for Redis (C1)', 'Azure', 'Canada Central', 'running', 125.00, 2, true, ARRAY['production', 'cache']),
    ('acme-blob-documents', 'Storage Account (GPv2)', 'Azure', 'Canada Central', 'running', 45.00, 6, true, ARRAY['production', 'storage', 'documents']),
    ('acme-aks-cluster', 'AKS Cluster (Standard_D4s_v3)', 'Azure', 'Canada Central', 'running', 580.00, NULL, true, ARRAY['production', 'kubernetes', 'compute']),
    ('acme-apim-gateway', 'API Management (Developer)', 'Azure', 'Canada Central', 'running', 150.00, NULL, true, ARRAY['production', 'gateway', 'api']),
    ('acme-keyvault-prod', 'Key Vault (Standard)', 'Azure', 'Canada Central', 'running', 3.00, NULL, true, ARRAY['production', 'security', 'secrets']),
    ('acme-devops-agents', 'VM Scale Set (Standard_D2s_v3)', 'Azure', 'Canada Central', 'stopped', 0.00, 8, true, ARRAY['ci-cd', 'build-agents', 'devops'])
  `);

  console.log('Seed data inserted successfully');
}

module.exports = { pool, initDatabase };
