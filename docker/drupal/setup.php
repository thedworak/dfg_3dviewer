<?php

/**
 * @file
 * Configures the Drupal kit once, after the site is installed (drush
 * php:script): a "3D model" content type with the fields the module uses,
 * the viewer's formatter on the uploaded file, and the module's settings
 * saved through its own settings form - which also writes the
 * viewer-settings.json the viewer reads.
 *
 * Environment (docker-compose.yml, service drupal):
 *   DRUPAL_PUBLIC_URL  the site as the browser reaches it (Main URL)
 *   WORKER_URL         the worker as this container reaches it
 *   WORKER_BROWSER_URL the worker as the browser reaches it (the viewer's tools)
 */

use Drupal\Core\Form\FormState;
use Drupal\field\Entity\FieldConfig;
use Drupal\field\Entity\FieldStorageConfig;
use Drupal\node\Entity\NodeType;
use Drupal\user\Entity\Role;

$bundle = 'model_3d';

if (!NodeType::load($bundle)) {
  NodeType::create([
    'type' => $bundle,
    'name' => '3D model',
    'description' => 'A 3D model shown in the DFG 3D Viewer.',
  ])->save();
}

// name => [type, label, settings, cardinality, instance settings].
$fields = [
  'field_model_upload' => ['file', 'Model file', [], 1, [
    'file_extensions' => 'glb gltf obj fbx stl ply dae 3ds ifc zip one4d las laz e57 ply splat spz',
    'max_filesize' => '',
    'file_directory' => 'models',
  ]],
  'field_model_viewer' => ['file', 'Viewer file', [], 1, [
    'file_extensions' => 'glb gltf one4d',
    'file_directory' => 'models/viewer',
  ]],
  'field_model_views' => ['image', 'Views', [], -1, [
    'file_directory' => 'models/views',
  ]],
  'field_df' => ['link', 'DFG-Viewer XML', [], 1, []],
  'field_export_viewer' => ['link', 'Open in the DFG-Viewer', [], 1, []],
];

foreach ($fields as $name => [$type, $label, $storage_settings, $cardinality, $settings]) {
  if (!FieldStorageConfig::loadByName('node', $name)) {
    FieldStorageConfig::create([
      'field_name' => $name,
      'entity_type' => 'node',
      'type' => $type,
      'cardinality' => $cardinality,
      'settings' => $storage_settings,
    ])->save();
  }
  if (!FieldConfig::loadByName('node', $bundle, $name)) {
    FieldConfig::create([
      'field_name' => $name,
      'entity_type' => 'node',
      'bundle' => $bundle,
      'label' => $label,
      'settings' => $settings,
    ])->save();
  }
}

$repository = \Drupal::service('entity_display.repository');
$form_display = $repository->getFormDisplay('node', $bundle);
$view_display = $repository->getViewDisplay('node', $bundle);
foreach (array_keys($fields) as $weight => $name) {
  $type = $fields[$name][0];
  $form_display->setComponent($name, [
    'type' => $type === 'image' ? 'image_image' : ($type === 'link' ? 'link_default' : 'file_generic'),
    'weight' => 10 + $weight,
  ]);
}
$form_display->save();

// The viewer on the uploaded file (it shows the converted one from "Viewer
// file" when there is one); the views as images; the links.
$view_display->setComponent('field_model_upload', ['type' => 'dfg_3dviewer', 'label' => 'hidden', 'weight' => 0]);
$view_display->setComponent('field_model_views', ['type' => 'image', 'label' => 'above', 'weight' => 5]);
$view_display->setComponent('field_df', ['type' => 'link', 'label' => 'inline', 'weight' => 6]);
$view_display->setComponent('field_export_viewer', ['type' => 'link', 'label' => 'inline', 'weight' => 7]);
$view_display->removeComponent('field_model_viewer');
$view_display->save();

