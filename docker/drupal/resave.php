<?php

/**
 * @file
 * Saves the module's settings form again with the values Drupal keeps
 * (drush php:script), which writes the viewer-settings.json the viewer
 * reads: a rebuilt viewer, or a `git checkout` of the file, leaves it with
 * the repository's defaults.
 */

use Drupal\Core\Form\FormState;

$form_state = new FormState();
$form_state->setValue('op', 'Submit');
\Drupal::formBuilder()->submitForm('Drupal\dfg_3dviewer\Form\DFG3dViewerConfigForm', $form_state);
$errors = $form_state->getErrors();
if ($errors) {
  foreach ($errors as $name => $message) {
    fwrite(STDERR, "Settings form: $name: " . strip_tags((string) $message) . "\n");
  }
  exit(1);
}
