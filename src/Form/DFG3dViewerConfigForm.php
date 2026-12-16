<?php

namespace Drupal\dfg_3dviewer\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\File\FileSystemInterface;
use Drupal\Core\Ajax\AjaxResponse;
use Drupal\Core\Ajax\ReplaceCommand;
use Drupal\Component\Utility\Html;


/**
 *
 */
class DFG3dViewerConfigForm extends FormBase {

  /**
   * Normalizes the viewer module path to a path-first value.
   */
  protected function normalizeBaseModulePath(string $value): string {
    $value = trim($value);

    if ($value === '') {
      return $value;
    }

    if (preg_match('@^https?://@i', $value)) {
      $parts = parse_url($value);
      if (!empty($parts['path'])) {
        $value = $parts['path'];
      }
    }
    elseif (preg_match('@^/[^/]+\.[^/]+/.+@', $value)) {
      $segments = array_values(array_filter(explode('/', $value), 'strlen'));
      array_shift($segments);
      $value = '/' . implode('/', $segments);
    }
    elseif (preg_match('@^[^/]+\.[^/]+/.+@', $value)) {
      $segments = explode('/', $value);
      array_shift($segments);
      $value = '/' . implode('/', $segments);
    }

    $value = preg_replace('@/{2,}@', '/', $value);

    if ($value !== '' && $value[0] !== '/') {
      $value = '/' . $value;
    }

    return rtrim($value, '/');
  }

  /**
   * The fields chosen from the bundle's fields: [section, element name].
   */
  protected const FIELD_PICKERS = [
    ['fields', 'dfg_3dviewer_viewer_file_upload'],
    ['fields', 'dfg_3dviewer_viewer_file_name'],
    ['fields', 'dfg_3dviewer_image_generation'],
    ['fields', 'dfg_3dviewer_api_3d_file_field'],
    ['export', 'dfg_3dviewer_field_df'],
    ['export', 'dfg_3dviewer_export_viewer'],
  ];

  protected const OTHER = '__other';

  /**
   * The bundles the 3D model can be: [entity type label => [bundle => label]].
   */
  protected function bundleOptions(): array {
    $options = [];
    try {
      $info = \Drupal::service('entity_type.bundle.info');
      $types = \Drupal::entityTypeManager();
      foreach (['wisski_individual', 'node'] as $entity_type) {
        if (!$types->hasDefinition($entity_type)) {
          continue;
        }
        $group = (string) $types->getDefinition($entity_type)->getLabel();
        foreach ($info->getBundleInfo($entity_type) as $bundle => $bundle_info) {
          $options[$group][$bundle] = $this->t('@label (@id)', ['@label' => (string) ($bundle_info['label'] ?? $bundle), '@id' => $bundle]);
        }
        if (!empty($options[$group])) {
          asort($options[$group], SORT_NATURAL | SORT_FLAG_CASE);
        }
      }
    }
    catch (\Throwable $e) {
      return [];
    }
    return $options;
  }

  /**
   * The fields of a bundle, by field type: [type => [field => label]].
   */
  protected function fieldOptions(string $bundle): array {
    if ($bundle === '') {
      return [];
    }
    try {
      $info = \Drupal::service('entity_type.bundle.info');
      $manager = \Drupal::service('entity_field.manager');
      foreach (['wisski_individual', 'node'] as $entity_type) {
        if (!\Drupal::entityTypeManager()->hasDefinition($entity_type) || !isset($info->getBundleInfo($entity_type)[$bundle])) {
          continue;
        }
        $options = [];
        // The entity's own keys (id, uuid, bundle...) are not content fields,
        // nor are a node's base fields (title, author...).
        $keys = array_values(\Drupal::entityTypeManager()->getDefinition($entity_type)->getKeys());
        foreach ($manager->getFieldDefinitions($entity_type, $bundle) as $name => $definition) {
          if (in_array($name, $keys, TRUE) || ($entity_type === 'node' && $definition->getFieldStorageDefinition()->isBaseField())) {
            continue;
          }
          $type = (string) $definition->getType();
          $options[$type][$name] = $this->t('@label (@id)', ['@label' => (string) $definition->getLabel(), '@id' => $name]);
        }
        ksort($options);
        foreach ($options as &$group) {
          asort($group, SORT_NATURAL | SORT_FLAG_CASE);
        }
        return $options;
      }
    }
    catch (\Throwable $e) {
      return [];
    }
    return [];
  }

  /**
   * Whether `value` is among grouped options.
   */
  protected function inOptions(array $options, string $value): bool {
    foreach ($options as $key => $option) {
      if (is_array($option) ? $this->inOptions($option, $value) : (string) $key === $value) {
        return TRUE;
      }
    }
    return FALSE;
  }

  /**
   * A text field made a list of `options`, with "Other" opening a text field
   * for a value the list does not have. The current value stays chosen.
   */
  protected function makePicker(array &$section, string $name, array $options, string $other_label): void {
    $element = $section[$name];
    $current = (string) ($element['#default_value'] ?? '');
    if ($current !== '' && !$this->inOptions($options, $current)) {
      $options = [(string) $this->t('Saved value') => [$current => $this->t('@id (not found here)', ['@id' => $current])]] + $options;
    }
    $options[self::OTHER] = $other_label;
    $section[$name] = [
      '#type' => 'select',
      '#options' => $options,
      '#default_value' => $current,
      '#empty_option' => $this->t('- None -'),
      '#empty_value' => '',
    ] + array_diff_key($element, array_flip(['#type', '#options', '#maxlength', '#size']));
    $other = [
      '#type' => 'textfield',
      '#title' => $this->t('@title: ID', ['@title' => $element['#title'] ?? '']),
      '#title_display' => 'invisible',
      '#attributes' => ['placeholder' => $this->t('Type the ID')],
      '#states' => [
        'visible' => [':input[name="' . $name . '"]' => ['value' => self::OTHER]],
      ],
    ];
    // Right after its list.
    $ordered = [];
    foreach ($section as $key => $value) {
      $ordered[$key] = $value;
      if ($key === $name) {
        $ordered[$name . '_other'] = $other;
      }
    }
    $section = $ordered;
  }