// A second content type, so the settings form has another bundle to list
// fields of (the standard profile of a recent Drupal creates none).
if (!NodeType::load('photo')) {
  NodeType::create(['type' => 'photo', 'name' => 'Photo'])->save();
}
if (!FieldStorageConfig::loadByName('node', 'field_image')) {
  FieldStorageConfig::create(['field_name' => 'field_image', 'entity_type' => 'node', 'type' => 'image'])->save();
}
if (!FieldConfig::loadByName('node', 'photo', 'field_image')) {
  FieldConfig::create(['field_name' => 'field_image', 'entity_type' => 'node', 'bundle' => 'photo', 'label' => 'Image'])->save();
}

// The core themes the tests show the viewer in (Olivero is the default,
// Claro the administration theme).
\Drupal::service('theme_installer')->install(['claro', 'stark']);

foreach (['anonymous', 'authenticated'] as $role_id) {
  if ($role = Role::load($role_id)) {
    $role->grantPermission('access dfg3dmodels')->save();
  }
}

// The module's settings, through its form: what an administrator would type.
$public_url = rtrim(getenv('DRUPAL_PUBLIC_URL') ?: 'http://localhost:8088', '/');
$worker_url = rtrim(getenv('WORKER_URL') ?: 'http://worker:8080', '/');
$worker_browser_url = rtrim(getenv('WORKER_BROWSER_URL') ?: 'http://localhost:8080', '/');
$values = [
  'dfg_3dviewer_main_url' => $public_url,
  'dfg_3dviewer_basenamespace' => '',
  'dfg_3dviewer_metadata_url' => '',
  'dfg_3dviewer_json_export_base_url' => '',
  'dfg_3dviewer_base_module_path' => '',
  'dfg_3dviewer_entitybundle' => $bundle,
  'dfg_3dviewer_viewer_file_upload' => 'field_model_upload',
  'dfg_3dviewer_viewer_file_name' => 'field_model_viewer',
  'dfg_3dviewer_image_generation' => 'field_model_views',
  'dfg_3dviewer_api_3d_file_field' => '',
  'dfg_3dviewer_field_df' => 'field_df',
  'dfg_3dviewer_export_viewer' => 'field_export_viewer',
  'dfg_3dviewer_export_viewer_url' => '',
  // A checkbox left out by a programmatic submit is NULL: 0 would tick it.
  'dfg_3dviewer_lightweight' => NULL,
  'dfg_3dviewer_container' => 'DFG_3DViewer',
  'dfg_3dviewer_height' => '60vh',
  'dfg_3dviewer_scale_container_x' => '1',
  'dfg_3dviewer_scale_container_y' => '1',
  'dfg_3dviewer_ground' => '',
  'dfg_3dviewer_background' => '',
  'dfg_3dviewer_gallery_build' => 1,
  'dfg_3dviewer_gallery_position' => 'right',
  'dfg_3dviewer_gallery_container' => '',
  'dfg_3dviewer_gallery_image_class' => '',
  'dfg_3dviewer_gallery_image_id' => '',
  'dfg_3dviewer_entity_id_uri' => '/node/(\d+)',
  'dfg_3dviewer_view_entity_path' => '/node/',
  'dfg_3dviewer_attribute_id' => 'data-node-id',
  'dfg_3dviewer_conversion_backend' => 'docker',
  'dfg_3dviewer_worker_url' => $worker_url,
  'dfg_3dviewer_worker_browser_url' => $worker_browser_url,
  'dfg_3dviewer_ui' => 'menus',
  'dfg_3dviewer_editor' => 1,
  'dfg_3dviewer_tools' => 'all',
  // localhost would otherwise show the local preview's example models.
  'dfg_3dviewer_viewer_overrides' => '{"forceLocalPreview": false}',
];
$form_state = (new FormState())->setValues($values);
$form_state->setValue('op', 'Submit');
\Drupal::formBuilder()->submitForm('Drupal\dfg_3dviewer\Form\DFG3dViewerConfigForm', $form_state);
$errors = $form_state->getErrors();
if ($errors) {
  foreach ($errors as $name => $message) {
    fwrite(STDERR, "Settings form: $name: " . strip_tags((string) $message) . "\n");
  }
  exit(1);
}
echo "DFG 3D Viewer kit: content type \"3D model\" ($bundle) ready, settings saved to "
  . dfg_3dviewer_build_dir() . "/viewer-settings.json\n";
