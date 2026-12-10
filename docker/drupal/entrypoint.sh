#!/bin/sh
# Installs the site once (SQLite in the sites volume), enables the module and
# configures it (setup.php), then starts Apache. On every start, for a viewer
# rebuilt (pnpm run build:drupal) or a module updated in the checkout: the
# caches cleared (pages kept the old markup, the browsers the old script) and
# the settings saved again to viewer-settings.json.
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
# The module's updates (dfg_3dviewer.install), for a checkout that brought
# new ones.
drush updatedb -y
drush cr
drush php:script /opt/drupal-kit/resave.php || echo "drupal-kit: the settings were not saved again, see above" >&2
chown -R www-data:www-data web/sites/default/files
# The settings form (run by Apache) writes the viewer's settings file in the
# mounted module.
chown www-data web/modules/dfg_3dviewer/dist/drupal/main/viewer-settings.json 2>/dev/null || true
exec "$@"