  /**
   * The bundle and its fields as lists, where Drupal can tell them.
   */
  protected function addFieldPickers(array &$form, FormStateInterface $form_state): void {
    $bundles = $this->bundleOptions();
    if (!$bundles) {
      return;
    }
    $input = $form_state->getUserInput();
    $bundle = trim((string) ($input['dfg_3dviewer_entitybundle'] ?? $form['fields']['dfg_3dviewer_entitybundle']['#default_value'] ?? ''));
    if ($bundle === self::OTHER) {
      $bundle = trim((string) ($input['dfg_3dviewer_entitybundle_other'] ?? ''));
    }

    $this->makePicker($form['fields'], 'dfg_3dviewer_entitybundle', $bundles, (string) $this->t('Other: type the bundle ID'));
    $form['fields']['dfg_3dviewer_entitybundle']['#ajax'] = [
      'callback' => '::bundleFieldsAjax',
      'event' => 'change',
      'wrapper' => 'dfg-3dviewer-fields',
    ];
    $form['fields']['dfg_3dviewer_entitybundle']['#limit_validation_errors'] = [];
    $form['fields']['dfg_3dviewer_entitybundle']['#description'] .= ' ' . $this->t('Choosing it lists its fields below.');

    $fields = $this->fieldOptions($bundle);
    if (!$fields) {
      $form['fields']['#description'] .= ' ' . $this->t('The fields of this bundle could not be read: type their IDs.');
      return;
    }
    foreach (self::FIELD_PICKERS as [$section, $name]) {
      $this->makePicker($form[$section], $name, $fields, (string) $this->t('Other: type the field ID'));
    }
  }

  /**
   * AJAX: the field lists for the bundle chosen.
   */
  public function bundleFieldsAjax(array &$form, FormStateInterface $form_state): AjaxResponse {
    $response = new AjaxResponse();
    $response->addCommand(new ReplaceCommand('#dfg-3dviewer-fields', $form['fields']));
    $response->addCommand(new ReplaceCommand('#dfg-3dviewer-export-fields', $form['export']));
    return $response;
  }

  /**
   * The viewer-settings.json the viewer reads (next to the build the pages
   * use), and its path.
   */
  protected function settingsFilePath(): string {
    return dfg_3dviewer_settings_file_path();
  }

  protected function readSettingsFile(): array {
    $file_path = $this->settingsFilePath();
    $decoded = is_readable($file_path) ? json_decode((string) file_get_contents($file_path), TRUE) : NULL;
    return is_array($decoded) ? $decoded : [];
  }

  /**
   * A setting of the file's `viewer` as text (a list joined by spaces).
   */
  protected function fileSetting(array $viewer, string $key, string $default): string {
    $value = $viewer[$key] ?? NULL;
    if (is_array($value) && $this->isList($value)) {
      return implode(' ', array_map('strval', $value));
    }
    return is_string($value) ? $value : $default;
  }

  /**
   * Whether a decoded JSON value is a list (array_is_list needs PHP 8.1).
   */
  protected function isList(array $value): bool {
    return $value === [] || array_keys($value) === range(0, count($value) - 1);
  }

  /**
   * Merges settings objects key by key; lists and values are replaced whole.
   */
  protected function mergeSettings(array $base, array $changes): array {
    foreach ($changes as $key => $value) {
      if (is_array($value) && !$this->isList($value) && isset($base[$key]) && is_array($base[$key]) && !$this->isList($base[$key])) {
        $base[$key] = $this->mergeSettings($base[$key], $value);
      }
      else {
        $base[$key] = $value;
      }
    }
    return $base;
  }

  /**
   *
   */
  public function getFormId() {

    return 'dfg_3dviewer_settings_form';
  }

