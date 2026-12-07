# A Drupal site with the module, for trying it out and for tests
# (docs/drupal.md, "Try it in Docker"). Not a production setup: SQLite, the
# module mounted from this checkout.
FROM drupal:11-apache

# drush: the module runs its conversion queue with it.
RUN composer require --no-interaction --no-progress drush/drush \
 && ln -s /opt/drupal/vendor/bin/drush /usr/local/bin/drush

COPY entrypoint.sh /usr/local/bin/drupal-kit-entrypoint
COPY setup.php resave.php /opt/drupal-kit/
RUN chmod +x /usr/local/bin/drupal-kit-entrypoint

ENTRYPOINT ["drupal-kit-entrypoint"]
CMD ["apache2-foreground"]
