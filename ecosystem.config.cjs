// Run under an isolated Unix user and PM2_HOME.
module.exports = {
  apps: [
    {
      name: 'medicionagua',
      cwd: __dirname,
      script: '.venv/bin/python',
      args: '-m worker.schedule',
      interpreter: 'none',
      instances: 1,
      autorestart: true,
      restart_delay: 60000,
      kill_timeout: 3000,
      env: { PYTHONUNBUFFERED: '1', TZ: 'UTC' },
    },
  ],
}