  /**
   *
   */
  public function buildForm(array $form, FormStateInterface $form_state) {
	
    $settings = $this->configFactory()->getEditable('dfg_3dviewer.settings');
    $default_config = \Drupal::config('dfg_3dviewer.settings');
    $file_viewer = $this->readSettingsFile()['viewer'] ?? [];
    $default_settings = [
      'entity_bundle' => $default_config->get('dfg_3dviewer_entitybundle'),
      'viewer_file_upload' => $default_config->get('dfg_3dviewer_viewer_file_upload'),
      'image_generation' => $default_config->get('dfg_3dviewer_image_generation'),
      'viewer_file_name' => $default_config->get('dfg_3dviewer_viewer_file_name'),
      'api_3d_file_field' => $default_config->get('dfg_3dviewer_api_3d_file_field'),
      'field_df' => $default_config->get('dfg_3dviewer_field_df'),
      'main_url' => $default_config->get('dfg_3dviewer_main_url'),
      'metadata_url' => $default_config->get('dfg_3dviewer_metadata_url'),
      'json_export_base_url' => $default_config->get('dfg_3dviewer_json_export_base_url'),
      'basenamespace' => $default_config->get('dfg_3dviewer_basenamespace'),
      'container' => $default_config->get('dfg_3dviewer_container'),
      'height' => $default_config->get('dfg_3dviewer_height') ?? DFG_3DVIEWER_DEFAULT_HEIGHT,
      'lightweight' => $default_config->get('dfg_3dviewer_lightweight'),
      'scale_container_x' => $default_config->get('dfg_3dviewer_scale_container_x'),
      'scale_container_y' => $default_config->get('dfg_3dviewer_scale_container_y'),
      'gallery_container' => $default_config->get('dfg_3dviewer_gallery_container'),
      'gallery_image_class' => $default_config->get('dfg_3dviewer_gallery_image_class'),
      'gallery_image_id' => $default_config->get('dfg_3dviewer_gallery_image_id'),
      'base_module_path' => $default_config->get('dfg_3dviewer_base_module_path'),
      'entity_id_uri' => $default_config->get('dfg_3dviewer_entity_id_uri'),
      'view_entity_path' => $default_config->get('dfg_3dviewer_view_entity_path'),
      'attribute_id' => $default_config->get('dfg_3dviewer_attribute_id'),
	  'export_viewer' => $default_config->get('dfg_3dviewer_export_viewer'),
	  'export_viewer_url' => $default_config->get('dfg_3dviewer_export_viewer_url'),
	  'conversion_backend' => $default_config->get('dfg_3dviewer_conversion_backend') ?? 'local',
	  'worker_url' => $default_config->get('dfg_3dviewer_worker_url'),
	  'worker_browser_url' => $default_config->get('dfg_3dviewer_worker_browser_url') ?? '',
	  // Settings the form did not have before: what viewer-settings.json
	  // holds, until the form is saved once.
	  'ui' => $default_config->get('dfg_3dviewer_ui') ?? $this->fileSetting($file_viewer, 'ui', 'menus'),
	  'tools' => $default_config->get('dfg_3dviewer_tools') ?? $this->fileSetting($file_viewer, 'tools', 'all'),
	  'editor' => $default_config->get('dfg_3dviewer_editor') ?? (bool) ($file_viewer['editor'] ?? TRUE),
	  'viewer_overrides' => $default_config->get('dfg_3dviewer_viewer_overrides') ?? '',
	  'ground' => $default_config->get('dfg_3dviewer_ground') ?? $this->fileSetting($file_viewer, 'ground', ''),
	  'background' => $default_config->get('dfg_3dviewer_background') ?? $this->fileSetting($file_viewer, 'background', ''),
	  'gallery_build' => $default_config->get('dfg_3dviewer_gallery_build') ?? (bool) ($file_viewer['gallery']['build'] ?? TRUE),
	  'gallery_position' => $default_config->get('dfg_3dviewer_gallery_position') ?? (($file_viewer['gallery']['position'] ?? '') === 'top' ? 'top' : 'right'),
    ];

    $form['#dfg_3dviewer_settings'] = $settings;
	
	$form['#attached']['library'][] = dfg_3dviewer_get_library();

	$form['intro'] = [
		'#type' => 'markup',
		'#markup' => '<p>' . $this->t('Saving writes these settings to <code>@file</code> in the module, which the viewer reads on every page (the web server needs write access to it). Settings the form does not manage stay in that file. See docs/viewer-settings.md.', ['@file' => dfg_3dviewer_build_dir() . '/viewer-settings.json']) . '</p>',
	];

	// Addresses.
	$form['urls'] = [
		'#type' => 'details',
		'#title' => $this->t('Addresses'),
		'#open' => TRUE,
	];

	$form['urls']['dfg_3dviewer_main_url'] = [
		'#default_value' => $default_settings['main_url'],
		'#type' => 'textfield',
		'#title' => $this->t('Main URL'),
		'#required' => TRUE,
		'#description' => $this->t('Public address of this repository, e.g. <code>https://repository.example.org</code>. The viewer sends the saved settings and thumbnails to its <code>/api/editor/...</code>, and the module builds the public links of converted models, thumbnails and XML exports on it. In the lightweight version it is also the proxy the model is loaded through.'),
	];

	$form['urls']['dfg_3dviewer_basenamespace'] = [
		'#default_value' => $default_settings['basenamespace'],
		'#type' => 'textfield',
		'#title' => $this->t('Model files base URL'),
		'#description' => $this->t('Optional. The address the viewer loads model files from, when it is not the address Drupal gives them (a site behind a proxy, an internal host name). The file&apos;s path is appended to it. Empty: the file&apos;s own address.'),
	];

	$form['urls']['dfg_3dviewer_metadata_url'] = [
		'#default_value' => $default_settings['metadata_url'],
		'#type' => 'textfield',
		'#title' => $this->t('Metadata URL'),
		'#description' => $this->t('Optional. The server the viewer reads a model&apos;s saved settings from: <code>&lt;model folder&gt;/metadata/&lt;file name&gt;_viewer.json</code> on this host. Usually the same as the Main URL. Empty: no saved settings are read.'),
	];

	$form['urls']['dfg_3dviewer_json_export_base_url'] = [
		'#default_value' => $default_settings['json_export_base_url'],
		'#type' => 'textfield',
		'#title' => $this->t('JSON export base URL'),
		'#description' => $this->t('Optional. The WissKI instance whose JSON record of an entity the XML (METS) export is built from, e.g. <code>https://repository.example.org</code>. Empty: the Main URL.'),
	];

	$form['urls']['dfg_3dviewer_base_module_path'] = [
		'#default_value' => $default_settings['base_module_path'],
		'#type' => 'textfield',
		'#title' => $this->t('Viewer assets path'),
		'#required' => FALSE,
		'#description' => $this->t('Optional. The path the viewer&apos;s own files (decoders, environment maps, workers) are served under: the build&apos;s <code>assets</code> folder, here <code>@path</code>. Empty: that path, worked out from where the module is installed. A full URL is reduced to its path on saving.', ['@path' => dfg_3dviewer_default_assets_path()]),
	];

	// WissKI entity and fields.
	$form['fields'] = [
		'#prefix' => '<div id="dfg-3dviewer-fields">',
		'#suffix' => '</div>',
		'#type' => 'details',
		'#title' => $this->t('WissKI entity and fields'),
		'#open' => TRUE,
		'#description' => $this->t('The bundle and its fields are listed as Drupal knows them (for WissKI, the pathbuilder&apos;s IDs: the long hexadecimal ones), grouped by field type. &quot;Other&quot; takes an ID the list does not have.'),
	];

	$form['fields']['dfg_3dviewer_entitybundle'] = [
		'#default_value' => $default_settings['entity_bundle'],
		'#type' => 'textfield',
		'#title' => $this->t('3D model bundle'),
		'#required' => TRUE,
		'#description' => $this->t('Bundle ID of the 3D model entity. Only entities of this bundle have their uploaded file converted when they are saved.'),
	];

	$form['fields']['dfg_3dviewer_viewer_file_upload'] = [
		'#default_value' => $default_settings['viewer_file_upload'],
		'#type' => 'textfield',
		'#title' => $this->t('Uploaded file field'),
		'#required' => TRUE,
		'#description' => $this->t('The field the source file is uploaded to (any supported format, or a .zip). A new or changed file is queued for conversion.'),
	];

	$form['fields']['dfg_3dviewer_viewer_file_name'] = [
		'#default_value' => $default_settings['viewer_file_name'],
		'#type' => 'textfield',
		'#title' => $this->t('Viewer file field'),
		'#required' => TRUE,
		'#description' => $this->t('The field the converted, viewable file (GLB, or the upload itself when it is already GLB/glTF) is written to. Display it with the 3D viewer field formatter.'),
	];

	$form['fields']['dfg_3dviewer_image_generation'] = [
		'#default_value' => $default_settings['image_generation'],
		'#type' => 'textfield',
		'#title' => $this->t('Thumbnails field'),
		'#description' => $this->t('Image field the rendered views of the model (thumbnails) are written to; the viewer&apos;s gallery shows them.'),
	];

	$form['fields']['dfg_3dviewer_api_3d_file_field'] = [
		'#default_value' => $default_settings['api_3d_file_field'],
		'#type' => 'textfield',
		'#title' => $this->t('API 3D file field'),
		'#required' => FALSE,
		'#description' => $this->t('Optional. ID or machine name of a text field that gets the final model&apos;s address, for the API&apos;s <code>3D_file</code>.'),
	];

	// DFG-Viewer export.
	$form['export'] = [
		'#prefix' => '<div id="dfg-3dviewer-export-fields">',
		'#suffix' => '</div>',
		'#type' => 'details',
		'#title' => $this->t('DFG-Viewer export'),
		'#open' => FALSE,
		'#description' => $this->t('After a conversion the module writes the entity&apos;s XML (METS) export and a link that opens it in the DFG-Viewer. Not used in the lightweight version.'),
	];

	$form['export']['dfg_3dviewer_field_df'] = [
		'#default_value' => $default_settings['field_df'],
		'#type' => 'textfield',
		'#title' => $this->t('XML export field'),
		'#description' => $this->t('Field that gets the address of the XML export (<code>public://xml_structure/&lt;entity ID&gt;.xml</code>), e.g. <code>field_df</code>. Empty: no export is written.'),
	];

	$form['export']['dfg_3dviewer_export_viewer'] = [
		'#default_value' => $default_settings['export_viewer'],
		'#type' => 'textfield',
		'#title' => $this->t('DFG-Viewer link field'),
		'#description' => $this->t('Field that gets the link opening the XML export in the DFG-Viewer. Empty or the same as the XML export field: no link is written.'),
	];

	$form['export']['dfg_3dviewer_export_viewer_url'] = [
		'#default_value' => $default_settings['export_viewer_url'],
		'#type' => 'textfield',
		'#maxlength' => 1024,
		'#title' => $this->t('DFG-Viewer link template'),
		'#description' => $this->t('The link&apos;s address; <code>@xml_url</code> in it is replaced by the encoded address of the XML export, e.g. <code>https://dfg-viewer.de/show?tx_dlf[id]=@xml_url</code>. Without <code>@xml_url</code>, <code>tx_dlf[id]=&lt;XML address&gt;</code> is appended. Empty: the 3D DFG-Viewer test instance.'),
	];

	// Viewer on the page.
	$form['page'] = [
		'#type' => 'details',
		'#title' => $this->t('Viewer on the page'),
		'#open' => TRUE,
	];

	$form['page']['dfg_3dviewer_lightweight'] = [
		'#default_value' => $default_settings['lightweight'],
		'#type' => 'checkbox',
		'#title' => $this->t('<b>Lightweight</b> version: basic operations only, small environment maps, models loaded through the Main URL as a proxy'),
		'#description' => $this->t('Saving with this checked empties the metadata URL, the JSON export base URL, the API 3D file, thumbnails and DFG-Viewer export fields and the gallery settings.'),
	];

	$form['page']['dfg_3dviewer_container'] = [
		'#default_value' => $default_settings['container'],
		'#type' => 'textfield',
		'#title' => $this->t('Container ID'),
		'#required' => TRUE,
		'#description' => $this->t('HTML ID of the element the viewer starts in. The 3D viewer field formatter renders the element with this ID; a page or theme that adds its own element must use the same ID. Default <code>DFG_3DViewer</code>.'),
	];

	$form['page']['dfg_3dviewer_height'] = [
		'#default_value' => $default_settings['height'],
		'#type' => 'textfield',
		'#title' => $this->t('Viewer height'),
		'#size' => 12,
		'#description' => $this->t('Height of the viewer the 3D viewer field formatter shows: a CSS length, e.g. <code>60vh</code> (60% of the window&apos;s height, the default), <code>600px</code>, <code>40rem</code>. Empty: the height the theme gives it (at least 300 px). A page or theme that adds its own element sizes it itself.'),
	];

	$form['page']['scale_wrapper'] = [
		'#type' => 'container',
		'#attributes' => [
			'class' => ['scale-fields-wrapper', 'flex-container'],
		],
	];

	$form['page']['scale_wrapper']['dfg_3dviewer_scale_container_x'] = [
		'#default_value' => $default_settings['scale_container_x'],
		'#type' => 'textfield',
		'#title' => $this->t('Canvas width factor'),
		'#required' => TRUE,
		'#description' => $this->t('The canvas&apos;s width as a multiple of the container&apos;s, e.g. <code>1</code>.'),
		'#attributes' => [
			'class' => ['half-width'],
		],
	];

	$form['page']['scale_wrapper']['dfg_3dviewer_scale_container_y'] = [
		'#default_value' => $default_settings['scale_container_y'],
		'#type' => 'textfield',
		'#title' => $this->t('Canvas height factor'),
		'#required' => TRUE,
		'#description' => $this->t('The canvas&apos;s height as a multiple of the container&apos;s, e.g. <code>1.4</code>. <code>?scale=x,y</code> in the page address overrides both.'),
		'#attributes' => [
			'class' => ['half-width'],
		],
	];

	$form['page']['dfg_3dviewer_ground'] = [
		'#default_value' => $default_settings['ground'],
		'#type' => 'select',
		'#options' => [
			'' => $this->t('- Viewer default (contact shadow) -'),
			'contact' => $this->t('Contact shadow'),
			'mirror' => $this->t('Mirror'),
			'grid' => $this->t('Grid'),
			'turntable' => $this->t('Turntable with compass and scale bar'),
			'spotlight' => $this->t('Spotlight (dark room)'),
			'dots' => $this->t('Dot grid'),
			'studio' => $this->t('Room: photo studio'),
			'livingroom' => $this->t('Room: living room'),
			'evening' => $this->t('Room: evening interior'),
			'gallery' => $this->t('Room: gallery with a plinth'),
			'vitrine' => $this->t('Room: museum display case'),
			'shelf' => $this->t('Room: shelf in a wall unit'),
			'desk' => $this->t('Room: desk with a lamp'),
			'terrace' => $this->t('Room: terrace outdoors'),
		],
		'#title' => $this->t('Ground'),
		'#description' => $this->t('What the model stands on (<code>viewer.ground</code>). A manifest or <code>?ground=</code> in the address wins over it, and visitors can change it in the Look menu.'),
	];

	$form['page']['dfg_3dviewer_background'] = [
		'#default_value' => $default_settings['background'],
		'#type' => 'textfield',
		'#maxlength' => 512,
		'#title' => $this->t('Background'),
		'#description' => $this->t('Optional. A CSS background behind the model (<code>viewer.background</code>), e.g. <code>#202020</code> or <code>radial-gradient(circle, #ffffff 0%, #999999 100%)</code>. Empty: the viewer&apos;s default.'),
	];

	// Gallery.
	$form['gallery'] = [
		'#type' => 'details',
		'#title' => $this->t('Gallery of views'),
		'#open' => FALSE,
	];

	$form['gallery']['dfg_3dviewer_gallery_build'] = [
		'#default_value' => $default_settings['gallery_build'],
		'#type' => 'checkbox',
		'#title' => $this->t('Show the views of the model from the page&apos;s image field next to the viewer (<code>viewer.gallery.build</code>)'),
	];

	$form['gallery']['dfg_3dviewer_gallery_position'] = [
		'#default_value' => $default_settings['gallery_position'],
		'#type' => 'select',
		'#options' => [
			'right' => $this->t('A drawer on the viewer&apos;s right edge'),
			'top' => $this->t('A row above the viewer'),
		],
		'#title' => $this->t('Where the views show'),
	];

	$form['gallery']['dfg_3dviewer_gallery_container'] = [
		'#default_value' => $default_settings['gallery_container'],
		'#type' => 'textfield',
		'#title' => $this->t('Gallery source element ID'),
		'#required' => FALSE,
		'#description' => $this->t('HTML ID of the page element the images are looked for in, e.g. the theme&apos;s content block <code>block-bootstrap5-content</code>.'),
	];

	$form['gallery']['dfg_3dviewer_gallery_image_class'] = [
		'#default_value' => $default_settings['gallery_image_class'],
		'#type' => 'textfield',
		'#title' => $this->t('Image field class'),
		'#required' => FALSE,
		'#description' => $this->t('CSS class of the image field&apos;s wrapper inside that element: <code>field--name-</code> followed by the thumbnails field ID. Empty: filled in from the thumbnails field on saving. When it is not found on the page, any <code>.field--type-image</code> is used.'),
	];

	$form['gallery']['dfg_3dviewer_gallery_image_id'] = [
		'#default_value' => $default_settings['gallery_image_id'],
		'#type' => 'textfield',
		'#title' => $this->t('Image element ID'),
		'#required' => FALSE,
		'#description' => $this->t('Optional. HTML ID of the element holding the images, used only when the class above is empty.'),
	];

	// Entity pages.
	$form['entity_pages'] = [
		'#type' => 'details',
		'#title' => $this->t('Entity pages'),
		'#open' => FALSE,
	];

	$form['entity_pages']['dfg_3dviewer_entity_id_uri'] = [
		'#default_value' => $default_settings['entity_id_uri'],
		'#type' => 'textfield',
		'#title' => $this->t('Entity ID pattern'),
		'#required' => FALSE,
		'#description' => $this->t('A regular expression (JavaScript) matched against the page&apos;s path; its first group is the entity&apos;s ID, e.g. <code>/wisski/navigate/(.*)/view</code>. Without a match, <code>?id=</code> in the address is used.'),
	];

	$form['entity_pages']['dfg_3dviewer_view_entity_path'] = [
		'#default_value' => $default_settings['view_entity_path'],
		'#type' => 'textfield',
		'#title' => $this->t('Entity page path'),
		'#required' => FALSE,
		'#description' => $this->t('The path an entity&apos;s page starts with, e.g. <code>/wisski/navigate/</code>; written into the manifests the viewer exports.'),
	];

	$form['entity_pages']['dfg_3dviewer_attribute_id'] = [
		'#default_value' => $default_settings['attribute_id'],
		'#type' => 'textfield',
		'#title' => $this->t('Entity ID attribute'),
		'#required' => TRUE,
		'#description' => $this->t('Name of the HTML attribute the viewer sets on its container to the entity&apos;s ID, e.g. <code>wisski_id</code>, for scripts and styles of the page.'),
	];

	$form['backend_wrapper'] = [
		'#type' => 'details',
		'#title' => $this->t('Conversion backend'),
		'#open' => TRUE,
	];

	$form['backend_wrapper']['dfg_3dviewer_conversion_backend'] = [
		'#default_value' => $default_settings['conversion_backend'],
		'#type' => 'select',
		'#options' => [
			'docker' => $this->t('Standalone worker container (Docker) - recommended'),
			'local' => $this->t('Local scripts (scripts/convert.py + render_thumbnails.py, requires Python and Blender on this host)'),
		],
		'#title' => $this->t('Conversion backend'),
		'#description' => $this->t('Where an uploaded model is converted to GLB and its thumbnails rendered: the module&apos;s scripts on this host (Python and Blender installed here), or the standalone worker container over HTTP (<code>docker compose up -d --build worker</code> in the module&apos;s folder; docs/drupal.md). Conversions run in the queue <code>dfg_3dviewer_convert</code>.'),
    ];

	$form['backend_wrapper']['dfg_3dviewer_worker_url'] = [
		'#default_value' => $default_settings['worker_url'],
		'#type' => 'textfield',
		'#title' => $this->t('Worker container URL'),
		'#required' => false,
		'#description' => $this->t('Base URL of the worker container as this Drupal server reaches it, e.g. <code>http://worker:8080</code> (same Docker network) or a remote https URL. Used for conversions; the viewer in the browser gets the address below.'),
		'#states' => [
			'visible' => [
				':input[name="dfg_3dviewer_conversion_backend"]' => ['value' => 'docker'],
			],
		],
    ];

	$form['backend_wrapper']['dfg_3dviewer_worker_browser_url'] = [
		'#default_value' => $default_settings['worker_browser_url'],
		'#type' => 'textfield',
		'#title' => $this->t('Worker address for the viewer in the browser'),
		'#required' => false,
		'#description' => $this->t('Where visitors&apos; browsers reach the worker, for the viewer&apos;s tools that ask it: live link, AI, upload, the suggested scene, the models it serves. A public address, e.g. <code>https://worker.example.org</code>, or a path on this site that a proxy passes to it, e.g. <code>/worker</code>. Not the address above when that one is only reachable from this server (<code>http://worker:8080</code>, <code>localhost</code>). Empty: the site&apos;s own <code>/api/</code>, for a site that serves the worker under its own address. With a worker on another address, signing in to it keeps its session in the browser as a token.'),
    ];

	$form['interface_wrapper'] = [
		'#type' => 'details',
		'#title' => $this->t('Toolbar and tools'),
		'#open' => TRUE,
	];

	$form['interface_wrapper']['dfg_3dviewer_ui'] = [
		'#default_value' => $default_settings['ui'],
		'#type' => 'select',
		'#options' => [
			'menus' => $this->t('Menus (grouped menu bar)'),
			'classic' => $this->t('Classic (icon toolbar)'),
		],
		'#title' => $this->t('Toolbar layout'),
		'#description' => $this->t('<code>viewer.ui</code>. <code>?ui=</code> in the page address overrides it.'),
	];

	$form['interface_wrapper']['dfg_3dviewer_editor'] = [
		'#default_value' => $default_settings['editor'],
		'#type' => 'checkbox',
		'#title' => $this->t('Toolbar and editing (<code>viewer.editor</code>)'),
		'#description' => $this->t('Unchecked: no toolbar, no clipping or materials panels and no saving of the model&apos;s settings - visitors only look at the model.'),
	];

	$form['interface_wrapper']['dfg_3dviewer_tools'] = [
		'#default_value' => $default_settings['tools'],
		'#type' => 'textfield',
		'#maxlength' => 1024,
		'#title' => $this->t('Tools offered (<code>viewer.tools</code>)'),
		'#description' => $this->t('<code>all</code> offers every tool. <code>all -ruler -liveLink</code> offers every tool except those. A plain list such as <code>navigation look ruler annotate</code> offers only those. Words may name a tool, a menu (<code>look</code>, <code>analysis</code>, <code>model</code>, <code>story</code>, <code>file</code>, <code>settings</code>, <code>navigation</code>, <code>device</code>) or a classic group (<code>transform</code>, <code>display</code>, <code>view</code>, <code>appearance</code>, <code>inspect</code>, <code>help</code>); separate them with spaces or commas. A page address can narrow this further with <code>?tools=</code>, never widen it. Tools that need the worker&apos;s <code>/api</code> (live link, AI) do not work on a site that does not proxy it: leave them out with <code>-liveLink</code>. Some tools show only where they can work (point cloud settings with a point cloud...). Unknown names are reported in the browser&apos;s console; docs/viewer-settings.md lists every tool.'),
	];

	$form['interface_wrapper']['dfg_3dviewer_viewer_overrides'] = [
		'#default_value' => $default_settings['viewer_overrides'],
		'#type' => 'textarea',
		'#rows' => 6,
		'#title' => $this->t('Other viewer settings (JSON)'),
		'#description' => $this->t('A JSON object merged into <code>viewer</code> in viewer-settings.json, for settings this form has no field for, e.g. <code>{"presentationMode": true, "measurement": {"modelUnitInMeters": 0.01}, "intro": {"enabled": false}}</code>. It wins over the fields above; a key taken out of it is taken out of the file on saving. See docs/viewer-settings.md.'),
	];

	$this->addFieldPickers($form, $form_state);

    $form['submit'] = [
		'#type' => 'submit',
		'#value' => $this->t('Submit'),
    ];
    return $form;
  }

