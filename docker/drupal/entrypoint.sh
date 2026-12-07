#!/bin/sh
# Installs the site once (SQLite in the sites volume), enables the module and
# configures it (setup.php), then starts Apache.
set -e
cd /opt/drupal

if [ ! -f web/sites/default/settings.php ] || ! drush status --field=bootstrap 2>/dev/null | grep -q Successful; then
  drush site:install standard -y \
    --db-url="sqlite://localhost//opt/drupal/web/sites/default/files/.ht.sqlite" \
    --site-name="${DRUPAL_SITE_NAME:-3D repository (test)}" \
    --account-name="${DRUPAL_ADMIN_USER:-admin}" \
    --account-pass="${DRUPAL_ADMIN_PASSWORD:-admin}"
  drush en -y dfg_3dviewer help
  drush php:script /opt/drupal-kit/setup.php
  drush cr
fi
chown -R www-data:www-data web/sites/default/files
# The settings form (run by Apache) writes the viewer's settings file in the
# mounted module.
chown www-data web/modules/dfg_3dviewer/dist/drupal/main/viewer-settings.json 2>/dev/null || true
exec "$@"