	public function validateForm(array &$form, FormStateInterface $form_state) {
		$worker_browser_url = trim((string) $form_state->getValue('dfg_3dviewer_worker_browser_url'));
		if ($worker_browser_url !== '' && !preg_match('~^(https?://[^\s/]+(/\S*)?|/[^/\s]\S*)$~i', $worker_browser_url)) {
			$form_state->setErrorByName('dfg_3dviewer_worker_browser_url', $this->t('An http(s) address, e.g. https://worker.example.org, or a path on this site starting with /, e.g. /worker.'));
		}
		$pickers = array_merge([['fields', 'dfg_3dviewer_entitybundle']], self::FIELD_PICKERS);
		foreach ($pickers as [, $name]) {
			if ($form_state->getValue($name) === self::OTHER) {
				$other = trim((string) $form_state->getValue($name . '_other'));
				if ($other === '') {
					$form_state->setErrorByName($name . '_other', $this->t('Type the ID, or choose one from the list.'));
				}
				$form_state->setValue($name, $other);
			}
		}
		// The gallery's image class follows from the thumbnails field, as Drupal
		// writes it (field--name-<field name>).
		if (trim((string) $form_state->getValue('dfg_3dviewer_gallery_image_class')) === '' && trim((string) $form_state->getValue('dfg_3dviewer_image_generation')) !== '' && !$form_state->getValue('dfg_3dviewer_lightweight')) {
			$form_state->setValue('dfg_3dviewer_gallery_image_class', Html::getClass('field--name-' . trim((string) $form_state->getValue('dfg_3dviewer_image_generation'))));
		}
		$overrides = trim((string) $form_state->getValue('dfg_3dviewer_viewer_overrides'));
		if ($overrides !== '') {
			$decoded = json_decode($overrides, TRUE);
			if (!is_array($decoded) || $this->isList($decoded)) {
				$form_state->setErrorByName('dfg_3dviewer_viewer_overrides', $this->t('Other viewer settings must be a JSON object: @error', ['@error' => json_last_error_msg()]));
			}
		}
		foreach (['dfg_3dviewer_main_url', 'dfg_3dviewer_basenamespace', 'dfg_3dviewer_metadata_url', 'dfg_3dviewer_json_export_base_url'] as $field) {
			$value = trim((string) $form_state->getValue($field));
			if ($value !== '' && !preg_match('@^https?://[^/\s]+@i', $value)) {
				$form_state->setErrorByName($field, $this->t('Give a full address starting with http:// or https://.'));
			}
		}
		foreach (['dfg_3dviewer_scale_container_x', 'dfg_3dviewer_scale_container_y'] as $field) {
			$value = str_replace(',', '.', trim((string) $form_state->getValue($field)));
			if (!is_numeric($value) || (float) $value <= 0) {
				$form_state->setErrorByName($field, $this->t('A number above 0, e.g. 1 or 1.4.'));
			}
			else {
				$form_state->setValue($field, $value);
			}
		}
		$height = strtolower(str_replace(',', '.', trim((string) $form_state->getValue('dfg_3dviewer_height'))));
		if ($height !== '' && dfg_3dviewer_css_height($height) === '') {
			$form_state->setErrorByName('dfg_3dviewer_height', $this->t('A CSS length: a number above 0 and a unit, px, vh, svh, dvh, lvh, rem or em, e.g. 60vh or 600px.'));
		}
		else {
			$form_state->setValue('dfg_3dviewer_height', $height);
		}
		$pattern = (string) $form_state->getValue('dfg_3dviewer_entity_id_uri');
		if ($pattern !== '' && @preg_match('~' . str_replace('~', '\~', $pattern) . '~', '') === FALSE) {
			$form_state->setErrorByName('dfg_3dviewer_entity_id_uri', $this->t('Not a valid regular expression.'));
		}
		if (!preg_match('/^[A-Za-z][\w:.-]*$/', trim((string) $form_state->getValue('dfg_3dviewer_container')))) {
			$form_state->setErrorByName('dfg_3dviewer_container', $this->t('An HTML ID: a letter, then letters, digits, "-", "_", ":" or ".".'));
		}
		// The assets path must be a folder of this site (the old default,
		// <module>/viewer, is not the build's assets).
		$assets = $this->normalizeBaseModulePath((string) $form_state->getValue('dfg_3dviewer_base_module_path'));
		if ($assets !== '') {
			$base = rtrim((string) \Drupal::request()->getBasePath(), '/');
			$relative = ($base !== '' && str_starts_with($assets, $base . '/')) ? substr($assets, strlen($base)) : $assets;
			if (!is_dir(DRUPAL_ROOT . $relative) || !file_exists(DRUPAL_ROOT . $relative . '/css/viewer.css')) {
				$form_state->setErrorByName('dfg_3dviewer_base_module_path', $this->t('No viewer build at @path. Leave it empty for @default.', ['@path' => $assets, '@default' => dfg_3dviewer_default_assets_path()]));
			}
		}
		if (trim((string) $form_state->getValue('dfg_3dviewer_tools')) === '') {
			$form_state->setValue('dfg_3dviewer_tools', 'all');
		}
		if ($form_state->getValue('dfg_3dviewer_lightweight')) {
			$optional_fields = [
				'dfg_3dviewer_metadata_url',
				'dfg_3dviewer_json_export_base_url',
				'dfg_3dviewer_api_3d_file_field',
				'dfg_3dviewer_image_generation',
				'dfg_3dviewer_field_df',
				'dfg_3dviewer_export_viewer',
				'dfg_3dviewer_export_viewer_url',
				'dfg_3dviewer_gallery_container',
				'dfg_3dviewer_gallery_image_class',
				'dfg_3dviewer_gallery_image_id',
			];

			foreach ($optional_fields as $field) {
				$form_state->setValue($field, '');
			}
		}
	}

  /**
   *
   */
  public function submitForm(array &$form, FormStateInterface $form_state) {

    $settings = $form['#dfg_3dviewer_settings'];
    $new_vals = $form_state->getValues();
    $normalized_base_module_path = $this->normalizeBaseModulePath((string) $new_vals['dfg_3dviewer_base_module_path']);
    // The keys the JSON field set last time: those taken out of it now are
    // taken out of viewer-settings.json too.
    $previous_overrides = json_decode((string) $settings->get('dfg_3dviewer_viewer_overrides'), TRUE);

    $settings->set('dfg_3dviewer_basenamespace', $new_vals['dfg_3dviewer_basenamespace']);
    $settings->set('dfg_3dviewer_main_url', $new_vals['dfg_3dviewer_main_url']);
    $settings->set('dfg_3dviewer_metadata_url', $new_vals['dfg_3dviewer_metadata_url']);
    $settings->set('dfg_3dviewer_json_export_base_url', $new_vals['dfg_3dviewer_json_export_base_url']);
    $settings->set('dfg_3dviewer_entitybundle', $new_vals['dfg_3dviewer_entitybundle']);
    $settings->set('dfg_3dviewer_container', $new_vals['dfg_3dviewer_container']);
    $settings->set('dfg_3dviewer_height', (string) $new_vals['dfg_3dviewer_height']);
    $settings->set('dfg_3dviewer_viewer_file_upload', $new_vals['dfg_3dviewer_viewer_file_upload']);
    $settings->set('dfg_3dviewer_viewer_file_name', $new_vals['dfg_3dviewer_viewer_file_name']);
    $settings->set('dfg_3dviewer_api_3d_file_field', $new_vals['dfg_3dviewer_api_3d_file_field']);
    $settings->set('dfg_3dviewer_image_generation', $new_vals['dfg_3dviewer_image_generation']);
    $settings->set('dfg_3dviewer_field_df', $new_vals['dfg_3dviewer_field_df']);
    $settings->set('dfg_3dviewer_lightweight', $new_vals['dfg_3dviewer_lightweight']);
    $settings->set('dfg_3dviewer_scale_container_x', $new_vals['dfg_3dviewer_scale_container_x']);
    $settings->set('dfg_3dviewer_scale_container_y', $new_vals['dfg_3dviewer_scale_container_y']);
    $settings->set('dfg_3dviewer_gallery_container', $new_vals['dfg_3dviewer_gallery_container']);
    $settings->set('dfg_3dviewer_gallery_image_class', $new_vals['dfg_3dviewer_gallery_image_class']);
    $settings->set('dfg_3dviewer_gallery_image_id', $new_vals['dfg_3dviewer_gallery_image_id']);
    $settings->set('dfg_3dviewer_base_module_path', $normalized_base_module_path);
    $settings->set('dfg_3dviewer_entity_id_uri', $new_vals['dfg_3dviewer_entity_id_uri']);
    $settings->set('dfg_3dviewer_view_entity_path', $new_vals['dfg_3dviewer_view_entity_path']);
    $settings->set('dfg_3dviewer_attribute_id', $new_vals['dfg_3dviewer_attribute_id']);
	$settings->set('dfg_3dviewer_export_viewer', $new_vals['dfg_3dviewer_export_viewer']);
	$settings->set('dfg_3dviewer_export_viewer_url', $new_vals['dfg_3dviewer_export_viewer_url']);
	$settings->set('dfg_3dviewer_conversion_backend', $new_vals['dfg_3dviewer_conversion_backend']);
	$settings->set('dfg_3dviewer_worker_url', rtrim((string) $new_vals['dfg_3dviewer_worker_url'], '/'));
	$settings->set('dfg_3dviewer_worker_browser_url', rtrim(trim((string) $new_vals['dfg_3dviewer_worker_browser_url']), '/'));
	$settings->set('dfg_3dviewer_ui', $new_vals['dfg_3dviewer_ui']);
	$settings->set('dfg_3dviewer_tools', trim((string) $new_vals['dfg_3dviewer_tools']));
	$settings->set('dfg_3dviewer_editor', (bool) $new_vals['dfg_3dviewer_editor']);
	$settings->set('dfg_3dviewer_viewer_overrides', trim((string) $new_vals['dfg_3dviewer_viewer_overrides']));
	$settings->set('dfg_3dviewer_ground', (string) $new_vals['dfg_3dviewer_ground']);
	$settings->set('dfg_3dviewer_background', trim((string) $new_vals['dfg_3dviewer_background']));
	$settings->set('dfg_3dviewer_gallery_build', (bool) $new_vals['dfg_3dviewer_gallery_build']);
	$settings->set('dfg_3dviewer_gallery_position', (string) $new_vals['dfg_3dviewer_gallery_position']);

    $settings->save();

	// Create an array with only the keys you want to store
	$data_to_store = [
		'baseNamespace' => $new_vals['dfg_3dviewer_basenamespace'],
		'mainUrl' => $new_vals['dfg_3dviewer_main_url'],
		'metadataUrl' => $new_vals['dfg_3dviewer_metadata_url'],
		'jsonExportBaseUrl' => $new_vals['dfg_3dviewer_json_export_base_url'],
		'baseModulePath' => $normalized_base_module_path !== '' ? $normalized_base_module_path : dfg_3dviewer_default_assets_path(),
		// Empty: removed from the file, the viewer calls the page's own /api/.
		'workerUrl' => rtrim(trim((string) $new_vals['dfg_3dviewer_worker_browser_url']), '/') ?: NULL,
		'entity' => [
			'bundle' => $new_vals['dfg_3dviewer_entitybundle'],
			'fieldDf' => $new_vals['dfg_3dviewer_field_df'],
			'idUri' => $new_vals['dfg_3dviewer_entity_id_uri'],
			'viewEntityPath' => $new_vals['dfg_3dviewer_view_entity_path'],
			'attributeId' => $new_vals['dfg_3dviewer_attribute_id'],
			'exportViewer' => $new_vals['dfg_3dviewer_export_viewer'],
			'exportViewerUrl' => $new_vals['dfg_3dviewer_export_viewer_url'],
		],
		'viewer' => [
			'container' => $new_vals['dfg_3dviewer_container'],
			'fileUpload' => $new_vals['dfg_3dviewer_viewer_file_upload'],
			'fileName' => $new_vals['dfg_3dviewer_viewer_file_name'],
			'api3dFileField' => $new_vals['dfg_3dviewer_api_3d_file_field'],
			'imageGeneration' => $new_vals['dfg_3dviewer_image_generation'],
			'lightweight' => $new_vals['dfg_3dviewer_lightweight'],
			'ui' => $new_vals['dfg_3dviewer_ui'],
			'editor' => (bool) $new_vals['dfg_3dviewer_editor'],
			'tools' => trim((string) $new_vals['dfg_3dviewer_tools']),
			'scaleContainer' => [
				'x' => $new_vals['dfg_3dviewer_scale_container_x'],
				'y' => $new_vals['dfg_3dviewer_scale_container_y']
			],
			'gallery' => [
				'build' => (bool) $new_vals['dfg_3dviewer_gallery_build'],
				'position' => $new_vals['dfg_3dviewer_gallery_position'],
				'container' => $new_vals['dfg_3dviewer_gallery_container'],
				'imageClass' => $new_vals['dfg_3dviewer_gallery_image_class'],
				'imageId' => $new_vals['dfg_3dviewer_gallery_image_id'],
			]
		],
	];

	// Empty: the viewer's own default (an earlier text value in the file is
	// removed; a value the field cannot show, such as an object, is kept).
	$file_viewer = $this->readSettingsFile()['viewer'] ?? [];
	foreach (['ground', 'background'] as $key) {
		$value = trim((string) $new_vals['dfg_3dviewer_' . $key]);
		if ($value !== '') {
			$data_to_store['viewer'][$key] = $value;
		}
		elseif (!isset($file_viewer[$key]) || is_string($file_viewer[$key])) {
			$data_to_store['viewer'][$key] = NULL;
		}
	}

	$overrides = json_decode(trim((string) $new_vals['dfg_3dviewer_viewer_overrides']), TRUE);
	if (is_array($overrides)) {
		$data_to_store['viewer'] = $this->mergeSettings($data_to_store['viewer'], $overrides);
	}
	else {
		$overrides = [];
	}

	$file_path = $this->settingsFilePath();

	// Keep the viewer's other settings (rendering, tiles, ai...): the form
	// only replaces the keys it manages.
	$existing = $this->readSettingsFile();
	if ($existing) {
		if (is_array($previous_overrides) && isset($existing['viewer']) && is_array($existing['viewer'])) {
			foreach (array_keys($previous_overrides) as $key) {
				if (!array_key_exists($key, $overrides) && !array_key_exists($key, $data_to_store['viewer'])) {
					unset($existing['viewer'][$key]);
				}
			}
		}
		$data_to_store = $this->mergeSettings($existing, $data_to_store);
	}

	foreach (['ground', 'background'] as $key) {
		if (($data_to_store['viewer'][$key] ?? NULL) === NULL) {
			unset($data_to_store['viewer'][$key]);
		}
	}
	if (($data_to_store['workerUrl'] ?? NULL) === NULL) {
		unset($data_to_store['workerUrl']);
	}

	// Save file
	if (@file_put_contents($file_path, json_encode($data_to_store, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) === FALSE) {
		$this->messenger()->addError($this->t('The settings are saved in Drupal, but @file could not be written: the web server needs write access to it. The viewer still reads the old file.', ['@file' => $file_path]));
	}
	else {
		$this->messenger()->addStatus($this->t('DFG 3D Viewer settings saved, also to @file.', ['@file' => dfg_3dviewer_build_dir() . '/viewer-settings.json']));
	}
    $form_state->setRedirect('system.admin_config');
  }

}
