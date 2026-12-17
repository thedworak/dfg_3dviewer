const VIEWER_I18N = {
  en: {
    menu: {
      actions: "Viewer actions",
      openActions: "Open viewer actions",
      embed: "Embed",
      exitEmbed: "Exit embed",
      openEmbedOptions: "Open embed options",
      exitEmbedMode: "Exit embed mode",
      shareView: "Share view",
      copyShareView: "Copy share view link",
      download: "Download",
      uploadModel: "Upload & convert",
      openUploadPanel: "Upload a 3D model for conversion",
      openModelsPanel: "ExHUB - models in the repository",
      openLocalFile: "Models on this device",
      openModels: "Models",
      openExampleManifests: "4D scenes",
      openAdminPanel: "Administration (users, plans, limits)",
      openLoginPanel: "Log in or register",
    },
    theme: {
      lightMode: "Light mode",
      darkMode: "Dark mode",
      switchToLightMode: "Switch to light mode",
      switchToDarkMode: "Switch to dark mode",
    },
    fullscreen: {
      mode: "Fullscreen mode",
      enter: "Fullscreen",
      exit: "Exit fullscreen",
      exitMode: "Exit fullscreen mode",
    },
    language: {
      label: "Language: English",
      switchToPolish: "Switch to Polish",
      switchToEnglish: "Switch to English",
      switchToGerman: "Switch to German",
    },
    panelDock: {
      title: "Open panels",
      fold: "tap to fold away",
      busy: "running",
    },
    toolPanel: {
      move: "Move panel (double tap: dock)",
      minimize: "Minimize panel",
      resizeSheet: "Drag to resize, tap: taller or lower",
      restore: "Restore panel",
      close: "Close panel",
      fold: "Fold panel (keep its main setting)",
      unfold: "Unfold panel",
    },
    pageHeader: {
      toggle: "Models, files and account",
    },
    gallery: {
      label: "Views of the model",
      dialog: "Image viewer",
      open: "Open view {number}: {label}",
      openPlain: "Open view {number}",
      previous: "Previous view",
      next: "Next view",
      close: "Close (Esc)",
      top: "Top",
      show: "Show views",
      hide: "Hide views",
      view: "View {number}",
      zoomReset: "Reset zoom",
      hint: "Scroll or pinch to zoom · double-click for detail · arrows to browse",
    },
    credits: {
      title: "Credits",
      close: "Close",
      changelog: "Changelog",
    },
    introOverlay: {
      button: "Intro",
    },
    bugReport: {
      button: "Report a bug",
      title: "Report a bug",
      description: "What went wrong? What did you do just before?",
      email: "E-mail (optional, if we may ask you about it)",
      includeDiagnostics: "Attach technical details (device, browser, model, recent errors)",
      privacy: "The report goes to the viewer's developers only.",
      send: "Send report",
      cancel: "Cancel",
      sent: "Thank you - the report was sent.",
      failed: "The report could not be sent. Please try again later.",
    },
    hints: {
      close: "Not now",
      pickingSelect: "Select at least one face to add annotation.",
      picking: "Click a face, Ctrl + click to add more, Shift + drag to select an area",
      pickingSelected: "{count} faces selected · Enter: add annotation · Esc: clear",
      pickingTouch: "Tap faces to select them, tap again to deselect",
      pickingSelectedTouch: "{count} faces selected · tap a face to add or remove it",
      pickingAnnotate: "Add annotation",
      pickingClear: "Clear",
      clipping: "Drag active clipping plane helper to adjust cut",
    },
    controls: {
      enablePickingMode: "Enable picking mode",
      disablePickingMode: "Disable picking mode",
      enableDistanceMeasurement: "Enable distance measurement",
      disableDistanceMeasurement: "Disable distance measurement",
      selectedFaces: "Selected faces",
    },
    gui: {
      manifestPreview: "Preview manifest",
      on: "ON",
      off: "OFF",
      environmentMapNeutral: "Neutral",
      environmentMapSunny: "Sunny",
      environmentMapStudio: "Studio",
      environmentMapGoldenHour: "Golden hour",
      environmentMapBackground: "Show as background",
      environmentMapBlur: "Background blur",
      transform: "Transform",
      annotateAdd: "Add annotation",
      annotateImport: "Import annotations",
      annotateExport: "Export annotations",
      backgroundColorOuter: "Background colour (outer)",
      groundTitle: "Ground",
      ground: {
        contact: "Contact shadow",
        mirror: "Mirror",
        grid: "Grid",
        turntable: "Turntable",
        spotlight: "Spotlight",
        dots: "Dot grid",
        studio: "Studio",
        livingroom: "Living room",
        evening: "Evening",
        gallery: "Gallery",
        vitrine: "Display case",
        shelf: "Shelf",
        desk: "Desk",
        terrace: "Terrace",
      },
      groundSection: {
        surfaces: "Surface",
        rooms: "Room",
      },
      groundRoom: {
        settings: "Room settings",
        brightness: "Brightness",
        wallColor: "Wall colour",
        reset: "Room's own light and colours",
        surface: "Base",
        surfaces: { own: "Room's own", oak: "Oak", walnut: "Walnut", marble: "Marble", linen: "Linen", concrete: "Concrete", black: "Black lacquer" },
        time: "Time of day",
        times: { morning: "Morning", noon: "Noon", dusk: "Dusk" },
        shadows: "Object's shadow",
      },
      enableClippingPlanesMode: "Section planes",
      disableClippingPlanesMode: "Hide section planes",
      annotatePhotos: "Historical photos",
      mainMenu: "Main menu",
      moveToolbar: "Move toolbar",
      orbit: "Navigation mode",
      controls: "Controls",
      editor: "Editor",
      transform3dObject: "Transform 3D Object",
      transformLight: "Transform Light",
      lightDirection: "Direction",
      lightHeight: "Height",
      lightReset: "Fit to the model",
      light: "Light",
      keyLight: "Key light",
      lightPlacement: "Placement",
      lightHandles: "Handles",
      lightsNote: "The added lights are saved in the exported manifest.",
      splatLighting: "Gaussian splats",
      splatLightingEnabled: "Lit by the lights",
      splatLightingStrength: "Strength",
      splatLightingOcclusion: "Occlusion",
      splatLightingVolume: "Lit by the surface volume of the upload: occlusion, and shadows from the lights that cast them.",
      splatLightingNoVolume: "Lit by the splats' own orientation: no surface volume for occlusion and shadows (built by the worker on upload).",
      keyLightStays: "The key light stays: switch it off instead",
      sceneLights: "Scene lights",
      sceneCameras: "Scene cameras",
      camerasEmpty: "No cameras yet: add one from the current view.",
      cameraSwitch: "Switch",
      cameraPrevious: "Previous",
      cameraNext: "Next",
      addCameraFromView: "Camera from the current view",
      removeCamera: "Remove camera",
      cameraLookThrough: "Look through",
      cameraFromView: "Set to the current view",
      cameraMakeStart: "Make it the start view",
      cameraStart: "Start",
      cameraLens: "Lens",
      cameraProjection: "Projection",
      cameraTypePerspective: "Perspective",
      cameraTypeOrthographic: "Orthographic",
      cameraFov: "Field of view",
      camerasNote: "The cameras are saved in the exported manifest; the first one is the start view.",
      addLight: "Add light",
      removeLight: "Remove light",
      lightName: "Name",
      lightEnabled: "On",
      lightCastShadow: "Shadows",
      lightConeAngle: "Cone angle",
      lightPenumbra: "Soft edge",
      lightTypeDirectional: "Directional light",
      lightTypePoint: "Point light",
      lightTypeSpot: "Spot light",
      transformMode: "Transform Mode",
      directionalLight: "Directional Light",
      ambientLight: "Ambient Light",
      ambient: "Ambient",
      lights: "Lights",
      cameraLight: "Camera Light",
      backgroundColor: "Background Color",
      BackgroundColorOuter: "Background Color Outer",
      backgroundType: "Background Type",
      clippingPlanes: "Clipping Planes",
      clippingFolder: "Clipping Planes",
      displayHelperX: "Show X helper",
      displayHelperY: "Show Y helper",
      displayHelperZ: "Show Z helper",
      constantX: "Constant X",
      constantY: "Constant Y",
      constantZ: "Constant Z",
      visible: "Visible cutting",
      materials: "Materials",
      metadata: "Annotations",
      saveProperties: "Save properties",
      saveClippingPlanes: "Section cuts",
      saveMeasurements: "Measurements",
      hierarchy: "Hierarchy",
      statistics: "Statistics",
      validationReport: "Validation report",
      clearSelectedFaces: "Clear selected faces",
      clearSelectedHierarchy: "Clear selected objects",
      addAnnotations: "Add annotations",
      exportAnnotationsXml: "Export annotations XML",
      importAnnotationsXml: "Import annotations XML",
      IIIFimport: "Import 3IF",
      IIIFexport: "Export IIIF",
      oneExport: "Save as .one4d",
      partAdd: "Add a part from a file…",
      variantAdd: "Add variant from a file…",
      oneUpload: "Save .one4d to the repository",
      resetCameraPosition: "Reset camera position",
      resetSettings: "Reset settings",
      saveSettings: "Save settings",
      renderPreview: "Change main thumbnail",
      generateThumbnails: "Generate thumbnails",
      thumbnailsReasonAdmin: "Reserved for administrators",
      thumbnailsReasonOwner: "Only for the model's owner or an administrator",
      thumbnailsReasonUpload: "Only for models uploaded to the repository",
      color: "Color",
      intensity: "Intensity",
      metalness: "Metalness",
      emissive: "Emissive",
      position: "Position",
      rotation: "Rotation",
      camera: "Camera",
      performance: "Performance",
      highPerformance: "High-performance",
      lowPower: "Low-power",
      default: "Default",
      none: "None",
      move: "Move",
      rotate: "Rotate",
      upAxis: "Up axis of the model",
      upAxisYPlus: "Y up (default)",
      upAxisYMinus: "Upside down (-Y up)",
      upAxisZPlus: "Z up",
      upAxisZMinus: "-Z up",
      upAxisXPlus: "X up",
      upAxisXMinus: "-X up",
      scale: "Scale",
      target: "Target",
      local: "Local",
      global: "Global",
      linear: "Linear",
      gradient: "Gradient",
      editMaterial: "Edit material",
      selectByMaterial: "select by material",
      hideAdvancedEditor: "Hide advanced editor",
      showAdvancedEditor: "Show advanced editor",
      showCredits: "Show credits",
      hideCredits: "Hide credits",
      hierarchy: "Hierarchy",
      expand: "Expand toolbar",
      collapse: "Collapse toolbar",
      orthographicProjection: "Switch to orthographic projection",
      perspectiveProjection: "Switch to perspective projection",
      environmentMap: "Environment map",
      environmentMapToggle: "Toggle environment map",
      rendering: "Rendering",
      toneMapping: "Tone mapping",
      toneMappingNeutral: "Neutral",
      toneMappingLinear: "Linear",
      toneMappingNone: "None",
      exposure: "Exposure",
      postprocessing: "Post-processing",
      antialiasing: "Anti-aliasing",
      ambientOcclusion: "Ambient occlusion",
      ambientOcclusionIntensity: "Ambient occlusion strength",
      rakingLight: "Raking light",
      rakingLightDirection: "Direction",
      rakingLightHeight: "Height above the surface",
      rakingLightSweep: "Sweep around",
      antialiasingNone: "None",
      environmentMapIntensity: "Environment map intensity",
      environmentMapStyleNeutral: "Neutral",
      environmentMapStyleSunny: "Sunny",
      environmentMapStyleStudio: "Studio",
      environmentMapStyleGoldenHour: "Golden Hour",
      enableWireframeMode: "Enable wireframe mode",
      disableWireframeMode: "Disable wireframe mode",
      download: "Download model",
      shading: "Shading",
      shadingOriginal: "Original materials",
      shadingStandard: "Standard (PBR)",
      shadingPhong: "Phong",
      shadingLambert: "Lambert",
      shadingToon: "Toon",
      shadingFlat: "Flat shading (show faces)",
      shadingClay: "Clay (no texture)",
      shadingMatcap: "Matcap (studio clay)",
      shadingNormals: "Normals",
      shadingCustom: "Custom shader",
      shadingCustomVertex: "Vertex shader",
      shadingCustomFragment: "Fragment shader",
      shadingCustomApply: "Apply",
      shadingNote: "The model's own materials stay as they are: Original materials shows them again.",
      shadingCustomReset: "Reset to default",
    },
    metadata: {
      modelDetails: "Model details",
      iiifManifest: "IIIF manifest: drag it into another IIIF viewer, or open it",
      metadata: "Metadata",
      visualizedFile: "Visualized file",
      vertices: "Vertices",
      faces: "Faces",
      summary: "{format} · {vertices} vertices",
      title: "Title",
      author: "Author",
      authorAffiliation: "Author affiliation",
      license: "License",
      description: "Description",
      objectType: "Object type",
      reconstructionAuthors: "Reconstruction authors",
      reconstructionPeriod: "Reconstruction period",
      move: "Move",
      close: "Close",
      synthetic: "Synthetic data",
      syntheticNote: "This metadata is invented example data.",
      fields: {
        label: "Title",
        summary: "Summary",
        requiredStatement: "Attribution",
        rights: "Licence",
        provider: "Provider",
        homepage: "Homepage",
        navDate: "Date",
      },
    },
    manifesto: {
      source: "Manifest type",
      refreshExamples: "Refresh the example list",
      invalidUrl: "Please enter a valid manifesto URL.",
      invalidJson: "Please enter a valid manifesto JSON text.",
      scene: "Scene",
      sceneNumber: "Scene {number}",
      scenes: "Scenes",
      hideScenes: "Hide scenes",
      camera: "Camera",
      cameraNumber: "Camera {number}",
      treeView: "Tree",
      jsonView: "JSON",
      expandAll: "Expand all",
      collapseAll: "Collapse all",
      treeItems: "{count} items",
      treeItem: "{count} item",
      treeKey: "{count} key",
      treeKeys: "{count} keys",
      treeEditHint: "Click to edit, Enter to confirm, Esc to cancel",
      retargetTitle: "Use these settings with another model",
      retargetHint: "Lights, rendering and shading stay; annotations, thumbnails, the timeline and the section planes belong to the current model and are left out.",
      retargetPlaceholder: "Model URL (GLB, glTF, OBJ, ...)",
      retargetKeepCamera: "Keep the camera",
      retargetApply: "Apply",
      retargetInvalidUrl: "Enter the URL of a model.",
      retargetNoModel: "No model is loaded whose settings could be used.",
      retargetDone: "Settings applied to {model}. The new manifest is in the text field.",
    },
    iiif: {
      loader: "IIIF Loader",
      collapse: "Collapse",
      expand: "Expand",
      manifest: "IIIF manifest",
      loadFromUrl: "Load from URL",
      loadFromText: "Load from Text",
      manifestUrlPlaceholder: "https://example.org/iiif/manifest.json",
      manifestTextPlaceholder: "Paste IIIF manifest JSON here...",
      invalidUrl: "Please enter a valid IIIF manifest URL.",
      invalidJson: "Please enter a valid IIIF JSON text.",
      optionModelPositionScale: "Model Position and Scale",
      optionModelOrigin: "Model Origin",
      optionModelOriginBg: "Model Origin with background color",
      optionModelPosition: "Model Position",
      optionImageAlbum: "Images as a set: deep zoom, TIFF (Presentation 3, localhost)",
      optionP4Local: "Camera, lights and comments (localhost)",
      optionCamera: "Positioned camera",
      optionLights: "Lights with colours and intensities",
      optionComments: "Comments with their own views",
    },
    aim3if: {
      loader: "AIM3D Loader",
      collapse: "Collapse",
      expand: "Expand",
      modelConfig: "Model configuration",
      loadFromUrl: "Load from URL",
      loadFromText: "Load from Text",
      manifestUrlPlaceholder: "https://example.org/aim3d/manifest.json",
      manifestTextPlaceholder: "Paste AIM3D manifest JSON here...",
      optionDefault: "Default configuration",
      optionBoxLocal: "Box (localhost)",
      optionWolpaLocal: "Wolpa Synagogue (localhost)",
      optionWolpaLocalCeiling: "Wolpa Synagogue - ceiling view (localhost)",
      optionWolpaGoldenHour: "Wolpa Synagogue - golden hour, ACES (localhost)",
      optionWolpaStudio: "Wolpa Synagogue - studio, AgX (localhost)",
      optionWolpaNight: "Wolpa Synagogue - night spotlights, Reinhard (localhost)",
      optionWolpaNightTour: "Wolpa Synagogue - night, annotations and guided tour (localhost)",
      optionWolpaCertainty: "Wolpa Synagogue - Level of Certainty (localhost)",
      optionWolpaToon: "Wolpa Synagogue - toon shading (localhost)",
      optionWolpaOvercast: "Wolpa Synagogue - overcast, Lambert, Cineon (localhost)",
      optionWolpaClayAo: "Wolpa Synagogue - clay, ambient occlusion (localhost)",
      optionWolpaRaking: "Wolpa Synagogue - raking light, sweeping, clay (localhost)",
      optionWolpaRakingTexture: "Wolpa Synagogue - raking light on the textures (localhost)",
      optionWolpaMatcap: "Wolpa Synagogue - matcap studio clay (localhost)",
      optionWolpaFlat: "Wolpa Synagogue - flat shading, faces shown (localhost)",
      optionWolpaNormals: "Wolpa Synagogue - surface normals (localhost)",
      optionWolpaContours: "Wolpa Synagogue - custom shader: contour lines (localhost)",
      optionWolpa4D: "Wolpa Synagogue - 4D timeline: weathering 1730-1936 (localhost)",
    },
    localPreview: {
      loadExampleModel: "Models",
      noExampleModel: "Choose a model",
      currentScene: "Scene: {name}",
    },
    embedPanel: {
      title: "Embed options",
      closeAria: "Close embed options",
      modelUrl: "Model URL",
      modelUrlPlaceholder: "/examples/box.glb",
      entityId: "Entity ID",
      theme: "Theme",
      themeDark: "Dark",
      themeLight: "Light",
      autoRotateSpeed: "Auto-rotate speed",
      cameraPosition: "Position",
      cameraTarget: "Target",
      cameraVectorPlaceholder: "x,y,z",
      fov: "FOV",
      autoRotate: "Auto-rotate",
      disableInteraction: "Disable interaction",
      hideActionMenu: "Hide action menu",
      hideMetadata: "Hide metadata",
      presentationMode: "Presentation mode",
      useCurrentCamera: "Current camera",
      useCurrentCameraHint: "The camera of the viewer behind this window",
      resetFromViewer: "Reset",
      resetFromViewerHint: "All the options as the viewer has them",
      copyUrl: "Copy URL",
      copyIframe: "Copy iframe",
      sectionModel: "Model",
      sectionLook: "Look",
      sectionCamera: "Camera",
      sectionBehaviour: "Behaviour",
      language: "Language",
      languageAuto: "Viewer's default",
      aspect: "Proportions",
      vectorHint: "Give all three numbers, or none",
      fovHint: "FOV: a number from 1 to 179",
      reload: "Reload the preview",
      openTab: "Open in a new tab",
      noSource: "A model URL or an entity ID is needed: a model opened from this device is not on the web.",
      embedUrl: "Embed URL",
      iframeCode: "Iframe code",
      preview: "Preview",
      previewTitle: "Embed preview",
    },
    uploadPanel: {
      username: "Username",
      password: "Password",
      login: "Log in",
      logout: "Log out",
      register: "Register",
      showPassword: "Show password",
      hidePassword: "Hide password",
      limitsUploads: "Uploads",
      limitsHour: "{used}/{limit} this hour",
      limitsDay: "{used}/{limit} today",
      limitsStorage: "Storage: {used}/{limit} MB",
      limitsModels: "Models: {used}/{limit}",
      limitRateHour: "Upload limit reached ({limit} per hour). Try again in {minutes} min.",
      limitRateDay: "Daily upload limit reached ({limit} per day). Try again in {minutes} min.",
      limitConcurrent: "You already have {limit} model(s) being converted. Wait until they finish.",
      limitStorage: "Storage limit reached ({limit} MB). Delete a model to free space.",
      limitModels: "Model limit reached ({limit}). Delete a model to upload a new one.",
      title: "Upload & convert model",
      closeAria: "Close upload panel",
      fileLabel: "3D model file",
      urlLabel: "…or a link to the file",
      urlPlaceholder: "https://example.org/model.glb",
      urlInvalid: "Enter a full link starting with https:// or http://.",
      urlNoFile: "The link must point to a model file, e.g. …/model.glb.",
      chooseFileOrUrl: "Choose a file or paste a link to one.",
      severalFiles: "Choose one model, or GLB/glTF files with the textures they name.",
      resourcesMissing: "{model} names files not chosen ({count}): {names}. Choose them together with the model, or upload a ZIP of both.",
      downloading: "Downloading the file...",
      urlFetchError: "Could not import the link: {reason}",
      urlUnsupported: "This repository cannot import from links.",
      formatsHint: "Supported: abc, dae, fbx, obj, ply, stl, wrl, x3d, ifc, blend, gml, glb, usd/usda/usdc/usdz, step/stp, iges/igs, 3mf, skp (SketchUp), gltf, 3ds, pcd, xyz, amf, kmz, vox, lwo, point clouds las/laz/e57, Gaussian splats spz/splat/ksplat/sog/rad,, image stacks (Leica .lif, TIFF / OME-TIFF / Zeiss LSM or a .zip of TIFF / PNG / JPEG / BMP slices, NRRD, NIfTI .nii/.nii.gz or .hdr + .img (also Analyze 7.5) in a .zip, MetaImage .mha/.mhd, MRC .mrc/.rec, Volume Graphics .vgi or Nikon .xtekct with their .vol in a .zip, DICOM .dcm or a .zip of a series, Zeiss .czi, Imaris .ims), or a .zip archive containing one of these. STEP/IGES, 3MF, SketchUp and USD are converted to GLB; the gltf … lwo group is uploaded as-is, without thumbnails; point clouds (and a .ply without faces) become streamed 3D Tiles, except a .ply of Gaussian splats, which is shown as uploaded.",
      submit: "Upload & convert",
      uploading: "Uploading...",
      private: "Private",
      privateHint: "Only you and admins see it in the model list; anyone with its link can still open it.",
      tooLargeWorker: "The server refused the file: {reason}",
      tooLargeCloudflare: "The file is larger than Cloudflare lets through (100 MB on the Free and Pro plans), so it never reached the server.",
      tooLargeProxy: "A proxy in front of the server refused the file as too large (nginx client_max_body_size).",
      unsupportedFormat: "Unsupported file format: .{ext}",
      webglUnavailable: "WebGL is unavailable in your browser. Enable hardware acceleration or update your graphics drivers.",
      uploadError: "Upload failed. Please try again.",
    },
    loginPanel: {
      turnstileError: "The check did not work. Reload the page or try again in a moment.",
      turnstileUnavailable: "The check could not be loaded. Check your connection and try again.",
      turnstilePending: "Confirm that you are not a robot first.",
      changePassword: "Change password",
      changePasswordTitle: "Change password",
      changePasswordConfirm: "Change password",
      changePasswordNote: "You stay signed in here; other devices are signed out.",
      currentPassword: "Current password",
      newPassword: "New password",
      repeatPassword: "Repeat the new password",
      newPasswordMissing: "Enter a new password.",
      passwordsDiffer: "The two new passwords are not the same.",
      forgotPassword: "Forgot password?",
      forgotTitle: "Reset password",
      forgotIntro: "Enter your username or e-mail address. We will send a link for choosing a new password to the address of the account.",
      forgotIdentifier: "Username or e-mail",
      forgotIdentifierMissing: "Enter your username or e-mail address.",
      forgotConfirm: "Send link",
      forgotSent: "If the account exists, a link has been sent to its e-mail address. It works for an hour.",
      resetTitle: "Choose a new password",
      resetConfirm: "Save password",
      resetDone: "Password changed. Log in as {user} with the new password.",
      acceptTerms: "I agree to the {terms} and the {privacy}. Objectionable content and abusive users are not tolerated.",
      acceptTermsRequired: "To register, agree to the Terms of Use.",
      deleteTitle: "Delete account",
      deleteIntro: "This permanently deletes the account {user} on this repository, right away. It cannot be undone. Deleted are:",
      deleteWhatAccount: "your username, e-mail address and password",
      deleteWhatModels: "every model you uploaded, with its converted files and thumbnails",
      deleteWhatPlan: "the app plan linked to the account",
      deleteSubscriptionNote: "A subscription is not cancelled by deleting the account: it belongs to your Apple ID or Google account. Cancel it in the store's subscription settings first, if you have one. Purchases can be restored on this device later.",
      deletePassword: "Enter your password to confirm",
      deletePasswordMissing: "Enter your password.",
      deleteConfirm: "Delete account",
      title: "Account",
      closeAria: "Close account panel",
      notRequired: "Accounts are not enabled on this server.",
      openSignedIn: "Signed in as {user}",
      planTitle: "Plan bought in the app",
    },
    modelsPanel: {
      reportAria: "Report {name} or block its uploader",
      reportTitle: "Report or block",
      reportIntro: "Report \"{name}\" to the moderators of this repository. They review reports within 24 hours and remove content that breaks the terms of use.",
      reportReason: "Reason",
      reportReason_offensive: "Offensive or inappropriate",
      reportReason_sexual: "Sexual content",
      reportReason_violence: "Violence or dangerous content",
      reportReason_hate: "Hate speech or harassment",
      reportReason_copyright: "Copyright infringement",
      reportReason_spam: "Spam or misleading",
      reportReason_other: "Something else",
      reportDetails: "Details (optional)",
      reportBlock: "Also block {user}: hide all their models on this device",
      reportSend: "Report",
      reportError: "The report could not be sent. Try again later.",
      block: "Block",
      blockConfirm: "Block {user}? Their models will be hidden on this device. You can unblock them under the list.",
      blockedUsers: "Blocked users: {count} ({models} models hidden) - manage",
      blockedTitle: "Blocked users",
      blockedIntro: "Models of these users are hidden on this device. Unblock a user to see their models again.",
      blockedNone: "No blocked users.",
      blockedDone: "Done",
      unblock: "Unblock",
      underReview: "Reported - hidden from others until reviewed",
      oneFormat: "The One container (.one4d): the model with its scene in one file",
      title: "ExHUB",
      closeAria: "Close models panel",
      empty: "No previously generated models yet.",
      loadError: "Could not load previous models.",
      deleteAria: "Delete {name}",
      makePrivate: "Make {name} private - only you and admins see it in this list",
      makePublic: "{name} is private - show it to everyone",
      deleteConfirm: 'Delete "{name}"? This permanently removes the converted model and its renders.',
      deleteAction: "Delete",
      deleteCancel: "Cancel",
      repositoryLabel: "Repository address",
      repositorySave: "Connect",
      exhub: "ExHUB",
      repositoryChoose: "Repository",
      repositoryAdd: "Add a repository by its address",
      repositoryRemove: "Remove this repository",
      noRepository: "Enter the repository address to browse its models.",
      saveOffline: "Keep {name} on this device",
      savedOffline: "{name} is on this device",
      offline: "No internet connection. Models on this device still work.",
      unreachable: "The repository is not responding. Models on this device still work.",
    },
    modelMetadata: {
      title: "Describe the model",
      oneCoarse: "Add a light first level (opens in seconds; the full model streams in behind it)",
      oneCoarseHint: "Made here, from the model's own geometry and textures: it takes a while for a big model.",
      editTitle: "Edit model metadata",
      intro: "Fields marked * are required. The type, place, date and unit also help to pick the model's scale and lighting.",
      choose: "Choose...",
      notSpecified: "Not specified",
      unitUnknown: "Unknown",
      unitHint: "What one unit of the file measures - for the scale.",
      datePlaceholder: "e.g. 1890, 15th c., 2024-05-12",
      copyrightPlaceholder: "e.g. © 2024 Museum of ...",
      locationPlaceholder: "e.g. Kraków, Wawel Hill",
      required: "Enter the name and choose the type.",
      cancel: "Cancel",
      save: "Save",
      upload: "Upload & convert",
      edit: "Edit metadata",
      add: "Add metadata",
      editAria: "Edit the metadata of {name}",
      saveError: "Could not save the metadata: {reason}",
      unsupported: "this repository does not keep metadata",
      fields: {
        name: "Name",
        type: "Type",
        author: "Author",
        copyright: "Copyright",
        license: "Licence",
        date: "Date",
        location: "Place",
        unit: "Model unit",
        description: "Description",
      },
      types: {
        building: "Building / architecture",
        interior: "Interior",
        urban: "Town / settlement",
        site: "Site / landscape",
        object: "Object / artefact",
        sculpture: "Sculpture / architectural detail",
        other: "Other",
      },
      licenses: {
        "public-domain": "Public domain",
        "all-rights-reserved": "All rights reserved",
      },
      units: { m: "metres", cm: "centimetres", mm: "millimetres", in: "inches", ft: "feet", "µm": "micrometres" },
    },
    modelsMeta: {
      uploadedBy: "Uploaded by",
      private: "Private: only its owner and admins see it in this list",
      uploaded: "Uploaded",
      saved: "Saved",
      size: "Size",
    },
    libraryPanel: {
      title: "Models on this device",
      closeAria: "Close",
      browse: "Browse files…",
      empty: "No models on this device yet.",
      fromRepository: "From the repository",
      fromDevice: "From this device",
      deleteAria: "Remove {name} from this device",
      deleteConfirm: 'Remove "{name}" from this device?',
      deleteAction: "Remove",
    },
    modelsSource: {
      aria: "Where the models come from",
      local: "On this device",
      remote: "ExHUB",
      examples: "4D scenes",
    },
    examplesPanel: {
      title: "4D scenes",
      closeAria: "Close",
      aim3d: "AIM3D manifests",
      iiif: "IIIF manifests",
      bundled: "In the app, works offline",
      online: "Needs an internet connection",
      thumbnails: "Thumbnails saved in the manifest: {count}",
      refresh: "Refresh",
      search: "Search the scenes",
      searchPlaceholder: "Search scenes...",
      filterAria: "Show only scenes with",
      clearFilter: "Clear",
      noMatch: "No scene matches.",
    },
    ai: {
      disclaimer: "Generated by AI - check it before relying on it.",
      thinking: "The AI assistant is looking at it...",
      offline: "The AI assistant could not be reached.",
      failed: "The AI assistant could not answer.",
      timeout: "The AI answer took too long. Try again or ask a narrower question.",
      unavailable: "The AI assistant is temporarily unavailable.",
      rateLimited: "AI request limit reached. Try again later.",
      locked: "Available with the Business plan",
      validation: {
        explain: "Explain in plain language (AI)",
        explainHint: "Sends the model check report (not the model) to the AI assistant.",
        title: "Explained by AI",
        fix: "What to do: ",
      },
      ifc: {
        toggle: "Ask the building model (AI)",
        title: "Ask the model",
        placeholder: "e.g. load-bearing walls on level 2",
        ask: "Ask",
        hint: "The question and a summary of the property names (not the model) go to the AI assistant. It builds a filter; the viewer applies it to the real data.",
        examples: "Examples",
        example1: "All windows",
        example2: "Load-bearing walls",
        example3: "Total slab area",
        found: "{count} element(s) found",
        noneFound: "No element matches.",
        notUnderstood: "This cannot be answered from the model's properties.",
        aggregate: {
          count: "Count: {value}",
          sum: "Sum of {property}: {value}",
          average: "Average {property}: {value}",
          min: "Minimum {property}: {value}",
          max: "Maximum {property}: {value}",
        },
        missingValues: "{count} matching element(s) have no {property}.",
        filter: "Filter",
        show: "Highlight",
        isolate: "Show only these",
        hide: "Hide these",
        reset: "Show all",
        list: "Elements",
        close: "Close",
        noData: "This model has no IFC properties.",
        selection: "About: {element}",
        clearSelection: "Ask about the whole model",
        selectionExample1: "Elements like this",
        selectionExample2: "Elements of this type on this storey",
        selectionExample3: "How many elements of this type?",
      },
      variants: {
        describe: "Compare and review paradata (AI)",
        describeHint: "Sends the variants' texts, sources, certainty and measurements (not the model) to the AI assistant.",
        title: "Variants compared by AI",
        differences: "Differences",
        paradata: "Paradata review",
        status: { ok: "Documented", incomplete: "Incomplete", inconsistent: "Inconsistent" },
        suggestions: "Suggestions: ",
      },
    },
    manifestPreview: {
      title: "Manifest preview",
      copy: "Copy the JSON",
      refresh: "Build again from the current state",
      noModel: "Open a model to see its manifest.",
    },
    validationReport: {
      title: "Validation report",
      download: "Download the report (JSON)",
      refresh: "Check again",
      close: "Close",
      checking: "Checking...",
      noModel: "Open a model to check it.",
      passed: "{passed}/{total}",
      passedLabel: "passed",
      ready: "Ready",
      mostlyReady: "Mostly ready",
      notReady: "Not ready",
      readyHint: "Every check passed: the model and its manifest are ready for public reuse.",
      mostlyReadyHint: "The model can be published. Review the remaining items first.",
      notReadyHint: "Some values cannot be used. Fix the failed items before publishing.",
      pass: "Pass",
      review: "Needs review",
      fail: "Fail",
      notSet: "Not set",
      notChecked: "Not checked",
      notSetHint: "The manifest does not set this yet.",
      noIssues: "No issues.",
      moreIssues: "...and {count} more (download the report)",
      modelCheck: "Model file check (glTF-Validator)",
      modelCheckHint: "Is the model file valid glTF that works in all browsers?",
      modelNotChecked: "Only models converted by the upload worker are checked.",
      validatorMissing: "glTF-Validator is not installed on the worker.",
      errorsCount: "{count} error(s)",
      warningsCount: "{count} warning(s)",
      details: "Details",
      file: "File",
      fileSize: "File size",
      triangles: "Triangles",
      vertices: "Vertices",
      materials: "Materials",
      textures: "Largest texture",
      size: "Size",
      generator: "Made with",
      attributes: "Manifest attributes",
      attributesValue: "{count} checked: {errors} error(s), {warnings} warning(s), {unknown} unknown",
      features: {
        materials: "Materials",
        measurements: "Measurements",
        model: "3D model",
        metadata: "Descriptive metadata",
        rights: "Rights and attribution",
        annotations: "Annotations",
        camera: "Camera view",
        lights: "Lights",
        "raking-light": "Raking light",
        clipping: "Section planes",
        timeline: "4D timeline",
        variants: "Reconstruction variants",
        compare: "Comparison view",
        photos: "Historical photos",
        image: "Image tools",
        audio: "Audio view and playback",
        sounds: "Sounds and narration",
        data: "Live data",
        location: "Geographic location",
        sun: "Sun study",
        weather: "Weather",
        certainty: "Level of certainty",
        thumbnails: "Thumbnails",
        transform: "Model transform and shading",
        rendering: "Rendering and environment",
        tour: "Guided tour",
        settings: "Viewer settings",
        manifest: "IIIF structure",
      },
      hints: {
        model: "Does the manifest paint a model with a usable URL and format?",
        metadata: "Are label, summary and metadata filled in, in every language?",
        rights: "Are the licence (rights) and the attribution (requiredStatement) set?",
        annotations: "Do the annotations have a body and a target in this scene?",
        manifest: "Are ids, types and the IIIF structure right?",
      },
    },
    // Plan names (admin and account panels); an app build adds the rest.
    legal: {
      terms: "Terms of Use",
      privacy: "Privacy Policy",
    },
    plans: {
      accountDelete: "Delete account and data",
      accountDeleteInfo: "What deleting removes, and other ways",
      manageSubscription: "Manage subscriptions",
      free: "Free",
      pro: "Pro",
      business: "Business",
      enterprise: "Enterprise",
    },
    exadmin: {
      twoFactorRemember: "Remember this device for {days} days",
      twoFactorForget: "Forget remembered devices",
      twoFactorForgetTitle: "This and your other remembered devices ask for a code again.",
      twoFactorForgetConfirm: "Forget every device you chose to remember? Each of them asks for a code from your authenticator app again.",
      audit2faForgetDevices: "Remembered devices forgotten",
      twoFactorCode: "Code",
      twoFactorLocked: "Too many wrong codes. Try again in a few minutes.",
      twoFactorWrong: "That code is not right. Check that the time on your phone is set automatically.",
      twoFactorSetupTitle: "Set up two-step verification",
      twoFactorSetupIntro: "The admin pages ask for a code from an authenticator app on your phone (Google Authenticator, Microsoft Authenticator, Aegis, 1Password...) besides the password.",
      twoFactorQr: "QR code for the authenticator app",
      twoFactorScan: "1. Scan the code with the app - or, on this phone, open it in the app, or type the key in.",
      twoFactorOpenApp: "Open in the authenticator app",
      twoFactorCopy: "Copy the key",
      twoFactorCopied: "Copied",
      twoFactorAccount: "Account: {user} · time-based, 6 digits, every 30 seconds",
      twoFactorConfirm: "2. Enter the code the app shows",
      twoFactorTurnOn: "Turn on",
      twoFactorRecoveryTitle: "Keep these recovery codes",
      twoFactorRecoveryIntro: "Each one lets you in once without the phone. Keep them somewhere safe, away from the phone - they are not shown again.",
      twoFactorCopyCodes: "Copy the codes",
      twoFactorSaved: "I have saved them",
      twoFactorVerifyTitle: "Two-step verification",
      twoFactorVerifyIntro: "Enter the code from your authenticator app.",
      twoFactorVerify: "Continue",
      twoFactorUseRecovery: "Use a recovery code",
      twoFactorUseApp: "Use the authenticator app",
      twoFactorRecoveryPrompt: "Enter one of your recovery codes ({count} left).",
      twoFactorLost: "Lost the phone and the codes? Another administrator can turn it off for you (Users), or on the server: admin 2fa-reset <user>.",
      audit2faEnable: "Two-step verification turned on",
      audit2faReset: "Two-step verification reset",
      historyCli: "the command line",
      statsFailures: "Failed conversions",
      statsFailuresSub: "{count} in this period ({percent}% of the uploads) · {unit}",
      statsOtherFormats: "Other",
      statsFormats: "Models by format",
      statsAllTime: "all time",
      statsCsv: "Download CSV",
      navHistory: "History",
      historyTitle: "What the administrators did",
      historyMore: "Show older",
      historyAction: "Action",
      historyAdmin: "Administrator",
      historyEmpty: "Nothing recorded yet.",
      historyBy: "by {admin}",
      auditApprove: "Account approved",
      auditReject: "Account rejected",
      auditDisable: "Account disabled",
      auditPromote: "Made an administrator",
      auditDemote: "Administrator rights taken away",
      auditDeleteUser: "Account deleted",
      auditPlan: "Plan changed",
      auditLimits: "Limits changed",
      auditEditModel: "Uploader or upload date changed",
      auditDeleteModel: "Model deleted",
      auditVisibility: "Model visibility changed",
      auditReport: "Report decided",
      auditReason: "reason: {reason}",
      auditUntil: "until {date}",
      statsTopStorage: "Most space on disk",
      statsDisk: "Disk",
      statsDiskValues: "{used} of {total} used ({percent}%) · {free} free",
      statsDiskWarning: "Over {percent}% full: uploads fail once the disk is full. Delete models or give the volume more space.",
      statsDiskFull: "Disk {percent}% full",
      navModels: "Models",
      modelsTitle: "Uploaded models",
      modelsStateReady: "Ready",
      modelsStateConverting: "Converting",
      modelsStateFailed: "Conversion failed",
      modelsStateIncomplete: "Incomplete",
      modelsSortNewest: "Newest first",
      modelsSortOldest: "Oldest first",
      modelsSortLargest: "Largest on disk",
      modelsSortName: "Name",
      queueInit: "Starting",
      queueQueued: "Waiting for a free slot",
      queuePreparing: "Preparing",
      queueProcessing: "Converting",
      queueRendering: "Rendering thumbnails",
      queueTitle: "Converting now ({count})",
      modelsSearch: "Search by name, file or owner",
      modelsAll: "All",
      modelsOwner: "Owner",
      modelsFormat: "Format",
      modelsState: "State",
      modelsReported: "Reported",
      modelsVisibility: "Visibility",
      modelsPublic: "Public",
      modelsPrivate: "Private",
      modelsSummary: "{count} of {all} models · {size} on disk",
      modelsNoMatch: "No model matches these filters.",
      modelsEmpty: "No models uploaded yet.",
      modelsMore: "Show {count} more",
      modelsUploadedSize: "uploaded {size}",
      modelsStorage: "{size} on disk",
      modelsReportsTag: "Reported ({count})",
      modelsUnderReview: "Hidden until decided",
      modelsOpen: "Open",
      modelsMakePublic: "Make public",
      modelsMakePrivate: "Make private",
      statsActive7: "Active in the last 7 days",
      statsActive30: "Active in the last 30 days",
      navStats: "Statistics",
      statsTitle: "Statistics",
      statsRange: "Period",
      statsRange30: "30 days",
      statsRange90: "90 days",
      statsRange365: "12 months",
      statsRangeAll: "All time",
      statsPerDay: "per day",
      statsPerWeek: "per week",
      statsPerMonth: "per month",
      statsPeriod: "Period",
      statsUsers: "Accounts",
      statsPending: "Waiting for approval",
      statsModels: "Models",
      statsUploadedSize: "Uploaded",
      statsStorage: "On disk",
      statsUsersTotal: "Accounts in total",
      statsSignups: "New accounts",
      statsUploads: "Uploaded models",
      statsUploadSizes: "Size of the uploaded models",
      statsByRole: "Role",
      statsByPlan: "Plan",
      statsByStatus: "Status",
      statsRoleAdmin: "Administrator",
      statsRoleUser: "User",
      statsStatusActive: "Active",
      statsStatusPending: "Waiting for approval",
      statsStatusDisabled: "Disabled",
      statsPlanFree: "Free",
      statsPlanPro: "Pro",
      statsPlanBusiness: "Business",
      statsPlanEnterprise: "Enterprise",
      statsShowTable: "Table",
      navReports: "Reports",
      navExamples: "Example thumbnails",
      examplesTitle: "Example model thumbnails",
      examplesHint: "Open an example in the viewer, set the view you like, then use \"Generate thumbnails\" in the editor toolbar. The renders are kept on the server and shown in the gallery before the ones bundled with the viewer.",
      reload: "Refresh",
      examplesEmpty: "No example models.",
      examplesSummary: "Thumbnails load for {loading} of {total} sets; {broken} fail to load.",
      examplesChecking: "Checking...",
      examplesOpen: "Open in the viewer to render",
      examplesRemove: "Remove the viewer's renders",
      examplesStored: "Rendered in the viewer: {loaded} of {total} views load.",
      examplesBundled: "Bundled renders: {loaded} of {total} views load.",
      examplesMissing: "No thumbnails - the gallery shows the generic images.",
      examplesRemoveConfirm: "Remove the thumbnails rendered in the viewer? The bundled ones show again.",
      title: "Administration",
      navUsers: "Users",
      backToViewer: "Back to the viewer",
      language: "Language",
      loading: "Loading...",
      loginTitle: "Log in as an administrator",
      notAdmin: "{user} is not an administrator.",
      accountsOff: "Accounts are not enabled on this server, so there is nothing to administer here.",
      unreachable: "The server is not responding.",
    },
    adminPanel: {
      twoFactorOn: "two-step verification on",
      twoFactorOff: "no two-step verification yet",
      twoFactorReset: "Reset two-step verification",
      twoFactorResetConfirm: "Turn off two-step verification of {user}? They set up their authenticator app again on their next visit here.",
      detailsShow: "Details",
      detailsHide: "Less",
      sortLastSeen: "Last active",
      lastSeen: "active {when}",
      neverSeen: "not seen yet",
      reject: "Reject",
      selectUser: "Select {user}",
      selectAll: "Select all",
      approveSelected: "Approve selected ({count})",
      rejectSelected: "Reject selected ({count})",
      rejectConfirm: "Reject the account {user}? It is deleted and they are told by e-mail.",
      rejectConfirmMany: "Reject {count} accounts? They are deleted and each is told by e-mail.",
      rejectReason: "Reason (sent in the e-mail, optional)",
      rejectReasonPlaceholder: "e.g. We could not confirm who you are.",
      searchPlaceholder: "Search by name or e-mail",
      searchEmpty: "No account here matches the search.",
      reportsOpenCount: "{count} reports waiting for a decision",
      createdOn: "registered {date}",
      tabsLabel: "Accounts by status",
      tabActive: "Active",
      tabPending: "Waiting",
      tabDisabled: "Disabled",
      tabPendingAlert: "{count} accounts waiting for approval",
      tabEmpty: "No accounts here.",
      reportsTitle: "Reported models",
      reportsHint: "Act on reports within 24 hours. A model reported by {count} people is hidden from others until you decide.",
      reportsHintNoHide: "Act on reports within 24 hours.",
      reportsEmpty: "No reports.",
      reportsShowResolved: "Show resolved reports",
      reportReason: "Reason: {reason}",
      reportBy: "Reported by {user}",
      reportAnonymous: "Reported without an account",
      reportOwner: "Uploaded by {user}",
      reportOpenModel: "Open the model",
      reportModelGone: "The model no longer exists.",
      reportDismiss: "Dismiss",
      reportRemoveModel: "Remove model",
      reportDisableUser: "Disable uploader",
      reportResolved: "Resolved ({action}) by {admin}",
      reportRemoveConfirm: "Remove this model for good? Its files, converted model and renders are deleted.",
      reportDisableConfirm: "Disable the account {user}? They can no longer log in or upload.",
      lastUpload: "last upload {date}",
      sortBy: "Sort by",
      sortPlan: "Plan",
      sortName: "Name",
      sortModels: "Uploaded models",
      sortStorage: "Storage used",
      sortLastUpload: "Last upload",
      sortAscending: "Ascending",
      sortDescending: "Descending",
      limitsUsage: "Uploads {hour} this hour, {day} today · Storage {storage} MB · Models {models}",
      planRenews: "renews/ends {date}",
      planChecked: "checked {date}",
      limitsShow: "Edit limits",
      limitsHide: "Hide limits",
      limitsAdmin: "Admins are not limited.",
      limitsBusiness: "Business or Enterprise plan: the Business limits are the defaults here.",
      planCurrent: "Plan: {plan}",
      planPurchase: "bought in the app: {plan}",
      planGrant: "granted: {plan}",
      planGrantUntil: "granted: {plan} until {date}",
      planShow: "Change plan",
      planHide: "Hide plan",
      planGrantLabel: "Granted plan",
      planNone: "None (only what was bought)",
      planUntil: "Until (empty = no end)",
      planHint: "The higher of the granted and the bought plan applies, in the app and for the upload limits.",
      planSave: "Save plan",
      planSourceAdmin: "granted by an admin",
      limitsDefault: "default: {value}",
      limitsHint: "Empty = default, 0 = unlimited.",
      limitsSave: "Save limits",
      limitsReset: "Use defaults",
      limitUploadsPerHour: "Uploads per hour",
      limitUploadsPerDay: "Uploads per day",
      limitStorageMb: "Storage (MB)",
      limitMaxModels: "Max models",
      limitConcurrentJobs: "Concurrent conversions",
      title: "Manage users",
      closeAria: "Close user management panel",
      empty: "No registered users yet.",
      loadError: "Could not load the user list.",
      approve: "Approve",
      disable: "Disable",
      promote: "Promote",
      demote: "Demote",
      delete: "Delete",
      cannotDeleteSelf: "You cannot delete your own account.",
      deleteConfirm: 'Delete user "{user}"? This permanently removes their account.',
      deleteAction: "Delete",
      deleteCancel: "Cancel",
      modelsCount: "{count} models",
      modelsShow: "Show models",
      modelsHide: "Hide models",
      modelsEmpty: "No models uploaded yet.",
      modelsLoadError: "Could not load this user's models.",
      modelDeleteAria: "Delete {name}",
      modelEditAria: "Edit upload details of {name}",
      modelOwner: "Uploaded by",
      modelUploadedAt: "Uploaded on",
      modelNoOwner: "No owner",
      modelSave: "Save",
      unownedTitle: "Uploads without an owner",
      modelDeleteConfirm: 'Delete "{name}"? This permanently removes the converted model and its renders.',
    },
    eventLog: {
      title: "Event log",
      copy: "Copy",
      clear: "Clear",
      copied: "Log copied.",
      empty: "Nothing logged yet.",
    },
    loadingLog: {
      fullQuality: "Preview · loading full quality...",
      fullQualityProgress: "Preview · loading full quality {percent}%",
      pointCloudPreview: "Preview · building the full point cloud...",
      loadingModel: "Loading 3D model...",
      modelLoaded: "Model has been loaded.",
      loadTime: "Loaded in {seconds} s",
      loadingAssets: "Loading assets...",
      parsingScene: "Parsing scene...",
      loadingTextures: "Loading textures...",
      preparingGeometry: "Preparing geometry...",
      settingUpLighting: "Setting up lighting...",
      settingUpMaterials: "Setting up materials...",
      buildingBvh: "Building BVH...",
      compilingShaders: "Compiling shaders...",
      initializingRenderer: "Initializing renderer...",
      uploadingBuffers: "Uploading buffers...",
      fetchingMetadata: "Fetching metadata...",
    },
    processingHeader: "Processing progress",
    processingSteps: {
      uploadingFile: "Uploading file",
      downloadingFile: "Downloading file",
      uploadedBytes: "{percent}% · {loaded} / {total} MB",
      preparingModel: "Preparing model",
      convertingToTransmissionFormat: "Converting to transmission format",
      renderingThumbnails: "Rendering thumbnails",
      savingEntity: "Saving entity",
      finalizing3dModel: "Finalizing 3D model",
      initializingViewer: "Initializing viewer",
    },
    state: {
      enabled: "enabled",
      disabled: "disabled"
    },
    manifestUpdate: {
      title: "A newer viewer is needed",
      body: "This manifest was made for a newer version of the viewer (manifest format {version}; this viewer reads up to {supported}). Update the viewer to open it.",
      hintNewer: "Made for a newer viewer (format {version}, this one reads {supported}): update to see all of it",
      hintIncompatible: "Made for a newer viewer (format {version}, this one reads {supported}): update to open it",
      updateApp: "Update the app",
      reloadPage: "Reload the page",
      close: "Not now",
    },
    oneLog: {
      title: "The One - live log",
      showLog: "What happens in the background",
      minimize: "Fold",
      close: "Close",
      files: "GLB etc.",
      noteMeasuring: "The ordinary files' time is estimated from this connection's speed, measured on the .one4d's own reads.",
      usableAt: "usable {time}",
      loading: "{bytes}…",
      estimate: "≈ {time} for {bytes}",
      won: "{time} sooner in your hands",
      lessWaiting: "{percent}% less waiting",
      noteEstimate: "the ordinary files estimated at the speed measured here, {speed}, plus their parsing as measured on this file",
      filesSplit: "{download} to download + {parse} to parse",
      filesDownload: "Download only: the parsing is measured once a level of their size is in",
      parsed: "Parsed {bytes} into the scene in {time}",
      noteFast: "At {speed} the whole files would come as fast; the .one4d gains on slower connections and with a light first level.",
      readWhole: "Whole file read: {bytes} (the server does not answer Range requests)",
      readRange: "Range {from}-{to}: {bytes} in {time}",
      readStream: "Stream to byte {to}: {bytes} more in {time}",
      shown: "The model is on screen and usable after {time}",
      levelsDone: "Every part at the level the view calls for after {time}",
    },
    sandboxFormats: {
      openFile: "Load from disk",
      local: "Your file stays on this device — nothing is sent to a server.",
      title: "Supported formats",
      hint: "Click a group for details.",
      here: "Here, in the browser",
      server: "Uploaded to the server",
      serverOnly: "Only after an upload to the server",
      language: "Language",
      toLight: "Switch to light mode",
      toDark: "Switch to dark mode",
      searchLabel: "Look up a format",
      searchPlaceholder: "Is my format supported? e.g. e57 or model.las",
      resultBrowser: "{ext} is supported ({group}) and opens right here.",
      resultServer: "{ext} opens only after an upload to the server, which converts it.",
      resultNone: "{ext} is not supported.",
      groups: {
        gltf: { name: "glTF", browser: "The viewer's native format: opened without conversion, with materials and animations.", server: "Validated and compressed (Meshopt, KTX2); from 2 MB a lighter preview loads first; thumbnails rendered in Blender." },
        one: { name: "The One (draft)", browser: "One file with the levels of detail, point clouds, splats, timeline, Level of Certainty and metadata of a model (docs/one-format.md); the coarsest levels show first.", server: "" },
        mesh: { name: "Meshes", browser: "Read by three.js: a mesh with its materials, sections, measurements and annotations.", server: "Converted to GLB (Blender; 3MF with trimesh), then compressed, with a preview and thumbnails." },
        kept: { name: "Other 3D formats", browser: "Opened directly by three.js.", server: "Stored without conversion or thumbnails." },
        manifest: { name: "Manifests", browser: "A IIIF or AIM3D manifest opens its scene with the models it names; other JSON is read as three.js geometry.", server: "" },
        ifc: { name: "Buildings (BIM)", browser: "Read with web-ifc; a click on an element shows its properties.", server: "IfcConvert → GLB; property sets, quantities and the spatial tree kept as metadata." },
        points: { name: "Point clouds", browser: "Decoded in a Web Worker while loading and shown from the first points; coloured by height, intensity or class.", server: "A Potree 2 octree (or 3D Tiles), streamed; can be classified first. E57 and PLY points are merged into LAS." },
        splat: { name: "Gaussian splats", browser: "Shown with Spark; the level-of-detail tree is built while loading.", server: "Kept as they are; a RAD level-of-detail tree and a lighting volume are added." },
        volume: { name: "Image stacks", browser: "Read in a Web Worker, only the stack shown; a ray-marched volume. VGI and XTEKCT need their .vol in a ZIP.", server: "Every Z stack becomes an 8-bit volume, read by range requests; a maximum intensity projection as the thumbnail." },
        dicom: { name: "Medical scans", browser: "An uncompressed series (a ZIP of slices) opens as a volume, CT in Hounsfield units.", server: "pydicom reads compressed series too (JPEG, JPEG 2000); no patient data in the result." },
        audio: { name: "Audio", browser: "Played with a waveform and spectrogram.", server: "Stored without conversion." },
        image: { name: "Images", browser: "A 2D image to zoom; several images dropped together are a set to browse, a ZIP of slices is a stack.", server: "Stored without conversion." },
        archive: { name: "Archives", browser: "Unpacked here: a model with its textures, a series of slices or a volume with its data file.", server: "Unpacked on the server; the model inside then goes through the same steps as if uploaded on its own." },
        other: { name: "Other", browser: "Opened by the viewer directly.", server: "" },
      },
    },
    toasts: {
      oneSigned: "Signed by {signer} (key {key8}) - unchanged since.",
      oneSignedTrusted: "Signed by {known} - a key this viewer knows; unchanged since.",
      oneSignatureInvalid: "This file's signature does not hold: it was changed after {signer} signed it.",
      oneSignatureUnsupported: "This file is signed in a way this viewer cannot check.",
      oneSignatureChanged: "{path} is not as it was signed: the file was changed after signing.",
      manifestCopied: "Manifest copied to the clipboard.",
      manifestCopyFailed: "Could not copy the manifest.",
      passwordChanged: "Your password was changed.",
      accountDeleted: "Your account and its data were deleted.",
      modelReported: "Thank you. The model was reported to the moderators.",
      userBlocked: "{user} is blocked. Their models are hidden on this device.",
      reportResolved: "Report resolved.",
      exampleThumbnailsRemoved: "Example thumbnails removed.",
      volumeSeriesError: "Could not load this image stack.",
      imageLoadError: "Could not show this image.",
      webglOnlyModel: "Point clouds and Gaussian splats need the WebGL renderer: open the viewer without ?renderer=webgpu.",
      webgpuDeviceLost: "The graphics card stopped drawing (WebGPU device lost: a driver or GPU memory problem). Reload the page; with ?renderer=webgl it uses WebGL instead.",
      webgpuFellBack: "WebGPU stopped while the viewer was starting (device lost): it reloaded with WebGL.",
      webgpuForWebGL: "WebGL is unavailable here, so the viewer uses WebGPU: WebXR and some previews are left out.",
      webglUnavailable: "WebGL is unavailable in your browser. Enable hardware acceleration or update your graphics drivers.",
      webglOnlyFeature: "{feature} needs the WebGL renderer.",
      pointCloudThinned: "Large point cloud: showing {loaded} of {total} points. Convert it with the worker for full-resolution streaming.",
      pointCloudLoaded: "Point cloud loaded: {count} points.",
      pointCloudIncomplete: "The point cloud did not load completely; showing the points that arrived.",
      tiledAnnotationBlocked: "Annotations are not available for streamed (3D Tiles / Potree) models.",
      meshletAnnotationBlocked: "Annotations need the full model: this one is streamed by region, its triangles change with the camera. Open it with ?one4d=0 to annotate.",
      meshletFaceTooFar: "Come closer to pick a face: the model is drawn coarser here.",
      pointAnnotationHint: "Click a point of the point cloud to annotate it.",
      profileStart: "Click the first end of the profile line on the point cloud.",
      profileSecond: "Now click the second end.",
      profileTooShort: "The two ends lie above each other; click two points apart.",
      fullModelLoaded: "Full-quality model loaded.",
      fullModelLoadError: "Could not load the full-quality model; showing the preview.",
      previewAnnotationBlocked: "Annotations can be added once the full-quality model has loaded.",
      transformMove: "Move: drag axis arrows to reposition the object.",
      transformRotate: "Rotate: drag rotation rings to rotate the object. Hold Shift for snapping.",
      transformScale: "Scale: drag axis handles to resize the object. Hold Shift for snapping.",
      transformLightMove: "Transform Light - Move: drag axis arrows to move the directional light.",
      transformLightTarget: "Transform Light - Target: drag axis arrows to reposition the light target.",
      distanceEnabled: "Distance measurement is enabled.",
      distanceHint: "Select a start point and an end point to measure distance.",
      noIiiifModelFallback: "No 3D model found in IIIF manifest, loading example model.",
      facePickingEnabled: "Face picking is enabled",
      facePickingDisabled: "Face picking is disabled",
      distanceModeEnabled: "Distance measurement mode is enabled",
      distanceModeDisabled: "Distance measurement mode is disabled",
      settingsFound: "Settings {filename}_viewer.json found",
      settingsNotFound: "No settings {filename}_viewer.json found",
      metadataFetchError: "Error fetching metadata: {error}",
      invalidJSON: "Invalid JSON: {error}",
      missingJsonSettings: "Required configuration file is missing: {url} (HTTP {status})\nThe viewer cannot start without \"viewer-settings.json\".\nPlease verify that the file was copied during the build/deployment.",

      presentationModeError: "An error occurred during presentation mode setup.",
      objLoaded: "OBJ model has been loaded.",
      mtlLoadError: "Error occurred while loading attached MTL file.",
      glbLoadError: "Error occurred while loading attached GLB file.",
      unsupportedExtension: "File extension is not supported yet.",
      modelLoaded: "Model {filename} has been loaded.",
      upAxisNotForTiles: "The up axis cannot be changed for a streamed (tiled) model.",
      modelLoadedSimple: "Model loaded successfully.",
      unsupportedFormat: "Unsupported file format.",
      presentationModeReady: "Presentation mode is ready.",
      presentationModeError: "An error occurred during presentation mode setup.",
      sandboxDropModel: "Drag and drop a 3D model or manifest into the viewer.",
      supportedFormats: "<strong>Supported formats</strong>:\n{formats}\nand <strong>archive formats</strong>: {archives}.",

      embedSourceMissing: "Set Model URL or Entity ID for embed.",
      embedUrlCopied: "Embed URL copied.",
      embedUrlCopyError: "Could not copy embed URL.",
      embedIframeCopied: "Embed iframe copied.",
      embedIframeCopyError: "Could not copy embed iframe.",
      embedCodeCopied: "Embed code copied to clipboard.",
      embedCodeCopyError: "Could not copy embed code.",
      shareUrlCopied: "Share view URL copied.",
      shareUrlCopyError: "Could not copy share view URL.",
      invalidManifest: "Invalid AIM3D manifest.",
      manifestNewerVersion: "This manifest was made for a newer viewer (manifest format {version}; this one reads up to {supported}): some of it is not shown. Update the viewer to see all of it.",
      manifestValidationFailed: "AIM3D manifest validation failed.",

      uploadStarted: "Upload received - converting model...",
      uploadReady: "Converted model is ready.",
      pointCloudPreview: "Showing a preview of the point cloud; the full-resolution version follows when it is converted.",
      uploadLoginRequired: "You must log in to upload files. Don't have an account? Use the account icon to register.",
      uploadTooLargeLimit: "The file is larger than the {size} MB upload limit.",
      oneUploadPreparing: "Preparing the .one4d for the repository…",
      variantAdded: "Variant “{name}” added. Save as .one4d to keep it.",
      partAdded: "Part “{name}” added beside the model. Save as .one4d to keep it.",
      partAddError: "The part could not be read: {reason}",
      partAddNoModel: "Open a model first: a part is added to the model shown.",
      modelPartsOpened: "{count} models opened as the parts of one .one4d.",
      variantAddError: "The variant could not be read: {reason}",
      variantAddNoModel: "Open a model first: a variant is added to the model shown.",
      uploadError: "Model upload or conversion failed.",
      userUpdated: "User updated.",
      userDeleted: "User deleted.",
      modelDeleted: "Model deleted.",
      modelMadePrivate: "The model is private: only you and admins see it in the list.",
      modelMadePublic: "The model is listed for everyone again.",
      modelVisibilityError: "Could not change who sees the model.",
      modelMetadataSaved: "Model metadata saved.",
      modelMetadataError: "The model is uploading, but its metadata could not be saved - add it in the model details.",
      exampleManifestError: "Could not load the example manifest.",
      exampleListRefreshFailed: "Could not refresh the example list - showing the last one loaded.",
      modelUpdated: "Model details saved.",
      previewSaved: "Main thumbnail changed.",
      thumbnailsGenerating: "Generating thumbnails… {done}/{total}",
      thumbnailsSaving: "Saving thumbnails… {done}/{total}",
      thumbnailsGenerated: "Thumbnails generated.",
      thumbnailsLocalSaved: "Thumbnails downloaded, and kept for Save as .one4d.",
      localResourcesMissing: "{model} names files not given with it ({count}): {names}. Open them together with the model, its folder, or a ZIP of both.",
      thumbnailsNotOwner: "Only the person who uploaded this model (or an admin) can change its thumbnails.",
      thumbnailsAdminOnly: "Only admins can change the thumbnails of the viewer's manifests and example models.",
      previewSaveError: "Could not save the preview.",
      previewNotUploaded: "Thumbnails can be saved only for models uploaded to the repository.",
      modelDeleteError: "Failed to delete the model.",
      librarySaved: "Model saved on this device.",
      librarySaveError: "Could not save the model on this device.",
      repositoryUrlInvalid: "That is not a valid repository address.",
      repositoryUnreachable: "The repository is not responding - try again later.",
      planLocked: "Available in the Business plan.",
      planPurchased: "Thank you! Your plan is active.",
      planPurchaseError: "The purchase did not go through - try again later.",
      planRestored: "Purchases restored.",
      planRestoreNone: "No purchases to restore.",
      planLinked: "Logged in. Your account's plan applies on this device.",
      planLinkError: "Could not log in: {message}",

      annotationDataMissing: "Annotation data not found for this POI.",
      selectFaceRequired: "Select at least one face to add annotation.",
      selectFaceRequiredAgain: "Select at least one face, then run Add annotations again.",
      noFacesSelected: "No faces selected for annotation.",
      titleRequired: "Title is required.",
      facesInactive: "Selected faces are no longer active.",

      annotationsSaved: "Annotations saved for {count} face{plural}.",
      annotationsImported: "Imported {count} annotation{plural}.",
      annotationsImportedFromManifest: "Imported {count} annotation{plural} from the manifest.",
      xrUnavailable: "This browser has no VR or AR.",
      xrFailed: "VR or AR could not be started.",
      photoViewSaved: "Photo view saved.",
      photoLoadFailed: "The photo could not be loaded.",
      photoCameraDenied: "The camera was not allowed. Allow it in the browser to see the photo on site.",
      photoCameraUnavailable: "No camera here (it needs HTTPS and a browser that offers one).",
      annotationsExported: "Annotations XML exported.",
      tourNoAnnotations: "Add annotations to the model to start a guided tour.",
      noAnnotationsToExport: "No annotations to export.",
      noValidAnnotations: "No valid annotations found in XML.",
      annotationsImportError: "Failed to import annotations XML.",
      noValidAnnotationsInManifest: "No valid annotations found in AIM3IF manifest.",
      manifestImportedWithoutAnnotations: "AIM3IF manifest imported. Viewer settings were applied (no annotations in manifest).",

      settingsSaved: "Settings have been saved.",
      settingsSaveError: "Error saving settings.",
      settingsNotUploaded: "Settings can be saved only for models uploaded to the repository.",
      settingsNotOwner: "Only the person who uploaded this model (or an admin) can save its settings.",

      featureToggle: "{feature} is {state}.",
      clippingHelperToggle: "Clipping plane {axis} helper {state}.",

      clippingPlanes: "Drag active clipping plane helper to adjust cut",

      downloadSuccess: "Model downloaded successfully.",
      downloadError: "Failed to download model.",

      iiifManifestGenerated: "IIIF manifest has been generated.",
      oneExportStarted: "Saving as .one4d…",
      oneExportCoarse: "Making a light first level for the .one4d…",
      oneExported: "Saved {fileName}: {parts} part(s) and {embedded} linked file(s) inside.",
      oneExportedWithLinks: "Saved {fileName}; {linked} linked file(s) could not be fetched and stay links (see the console).",
      oneExportUnsupported: "A .{extension} model cannot be saved as .one4d yet.",
      iiifManifestGenerationError: "Error generating IIIF manifest.",

      containerNotFound: "Container element not found. Please check the Viewer configuration.",
      missingFiles: "Missing required files for the Viewer. Please check the Viewer configuration.",
      unsupportedFileFormat: "Unsupported file format.",

      performanceModeSet: "Performance mode set to {mode}.",
      shadingModeApplied: "Shading mode set to {mode}.",
      customShaderError: "The custom shader does not compile:",
      angleHint: "Click a start point, the vertex and an end point to measure an angle.",
      areaHint: "Click the corners of an area. Click the first point again or press Enter to close it.",
      clippingEnabled: "Section planes are on. Drag a coloured plane or use the sliders.",
      clippingFacePick: "Tap a face of the model: the section plane goes there, parallel to it.",
      clippingExportNothing: "Nothing is cut: turn a section plane on first.",
      clippingDisabled: "Section planes are off.",
    },
    volume: {
      title: "Volume",
      toggle: "Volume settings",
      collapse: "Hide settings",
      expand: "Show settings",
      loading: "Loading the stack…",
      series: "Image stack",
      mode: "Rendering",
      modes: { mip: "Maximum intensity", dvr: "Translucent", iso: "Surface" },
      channelShown: "Show channel",
      channelColor: "Channel colour",
      low: "Black below {value}",
      high: "Full above {value}",
      isoChannel: "Surface of",
      iso: "Threshold {value}",
      density: "Density {value}",
      brightness: "Brightness {value}",
      sampling: "Quality",
      samplings: { "0.5": "Fast", "1": "Normal", "2": "Fine" },
      backdrop: "Dark background",
      shade: "Shading",
      voxels: "Voxels",
      voxelSize: "Voxel size",
      size: "Size",
      objective: "Objective",
      microscope: "Instrument",
      lasers: "Lasers",
      acquired: "Acquired",
      frames: "Time points",
      frame: "Time point",
      play: "Play the time points",
      pause: "Pause",
      firstFrame: "first of {total}",
      skipped: "Not shown",
      modality: "Modality",
      bodyPart: "Body part",
      window: "Window (centre / width)",
      windows: { soft: "Soft tissue", bone: "Bone", lung: "Lung", brain: "Brain", full: "Full range" },
    },
    audio: {
      title: "Audio",
      toggle: "Audio player",
      expand: "Show settings",
      collapse: "Hide settings",
      play: "Play",
      pause: "Pause",
      stop: "Stop",
      loop: "Repeat",
      back: "Back {seconds} s",
      forward: "Forward {seconds} s",
      position: "Position",
      waveHint: "Waveform: click to jump, drag to select a part",
      region: "Part {start}–{end}",
      clearRegion: "Whole file",
      markers: "Markers",
      view: "View",
      views: {
        spectrogram: "Spectrogram",
        spectrum: "Spectrum (live)",
        scope: "Oscilloscope (live)",
      },
      liveHint: "Press play to see the sound live.",
      playback: "Playback",
      speed: "Speed",
      preservePitch: "Keep the pitch",
      volume: "Volume {value}",
      channels: "Channels",
      channelModes: {
        stereo: "As recorded",
        mono: "Mixed to mono",
        left: "Left only",
        right: "Right only",
      },
      effects: "Effects",
      filter: "Filter",
      filters: {
        off: "Off",
        lowpass: "Low-pass (cuts the highs)",
        highpass: "High-pass (cuts the lows)",
        bandpass: "Band-pass",
        notch: "Notch (cuts one frequency)",
      },
      filterFrequency: "Frequency {value}",
      compressor: "Even loudness (compressor)",
      reverb: "Reverberation",
      reverbs: {
        off: "Off",
        room: "Room",
        hall: "Hall",
        church: "Church",
      },
      reverbMix: "Amount {value}",
      scene: "3D view",
      frequencyScale: "Frequency axis",
      frequencyScales: {
        log: "Logarithmic",
        linear: "Linear",
      },
      range: "Levels shown: {value} dB",
      height: "Height {value}",
      showTerrain: "Spectrogram as a landscape",
      showWaveform: "Waveform",
      notAnalysed: "Too large to analyse in the browser: it is played only.",
      format: "Format",
      duration: "Duration",
      sampleRate: "Sample rate",
      channelCount: "Channels",
      bitDepth: "Bit depth",
      bitrate: "Bit rate",
      size: "File size",
      peak: "Peak level",
      rms: "Average level (RMS)",
      clipped: "Clipped samples",
      software: "Software",
      tags: {
        title: "Title",
        artist: "Artist",
        album: "Album",
        date: "Date",
        genre: "Genre",
        location: "Place",
        description: "Description",
        comment: "Comment",
        originator: "Originator",
        copyright: "Copyright",
      },
    },
    liveLink: {
      title: "Live link",
      toggle: "Live link: manifest, model file, cooperation mode",
      stop: "Stop following",
      fileOnce: "This browser reads a file once. In Chrome or Edge the file stays connected: save it and the viewer follows.",
      editorApplied: "Applied: {blocks}",
      editorInvalid: "Not applied yet: {error}",
      errors: {
        invalid: "the manifest is not valid",
        object: "an object is expected",
      },
      status: {
        error: "Could not read it: {error}",
        updated: "Last change {time}: {what}",
        model: "the model",
      },
      manifest: {
        title: "The manifest, followed",
        idle: "Not followed.",
        follow: "Follow the manifest",
        open: "Open a manifest file…",
        editor: "The scene's settings (AIM3DViewer), applied as you type",
        refill: "Read the scene again",
      },
      model: {
        title: "The model's file, followed",
        idle: "Not followed.",
        follow: "Follow the model's file",
        open: "Open a model file…",
        hint: "Save the model again in the program it is made in: the new one takes its place, with the camera, the comments and the section kept.",
      },
      session: {
        title: "Cooperation mode",
        idle: "No session.",
        intro: "Everyone who opens the session's link sees this scene as you move it. A phone becomes the remote control of a screen.",
        start: "Start a session",
        link: "The session's link",
        copy: "Copy the link",
        copied: "Copied",
        leave: "Leave",
        send: "The others see what I do",
        receive: "I see what the others do",
        status: "In the session: {count}",
        hint: "Open the link on another screen or a phone: the camera, the year, the section and the weather move together.",
        browserOnly: "No server relays sessions here: the link works in the other tabs and windows of this browser.",
        nick: "Your name in the session",
        nickPlaceholder: "e.g. Anna",
        nickPrompt: "Your name in the session",
        nickSignedIn: "Signed in as {user}: the name is the account's, change it here for this session.",
        join: "Join the session",
        joinIntro: "The link opens the session {id}. Give a name the others will see, and join.",
        joinIdle: "Not in the session yet.",
        startOwn: "Start my own instead",
        you: "You: {nick}",
        youTag: "you",
        hostBadge: "host",
        activeTitle: "Active: {count}",
        pendingTitle: "Waiting: {count}",
        pendingCount: "waiting: {count}",
        approve: "Let in",
        refuse: "Refuse",
        remove: "Remove",
        autoAccept: "Let new people in at once",
        autoHint: "Whoever opens the link comes in at once.",
        manualHint: "New people wait in the list until you let them in.",
        close: "Close the session",
        reopen: "Resume the session",
        waiting: "Waiting for the host to let you in…",
        closedHost: "The session is closed: nobody new comes in and nothing is shared. Resume it to go on.",
        closedGuest: "The host closed the session. It goes on here when it is resumed.",
        closedJoin: "This session is closed. It can be joined again once its host resumes it.",
        rejected: "The host did not let you in.",
        knock: "{nick} is waiting to be let into the session.",
        knocks: "{count} people are waiting to be let into the session.",
        removedManual: "New people now wait to be let in, so whoever was removed cannot come straight back.",
        leadingTag: "leading",
        youLead: "you lead",
        leads: "{nick} leads",
        passcode: "Passcode",
        passcodeNew: "New passcode (4 or more characters)",
        passcodeSet: "Ask for it",
        passcodeClear: "No passcode",
        passcodeOn: "New people give the passcode. Hand it on apart from the link.",
        passcodeOff: "No passcode: the link is enough.",
        passcodeWrong: "Wrong passcode. Ask the host for it again.",
        passcodeAsked: "This session asks for a passcode: the host hands it on.",
        presentation: "Only I lead (a presentation)",
        presentationHint: "The others watch; let someone lead too from the list.",
        everyoneLeads: "Everyone can move the scene.",
        mayLeadTag: "may lead",
        letLead: "Let lead",
        stopLead: "Stop leading",
        watching: "a presentation: you watch",
      },
      history: {
        title: "My sessions",
        refresh: "Refresh",
        loading: "Reading your sessions…",
        empty: "No sessions yet. The ones you start while signed in are listed here.",
        open: "open",
        closed: "closed",
        join: "Join",
        active: "active now: {count}",
        participants: "took part: {count}",
        peak: "at most at once: {count}",
        presentation: "presentation",
        passcode: "passcode",
        rename: "Rename",
        renamePrompt: "The session's name in your list",
        forget: "Remove from the list",
        forgetConfirm: "Remove this session from your list? Whoever is in it stays; it is no longer yours to close or resume.",
        durationHours: "{hours} h {minutes} min",
        durationMinutes: "{minutes} min",
      },
    },
    liveData: {
      title: "Live data",
      toggle: "Live data on the model",
      url: "Table URL (CSV, JSON)",
      refresh: "Read again",
      refreshOff: "once",
      everySeconds: "every {seconds} s",
      openFile: "Open a file…",
      saveCsv: "Save as CSV",
      generate: "Generate from the model",
      generateHint: "A row for each part of the model, ready to fill in. A table already open gets the parts it does not name yet.",
      sectionColumns: "What the columns do",
      sectionSource: "Where the table comes from",
      hint: "Change a cell (arrow keys nudge a number): the model follows.",
      fileOnce: "This browser reads a file once. In Chrome or Edge the file stays connected: save it and the model follows.",
      empty: "No table yet. Give a table's URL, open a file or generate one from the model: one row for each part of the model, the part's name in one of the columns.",
      none: "—",
      key: "Part's name in",
      color: "Colour from",
      ramp: "Colours",
      ramps: {
        heat: "Heat (yellow to red)",
        viridis: "Viridis",
        blue: "Blues",
        green: "Greens",
        traffic: "Green to red",
        diverging: "Blue – white – red",
      },
      range: "From – to",
      min: "Lowest value",
      max: "Highest value",
      label: "Label from",
      unit: "Unit",
      alert: "Alert from",
      alertLimits: "Below / above",
      alertBelow: "Alert below",
      alertAbove: "Alert above",
      alertEquals: "When it says",
      visible: "Shown when",
      strength: "Colour strength {value}",
      matched: "{found} of {total} rows found in the model.",
      moreRows: "The first {shown} of {total} rows; all of them drive the model.",
      status: {
        none: "No table",
        loading: "Reading the table…",
        here: "this window",
        live: "Live: {name}, every {seconds} s",
        watching: "Live: {name}, read again when it is saved",
        static: "Table: {name}",
        updated: "Last change {time} ({count})",
        error: "Could not read the table: {error}",
      },
      errors: {
        empty: "no table in the file",
      },
    },
    sounds: {
      title: "Sounds",
      toggle: "Sounds in the scene",
      expand: "Show settings",
      collapse: "Hide settings",
      play: "▶ Play the sounds",
      stop: "❚❚ Stop the sounds",
      volume: "Volume {value}",
      autoplay: "Play when the scene opens (from the first click)",
      on: "Heard",
      remove: "Remove",
      types: {
        ambient: "everywhere",
        point: "point",
        spot: "cone",
      },
      typeHints: {
        ambient: "Everywhere (ambient)",
        point: "From a point",
        spot: "From a point, in a cone",
      },
      empty: "No sounds in this scene yet. Add one below: by its URL or from a file.",
      label: "Name",
      type: "Heard",
      sourceVolume: "Volume {value}",
      distance: "Full volume up to {value}",
      angle: "Cone {value}",
      place: "Place with a click",
      aim: "Aim with a click",
      placeHint: "Click the model where the sound comes from.",
      aimHint: "Click the model where the sound is aimed.",
      loop: "Repeat",
      years: "Heard in the years (4D timeline)",
      yearFrom: "From year",
      yearTo: "To year",
      fromFile: "From a file: for this session only, not saved in the manifest.",
      addType: "New sound, heard",
      url: "Sound file URL",
      add: "Add",
      addFile: "From a file…",
      inRoom: "In the room's acoustics",
      acoustics: {
        title: "Room acoustics",
        on: "Hear the sounds in the room (its reverberation, from the model)",
        material: "Walls (where the material's name does not say)",
        materials: {
          stone: "Stone, marble, concrete",
          plaster: "Plaster on masonry",
          brick: "Bare brick",
          wood: "Wood",
          glass: "Glass",
          fabric: "Fabric, curtains",
          ground: "Ground, grass",
        },
        floor: "Floors",
        floors: {
          material: "As their material",
          pews: "Benches or pews, empty",
          people: "Benches with people",
        },
        amount: "Reverberation {value}",
        here: "Work out here (where the camera is)",
        computing: "Tracing the sound through the model… {value}",
        none: "Not worked out yet: go into the building and press the button (playing the sounds works it out too).",
        rt: "Reverberation {value}",
        volume: "space ≈ {value}",
        open: "open {value}",
        c80: "clarity C80 {value}",
        critical: "the room as loud as a source at {value}",
        detail: "{rays} rays, {triangles} triangles, {seconds} s",
        assumedUnit: "(the model taken to be in {unit}, as its size suggests: its unit is set in the measurement panel)",
        errors: {
          noSurfaces: "No surfaces to reflect the sound: the room's acoustics need a mesh model.",
          tooLarge: "The model has too many triangles to trace the sound through.",
          failed: "The room's acoustics could not be worked out.",
        },
      },
    },
    narration: {
      listen: "▶ Listen",
      stop: "❚❚ Stop",
      field: "Narration: sound file URL",
      captions: "Captions: WebVTT file URL",
      tourOff: "Leave out the narrations",
      tourOn: "Tell the narrations",
    },
    image: {
      title: "Image",
      toggle: "Image tools",
      expand: "Show settings",
      collapse: "Hide settings",
      grid: "All images",
      gridTitle: "All images ({count})",
      closeGrid: "Close (Esc)",
      previous: "Previous image (←)",
      next: "Next image (→)",
      histogram: "Histogram: drag the black and white points; arrow keys move the last one",
      histogramLog: "Logarithmic scale",
      levelsAuto: "Auto",
      levelsAutoTitle: "Black and white points from the histogram (0.5% clipped at each end)",
      levelsReset: "Reset the black and white points",
      adjust: "Adjust",
      brightness: "Brightness {value}",
      contrast: "Contrast {value}",
      gamma: "Gamma {value}",
      saturation: "Saturation {value}",
      channel: "Channel",
      channels: {
        rgb: "All (colour)",
        red: "Red",
        green: "Green",
        blue: "Blue",
        luminance: "Luminance (grey)",
      },
      autoLevels: "Auto levels (each channel to its full range)",
      equalize: "Equalise the histogram",
      invert: "Invert (negative)",
      enhance: "Enhance",
      sharpen: "Sharpen {value}",
      relief: "Relief {value}",
      reliefAngle: "Light from {value}",
      light: "Light",
      lightPad: "Light: drag on the disc - the centre lights from above, the rim rakes; arrow keys move it",
      lightAzimuth: "Light from {value}",
      lightElevation: "Light height {value}",
      edges: "Edges {value}",
      dstretch: "Decorrelation stretch (faint pigments)",
      falseColor: "False colour",
      falseColors: {
        none: "None",
        inferno: "Inferno",
        viridis: "Viridis",
        turbo: "Turbo",
      },
      compareHeading: "Compare",
      compare: "With the original",
      compareMode: "Shown",
      compareModes: {
        loupe: "In a loupe under the cursor",
        line: "Left of a line",
      },
      loupeZoom: "Magnified {value}",
      split: "Line",
      reset: "Reset",
      save: "Save the image (PNG)",
      file: "File",
      format: "Format",
      pixels: "Pixels",
      shownAt: "shown at {value}",
      deepZoom: "tiles to full resolution as you zoom in",
      service: "IIIF image service",
      bitDepth: "Bit depth",
      resolution: "Resolution",
      noResolution: "not given: measured in pixels",
      physicalSize: "Size",
      size: "File size",
      gps: "Place (GPS)",
      tags: {
        title: "Title",
        description: "Description",
        artist: "Author",
        copyright: "Copyright",
        date: "Taken",
        camera: "Camera",
        lens: "Lens",
        exposure: "Exposure",
        aperture: "Aperture",
        iso: "Sensitivity",
        focalLength: "Focal length",
        software: "Software",
      },
    },
    modelKind: {
      forModel: "for this model",
      mesh: "3D model",
      bim: "IFC building model",
      pointcloud: "Point cloud",
      splats: "Gaussian splats",
      volume: "Volume",
      audio: "Audio",
      image: "Image",
    },
    pointCloud: {
      title: "Point cloud",
      toggle: "Point cloud settings",
      collapse: "Hide settings",
      expand: "Show settings",
      size: "Point size ×{value}",
      sizeMode: "Size",
      sizeModes: {
        adaptive: "Adaptive (scan density)",
        fixed: "Fixed (pixels)",
      },
      shape: "Shape",
      color: "Colour",
      edl: "Eye-Dome Lighting {value}%",
      streamed: "Streamed: detail loads as you zoom in.",
      points: "{total} points",
      thinned: "{loaded} of {total} points",
      shapes: {
        square: "Square",
        round: "Round",
        sphere: "Sphere",
      },
      classesTitle: "Classes",
      autoClassified: "Classes assigned automatically from the geometry - check before relying on them.",
      autoClassifiedModel: "Classes assigned automatically by a model - check before relying on them.",
      classOther: "Class {value}",
      profile: "Profile",
      drawProfile: "Draw profile",
      cancelProfile: "Cancel",
      clearProfile: "Clear profile",
      profileWidth: "Profile width {value}",
      classNames: {
        0: "Never classified",
        1: "Unclassified",
        2: "Ground",
        3: "Low vegetation",
        4: "Medium vegetation",
        5: "High vegetation",
        6: "Building",
        7: "Low point (noise)",
        8: "Model key point",
        9: "Water",
        10: "Rail",
        11: "Road surface",
        12: "Overlap",
        13: "Wire guard",
        14: "Wire conductor",
        15: "Transmission tower",
        16: "Wire insulator",
        17: "Bridge deck",
        18: "High noise",
      },
      colorModes: {
        rgb: "RGB",
        intensity: "Intensity",
        height: "Height",
        classification: "Classification",
        tile: "Detail levels",
      },
    },
    certainty: {
      short: "LoC",
      field: "Level of Certainty (LoC)",
      legendTitle: "Level of Certainty (LoC)",
      none: "- not assessed -",
      scope: "Applies to",
      scopeObject: "Object",
      scopeGroup: "Group (parent object)",
      unassessed: "Not assessed",
      assessedCount: "Assessed objects",
      opacity: "Overlay opacity",
      filter: "Show only this level (click again to undo)",
      selectAll: "Select all",
      selectNone: "Select none",
      showView: "Show Level of Certainty",
      hideView: "Hide Level of Certainty",
    },
    tour: {
      panel: "Guided tour",
      start: "Start guided tour",
      stop: "Stop guided tour",
      step: "Step {current} / {total}",
      previous: "Previous step (P)",
      next: "Next step (N)",
      play: "Play tour",
      pause: "Pause tour",
      close: "Close tour (Esc)",
      untitled: "Untitled annotation",
      saveView: "Save current camera view for the tour",
      replaceView: "Replace the saved tour view with the current camera view",
      annotationCount: "Annotations: {count}",
      idleHint: "Play the guided tour through the saved annotations, or step through them with ‹ ›.",
      dismiss: "Hide guided tour",
      showLeaderLines: "Show annotation leader lines",
      hideLeaderLines: "Hide annotation leader lines",
      showSpread: "Open all annotations around the model",
      hideSpread: "Close annotations around the model",
      spreadLayer: "Annotations",
      showStack: "Show annotations as cards",
      hideStack: "Hide annotation cards",
      stackLayer: "Annotation cards",
    },
    animation: {
      player: "Animation player",
      clip: "Animation clip",
      allClips: "All clips",
      timeline: "Animation time",
      speed: "Playback speed",
      play: "Play (K)",
      pause: "Pause (K)",
      loopOn: "Loop: on",
      loopOff: "Loop: off",
    },
    xr: {
      toggle: "View in VR or AR",
      title: "VR and AR",
      close: "Close",
      enterVr: "View in VR",
      exitVr: "Exit VR",
      enterAr: "View in AR",
      exitAr: "Exit AR",
      quickLook: "Open in AR Quick Look",
      preparing: "Preparing the model…",
      arScale: "Size in AR",
      scaleTable: "On a table",
      scaleReal: "Real size",
      checking: "Checking what this device offers…",
      unsupported: "This browser offers neither VR nor AR. Open the viewer in a headset's browser, or on a phone.",
      vrHint: "Point a controller at the ground and pull the trigger to move there.",
      hint: "The model is shown at real size in VR; in AR on a table or at real size.",
    },
    sun: {
      title: "Sun and shadows",
      close: "Switch the sun off",
      time: "Time of day",
      date: "Day",
      followTimeline: "Year of the timeline",
      latitude: "Latitude",
      longitude: "Longitude",
      north: "North (°)",
      northHint: "Where north lies in the scene: degrees clockwise from -Z, seen from above",
      play: "Play the day",
      pause: "Pause the day",
      position: "Sun {azimuth}° {compass}, {elevation}° above the horizon",
      night: "The sun is below the horizon",
      riseSet: "sunrise {sunrise}, sunset {sunset}",
    },
    weather: {
      title: "Weather",
      off: "Off",
      close: "Close",
      clear: "Clear sky",
      fog: "Fog",
      rain: "Rain",
      snow: "Snow",
      storm: "Thunderstorm",
      intensity: "Intensity",
      wind: "Wind",
      windDirection: "Wind direction",
      mistHeight: "Mist height",
      mistDensity: "Mist density",
      mistSpread: "Mist spread",
      sky: "Sky",
      surfaces: "Wet surfaces and snow cover",
      sound: "Sound",
    },
    seasons: {
      title: "Seasons",
      off: "None",
      spring: "Spring",
      summer: "Summer",
      autumn: "Autumn",
      winter: "Winter",
    },
    scene: {
      title: "Suggested scene",
      semantic: {
        button: "Read the texts with a language model (about {size} MB, downloaded once)",
        retry: "Try the language model again",
        starting: "Loading the language model…",
        loading: "Loading the language model… {percent}%",
        reading: "Reading the texts…",
        failed: "The language model could not be loaded.",
        done: "The language model read {passages} passages of the texts.",
        nothing: "There is no text for the language model to read.",
      },
      close: "Close",
      intro: "Picked by rules from the file name, the metadata, the manifest and the model's size and materials. Nothing changes until you apply it.",
      basis: "What it is based on",
      apply: "Apply the ticked",
      undo: "Undo",
      applied: "Applied. Undo puts back what was there before.",
      undone: "Put back as it was.",
      suggested: "(suggested)",
      on: "on",
      off: "off",
      unchanged: "as it is",
      sunYearTimeline: "the timeline's year",
      purpose: {
        documentation: "Documentation",
        presentation: "Presentation",
      },
      confidence: {
        high: "sure",
        medium: "fairly sure",
        low: "unsure",
      },
      setting: {
        outdoor: "outdoors",
        indoor: "indoors",
        studio: "an object on its own",
      },
      size: {
        object: "a small object",
        "large-object": "a large object",
        building: "a building",
        site: "a site or landscape",
      },
      kind: {
        mesh: "Model: a mesh",
        pointcloud: "Model: a point cloud",
        splats: "Model: Gaussian splats",
        audio: "Model: the spectrogram of a sound",
        image: "Model: a 2D image",
      },
      unit: {
        user: "unit set by you",
        manifest: "unit from the manifest",
        file: "unit from the file",
        config: "unit from the settings",
        default: "unit unknown, taken as metres",
      },
      source: {
        manifest: "the manifest",
        text: "the metadata",
        timeline: "the timeline",
        year: "a year in the metadata",
        century: "a century in the metadata",
        geonames: "a place the texts name (GeoNames)",
      },
      season: {
        winter: "winter",
        spring: "spring",
        summer: "summer",
        autumn: "autumn",
      },
      sunTime: {
        sunsetBefore: "{hours} h before sunset",
        sunsetAfter: "{hours} h after sunset",
        sunriseBefore: "{hours} h before sunrise",
        sunriseAfter: "{hours} h after sunrise",
      },
      fact: {
        size: "Size: {size} ({unit})",
        baked: "Lighting already in the textures or colours (a scan or splats)",
        location: "Place: {place} (from {source})",
        year: "Year: {year} (from {source})",
        keywords: "Words found: {words}",
        semantic: "Texts read by a language model ({model}, in the browser)",
        shape: "Geometry: faces up {up}, down {down}, sideways {sideways}; ground {ground} of the footprint; walls seen from inside {enclosure} of directions",
        setting: "Setting: {setting} ({confidence})",
      },
      uncertain: {
        place: "The place is unknown: the sun is that of the default place (50° N, 10° E). Set it in Sun and shadows.",
        placeGuess: "The place is a guess: {name}. Check it in Sun and shadows.",
      },
      reason: {
        keywords: "the texts say {words}",
        size: "its size: {size}",
        ifc: "an IFC building model",
        noEvidence: "nothing tells where it is",
        splatsBaked: "Gaussian splats carry their own lighting",
        pointsNoNormals: "points without normals take no light",
        notOutdoor: "not outdoors: {setting}",
        documentationNeutral: "documentation: an even light that hides nothing",
        outdoorPresentation: "outdoors, presented in its own light",
        bakedSun: "the textures have light and shadow of their own",
        place: "the place from {source}",
        placeNamed: "the texts name {name} (GeoNames)",
        semantic: "the language model reads {setting} ({percent}%)",
        semanticPurpose: "the language model reads: {purpose} ({percent}%)",
        semanticRelief: "the language model reads relief to read ({percent}%)",
        enclosed: "walls all round, seen from inside ({percent}% of directions)",
        ceiling: "a ceiling over a floor",
        ground: "an open ground ({percent}% of the footprint)",
        flat: "flat and wide: a site or terrain",
        thinPlate: "a thin plate: relief to read",
        yearTimeline: "the year follows the timeline",
        year: "the year {year}, from {source}",
        season: "season: {season}",
        timeDawn: "morning, as the texts say",
        timeNoon: "noon, as the texts say",
        timeDusk: "evening, as the texts say",
        timeAfternoon: "late afternoon: a low sun with long shadows shows the shape",
        hidesGeometry: "documentation: a weather would hide the geometry",
        weatherNamed: "the texts say {words}",
        clearSky: "a clear sky with haze towards the horizon",
        phoneLighter: "lighter on a phone",
        presentationNoRaking: "presentation: the raking light is for reading relief",
        relief: "relief to read: {words}",
        studioRelief: "an object: grazing light shows its surface",
        noRelief: "no relief mentioned",
        noNormals: "the model has no normals",
        agxSun: "AgX keeps the sun's highlights",
        neutralColours: "Neutral keeps the colours true",
        aoPoints: "not for point clouds",
        phonePerformance: "too heavy for a phone",
        bakedAo: "the shading is in the textures already",
        aoHeavy: "too many triangles",
        aoShape: "contact shadows bring out the shape",
        unlit: "the materials ignore light",
        surroundingsType: "the texts name its kind: {kind}",
        surroundingsPeriod: "{period} (about {year})",
        surroundingsTypical: "a typical setting of that kind and time, not this place's own; marked as generated",
        surroundingsNoPlace: "the region is unknown: taken as Central Europe",
        surroundingsTerrainReal: "the terrain from elevation data of the place (open Terrain Tiles)",
        surroundingsMoat: "a moat round the castle, with a bridge",
        surroundingsMasonry: "built of {masonry}, as in the region (roughly)",
        surroundingsTimeline: "they follow the timeline: the period and how far the settlement has grown by the year",
        surroundingsUnitUnknown: "the model's unit is unknown: its size against the houses is a guess",
        surroundingsDocumentation: "documentation: only what was recorded",
        surroundingsSmall: "not a building or a site",
        surroundingsNoType: "the texts do not say what kind of place it is",
        surroundingsNoYear: "the texts give no year or century",
        surroundingsOtherPeriod: "no surroundings for the year {year} yet (900-2025 only)",
        surroundingsOtherRegion: "no surroundings for this region yet (Europe only)",
        surroundingsMediterranean: "the Mediterranean: stone and render, low tiled roofs, cypresses and olive groves",
        surroundingsNordic: "the North: timber painted red and ochre, turf roofs, whitewashed churches, spruce and pine",
        surroundingsBritish: "the British Isles: stone and brick, thatch and slate, square church towers, fields in hedgerows",
        surroundingsEastern: "Eastern Europe: log houses under thatch, wooden churches with onion domes, birch and pine",
        surroundingsJapanese: "Japan: timber houses under hipped roofs of grey tiles or thatch, temples and pagodas, rice fields, pines and maples",
        surroundingsAfrican: "West Africa, the Sahel: round mud houses under conical thatch, flat-roofed mud towns, mud mosques with minarets, acacias and baobabs, no snow in the dry season",
      },
    },
    surroundings: {
      title: "Generated surroundings",
      badge: "Generated surroundings: {what}. A typical setting, not this place's.",
      reshuffle: "Another layout",
      toRealistic: "Realistic look",
      toSchematic: "Schematic look",
      oldMap: {
        layout: "roads and buildings of {year} from the old map",
        overlay: "on an old map ({attribution})",
        overlayFailed: "the old map could not be loaded",
        read: "Read the old map's roads and buildings (AI)",
        save: "Save what was read (GeoJSON), to check and correct it",
        layoutAi: "roads and buildings read from the old map by AI - check them",
        layoutHistorical: "roads and buildings of {year} (© OpenHistoricalMap contributors)",
        reading: "the AI is reading the old map…",
        readFailed: "the old map could not be read: {error}",
      },
      masonry: {
        brick: "brick",
        stone: "stone",
      },
      timeline: {
        year: "{year}, following the timeline",
        outside: "none for {year} (they cover 900-2025)",
      },
      terrain: {
        real: "on the place's real terrain",
        past: "the ground as it was: later {what} taken away",
        change: { reservoir: "reservoirs", dam: "dams", quarry: "quarries", landfill: "landfills", heap: "spoil heaps", embankment: "embankments" },
        loading: "loading the terrain…",
        failed: "generated hills (the terrain could not be loaded)",
        map: "today's rivers and lakes (© OpenStreetMap contributors)",
        mapLoading: "loading the water…",
        mapAi: "the water read from the old map by AI",
        mapFile: "the water of {year} from the model's own map",
        mapHistorical: "the water of {year} (© OpenHistoricalMap contributors)",
      },
      off: "Remove the generated surroundings",
      unitGuessed: "the model taken as in {unit} (its unit is not known)",
      edit: {
        title: "The old map read by AI",
        correct: "Correct",
        draw: "Draw",
        finish: "Finish",
        delete: "Delete",
        undo: "Undo",
        save: "Save GeoJSON",
        summary: "{count} features read; {edited} changed by hand. Check them over the map, then save.",
        hint: "Drag a point to move it; click a line to select it, Delete removes it. {count} features, {edited} changed by hand.",
        drawing: "Click the points on the ground ({points} so far); double-click or Enter to finish, Esc to cancel.",
        kind: { road: "road", building: "building", field: "field", river: "river", lake: "lake or pond", wall: "wall" },
      },
      panel: {
        show: "Show round the model",
        year: "Year",
        followTimeline: "Follow the timeline's year",
        kind: "Place",
        style: "Look",
        season: "Season",
        water: "Water (a moat, a river)",
        terrain: "The place's real terrain",
        pastTerrain: "The ground as it was (without later reservoirs, quarries, heaps)",
        life: "Life: people, carts and cars, boats",
        styles: { schematic: "schematic", realistic: "realistic" },
        note: "A typical setting of the kind and time, worked out from rules - not this place's own. Years 900-2025; Central and Eastern Europe, the North, the British Isles, the Mediterranean.",
        noPlace: "Set the place first (Sun study) for the real terrain",
        noModel: "Open a model first.",
        region: "Region",
        play: "Play through the years",
        pause: "Pause",
        milestone: "{year}: {period} - {what}",
        changes: {
          medieval: "towns chartered: masonry walls with towers, brick or stone churches, burghers' houses gable to the street",
          "early-modern": "taller town houses, baroque churches, earthen ramparts with bastions",
          industrial: "the walls gone: a boulevard, the railway and its station, factories, tenements",
          modern: "flat-roofed blocks of flats in light render",
          postwar: "the war's ruins until about 1950; then housing estates of prefabricated blocks, collective farms, fields ploughed together",
          contemporary: "the estates renovated in pastels, detached houses round the edge, a shop with its car park out of town",
        },
        close: "Close",
      },
      kind: {
        castle: "a settlement below a castle",
        town: "a town",
        church: "a village round a church",
        village: "a village",
        monastery: "a monastery's precinct",
        manor: "a manor house, its park and farm",
        "manor-farm": "a manor farm",
        shtetl: "a shtetl",
        port: "a port town",
      },
      period: {
        "early-medieval": "early Middle Ages",
        medieval: "late Middle Ages",
        "early-modern": "early modern period",
        industrial: "19th century",
        modern: "early 20th century",
        postwar: "after 1945",
        contemporary: "after 1990",
      },
      region: {
        central: "Central Europe",
        mediterranean: "Mediterranean",
        nordic: "The North",
        british: "British Isles",
        eastern: "Eastern Europe",
        japanese: "Japan",
        african: "West Africa (Sahel)",
      },
    },
    photos: {
      title: "Historical photos",
      closePanel: "Close",
      empty: "No photos yet. Add one taken from the current view.",
      opacity: "Photo",
      swipe: "Divider instead of fading",
      divider: "Drag to compare the photo with the model",
      return: "Back to the photo's view",
      hide: "Hide photo",
      align: "Align",
      cancelAlign: "Stop aligning",
      alignHint: "Move the camera until the model lies over the photo, then set the lens and the tilt.",
      fov: "Lens (field of view)",
      roll: "Tilt",
      save: "Save view",
      remove: "Remove photo",
      add: "Add a photo",
      url: "Image URL or IIIF info.json",
      label: "Title",
      year: "Year",
      addUrl: "Add",
      addFile: "From file…",
      onSite: {
        open: "On site (camera)",
        openTitle: "Lay the photo over the place through the camera",
        pick: "Tap the photo to see on site.",
        title: "The photo on site",
        close: "Close the camera",
        hint: "Stand where the photo was taken. Drag the photo with one finger, pinch and turn it with two, until it lies over the place.",
        starting: "Starting the camera…",
        fade: "Fade",
        divider: "Divider",
        dividerHandle: "Drag to compare then and now",
        peek: "Hold: then",
        peekTitle: "Hold to see only the photo",
        reset: "Reset",
        capture: "Save comparison",
        captured: "Comparison saved.",
        captureFailed: "The comparison could not be saved: the photo's server does not allow it.",
      },
    },
    menus: {
      hideMenus: "Hide the menus: the scene alone",
      showMenus: "Show the menus",
      look: "Look",
      analysis: "Analysis",
      measure: "Measure",
      tools: "Tools",
      story: "Story",
      model: "Model",
      file: "File",
      settings: "Settings & help",
      more: "More",
      close: "Close",
    },
    variantAdd: {
      title: "Add a reconstruction variant",
      intro: "{file}, shown instead of what it replaces. Save as .one4d to keep it.",
      name: "Name of this variant",
      certainty: "Level of certainty",
      certaintyNone: "Not assessed",
      original: "Name of the model as it is",
      originalDefault: "As modelled",
      replaces: "What it replaces in the model",
      replacesHint: "Shown with the model as it is, hidden with this variant. Nothing ticked: the variant is an addition.",
      add: "Add variant",
      place: "Placement",
      placeFile: "As in the file (the model's coordinates)",
      placeFit: "Fitted to what it replaces",
      adjust: "Then adjust it by hand",
      target: "What it is a variant of",
      targetGroup: "Another hypothesis of: {what}",
      targetNew: "A variant of another part of the model",
      group: "Name of this part",
      groupPlaceholder: "e.g. Tower",
      existingGroup: "Name of the variants already there",
      groupPlaceholderExisting: "e.g. Roof",
      button: "Add a variant from a file",
    },
    variantPlace: {
      title: "Placing “{name}”",
      open: "Place on the model…",
      move: "Move",
      rotate: "Turn",
      scale: "Scale",
      scaleValue: "Scale",
      units: "File in",
      unitsHint: "The file's units, the model in metres",
      fit: "Fit to what it replaces",
      fitNone: "It replaces nothing: an addition stays where it is",
      reset: "As in the file",
      done: "Done",
    },
    compare: {
      title: "Compare",
      open: "Compare two variants side by side",
      close: "Close the comparison",
      years: "Compare two years",
      left: "Left side",
      right: "Right side",
      divider: "Drag to compare (arrow keys move it)",
      toSplit: "Side by side",
      toSplitHint: "Show the two sides side by side",
      toSwipe: "Swipe",
      toSwipeHint: "Show both sides in one view, split by a divider",
      variantsGroup: "Variants",
      timelineGroup: "Timeline",
      shadingGroup: "Shading",
      leftLighting: "Left side: lighting",
      rightLighting: "Right side: lighting",
      lightingCurrent: "Lighting as set",
      lightingNoEnvironment: "No environment map",
      lightingEnvironment: "Environment: {name}",
      openLook: "Shading/lighting side by side",
      variantsTitle: "Reconstruction variants",
      variantsGroupDefault: "Variants",
      expand: "Show variants",
      collapse: "Hide variants",
    },
    timeline: {
      title: "Timeline",
      year: "Year",
      play: "Play (K)",
      pause: "Pause (K)",
      previous: "Previous point",
      next: "Next point",
      speed: "Playback speed",
      collapse: "Hide timeline",
      expand: "Show timeline",
      about: "About this timeline",
      documented: "Documented",
      modelled: "Modelled",
      circa: "c. {year}",
      bce: "{year} BCE",
      source: "Source: {source}",
    },
    measurement: {
      title: "Measurements",
      close: "Close measurements (ends measuring and clears them)",
      distance: "Distance",
      angle: "Angle",
      area: "Area",
      dimensions: "Model dimensions",
      surface: "Surface area",
      volume: "Volume",
      volumeNote: "Valid for closed meshes only",
      perimeter: "Perimeter",
      segments: "{count} segments",
      finish: "Finish",
      finishHint: "Finish the current measurement (Enter)",
      clear: "Clear",
      clearAll: "Clear measurements",
      modelUnit: "Model unit",
      unitLine: "Model unit: {unit} ({source})",
      unitImplausible: "The model measures {size} across - is its unit right?",
      unitUse: "Treat the model as drawn in {unit}",
      unitKeep: "{unit} is right",
      displaySystem: "Show in",
      metric: "Metric",
      imperial: "Imperial",
      unitSource: {
        user: "your choice",
        manifest: "from the manifest",
        file: "from the file",
        config: "viewer settings",
        default: "default",
      },
      unitNames: {
        auto: "Automatic (manifest, file or meters)",
        m: "Meters",
        cm: "Centimeters",
        mm: "Millimeters",
        in: "Inches",
        ft: "Feet",
      },
      hint: {
        distance: "Click points on the model to measure a path.",
        angle: "Click a start point, the vertex and an end point.",
        area: "Click the corners of an area; click the first point again or press Enter to close it.",
      },
    },
    clipping: {
      title: "Section planes",
      toggleAxis: "Cut along {axis}",
      position: "{axis} position",
      flip: "Flip the kept side",
      fill: "Section fill",
      planeColor: "In the plane's colour",
      hatch: "Hatched",
      box: "Section box",
      boxTitle: "Cut every axis from both sides: a box around what to see",
      boxLow: "{axis}: the box's other side",
      boxValueTitle: "{axis}: the box from - to, from the model's edge - type both",
      alignFace: "Align to a face",
      alignFaceTitle: "Tap a face of the model: a section plane there, parallel to it",
      removeFace: "Remove the plane put to a face",
      facePosition: "How deep the plane put to a face goes",
      faceValueTitle: "How deep behind the face - type a value",
      export: "Drawing (SVG)",
      splatsOnly: "Gaussian splats have no surface: they are cut, without a fill, a drawing or a plane put to a face",
      exportTitle: "Download the section along the plane moved last as a drawing, with a scale bar",
      sectionTitle: "Section",
      ghost: "Show the part cut away",
      valueTitle: "{axis}: from the model's edge ({percent}% cut away) - type a value",
      reset: "Reset",
    },
    contextMenu: {
      editMaterial: "Edit the material “{name}”",
      aria: "Actions",
      ask: "Ask about this element",
      hide: "Hide element",
      showHidden: "Show hidden elements ({count})",
      focus: "Zoom to this point",
      reset: "Reset view",
      showAll: "Show all elements",
      sameType: "Select all of this type",
      sameTypeFound: "{count} element(s) of this type",
      isolate: "Show only this element",
      copyGuid: "Copy GlobalId",
      guidCopied: "Copied: {value}",
      measure: "Measure from here",
      annotate: "Annotate here",
      cut: "Cut horizontally here",
      removeCuts: "Remove sections",
      copyPoint: "Copy coordinates",
      pointCopied: "Copied: {value}",
      copyFailed: "Could not copy: {value}",
      finishMeasurement: "Finish measurement",
      undoPoint: "Remove last point",
      cancelMeasurement: "Discard measurement",
      stopMeasuring: "Stop measuring",
      annotateFaces: "Annotate selected faces ({count})",
      clearFaces: "Clear selection",
      stopPicking: "Stop selecting faces",
    },
    materials: {
      applySuggested: "Apply",
      applyAllSuggested: "Apply the types the names suggest ({count})",
      suggested: "The name suggests: {type}",
      title: "Materials",
      unnamed: "Material {number}",
      empty: "This model has no materials to edit (a point cloud or splats).",
      showOriginal: "Show the materials",
      filter: "Find…",
      filterLabel: "Find a material by name",
      reset: "Reset",
      resetHint: "Back to the material as loaded",
      presets: "Material type",
      group: {
        glass: "Glass",
        wood: "Wood",
        walls: "Walls & stone",
        metal: "Metal",
        other: "Other",
      },
      preset: {
        glass: "Glass",
        frostedGlass: "Frosted glass",
        tintedGlass: "Tinted glass",
        water: "Water",
        lightWood: "Light wood",
        darkWood: "Dark wood",
        varnishedWood: "Varnished wood",
        plaster: "Plaster wall",
        paintedWall: "Painted wall",
        concrete: "Concrete",
        brick: "Brick",
        sandstone: "Sandstone",
        marble: "Marble",
        terracotta: "Terracotta",
        ceramic: "Glazed ceramic",
        steel: "Steel",
        aluminium: "Aluminium",
        iron: "Iron",
        brass: "Brass",
        gold: "Gold",
        copper: "Copper",
        bronze: "Bronze",
        mirror: "Mirror",
        plastic: "Plastic",
        rubber: "Rubber",
        fabric: "Fabric",
        clay: "Clay",
        light: "Light source",
      },
      keepTexture: "Keep the texture",
      properties: "Properties",
      field: {
        color: "Colour",
        roughness: "Roughness",
        metalness: "Metalness",
        opacity: "Opacity",
        transmission: "Transmission (glass)",
        clearcoat: "Clear coat",
        emissive: "Glow colour",
        emissiveIntensity: "Glow strength",
        doubleSided: "Both sides",
      },
      resetAll: "Reset all materials",
      saveNote: "Kept with the model's settings: File > Save settings.",
      shadingNote: "Another shading mode is on: edits show with the original materials.",
      picking: "Click the model… (Esc: cancel)",
      pick: "Pick on the model",
      count: "{count} materials",
      edited: "edited",
      meshes: "{count} parts",
      basedOn: "Type: {type}",
      editedCopy: "Edited (the original is kept)",
      asLoaded: "As loaded",
    },
    performance: {
      heavy: "A heavy model for this device ({triangles} M triangles).",
      title: "Render quality",
      quality: {
        high: "Full quality",
        balanced: "Balanced",
        fast: "Fast",
      },
      lowered: "Render quality: {quality}.",
      undo: "Undo",
      slow: "The view is stuttering (about {fps} frames per second).",
      offer: {
        balanced: "Balanced: no ambient occlusion, a little less sharp on high-resolution screens.",
        fast: "Fast: no post-processing, lower resolution.",
      },
      lower: "Switch to {quality}",
    },
    prepare: {
      badge: "{count} to fix",
      title: "Prepare for publishing",
      intro: "Before the settings go to the repository and the renders are made: what would show in them and should not.",
      recheck: "Check again",
      next: "Next",
      fixed: "Fixed: {count}.",
      fixAll: "Fix all ({count})",
      passed: "Passed: {count}",
      orientationHint: "Its largest flat faces are at the side, not below.",
      summary: {
        wait: "Waiting for the model…",
        fix: "To fix: {fixes} · tips: {tips}",
        ready: "Ready to publish · tips: {tips}",
      },
      guard: {
        save: "Before saving: {count} things to fix",
        preview: "Before the thumbnail: {count} things to fix",
        thumbnails: "Before the renders: {count} things to fix",
        review: "Review",
        continue: "Continue anyway",
      },
      step: {
        frontNone: "Front: the side the start view looks from (none saved yet: the file's front)",
        front: "Front: the side the start view looks from ({angle}°)",
        save: "Save the settings",
        saved: "Saved at {time}",
        changed: "Changed since saving",
        unsaved: "Not saved in this session",
        thumbnails: "Make the renders",
        thumbnailsNote: "Nine views of the model as shown now",
        preview: "Make the main thumbnail",
        previewNote: "From the current view",
      },
      fix: {
        suggested: "Apply the types",
        orientation: "Stand it up",
        ground: "Put it on the ground",
        framing: "Frame the model",
        brighter: "Brighten",
        darker: "Darken",
        clipping: "Remove the sections",
        measurements: "Clear them",
        faces: "Clear the picking",
        hide: "Hide them",
        off: "Turn off",
        clearSelection: "Clear the highlight",
        shading: "Original materials",
        quality: "Full quality",
        materials: "Open the materials",
        metadata: "Validation report",
      },
      check: {
        suggested: "Material types from the names: {count}",
        suggestedDetail: "Names like “glass” or “wood” on materials still as loaded: their types in one click (Look > Materials undoes it).",
        loading: "The model is still loading",
        loadingDetail: "Check again once the full model is shown.",
        orientationOk: "Stands upright",
        upsideDown: "The model seems to be upside down",
        onSide: "The model seems to lie on its side",
        orientationDetail: "Its flat base is not at the bottom. Up axis {axis} would stand it up.",
        orientationRotated: "It was turned by hand: check the rotation.",
        groundOk: "Stands on the ground",
        floating: "The model floats above the ground",
        sunk: "The model reaches below the ground",
        groundDetail: "By {share} of its height.",
        framingOk: "The whole model is in the view",
        inside: "The view is inside the model",
        insideDetail: "Fine for an interior; the saved start view and the thumbnail show it so.",
        cut: "Part of the model is out of the view",
        small: "The model is small in the view",
        cutDetail: "About {percent} of it is cut off in the saved start view and the thumbnail.",
        smallDetail: "It fills about {percent} of the view.",
        exposureOk: "Well lit",
        dark: "The model looks too dark",
        bright: "The model looks too bright",
        exposureDetail: "Average brightness {percent}.",
        toolsOk: "No tools left on",
        toolDetail: "They would show in the renders.",
        clipping: "Section planes cut the model",
        measurements: "Measurements are on the model",
        faces: "Faces are picked",
        transform: "The move / turn handles are shown",
        lightTransform: "The light's handles are shown",
        wireframe: "Wireframe is on",
        certainty: "The Level of Certainty colours are on",
        selection: "Parts are highlighted",
        shading: "Shading: {mode}",
        shadingDetail: "The renders show this mode, not the materials.",
        weather: "Weather: {type}",
        weatherDetail: "It would be in the renders; fine if meant so.",
        quality: "Render quality lowered: {quality}",
        qualityDetail: "The renders would be at a lower resolution, without some effects.",
        unitsLarge: "Is the unit right? The model measures {size}",
        unitsSmall: "Is the unit right? The model measures only {size}",
        unitsDetail: "The file does not say its unit: set it in the measurement menu - sizes and the sun depend on it.",
        black: "Black materials",
        invisible: "Invisible materials",
        heavy: "Heavy for phones",
        heavyDetail: "{triangles} M triangles, textures up to {texture} px: the worker's optimised copy loads faster.",
        metadata: "Metadata and rights",
        metadataDetail: "The validation report checks the title, description and licence.",
      },
    },
    shortcuts: {
      title: "Controls",
      mouse: "Mouse: drag orbit, wheel zoom, right-drag pan, right-click actions, back button closes",
      keyboard: "Keyboard: Arrows orbit, Shift+Arrows faster, Ctrl/Cmd+Arrows pan, +/- zoom, Space toggle auto-rotate, Esc back, Backspace removes the last measuring point",
      touch: "Touch: pinch-to-zoom, drag to orbit, double-tap-and-hold pan, press and hold for actions, two-finger tap or back gesture to go back",
      dragAndDrop: "Or drag and drop a 3D model into the viewer",
      helpButtonAria: "Show usage hints",
      closeAria: "Close",
    },
  },
  pl: {
    menu: {
      actions: "Akcje podglądu",
      openActions: "Otworz akcje podglądu",
      embed: "Osadź",
      exitEmbed: "Wyjdź z osadzania",
      openEmbedOptions: "Otwórz opcje osadzania",
      exitEmbedMode: "Wyjdź z trybu osadzania",
      shareView: "Udostępnij widok",
      copyShareView: "Skopiuj link udostępniania widoku",
      download: "Pobierz",
      uploadModel: "Prześlij i skonwertuj",
      openUploadPanel: "Prześlij model 3D do konwersji",
      openModelsPanel: "ExHUB - modele w repozytorium",
      openLocalFile: "Modele na tym urządzeniu",
      openModels: "Modele",
      openExampleManifests: "Sceny 4D",
      openAdminPanel: "Administracja (użytkownicy, plany, limity)",
      openLoginPanel: "Zaloguj się lub zarejestruj",
    },
    theme: {
      lightMode: "Tryb jasny",
      darkMode: "Tryb ciemny",
      switchToLightMode: "Przełącz na tryb jasny",
      switchToDarkMode: "Przełącz na tryb ciemny",
    },
    fullscreen: {
      mode: "Tryb pełnoekranowy",
      enter: "Pełny ekran",
      exit: "Wyjdź z pełnego ekranu",
      exitMode: "Wyjdź z trybu pełnoekranowego",
    },
    language: {
      label: "Language: Polski",
      switchToPolish: "Przełącz na język polski",
      switchToEnglish: "Przełącz na język angielski",
      switchToGerman: "Przełącz na język niemiecki",
    },
    hints: {
      close: "Nie teraz",
      picking: "Kliknij ścianę, Ctrl + klik dodaje kolejne, Shift + przeciągnięcie zaznacza obszar",
      pickingSelected: "Zaznaczone ściany: {count} · Enter: dodaj adnotację · Esc: wyczyść",
      pickingTouch: "Dotknij ścian, aby je zaznaczyć; ponowne dotknięcie odznacza",
      pickingSelectedTouch: "Zaznaczone ściany: {count} · dotknij ściany, aby ją dodać lub usunąć",
      pickingAnnotate: "Dodaj adnotację",
      pickingClear: "Wyczyść",
      pickingSelect: "Wybierz co najmniej jedną ścianę, aby dodać adnotację.",
      clipping: "Przeciągnij aktywną płaszczyznę przycinania, aby dostosować cięcie",
    },
    controls: {
      enablePickingMode: "Włącz tryb wyboru",
      disablePickingMode: "Wyłącz tryb wyboru",
      enableDistanceMeasurement: "Włącz pomiar odległości",
      disableDistanceMeasurement: "Wyłącz pomiar odległości",
      selectedFaces: "Wybrane sciany",
    },
    gui: {
      manifestPreview: "Podgląd manifestu",
      on: "WŁ.",
      off: "WYŁ.",
      environmentMapNeutral: "Neutralna",
      environmentMapSunny: "Słoneczna",
      environmentMapStudio: "Studio",
      environmentMapGoldenHour: "Złota godzina",
      environmentMapBackground: "Pokaż jako tło",
      environmentMapBlur: "Rozmycie tła",
      transform: "Przekształć",
      annotateAdd: "Dodaj adnotację",
      annotateImport: "Importuj adnotacje",
      annotateExport: "Eksportuj adnotacje",
      enableClippingPlanesMode: "Przekroje",
      disableClippingPlanesMode: "Ukryj przekroje",
      annotatePhotos: "Zdjęcia historyczne",
      mainMenu: "Główne menu",
      moveToolbar: "Przesuń pasek narzędzi",
      orbit: "Tryb nawigacji",
      controls: "Sterowanie",
      editor: "Edytor",
      transform3dObject: "Transformacja obiektu 3D",
      transformLight: "Transformacja światła",
      lightDirection: "Kierunek",
      lightHeight: "Wysokość",
      lightReset: "Dopasuj do modelu",
      light: "Światło",
      keyLight: "Światło główne",
      lightPlacement: "Położenie",
      lightHandles: "Uchwyty",
      lightsNote: "Dodane światła zapisują się w eksportowanym manifeście.",
      splatLighting: "Gaussian splats",
      splatLightingEnabled: "Oświetlane światłami",
      splatLightingStrength: "Siła",
      splatLightingOcclusion: "Okluzja",
      splatLightingVolume: "Oświetlenie z wolumenu powierzchni wgranego modelu: okluzja i cienie od świateł, które je rzucają.",
      splatLightingNoVolume: "Oświetlenie z orientacji samych splatów: brak wolumenu powierzchni dla okluzji i cieni (tworzy go worker przy wgrywaniu).",
      keyLightStays: "Światło główne zostaje: można je wyłączyć",
      sceneLights: "Światła sceny",
      sceneCameras: "Kamery sceny",
      camerasEmpty: "Nie ma jeszcze kamer: dodaj jedną z bieżącego widoku.",
      cameraSwitch: "Przełącz",
      cameraPrevious: "Poprzednia",
      cameraNext: "Następna",
      addCameraFromView: "Kamera z bieżącego widoku",
      removeCamera: "Usuń kamerę",
      cameraLookThrough: "Patrz przez nią",
      cameraFromView: "Ustaw na bieżący widok",
      cameraMakeStart: "Ustaw jako widok startowy",
      cameraStart: "Start",
      cameraLens: "Obiektyw",
      cameraProjection: "Rzutowanie",
      cameraTypePerspective: "Perspektywiczna",
      cameraTypeOrthographic: "Ortogonalna",
      cameraFov: "Pole widzenia",
      camerasNote: "Kamery zapisują się w eksportowanym manifeście; pierwsza jest widokiem startowym.",
      addLight: "Dodaj światło",
      removeLight: "Usuń światło",
      lightName: "Nazwa",
      lightEnabled: "Włączone",
      lightCastShadow: "Cienie",
      lightConeAngle: "Kąt stożka",
      lightPenumbra: "Miękka krawędź",
      lightTypeDirectional: "Światło kierunkowe",
      lightTypePoint: "Światło punktowe",
      lightTypeSpot: "Reflektor",
      transformMode: "Tryb transformacji",
      directionalLight: "Światło kierunkowe",
      ambientLight: "Światło otaczające",
      ambient: "Ambient",
      lights: "Światła",
      cameraLight: "Światło kamery",
      backgroundColor: "Kolor tła",
      backgroundColorOuter: "Kolor tła zewnętrznego",
      groundTitle: "Podłoże",
      ground: {
        contact: "Cień kontaktowy",
        mirror: "Lustro",
        grid: "Siatka",
        turntable: "Talerz",
        spotlight: "Reflektor",
        dots: "Siatka kropek",
        studio: "Studio",
        livingroom: "Salon",
        evening: "Wieczór",
        gallery: "Galeria",
        vitrine: "Gablota",
        shelf: "Regał",
        desk: "Biurko",
        terrace: "Taras",
      },
      groundSection: {
        surfaces: "Powierzchnia",
        rooms: "Pomieszczenie",
      },
      groundRoom: {
        settings: "Ustawienia pomieszczenia",
        brightness: "Jasność",
        wallColor: "Kolor ścian",
        reset: "Światło i kolory pomieszczenia",
        surface: "Podłoże",
        surfaces: { own: "Jak w pomieszczeniu", oak: "Dąb", walnut: "Orzech", marble: "Marmur", linen: "Len", concrete: "Beton", black: "Czarny lakier" },
        time: "Pora dnia",
        times: { morning: "Rano", noon: "Południe", dusk: "Zmierzch" },
        shadows: "Cień obiektu",
      },
      backgroundType: "Typ tła",
      clippingPlanes: "Płaszczyzny przycinania",
      clippingFolder: "Płaszczyzny przycinania",
      displayHelperX: "Pokaż oś X",
      displayHelperY: "Pokaż oś Y",
      displayHelperZ: "Pokaż oś Z",
      constantX: "Stała X",
      constantY: "Stała Y",
      constantZ: "Stała Z",
      visible: "Widoczne cięcie",
      materials: "Materiały",
      metadata: "Annotacje",
      saveProperties: "Zapisz właściwości",
      saveClippingPlanes: "Przekroje",
      saveMeasurements: "Pomiary",
      hierarchy: "Hierarchia",
      statistics: "Statystyki",
      validationReport: "Raport walidacji",
      clearSelectedFaces: "Wyczyść wybrane ściany",
      clearSelectedHierarchy: "Odznacz wybrane obiekty",
      addAnnotations: "Dodaj annotacje",
      exportAnnotationsXml: "Eksportuj annotacje XML",
      importAnnotationsXml: "Importuj annotacje XML",
      IIIFimport: "Importuj 3IF",
      IIIFexport: "Eksportuj do IIIF",
      oneExport: "Zapisz jako .one4d",
      partAdd: "Dodaj część z pliku…",
      variantAdd: "Dodaj wariant z pliku…",
      oneUpload: "Zapisz .one4d w repozytorium",
      resetCameraPosition: "Resetuj pozycję kamery",
      resetSettings: "Resetuj ustawienia",
      saveSettings: "Zapisz ustawienia",
      renderPreview: "Zmień miniaturę główną",
      generateThumbnails: "Wygeneruj miniatury",
      thumbnailsReasonAdmin: "Opcja zarezerwowana dla administratora",
      thumbnailsReasonOwner: "Tylko dla właściciela modelu lub administratora",
      thumbnailsReasonUpload: "Tylko dla modeli przesłanych do repozytorium",
      color: "Kolor",
      intensity: "Intensywność",
      metalness: "Metaliczność",
      emissive: "Emisja",
      position: "Pozycja",
      rotation: "Rotacja",
      camera: "Kamera",
      performance: "Wydajność",
      highPerformance: "Wysoka wydajność",
      lowPower: "Niski pobór mocy",
      default: "Domyślny",
      none: "Brak",
      move: "Przesuń",
      rotate: "Obróć",
      upAxis: "Oś pionowa modelu",
      upAxisYPlus: "Y do góry (domyślnie)",
      upAxisYMinus: "Do góry nogami (-Y do góry)",
      upAxisZPlus: "Z do góry",
      upAxisZMinus: "-Z do góry",
      upAxisXPlus: "X do góry",
      upAxisXMinus: "-X do góry",
      scale: "Skaluj",
      target: "Cel",
      local: "Lokalny",
      global: "Globalny",
      linear: "Liniowe",
      gradient: "Gradient",
      editMaterial: "Edytuj materiał",
      selectByMaterial: "wybierz według materiału",
      hideAdvancedEditor: "Ukryj tryb zaawansowany",
      showAdvancedEditor: "Pokaż tryb zaawansowany",
      showCredits: "Pokaż informacje o autorach",
      hideCredits: "Ukryj informacje o autorach",
      hierarchy: "Hierarchia",
      collapse: "Zwiń pasek narzędzi",
      expand: "Rozwiń pasek narzędzi",
      orthographicProjection: "Przełącz na projekcję ortograficzną",
      perspectiveProjection: "Przełącz na projekcję perspektywiczną",
      environmentMap: "Mapa otoczenia",
      environmentMapToggle: "Przełącz mapę otoczenia",
      rendering: "Renderowanie",
      toneMapping: "Mapowanie tonów",
      toneMappingNeutral: "Neutralne",
      toneMappingLinear: "Liniowe",
      toneMappingNone: "Brak",
      exposure: "Ekspozycja",
      postprocessing: "Postprocessing",
      antialiasing: "Wygładzanie krawędzi",
      ambientOcclusion: "Okluzja otoczenia (AO)",
      ambientOcclusionIntensity: "Siła okluzji otoczenia",
      rakingLight: "Światło skośne",
      rakingLightDirection: "Kierunek",
      rakingLightHeight: "Wysokość nad powierzchnią",
      rakingLightSweep: "Obracaj dookoła",
      antialiasingNone: "Brak",
      environmentMapIntensity: "Intensywność mapy otoczenia",
      environmentMapStyleNeutral: "Neutralny",
      environmentMapStyleSunny: "Słoneczny",
      environmentMapStyleStudio: "Studio",
      environmentMapStyleGoldenHour: "Złota godzina",
      enableWireframeMode: "Włącz tryb siatki",
      disableWireframeMode: "Wyłącz tryb siatki",
      download: "Pobierz model",
      shading: "Cieniowanie",
      shadingOriginal: "Oryginalne materiały",
      shadingStandard: "Standardowy (PBR)",
      shadingPhong: "Phong",
      shadingLambert: "Lambert",
      shadingToon: "Toon",
      shadingFlat: "Płaskie cieniowanie (pokaż ściany)",
      shadingClay: "Glina (bez tekstury)",
      shadingMatcap: "Matcap (glina studyjna)",
      shadingNormals: "Normalne",
      shadingCustom: "Własny shader",
      shadingCustomVertex: "Vertex shader",
      shadingCustomFragment: "Fragment shader",
      shadingCustomApply: "Zastosuj",
      shadingNote: "Własne materiały modelu się nie zmieniają: Oryginalne materiały pokazują je z powrotem.",
      shadingCustomReset: "Przywróć domyślny",
    },
    metadata: {
      modelDetails: "Szczegóły modelu",
      iiifManifest: "Manifest IIIF: przeciągnij go do innej przeglądarki IIIF albo otwórz",
      metadata: "Metadane",
      visualizedFile: "Wizualizowany plik",
      vertices: "Wierzchołki",
      faces: "Ściany",
      summary: "{format} · {vertices} wierzchołków",
      title: "Tytuł",
      author: "Autor",
      authorAffiliation: "Afiliacja autora",
      license: "Licencja",
      description: "Opis",
      objectType: "Typ obiektu",
      reconstructionAuthors: "Autorzy rekonstrukcji",
      reconstructionPeriod: "Okres rekonstrukcji",
      move: "Przesuń",
      close: "Zamknij",
      synthetic: "Dane syntetyczne",
      syntheticNote: "Te metadane to wymyślone dane przykładowe.",
      fields: {
        label: "Tytuł",
        summary: "Opis",
        requiredStatement: "Uznanie autorstwa",
        rights: "Licencja",
        provider: "Dostawca",
        homepage: "Strona",
        navDate: "Data",
      },
    },
    manifesto: {
      source: "Typ manifestu",
      refreshExamples: "Odśwież listę przykładów",
      invalidUrl: "Podaj poprawny URL manifestu.",
      invalidJson: "Podaj poprawny tekst JSON.",
      scene: "Scena",
      sceneNumber: "Scena {number}",
      scenes: "Sceny",
      hideScenes: "Ukryj sceny",
      camera: "Kamera",
      cameraNumber: "Kamera {number}",
      treeView: "Drzewo",
      jsonView: "JSON",
      expandAll: "Rozwiń wszystko",
      collapseAll: "Zwiń wszystko",
      treeItems: "elementy: {count}",
      treeItem: "elementy: {count}",
      treeKey: "klucze: {count}",
      treeKeys: "klucze: {count}",
      treeEditHint: "Kliknij, aby edytować; Enter zatwierdza, Esc anuluje",
      retargetTitle: "Użyj tych ustawień z innym modelem",
      retargetHint: "Światła, renderowanie i cieniowanie zostają; adnotacje, miniatury, oś czasu i płaszczyzny przekroju należą do obecnego modelu i są pomijane.",
      retargetPlaceholder: "URL modelu (GLB, glTF, OBJ, ...)",
      retargetKeepCamera: "Zachowaj kamerę",
      retargetApply: "Zastosuj",
      retargetInvalidUrl: "Podaj URL modelu.",
      retargetNoModel: "Nie wczytano modelu, którego ustawień można użyć.",
      retargetDone: "Ustawienia zastosowano do {model}. Nowy manifest jest w polu tekstowym.",
    },
    iiif: {
      loader: "Ładowanie IIIF",
      collapse: "Zwiń",
      expand: "Rozwiń",
      manifest: "Manifest IIIF",
      loadFromUrl: "Wczytaj z URL",
      loadFromText: "Wczytaj z tekstu",
      manifestUrlPlaceholder: "https://example.org/iiif/manifest.json",
      manifestTextPlaceholder: "Wklej tutaj JSON manifestu IIIF...",
      invalidUrl: "Podaj poprawny URL manifestu IIIF.",
      invalidJson: "Podaj poprawny tekst JSON IIIF.",
      optionModelPositionScale: "Pozycja i skala modelu",
      optionModelOrigin: "Punkt początkowy modelu",
      optionModelOriginBg: "Punkt początkowy modelu z kolorem tła",
      optionModelPosition: "Pozycja modelu",
      optionImageAlbum: "Obrazy jako zestaw: głębokie powiększenie, TIFF (Presentation 3, localhost)",
      optionP4Local: "Kamera, światła i komentarze (localhost)",
      optionCamera: "Ustawiona kamera",
      optionLights: "Światła z kolorami i natężeniem",
      optionComments: "Komentarze z własnymi widokami",
    },
    aim3if: {
      loader: "Ładowanie AIM3D",
      collapse: "Zwiń",
      expand: "Rozwiń",
      modelConfig: "Konfiguracja modelu",
      loadFromUrl: "Wczytaj z URL",
      loadFromText: "Wczytaj z tekstu",
      manifestUrlPlaceholder: "https://example.org/aim3d/manifest.json",
      manifestTextPlaceholder: "Wklej tutaj JSON manifestu AIM3D...",
      optionDefault: "Konfiguracja domyślna",
      optionBoxLocal: "Box (localhost)",
      optionWolpaLocal: "Synagoga w Wołpie (localhost)",
      optionWolpaLocalCeiling: "Synagoga w Wołpie - widok sklepienia (localhost)",
      optionWolpaGoldenHour: "Synagoga w Wołpie - złota godzina, ACES (localhost)",
      optionWolpaStudio: "Synagoga w Wołpie - studio, AgX (localhost)",
      optionWolpaNight: "Synagoga w Wołpie - nocne reflektory, Reinhard (localhost)",
      optionWolpaNightTour: "Synagoga w Wołpie - noc, adnotacje i wycieczka (localhost)",
      optionWolpaCertainty: "Synagoga w Wołpie - poziom pewności (localhost)",
      optionWolpaToon: "Synagoga w Wołpie - cieniowanie toon (localhost)",
      optionWolpaOvercast: "Synagoga w Wołpie - pochmurno, Lambert, Cineon (localhost)",
      optionWolpaClayAo: "Synagoga w Wołpie - glina, okluzja otoczenia (localhost)",
      optionWolpaRaking: "Synagoga w Wołpie - światło skośne, obracające się, glina (localhost)",
      optionWolpaRakingTexture: "Synagoga w Wołpie - światło skośne na teksturach (localhost)",
      optionWolpaMatcap: "Synagoga w Wołpie - matcap, glina studyjna (localhost)",
      optionWolpaFlat: "Synagoga w Wołpie - płaskie cieniowanie, widoczne ściany (localhost)",
      optionWolpaNormals: "Synagoga w Wołpie - normalne powierzchni (localhost)",
      optionWolpaContours: "Synagoga w Wołpie - własny shader: warstwice (localhost)",
      optionWolpa4D: "Synagoga w Wołpie - oś czasu 4D: starzenie 1730-1936 (localhost)",
    },
    localPreview: {
      loadExampleModel: "Modele",
      noExampleModel: "Wybierz model",
      currentScene: "Scena: {name}",
    },
    embedPanel: {
      title: "Opcje osadzania",
      closeAria: "Zamknij opcje osadzania",
      modelUrl: "URL modelu",
      modelUrlPlaceholder: "/examples/box.glb",
      entityId: "ID encji",
      theme: "Motyw",
      themeDark: "Ciemny",
      themeLight: "Jasny",
      autoRotateSpeed: "Prędkość auto-obrotu",
      cameraPosition: "Pozycja",
      cameraTarget: "Cel",
      cameraVectorPlaceholder: "x,y,z",
      fov: "FOV",
      autoRotate: "Auto-obrót",
      disableInteraction: "Wyłącz interakcję",
      hideActionMenu: "Ukryj menu akcji",
      hideMetadata: "Ukryj metadane",
      presentationMode: "Tryb prezentacji",
      useCurrentCamera: "Bieżąca kamera",
      useCurrentCameraHint: "Kamera viewera za tym oknem",
      resetFromViewer: "Przywróć",
      resetFromViewerHint: "Wszystkie opcje tak, jak ma je viewer",
      copyUrl: "Kopiuj URL",
      copyIframe: "Kopiuj iframe",
      sectionModel: "Model",
      sectionLook: "Wygląd",
      sectionCamera: "Kamera",
      sectionBehaviour: "Zachowanie",
      language: "Język",
      languageAuto: "Domyślny viewera",
      aspect: "Proporcje",
      vectorHint: "Podaj wszystkie trzy liczby albo żadnej",
      fovHint: "FOV: liczba od 1 do 179",
      reload: "Odśwież podgląd",
      openTab: "Otwórz w nowej karcie",
      noSource: "Potrzebny jest URL modelu albo ID encji: model otwarty z tego urządzenia nie jest w sieci.",
      embedUrl: "URL osadzenia",
      iframeCode: "Kod iframe",
      preview: "Podgląd",
      previewTitle: "Podgląd osadzenia",
    },
    uploadPanel: {
      username: "Nazwa użytkownika",
      password: "Hasło",
      login: "Zaloguj się",
      logout: "Wyloguj się",
      register: "Zarejestruj się",
      showPassword: "Pokaż hasło",
      hidePassword: "Ukryj hasło",
      limitsUploads: "Przesłane",
      limitsHour: "{used}/{limit} w tej godzinie",
      limitsDay: "{used}/{limit} dzisiaj",
      limitsStorage: "Miejsce: {used}/{limit} MB",
      limitsModels: "Modele: {used}/{limit}",
      limitRateHour: "Osiągnięto limit przesyłania ({limit} na godzinę). Spróbuj ponownie za {minutes} min.",
      limitRateDay: "Osiągnięto dzienny limit przesyłania ({limit} na dobę). Spróbuj ponownie za {minutes} min.",
      limitConcurrent: "Masz już {limit} model(e) w trakcie konwersji. Poczekaj, aż się zakończą.",
      limitStorage: "Osiągnięto limit miejsca ({limit} MB). Usuń model, aby zwolnić miejsce.",
      limitModels: "Osiągnięto limit modeli ({limit}). Usuń model, aby przesłać nowy.",
      title: "Prześlij i skonwertuj model",
      closeAria: "Zamknij panel przesyłania",
      fileLabel: "Plik modelu 3D",
      urlLabel: "…lub link do pliku",
      urlPlaceholder: "https://example.org/model.glb",
      urlInvalid: "Wpisz pełny link zaczynający się od https:// lub http://.",
      urlNoFile: "Link musi prowadzić do pliku modelu, np. …/model.glb.",
      chooseFileOrUrl: "Wybierz plik albo wklej link do niego.",
      severalFiles: "Wybierz jeden model albo pliki GLB/glTF z teksturami, które wskazują.",
      resourcesMissing: "{model} wskazuje pliki, których nie wybrano ({count}): {names}. Wybierz je razem z modelem albo prześlij ZIP z jednym i drugim.",
      downloading: "Pobieranie pliku...",
      urlFetchError: "Nie udało się zaimportować linku: {reason}",
      urlUnsupported: "To repozytorium nie obsługuje importu z linków.",
      formatsHint: "Obsługiwane formaty: abc, dae, fbx, obj, ply, stl, wrl, x3d, ifc, blend, gml, glb, usd/usda/usdc/usdz, step/stp, iges/igs, 3mf, skp (SketchUp), gltf, 3ds, pcd, xyz, amf, kmz, vox, lwo, chmury punktów las/laz/e57, Gaussian splats spz/splat/ksplat/sog/rad,, stosy obrazów (Leica .lif, TIFF / OME-TIFF / Zeiss LSM lub .zip z przekrojami TIFF / PNG / JPEG / BMP, NRRD, NIfTI .nii/.nii.gz lub .hdr + .img (także Analyze 7.5) w .zip, MetaImage .mha/.mhd, MRC .mrc/.rec, Volume Graphics .vgi lub Nikon .xtekct z plikiem .vol w .zip, DICOM .dcm lub .zip z serią, Zeiss .czi, Imaris .ims) lub archiwum .zip zawierające jeden z nich. STEP/IGES, 3MF, SketchUp i USD są konwertowane do GLB; grupa gltf … lwo jest wgrywana bez zmian i bez miniatur; chmury punktów (i .ply bez ścian) są zamieniane na strumieniowane 3D Tiles, poza .ply z Gaussian splats, który jest pokazywany tak, jak został wgrany.",
      submit: "Prześlij i skonwertuj",
      uploading: "Przesyłanie...",
      private: "Prywatny",
      privateHint: "Na liście modeli zobaczysz go tylko Ty i administratorzy; kto ma link, nadal może go otworzyć.",
      tooLargeWorker: "Serwer odrzucił plik: {reason}",
      tooLargeCloudflare: "Plik jest większy, niż przepuszcza Cloudflare (100 MB w planach Free i Pro), więc nie dotarł do serwera.",
      tooLargeProxy: "Proxy przed serwerem odrzuciło plik jako za duży (nginx client_max_body_size).",
      unsupportedFormat: "Nieobsługiwany format pliku: .{ext}",
      webglUnavailable: "WebGL jest niedostępny w Twojej przeglądarce. Włącz akcelerację sprzętową lub zaktualizuj sterowniki karty graficznej.",
      uploadError: "Przesyłanie lub konwersja nie powiodła się. Spróbuj ponownie.",
    },
    loginPanel: {
      turnstileError: "Weryfikacja nie zadziałała. Odśwież stronę albo spróbuj za chwilę.",
      turnstileUnavailable: "Nie udało się wczytać weryfikacji. Sprawdź połączenie i spróbuj ponownie.",
      turnstilePending: "Najpierw potwierdź, że nie jesteś robotem.",
      changePassword: "Zmień hasło",
      changePasswordTitle: "Zmiana hasła",
      changePasswordConfirm: "Zmień hasło",
      changePasswordNote: "Tutaj pozostaniesz zalogowany; na innych urządzeniach nastąpi wylogowanie.",
      currentPassword: "Obecne hasło",
      newPassword: "Nowe hasło",
      repeatPassword: "Powtórz nowe hasło",
      newPasswordMissing: "Wpisz nowe hasło.",
      passwordsDiffer: "Nowe hasła nie są takie same.",
      forgotPassword: "Nie pamiętasz hasła?",
      forgotTitle: "Resetowanie hasła",
      forgotIntro: "Podaj nazwę użytkownika lub adres e-mail. Wyślemy link do ustawienia nowego hasła na adres przypisany do konta.",
      forgotIdentifier: "Nazwa użytkownika lub e-mail",
      forgotIdentifierMissing: "Podaj nazwę użytkownika lub adres e-mail.",
      forgotConfirm: "Wyślij link",
      forgotSent: "Jeśli konto istnieje, link został wysłany na jego adres e-mail. Jest ważny przez godzinę.",
      resetTitle: "Ustaw nowe hasło",
      resetConfirm: "Zapisz hasło",
      resetDone: "Hasło zmienione. Zaloguj się jako {user} nowym hasłem.",
      acceptTerms: "Akceptuję {terms} i {privacy}. Niedozwolone treści i obraźliwi użytkownicy nie są tolerowani.",
      acceptTermsRequired: "Aby się zarejestrować, zaakceptuj Warunki korzystania.",
      deleteTitle: "Usuń konto",
      deleteIntro: "Konto {user} w tym repozytorium zostanie trwale usunięte, od razu. Tego nie można cofnąć. Usuwane są:",
      deleteWhatAccount: "nazwa użytkownika, adres e-mail i hasło",
      deleteWhatModels: "wszystkie przesłane modele wraz z plikami po konwersji i miniaturami",
      deleteWhatPlan: "plan aplikacji powiązany z kontem",
      deleteSubscriptionNote: "Usunięcie konta nie anuluje subskrypcji: należy ona do Twojego Apple ID lub konta Google. Jeśli ją masz, najpierw anuluj ją w ustawieniach subskrypcji sklepu. Zakupy można później przywrócić na tym urządzeniu.",
      deletePassword: "Wpisz hasło, aby potwierdzić",
      deletePasswordMissing: "Wpisz hasło.",
      deleteConfirm: "Usuń konto",
      title: "Konto",
      closeAria: "Zamknij panel konta",
      notRequired: "Konta nie są włączone na tym serwerze.",
      openSignedIn: "Zalogowano jako {user}",
      planTitle: "Plan kupiony w aplikacji",
    },
    modelsPanel: {
      reportAria: "Zgłoś {name} lub zablokuj autora",
      reportTitle: "Zgłoś lub zablokuj",
      reportIntro: "Zgłoś „{name}” moderatorom tego repozytorium. Sprawdzają zgłoszenia w ciągu 24 godzin i usuwają treści naruszające warunki korzystania.",
      reportReason: "Powód",
      reportReason_offensive: "Obraźliwe lub nieodpowiednie",
      reportReason_sexual: "Treści seksualne",
      reportReason_violence: "Przemoc lub niebezpieczne treści",
      reportReason_hate: "Mowa nienawiści lub nękanie",
      reportReason_copyright: "Naruszenie praw autorskich",
      reportReason_spam: "Spam lub wprowadzanie w błąd",
      reportReason_other: "Coś innego",
      reportDetails: "Szczegóły (opcjonalnie)",
      reportBlock: "Zablokuj też {user}: ukryj wszystkie jego modele na tym urządzeniu",
      reportSend: "Zgłoś",
      reportError: "Nie udało się wysłać zgłoszenia. Spróbuj później.",
      block: "Zablokuj",
      blockConfirm: "Zablokować {user}? Jego modele zostaną ukryte na tym urządzeniu. Odblokujesz go pod listą.",
      blockedUsers: "Zablokowani użytkownicy: {count} (ukryte modele: {models}) - zarządzaj",
      blockedTitle: "Zablokowani użytkownicy",
      blockedIntro: "Modele tych użytkowników są ukryte na tym urządzeniu. Odblokuj użytkownika, aby znów widzieć jego modele.",
      blockedNone: "Brak zablokowanych użytkowników.",
      blockedDone: "Gotowe",
      unblock: "Odblokuj",
      underReview: "Zgłoszony - ukryty przed innymi do czasu sprawdzenia",
      oneFormat: "Kontener The One (.one4d): model ze sceną w jednym pliku",
      title: "ExHUB",
      closeAria: "Zamknij panel modeli",
      empty: "Brak wcześniej wygenerowanych modeli.",
      loadError: "Nie udało się wczytać listy poprzednich modeli.",
      deleteAria: "Usuń {name}",
      makePrivate: "Ustaw {name} jako prywatny - na liście zobaczysz go tylko Ty i administratorzy",
      makePublic: "{name} jest prywatny - pokaż go wszystkim",
      deleteConfirm: 'Usunąć "{name}"? Spowoduje to trwałe usunięcie przekonwertowanego modelu i jego renderów.',
      deleteAction: "Usuń",
      deleteCancel: "Anuluj",
      repositoryLabel: "Adres repozytorium",
      repositorySave: "Połącz",
      exhub: "ExHUB",
      repositoryChoose: "Repozytorium",
      repositoryAdd: "Dodaj repozytorium po adresie",
      repositoryRemove: "Usuń to repozytorium",
      noRepository: "Podaj adres repozytorium, aby przeglądać jego modele.",
      saveOffline: "Zachowaj {name} na tym urządzeniu",
      savedOffline: "{name} jest na tym urządzeniu",
      offline: "Brak połączenia z internetem. Modele na urządzeniu działają dalej.",
      unreachable: "Repozytorium nie odpowiada. Modele na urządzeniu działają dalej.",
    },
    modelMetadata: {
      title: "Opisz model",
      oneCoarse: "Dodaj lekki pierwszy poziom (otwiera się w kilka sekund, pełny model dociąga się w tle)",
      oneCoarseHint: "Tworzony tutaj, z geometrii i tekstur modelu: przy dużym modelu chwilę to trwa.",
      editTitle: "Edytuj metadane modelu",
      intro: "Pola oznaczone * są wymagane. Typ, miejsce, data i jednostka pomagają też dobrać skalę i oświetlenie modelu.",
      choose: "Wybierz...",
      notSpecified: "Nie określono",
      unitUnknown: "Nie wiem",
      unitHint: "Ile mierzy jedna jednostka pliku - do ustalenia skali.",
      datePlaceholder: "np. 1890, XV w., 2024-05-12",
      copyrightPlaceholder: "np. © 2024 Muzeum ...",
      locationPlaceholder: "np. Kraków, Wawel",
      required: "Podaj nazwę i wybierz typ.",
      cancel: "Anuluj",
      save: "Zapisz",
      upload: "Wyślij i konwertuj",
      edit: "Edytuj metadane",
      add: "Dodaj metadane",
      editAria: "Edytuj metadane: {name}",
      saveError: "Nie udało się zapisać metadanych: {reason}",
      unsupported: "to repozytorium nie przechowuje metadanych",
      fields: {
        name: "Nazwa",
        type: "Typ",
        author: "Autor",
        copyright: "Prawa autorskie",
        license: "Licencja",
        date: "Data",
        location: "Miejsce",
        unit: "Jednostka modelu",
        description: "Opis",
      },
      types: {
        building: "Budynek / architektura",
        interior: "Wnętrze",
        urban: "Miasto / osada",
        site: "Stanowisko / krajobraz",
        object: "Obiekt / artefakt",
        sculpture: "Rzeźba / detal architektoniczny",
        other: "Inne",
      },
      licenses: {
        "public-domain": "Domena publiczna",
        "all-rights-reserved": "Wszelkie prawa zastrzeżone",
      },
      units: { m: "metry", cm: "centymetry", mm: "milimetry", in: "cale", ft: "stopy", "µm": "mikrometry" },
    },
    modelsMeta: {
      uploadedBy: "Wrzucone przez",
      private: "Prywatny: na tej liście widzi go tylko właściciel i administratorzy",
      uploaded: "Wrzucone",
      saved: "Zapisane",
      size: "Rozmiar",
    },
    libraryPanel: {
      title: "Modele na tym urządzeniu",
      closeAria: "Zamknij",
      browse: "Przeglądaj pliki…",
      empty: "Brak modeli na tym urządzeniu.",
      fromRepository: "Z repozytorium",
      fromDevice: "Z tego urządzenia",
      deleteAria: "Usuń {name} z tego urządzenia",
      deleteConfirm: 'Usunąć "{name}" z tego urządzenia?',
      deleteAction: "Usuń",
    },
    modelsSource: {
      aria: "Skąd pochodzą modele",
      local: "Na urządzeniu",
      remote: "ExHUB",
      examples: "Sceny 4D",
    },
    examplesPanel: {
      title: "Sceny 4D",
      closeAria: "Zamknij",
      aim3d: "Manifesty AIM3D",
      iiif: "Manifesty IIIF",
      bundled: "W aplikacji, działa offline",
      online: "Wymaga połączenia z internetem",
      thumbnails: "Miniatury zapisane w manifeście: {count}",
      refresh: "Odśwież",
      search: "Szukaj scen",
      searchPlaceholder: "Szukaj scen...",
      filterAria: "Pokaż tylko sceny z",
      clearFilter: "Wyczyść",
      noMatch: "Żadna scena nie pasuje.",
    },
    ai: {
      disclaimer: "Wygenerowane przez AI - sprawdź, zanim na tym polegasz.",
      thinking: "Asystent AI analizuje...",
      offline: "Nie udało się połączyć z asystentem AI.",
      failed: "Asystent AI nie mógł odpowiedzieć.",
      timeout: "Odpowiedź AI trwała zbyt długo. Spróbuj ponownie lub zadaj węższe pytanie.",
      unavailable: "Asystent AI jest chwilowo niedostępny.",
      rateLimited: "Osiągnięto limit zapytań AI. Spróbuj później.",
      locked: "Dostępne w planie Business",
      validation: {
        explain: "Wyjaśnij prostym językiem (AI)",
        explainHint: "Wysyła do asystenta AI raport ze sprawdzenia modelu (nie sam model).",
        title: "Wyjaśnienie AI",
        fix: "Co zrobić: ",
      },
      ifc: {
        toggle: "Zapytaj model budynku (AI)",
        title: "Zapytaj model",
        placeholder: "np. ściany nośne na 2. piętrze",
        ask: "Zapytaj",
        hint: "Do asystenta AI trafia pytanie i podsumowanie nazw właściwości (nie model). AI buduje filtr, a viewer stosuje go do prawdziwych danych.",
        examples: "Przykłady",
        example1: "Wszystkie okna",
        example2: "Ściany nośne",
        example3: "Łączna powierzchnia stropów",
        found: "Znaleziono elementów: {count}",
        noneFound: "Żaden element nie pasuje.",
        notUnderstood: "Na to pytanie nie da się odpowiedzieć z właściwości modelu.",
        aggregate: {
          count: "Liczba: {value}",
          sum: "Suma {property}: {value}",
          average: "Średnia {property}: {value}",
          min: "Minimum {property}: {value}",
          max: "Maksimum {property}: {value}",
        },
        missingValues: "Pasujące elementy bez {property}: {count}.",
        filter: "Filtr",
        show: "Podświetl",
        isolate: "Pokaż tylko te",
        hide: "Ukryj te",
        reset: "Pokaż wszystko",
        list: "Elementy",
        close: "Zamknij",
        noData: "Ten model nie ma właściwości IFC.",
        selection: "Dotyczy: {element}",
        clearSelection: "Pytaj o cały model",
        selectionExample1: "Elementy takie jak ten",
        selectionExample2: "Elementy tego typu na tej kondygnacji",
        selectionExample3: "Ile jest elementów tego typu?",
      },
      variants: {
        describe: "Porównaj i sprawdź paradane (AI)",
        describeHint: "Wysyła do asystenta AI opisy wariantów, źródła, poziomy pewności i pomiary (nie model).",
        title: "Porównanie wariantów (AI)",
        differences: "Różnice",
        paradata: "Ocena paradanych",
        status: { ok: "Udokumentowany", incomplete: "Niekompletny", inconsistent: "Niespójny" },
        suggestions: "Sugestie: ",
      },
    },
    manifestPreview: {
      title: "Podgląd manifestu",
      copy: "Kopiuj JSON",
      refresh: "Zbuduj ponownie z bieżącego stanu",
      noModel: "Otwórz model, aby zobaczyć jego manifest.",
    },
    validationReport: {
      title: "Raport walidacji",
      download: "Pobierz raport (JSON)",
      refresh: "Sprawdź ponownie",
      close: "Zamknij",
      checking: "Sprawdzanie...",
      noModel: "Otwórz model, aby go sprawdzić.",
      passed: "{passed}/{total}",
      passedLabel: "zaliczone",
      ready: "Gotowy",
      mostlyReady: "Prawie gotowy",
      notReady: "Niegotowy",
      readyHint: "Wszystkie testy zaliczone: model i manifest są gotowe do publicznego udostępnienia.",
      mostlyReadyHint: "Model można opublikować. Najpierw przejrzyj pozostałe pozycje.",
      notReadyHint: "Części wartości nie da się użyć. Popraw niezaliczone pozycje przed publikacją.",
      pass: "Zaliczone",
      review: "Do przejrzenia",
      fail: "Błąd",
      notSet: "Brak",
      notChecked: "Niesprawdzone",
      notSetHint: "Manifest jeszcze tego nie ustawia.",
      noIssues: "Bez uwag.",
      moreIssues: "...i {count} więcej (pobierz raport)",
      modelCheck: "Kontrola pliku modelu (glTF-Validator)",
      modelCheckHint: "Czy plik modelu to poprawny glTF działający w każdej przeglądarce?",
      modelNotChecked: "Sprawdzane są tylko modele skonwertowane przez worker uploadu.",
      validatorMissing: "Na workerze nie ma zainstalowanego glTF-Validatora.",
      errorsCount: "błędy: {count}",
      warningsCount: "ostrzeżenia: {count}",
      details: "Szczegóły",
      file: "Plik",
      fileSize: "Rozmiar pliku",
      triangles: "Trójkąty",
      vertices: "Wierzchołki",
      materials: "Materiały",
      textures: "Największa tekstura",
      size: "Wymiary",
      generator: "Utworzono w",
      attributes: "Atrybuty manifestu",
      attributesValue: "sprawdzone: {count}; błędy: {errors}, ostrzeżenia: {warnings}, nieznane: {unknown}",
      features: {
        materials: "Materiały",
        measurements: "Pomiary",
        model: "Model 3D",
        metadata: "Metadane opisowe",
        rights: "Prawa i atrybucja",
        annotations: "Adnotacje",
        camera: "Widok kamery",
        lights: "Światła",
        "raking-light": "Światło boczne",
        clipping: "Przekroje",
        timeline: "Oś czasu 4D",
        variants: "Warianty rekonstrukcji",
        compare: "Porównanie",
        photos: "Zdjęcia historyczne",
        image: "Narzędzia obrazu",
        audio: "Widok i odtwarzanie dźwięku",
        sounds: "Dźwięki i narracja",
        data: "Żywe dane",
        location: "Położenie geograficzne",
        sun: "Analiza nasłonecznienia",
        weather: "Pogoda",
        certainty: "Poziom pewności",
        thumbnails: "Miniatury",
        transform: "Transformacja i cieniowanie",
        rendering: "Renderowanie i otoczenie",
        tour: "Wycieczka",
        settings: "Ustawienia viewera",
        manifest: "Struktura IIIF",
      },
      hints: {
        model: "Czy manifest wskazuje model z poprawnym adresem i formatem?",
        metadata: "Czy tytuł, opis i metadane są wypełnione we wszystkich językach?",
        rights: "Czy ustawiono licencję (rights) i atrybucję (requiredStatement)?",
        annotations: "Czy adnotacje mają treść i cel w tej scenie?",
        manifest: "Czy identyfikatory, typy i struktura IIIF są poprawne?",
      },
    },
    panelDock: {
      title: "Otwarte panele",
      fold: "dotknij, by schować",
      busy: "działa",
    },
    toolPanel: {
      move: "Przesuń panel (podwójne dotknięcie: przypnij z powrotem)",
      minimize: "Zminimalizuj panel",
      resizeSheet: "Przeciągnij, aby zmienić wysokość; dotknij: wyżej lub niżej",
      restore: "Rozwiń panel",
      close: "Zamknij panel",
      fold: "Zwiń panel (zostaje główne ustawienie)",
      unfold: "Rozwiń całe okno",
    },
    pageHeader: {
      toggle: "Modele, pliki i konto",
    },
    gallery: {
      label: "Widoki modelu",
      dialog: "Przeglądarka obrazów",
      open: "Otwórz widok {number}: {label}",
      openPlain: "Otwórz widok {number}",
      previous: "Poprzedni widok",
      next: "Następny widok",
      close: "Zamknij (Esc)",
      top: "Z góry",
      show: "Pokaż widoki",
      hide: "Ukryj widoki",
      view: "Widok {number}",
      zoomReset: "Przywróć powiększenie",
      hint: "Kółko lub dwa palce: powiększenie · dwuklik: szczegół · strzałki: kolejne widoki",
    },
    credits: {
      title: "Autorzy i źródła",
      close: "Zamknij",
      changelog: "Lista zmian",
    },
    introOverlay: {
      button: "Intro",
    },
    bugReport: {
      button: "Zgłoś błąd",
      title: "Zgłoś błąd",
      description: "Co poszło nie tak? Co działo się tuż przed tym?",
      email: "E-mail (opcjonalnie, jeśli możemy dopytać)",
      includeDiagnostics: "Dołącz dane techniczne (urządzenie, przeglądarka, model, ostatnie błędy)",
      privacy: "Zgłoszenie trafia wyłącznie do twórców przeglądarki.",
      send: "Wyślij zgłoszenie",
      cancel: "Anuluj",
      sent: "Dziękujemy - zgłoszenie zostało wysłane.",
      failed: "Nie udało się wysłać zgłoszenia. Spróbuj ponownie później.",
    },
    // Plan names (admin and account panels); an app build adds the rest.
    legal: {
      terms: "Warunki korzystania",
      privacy: "Polityka prywatności",
    },
    plans: {
      accountDelete: "Usuń konto i dane",
      accountDeleteInfo: "Co jest usuwane i inne sposoby",
      manageSubscription: "Zarządzaj subskrypcjami",
      free: "Free",
      pro: "Pro",
      business: "Business",
      enterprise: "Enterprise",
    },
    exadmin: {
      twoFactorRemember: "Zapamiętaj to urządzenie na {days} dni",
      twoFactorForget: "Zapomnij zapamiętane urządzenia",
      twoFactorForgetTitle: "To i inne zapamiętane urządzenia znów będą prosić o kod.",
      twoFactorForgetConfirm: "Zapomnieć wszystkie zapamiętane urządzenia? Każde z nich znów poprosi o kod z aplikacji uwierzytelniającej.",
      audit2faForgetDevices: "Zapomnienie zapamiętanych urządzeń",
      twoFactorCode: "Kod",
      twoFactorLocked: "Za dużo błędnych kodów. Spróbuj ponownie za kilka minut.",
      twoFactorWrong: "Ten kod jest nieprawidłowy. Sprawdź, czy czas w telefonie ustawia się automatycznie.",
      twoFactorSetupTitle: "Włącz weryfikację dwuetapową",
      twoFactorSetupIntro: "Panel administracyjny oprócz hasła prosi o kod z aplikacji uwierzytelniającej w telefonie (Google Authenticator, Microsoft Authenticator, Aegis, 1Password…).",
      twoFactorQr: "Kod QR dla aplikacji uwierzytelniającej",
      twoFactorScan: "1. Zeskanuj kod w aplikacji – albo, na tym telefonie, otwórz go w aplikacji lub wpisz klucz ręcznie.",
      twoFactorOpenApp: "Otwórz w aplikacji uwierzytelniającej",
      twoFactorCopy: "Kopiuj klucz",
      twoFactorCopied: "Skopiowano",
      twoFactorAccount: "Konto: {user} · oparty na czasie, 6 cyfr, co 30 sekund",
      twoFactorConfirm: "2. Wpisz kod pokazany w aplikacji",
      twoFactorTurnOn: "Włącz",
      twoFactorRecoveryTitle: "Zachowaj te kody zapasowe",
      twoFactorRecoveryIntro: "Każdy pozwala raz wejść bez telefonu. Przechowuj je w bezpiecznym miejscu, nie w telefonie – nie zostaną pokazane ponownie.",
      twoFactorCopyCodes: "Kopiuj kody",
      twoFactorSaved: "Mam je zapisane",
      twoFactorVerifyTitle: "Weryfikacja dwuetapowa",
      twoFactorVerifyIntro: "Wpisz kod z aplikacji uwierzytelniającej.",
      twoFactorVerify: "Dalej",
      twoFactorUseRecovery: "Użyj kodu zapasowego",
      twoFactorUseApp: "Użyj aplikacji uwierzytelniającej",
      twoFactorRecoveryPrompt: "Wpisz jeden z kodów zapasowych (zostało: {count}).",
      twoFactorLost: "Zgubiony telefon i kody? Inny administrator może ją wyłączyć (Użytkownicy) albo na serwerze: admin 2fa-reset <użytkownik>.",
      audit2faEnable: "Włączenie weryfikacji dwuetapowej",
      audit2faReset: "Reset weryfikacji dwuetapowej",
      historyCli: "wiersz poleceń",
      statsFailures: "Nieudane konwersje",
      statsFailuresSub: "{count} w tym okresie ({percent}% wrzuconych) · {unit}",
      statsOtherFormats: "Inne",
      statsFormats: "Modele według formatu",
      statsAllTime: "od początku",
      statsCsv: "Pobierz CSV",
      navHistory: "Historia",
      historyTitle: "Działania administratorów",
      historyMore: "Pokaż starsze",
      historyAction: "Działanie",
      historyAdmin: "Administrator",
      historyEmpty: "Nic jeszcze nie zapisano.",
      historyBy: "administrator: {admin}",
      auditApprove: "Zatwierdzenie konta",
      auditReject: "Odrzucenie konta",
      auditDisable: "Wyłączenie konta",
      auditPromote: "Nadanie praw administratora",
      auditDemote: "Odebranie praw administratora",
      auditDeleteUser: "Usunięcie konta",
      auditPlan: "Zmiana planu",
      auditLimits: "Zmiana limitów",
      auditEditModel: "Zmiana autora lub daty wrzucenia",
      auditDeleteModel: "Usunięcie modelu",
      auditVisibility: "Zmiana widoczności modelu",
      auditReport: "Decyzja w zgłoszeniu",
      auditReason: "powód: {reason}",
      auditUntil: "do {date}",
      statsTopStorage: "Najwięcej miejsca na dysku",
      statsDisk: "Dysk",
      statsDiskValues: "zajęte {used} z {total} ({percent}%) · wolne {free}",
      statsDiskWarning: "Zajęte ponad {percent}%: gdy dysk się zapełni, wrzucanie modeli przestanie działać. Usuń modele albo powiększ wolumin.",
      statsDiskFull: "Dysk zajęty w {percent}%",
      navModels: "Modele",
      modelsTitle: "Wrzucone modele",
      modelsStateReady: "Gotowy",
      modelsStateConverting: "W konwersji",
      modelsStateFailed: "Konwersja nieudana",
      modelsStateIncomplete: "Niedokończony",
      modelsSortNewest: "Najnowsze",
      modelsSortOldest: "Najstarsze",
      modelsSortLargest: "Największe na dysku",
      modelsSortName: "Nazwa",
      queueInit: "Start",
      queueQueued: "Czeka na wolne miejsce",
      queuePreparing: "Przygotowanie",
      queueProcessing: "Konwersja",
      queueRendering: "Renderowanie miniatur",
      queueTitle: "Teraz konwertowane ({count})",
      modelsSearch: "Szukaj po nazwie, pliku lub właścicielu",
      modelsAll: "Wszystkie",
      modelsOwner: "Właściciel",
      modelsFormat: "Format",
      modelsState: "Stan",
      modelsReported: "Zgłoszone",
      modelsVisibility: "Widoczność",
      modelsPublic: "Publiczny",
      modelsPrivate: "Prywatny",
      modelsSummary: "{count} z {all} modeli · {size} na dysku",
      modelsNoMatch: "Żaden model nie pasuje do tych filtrów.",
      modelsEmpty: "Nie wrzucono jeszcze żadnego modelu.",
      modelsMore: "Pokaż kolejne {count}",
      modelsUploadedSize: "wrzucono {size}",
      modelsStorage: "{size} na dysku",
      modelsReportsTag: "Zgłoszony ({count})",
      modelsUnderReview: "Ukryty do decyzji",
      modelsOpen: "Otwórz",
      modelsMakePublic: "Upublicznij",
      modelsMakePrivate: "Ustaw jako prywatny",
      statsActive7: "Aktywne w ostatnich 7 dniach",
      statsActive30: "Aktywne w ostatnich 30 dniach",
      navStats: "Statystyki",
      statsTitle: "Statystyki",
      statsRange: "Okres",
      statsRange30: "30 dni",
      statsRange90: "90 dni",
      statsRange365: "12 miesięcy",
      statsRangeAll: "Od początku",
      statsPerDay: "dziennie",
      statsPerWeek: "tygodniowo",
      statsPerMonth: "miesięcznie",
      statsPeriod: "Okres",
      statsUsers: "Konta",
      statsPending: "Czeka na zatwierdzenie",
      statsModels: "Modele",
      statsUploadedSize: "Wrzucono",
      statsStorage: "Na dysku",
      statsUsersTotal: "Liczba kont",
      statsSignups: "Nowe konta",
      statsUploads: "Wrzucone modele",
      statsUploadSizes: "Rozmiar wrzuconych modeli",
      statsByRole: "Rola",
      statsByPlan: "Plan",
      statsByStatus: "Status",
      statsRoleAdmin: "Administrator",
      statsRoleUser: "Użytkownik",
      statsStatusActive: "Aktywne",
      statsStatusPending: "Czeka na zatwierdzenie",
      statsStatusDisabled: "Wyłączone",
      statsPlanFree: "Free",
      statsPlanPro: "Pro",
      statsPlanBusiness: "Business",
      statsPlanEnterprise: "Enterprise",
      statsShowTable: "Tabela",
      navReports: "Zgłoszenia",
      navExamples: "Miniatury przykładów",
      examplesTitle: "Miniatury przykładowych modeli",
      examplesHint: "Otwórz przykład w viewerze, ustaw widok, a potem użyj \"Wygeneruj miniatury\" na pasku edytora. Renderingi są zapisywane na serwerze i pokazywane w galerii przed tymi dołączonymi do viewera.",
      reload: "Odśwież",
      examplesEmpty: "Brak przykładowych modeli.",
      examplesSummary: "Miniatury ładują się dla {loading} z {total} zestawów; {broken} nie ładuje się.",
      examplesChecking: "Sprawdzanie...",
      examplesOpen: "Otwórz w viewerze, aby wyrenderować",
      examplesRemove: "Usuń renderingi z viewera",
      examplesStored: "Wyrenderowane w viewerze: ładuje się {loaded} z {total} widoków.",
      examplesBundled: "Renderingi dołączone do viewera: ładuje się {loaded} z {total} widoków.",
      examplesMissing: "Brak miniatur - galeria pokazuje obrazy zastępcze.",
      examplesRemoveConfirm: "Usunąć miniatury wyrenderowane w viewerze? Wrócą te dołączone do viewera.",
      title: "Administracja",
      navUsers: "Użytkownicy",
      backToViewer: "Wróć do viewera",
      language: "Język",
      loading: "Wczytywanie...",
      loginTitle: "Zaloguj się jako administrator",
      notAdmin: "{user} nie jest administratorem.",
      accountsOff: "Konta nie są włączone na tym serwerze, więc nie ma tu nic do administrowania.",
      unreachable: "Serwer nie odpowiada.",
    },
    adminPanel: {
      twoFactorOn: "weryfikacja dwuetapowa włączona",
      twoFactorOff: "bez weryfikacji dwuetapowej",
      twoFactorReset: "Resetuj weryfikację dwuetapową",
      twoFactorResetConfirm: "Wyłączyć weryfikację dwuetapową konta {user}? Przy następnej wizycie w panelu skonfiguruje aplikację uwierzytelniającą od nowa.",
      detailsShow: "Szczegóły",
      detailsHide: "Zwiń",
      sortLastSeen: "Ostatnia aktywność",
      lastSeen: "aktywne {when}",
      neverSeen: "jeszcze nieaktywne",
      reject: "Odrzuć",
      selectUser: "Zaznacz {user}",
      selectAll: "Zaznacz wszystkie",
      approveSelected: "Zatwierdź zaznaczone ({count})",
      rejectSelected: "Odrzuć zaznaczone ({count})",
      rejectConfirm: "Odrzucić konto {user}? Zostanie usunięte, a właściciel dostanie e-mail.",
      rejectConfirmMany: "Odrzucić konta ({count})? Zostaną usunięte, a każdy właściciel dostanie e-mail.",
      rejectReason: "Powód (trafi do e-maila, opcjonalnie)",
      rejectReasonPlaceholder: "np. Nie udało się potwierdzić Twojej tożsamości.",
      searchPlaceholder: "Szukaj po nazwie lub e-mailu",
      searchEmpty: "Żadne konto w tej zakładce nie pasuje do wyszukiwania.",
      reportsOpenCount: "Zgłoszenia czekające na decyzję: {count}",
      createdOn: "zarejestrowane {date}",
      tabsLabel: "Konta według statusu",
      tabActive: "Aktywne",
      tabPending: "Oczekujące",
      tabDisabled: "Wyłączone",
      tabPendingAlert: "Konta czekające na zatwierdzenie: {count}",
      tabEmpty: "Brak kont.",
      reportsTitle: "Zgłoszone modele",
      reportsHint: "Reaguj na zgłoszenia w ciągu 24 godzin. Model zgłoszony przez {count} osoby jest ukryty przed innymi do Twojej decyzji.",
      reportsHintNoHide: "Reaguj na zgłoszenia w ciągu 24 godzin.",
      reportsEmpty: "Brak zgłoszeń.",
      reportsShowResolved: "Pokaż rozpatrzone zgłoszenia",
      reportReason: "Powód: {reason}",
      reportBy: "Zgłosił(a) {user}",
      reportAnonymous: "Zgłoszone bez konta",
      reportOwner: "Przesłał(a) {user}",
      reportOpenModel: "Otwórz model",
      reportModelGone: "Model już nie istnieje.",
      reportDismiss: "Odrzuć",
      reportRemoveModel: "Usuń model",
      reportDisableUser: "Zablokuj autora",
      reportResolved: "Rozpatrzone ({action}) przez {admin}",
      reportRemoveConfirm: "Usunąć ten model na stałe? Pliki, model po konwersji i rendery zostaną usunięte.",
      reportDisableConfirm: "Wyłączyć konto {user}? Nie będzie można się na nie zalogować ani przesyłać modeli.",
      lastUpload: "ostatni upload {date}",
      sortBy: "Sortuj wg",
      sortPlan: "Plan",
      sortName: "Nazwa",
      sortModels: "Przesłane modele",
      sortStorage: "Zajęte miejsce",
      sortLastUpload: "Ostatni upload",
      sortAscending: "Rosnąco",
      sortDescending: "Malejąco",
      limitsUsage: "Przesłane {hour} w tej godzinie, {day} dzisiaj · Miejsce {storage} MB · Modele {models}",
      planRenews: "odnowienie/koniec {date}",
      planChecked: "sprawdzono {date}",
      limitsShow: "Edytuj limity",
      limitsHide: "Ukryj limity",
      limitsAdmin: "Administratorzy nie mają limitów.",
      limitsBusiness: "Plan Business lub Enterprise: domyślne są tu limity Business.",
      planCurrent: "Plan: {plan}",
      planPurchase: "kupiony w aplikacji: {plan}",
      planGrant: "nadany: {plan}",
      planGrantUntil: "nadany: {plan} do {date}",
      planShow: "Zmień plan",
      planHide: "Ukryj plan",
      planGrantLabel: "Nadany plan",
      planNone: "Brak (tylko kupiony)",
      planUntil: "Do (puste = bez końca)",
      planHint: "Obowiązuje wyższy z planów: nadany lub kupiony – w aplikacji i w limitach przesyłania.",
      planSave: "Zapisz plan",
      planSourceAdmin: "nadany przez administratora",
      limitsDefault: "domyślnie: {value}",
      limitsHint: "Puste = domyślnie, 0 = bez limitu.",
      limitsSave: "Zapisz limity",
      limitsReset: "Przywróć domyślne",
      limitUploadsPerHour: "Przesłań na godzinę",
      limitUploadsPerDay: "Przesłań na dobę",
      limitStorageMb: "Miejsce (MB)",
      limitMaxModels: "Maks. liczba modeli",
      limitConcurrentJobs: "Równoległe konwersje",
      title: "Zarządzaj użytkownikami",
      closeAria: "Zamknij panel zarządzania użytkownikami",
      empty: "Brak zarejestrowanych użytkowników.",
      loadError: "Nie udało się wczytać listy użytkowników.",
      approve: "Zatwierdź",
      disable: "Zablokuj",
      promote: "Nadaj admina",
      demote: "Odbierz admina",
      delete: "Usuń",
      cannotDeleteSelf: "Nie możesz usunąć własnego konta.",
      deleteConfirm: 'Usunąć użytkownika "{user}"? Spowoduje to trwałe usunięcie jego konta.',
      deleteAction: "Usuń",
      deleteCancel: "Anuluj",
      modelsCount: "{count} modeli",
      modelsShow: "Pokaż modele",
      modelsHide: "Ukryj modele",
      modelsEmpty: "Brak przesłanych modeli.",
      modelsLoadError: "Nie udało się wczytać modeli użytkownika.",
      modelDeleteAria: "Usuń {name}",
      modelEditAria: "Edytuj dane przesłania modelu {name}",
      modelOwner: "Przesłane przez",
      modelUploadedAt: "Data przesłania",
      modelNoOwner: "Brak właściciela",
      modelSave: "Zapisz",
      unownedTitle: "Modele bez właściciela",
      modelDeleteConfirm: 'Usunąć "{name}"? Spowoduje to trwałe usunięcie przekonwertowanego modelu i jego renderów.',
    },
    eventLog: {
      title: "Dziennik zdarzeń",
      copy: "Kopiuj",
      clear: "Wyczyść",
      copied: "Skopiowano dziennik.",
      empty: "Na razie nic nie zapisano.",
    },
    loadingLog: {
      fullQuality: "Podgląd · ładowanie pełnej jakości...",
      fullQualityProgress: "Podgląd · ładowanie pełnej jakości {percent}%",
      pointCloudPreview: "Podgląd · budowanie pełnej chmury punktów...",
      loadingModel: "Ładowanie modelu 3D...",
      modelLoaded: "Model został załadowany.",
      loadTime: "Załadowano w {seconds} s",
      loadingAssets: "Ładowanie zasobów...",
      parsingScene: "Analizowanie sceny...",
      loadingTextures: "Ładowanie tekstur...",
      preparingGeometry: "Przygotowywanie geometrii...",
      settingUpLighting: "Konfigurowanie oświetlenia...",
      settingUpMaterials: "Konfigurowanie materiałów...",
      buildingBvh: "Budowanie BVH...",
      compilingShaders: "Kompilowanie shaderów...",
      initializingRenderer: "Inicjalizowanie renderera...",
      uploadingBuffers: "Przesyłanie buforów...",
      fetchingMetadata: "Pobieranie metadanych...",
    },
    processingHeader: "Postęp przetwarzania",
    processingSteps: {
      uploadingFile: "Przesyłanie pliku",
      downloadingFile: "Pobieranie pliku",
      uploadedBytes: "{percent}% · {loaded} / {total} MB",
      preparingModel: "Przygotowywanie modelu",
      convertingToTransmissionFormat: "Konwersja do formatu docelowego",
      renderingThumbnails: "Renderowanie miniaturek",
      savingEntity: "Zapisywanie encji",
      finalizing3dModel: "Finalizowanie modelu 3D",
      initializingViewer: "Inicjalizowanie viewera",
    },
    state: {
      enabled: "włączony",
      disabled: "wyłączony"
    },
    manifestUpdate: {
      title: "Potrzebna nowsza przeglądarka",
      body: "Ten manifest powstał dla nowszej wersji przeglądarki (format manifestu {version}; ta przeglądarka czyta do {supported}). Zaktualizuj przeglądarkę, żeby go otworzyć.",
      hintNewer: "Dla nowszej przeglądarki (format {version}, ta czyta {supported}): zaktualizuj, żeby zobaczyć całość",
      hintIncompatible: "Dla nowszej przeglądarki (format {version}, ta czyta {supported}): zaktualizuj, żeby otworzyć",
      updateApp: "Zaktualizuj aplikację",
      reloadPage: "Wczytaj stronę ponownie",
      close: "Nie teraz",
    },
    oneLog: {
      title: "The One - log na żywo",
      showLog: "Co się dzieje w tle",
      minimize: "Zwiń",
      close: "Zamknij",
      files: "GLB itd.",
      noteMeasuring: "Czas zwykłych plików jest szacowany z prędkości tego połączenia, zmierzonej na odczytach samego .one4d.",
      usableAt: "gotowe {time}",
      loading: "{bytes}…",
      estimate: "≈ {time} na {bytes}",
      won: "o {time} wcześniej w rękach",
      lessWaiting: "{percent}% krócej czekania",
      noteEstimate: "zwykłe pliki szacowane przy zmierzonej tu prędkości, {speed}, plus ich parsowanie zmierzone na tym pliku",
      filesSplit: "{download} pobierania + {parse} parsowania",
      filesDownload: "Samo pobieranie: parsowanie mierzone, gdy wczyta się poziom ich rozmiaru",
      parsed: "Sparsowano {bytes} do sceny w {time}",
      noteFast: "Przy {speed} całe pliki przyszłyby równie szybko; .one4d zyskuje na wolniejszych łączach i z lekkim pierwszym poziomem.",
      readWhole: "Odczyt całego pliku: {bytes} (serwer nie obsługuje zapytań Range)",
      readRange: "Zakres {from}-{to}: {bytes} w {time}",
      readStream: "Strumień do bajtu {to}: o {bytes} więcej w {time}",
      shown: "Model na ekranie i gotowy do pracy po {time}",
      levelsDone: "Wszystkie części na poziomie, jakiego wymaga widok, po {time}",
    },
    sandboxFormats: {
      openFile: "Wczytaj z dysku",
      local: "Plik zostaje na Twoim urządzeniu — nic nie trafia na serwer.",
      title: "Obsługiwane formaty",
      hint: "Kliknij grupę, by zobaczyć szczegóły.",
      here: "Tutaj, w przeglądarce",
      server: "Po przesłaniu na serwer",
      serverOnly: "Tylko po przesłaniu na serwer",
      language: "Język",
      toLight: "Przełącz na jasny motyw",
      toDark: "Przełącz na ciemny motyw",
      searchLabel: "Wyszukaj format",
      searchPlaceholder: "Czy mój format jest obsługiwany? np. e57 albo model.las",
      resultBrowser: "{ext} jest obsługiwany ({group}) i otworzy się tutaj.",
      resultServer: "{ext} otworzy się dopiero po przesłaniu na serwer, który go skonwertuje.",
      resultNone: "{ext} nie jest obsługiwany.",
      groups: {
        gltf: { name: "glTF", browser: "Natywny format viewera: otwierany bez konwersji, z materiałami i animacjami.", server: "Walidacja i kompresja (Meshopt, KTX2); od 2 MB najpierw wczytuje się lżejszy podgląd; miniatury renderowane w Blenderze." },
        one: { name: "The One (szkic)", browser: "Jeden plik z poziomami szczegółowości, chmurami punktów, splatami, osią czasu, poziomem pewności i metadanymi modelu (docs/one-format.md); najpierw pokazują się najlżejsze poziomy.", server: "" },
        mesh: { name: "Siatki", browser: "Czytane przez three.js: siatka z materiałami, przekrojami, pomiarami i adnotacjami.", server: "Konwersja do GLB (Blender; 3MF przez trimesh), potem kompresja, podgląd i miniatury." },
        kept: { name: "Inne formaty 3D", browser: "Otwierane bezpośrednio przez three.js.", server: "Zapisywane bez konwersji i bez miniatur." },
        manifest: { name: "Manifesty", browser: "Manifest IIIF lub AIM3D otwiera swoją scenę z modelami, które wskazuje; inny JSON czytany jest jako geometria three.js.", server: "" },
        ifc: { name: "Budynki (BIM)", browser: "Czytane przez web-ifc; kliknięcie elementu pokazuje jego właściwości.", server: "IfcConvert → GLB; zestawy właściwości, ilości i drzewo przestrzenne zachowane jako metadane." },
        points: { name: "Chmury punktów", browser: "Dekodowane w Web Workerze w trakcie wczytywania, widoczne od pierwszych punktów; barwione wysokością, intensywnością lub klasą.", server: "Drzewo Potree 2 (albo 3D Tiles), strumieniowane; opcjonalnie najpierw klasyfikacja. Punkty E57 i PLY scalane do LAS." },
        splat: { name: "Splaty gaussowskie", browser: "Wyświetlane przez Spark; drzewo poziomów szczegółowości buduje się przy wczytywaniu.", server: "Bez konwersji; dodawane jest drzewo LoD (RAD) i wolumen do oświetlenia." },
        volume: { name: "Stosy obrazów", browser: "Czytane w Web Workerze, tylko widoczny stos; wolumen rysowany ray marchingiem. VGI i XTEKCT wymagają pliku .vol w ZIP.", server: "Każdy stos Z staje się 8-bitowym wolumenem czytanym zapytaniami o zakres; miniaturą jest projekcja maksymalnej intensywności." },
        dicom: { name: "Badania medyczne", browser: "Nieskompresowana seria (ZIP z przekrojami) otwiera się jako wolumen, TK w jednostkach Hounsfielda.", server: "pydicom czyta też serie skompresowane (JPEG, JPEG 2000); bez danych pacjenta w wyniku." },
        audio: { name: "Dźwięk", browser: "Odtwarzany z przebiegiem fali i spektrogramem.", server: "Zapisywany bez konwersji." },
        image: { name: "Obrazy", browser: "Obraz 2D do powiększania; kilka obrazów upuszczonych razem to zestaw do przeglądania, ZIP z przekrojami to stos.", server: "Zapisywane bez konwersji." },
        archive: { name: "Archiwa", browser: "Rozpakowywane w przeglądarce: model z teksturami, seria przekrojów albo wolumen z plikiem danych.", server: "Rozpakowywane na serwerze; model ze środka przechodzi tę samą drogę, co przesłany osobno." },
        other: { name: "Inne", browser: "Otwierane wprost przez viewer.", server: "" },
      },
    },
    toasts: {
      oneSigned: "Podpisane przez {signer} (klucz {key8}) - od tego czasu bez zmian.",
      oneSignedTrusted: "Podpisane przez {known} - klucz znany tej przeglądarce; od tego czasu bez zmian.",
      oneSignatureInvalid: "Podpis tego pliku się nie zgadza: zmieniono go po podpisaniu przez {signer}.",
      oneSignatureUnsupported: "Ten plik jest podpisany w sposób, którego ta przeglądarka nie umie sprawdzić.",
      oneSignatureChanged: "{path} nie jest taki, jak go podpisano: plik zmieniono po podpisaniu.",
      manifestCopied: "Manifest skopiowany do schowka.",
      manifestCopyFailed: "Nie udało się skopiować manifestu.",
      passwordChanged: "Hasło zostało zmienione.",
      accountDeleted: "Twoje konto i jego dane zostały usunięte.",
      modelReported: "Dziękujemy. Model został zgłoszony moderatorom.",
      userBlocked: "{user} jest zablokowany. Jego modele są ukryte na tym urządzeniu.",
      reportResolved: "Zgłoszenie rozpatrzone.",
      exampleThumbnailsRemoved: "Miniatury przykładu usunięte.",
      volumeSeriesError: "Nie udało się wczytać tego stosu obrazów.",
      imageLoadError: "Nie udało się pokazać tego obrazu.",
      webglOnlyModel: "Chmury punktów i splaty gaussowskie wymagają renderera WebGL: otwórz viewer bez ?renderer=webgpu.",
      webgpuDeviceLost: "Karta graficzna przestała rysować (utracono urządzenie WebGPU: problem ze sterownikiem lub pamięcią GPU). Odśwież stronę; z ?renderer=webgl viewer użyje WebGL.",
      webgpuFellBack: "WebGPU przestało działać przy starcie viewera (utracono urządzenie): viewer przeładował się z WebGL.",
      webgpuForWebGL: "WebGL jest tu niedostępny, więc viewer używa WebGPU: bez WebXR i części podglądów.",
      webglUnavailable: "WebGL jest niedostępny w Twojej przeglądarce. Włącz akcelerację sprzętową lub zaktualizuj sterowniki karty graficznej.",
      webglOnlyFeature: "{feature} wymaga renderera WebGL.",
      pointCloudThinned: "Duża chmura punktów: wyświetlono {loaded} z {total} punktów. Przekonwertuj ją przez workera, aby strumieniować pełną rozdzielczość.",
      pointCloudLoaded: "Załadowano chmurę punktów: {count} punktów.",
      pointCloudIncomplete: "Chmura punktów nie załadowała się w całości; wyświetlono punkty, które dotarły.",
      tiledAnnotationBlocked: "Adnotacje nie są dostępne dla modeli strumieniowanych (3D Tiles / Potree).",
      meshletAnnotationBlocked: "Adnotacje wymagają pełnego modelu: ten jest doczytywany fragmentami, jego trójkąty zmieniają się z kamerą. Otwórz go z ?one4d=0, aby dodać adnotacje.",
      meshletFaceTooFar: "Podejdź bliżej, aby wybrać ścianę: model jest tu rysowany zgrubnie.",
      pointAnnotationHint: "Kliknij punkt chmury, aby dodać do niego adnotację.",
      profileStart: "Kliknij na chmurze pierwszy koniec linii profilu.",
      profileSecond: "Teraz kliknij drugi koniec.",
      profileTooShort: "Oba końce leżą jeden nad drugim; kliknij dwa odległe punkty.",
      fullModelLoaded: "Załadowano model w pełnej jakości.",
      fullModelLoadError: "Nie udało się załadować modelu w pełnej jakości; wyświetlany jest podgląd.",
      previewAnnotationBlocked: "Adnotacje można dodać po załadowaniu modelu w pełnej jakości.",
      transformMove: "Przesuwanie: przeciągnij strzalki osi, aby przesunąć obiekt.",
      transformRotate: "Obracanie: przeciągnij pierscienie obrotu, aby obrócić obiekt. Przytrzymaj Shift, aby włączyć przyciąganie.",
      transformScale: "Skalowanie: przeciągnij uchwyty osi, aby zmienić rozmiar obiektu. Przytrzymaj Shift, aby włączyć przyciąganie.",
      transformLightMove: "Transformacja światła - Przesunięcie: przeciągnij strzalki osi, aby przesunąć światło kierunkowe.",
      transformLightTarget: "Transformacja światła - Cel: przeciągnij strzałki osi, aby przesunąć punkt celu światła.",
      distanceEnabled: "Pomiar odległości jest włączony.",
      distanceHint: "Wybierz punkt początkowy i końcowy, aby zmierzyć odległość.",
      noIiiifModelFallback: "Nie znaleziono modelu 3D w manifescie IIIF, ładuję model przykładowy.",
      facePickingEnabled: "Tryb wyboru ścian jest włączony",
      facePickingDisabled: "Tryb wyboru ścian jest wyłączony",
      distanceModeEnabled: "Tryb pomiaru odległości jest włączony",
      distanceModeDisabled: "Tryb pomiaru odległości jest wyłączony",
      settingsFound: "Znaleziono ustawienia {filename}_viewer.json",
      settingsNotFound: "Nie znaleziono ustawień {filename}_viewer.json",
      metadataFetchError: "Błąd pobierania metadanych: {error}",
      invalidJSON: "Nieprawidłowy JSON: {error}",
      missingJsonSettings: "Brak wymaganego pliku konfiguracyjnego: {url} (HTTP {status})\nViewer nie może się uruchomić bez \"viewer-settings.json\".\nProszę sprawdzić, czy plik został skopiowany podczas budowania/deploymentu.",

      presentationModeError: "Wystąpił błąd podczas konfiguracji trybu prezentacji.",
      objLoaded: "Model OBJ został załadowany.",
      mtlLoadError: "Wystąpił błąd podczas ładowania pliku MTL.",
      glbLoadError: "Wystąpił błąd podczas ładowania pliku GLB.",
      unsupportedExtension: "Rozszerzenie pliku nie jest jeszcze obsługiwane.",
      modelLoaded: "Model {filename} został załadowany.",
      upAxisNotForTiles: "Osi pionowej nie można zmienić dla modelu strumieniowanego (kafelkowego).",
      modelLoadedSimple: "Model został pomyślnie załadowany.",
      unsupportedFormat: "Nieobsługiwany format pliku.",
      presentationModeReady: "Tryb prezentacji jest gotowy.",
      presentationModeError: "Wystąpił błąd podczas konfiguracji trybu prezentacji.",
      sandboxDropModel: "Przeciągnij i upuść model 3D lub manifest w oknie viewer'a.",
      supportedFormats: "<strong>Obłsugiwane formaty</strong>:\n{formats}\ni <strong>archiwa</strong>: {archives}.",

      embedSourceMissing: "Ustaw URL modelu lub ID encji do osadzenia.",
      embedUrlCopied: "Skopiowano URL osadzenia.",
      embedUrlCopyError: "Nie udało się skopiować URL osadzenia.",
      embedIframeCopied: "Skopiowano iframe osadzenia.",
      embedIframeCopyError: "Nie udało się skopiować iframe.",
      embedCodeCopied: "Kod osadzenia został skopiowany do schowka.",
      embedCodeCopyError: "Nie udało się skopiować kodu osadzenia.",
      shareUrlCopied: "Skopiowano link udostępniania widoku.",
      shareUrlCopyError: "Nie udało się skopiować linku udostępniania widoku.",
      invalidManifest: "Nieprawidłowy manifest AIM3D.",
      manifestNewerVersion: "Ten manifest powstał dla nowszej przeglądarki (format manifestu {version}; ta czyta do {supported}): część nie jest pokazana. Zaktualizuj przeglądarkę, żeby zobaczyć całość.",
      manifestValidationFailed: "Walidacja manifestu AIM3D nie powiodła się.",

      uploadStarted: "Przesłano plik - konwertowanie modelu...",
      uploadReady: "Skonwertowany model jest gotowy.",
      pointCloudPreview: "Wyświetlono podgląd chmury punktów; wersja w pełnej rozdzielczości pojawi się po konwersji.",
      uploadError: "Przesyłanie lub konwersja modelu nie powiodła się.",
      uploadLoginRequired: "Aby przesłać plik, musisz się zalogować. Nie masz konta? Zarejestruj się przez ikonę konta.",
      uploadTooLargeLimit: "Plik przekracza limit przesyłania ({size} MB).",
      oneUploadPreparing: "Przygotowywanie pliku .one4d dla repozytorium…",
      variantAdded: "Dodano wariant „{name}”. Zapisz jako .one4d, żeby go zachować.",
      partAdded: "Dodano część „{name}” obok modelu. Zapisz jako .one4d, żeby ją zachować.",
      partAddError: "Nie udało się odczytać części: {reason}",
      partAddNoModel: "Najpierw otwórz model: część dodaje się do pokazanego modelu.",
      modelPartsOpened: "Otwarto modele ({count}) jako części jednego pliku .one4d.",
      variantAddError: "Nie udało się wczytać wariantu: {reason}",
      variantAddNoModel: "Najpierw otwórz model: wariant dodaje się do pokazanego modelu.",
      userUpdated: "Użytkownik zaktualizowany.",
      userDeleted: "Użytkownik usunięty.",
      modelDeleted: "Model został usunięty.",
      modelMadePrivate: "Model jest prywatny: na liście widzisz go tylko Ty i administratorzy.",
      modelMadePublic: "Model jest znowu widoczny na liście dla wszystkich.",
      modelVisibilityError: "Nie udało się zmienić widoczności modelu.",
      modelMetadataSaved: "Zapisano metadane modelu.",
      modelMetadataError: "Model jest wysyłany, ale nie udało się zapisać jego metadanych - dodaj je w szczegółach modelu.",
      exampleManifestError: "Nie udało się wczytać przykładowego manifestu.",
      exampleListRefreshFailed: "Nie udało się odświeżyć listy przykładów - pokazano ostatnio wczytaną.",
      modelUpdated: "Dane modelu zapisane.",
      previewSaved: "Miniatura główna zmieniona.",
      thumbnailsGenerating: "Generowanie miniatur… {done}/{total}",
      thumbnailsSaving: "Zapisywanie miniatur… {done}/{total}",
      thumbnailsGenerated: "Miniatury wygenerowane.",
      thumbnailsLocalSaved: "Miniatury pobrane i zachowane dla zapisu jako .one4d.",
      localResourcesMissing: "{model} wskazuje pliki, których nie podano ({count}): {names}. Otwórz je razem z modelem, cały folder albo ZIP z jednym i drugim.",
      thumbnailsNotOwner: "Miniatury tego modelu może zmienić tylko osoba, która go przesłała (lub administrator).",
      thumbnailsAdminOnly: "Miniatury manifestów i przykładowych modeli viewera może zmienić tylko administrator.",
      previewSaveError: "Nie udało się zapisać podglądu.",
      previewNotUploaded: "Miniatury można zapisać tylko dla modeli przesłanych do repozytorium.",
      modelDeleteError: "Nie udało się usunąć modelu.",
      librarySaved: "Model zapisany na tym urządzeniu.",
      librarySaveError: "Nie udało się zapisać modelu na tym urządzeniu.",
      repositoryUrlInvalid: "To nie jest poprawny adres repozytorium.",
      repositoryUnreachable: "Repozytorium nie odpowiada - spróbuj później.",
      planLocked: "Dostępne w planie Business.",
      planPurchased: "Dziękujemy! Twój plan jest aktywny.",
      planPurchaseError: "Zakup się nie powiódł - spróbuj później.",
      planRestored: "Zakupy przywrócone.",
      planRestoreNone: "Brak zakupów do przywrócenia.",
      planLinked: "Zalogowano. Plan konta obowiązuje na tym urządzeniu.",
      planLinkError: "Nie udało się zalogować: {message}",

      annotationDataMissing: "Nie znaleziono danych adnotacji dla tego punktu.",
      selectFaceRequired: "Wybierz co najmniej jedną ścianę, aby dodać adnotację.",
      selectFaceRequiredAgain: "Wybierz co najmniej jedną ścianę, a następnie ponownie dodaj adnotacje.",
      noFacesSelected: "Nie wybrano ścian do adnotacji.",
      titleRequired: "Tytuł jest wymagany.",
      facesInactive: "Wybrane ściany nie są już aktywne.",

      annotationsSaved: "Zapisano adnotacje dla {count} ścian{plural}.",
      annotationsImported: "Zaimportowano adnotacje: {count}.",
      annotationsImportedFromManifest: "Zaimportowano adnotacje z manifestu: {count}.",
      xrUnavailable: "Ta przeglądarka nie obsługuje VR ani AR.",
      xrFailed: "Nie udało się uruchomić VR ani AR.",
      photoViewSaved: "Zapisano widok zdjęcia.",
      photoLoadFailed: "Nie udało się wczytać zdjęcia.",
      photoCameraDenied: "Brak dostępu do aparatu. Zezwól na niego w przeglądarce, aby zobaczyć zdjęcie na miejscu.",
      photoCameraUnavailable: "Aparat jest niedostępny (wymaga HTTPS i przeglądarki, która go udostępnia).",
      annotationsExported: "Wyeksportowano XML adnotacji.",
      tourNoAnnotations: "Dodaj adnotacje do modelu, aby rozpocząć wycieczkę.",
      noAnnotationsToExport: "Brak adnotacji do eksportu.",
      noValidAnnotations: "Nie znaleziono poprawnych adnotacji w XML.",
      annotationsImportError: "Nie udało się zaimportować XML adnotacji.",
      noValidAnnotationsInManifest: "Nie znaleziono poprawnych adnotacji w manifeście AIM3IF.",
      manifestImportedWithoutAnnotations: "Zaimportowano manifest AIM3IF. Ustawienia viewer'a zostały zastosowane (brak adnotacji w manifeście).",

      settingsSaved: "Ustawienia zostały zapisane.",
      settingsSaveError: "Błąd zapisywania ustawień.",
      settingsNotUploaded: "Ustawienia można zapisać tylko dla modeli przesłanych do repozytorium.",
      settingsNotOwner: "Ustawienia tego modelu może zapisać tylko osoba, która go przesłała (lub administrator).",

      featureToggle: "{feature} jest {state}.",
      clippingHelperToggle: "Pomocnik płaszczyzny przycinania {axis} jest {state}.",

      clippingPlanes: "Przeciągnij aktywną płaszczyznę przycinania, aby dostosować cięcie",

      downloadSuccess: "Model został pomyślnie pobrany.",
      downloadError: "Nie udało się pobrać modelu.",

      iiifManifestGenerated: "Manifest IIIF został wygenerowany.",
      oneExportStarted: "Zapisywanie jako .one4d…",
      oneExportCoarse: "Tworzenie lekkiego pierwszego poziomu dla .one4d…",
      oneExported: "Zapisano {fileName}: części: {parts}, dołączone pliki: {embedded}.",
      oneExportedWithLinks: "Zapisano {fileName}; {linked} plik(i) nie dało się pobrać i zostają linkami (szczegóły w konsoli).",
      oneExportUnsupported: "Modelu .{extension} nie da się jeszcze zapisać jako .one4d.",
      iiifManifestGenerationError: "Błąd podczas generowania manifestu IIIF.",

      containerNotFound: "Element kontenera nie został znaleziony. Proszę sprawdzić konfigurację Viewera.",
      missingFiles: "Brak wymaganych plików dla Viewera. Proszę sprawdzić konfigurację Viewera.",
      unsupportedFileFormat: "Nieobsługiwany format pliku.",

      performanceModeSet: "Tryb wydajności ustawiony na {mode}.",
      shadingModeApplied: "Ustawiono tryb cieniowania: {mode}.",
      customShaderError: "Własny shader się nie kompiluje:",
      angleHint: "Kliknij punkt początkowy, wierzchołek i punkt końcowy, aby zmierzyć kąt.",
      areaHint: "Klikaj narożniki obszaru. Kliknij ponownie pierwszy punkt lub naciśnij Enter, aby go zamknąć.",
      clippingEnabled: "Przekroje są włączone. Przeciągnij kolorową płaszczyznę lub użyj suwaków.",
      clippingFacePick: "Dotknij ściany modelu: płaszczyzna przekroju stanie przy niej, równolegle.",
      clippingExportNothing: "Nic nie jest przecięte: najpierw włącz płaszczyznę przekroju.",
      clippingDisabled: "Przekroje są wyłączone.",
    },
    volume: {
      title: "Wolumen",
      toggle: "Ustawienia wolumenu",
      collapse: "Ukryj ustawienia",
      expand: "Pokaż ustawienia",
      loading: "Wczytywanie stosu…",
      series: "Stos obrazów",
      mode: "Renderowanie",
      modes: { mip: "Maksymalna intensywność", dvr: "Półprzezroczysty", iso: "Powierzchnia" },
      channelShown: "Pokaż kanał",
      channelColor: "Kolor kanału",
      low: "Czarne poniżej {value}",
      high: "Pełne powyżej {value}",
      isoChannel: "Powierzchnia kanału",
      iso: "Próg {value}",
      density: "Gęstość {value}",
      brightness: "Jasność {value}",
      sampling: "Jakość",
      samplings: { "0.5": "Szybka", "1": "Normalna", "2": "Dokładna" },
      backdrop: "Ciemne tło",
      shade: "Cieniowanie",
      voxels: "Woksele",
      voxelSize: "Rozmiar woksela",
      size: "Rozmiar",
      objective: "Obiektyw",
      microscope: "Urządzenie",
      lasers: "Lasery",
      acquired: "Wykonano",
      frames: "Punkty czasowe",
      frame: "Punkt czasowy",
      play: "Odtwórz punkty czasowe",
      pause: "Wstrzymaj",
      firstFrame: "pierwszy z {total}",
      skipped: "Niepokazane",
      modality: "Modalność",
      bodyPart: "Część ciała",
      window: "Okno (środek / szerokość)",
      windows: { soft: "Tkanki miękkie", bone: "Kość", lung: "Płuca", brain: "Mózg", full: "Cały zakres" },
    },
    audio: {
      title: "Dźwięk",
      toggle: "Odtwarzacz dźwięku",
      expand: "Pokaż ustawienia",
      collapse: "Ukryj ustawienia",
      play: "Odtwórz",
      pause: "Pauza",
      stop: "Zatrzymaj",
      loop: "Powtarzaj",
      back: "Wstecz {seconds} s",
      forward: "Naprzód {seconds} s",
      position: "Pozycja",
      waveHint: "Kształt fali: kliknij, aby przejść; przeciągnij, aby zaznaczyć fragment",
      region: "Fragment {start}–{end}",
      clearRegion: "Cały plik",
      markers: "Znaczniki",
      view: "Widok",
      views: {
        spectrogram: "Spektrogram",
        spectrum: "Widmo (na żywo)",
        scope: "Oscyloskop (na żywo)",
      },
      liveHint: "Naciśnij odtwarzanie, aby zobaczyć dźwięk na żywo.",
      playback: "Odtwarzanie",
      speed: "Prędkość",
      preservePitch: "Zachowaj wysokość dźwięku",
      volume: "Głośność {value}",
      channels: "Kanały",
      channelModes: {
        stereo: "Jak nagrano",
        mono: "Zmiksowane do mono",
        left: "Tylko lewy",
        right: "Tylko prawy",
      },
      effects: "Efekty",
      filter: "Filtr",
      filters: {
        off: "Wyłączony",
        lowpass: "Dolnoprzepustowy (tnie wysokie)",
        highpass: "Górnoprzepustowy (tnie niskie)",
        bandpass: "Pasmowy",
        notch: "Wycinający (jedna częstotliwość)",
      },
      filterFrequency: "Częstotliwość {value}",
      compressor: "Wyrównana głośność (kompresor)",
      reverb: "Pogłos",
      reverbs: {
        off: "Wyłączony",
        room: "Pokój",
        hall: "Sala",
        church: "Kościół",
      },
      reverbMix: "Natężenie {value}",
      scene: "Widok 3D",
      frequencyScale: "Oś częstotliwości",
      frequencyScales: {
        log: "Logarytmiczna",
        linear: "Liniowa",
      },
      range: "Pokazane poziomy: {value} dB",
      height: "Wysokość {value}",
      showTerrain: "Spektrogram jako krajobraz",
      showWaveform: "Kształt fali",
      notAnalysed: "Za duży do analizy w przeglądarce: tylko odtwarzanie.",
      format: "Format",
      duration: "Czas trwania",
      sampleRate: "Częstotliwość próbkowania",
      channelCount: "Kanały",
      bitDepth: "Rozdzielczość",
      bitrate: "Przepływność",
      size: "Rozmiar pliku",
      peak: "Poziom szczytowy",
      rms: "Średni poziom (RMS)",
      clipped: "Przesterowane próbki",
      software: "Oprogramowanie",
      tags: {
        title: "Tytuł",
        artist: "Wykonawca",
        album: "Album",
        date: "Data",
        genre: "Gatunek",
        location: "Miejsce",
        description: "Opis",
        comment: "Komentarz",
        originator: "Autor nagrania",
        copyright: "Prawa autorskie",
      },
    },
    liveLink: {
      title: "Połączenie na żywo",
      toggle: "Połączenie na żywo: manifest, plik modelu, tryb współpracy",
      stop: "Przestań śledzić",
      fileOnce: "Ta przeglądarka czyta plik raz. W Chrome lub Edge plik zostaje połączony: zapisz go, a viewer się zmieni.",
      editorApplied: "Zastosowano: {blocks}",
      editorInvalid: "Jeszcze nie zastosowano: {error}",
      errors: {
        invalid: "manifest jest niepoprawny",
        object: "oczekiwany jest obiekt",
      },
      status: {
        error: "Nie udało się odczytać: {error}",
        updated: "Ostatnia zmiana {time}: {what}",
        model: "model",
      },
      manifest: {
        title: "Manifest, śledzony",
        idle: "Nie jest śledzony.",
        follow: "Śledź manifest",
        open: "Otwórz plik manifestu…",
        editor: "Ustawienia sceny (AIM3DViewer), stosowane w trakcie pisania",
        refill: "Odczytaj scenę ponownie",
      },
      model: {
        title: "Plik modelu, śledzony",
        idle: "Nie jest śledzony.",
        follow: "Śledź plik modelu",
        open: "Otwórz plik modelu…",
        hint: "Zapisz model ponownie w programie, w którym powstaje: nowy zajmie jego miejsce, a kamera, komentarze i przekrój zostaną.",
      },
      session: {
        title: "Tryb współpracy",
        idle: "Brak sesji.",
        intro: "Każdy, kto otworzy link sesji, widzi tę scenę tak, jak ją poruszasz. Telefon staje się pilotem do ekranu.",
        start: "Rozpocznij sesję",
        link: "Link sesji",
        copy: "Kopiuj link",
        copied: "Skopiowano",
        leave: "Opuść",
        send: "Inni widzą, co robię",
        receive: "Widzę, co robią inni",
        status: "W sesji: {count}",
        hint: "Otwórz link na innym ekranie lub telefonie: kamera, rok, przekrój i pogoda poruszają się razem.",
        browserOnly: "Żaden serwer nie przekazuje tu sesji: link działa w innych kartach i oknach tej przeglądarki.",
        nick: "Twoja nazwa w sesji",
        nickPlaceholder: "np. Anna",
        nickPrompt: "Twoja nazwa w sesji",
        nickSignedIn: "Zalogowano jako {user}: nazwa pochodzi z konta, tu można ją zmienić na tę sesję.",
        join: "Dołącz do sesji",
        joinIntro: "Link otwiera sesję {id}. Podaj nazwę, którą zobaczą inni, i dołącz.",
        joinIdle: "Jeszcze nie w sesji.",
        startOwn: "Zamiast tego rozpocznij własną",
        you: "Ty: {nick}",
        youTag: "ty",
        hostBadge: "gospodarz",
        activeTitle: "Aktywni: {count}",
        pendingTitle: "Oczekujący: {count}",
        pendingCount: "oczekuje: {count}",
        approve: "Wpuść",
        refuse: "Odrzuć",
        remove: "Usuń",
        autoAccept: "Wpuszczaj nowe osoby od razu",
        autoHint: "Każdy, kto otworzy link, wchodzi od razu.",
        manualHint: "Nowe osoby czekają na liście, aż je wpuścisz.",
        close: "Zamknij sesję",
        reopen: "Wznów sesję",
        waiting: "Czekasz, aż gospodarz cię wpuści…",
        closedHost: "Sesja jest zamknięta: nikt nowy nie wchodzi i nic nie jest udostępniane. Wznów ją, aby kontynuować.",
        closedGuest: "Gospodarz zamknął sesję. Będzie tu kontynuowana po wznowieniu.",
        closedJoin: "Ta sesja jest zamknięta. Można do niej dołączyć, gdy gospodarz ją wznowi.",
        rejected: "Gospodarz cię nie wpuścił.",
        knock: "{nick} czeka na wpuszczenie do sesji.",
        knocks: "{count} osób czeka na wpuszczenie do sesji.",
        removedManual: "Nowe osoby czekają teraz na wpuszczenie, więc usunięta osoba nie wróci od razu.",
        leadingTag: "prowadzi",
        youLead: "ty prowadzisz",
        leads: "prowadzi: {nick}",
        passcode: "Hasło",
        passcodeNew: "Nowe hasło (co najmniej 4 znaki)",
        passcodeSet: "Wymagaj hasła",
        passcodeClear: "Bez hasła",
        passcodeOn: "Nowe osoby podają hasło. Przekaż je osobno, nie w linku.",
        passcodeOff: "Bez hasła: wystarczy link.",
        passcodeWrong: "Złe hasło. Poproś gospodarza o nie jeszcze raz.",
        passcodeAsked: "Ta sesja wymaga hasła: przekazuje je gospodarz.",
        presentation: "Tylko ja prowadzę (prezentacja)",
        presentationHint: "Pozostali oglądają; z listy możesz pozwolić komuś też prowadzić.",
        everyoneLeads: "Każdy może poruszać sceną.",
        mayLeadTag: "może prowadzić",
        letLead: "Pozwól prowadzić",
        stopLead: "Odbierz prowadzenie",
        watching: "prezentacja: oglądasz",
      },
      history: {
        title: "Moje sesje",
        refresh: "Odśwież",
        loading: "Wczytywanie twoich sesji…",
        empty: "Nie ma jeszcze sesji. Te rozpoczęte po zalogowaniu pojawią się tutaj.",
        open: "otwarta",
        closed: "zamknięta",
        join: "Dołącz",
        active: "aktywnych teraz: {count}",
        participants: "uczestników: {count}",
        peak: "najwięcej naraz: {count}",
        presentation: "prezentacja",
        passcode: "hasło",
        rename: "Zmień nazwę",
        renamePrompt: "Nazwa sesji na twojej liście",
        forget: "Usuń z listy",
        forgetConfirm: "Usunąć tę sesję z listy? Osoby w niej zostają; nie będziesz już mógł/mogła jej zamknąć ani wznowić.",
        durationHours: "{hours} h {minutes} min",
        durationMinutes: "{minutes} min",
      },
    },
    liveData: {
      title: "Żywe dane",
      toggle: "Żywe dane na modelu",
      url: "Adres tabeli (CSV, JSON)",
      refresh: "Czytaj ponownie",
      refreshOff: "raz",
      everySeconds: "co {seconds} s",
      openFile: "Otwórz plik…",
      saveCsv: "Zapisz jako CSV",
      generate: "Wygeneruj z modelu",
      generateHint: "Wiersz dla każdej części modelu, gotowy do opisania. Otwarta tabela dostaje części, których jeszcze nie ma.",
      sectionColumns: "Co robią kolumny",
      sectionSource: "Skąd jest tabela",
      hint: "Zmień komórkę (strzałki przesuwają liczbę): model zmienia się od razu.",
      fileOnce: "Ta przeglądarka czyta plik raz. W Chrome lub Edge plik zostaje połączony: zapisz go, a model się zmieni.",
      empty: "Nie ma jeszcze tabeli. Podaj jej adres, otwórz plik albo wygeneruj ją z modelu: jeden wiersz na część modelu, nazwa części w jednej z kolumn.",
      none: "—",
      key: "Nazwa części w",
      color: "Kolor z",
      ramp: "Kolory",
      ramps: {
        heat: "Ciepło (od żółtego do czerwonego)",
        viridis: "Viridis",
        blue: "Niebieskie",
        green: "Zielone",
        traffic: "Od zielonego do czerwonego",
        diverging: "Niebieski – biały – czerwony",
      },
      range: "Od – do",
      min: "Najniższa wartość",
      max: "Najwyższa wartość",
      label: "Etykieta z",
      unit: "Jednostka",
      alert: "Alarm z",
      alertLimits: "Poniżej / powyżej",
      alertBelow: "Alarm poniżej",
      alertAbove: "Alarm powyżej",
      alertEquals: "Gdy jest tam",
      visible: "Widoczne, gdy",
      strength: "Siła koloru {value}",
      matched: "W modelu znaleziono {found} z {total} wierszy.",
      moreRows: "Pierwsze {shown} z {total} wierszy; modelem sterują wszystkie.",
      status: {
        none: "Brak tabeli",
        loading: "Czytam tabelę…",
        here: "to okno",
        live: "Na żywo: {name}, co {seconds} s",
        watching: "Na żywo: {name}, czytany ponownie po zapisaniu",
        static: "Tabela: {name}",
        updated: "Ostatnia zmiana {time} ({count})",
        error: "Nie udało się odczytać tabeli: {error}",
      },
      errors: {
        empty: "w pliku nie ma tabeli",
      },
    },
    sounds: {
      title: "Dźwięki",
      toggle: "Dźwięki w scenie",
      expand: "Pokaż ustawienia",
      collapse: "Ukryj ustawienia",
      play: "▶ Odtwórz dźwięki",
      stop: "❚❚ Zatrzymaj dźwięki",
      volume: "Głośność {value}",
      autoplay: "Odtwarzaj po otwarciu sceny (od pierwszego kliknięcia)",
      on: "Słyszalny",
      remove: "Usuń",
      types: {
        ambient: "wszędzie",
        point: "punkt",
        spot: "stożek",
      },
      typeHints: {
        ambient: "Wszędzie (otoczenie)",
        point: "Z punktu",
        spot: "Z punktu, w stożku",
      },
      empty: "W tej scenie nie ma jeszcze dźwięków. Dodaj poniżej: przez adres URL albo z pliku.",
      label: "Nazwa",
      type: "Słyszalny",
      sourceVolume: "Głośność {value}",
      distance: "Pełna głośność do {value}",
      angle: "Stożek {value}",
      place: "Umieść kliknięciem",
      aim: "Skieruj kliknięciem",
      placeHint: "Kliknij model tam, skąd dochodzi dźwięk.",
      aimHint: "Kliknij model tam, gdzie dźwięk jest skierowany.",
      loop: "Powtarzaj",
      years: "Słyszalny w latach (oś czasu 4D)",
      yearFrom: "Od roku",
      yearTo: "Do roku",
      fromFile: "Z pliku: tylko na tę sesję, nie zapisuje się w manifeście.",
      addType: "Nowy dźwięk, słyszalny",
      url: "Adres URL pliku dźwiękowego",
      add: "Dodaj",
      addFile: "Z pliku…",
      inRoom: "W akustyce wnętrza",
      acoustics: {
        title: "Akustyka wnętrza",
        on: "Słuchaj dźwięków we wnętrzu (jego pogłos, z modelu)",
        material: "Ściany (gdy nazwa materiału tego nie mówi)",
        materials: {
          stone: "Kamień, marmur, beton",
          plaster: "Tynk na murze",
          brick: "Surowa cegła",
          wood: "Drewno",
          glass: "Szkło",
          fabric: "Tkanina, zasłony",
          ground: "Ziemia, trawa",
        },
        floor: "Posadzki",
        floors: {
          material: "Według materiału",
          pews: "Ławki, puste",
          people: "Ławki z ludźmi",
        },
        amount: "Pogłos {value}",
        here: "Oblicz tutaj (gdzie jest kamera)",
        computing: "Śledzenie dźwięku w modelu… {value}",
        none: "Jeszcze nie obliczona: wejdź do budynku i naciśnij przycisk (odtworzenie dźwięków też ją oblicza).",
        rt: "Pogłos {value}",
        volume: "kubatura ≈ {value}",
        open: "otwarte {value}",
        c80: "klarowność C80 {value}",
        critical: "wnętrze tak głośne jak źródło z {value}",
        detail: "{rays} promieni, {triangles} trójkątów, {seconds} s",
        assumedUnit: "(model przyjęty w {unit}, jak sugeruje jego rozmiar: jednostkę ustawia się w panelu pomiarów)",
        errors: {
          noSurfaces: "Brak powierzchni odbijających dźwięk: akustyka wnętrza wymaga modelu siatkowego.",
          tooLarge: "Model ma zbyt wiele trójkątów, by prześledzić w nim dźwięk.",
          failed: "Nie udało się obliczyć akustyki wnętrza.",
        },
      },
    },
    narration: {
      listen: "▶ Posłuchaj",
      stop: "❚❚ Zatrzymaj",
      field: "Narracja: adres URL pliku dźwiękowego",
      captions: "Napisy: adres URL pliku WebVTT",
      tourOff: "Pomiń narracje",
      tourOn: "Odtwarzaj narracje",
    },
    image: {
      title: "Obraz",
      toggle: "Narzędzia obrazu",
      expand: "Pokaż ustawienia",
      collapse: "Ukryj ustawienia",
      grid: "Wszystkie obrazy",
      gridTitle: "Wszystkie obrazy ({count})",
      closeGrid: "Zamknij (Esc)",
      previous: "Poprzedni obraz (←)",
      next: "Następny obraz (→)",
      histogram: "Histogram: przeciągnij punkt czerni i bieli; strzałki przesuwają ostatni",
      histogramLog: "Skala logarytmiczna",
      levelsAuto: "Auto",
      levelsAutoTitle: "Punkty czerni i bieli z histogramu (po 0,5% obcięte z każdej strony)",
      levelsReset: "Przywróć punkty czerni i bieli",
      adjust: "Korekta",
      brightness: "Jasność {value}",
      contrast: "Kontrast {value}",
      gamma: "Gamma {value}",
      saturation: "Nasycenie {value}",
      channel: "Kanał",
      channels: {
        rgb: "Wszystkie (kolor)",
        red: "Czerwony",
        green: "Zielony",
        blue: "Niebieski",
        luminance: "Luminancja (szarość)",
      },
      autoLevels: "Automatyczne poziomy (każdy kanał na pełny zakres)",
      equalize: "Wyrównanie histogramu",
      invert: "Odwrócenie (negatyw)",
      enhance: "Wzmocnienie",
      sharpen: "Wyostrzenie {value}",
      relief: "Relief {value}",
      reliefAngle: "Światło od {value}",
      light: "Światło",
      lightPad: "Światło: przeciągnij po tarczy - środek oświetla z góry, brzeg z boku; strzałki je przesuwają",
      lightAzimuth: "Światło od {value}",
      lightElevation: "Wysokość światła {value}",
      edges: "Krawędzie {value}",
      dstretch: "Rozciągnięcie dekorelacyjne (słabe pigmenty)",
      falseColor: "Fałszywe kolory",
      falseColors: {
        none: "Brak",
        inferno: "Inferno",
        viridis: "Viridis",
        turbo: "Turbo",
      },
      compareHeading: "Porównanie",
      compare: "Z oryginałem",
      compareMode: "Pokaż",
      compareModes: {
        loupe: "W lupie pod kursorem",
        line: "Na lewo od linii",
      },
      loupeZoom: "Powiększenie {value}",
      split: "Linia",
      reset: "Przywróć",
      save: "Zapisz obraz (PNG)",
      file: "Plik",
      format: "Format",
      pixels: "Piksele",
      shownAt: "pokazany w {value}",
      deepZoom: "kafle do pełnej rozdzielczości przy powiększaniu",
      service: "Serwis obrazów IIIF",
      bitDepth: "Głębia bitowa",
      resolution: "Rozdzielczość",
      noResolution: "brak: pomiary w pikselach",
      physicalSize: "Wymiary",
      size: "Rozmiar pliku",
      gps: "Miejsce (GPS)",
      tags: {
        title: "Tytuł",
        description: "Opis",
        artist: "Autor",
        copyright: "Prawa autorskie",
        date: "Wykonano",
        camera: "Aparat",
        lens: "Obiektyw",
        exposure: "Czas naświetlania",
        aperture: "Przysłona",
        iso: "Czułość",
        focalLength: "Ogniskowa",
        software: "Oprogramowanie",
      },
    },
    modelKind: {
      forModel: "dla tego modelu",
      mesh: "Model 3D",
      bim: "Model budynku IFC",
      pointcloud: "Chmura punktów",
      splats: "Gaussian splats",
      volume: "Wolumen",
      audio: "Dźwięk",
      image: "Obraz",
    },
    pointCloud: {
      title: "Chmura punktów",
      toggle: "Ustawienia chmury punktów",
      collapse: "Ukryj ustawienia",
      expand: "Pokaż ustawienia",
      size: "Rozmiar punktów ×{value}",
      sizeMode: "Rozmiar",
      sizeModes: {
        adaptive: "Adaptacyjny (gęstość skanu)",
        fixed: "Stały (piksele)",
      },
      shape: "Kształt",
      color: "Kolor",
      edl: "Eye-Dome Lighting {value}%",
      streamed: "Strumieniowana: szczegóły doładowują się przy przybliżaniu.",
      points: "Punktów: {total}",
      thinned: "{loaded} z {total} punktów",
      shapes: {
        square: "Kwadrat",
        round: "Koło",
        sphere: "Kula",
      },
      classesTitle: "Klasy",
      autoClassified: "Klasy nadane automatycznie na podstawie geometrii - sprawdź, zanim na nich polegasz.",
      autoClassifiedModel: "Klasy nadane automatycznie przez model - sprawdź, zanim na nich polegasz.",
      classOther: "Klasa {value}",
      profile: "Profil",
      drawProfile: "Rysuj profil",
      cancelProfile: "Anuluj",
      clearProfile: "Usuń profil",
      profileWidth: "Szerokość profilu {value}",
      classNames: {
        0: "Nigdy niesklasyfikowane",
        1: "Niesklasyfikowane",
        2: "Grunt",
        3: "Niska roślinność",
        4: "Średnia roślinność",
        5: "Wysoka roślinność",
        6: "Budynek",
        7: "Niski punkt (szum)",
        8: "Punkt kluczowy modelu",
        9: "Woda",
        10: "Tory",
        11: "Nawierzchnia drogi",
        12: "Nakładanie",
        13: "Linka odgromowa",
        14: "Przewód",
        15: "Słup energetyczny",
        16: "Izolator",
        17: "Pomost mostu",
        18: "Wysoki szum",
      },
      colorModes: {
        rgb: "RGB",
        intensity: "Intensywność",
        height: "Wysokość",
        classification: "Klasyfikacja",
        tile: "Poziomy szczegółowości",
      },
    },
    certainty: {
      short: "LoC",
      field: "Poziom pewności (LoC)",
      legendTitle: "Poziom pewności (LoC)",
      none: "- bez oceny -",
      scope: "Dotyczy",
      scopeObject: "Obiektu",
      scopeGroup: "Grupy (obiekt nadrzędny)",
      unassessed: "Bez oceny",
      assessedCount: "Ocenione obiekty",
      opacity: "Krycie nakładki",
      filter: "Pokaż tylko ten poziom (kliknij ponownie, aby cofnąć)",
      selectAll: "Zaznacz wszystkie",
      selectNone: "Odznacz wszystkie",
      showView: "Pokaż poziom pewności",
      hideView: "Ukryj poziom pewności",
    },
    tour: {
      panel: "Wycieczka z przewodnikiem",
      start: "Rozpocznij wycieczkę",
      stop: "Zakończ wycieczkę",
      step: "Krok {current} / {total}",
      previous: "Poprzedni krok (P)",
      next: "Następny krok (N)",
      play: "Odtwarzaj wycieczkę",
      pause: "Wstrzymaj wycieczkę",
      close: "Zamknij wycieczkę (Esc)",
      untitled: "Adnotacja bez tytułu",
      saveView: "Zapisz bieżący widok kamery dla wycieczki",
      replaceView: "Zastąp zapisany widok wycieczki bieżącym widokiem kamery",
      annotationCount: "Adnotacje: {count}",
      idleHint: "Uruchom wycieczkę po zapisanych adnotacjach albo przechodź między nimi przyciskami ‹ ›.",
      dismiss: "Ukryj wycieczkę z przewodnikiem",
      showLeaderLines: "Pokaż linie odniesienia adnotacji",
      hideLeaderLines: "Ukryj linie odniesienia adnotacji",
      showSpread: "Rozłóż wszystkie adnotacje wokół modelu",
      hideSpread: "Zwiń adnotacje rozłożone wokół modelu",
      spreadLayer: "Adnotacje",
      showStack: "Pokaż adnotacje jako karty",
      hideStack: "Ukryj karty adnotacji",
      stackLayer: "Karty adnotacji",
    },
    animation: {
      player: "Odtwarzacz animacji",
      clip: "Klip animacji",
      allClips: "Wszystkie klipy",
      timeline: "Czas animacji",
      speed: "Prędkość odtwarzania",
      play: "Odtwórz (K)",
      pause: "Pauza (K)",
      loopOn: "Zapętlenie: wł.",
      loopOff: "Zapętlenie: wył.",
    },
    xr: {
      toggle: "Zobacz w VR lub AR",
      title: "VR i AR",
      close: "Zamknij",
      enterVr: "Zobacz w VR",
      exitVr: "Wyjdź z VR",
      enterAr: "Zobacz w AR",
      exitAr: "Wyjdź z AR",
      quickLook: "Otwórz w AR Quick Look",
      preparing: "Przygotowuję model…",
      arScale: "Rozmiar w AR",
      scaleTable: "Na stole",
      scaleReal: "Naturalna wielkość",
      checking: "Sprawdzam, co oferuje to urządzenie…",
      unsupported: "Ta przeglądarka nie obsługuje VR ani AR. Otwórz przeglądarkę modeli w goglach albo na telefonie.",
      vrHint: "Wskaż kontrolerem miejsce na ziemi i naciśnij spust, aby się tam przenieść.",
      hint: "W VR model ma naturalną wielkość; w AR stoi na stole albo ma naturalną wielkość.",
    },
    sun: {
      title: "Słońce i cienie",
      close: "Wyłącz słońce",
      time: "Pora dnia",
      date: "Dzień",
      followTimeline: "Rok z osi czasu",
      latitude: "Szerokość",
      longitude: "Długość",
      north: "Północ (°)",
      northHint: "Gdzie w scenie leży północ: stopnie zgodnie z ruchem wskazówek zegara od -Z, patrząc z góry",
      play: "Odtwórz dzień",
      pause: "Zatrzymaj dzień",
      position: "Słońce {azimuth}° {compass}, {elevation}° nad horyzontem",
      night: "Słońce jest pod horyzontem",
      riseSet: "wschód {sunrise}, zachód {sunset}",
    },
    weather: {
      title: "Pogoda",
      off: "Wyłączona",
      close: "Zamknij",
      clear: "Bezchmurnie",
      fog: "Mgła",
      rain: "Deszcz",
      snow: "Śnieg",
      storm: "Burza",
      intensity: "Natężenie",
      wind: "Wiatr",
      windDirection: "Kierunek wiatru",
      mistHeight: "Wysokość mgły",
      mistDensity: "Gęstość mgły",
      mistSpread: "Rozproszenie mgły",
      sky: "Niebo",
      surfaces: "Mokre powierzchnie i pokrywa śnieżna",
      sound: "Dźwięk",
    },
    seasons: {
      title: "Pory roku",
      off: "Brak",
      spring: "Wiosna",
      summer: "Lato",
      autumn: "Jesień",
      winter: "Zima",
    },
    scene: {
      title: "Sugerowana scena",
      semantic: {
        button: "Odczytaj teksty modelem językowym (ok. {size} MB, pobierany raz)",
        retry: "Spróbuj ponownie z modelem językowym",
        starting: "Wczytywanie modelu językowego…",
        loading: "Wczytywanie modelu językowego… {percent}%",
        reading: "Odczytywanie tekstów…",
        failed: "Nie udało się wczytać modelu językowego.",
        done: "Model językowy odczytał fragmenty tekstów: {passages}.",
        nothing: "Brak tekstów do odczytania przez model językowy.",
      },
      close: "Zamknij",
      intro: "Dobrana regułami na podstawie nazwy pliku, metadanych, manifestu oraz rozmiaru i materiałów modelu. Nic się nie zmienia, dopóki jej nie zastosujesz.",
      basis: "Na czym się opiera",
      apply: "Zastosuj zaznaczone",
      undo: "Cofnij",
      applied: "Zastosowano. „Cofnij” przywraca poprzedni stan.",
      undone: "Przywrócono poprzedni stan.",
      suggested: "(sugerowane)",
      on: "włączone",
      off: "wyłączone",
      unchanged: "bez zmian",
      sunYearTimeline: "rok z osi czasu",
      purpose: {
        documentation: "Dokumentacja",
        presentation: "Prezentacja",
      },
      confidence: {
        high: "pewne",
        medium: "dość pewne",
        low: "niepewne",
      },
      setting: {
        outdoor: "plener",
        indoor: "wnętrze",
        studio: "pojedynczy obiekt",
      },
      size: {
        object: "mały obiekt",
        "large-object": "duży obiekt",
        building: "budynek",
        site: "teren lub krajobraz",
      },
      kind: {
        mesh: "Model: siatka",
        pointcloud: "Model: chmura punktów",
        splats: "Model: Gaussian splats",
        audio: "Model: spektrogram dźwięku",
        image: "Model: obraz 2D",
      },
      unit: {
        user: "jednostka ustawiona przez Ciebie",
        manifest: "jednostka z manifestu",
        file: "jednostka z pliku",
        config: "jednostka z ustawień",
        default: "jednostka nieznana, przyjęto metry",
      },
      source: {
        manifest: "manifestu",
        text: "metadanych",
        timeline: "osi czasu",
        year: "roku w metadanych",
        century: "wieku w metadanych",
        geonames: "miejscowości wymienionej w tekstach (GeoNames)",
      },
      season: {
        winter: "zima",
        spring: "wiosna",
        summer: "lato",
        autumn: "jesień",
      },
      sunTime: {
        sunsetBefore: "{hours} h przed zachodem słońca",
        sunsetAfter: "{hours} h po zachodzie słońca",
        sunriseBefore: "{hours} h przed wschodem słońca",
        sunriseAfter: "{hours} h po wschodzie słońca",
      },
      fact: {
        size: "Rozmiar: {size} ({unit})",
        baked: "Oświetlenie zapisane już w teksturach lub kolorach (skan lub splaty)",
        location: "Miejsce: {place} (z {source})",
        year: "Rok: {year} (z {source})",
        keywords: "Znalezione słowa: {words}",
        semantic: "Teksty odczytane przez model językowy ({model}, w przeglądarce)",
        shape: "Geometria: powierzchnie w górę {up}, w dół {down}, pionowe {sideways}; grunt {ground} rzutu; ściany widziane od środka z {enclosure} kierunków",
        setting: "Otoczenie: {setting} ({confidence})",
      },
      uncertain: {
        place: "Miejsce jest nieznane: słońce stoi jak w miejscu domyślnym (50° N, 10° E). Ustaw je w „Słońce i cienie”.",
        placeGuess: "Miejsce jest przypuszczeniem: {name}. Sprawdź je w „Słońce i cienie”.",
      },
      reason: {
        keywords: "teksty mówią {words}",
        size: "rozmiar: {size}",
        ifc: "model budynku IFC",
        noEvidence: "nic nie wskazuje, gdzie się znajduje",
        splatsBaked: "Gaussian splats mają własne oświetlenie",
        pointsNoNormals: "punkty bez normalnych nie reagują na światło",
        notOutdoor: "nie plener: {setting}",
        documentationNeutral: "dokumentacja: równe światło, które niczego nie ukrywa",
        outdoorPresentation: "plener, pokazany we własnym świetle",
        bakedSun: "tekstury mają własne światło i cienie",
        place: "miejsce z {source}",
        placeNamed: "teksty wymieniają {name} (GeoNames)",
        semantic: "model językowy odczytuje: {setting} ({percent}%)",
        semanticPurpose: "model językowy odczytuje: {purpose} ({percent}%)",
        semanticRelief: "model językowy odczytuje relief do odczytania ({percent}%)",
        enclosed: "ściany dookoła, widziane od środka ({percent}% kierunków)",
        ceiling: "strop nad podłogą",
        ground: "otwarty grunt ({percent}% rzutu)",
        flat: "płaski i rozległy: teren lub stanowisko",
        thinPlate: "cienka płyta: relief do odczytania",
        yearTimeline: "rok podąża za osią czasu",
        year: "rok {year}, z {source}",
        season: "pora roku: {season}",
        timeDawn: "rano, jak mówią teksty",
        timeNoon: "południe, jak mówią teksty",
        timeDusk: "wieczór, jak mówią teksty",
        timeAfternoon: "późne popołudnie: niskie słońce i długie cienie pokazują kształt",
        hidesGeometry: "dokumentacja: pogoda zasłoniłaby geometrię",
        weatherNamed: "teksty mówią {words}",
        clearSky: "czyste niebo z mgiełką przy horyzoncie",
        phoneLighter: "lżej na telefonie",
        presentationNoRaking: "prezentacja: światło skośne służy do odczytu reliefu",
        relief: "relief do odczytania: {words}",
        studioRelief: "obiekt: światło pod kątem pokazuje powierzchnię",
        noRelief: "brak wzmianki o reliefie",
        noNormals: "model nie ma normalnych",
        agxSun: "AgX zachowuje światła słońca",
        neutralColours: "Neutralne zachowuje wierne kolory",
        aoPoints: "nie dla chmur punktów",
        phonePerformance: "zbyt ciężkie dla telefonu",
        bakedAo: "cieniowanie jest już w teksturach",
        aoHeavy: "zbyt wiele trójkątów",
        aoShape: "cienie kontaktowe wydobywają kształt",
        unlit: "materiały nie reagują na światło",
        surroundingsType: "teksty podają rodzaj: {kind}",
        surroundingsPeriod: "{period} (ok. {year} r.)",
        surroundingsTypical: "typowe otoczenie dla tego rodzaju i czasu, nie tego konkretnego miejsca; oznaczone jako wygenerowane",
        surroundingsNoPlace: "region jest nieznany: przyjęto Europę Środkową",
        surroundingsTerrainReal: "teren z danych wysokościowych miejsca (otwarte Terrain Tiles)",
        surroundingsMoat: "fosa wokół zamku, z mostem",
        surroundingsMasonry: "mury z {masonry}, jak w regionie (w przybliżeniu)",
        surroundingsTimeline: "podąża za osią czasu: epoka i to, jak bardzo osada urosła do danego roku",
        surroundingsUnitUnknown: "jednostka modelu jest nieznana: jego skala względem domów jest przypuszczeniem",
        surroundingsDocumentation: "dokumentacja: tylko to, co zostało zarejestrowane",
        surroundingsSmall: "to nie budynek ani stanowisko",
        surroundingsNoType: "teksty nie mówią, jakie to miejsce",
        surroundingsNoYear: "teksty nie podają roku ani wieku",
        surroundingsOtherPeriod: "brak jeszcze otoczenia dla roku {year} (tylko lata 900-2025)",
        surroundingsOtherRegion: "brak jeszcze otoczenia dla tego regionu (tylko Europa)",
        surroundingsMediterranean: "basen Morza Śródziemnego: kamień i tynk, niskie dachy z dachówki, cyprysy i gaje oliwne",
        surroundingsNordic: "Północ: drewno malowane na czerwono i ochrę, dachy darniowe, bielone kościoły, świerki i sosny",
        surroundingsBritish: "Wyspy Brytyjskie: kamień i cegła, strzecha i łupek, kwadratowe wieże kościołów, pola w żywopłotach",
        surroundingsEastern: "Europa Wschodnia: chaty z bali pod strzechą, drewniane cerkwie z cebulastymi kopułami, brzozy i sosny",
        surroundingsJapanese: "Japonia: drewniane domy pod czterospadowymi dachami z szarej dachówki lub strzechy, świątynie i pagody, pola ryżowe, sosny i klony",
        surroundingsAfrican: "Afryka Zachodnia, Sahel: okrągłe gliniane chaty pod stożkową strzechą, płaskodachowe gliniane miasta, gliniane meczety z minaretami, akacje i baobaby, bez śniegu w porze suchej",
      },
    },
    surroundings: {
      title: "Wygenerowane otoczenie",
      badge: "Wygenerowane otoczenie: {what}. Typowe, nie tego konkretnego miejsca.",
      reshuffle: "Inny układ",
      toRealistic: "Wygląd realistyczny",
      toSchematic: "Wygląd schematyczny",
      oldMap: {
        layout: "drogi i budynki z roku {year} ze starej mapy",
        overlay: "na starej mapie ({attribution})",
        overlayFailed: "nie udało się wczytać starej mapy",
        read: "Odczytaj drogi i budynki ze starej mapy (AI)",
        save: "Zapisz odczytane dane (GeoJSON) do sprawdzenia i poprawek",
        layoutAi: "drogi i budynki odczytane ze starej mapy przez AI - sprawdź je",
        layoutHistorical: "drogi i budynki z roku {year} (© współtwórcy OpenHistoricalMap)",
        reading: "AI odczytuje starą mapę…",
        readFailed: "nie udało się odczytać starej mapy: {error}",
      },
      masonry: {
        brick: "cegły",
        stone: "kamienia",
      },
      timeline: {
        year: "{year}, za osią czasu",
        outside: "brak dla roku {year} (obejmuje lata 900-2025)",
      },
      terrain: {
        real: "na prawdziwym terenie miejsca",
        past: "teren sprzed zmian: usunięte późniejsze {what}",
        change: { reservoir: "zbiorniki", dam: "zapory", quarry: "kamieniołomy", landfill: "wysypiska", heap: "hałdy", embankment: "nasypy" },
        loading: "wczytywanie terenu…",
        failed: "wygenerowane wzgórza (nie udało się wczytać terenu)",
        map: "dzisiejsze rzeki i jeziora (© współtwórcy OpenStreetMap)",
        mapLoading: "wczytywanie wody…",
        mapAi: "woda odczytana ze starej mapy przez AI",
        mapFile: "woda z roku {year} z własnej mapy modelu",
        mapHistorical: "woda z roku {year} (© współtwórcy OpenHistoricalMap)",
      },
      off: "Usuń wygenerowane otoczenie",
      unitGuessed: "model przyjęty w {unit} (jego jednostka jest nieznana)",
      edit: {
        title: "Stara mapa odczytana przez AI",
        correct: "Popraw",
        draw: "Dorysuj",
        finish: "Zakończ",
        delete: "Usuń",
        undo: "Cofnij",
        save: "Zapisz GeoJSON",
        summary: "Odczytano {count} obiektów; {edited} poprawionych ręcznie. Sprawdź je na tle mapy i zapisz.",
        hint: "Przeciągnij punkt, by go przesunąć; kliknij linię, by ją zaznaczyć, Delete ją usuwa. {count} obiektów, {edited} poprawionych ręcznie.",
        drawing: "Klikaj kolejne punkty na terenie (na razie {points}); dwuklik lub Enter kończy, Esc anuluje.",
        kind: { road: "droga", building: "budynek", field: "pole", river: "rzeka", lake: "jezioro lub staw", wall: "mur" },
      },
      panel: {
        show: "Pokaż wokół modelu",
        year: "Rok",
        followTimeline: "Rok z osi czasu",
        kind: "Miejsce",
        style: "Wygląd",
        season: "Pora roku",
        water: "Woda (fosa, rzeka)",
        terrain: "Prawdziwy teren miejsca",
        pastTerrain: "Teren sprzed zmian (bez późniejszych zbiorników, kamieniołomów, hałd)",
        life: "Życie: ludzie, wozy i samochody, łodzie",
        styles: { schematic: "schematyczny", realistic: "realistyczny" },
        note: "Typowe otoczenie dla rodzaju miejsca i czasu, wyznaczone regułami - nie to konkretne miejsce. Lata 900-2025; Europa Środkowa i Wschodnia, Północ, Wyspy Brytyjskie, basen Morza Śródziemnego.",
        noPlace: "Najpierw ustaw miejsce (Badanie słońca), by użyć prawdziwego terenu",
        noModel: "Najpierw otwórz model.",
        region: "Region",
        play: "Odtwórz kolejne lata",
        pause: "Wstrzymaj",
        milestone: "{year}: {period} - {what}",
        changes: {
          medieval: "lokacje miast: mury z basztami, murowane kościoły, kamienice szczytem do ulicy",
          "early-modern": "wyższe kamienice, barokowe kościoły, wały ziemne z bastionami",
          industrial: "mury rozebrane: bulwar, kolej z dworcem, fabryki, czynszówki",
          modern: "bloki mieszkalne z płaskimi dachami, w jasnym tynku",
          postwar: "do około 1950 ruiny po wojnie; potem osiedla z wielkiej płyty, PGR-y i kołchozy, pola scalone w łany",
          contemporary: "bloki odnowione w pastelach, domy jednorodzinne na obrzeżach, sklep z parkingiem za miastem",
        },
        close: "Zamknij",
      },
      kind: {
        castle: "podgrodzie zamku",
        town: "miasto",
        church: "wieś wokół kościoła",
        village: "wieś",
        monastery: "zespół klasztorny",
        manor: "dwór z parkiem i folwarkiem",
        "manor-farm": "folwark",
        shtetl: "sztetl",
        port: "miasto portowe",
      },
      period: {
        "early-medieval": "wczesne średniowiecze",
        medieval: "późne średniowiecze",
        "early-modern": "okres nowożytny",
        industrial: "XIX wiek",
        modern: "początek XX wieku",
        postwar: "po 1945 roku",
        contemporary: "po 1990 roku",
      },
      region: {
        central: "Europa Środkowa",
        mediterranean: "basen Morza Śródziemnego",
        nordic: "Północ",
        british: "Wyspy Brytyjskie",
        eastern: "Europa Wschodnia",
        japanese: "Japonia",
        african: "Afryka Zachodnia (Sahel)",
      },
    },
    photos: {
      title: "Zdjęcia historyczne",
      closePanel: "Zamknij",
      empty: "Brak zdjęć. Dodaj zdjęcie zrobione z bieżącego widoku.",
      opacity: "Zdjęcie",
      swipe: "Linia podziału zamiast przenikania",
      divider: "Przeciągnij, aby porównać zdjęcie z modelem",
      return: "Wróć do widoku zdjęcia",
      hide: "Ukryj zdjęcie",
      align: "Dopasuj",
      cancelAlign: "Zakończ dopasowanie",
      alignHint: "Przesuń kamerę, aż model nałoży się na zdjęcie, potem ustaw obiektyw i pochylenie.",
      fov: "Obiektyw (pole widzenia)",
      roll: "Pochylenie",
      save: "Zapisz widok",
      remove: "Usuń zdjęcie",
      add: "Dodaj zdjęcie",
      url: "URL obrazu lub IIIF info.json",
      label: "Tytuł",
      year: "Rok",
      addUrl: "Dodaj",
      addFile: "Z pliku…",
      onSite: {
        open: "Na miejscu (aparat)",
        openTitle: "Nałóż zdjęcie na miejsce przez aparat telefonu",
        pick: "Dotknij zdjęcia, które chcesz zobaczyć na miejscu.",
        title: "Zdjęcie na miejscu",
        close: "Zamknij aparat",
        hint: "Stań tam, skąd zrobiono zdjęcie. Przesuń zdjęcie jednym palcem, dwoma powiększ i obróć, aż nałoży się na miejsce.",
        starting: "Uruchamianie aparatu…",
        fade: "Przenikanie",
        divider: "Linia podziału",
        dividerHandle: "Przeciągnij, aby porównać dawniej i dziś",
        peek: "Przytrzymaj: dawniej",
        peekTitle: "Przytrzymaj, aby zobaczyć tylko zdjęcie",
        reset: "Resetuj",
        capture: "Zapisz porównanie",
        captured: "Zapisano porównanie.",
        captureFailed: "Nie udało się zapisać porównania: serwer zdjęcia na to nie pozwala.",
      },
    },
    menus: {
      hideMenus: "Ukryj menu: sama scena",
      showMenus: "Pokaż menu",
      look: "Wygląd",
      analysis: "Analiza",
      measure: "Pomiary",
      tools: "Narzędzia",
      story: "Opowieść",
      model: "Model",
      file: "Plik",
      settings: "Ustawienia i pomoc",
      more: "Więcej",
      close: "Zamknij",
    },
    variantAdd: {
      title: "Dodaj wariant rekonstrukcji",
      intro: "{file}, pokazany zamiast tego, co zastępuje. Zapisz jako .one4d, żeby go zachować.",
      name: "Nazwa tego wariantu",
      certainty: "Poziom pewności",
      certaintyNone: "Bez oceny",
      original: "Nazwa modelu w obecnej postaci",
      originalDefault: "Jak w modelu",
      replaces: "Co zastępuje w modelu",
      replacesHint: "Widoczne z modelem w obecnej postaci, ukryte przy tym wariancie. Nic nie zaznaczone: wariant jest dodatkiem.",
      add: "Dodaj wariant",
      place: "Położenie",
      placeFile: "Jak w pliku (układ współrzędnych modelu)",
      placeFit: "Dopasowany do tego, co zastępuje",
      adjust: "Potem dopasuj go ręcznie",
      target: "Czego to wariant",
      targetGroup: "Inna hipoteza: {what}",
      targetNew: "Wariant innej części modelu",
      group: "Nazwa tej części",
      groupPlaceholder: "np. Wieża",
      existingGroup: "Nazwa wariantów, które już są",
      groupPlaceholderExisting: "np. Dach",
      button: "Dodaj wariant z pliku",
    },
    variantPlace: {
      title: "Ustawianie „{name}”",
      open: "Ustaw na modelu…",
      move: "Przesuń",
      rotate: "Obróć",
      scale: "Skaluj",
      scaleValue: "Skala",
      units: "Plik w",
      unitsHint: "Jednostki pliku, model w metrach",
      fit: "Dopasuj do tego, co zastępuje",
      fitNone: "Niczego nie zastępuje: dodatek zostaje na swoim miejscu",
      reset: "Jak w pliku",
      done: "Gotowe",
    },
    compare: {
      title: "Porównaj",
      open: "Porównaj dwa warianty obok siebie",
      close: "Zamknij porównanie",
      years: "Porównaj dwa lata",
      left: "Lewa strona",
      right: "Prawa strona",
      divider: "Przeciągnij, aby porównać (strzałki przesuwają)",
      toSplit: "Obok siebie",
      toSplitHint: "Pokaż obie strony obok siebie",
      toSwipe: "Przesuwanie",
      toSwipeHint: "Pokaż obie strony w jednym widoku, z linią podziału",
      variantsGroup: "Warianty",
      timelineGroup: "Oś czasu",
      shadingGroup: "Cieniowanie",
      leftLighting: "Lewa strona: oświetlenie",
      rightLighting: "Prawa strona: oświetlenie",
      lightingCurrent: "Oświetlenie jak ustawione",
      lightingNoEnvironment: "Bez mapy otoczenia",
      lightingEnvironment: "Otoczenie: {name}",
      openLook: "Cieniowanie/oświetlenie obok siebie",
      variantsTitle: "Warianty rekonstrukcji",
      variantsGroupDefault: "Warianty",
      expand: "Pokaż warianty",
      collapse: "Ukryj warianty",
    },
    timeline: {
      title: "Oś czasu",
      year: "Rok",
      play: "Odtwórz (K)",
      pause: "Pauza (K)",
      previous: "Poprzedni punkt",
      next: "Następny punkt",
      speed: "Prędkość odtwarzania",
      collapse: "Zwiń oś czasu",
      expand: "Rozwiń oś czasu",
      about: "O tej osi czasu",
      documented: "Źródła",
      modelled: "Model",
      circa: "ok. {year}",
      bce: "{year} p.n.e.",
      source: "Źródło: {source}",
    },
    measurement: {
      title: "Pomiary",
      close: "Zamknij pomiary (kończy mierzenie i je czyści)",
      distance: "Odległość",
      angle: "Kąt",
      area: "Pole",
      dimensions: "Wymiary modelu",
      surface: "Pole powierzchni",
      volume: "Objętość",
      volumeNote: "Poprawna tylko dla zamkniętych siatek",
      perimeter: "Obwód",
      segments: "Odcinki: {count}",
      finish: "Zakończ",
      finishHint: "Zakończ bieżący pomiar (Enter)",
      clear: "Wyczyść",
      clearAll: "Wyczyść pomiary",
      modelUnit: "Jednostka modelu",
      unitLine: "Jednostka modelu: {unit} ({source})",
      unitImplausible: "Model ma {size} szerokości - czy jednostka jest poprawna?",
      unitUse: "Traktuj model jako narysowany w {unit}",
      unitKeep: "{unit} jest poprawne",
      displaySystem: "Pokazuj w",
      metric: "Metryczne",
      imperial: "Imperialne",
      unitSource: {
        user: "Twój wybór",
        manifest: "z manifestu",
        file: "z pliku",
        config: "ustawienia viewera",
        default: "domyślnie",
      },
      unitNames: {
        auto: "Automatycznie (manifest, plik lub metry)",
        m: "Metry",
        cm: "Centymetry",
        mm: "Milimetry",
        in: "Cale",
        ft: "Stopy",
      },
      hint: {
        distance: "Klikaj punkty na modelu, aby zmierzyć ścieżkę.",
        angle: "Kliknij punkt początkowy, wierzchołek i punkt końcowy.",
        area: "Klikaj narożniki obszaru; kliknij ponownie pierwszy punkt lub naciśnij Enter, aby go zamknąć.",
      },
    },
    clipping: {
      title: "Przekroje",
      toggleAxis: "Przekrój wzdłuż {axis}",
      position: "Położenie {axis}",
      flip: "Odwróć zachowaną stronę",
      fill: "Wypełnienie przekroju",
      planeColor: "W kolorze płaszczyzny",
      hatch: "Kreskowanie",
      box: "Pudełko przekroju",
      boxTitle: "Tnij każdą oś z obu stron: pudełko wokół tego, co chcesz zobaczyć",
      boxLow: "{axis}: druga ściana pudełka",
      boxValueTitle: "{axis}: pudełko od - do, od krawędzi modelu - wpisz obie wartości",
      alignFace: "Do ściany",
      alignFaceTitle: "Dotknij ściany modelu: płaszczyzna przekroju stanie przy niej, równolegle",
      removeFace: "Usuń płaszczyznę przy ścianie",
      facePosition: "Jak głęboko sięga płaszczyzna przy ścianie",
      faceValueTitle: "Jak głęboko za ścianą - wpisz wartość",
      export: "Rysunek (SVG)",
      splatsOnly: "Gaussian splaty nie mają powierzchni: są przecinane, bez wypełnienia, rysunku i płaszczyzny przy ścianie",
      exportTitle: "Pobierz przekrój wzdłuż ostatnio przesuniętej płaszczyzny jako rysunek z podziałką",
      sectionTitle: "Przekrój",
      ghost: "Pokaż odciętą część",
      valueTitle: "{axis}: od krawędzi modelu ({percent}% odcięte) - wpisz wartość",
      reset: "Resetuj",
    },
    contextMenu: {
      editMaterial: "Edytuj materiał „{name}”",
      aria: "Akcje",
      ask: "Zapytaj o ten element",
      hide: "Ukryj element",
      showHidden: "Pokaż ukryte elementy ({count})",
      focus: "Przybliż do tego punktu",
      reset: "Resetuj widok",
      showAll: "Pokaż wszystkie elementy",
      sameType: "Zaznacz wszystkie tego typu",
      sameTypeFound: "Elementów tego typu: {count}",
      isolate: "Pokaż tylko ten element",
      copyGuid: "Kopiuj GlobalId",
      guidCopied: "Skopiowano: {value}",
      measure: "Mierz od tego miejsca",
      annotate: "Dodaj adnotację tutaj",
      cut: "Przetnij poziomo tutaj",
      removeCuts: "Usuń przekroje",
      copyPoint: "Kopiuj współrzędne",
      pointCopied: "Skopiowano: {value}",
      copyFailed: "Nie udało się skopiować: {value}",
      finishMeasurement: "Zakończ pomiar",
      undoPoint: "Usuń ostatni punkt",
      cancelMeasurement: "Odrzuć pomiar",
      stopMeasuring: "Zakończ mierzenie",
      annotateFaces: "Dodaj adnotację do zaznaczonych ścian ({count})",
      clearFaces: "Wyczyść zaznaczenie",
      stopPicking: "Zakończ zaznaczanie ścian",
    },
    materials: {
      applySuggested: "Zastosuj",
      applyAllSuggested: "Zastosuj rodzaje podpowiedziane przez nazwy ({count})",
      suggested: "Nazwa podpowiada: {type}",
      title: "Materiały",
      unnamed: "Materiał {number}",
      empty: "Ten model nie ma materiałów do edycji (chmura punktów lub splaty).",
      showOriginal: "Pokaż materiały",
      filter: "Szukaj…",
      filterLabel: "Znajdź materiał po nazwie",
      reset: "Przywróć",
      resetHint: "Materiał taki, jak wczytany",
      presets: "Rodzaj materiału",
      group: {
        glass: "Szkło",
        wood: "Drewno",
        walls: "Ściany i kamień",
        metal: "Metal",
        other: "Inne",
      },
      preset: {
        glass: "Szkło",
        frostedGlass: "Szkło matowe",
        tintedGlass: "Szkło barwione",
        water: "Woda",
        lightWood: "Jasne drewno",
        darkWood: "Ciemne drewno",
        varnishedWood: "Drewno lakierowane",
        plaster: "Tynk",
        paintedWall: "Ściana malowana",
        concrete: "Beton",
        brick: "Cegła",
        sandstone: "Piaskowiec",
        marble: "Marmur",
        terracotta: "Terakota",
        ceramic: "Ceramika szkliwiona",
        steel: "Stal",
        aluminium: "Aluminium",
        iron: "Żelazo",
        brass: "Mosiądz",
        gold: "Złoto",
        copper: "Miedź",
        bronze: "Brąz",
        mirror: "Lustro",
        plastic: "Plastik",
        rubber: "Guma",
        fabric: "Tkanina",
        clay: "Glina",
        light: "Źródło światła",
      },
      keepTexture: "Zachowaj teksturę",
      properties: "Właściwości",
      field: {
        color: "Kolor",
        roughness: "Chropowatość",
        metalness: "Metaliczność",
        opacity: "Krycie",
        transmission: "Przezroczystość (szkło)",
        clearcoat: "Lakier",
        emissive: "Kolor świecenia",
        emissiveIntensity: "Siła świecenia",
        doubleSided: "Obie strony",
      },
      resetAll: "Przywróć wszystkie materiały",
      saveNote: "Zapisywane z ustawieniami modelu: Plik > Zapisz ustawienia.",
      shadingNote: "Włączony jest inny tryb cieniowania: zmiany widać przy oryginalnych materiałach.",
      picking: "Kliknij model… (Esc: anuluj)",
      pick: "Wskaż na modelu",
      count: "Materiały: {count}",
      edited: "zmieniony",
      meshes: "części: {count}",
      basedOn: "Rodzaj: {type}",
      editedCopy: "Zmieniony (oryginał zachowany)",
      asLoaded: "Jak wczytany",
    },
    performance: {
      heavy: "Model ciężki dla tego urządzenia ({triangles} mln trójkątów).",
      title: "Jakość renderowania",
      quality: {
        high: "Pełna jakość",
        balanced: "Zrównoważona",
        fast: "Szybka",
      },
      lowered: "Jakość renderowania: {quality}.",
      undo: "Cofnij",
      slow: "Widok się przycina (ok. {fps} klatek na sekundę).",
      offer: {
        balanced: "Zrównoważona: bez okluzji otoczenia, nieco mniej ostro na ekranach o wysokiej rozdzielczości.",
        fast: "Szybka: bez post-processingu, niższa rozdzielczość.",
      },
      lower: "Przełącz na: {quality}",
    },
    prepare: {
      badge: "{count} do poprawy",
      title: "Przygotuj do publikacji",
      intro: "Zanim ustawienia trafią do repozytorium i powstaną rendery: co by się w nich pokazało, a nie powinno.",
      recheck: "Sprawdź ponownie",
      next: "Dalej",
      fixed: "Poprawiono: {count}.",
      fixAll: "Popraw wszystko ({count})",
      passed: "W porządku: {count}",
      orientationHint: "Jego największe płaskie ściany są z boku, a nie na dole.",
      summary: {
        wait: "Czekam na model…",
        fix: "Do poprawy: {fixes} · wskazówki: {tips}",
        ready: "Gotowe do publikacji · wskazówki: {tips}",
      },
      guard: {
        save: "Przed zapisem: do poprawy {count}",
        preview: "Przed miniaturą: do poprawy {count}",
        thumbnails: "Przed renderami: do poprawy {count}",
        review: "Przejrzyj",
        continue: "Mimo to kontynuuj",
      },
      step: {
        frontNone: "Przód: strona, z której patrzy widok startowy (jeszcze nie zapisany: przód z pliku)",
        front: "Przód: strona, z której patrzy widok startowy ({angle}°)",
        save: "Zapisz ustawienia",
        saved: "Zapisano o {time}",
        changed: "Zmieniono od zapisu",
        unsaved: "Nie zapisano w tej sesji",
        thumbnails: "Wygeneruj rendery",
        thumbnailsNote: "Dziewięć widoków modelu, tak jak wygląda teraz",
        preview: "Wygeneruj miniaturę główną",
        previewNote: "Z bieżącego widoku",
      },
      fix: {
        suggested: "Zastosuj rodzaje",
        orientation: "Postaw pionowo",
        ground: "Postaw na ziemi",
        framing: "Wykadruj model",
        brighter: "Rozjaśnij",
        darker: "Przyciemnij",
        clipping: "Usuń przekroje",
        measurements: "Wyczyść",
        faces: "Wyczyść zaznaczenie",
        hide: "Ukryj",
        off: "Wyłącz",
        clearSelection: "Usuń podświetlenie",
        shading: "Oryginalne materiały",
        quality: "Pełna jakość",
        materials: "Otwórz materiały",
        metadata: "Raport walidacji",
      },
      check: {
        suggested: "Rodzaje materiałów z nazw: {count}",
        suggestedDetail: "Nazwy jak „szkło” czy „drewno” przy materiałach jeszcze nieruszonych: ich rodzaje jednym kliknięciem (cofniesz w Wygląd > Materiały).",
        loading: "Model jeszcze się wczytuje",
        loadingDetail: "Sprawdź ponownie, gdy pojawi się pełny model.",
        orientationOk: "Stoi pionowo",
        upsideDown: "Model wydaje się odwrócony do góry nogami",
        onSide: "Model wydaje się leżeć na boku",
        orientationDetail: "Jego płaska podstawa nie jest na dole. Oś w górę {axis} postawiłaby go pionowo.",
        orientationRotated: "Został obrócony ręcznie: sprawdź obrót.",
        groundOk: "Stoi na ziemi",
        floating: "Model unosi się nad ziemią",
        sunk: "Model sięga pod ziemię",
        groundDetail: "O {share} swojej wysokości.",
        framingOk: "Cały model jest w widoku",
        inside: "Widok jest wewnątrz modelu",
        insideDetail: "W porządku dla wnętrza; tak pokażą go zapisany widok startowy i miniatura.",
        cut: "Część modelu jest poza widokiem",
        small: "Model jest mały w widoku",
        cutDetail: "Ok. {percent} modelu jest ucięte w zapisanym widoku startowym i miniaturze.",
        smallDetail: "Zajmuje ok. {percent} widoku.",
        exposureOk: "Dobrze oświetlony",
        dark: "Model wygląda na zbyt ciemny",
        bright: "Model wygląda na zbyt jasny",
        exposureDetail: "Średnia jasność {percent}.",
        toolsOk: "Żadne narzędzie nie zostało włączone",
        toolDetail: "Byłoby widać to na renderach.",
        clipping: "Płaszczyzny przekroju tną model",
        measurements: "Na modelu są pomiary",
        faces: "Zaznaczone są ściany",
        transform: "Widoczne są uchwyty przesuwania / obrotu",
        lightTransform: "Widoczne są uchwyty światła",
        wireframe: "Włączona siatka (wireframe)",
        certainty: "Włączone są kolory poziomu pewności",
        selection: "Części są podświetlone",
        shading: "Cieniowanie: {mode}",
        shadingDetail: "Rendery pokażą ten tryb, a nie materiały.",
        weather: "Pogoda: {type}",
        weatherDetail: "Będzie widoczna na renderach; w porządku, jeśli to zamierzone.",
        quality: "Obniżona jakość renderowania: {quality}",
        qualityDetail: "Rendery miałyby niższą rozdzielczość i bez części efektów.",
        unitsLarge: "Czy jednostka jest dobra? Model ma {size}",
        unitsSmall: "Czy jednostka jest dobra? Model ma tylko {size}",
        unitsDetail: "Plik nie podaje swojej jednostki: ustaw ją w menu pomiarów - zależą od niej wymiary i słońce.",
        black: "Czarne materiały",
        invisible: "Niewidoczne materiały",
        heavy: "Ciężki dla telefonów",
        heavyDetail: "{triangles} mln trójkątów, tekstury do {texture} px: zoptymalizowana kopia z workera wczyta się szybciej.",
        metadata: "Metadane i prawa",
        metadataDetail: "Raport walidacji sprawdza tytuł, opis i licencję.",
      },
    },
    shortcuts: {
      title: "Sterowanie",
      mouse: "Mysz: przeciągnij, aby obracać, rolka - zoom, prawy przycisk - przesuwanie, prawy klik - akcje, przycisk wstecz - zamyka",
      keyboard: "Klawiatura: strzałki - obrót, Shift+strzałki - szybciej, Ctrl/Cmd+strzałki - przesuwanie, +/- - zoom, Spacja - auto-obrót, Esc - wstecz, Backspace - usuwa ostatni punkt pomiaru",
      touch: "Dotyk: szczypanie, aby przybliżyć, przeciągnij, aby obracać, dotknij i przytrzymaj, aby przesunąć, przytrzymaj palec - akcje, stuknięcie dwoma palcami lub gest wstecz - cofnij",
      dragAndDrop: "Lub przeciągnij i upuść model 3D w oknie viewer'a",
      helpButtonAria: "Pokaż podpowiedzi dotyczące obsługi",
      closeAria: "Zamknij",
    },
  },
  de: {
    menu: {
      actions: "Viewer-Aktionen",
      openActions: "Viewer-Aktionen öffnen",
      embed: "Einbetten",
      exitEmbed: "Einbettung beenden",
      openEmbedOptions: "Einbettungsoptionen öffnen",
      exitEmbedMode: "Einbettungsmodus beenden",
      shareView: "Ansicht teilen",
      copyShareView: "Link zur geteilten Ansicht kopieren",
      download: "Herunterladen",
      uploadModel: "Hochladen & konvertieren",
      openUploadPanel: "3D-Modell zur Konvertierung hochladen",
      openModelsPanel: "ExHUB - Modelle im Repository",
      openLocalFile: "Modelle auf diesem Gerät",
      openModels: "Modelle",
      openExampleManifests: "4D-Szenen",
      openAdminPanel: "Verwaltung (Benutzer, Pläne, Limits)",
      openLoginPanel: "Anmelden oder registrieren",
    },
    theme: {
      lightMode: "Hellmodus",
      darkMode: "Dunkelmodus",
      switchToLightMode: "Zu Hellmodus wechseln",
      switchToDarkMode: "Zu Dunkelmodus wechseln",
    },
    fullscreen: {
      mode: "Vollbildmodus",
      enter: "Vollbild",
      exit: "Vollbild beenden",
      exitMode: "Vollbildmodus beenden",
    },
    language: {
      label: "Sprache: Deutsch",
      switchToPolish: "Zu Polnisch wechseln",
      switchToEnglish: "Zu Englisch wechseln",
    },
    hints: {
      close: "Nicht jetzt",
      picking: "Fläche anklicken, Strg + Klick fügt weitere hinzu, Umschalt + Ziehen wählt einen Bereich",
      pickingSelected: "{count} Flächen ausgewählt · Enter: Anmerkung hinzufügen · Esc: leeren",
      pickingTouch: "Flächen antippen, um sie auszuwählen; erneutes Antippen hebt die Auswahl auf",
      pickingSelectedTouch: "{count} Flächen ausgewählt · Fläche antippen, um sie hinzuzufügen oder zu entfernen",
      pickingAnnotate: "Anmerkung hinzufügen",
      pickingClear: "Leeren",
      pickingSelect: "Wählen Sie mindestens eine Fläche aus, um eine Anmerkung hinzuzufügen.",
      clipping: "Ziehen Sie die aktive Schnittebene-Hilfe, um den Schnitt anzupassen",
    },
    controls: {
      enablePickingMode: "Auswahlmodus aktivieren",
      disablePickingMode: "Auswahlmodus deaktivieren",
      enableDistanceMeasurement: "Entfernungsmessung aktivieren",
      disableDistanceMeasurement: "Entfernungsmessung deaktivieren",
      selectedFaces: "Ausgewählte Flächen",
    },
    gui: {
      manifestPreview: "Manifest-Vorschau",
      on: "AN",
      off: "AUS",
      environmentMapNeutral: "Neutral",
      environmentMapSunny: "Sonnig",
      environmentMapStudio: "Studio",
      environmentMapGoldenHour: "Goldene Stunde",
      environmentMapBackground: "Als Hintergrund zeigen",
      environmentMapBlur: "Hintergrundunschärfe",
      transform: "Transformieren",
      annotateAdd: "Annotation hinzufügen",
      annotateImport: "Annotationen importieren",
      annotateExport: "Annotationen exportieren",
      enableClippingPlanesMode: "Schnittebenen",
      disableClippingPlanesMode: "Schnittebenen ausblenden",
      annotatePhotos: "Historische Fotos",
      mainMenu: "Hauptmenü",
      moveToolbar: "Werkzeugleiste verschieben",
      orbit: "Navigationsmodus",
      controls: "Steuerung",
      editor: "Editor",
      transform3dObject: "3D-Objekt transformieren",
      transformLight: "Licht transformieren",
      lightDirection: "Richtung",
      lightHeight: "Höhe",
      lightReset: "An das Modell anpassen",
      light: "Licht",
      keyLight: "Hauptlicht",
      lightPlacement: "Position",
      lightHandles: "Griffe",
      lightsNote: "Die hinzugefügten Lichter werden im exportierten Manifest gespeichert.",
      splatLighting: "Gaussian Splats",
      splatLightingEnabled: "Von den Lichtern beleuchtet",
      splatLightingStrength: "Stärke",
      splatLightingOcclusion: "Verdeckung",
      splatLightingVolume: "Beleuchtet über das Oberflächenvolumen des Uploads: Verdeckung und Schatten der Lichter, die welche werfen.",
      splatLightingNoVolume: "Beleuchtet über die Ausrichtung der Splats: kein Oberflächenvolumen für Verdeckung und Schatten (vom Worker beim Hochladen erzeugt).",
      keyLightStays: "Das Hauptlicht bleibt: stattdessen ausschalten",
      sceneLights: "Lichter der Szene",
      sceneCameras: "Kameras der Szene",
      camerasEmpty: "Noch keine Kameras: füge eine aus der aktuellen Ansicht hinzu.",
      cameraSwitch: "Wechseln",
      cameraPrevious: "Vorherige",
      cameraNext: "Nächste",
      addCameraFromView: "Kamera aus der aktuellen Ansicht",
      removeCamera: "Kamera entfernen",
      cameraLookThrough: "Hindurchsehen",
      cameraFromView: "Auf die aktuelle Ansicht setzen",
      cameraMakeStart: "Zur Startansicht machen",
      cameraStart: "Start",
      cameraLens: "Objektiv",
      cameraProjection: "Projektion",
      cameraTypePerspective: "Perspektivisch",
      cameraTypeOrthographic: "Orthografisch",
      cameraFov: "Sichtfeld",
      camerasNote: "Die Kameras werden im exportierten Manifest gespeichert; die erste ist die Startansicht.",
      addLight: "Licht hinzufügen",
      removeLight: "Licht entfernen",
      lightName: "Name",
      lightEnabled: "An",
      lightCastShadow: "Schatten",
      lightConeAngle: "Kegelwinkel",
      lightPenumbra: "Weicher Rand",
      lightTypeDirectional: "Gerichtetes Licht",
      lightTypePoint: "Punktlicht",
      lightTypeSpot: "Spotlicht",
      transformMode: "Transformationsmodus",
      directionalLight: "Gerichtetes Licht",
      ambientLight: "Umgebungslicht",
      ambient: "Ambient",
      lights: "Beleuchtung",
      cameraLight: "Kamera-Licht",
      backgroundColor: "Hintergrundfarbe",
      backgroundColorOuter: "Äußere Hintergrundfarbe",
      groundTitle: "Boden",
      ground: {
        contact: "Kontaktschatten",
        mirror: "Spiegel",
        grid: "Raster",
        turntable: "Drehteller",
        spotlight: "Spotlicht",
        dots: "Punktraster",
        studio: "Studio",
        livingroom: "Wohnzimmer",
        evening: "Abend",
        gallery: "Galerie",
        vitrine: "Vitrine",
        shelf: "Regal",
        desk: "Schreibtisch",
        terrace: "Terrasse",
      },
      groundSection: {
        surfaces: "Untergrund",
        rooms: "Raum",
      },
      groundRoom: {
        settings: "Raumeinstellungen",
        brightness: "Helligkeit",
        wallColor: "Wandfarbe",
        reset: "Eigenes Licht und Farben des Raums",
        surface: "Unterlage",
        surfaces: { own: "Wie im Raum", oak: "Eiche", walnut: "Nussbaum", marble: "Marmor", linen: "Leinen", concrete: "Beton", black: "Schwarzlack" },
        time: "Tageszeit",
        times: { morning: "Morgen", noon: "Mittag", dusk: "Dämmerung" },
        shadows: "Schatten des Objekts",
      },
      backgroundType: "Hintergrundtyp",
      clippingPlanes: "Schnittebenen",
      clippingFolder: "Schnittebenen",
      displayHelperX: "X-Hilfe anzeigen",
      displayHelperY: "Y-Hilfe anzeigen",
      displayHelperZ: "Z-Hilfe anzeigen",
      constantX: "Konstante X",
      constantY: "Konstante Y",
      constantZ: "Konstante Z",
      visible: "Sichtbarer Schnitt",
      materials: "Materialien",
      metadata: "Anmerkungen",
      saveProperties: "Eigenschaften speichern",
      saveClippingPlanes: "Schnitte",
      saveMeasurements: "Messungen",
      hierarchy: "Hierarchie",
      statistics: "Statistiken",
      validationReport: "Prüfbericht",
      clearSelectedFaces: "Ausgewählte Flächen löschen",
      clearSelectedHierarchy: "Ausgewählte Objekte abwählen",
      addAnnotations: "Anmerkungen hinzufügen",
      exportAnnotationsXml: "Anmerkungen XML exportieren",
      importAnnotationsXml: "Anmerkungen XML importieren",
      IIIFimport: "3IF importieren",
      IIIFexport: "IIIF exportieren",
      oneExport: "Als .one4d speichern",
      partAdd: "Teil aus Datei hinzufügen…",
      variantAdd: "Variante aus Datei hinzufügen…",
      oneUpload: ".one4d im Repositorium speichern",
      resetCameraPosition: "Kameraposition zurücksetzen",
      resetSettings: "Einstellungen zurücksetzen",
      saveSettings: "Einstellungen speichern",
      renderPreview: "Hauptvorschaubild ändern",
      generateThumbnails: "Vorschaubilder erzeugen",
      thumbnailsReasonAdmin: "Nur für Administratoren",
      thumbnailsReasonOwner: "Nur für den Eigentümer des Modells oder Administratoren",
      thumbnailsReasonUpload: "Nur für ins Repository hochgeladene Modelle",
      color: "Farbe",
      intensity: "Intensität",
      metalness: "Metallizität",
      emissive: "Emissiv",
      position: "Position",
      rotation: "Rotation",
      camera: "Kamera",
      performance: "Leistung",
      highPerformance: "Hohe Leistung",
      lowPower: "Niedriger Stromverbrauch",
      default: "Standard",
      none: "Keine",
      move: "Bewegen",
      rotate: "Drehen",
      upAxis: "Hochachse des Modells",
      upAxisYPlus: "Y oben (Standard)",
      upAxisYMinus: "Kopfüber (-Y oben)",
      upAxisZPlus: "Z oben",
      upAxisZMinus: "-Z oben",
      upAxisXPlus: "X oben",
      upAxisXMinus: "-X oben",
      scale: "Skalieren",
      target: "Ziel",
      local: "Lokal",
      global: "Global",
      linear: "Linear",
      gradient: "Farbverlauf",
      editMaterial: "Material bearbeiten",
      selectByMaterial: "nach Material auswählen",
      hideAdvancedEditor: "Erweiterten Editor ausblenden",
      showAdvancedEditor: "Erweiterten Editor anzeigen",
      showCredits: "Credits anzeigen",
      hideCredits: "Credits ausblenden",
      hierarchy: "Hierarchie",
      expand: "Werkzeugleiste erweitern",
      collapse: "Werkzeugleiste zusammenklappen",
      orthographicProjection: "Zur orthografischen Projektion wechseln",
      perspectiveProjection: "Zur perspektivischen Projektion wechseln",
      environmentMap: "Umgebungsmap",
      environmentMapToggle: "Umgebungsmap wechseln",
      rendering: "Rendering",
      toneMapping: "Tone Mapping",
      toneMappingNeutral: "Neutral",
      toneMappingLinear: "Linear",
      toneMappingNone: "Keins",
      exposure: "Belichtung",
      postprocessing: "Nachbearbeitung",
      antialiasing: "Kantenglättung",
      ambientOcclusion: "Umgebungsverdeckung (AO)",
      ambientOcclusionIntensity: "Stärke der Umgebungsverdeckung",
      rakingLight: "Streiflicht",
      rakingLightDirection: "Richtung",
      rakingLightHeight: "Höhe über der Oberfläche",
      rakingLightSweep: "Umlaufen lassen",
      antialiasingNone: "Keine",
      environmentMapIntensity: "Intensität der Umgebungsmap",
      environmentMapStyleNeutral: "Neutral",
      environmentMapStyleSunny: "Sonnig",
      environmentMapStyleStudio: "Studio",
      environmentMapStyleGoldenHour: "Goldene Stunde",
      enableWireframeMode: "Drahtgittermodus aktivieren",
      disableWireframeMode: "Drahtgittermodus deaktivieren",
      download: "Modell herunterladen",
      shading: "Schattierung",
      shadingOriginal: "Originalmaterialien",
      shadingStandard: "Standard (PBR)",
      shadingPhong: "Phong",
      shadingLambert: "Lambert",
      shadingToon: "Toon",
      shadingFlat: "Flache Schattierung (Flächen zeigen)",
      shadingClay: "Ton (ohne Textur)",
      shadingMatcap: "Matcap (Studio-Ton)",
      shadingNormals: "Normalen",
      shadingCustom: "Eigener Shader",
      shadingCustomVertex: "Vertex-Shader",
      shadingCustomFragment: "Fragment-Shader",
      shadingCustomApply: "Anwenden",
      shadingNote: "Die eigenen Materialien des Modells bleiben, wie sie sind: Originalmaterialien zeigt sie wieder.",
      shadingCustomReset: "Auf Standard zurücksetzen",
    },
    metadata: {
      modelDetails: "Modelldetails",
      iiifManifest: "IIIF-Manifest: in einen anderen IIIF-Viewer ziehen oder öffnen",
      metadata: "Metadaten",
      visualizedFile: "Visualisierte Datei",
      vertices: "Vertices",
      faces: "Flächen",
      summary: "{format} · {vertices} Vertices",
      title: "Titel",
      author: "Autor",
      authorAffiliation: "Autoren-Zugehörigkeit",
      license: "Lizenz",
      description: "Beschreibung",
      objectType: "Objekttyp",
      reconstructionAuthors: "Rekonstruktionsautoren",
      reconstructionPeriod: "Rekonstruktionsperiode",
      move: "Verschieben",
      close: "Schließen",
      synthetic: "Synthetische Daten",
      syntheticNote: "Diese Metadaten sind erfundene Beispieldaten.",
      fields: {
        label: "Titel",
        summary: "Zusammenfassung",
        requiredStatement: "Namensnennung",
        rights: "Lizenz",
        provider: "Anbieter",
        homepage: "Webseite",
        navDate: "Datum",
      },
    },
    manifesto: {
      source: "Manifesttyp",
      refreshExamples: "Beispielliste aktualisieren",
      invalidUrl: "Bitte geben Sie eine gültige Manifest-URL ein.",
      invalidJson: "Bitte geben Sie einen gültigen Manifest-JSON-Text ein.",
      scene: "Szene",
      sceneNumber: "Szene {number}",
      scenes: "Szenen",
      hideScenes: "Szenen ausblenden",
      camera: "Kamera",
      cameraNumber: "Kamera {number}",
      treeView: "Baum",
      jsonView: "JSON",
      expandAll: "Alle aufklappen",
      collapseAll: "Alle zuklappen",
      treeItems: "{count} Elemente",
      treeItem: "{count} Element",
      treeKey: "{count} Schlüssel",
      treeKeys: "{count} Schlüssel",
      treeEditHint: "Zum Bearbeiten klicken, Enter bestätigt, Esc bricht ab",
      retargetTitle: "Diese Einstellungen für ein anderes Modell verwenden",
      retargetHint: "Licht, Rendering und Schattierung bleiben; Annotationen, Vorschaubilder, die Zeitleiste und die Schnittebenen gehören zum aktuellen Modell und werden weggelassen.",
      retargetPlaceholder: "Modell-URL (GLB, glTF, OBJ, ...)",
      retargetKeepCamera: "Kamera beibehalten",
      retargetApply: "Anwenden",
      retargetInvalidUrl: "Geben Sie die URL eines Modells ein.",
      retargetNoModel: "Es ist kein Modell geladen, dessen Einstellungen verwendet werden könnten.",
      retargetDone: "Einstellungen auf {model} angewendet. Das neue Manifest steht im Textfeld.",
    },
    iiif: {
      loader: "IIIF-Loader",
      collapse: "Zusammenklappen",
      expand: "Erweitern",
      manifest: "IIIF-Manifest",
      loadFromUrl: "Von URL laden",
      loadFromText: "Von Text laden",
      manifestUrlPlaceholder: "https://example.org/iiif/manifest.json",
      manifestTextPlaceholder: "IIIF-Manifest-JSON hier einfügen...",
      invalidUrl: "Bitte geben Sie eine gültige IIIF-Manifest-URL ein.",
      invalidJson: "Bitte geben Sie einen gültigen IIIF-JSON-Text ein.",
      optionModelPositionScale: "Modellposition und -skalierung",
      optionModelOrigin: "Modellursprung",
      optionModelOriginBg: "Modellursprung mit Hintergrundfarbe",
      optionModelPosition: "Modellposition",
      optionImageAlbum: "Bilder als Satz: Deep Zoom, TIFF (Presentation 3, localhost)",
      optionP4Local: "Kamera, Lichter und Kommentare (localhost)",
      optionCamera: "Positionierte Kamera",
      optionLights: "Lichter mit Farben und Intensitäten",
      optionComments: "Kommentare mit eigenen Ansichten",
    },
    aim3if: {
      loader: "AIM3D-Loader",
      collapse: "Zusammenklappen",
      expand: "Erweitern",
      modelConfig: "Modellkonfiguration",
      loadFromUrl: "Von URL laden",
      loadFromText: "Von Text laden",
      manifestUrlPlaceholder: "https://example.org/aim3d/manifest.json",
      manifestTextPlaceholder: "AIM3D-Manifest-JSON hier einfügen...",
      optionDefault: "Standardkonfiguration",
      optionBoxLocal: "Box (localhost)",
      optionWolpaLocal: "Synagoge Wolpa (localhost)",
      optionWolpaLocalCeiling: "Synagoge Wolpa - Deckenansicht (localhost)",
      optionWolpaGoldenHour: "Synagoge Wolpa - goldene Stunde, ACES (localhost)",
      optionWolpaStudio: "Synagoge Wolpa - Studio, AgX (localhost)",
      optionWolpaNight: "Synagoge Wolpa - nächtliche Strahler, Reinhard (localhost)",
      optionWolpaNightTour: "Synagoge Wolpa - Nacht, Anmerkungen und Führung (localhost)",
      optionWolpaCertainty: "Synagoge Wolpa - Grad der Gewissheit (localhost)",
      optionWolpaToon: "Synagoge Wolpa - Toon-Shading (localhost)",
      optionWolpaOvercast: "Synagoge Wolpa - bewölkt, Lambert, Cineon (localhost)",
      optionWolpaClayAo: "Synagoge Wolpa - Ton, Umgebungsverdeckung (localhost)",
      optionWolpaRaking: "Synagoge Wolpa - Streiflicht, umlaufend, Ton (localhost)",
      optionWolpaRakingTexture: "Synagoge Wolpa - Streiflicht auf den Texturen (localhost)",
      optionWolpaMatcap: "Synagoge Wolpa - Matcap, Studio-Ton (localhost)",
      optionWolpaFlat: "Synagoge Wolpa - flache Schattierung, Flächen sichtbar (localhost)",
      optionWolpaNormals: "Synagoge Wolpa - Oberflächennormalen (localhost)",
      optionWolpaContours: "Synagoge Wolpa - eigener Shader: Höhenlinien (localhost)",
      optionWolpa4D: "Synagoge Wolpa - 4D-Zeitleiste: Alterung 1730-1936 (localhost)",
    },
    localPreview: {
      loadExampleModel: "Modelle",
      noExampleModel: "Modell wählen",
      currentScene: "Szene: {name}",
    },
    panelDock: {
      title: "Offene Panels",
      fold: "tippen zum Einklappen",
      busy: "läuft",
    },
    toolPanel: {
      move: "Panel verschieben (Doppeltipp: andocken)",
      minimize: "Panel minimieren",
      resizeSheet: "Ziehen ändert die Höhe, Tippen: höher oder niedriger",
      restore: "Panel wiederherstellen",
      close: "Panel schließen",
      fold: "Panel einklappen (die wichtigste Einstellung bleibt)",
      unfold: "Panel ausklappen",
    },
    pageHeader: {
      toggle: "Modelle, Dateien und Konto",
    },
    gallery: {
      label: "Ansichten des Modells",
      dialog: "Bildbetrachter",
      open: "Ansicht {number} öffnen: {label}",
      openPlain: "Ansicht {number} öffnen",
      previous: "Vorherige Ansicht",
      next: "Nächste Ansicht",
      close: "Schließen (Esc)",
      top: "Draufsicht",
      show: "Ansichten einblenden",
      hide: "Ansichten ausblenden",
      view: "Ansicht {number}",
      zoomReset: "Zoom zurücksetzen",
      hint: "Mausrad oder zwei Finger: Zoom · Doppelklick: Detail · Pfeiltasten: blättern",
    },
    credits: {
      title: "Credits",
      close: "Schließen",
      changelog: "Änderungsprotokoll",
    },
    introOverlay: {
      button: "Intro",
    },
    bugReport: {
      button: "Fehler melden",
      title: "Fehler melden",
      description: "Was ist schiefgelaufen? Was haben Sie kurz davor getan?",
      email: "E-Mail (optional, für Rückfragen)",
      includeDiagnostics: "Technische Details anhängen (Gerät, Browser, Modell, letzte Fehler)",
      privacy: "Die Meldung geht nur an die Entwickler des Viewers.",
      send: "Meldung senden",
      cancel: "Abbrechen",
      sent: "Danke - die Meldung wurde gesendet.",
      failed: "Die Meldung konnte nicht gesendet werden. Bitte später erneut versuchen.",
    },
    embedPanel: {
      title: "Einbettungsoptionen",
      closeAria: "Einbettungsoptionen schließen",
      modelUrl: "Modell-URL",
      modelUrlPlaceholder: "/examples/box.glb",
      entityId: "Entitäts-ID",
      theme: "Thema",
      themeDark: "Dunkel",
      themeLight: "Hell",
      autoRotateSpeed: "Rotationsgeschwindigkeit",
      cameraPosition: "Position",
      cameraTarget: "Ziel",
      cameraVectorPlaceholder: "x,y,z",
      fov: "FOV",
      autoRotate: "Auto-Rotation",
      disableInteraction: "Interaktion deaktivieren",
      hideActionMenu: "Aktionsmenü ausblenden",
      hideMetadata: "Metadaten ausblenden",
      presentationMode: "Präsentationsmodus",
      useCurrentCamera: "Aktuelle Kamera",
      useCurrentCameraHint: "Die Kamera des Viewers hinter diesem Fenster",
      resetFromViewer: "Zurücksetzen",
      resetFromViewerHint: "Alle Optionen so, wie der Viewer sie hat",
      copyUrl: "URL kopieren",
      copyIframe: "Iframe kopieren",
      sectionModel: "Modell",
      sectionLook: "Darstellung",
      sectionCamera: "Kamera",
      sectionBehaviour: "Verhalten",
      language: "Sprache",
      languageAuto: "Standard des Viewers",
      aspect: "Seitenverhältnis",
      vectorHint: "Alle drei Zahlen angeben oder keine",
      fovHint: "FOV: eine Zahl von 1 bis 179",
      reload: "Vorschau neu laden",
      openTab: "In neuem Tab öffnen",
      noSource: "Eine Modell-URL oder Entitäts-ID ist nötig: ein Modell von diesem Gerät ist nicht im Web.",
      embedUrl: "Einbettungs-URL",
      iframeCode: "Iframe-Code",
      preview: "Vorschau",
      previewTitle: "Einbettungsvorschau",
    },
    uploadPanel: {
      username: "Benutzername",
      password: "Passwort",
      login: "Anmelden",
      logout: "Abmelden",
      register: "Registrieren",
      showPassword: "Passwort anzeigen",
      hidePassword: "Passwort verbergen",
      limitsUploads: "Uploads",
      limitsHour: "{used}/{limit} in dieser Stunde",
      limitsDay: "{used}/{limit} heute",
      limitsStorage: "Speicher: {used}/{limit} MB",
      limitsModels: "Modelle: {used}/{limit}",
      limitRateHour: "Upload-Limit erreicht ({limit} pro Stunde). Versuchen Sie es in {minutes} Min. erneut.",
      limitRateDay: "Tägliches Upload-Limit erreicht ({limit} pro Tag). Versuchen Sie es in {minutes} Min. erneut.",
      limitConcurrent: "Es werden bereits {limit} Modell(e) konvertiert. Warten Sie, bis sie fertig sind.",
      limitStorage: "Speicherlimit erreicht ({limit} MB). Löschen Sie ein Modell, um Platz freizugeben.",
      limitModels: "Modell-Limit erreicht ({limit}). Löschen Sie ein Modell, um ein neues hochzuladen.",
      title: "Modell hochladen & konvertieren",
      closeAria: "Upload-Panel schließen",
      fileLabel: "3D-Modelldatei",
      urlLabel: "…oder ein Link zur Datei",
      urlPlaceholder: "https://example.org/model.glb",
      urlInvalid: "Gib einen vollständigen Link ein, der mit https:// oder http:// beginnt.",
      urlNoFile: "Der Link muss auf eine Modelldatei zeigen, z. B. …/model.glb.",
      chooseFileOrUrl: "Wähle eine Datei oder füge einen Link dazu ein.",
      severalFiles: "Wähle ein Modell oder GLB/glTF-Dateien mit den Texturen, auf die sie verweisen.",
      resourcesMissing: "{model} verweist auf nicht gewählte Dateien ({count}): {names}. Wähle sie zusammen mit dem Modell oder lade ein ZIP mit beiden hoch.",
      downloading: "Datei wird heruntergeladen...",
      urlFetchError: "Der Link konnte nicht importiert werden: {reason}",
      urlUnsupported: "Dieses Repository kann nicht aus Links importieren.",
      formatsHint: "Unterstützt: abc, dae, fbx, obj, ply, stl, wrl, x3d, ifc, blend, gml, glb, usd/usda/usdc/usdz, step/stp, iges/igs, 3mf, skp (SketchUp), gltf, 3ds, pcd, xyz, amf, kmz, vox, lwo, Punktwolken las/laz/e57, Gaussian Splats spz/splat/ksplat/sog/rad, Bildstapel (Leica .lif, TIFF / OME-TIFF / Zeiss LSM oder ein .zip mit TIFF-, PNG-, JPEG- oder BMP-Schnitten, NRRD, NIfTI .nii/.nii.gz oder .hdr + .img (auch Analyze 7.5) in einem .zip, MetaImage .mha/.mhd, MRC .mrc/.rec, Volume Graphics .vgi oder Nikon .xtekct mit ihrer .vol in einem .zip, DICOM .dcm oder ein .zip einer Serie, Zeiss .czi, Imaris .ims) oder ein .zip-Archiv mit einer dieser Dateien. STEP/IGES, 3MF, SketchUp und USD werden zu GLB konvertiert; die Gruppe gltf … lwo wird unverändert und ohne Vorschaubilder hochgeladen; Punktwolken (und .ply ohne Flächen) werden zu gestreamten 3D Tiles, außer einer .ply mit Gaussian Splats, die so gezeigt wird, wie sie hochgeladen wurde.",
      submit: "Hochladen & konvertieren",
      uploading: "Wird hochgeladen...",
      private: "Privat",
      privateHint: "Nur du und Admins sehen es in der Modellliste; wer den Link hat, kann es trotzdem öffnen.",
      tooLargeWorker: "Der Server hat die Datei abgelehnt: {reason}",
      tooLargeCloudflare: "Die Datei ist größer, als Cloudflare durchlässt (100 MB in den Free- und Pro-Tarifen), und hat den Server nie erreicht.",
      tooLargeProxy: "Ein Proxy vor dem Server hat die Datei als zu groß abgelehnt (nginx client_max_body_size).",
      unsupportedFormat: "Nicht unterstütztes Dateiformat: .{ext}",
      webglUnavailable: "WebGL ist in Ihrem Browser nicht verfügbar. Aktivieren Sie die Hardwarebeschleunigung oder aktualisieren Sie Ihre Grafiktreiber.",
      uploadError: "Upload oder Konvertierung fehlgeschlagen. Bitte erneut versuchen.",
    },
    loginPanel: {
      turnstileError: "Die Prüfung hat nicht funktioniert. Laden Sie die Seite neu oder versuchen Sie es gleich noch einmal.",
      turnstileUnavailable: "Die Prüfung konnte nicht geladen werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
      turnstilePending: "Bestätigen Sie zuerst, dass Sie kein Roboter sind.",
      changePassword: "Passwort ändern",
      changePasswordTitle: "Passwort ändern",
      changePasswordConfirm: "Passwort ändern",
      changePasswordNote: "Hier bleibst du angemeldet; auf anderen Geräten wirst du abgemeldet.",
      currentPassword: "Aktuelles Passwort",
      newPassword: "Neues Passwort",
      repeatPassword: "Neues Passwort wiederholen",
      newPasswordMissing: "Gib ein neues Passwort ein.",
      passwordsDiffer: "Die beiden neuen Passwörter stimmen nicht überein.",
      forgotPassword: "Passwort vergessen?",
      forgotTitle: "Passwort zurücksetzen",
      forgotIntro: "Gib deinen Benutzernamen oder deine E-Mail-Adresse ein. Wir senden einen Link zum Festlegen eines neuen Passworts an die Adresse des Kontos.",
      forgotIdentifier: "Benutzername oder E-Mail",
      forgotIdentifierMissing: "Gib deinen Benutzernamen oder deine E-Mail-Adresse ein.",
      forgotConfirm: "Link senden",
      forgotSent: "Falls das Konto existiert, wurde ein Link an seine E-Mail-Adresse gesendet. Er ist eine Stunde gültig.",
      resetTitle: "Neues Passwort festlegen",
      resetConfirm: "Passwort speichern",
      resetDone: "Passwort geändert. Melde dich als {user} mit dem neuen Passwort an.",
      acceptTerms: "Ich stimme den {terms} und der {privacy} zu. Anstößige Inhalte und missbräuchliche Nutzer werden nicht geduldet.",
      acceptTermsRequired: "Um dich zu registrieren, stimme den Nutzungsbedingungen zu.",
      deleteTitle: "Konto löschen",
      deleteIntro: "Das Konto {user} in diesem Repository wird sofort und endgültig gelöscht. Das kann nicht rückgängig gemacht werden. Gelöscht werden:",
      deleteWhatAccount: "Benutzername, E-Mail-Adresse und Passwort",
      deleteWhatModels: "alle hochgeladenen Modelle mit ihren konvertierten Dateien und Vorschaubildern",
      deleteWhatPlan: "der mit dem Konto verknüpfte App-Tarif",
      deleteSubscriptionNote: "Ein Abo wird durch das Löschen des Kontos nicht gekündigt: Es gehört zu deiner Apple-ID oder deinem Google-Konto. Kündige es gegebenenfalls zuerst in den Abo-Einstellungen des Stores. Käufe lassen sich auf diesem Gerät später wiederherstellen.",
      deletePassword: "Gib zur Bestätigung dein Passwort ein",
      deletePasswordMissing: "Gib dein Passwort ein.",
      deleteConfirm: "Konto löschen",
      title: "Konto",
      closeAria: "Kontobereich schließen",
      notRequired: "Konten sind auf diesem Server nicht aktiviert.",
      openSignedIn: "Angemeldet als {user}",
      planTitle: "In der App gekaufter Tarif",
    },
    modelsPanel: {
      reportAria: "{name} melden oder den Hochladenden blockieren",
      reportTitle: "Melden oder blockieren",
      reportIntro: "„{name}“ den Moderatoren dieses Repositorys melden. Sie prüfen Meldungen innerhalb von 24 Stunden und entfernen Inhalte, die gegen die Nutzungsbedingungen verstoßen.",
      reportReason: "Grund",
      reportReason_offensive: "Anstößig oder unangemessen",
      reportReason_sexual: "Sexuelle Inhalte",
      reportReason_violence: "Gewalt oder gefährliche Inhalte",
      reportReason_hate: "Hassrede oder Belästigung",
      reportReason_copyright: "Urheberrechtsverletzung",
      reportReason_spam: "Spam oder irreführend",
      reportReason_other: "Etwas anderes",
      reportDetails: "Details (optional)",
      reportBlock: "{user} auch blockieren: alle Modelle dieser Person auf diesem Gerät ausblenden",
      reportSend: "Melden",
      reportError: "Die Meldung konnte nicht gesendet werden. Versuche es später erneut.",
      block: "Blockieren",
      blockConfirm: "{user} blockieren? Die Modelle werden auf diesem Gerät ausgeblendet. Unter der Liste kannst du die Blockierung aufheben.",
      blockedUsers: "Blockierte Nutzer: {count} ({models} Modelle ausgeblendet) - verwalten",
      blockedTitle: "Blockierte Nutzer",
      blockedIntro: "Modelle dieser Nutzer sind auf diesem Gerät ausgeblendet. Hebe die Blockierung auf, um sie wieder zu sehen.",
      blockedNone: "Keine blockierten Nutzer.",
      blockedDone: "Fertig",
      unblock: "Blockierung aufheben",
      underReview: "Gemeldet - für andere ausgeblendet, bis es geprüft ist",
      oneFormat: "The-One-Container (.one4d): das Modell mit seiner Szene in einer Datei",
      title: "ExHUB",
      closeAria: "Modell-Panel schließen",
      empty: "Noch keine zuvor generierten Modelle.",
      loadError: "Vorherige Modelle konnten nicht geladen werden.",
      deleteAria: "{name} löschen",
      makePrivate: "{name} privat machen - nur du und Admins sehen es in dieser Liste",
      makePublic: "{name} ist privat - allen zeigen",
      deleteConfirm: '"{name}" löschen? Dadurch werden das konvertierte Modell und seine Renderings dauerhaft entfernt.',
      deleteAction: "Löschen",
      deleteCancel: "Abbrechen",
      repositoryLabel: "Repository-Adresse",
      repositorySave: "Verbinden",
      exhub: "ExHUB",
      repositoryChoose: "Repository",
      repositoryAdd: "Repository über seine Adresse hinzufügen",
      repositoryRemove: "Dieses Repository entfernen",
      noRepository: "Geben Sie die Repository-Adresse ein, um seine Modelle zu durchsuchen.",
      saveOffline: "{name} auf diesem Gerät behalten",
      savedOffline: "{name} ist auf diesem Gerät",
      offline: "Keine Internetverbindung. Modelle auf diesem Gerät funktionieren weiterhin.",
      unreachable: "Das Repository antwortet nicht. Modelle auf diesem Gerät funktionieren weiterhin.",
    },
    modelMetadata: {
      title: "Modell beschreiben",
      oneCoarse: "Eine leichte erste Stufe hinzufügen (öffnet in Sekunden; das volle Modell lädt dahinter nach)",
      oneCoarseHint: "Hier erzeugt, aus Geometrie und Texturen des Modells: bei einem großen Modell dauert das etwas.",
      editTitle: "Metadaten des Modells bearbeiten",
      intro: "Mit * markierte Felder sind Pflicht. Typ, Ort, Datum und Einheit helfen auch, Maßstab und Beleuchtung des Modells zu wählen.",
      choose: "Auswählen...",
      notSpecified: "Nicht angegeben",
      unitUnknown: "Unbekannt",
      unitHint: "Was eine Einheit der Datei misst - für den Maßstab.",
      datePlaceholder: "z. B. 1890, 15. Jh., 2024-05-12",
      copyrightPlaceholder: "z. B. © 2024 Museum ...",
      locationPlaceholder: "z. B. Krakau, Wawel",
      required: "Geben Sie den Namen ein und wählen Sie den Typ.",
      cancel: "Abbrechen",
      save: "Speichern",
      upload: "Hochladen & konvertieren",
      edit: "Metadaten bearbeiten",
      add: "Metadaten hinzufügen",
      editAria: "Metadaten bearbeiten: {name}",
      saveError: "Die Metadaten konnten nicht gespeichert werden: {reason}",
      unsupported: "dieses Repositorium speichert keine Metadaten",
      fields: {
        name: "Name",
        type: "Typ",
        author: "Autor",
        copyright: "Urheberrecht",
        license: "Lizenz",
        date: "Datum",
        location: "Ort",
        unit: "Modelleinheit",
        description: "Beschreibung",
      },
      types: {
        building: "Gebäude / Architektur",
        interior: "Innenraum",
        urban: "Stadt / Siedlung",
        site: "Fundstätte / Landschaft",
        object: "Objekt / Artefakt",
        sculpture: "Skulptur / Bauteil",
        other: "Sonstiges",
      },
      licenses: {
        "public-domain": "Gemeinfrei",
        "all-rights-reserved": "Alle Rechte vorbehalten",
      },
      units: { m: "Meter", cm: "Zentimeter", mm: "Millimeter", in: "Zoll", ft: "Fuß", "µm": "Mikrometer" },
    },
    modelsMeta: {
      uploadedBy: "Hochgeladen von",
      private: "Privat: nur der Besitzer und Admins sehen es in dieser Liste",
      uploaded: "Hochgeladen",
      saved: "Gespeichert",
      size: "Größe",
    },
    libraryPanel: {
      title: "Modelle auf diesem Gerät",
      closeAria: "Schließen",
      browse: "Dateien durchsuchen…",
      empty: "Noch keine Modelle auf diesem Gerät.",
      fromRepository: "Aus dem Repository",
      fromDevice: "Von diesem Gerät",
      deleteAria: "{name} von diesem Gerät entfernen",
      deleteConfirm: '"{name}" von diesem Gerät entfernen?',
      deleteAction: "Entfernen",
    },
    modelsSource: {
      aria: "Woher die Modelle stammen",
      local: "Auf dem Gerät",
      remote: "ExHUB",
      examples: "4D-Szenen",
    },
    examplesPanel: {
      title: "4D-Szenen",
      closeAria: "Schließen",
      aim3d: "AIM3D-Manifeste",
      iiif: "IIIF-Manifeste",
      bundled: "In der App, funktioniert offline",
      online: "Benötigt eine Internetverbindung",
      thumbnails: "Im Manifest gespeicherte Vorschaubilder: {count}",
      refresh: "Aktualisieren",
      search: "Szenen durchsuchen",
      searchPlaceholder: "Szenen suchen...",
      filterAria: "Nur Szenen zeigen mit",
      clearFilter: "Zurücksetzen",
      noMatch: "Keine Szene passt.",
    },
    ai: {
      disclaimer: "Von KI erstellt - bitte prüfen, bevor Sie sich darauf verlassen.",
      thinking: "Der KI-Assistent sieht es sich an...",
      offline: "Der KI-Assistent ist nicht erreichbar.",
      failed: "Der KI-Assistent konnte nicht antworten.",
      timeout: "Die KI-Antwort hat zu lange gedauert. Erneut versuchen oder enger fragen.",
      unavailable: "Der KI-Assistent ist vorübergehend nicht verfügbar.",
      rateLimited: "KI-Anfragelimit erreicht. Bitte später erneut versuchen.",
      locked: "Im Business-Tarif verfügbar",
      validation: {
        explain: "Verständlich erklären (KI)",
        explainHint: "Sendet den Prüfbericht des Modells (nicht das Modell) an den KI-Assistenten.",
        title: "Von KI erklärt",
        fix: "Was zu tun ist: ",
      },
      ifc: {
        toggle: "Gebäudemodell fragen (KI)",
        title: "Modell fragen",
        placeholder: "z. B. tragende Wände im 2. OG",
        ask: "Fragen",
        hint: "Die Frage und eine Übersicht der Eigenschaftsnamen (nicht das Modell) gehen an den KI-Assistenten. Er erstellt einen Filter; der Viewer wendet ihn auf die echten Daten an.",
        examples: "Beispiele",
        example1: "Alle Fenster",
        example2: "Tragende Wände",
        example3: "Gesamtfläche der Decken",
        found: "{count} Element(e) gefunden",
        noneFound: "Kein Element passt.",
        notUnderstood: "Das lässt sich aus den Eigenschaften des Modells nicht beantworten.",
        aggregate: {
          count: "Anzahl: {value}",
          sum: "Summe {property}: {value}",
          average: "Mittelwert {property}: {value}",
          min: "Minimum {property}: {value}",
          max: "Maximum {property}: {value}",
        },
        missingValues: "{count} passende(s) Element(e) ohne {property}.",
        filter: "Filter",
        show: "Hervorheben",
        isolate: "Nur diese zeigen",
        hide: "Diese ausblenden",
        reset: "Alle zeigen",
        list: "Elemente",
        close: "Schließen",
        noData: "Dieses Modell hat keine IFC-Eigenschaften.",
        selection: "Bezogen auf: {element}",
        clearSelection: "Zum ganzen Modell fragen",
        selectionExample1: "Elemente wie dieses",
        selectionExample2: "Elemente dieses Typs in diesem Geschoss",
        selectionExample3: "Wie viele Elemente dieses Typs gibt es?",
      },
      variants: {
        describe: "Vergleichen und Paradaten prüfen (KI)",
        describeHint: "Sendet Texte, Quellen, Gewissheitsgrade und Messwerte der Varianten (nicht das Modell) an den KI-Assistenten.",
        title: "Varianten von KI verglichen",
        differences: "Unterschiede",
        paradata: "Prüfung der Paradaten",
        status: { ok: "Dokumentiert", incomplete: "Unvollständig", inconsistent: "Widersprüchlich" },
        suggestions: "Vorschläge: ",
      },
    },
    manifestPreview: {
      title: "Manifest-Vorschau",
      copy: "JSON kopieren",
      refresh: "Aus dem aktuellen Stand neu erstellen",
      noModel: "Öffne ein Modell, um sein Manifest zu sehen.",
    },
    validationReport: {
      title: "Prüfbericht",
      download: "Bericht herunterladen (JSON)",
      refresh: "Erneut prüfen",
      close: "Schließen",
      checking: "Wird geprüft...",
      noModel: "Öffnen Sie ein Modell, um es zu prüfen.",
      passed: "{passed}/{total}",
      passedLabel: "bestanden",
      ready: "Bereit",
      mostlyReady: "Fast bereit",
      notReady: "Nicht bereit",
      readyHint: "Alle Prüfungen bestanden: Modell und Manifest sind bereit zur öffentlichen Nachnutzung.",
      mostlyReadyHint: "Das Modell kann veröffentlicht werden. Prüfen Sie zuerst die übrigen Punkte.",
      notReadyHint: "Einige Werte sind nicht verwendbar. Beheben Sie die Fehler vor der Veröffentlichung.",
      pass: "Bestanden",
      review: "Prüfen",
      fail: "Fehler",
      notSet: "Nicht gesetzt",
      notChecked: "Nicht geprüft",
      notSetHint: "Das Manifest setzt dies noch nicht.",
      noIssues: "Keine Hinweise.",
      moreIssues: "...und {count} weitere (Bericht herunterladen)",
      modelCheck: "Prüfung der Modelldatei (glTF-Validator)",
      modelCheckHint: "Ist die Modelldatei gültiges glTF, das in allen Browsern funktioniert?",
      modelNotChecked: "Nur vom Upload-Worker konvertierte Modelle werden geprüft.",
      validatorMissing: "Auf dem Worker ist kein glTF-Validator installiert.",
      errorsCount: "{count} Fehler",
      warningsCount: "{count} Warnung(en)",
      details: "Details",
      file: "Datei",
      fileSize: "Dateigröße",
      triangles: "Dreiecke",
      vertices: "Eckpunkte",
      materials: "Materialien",
      textures: "Größte Textur",
      size: "Abmessungen",
      generator: "Erstellt mit",
      attributes: "Manifest-Attribute",
      attributesValue: "{count} geprüft: {errors} Fehler, {warnings} Warnungen, {unknown} unbekannt",
      features: {
        materials: "Materialien",
        measurements: "Messungen",
        model: "3D-Modell",
        metadata: "Beschreibende Metadaten",
        rights: "Rechte und Namensnennung",
        annotations: "Annotationen",
        camera: "Kameraansicht",
        lights: "Lichter",
        "raking-light": "Streiflicht",
        clipping: "Schnittebenen",
        timeline: "4D-Zeitleiste",
        variants: "Rekonstruktionsvarianten",
        compare: "Vergleichsansicht",
        photos: "Historische Fotos",
        image: "Bildwerkzeuge",
        audio: "Audio-Ansicht und Wiedergabe",
        sounds: "Klänge und Erzählung",
        data: "Live-Daten",
        location: "Geografische Lage",
        sun: "Sonnenstudie",
        weather: "Wetter",
        certainty: "Grad der Gewissheit",
        thumbnails: "Vorschaubilder",
        transform: "Modelltransformation und Schattierung",
        rendering: "Rendering und Umgebung",
        tour: "Führung",
        settings: "Viewer-Einstellungen",
        manifest: "IIIF-Struktur",
      },
      hints: {
        model: "Zeigt das Manifest ein Modell mit gültiger URL und gültigem Format?",
        metadata: "Sind Titel, Zusammenfassung und Metadaten in allen Sprachen ausgefüllt?",
        rights: "Sind Lizenz (rights) und Namensnennung (requiredStatement) gesetzt?",
        annotations: "Haben die Annotationen einen Inhalt und ein Ziel in dieser Szene?",
        manifest: "Stimmen IDs, Typen und die IIIF-Struktur?",
      },
    },
    // Plan names (admin and account panels); an app build adds the rest.
    legal: {
      terms: "Nutzungsbedingungen",
      privacy: "Datenschutzerklärung",
    },
    plans: {
      accountDelete: "Konto und Daten löschen",
      accountDeleteInfo: "Was gelöscht wird, und andere Wege",
      manageSubscription: "Abos verwalten",
      free: "Free",
      pro: "Pro",
      business: "Business",
      enterprise: "Enterprise",
    },
    exadmin: {
      twoFactorRemember: "Dieses Gerät {days} Tage lang merken",
      twoFactorForget: "Gemerkte Geräte vergessen",
      twoFactorForgetTitle: "Dieses und Ihre anderen gemerkten Geräte fragen wieder nach einem Code.",
      twoFactorForgetConfirm: "Alle gemerkten Geräte vergessen? Jedes fragt wieder nach einem Code aus Ihrer Authenticator-App.",
      audit2faForgetDevices: "Gemerkte Geräte vergessen",
      twoFactorCode: "Code",
      twoFactorLocked: "Zu viele falsche Codes. Versuchen Sie es in einigen Minuten erneut.",
      twoFactorWrong: "Dieser Code stimmt nicht. Prüfen Sie, ob die Uhrzeit Ihres Telefons automatisch eingestellt wird.",
      twoFactorSetupTitle: "Zweistufige Bestätigung einrichten",
      twoFactorSetupIntro: "Die Administration verlangt neben dem Passwort einen Code aus einer Authenticator-App auf Ihrem Telefon (Google Authenticator, Microsoft Authenticator, Aegis, 1Password …).",
      twoFactorQr: "QR-Code für die Authenticator-App",
      twoFactorScan: "1. Scannen Sie den Code mit der App – oder öffnen Sie ihn auf diesem Telefon in der App oder geben Sie den Schlüssel ein.",
      twoFactorOpenApp: "In der Authenticator-App öffnen",
      twoFactorCopy: "Schlüssel kopieren",
      twoFactorCopied: "Kopiert",
      twoFactorAccount: "Konto: {user} · zeitbasiert, 6 Ziffern, alle 30 Sekunden",
      twoFactorConfirm: "2. Geben Sie den Code aus der App ein",
      twoFactorTurnOn: "Einschalten",
      twoFactorRecoveryTitle: "Bewahren Sie diese Wiederherstellungscodes auf",
      twoFactorRecoveryIntro: "Jeder lässt Sie einmal ohne Telefon hinein. Bewahren Sie sie sicher und getrennt vom Telefon auf – sie werden nicht noch einmal angezeigt.",
      twoFactorCopyCodes: "Codes kopieren",
      twoFactorSaved: "Ich habe sie gespeichert",
      twoFactorVerifyTitle: "Zweistufige Bestätigung",
      twoFactorVerifyIntro: "Geben Sie den Code aus Ihrer Authenticator-App ein.",
      twoFactorVerify: "Weiter",
      twoFactorUseRecovery: "Wiederherstellungscode verwenden",
      twoFactorUseApp: "Authenticator-App verwenden",
      twoFactorRecoveryPrompt: "Geben Sie einen Ihrer Wiederherstellungscodes ein (noch {count}).",
      twoFactorLost: "Telefon und Codes verloren? Ein anderer Administrator kann sie ausschalten (Benutzer), oder auf dem Server: admin 2fa-reset <Benutzer>.",
      audit2faEnable: "Zweistufige Bestätigung eingeschaltet",
      audit2faReset: "Zweistufige Bestätigung zurückgesetzt",
      historyCli: "Kommandozeile",
      statsFailures: "Fehlgeschlagene Konvertierungen",
      statsFailuresSub: "{count} in diesem Zeitraum ({percent} % der Uploads) · {unit}",
      statsOtherFormats: "Andere",
      statsFormats: "Modelle nach Format",
      statsAllTime: "gesamter Zeitraum",
      statsCsv: "CSV herunterladen",
      navHistory: "Verlauf",
      historyTitle: "Was die Administratoren getan haben",
      historyMore: "Ältere anzeigen",
      historyAction: "Aktion",
      historyAdmin: "Administrator",
      historyEmpty: "Noch nichts aufgezeichnet.",
      historyBy: "von {admin}",
      auditApprove: "Konto freigegeben",
      auditReject: "Konto abgelehnt",
      auditDisable: "Konto deaktiviert",
      auditPromote: "Zum Administrator gemacht",
      auditDemote: "Administratorrechte entzogen",
      auditDeleteUser: "Konto gelöscht",
      auditPlan: "Tarif geändert",
      auditLimits: "Limits geändert",
      auditEditModel: "Hochlader oder Datum geändert",
      auditDeleteModel: "Modell gelöscht",
      auditVisibility: "Sichtbarkeit des Modells geändert",
      auditReport: "Meldung entschieden",
      auditReason: "Grund: {reason}",
      auditUntil: "bis {date}",
      statsTopStorage: "Größter Speicherplatz",
      statsDisk: "Festplatte",
      statsDiskValues: "{used} von {total} belegt ({percent} %) · {free} frei",
      statsDiskWarning: "Über {percent} % belegt: Ist die Festplatte voll, schlagen Uploads fehl. Löschen Sie Modelle oder vergrößern Sie das Volume.",
      statsDiskFull: "Festplatte zu {percent} % belegt",
      navModels: "Modelle",
      modelsTitle: "Hochgeladene Modelle",
      modelsStateReady: "Fertig",
      modelsStateConverting: "Wird konvertiert",
      modelsStateFailed: "Konvertierung fehlgeschlagen",
      modelsStateIncomplete: "Unvollständig",
      modelsSortNewest: "Neueste zuerst",
      modelsSortOldest: "Älteste zuerst",
      modelsSortLargest: "Größte auf der Festplatte",
      modelsSortName: "Name",
      queueInit: "Startet",
      queueQueued: "Wartet auf einen freien Platz",
      queuePreparing: "Vorbereitung",
      queueProcessing: "Konvertierung",
      queueRendering: "Vorschaubilder werden gerendert",
      queueTitle: "Wird gerade konvertiert ({count})",
      modelsSearch: "Nach Name, Datei oder Eigentümer suchen",
      modelsAll: "Alle",
      modelsOwner: "Eigentümer",
      modelsFormat: "Format",
      modelsState: "Zustand",
      modelsReported: "Gemeldet",
      modelsVisibility: "Sichtbarkeit",
      modelsPublic: "Öffentlich",
      modelsPrivate: "Privat",
      modelsSummary: "{count} von {all} Modellen · {size} auf der Festplatte",
      modelsNoMatch: "Kein Modell passt zu diesen Filtern.",
      modelsEmpty: "Noch keine Modelle hochgeladen.",
      modelsMore: "{count} weitere anzeigen",
      modelsUploadedSize: "hochgeladen {size}",
      modelsStorage: "{size} auf der Festplatte",
      modelsReportsTag: "Gemeldet ({count})",
      modelsUnderReview: "Bis zur Entscheidung verborgen",
      modelsOpen: "Öffnen",
      modelsMakePublic: "Öffentlich machen",
      modelsMakePrivate: "Privat machen",
      statsActive7: "Aktiv in den letzten 7 Tagen",
      statsActive30: "Aktiv in den letzten 30 Tagen",
      navStats: "Statistiken",
      statsTitle: "Statistiken",
      statsRange: "Zeitraum",
      statsRange30: "30 Tage",
      statsRange90: "90 Tage",
      statsRange365: "12 Monate",
      statsRangeAll: "Gesamter Zeitraum",
      statsPerDay: "pro Tag",
      statsPerWeek: "pro Woche",
      statsPerMonth: "pro Monat",
      statsPeriod: "Zeitraum",
      statsUsers: "Konten",
      statsPending: "Warten auf Freigabe",
      statsModels: "Modelle",
      statsUploadedSize: "Hochgeladen",
      statsStorage: "Auf der Festplatte",
      statsUsersTotal: "Konten insgesamt",
      statsSignups: "Neue Konten",
      statsUploads: "Hochgeladene Modelle",
      statsUploadSizes: "Größe der hochgeladenen Modelle",
      statsByRole: "Rolle",
      statsByPlan: "Tarif",
      statsByStatus: "Status",
      statsRoleAdmin: "Administrator",
      statsRoleUser: "Benutzer",
      statsStatusActive: "Aktiv",
      statsStatusPending: "Warten auf Freigabe",
      statsStatusDisabled: "Deaktiviert",
      statsPlanFree: "Free",
      statsPlanPro: "Pro",
      statsPlanBusiness: "Business",
      statsPlanEnterprise: "Enterprise",
      statsShowTable: "Tabelle",
      navReports: "Meldungen",
      navExamples: "Beispiel-Vorschaubilder",
      examplesTitle: "Vorschaubilder der Beispielmodelle",
      examplesHint: "Öffne ein Beispiel im Viewer, stelle die gewünschte Ansicht ein und nutze dann \"Vorschaubilder erzeugen\" in der Editor-Werkzeugleiste. Die Renderings werden auf dem Server gespeichert und in der Galerie vor den mitgelieferten gezeigt.",
      reload: "Aktualisieren",
      examplesEmpty: "Keine Beispielmodelle.",
      examplesSummary: "Vorschaubilder laden für {loading} von {total} Sätzen; {broken} laden nicht.",
      examplesChecking: "Wird geprüft...",
      examplesOpen: "Im Viewer zum Rendern öffnen",
      examplesRemove: "Renderings des Viewers entfernen",
      examplesStored: "Im Viewer gerendert: {loaded} von {total} Ansichten laden.",
      examplesBundled: "Mitgelieferte Renderings: {loaded} von {total} Ansichten laden.",
      examplesMissing: "Keine Vorschaubilder - die Galerie zeigt die Platzhalterbilder.",
      examplesRemoveConfirm: "Die im Viewer gerenderten Vorschaubilder entfernen? Die mitgelieferten werden wieder gezeigt.",
      title: "Verwaltung",
      navUsers: "Benutzer",
      backToViewer: "Zurück zum Viewer",
      language: "Sprache",
      loading: "Wird geladen...",
      loginTitle: "Als Administrator anmelden",
      notAdmin: "{user} ist kein Administrator.",
      accountsOff: "Konten sind auf diesem Server nicht aktiviert, daher gibt es hier nichts zu verwalten.",
      unreachable: "Der Server antwortet nicht.",
    },
    adminPanel: {
      twoFactorOn: "zweistufige Bestätigung an",
      twoFactorOff: "noch ohne zweistufige Bestätigung",
      twoFactorReset: "Zweistufige Bestätigung zurücksetzen",
      twoFactorResetConfirm: "Die zweistufige Bestätigung von {user} ausschalten? Beim nächsten Besuch hier wird die Authenticator-App neu eingerichtet.",
      detailsShow: "Details",
      detailsHide: "Weniger",
      sortLastSeen: "Zuletzt aktiv",
      lastSeen: "aktiv {when}",
      neverSeen: "noch nicht aktiv",
      reject: "Ablehnen",
      selectUser: "{user} auswählen",
      selectAll: "Alle auswählen",
      approveSelected: "Ausgewählte freigeben ({count})",
      rejectSelected: "Ausgewählte ablehnen ({count})",
      rejectConfirm: "Das Konto {user} ablehnen? Es wird gelöscht, und die Person wird per E-Mail benachrichtigt.",
      rejectConfirmMany: "{count} Konten ablehnen? Sie werden gelöscht, und jede Person wird per E-Mail benachrichtigt.",
      rejectReason: "Grund (steht in der E-Mail, optional)",
      rejectReasonPlaceholder: "z. B. Wir konnten Ihre Identität nicht bestätigen.",
      searchPlaceholder: "Nach Name oder E-Mail suchen",
      searchEmpty: "Kein Konto hier passt zur Suche.",
      reportsOpenCount: "{count} Meldungen warten auf eine Entscheidung",
      createdOn: "registriert am {date}",
      tabsLabel: "Konten nach Status",
      tabActive: "Aktiv",
      tabPending: "Wartend",
      tabDisabled: "Deaktiviert",
      tabPendingAlert: "{count} Konten warten auf Freigabe",
      tabEmpty: "Keine Konten.",
      reportsTitle: "Gemeldete Modelle",
      reportsHint: "Reagiere innerhalb von 24 Stunden auf Meldungen. Ein von {count} Personen gemeldetes Modell ist für andere ausgeblendet, bis du entscheidest.",
      reportsHintNoHide: "Reagiere innerhalb von 24 Stunden auf Meldungen.",
      reportsEmpty: "Keine Meldungen.",
      reportsShowResolved: "Erledigte Meldungen anzeigen",
      reportReason: "Grund: {reason}",
      reportBy: "Gemeldet von {user}",
      reportAnonymous: "Ohne Konto gemeldet",
      reportOwner: "Hochgeladen von {user}",
      reportOpenModel: "Modell öffnen",
      reportModelGone: "Das Modell existiert nicht mehr.",
      reportDismiss: "Verwerfen",
      reportRemoveModel: "Modell entfernen",
      reportDisableUser: "Hochladenden sperren",
      reportResolved: "Erledigt ({action}) von {admin}",
      reportRemoveConfirm: "Dieses Modell endgültig entfernen? Dateien, konvertiertes Modell und Renderings werden gelöscht.",
      reportDisableConfirm: "Das Konto {user} deaktivieren? Anmelden und Hochladen sind dann nicht mehr möglich.",
      lastUpload: "letzter Upload {date}",
      sortBy: "Sortieren nach",
      sortPlan: "Tarif",
      sortName: "Name",
      sortModels: "Hochgeladene Modelle",
      sortStorage: "Belegter Speicher",
      sortLastUpload: "Letzter Upload",
      sortAscending: "Aufsteigend",
      sortDescending: "Absteigend",
      limitsUsage: "Uploads {hour} in dieser Stunde, {day} heute · Speicher {storage} MB · Modelle {models}",
      planRenews: "Verlängerung/Ende {date}",
      planChecked: "geprüft {date}",
      limitsShow: "Limits bearbeiten",
      limitsHide: "Limits ausblenden",
      limitsAdmin: "Admins sind nicht begrenzt.",
      limitsBusiness: "Business- oder Enterprise-Tarif: die Business-Limits sind hier die Standardwerte.",
      planCurrent: "Tarif: {plan}",
      planPurchase: "in der App gekauft: {plan}",
      planGrant: "vergeben: {plan}",
      planGrantUntil: "vergeben: {plan} bis {date}",
      planShow: "Tarif ändern",
      planHide: "Tarif ausblenden",
      planGrantLabel: "Vergebener Tarif",
      planNone: "Keiner (nur der gekaufte)",
      planUntil: "Bis (leer = unbegrenzt)",
      planHint: "Es gilt der höhere von vergebenem und gekauftem Tarif – in der App und für die Upload-Limits.",
      planSave: "Tarif speichern",
      planSourceAdmin: "von einem Admin vergeben",
      limitsDefault: "Standard: {value}",
      limitsHint: "Leer = Standard, 0 = unbegrenzt.",
      limitsSave: "Limits speichern",
      limitsReset: "Standardwerte verwenden",
      limitUploadsPerHour: "Uploads pro Stunde",
      limitUploadsPerDay: "Uploads pro Tag",
      limitStorageMb: "Speicher (MB)",
      limitMaxModels: "Max. Modelle",
      limitConcurrentJobs: "Gleichzeitige Konvertierungen",
      title: "Benutzer verwalten",
      closeAria: "Benutzerverwaltung schließen",
      empty: "Noch keine registrierten Benutzer.",
      loadError: "Benutzerliste konnte nicht geladen werden.",
      approve: "Freigeben",
      disable: "Sperren",
      promote: "Zum Admin befördern",
      demote: "Admin-Rechte entziehen",
      delete: "Löschen",
      cannotDeleteSelf: "Sie können Ihr eigenes Konto nicht löschen.",
      deleteConfirm: 'Benutzer "{user}" löschen? Dadurch wird sein Konto dauerhaft entfernt.',
      deleteAction: "Löschen",
      deleteCancel: "Abbrechen",
      modelsCount: "{count} Modelle",
      modelsShow: "Modelle anzeigen",
      modelsHide: "Modelle ausblenden",
      modelsEmpty: "Noch keine Modelle hochgeladen.",
      modelsLoadError: "Modelle des Benutzers konnten nicht geladen werden.",
      modelDeleteAria: "{name} löschen",
      modelEditAria: "Upload-Angaben von {name} bearbeiten",
      modelOwner: "Hochgeladen von",
      modelUploadedAt: "Hochgeladen am",
      modelNoOwner: "Kein Besitzer",
      modelSave: "Speichern",
      unownedTitle: "Uploads ohne Besitzer",
      modelDeleteConfirm: '"{name}" löschen? Dadurch werden das konvertierte Modell und seine Renderings dauerhaft entfernt.',
    },
    eventLog: {
      title: "Ereignisprotokoll",
      copy: "Kopieren",
      clear: "Leeren",
      copied: "Protokoll kopiert.",
      empty: "Noch nichts protokolliert.",
    },
    loadingLog: {
      fullQuality: "Vorschau · volle Qualität wird geladen...",
      fullQualityProgress: "Vorschau · volle Qualität wird geladen {percent}%",
      pointCloudPreview: "Vorschau · vollständige Punktwolke wird erstellt...",
      loadingModel: "3D-Modell wird geladen...",
      modelLoaded: "Modell wurde geladen.",
      loadTime: "Geladen in {seconds} s",
      loadingAssets: "Assets werden geladen...",
      parsingScene: "Szene wird analysiert...",
      loadingTextures: "Texturen werden geladen...",
      preparingGeometry: "Geometrie wird vorbereitet...",
      settingUpLighting: "Beleuchtung wird eingerichtet...",
      settingUpMaterials: "Materialien werden eingerichtet...",
      buildingBvh: "BVH wird erstellt...",
      compilingShaders: "Shader werden kompiliert...",
      initializingRenderer: "Renderer wird initialisiert...",
      uploadingBuffers: "Buffer werden hochgeladen...",
      fetchingMetadata: "Metadaten werden abgerufen...",
    },
    processingHeader: "Verarbeitungsschritte",
    processingSteps: {
      uploadingFile: "Datei wird hochgeladen",
      downloadingFile: "Datei wird heruntergeladen",
      uploadedBytes: "{percent} % · {loaded} / {total} MB",
      preparingModel: "Modell wird vorbereitet",
      convertingToTransmissionFormat: "Konvertierung in das Übertragungsformat",
      renderingThumbnails: "Vorschaubilder werden gerendert",
      savingEntity: "Entität wird gespeichert",
      finalizing3dModel: "3D-Modell wird finalisiert",
      initializingViewer: "Viewer wird initialisiert",
    },
    state: {
      enabled: "aktiviert",
      disabled: "deaktiviert"
    },
    manifestUpdate: {
      title: "Ein neuerer Viewer wird benötigt",
      body: "Dieses Manifest wurde für eine neuere Version des Viewers erstellt (Manifestformat {version}; dieser Viewer liest bis {supported}). Aktualisiere den Viewer, um es zu öffnen.",
      hintNewer: "Für einen neueren Viewer (Format {version}, dieser liest {supported}): aktualisieren, um alles zu sehen",
      hintIncompatible: "Für einen neueren Viewer (Format {version}, dieser liest {supported}): aktualisieren, um es zu öffnen",
      updateApp: "App aktualisieren",
      reloadPage: "Seite neu laden",
      close: "Nicht jetzt",
    },
    oneLog: {
      title: "The One - Live-Protokoll",
      showLog: "Was im Hintergrund geschieht",
      minimize: "Einklappen",
      close: "Schließen",
      files: "GLB usw.",
      noteMeasuring: "Die Zeit der gewöhnlichen Dateien ist aus der Geschwindigkeit dieser Verbindung geschätzt, gemessen an den Lesevorgängen der .one4d.",
      usableAt: "bedienbar {time}",
      loading: "{bytes}…",
      estimate: "≈ {time} für {bytes}",
      won: "{time} früher in der Hand",
      lessWaiting: "{percent} % weniger Warten",
      noteEstimate: "gewöhnliche Dateien geschätzt bei der hier gemessenen Geschwindigkeit, {speed}, plus ihr Einlesen, an dieser Datei gemessen",
      filesSplit: "{download} Download + {parse} Einlesen",
      filesDownload: "Nur der Download: das Einlesen wird gemessen, sobald eine Stufe ihrer Größe da ist",
      parsed: "{bytes} in {time} in die Szene eingelesen",
      noteFast: "Bei {speed} kämen die ganzen Dateien genauso schnell; die .one4d gewinnt bei langsameren Verbindungen und mit einer leichten ersten Stufe.",
      readWhole: "Ganze Datei gelesen: {bytes} (der Server beantwortet keine Range-Anfragen)",
      readRange: "Bereich {from}-{to}: {bytes} in {time}",
      readStream: "Stream bis Byte {to}: {bytes} mehr in {time}",
      shown: "Das Modell ist nach {time} sichtbar und bedienbar",
      levelsDone: "Alle Teile nach {time} in der Detailstufe, die die Ansicht braucht",
    },
    sandboxFormats: {
      openFile: "Von der Festplatte laden",
      local: "Die Datei bleibt auf Ihrem Gerät — nichts wird an einen Server gesendet.",
      title: "Unterstützte Formate",
      hint: "Klicken Sie auf eine Gruppe für Details.",
      here: "Hier, im Browser",
      server: "Auf den Server hochgeladen",
      serverOnly: "Nur nach einem Upload auf den Server",
      language: "Sprache",
      toLight: "Zum hellen Modus wechseln",
      toDark: "Zum dunklen Modus wechseln",
      searchLabel: "Format suchen",
      searchPlaceholder: "Wird mein Format unterstützt? z. B. e57 oder modell.las",
      resultBrowser: "{ext} wird unterstützt ({group}) und öffnet sich direkt hier.",
      resultServer: "{ext} öffnet sich erst nach einem Upload auf den Server, der es umwandelt.",
      resultNone: "{ext} wird nicht unterstützt.",
      groups: {
        gltf: { name: "glTF", browser: "Das native Format des Viewers: ohne Umwandlung geöffnet, mit Materialien und Animationen.", server: "Validiert und komprimiert (Meshopt, KTX2); ab 2 MB lädt zuerst eine leichtere Vorschau; Vorschaubilder in Blender gerendert." },
        one: { name: "The One (Entwurf)", browser: "Eine Datei mit den Detailstufen, Punktwolken, Splats, der Zeitachse, dem Grad der Gewissheit und den Metadaten eines Modells (docs/one-format.md); die gröbsten Stufen erscheinen zuerst.", server: "" },
        mesh: { name: "Netze", browser: "Von three.js gelesen: ein Netz mit Materialien, Schnitten, Messungen und Annotationen.", server: "In GLB umgewandelt (Blender; 3MF mit trimesh), dann komprimiert, mit Vorschau und Vorschaubildern." },
        kept: { name: "Weitere 3D-Formate", browser: "Direkt von three.js geöffnet.", server: "Ohne Umwandlung und ohne Vorschaubilder gespeichert." },
        manifest: { name: "Manifeste", browser: "Ein IIIF- oder AIM3D-Manifest öffnet seine Szene mit den genannten Modellen; anderes JSON wird als three.js-Geometrie gelesen.", server: "" },
        ifc: { name: "Gebäude (BIM)", browser: "Mit web-ifc gelesen; ein Klick auf ein Element zeigt seine Eigenschaften.", server: "IfcConvert → GLB; Property Sets, Mengen und räumliche Struktur als Metadaten erhalten." },
        points: { name: "Punktwolken", browser: "Beim Laden im Web Worker dekodiert und ab den ersten Punkten sichtbar; gefärbt nach Höhe, Intensität oder Klasse.", server: "Ein Potree-2-Octree (oder 3D Tiles), gestreamt; optional zuerst klassifiziert. E57- und PLY-Punkte werden zu LAS zusammengeführt." },
        splat: { name: "Gaussian Splats", browser: "Mit Spark angezeigt; der Detailstufenbaum entsteht beim Laden.", server: "Bleiben unverändert; ein RAD-Detailstufenbaum und ein Beleuchtungsvolumen kommen hinzu." },
        volume: { name: "Bildstapel", browser: "Im Web Worker gelesen, nur der gezeigte Stapel; ein per Ray Marching gezeichnetes Volumen. VGI und XTEKCT brauchen ihre .vol in einem ZIP.", server: "Jeder Z-Stapel wird ein 8-Bit-Volumen, per Range Requests gelesen; eine Maximum-Intensity-Projektion als Vorschaubild." },
        dicom: { name: "Medizinische Scans", browser: "Eine unkomprimierte Serie (ein ZIP mit Schichten) öffnet sich als Volumen, CT in Hounsfield-Einheiten.", server: "pydicom liest auch komprimierte Serien (JPEG, JPEG 2000); keine Patientendaten im Ergebnis." },
        audio: { name: "Audio", browser: "Mit Wellenform und Spektrogramm abgespielt.", server: "Ohne Umwandlung gespeichert." },
        image: { name: "Bilder", browser: "Ein 2D-Bild zum Zoomen; mehrere zusammen abgelegte Bilder sind eine Serie zum Durchblättern, ein ZIP mit Schichten ein Stapel.", server: "Ohne Umwandlung gespeichert." },
        archive: { name: "Archive", browser: "Hier entpackt: ein Modell mit Texturen, eine Schichtserie oder ein Volumen mit seiner Datendatei.", server: "Auf dem Server entpackt; das Modell darin durchläuft dann dieselben Schritte wie ein einzeln hochgeladenes." },
        other: { name: "Sonstige", browser: "Direkt vom Viewer geöffnet.", server: "" },
      },
    },
    toasts: {
      oneSigned: "Signiert von {signer} (Schlüssel {key8}) - seitdem unverändert.",
      oneSignedTrusted: "Signiert von {known} - ein diesem Viewer bekannter Schlüssel; seitdem unverändert.",
      oneSignatureInvalid: "Die Signatur dieser Datei stimmt nicht: Sie wurde geändert, nachdem {signer} sie signierte.",
      oneSignatureUnsupported: "Diese Datei ist auf eine Weise signiert, die dieser Viewer nicht prüfen kann.",
      oneSignatureChanged: "{path} ist nicht wie signiert: Die Datei wurde nach dem Signieren geändert.",
      manifestCopied: "Manifest in die Zwischenablage kopiert.",
      manifestCopyFailed: "Das Manifest konnte nicht kopiert werden.",
      passwordChanged: "Dein Passwort wurde geändert.",
      accountDeleted: "Dein Konto und seine Daten wurden gelöscht.",
      modelReported: "Danke. Das Modell wurde den Moderatoren gemeldet.",
      userBlocked: "{user} ist blockiert. Die Modelle sind auf diesem Gerät ausgeblendet.",
      reportResolved: "Meldung erledigt.",
      exampleThumbnailsRemoved: "Vorschaubilder des Beispiels entfernt.",
      volumeSeriesError: "Dieser Bildstapel konnte nicht geladen werden.",
      imageLoadError: "Dieses Bild konnte nicht gezeigt werden.",
      webglOnlyModel: "Punktwolken und Gaussian Splats benötigen den WebGL-Renderer: den Viewer ohne ?renderer=webgpu öffnen.",
      webgpuDeviceLost: "Die Grafikkarte zeichnet nicht mehr (WebGPU-Gerät verloren: ein Treiber- oder GPU-Speicherproblem). Seite neu laden; mit ?renderer=webgl wird WebGL verwendet.",
      webgpuFellBack: "WebGPU ist beim Start des Viewers ausgefallen (Gerät verloren): der Viewer wurde mit WebGL neu geladen.",
      webgpuForWebGL: "WebGL ist hier nicht verfügbar, daher nutzt der Viewer WebGPU: ohne WebXR und einige Vorschauen.",
      webglUnavailable: "WebGL ist in Ihrem Browser nicht verfügbar. Aktivieren Sie die Hardwarebeschleunigung oder aktualisieren Sie Ihre Grafiktreiber.",
      webglOnlyFeature: "{feature} benötigt den WebGL-Renderer.",
      pointCloudThinned: "Große Punktwolke: {loaded} von {total} Punkten angezeigt. Für Streaming in voller Auflösung mit dem Worker konvertieren.",
      pointCloudLoaded: "Punktwolke geladen: {count} Punkte.",
      pointCloudIncomplete: "Die Punktwolke wurde nicht vollständig geladen; die eingetroffenen Punkte werden angezeigt.",
      tiledAnnotationBlocked: "Anmerkungen sind für gestreamte Modelle (3D Tiles / Potree) nicht verfügbar.",
      meshletAnnotationBlocked: "Anmerkungen brauchen das vollständige Modell: dieses wird bereichsweise gestreamt, seine Dreiecke ändern sich mit der Kamera. Zum Annotieren mit ?one4d=0 öffnen.",
      meshletFaceTooFar: "Näher heranzoomen, um eine Fläche zu wählen: das Modell ist hier gröber gezeichnet.",
      pointAnnotationHint: "Klicken Sie auf einen Punkt der Punktwolke, um ihn zu annotieren.",
      profileStart: "Klicken Sie auf der Punktwolke das erste Ende der Profillinie an.",
      profileSecond: "Jetzt das zweite Ende anklicken.",
      profileTooShort: "Beide Enden liegen übereinander; klicken Sie zwei entfernte Punkte an.",
      fullModelLoaded: "Modell in voller Qualität geladen.",
      fullModelLoadError: "Das Modell in voller Qualität konnte nicht geladen werden; die Vorschau wird angezeigt.",
      previewAnnotationBlocked: "Anmerkungen können hinzugefügt werden, sobald das Modell in voller Qualität geladen ist.",
      transformMove: "Bewegen: Ziehen Sie die Achsenpfeile, um das Objekt zu repositionieren.",
      transformRotate: "Drehen: Ziehen Sie die Rotationsringe, um das Objekt zu drehen. Halten Sie die Umschalttaste gedrückt, um das Einrasten zu aktivieren.",
      transformScale: "Skalieren: Ziehen Sie die Achsengriffe, um die Größe des Objekts zu ändern. Halten Sie die Umschalttaste gedrückt, um das Einrasten zu aktivieren.",
      transformLightMove: "Licht transformieren - Bewegen: Ziehen Sie die Achsenpfeile, um das gerichtete Licht zu bewegen.",
      transformLightTarget: "Licht transformieren - Ziel: Ziehen Sie die Achsenpfeile, um das Lichtziel zu repositionieren.",
      distanceEnabled: "Entfernungsmessung ist aktiviert.",
      distanceHint: "Wählen Sie einen Startpunkt und einen Endpunkt, um die Entfernung zu messen.",
      noIiiifModelFallback: "Kein 3D-Modell im IIIF-Manifest gefunden, Beispielmodell wird geladen.",
      facePickingEnabled: "Flächenauswahl ist aktiviert",
      facePickingDisabled: "Flächenauswahl ist deaktiviert",
      distanceModeEnabled: "Entfernungsmessungsmodus ist aktiviert",
      distanceModeDisabled: "Entfernungsmessungsmodus ist deaktiviert",
      settingsFound: "Einstellungen {filename}_viewer.json gefunden",
      settingsNotFound: "Keine Einstellungen {filename}_viewer.json gefunden",
      metadataFetchError: "Fehler beim Abrufen der Metadaten: {error}",
      invalidJSON: "Ungültiges JSON: {error}",
      missingJsonSettings: "Erforderliche Konfigurationsdatei fehlt: {url} (HTTP {status})\nDer Viewer kann ohne \"viewer-settings.json\" nicht gestartet werden.\nBitte überprüfen Sie, ob die Datei während des Build/Deployments kopiert wurde.",

      presentationModeError: "Beim Einrichten des Präsentationsmodus ist ein Fehler aufgetreten.",
      objLoaded: "OBJ-Modell wurde geladen.",
      mtlLoadError: "Fehler beim Laden der zugehörigen MTL-Datei.",
      glbLoadError: "Fehler beim Laden der GLB-Datei.",
      unsupportedExtension: "Dateierweiterung wird noch nicht unterstützt.",
      modelLoaded: "Modell {filename} wurde geladen.",
      upAxisNotForTiles: "Die Hochachse kann bei einem gestreamten (gekachelten) Modell nicht geändert werden.",
      modelLoadedSimple: "Modell wurde erfolgreich geladen.",
      unsupportedFormat: "Nicht unterstütztes Dateiformat.",
      presentationModeReady: "Präsentationsmodus ist bereit.",
      presentationModeError: "Beim Einrichten des Präsentationsmodus ist ein Fehler aufgetreten.",
      sandboxDropModel: "Ziehen Sie ein 3D-Modell oder Manifest per Drag-and-drop in den Viewer.",
      supportedFormats: "<strong>Unterstützte Formate:</strong> {formats} \n und <strong>Unterstützte Archive:</strong> {archives}.",

      embedSourceMissing: "Model-URL oder Entitäts-ID für die Einbettung festlegen.",
      embedUrlCopied: "Einbettungs-URL kopiert.",
      embedUrlCopyError: "Einbettungs-URL konnte nicht kopiert werden.",
      embedIframeCopied: "Einbettungs-iframe kopiert.",
      embedIframeCopyError: "Einbettungs-iframe konnte nicht kopiert werden.",
      embedCodeCopied: "Einbettungscode in die Zwischenablage kopiert.",
      embedCodeCopyError: "Einbettungscode konnte nicht kopiert werden.",
      shareUrlCopied: "URL der geteilten Ansicht kopiert.",
      shareUrlCopyError: "URL der geteilten Ansicht konnte nicht kopiert werden.",
      invalidManifest: "Ungültiges AIM3D-Manifest.",
      manifestNewerVersion: "Dieses Manifest wurde für einen neueren Viewer erstellt (Manifestformat {version}; dieser liest bis {supported}): ein Teil wird nicht angezeigt. Aktualisiere den Viewer, um alles zu sehen.",
      manifestValidationFailed: "AIM3D-Manifestvalidierung fehlgeschlagen.",

      uploadStarted: "Datei empfangen - Modell wird konvertiert...",
      uploadReady: "Konvertiertes Modell ist bereit.",
      pointCloudPreview: "Vorschau der Punktwolke; die Version in voller Auflösung folgt nach der Konvertierung.",
      uploadError: "Upload oder Konvertierung des Modells fehlgeschlagen.",
      uploadLoginRequired: "Zum Hochladen von Dateien müssen Sie sich anmelden. Noch kein Konto? Registrieren Sie sich über das Konto-Symbol.",
      uploadTooLargeLimit: "Die Datei überschreitet die Upload-Grenze von {size} MB.",
      oneUploadPreparing: ".one4d wird für das Repositorium vorbereitet…",
      variantAdded: "Variante „{name}“ hinzugefügt. Als .one4d speichern, um sie zu behalten.",
      partAdded: "Teil „{name}“ neben dem Modell hinzugefügt. Als .one4d speichern, um ihn zu behalten.",
      partAddError: "Der Teil konnte nicht gelesen werden: {reason}",
      partAddNoModel: "Zuerst ein Modell öffnen: ein Teil wird dem gezeigten Modell hinzugefügt.",
      modelPartsOpened: "{count} Modelle als Teile einer .one4d geöffnet.",
      variantAddError: "Die Variante konnte nicht gelesen werden: {reason}",
      variantAddNoModel: "Zuerst ein Modell öffnen: eine Variante wird dem gezeigten Modell hinzugefügt.",
      userUpdated: "Benutzer aktualisiert.",
      userDeleted: "Benutzer gelöscht.",
      modelDeleted: "Modell wurde gelöscht.",
      modelMadePrivate: "Das Modell ist privat: nur du und Admins sehen es in der Liste.",
      modelMadePublic: "Das Modell ist wieder für alle in der Liste.",
      modelVisibilityError: "Die Sichtbarkeit des Modells konnte nicht geändert werden.",
      modelMetadataSaved: "Metadaten des Modells gespeichert.",
      modelMetadataError: "Das Modell wird hochgeladen, aber seine Metadaten konnten nicht gespeichert werden - ergänzen Sie sie in den Modelldetails.",
      exampleManifestError: "Das Beispiel-Manifest konnte nicht geladen werden.",
      exampleListRefreshFailed: "Die Beispielliste konnte nicht aktualisiert werden - die zuletzt geladene wird angezeigt.",
      modelUpdated: "Modelldaten gespeichert.",
      previewSaved: "Hauptvorschaubild geändert.",
      thumbnailsGenerating: "Vorschaubilder werden erzeugt… {done}/{total}",
      thumbnailsSaving: "Vorschaubilder werden gespeichert… {done}/{total}",
      thumbnailsGenerated: "Vorschaubilder erzeugt.",
      thumbnailsLocalSaved: "Vorschaubilder heruntergeladen und für das Speichern als .one4d behalten.",
      localResourcesMissing: "{model} verweist auf Dateien, die nicht mitgegeben wurden ({count}): {names}. Zusammen mit dem Modell öffnen, den Ordner oder ein ZIP mit beiden.",
      thumbnailsNotOwner: "Nur wer dieses Modell hochgeladen hat (oder ein Admin) kann seine Vorschaubilder ändern.",
      thumbnailsAdminOnly: "Nur Admins können die Vorschaubilder der Manifeste und Beispielmodelle des Viewers ändern.",
      previewSaveError: "Die Vorschau konnte nicht gespeichert werden.",
      previewNotUploaded: "Vorschaubilder können nur für ins Repository hochgeladene Modelle gespeichert werden.",
      modelDeleteError: "Modell konnte nicht gelöscht werden.",
      librarySaved: "Modell auf diesem Gerät gespeichert.",
      librarySaveError: "Modell konnte nicht auf diesem Gerät gespeichert werden.",
      repositoryUrlInvalid: "Das ist keine gültige Repository-Adresse.",
      repositoryUnreachable: "Das Repository antwortet nicht - bitte später erneut versuchen.",
      planLocked: "Im Business-Tarif verfügbar.",
      planPurchased: "Danke! Ihr Tarif ist aktiv.",
      planPurchaseError: "Der Kauf ist fehlgeschlagen - bitte später erneut versuchen.",
      planRestored: "Käufe wiederhergestellt.",
      planRestoreNone: "Keine Käufe zum Wiederherstellen.",
      planLinked: "Angemeldet. Der Tarif Ihres Kontos gilt auf diesem Gerät.",
      planLinkError: "Anmeldung fehlgeschlagen: {message}",

      annotationDataMissing: "Keine Annotationsdaten für diesen Punkt gefunden.",
      selectFaceRequired: "Wählen Sie mindestens eine Fläche aus, um eine Annotation hinzuzufügen.",
      selectFaceRequiredAgain: "Wählen Sie mindestens eine Fläche und führen Sie dann „Annotationen hinzufügen“ erneut aus.",
      noFacesSelected: "Keine Flächen für Annotation ausgewählt.",
      titleRequired: "Titel ist erforderlich.",
      facesInactive: "Ausgewählte Flächen sind nicht mehr aktiv.",

      annotationsSaved: "Annotationen für {count} Fläche{plural} gespeichert.",
      annotationsImported: "Importierte Annotationen: {count}.",
      annotationsImportedFromManifest: "Aus dem Manifest importierte Annotationen: {count}.",
      xrUnavailable: "Dieser Browser bietet weder VR noch AR.",
      xrFailed: "VR oder AR konnte nicht gestartet werden.",
      photoViewSaved: "Ansicht des Fotos gespeichert.",
      photoLoadFailed: "Das Foto konnte nicht geladen werden.",
      photoCameraDenied: "Die Kamera wurde nicht erlaubt. Erlauben Sie sie im Browser, um das Foto vor Ort zu sehen.",
      photoCameraUnavailable: "Keine Kamera verfügbar (sie braucht HTTPS und einen Browser, der eine anbietet).",
      annotationsExported: "Annotations-XML exportiert.",
      tourNoAnnotations: "Fügen Sie dem Modell Anmerkungen hinzu, um eine geführte Tour zu starten.",
      noAnnotationsToExport: "Keine Annotationen zum Exportieren.",
      noValidAnnotations: "Keine gültigen Annotationen im XML gefunden.",
      annotationsImportError: "Import der Annotations-XML fehlgeschlagen.",
      noValidAnnotationsInManifest: "Keine gültigen Annotationen im AIM3IF-Manifest gefunden.",
      manifestImportedWithoutAnnotations: "AIM3IF-Manifest importiert. Viewer-Einstellungen wurden angewendet (keine Annotationen im Manifest).",

      settingsSaved: "Einstellungen wurden gespeichert.",
      settingsSaveError: "Fehler beim Speichern der Einstellungen.",
      settingsNotUploaded: "Einstellungen können nur für ins Repository hochgeladene Modelle gespeichert werden.",
      settingsNotOwner: "Nur wer dieses Modell hochgeladen hat (oder ein Admin) kann seine Einstellungen speichern.",

      featureToggle: "{feature} ist {state}.",
      clippingHelperToggle: "Clipping-Ebenen-Helfer {axis} ist {state}.",

      clippingPlanes: "Ziehen Sie die aktive Schnittebene-Hilfe, um den Schnitt anzupassen",

      downloadSuccess: "Modell erfolgreich heruntergeladen.",
      downloadError: "Fehler beim Herunterladen des Modells.",

      iiifManifestGenerated: "IIIF-Manifest wurde generiert.",
      oneExportStarted: "Speichern als .one4d…",
      oneExportCoarse: "Leichte erste Stufe für die .one4d wird erzeugt…",
      oneExported: "{fileName} gespeichert: {parts} Teil(e) und {embedded} verknüpfte Datei(en) darin.",
      oneExportedWithLinks: "{fileName} gespeichert; {linked} verknüpfte Datei(en) konnten nicht geladen werden und bleiben Links (siehe Konsole).",
      oneExportUnsupported: "Ein .{extension}-Modell kann noch nicht als .one4d gespeichert werden.",
      iiifManifestGenerationError: "Fehler beim Generieren des IIIF-Manifests.",

      containerNotFound: "Container-Element nicht gefunden. Bitte überprüfen Sie die Viewer-Konfiguration.",
      missingFiles: "Fehlende erforderliche Dateien für den Viewer. Bitte überprüfen Sie die Viewer-Konfiguration.",
      unsupportedFileFormat: "Nicht unterstütztes Dateiformat.",

      performanceModeSet: "Leistungsmodus auf {mode} gesetzt.",
      shadingModeApplied: "Schattierungsmodus auf {mode} gesetzt.",
      customShaderError: "Der eigene Shader lässt sich nicht kompilieren:",
      angleHint: "Klicken Sie einen Startpunkt, den Scheitelpunkt und einen Endpunkt an, um einen Winkel zu messen.",
      areaHint: "Klicken Sie die Ecken einer Fläche an. Klicken Sie erneut auf den ersten Punkt oder drücken Sie Enter, um sie zu schließen.",
      clippingEnabled: "Schnittebenen sind aktiv. Ziehen Sie eine farbige Ebene oder nutzen Sie die Schieberegler.",
      clippingFacePick: "Tippen Sie auf eine Fläche des Modells: Die Schnittebene steht dort, parallel zu ihr.",
      clippingExportNothing: "Nichts ist geschnitten: Schalten Sie zuerst eine Schnittebene ein.",
      clippingDisabled: "Schnittebenen sind deaktiviert.",
    },
    volume: {
      title: "Volumen",
      toggle: "Volumen-Einstellungen",
      collapse: "Einstellungen ausblenden",
      expand: "Einstellungen anzeigen",
      loading: "Stapel wird geladen…",
      series: "Bildstapel",
      mode: "Darstellung",
      modes: { mip: "Maximale Intensität", dvr: "Durchscheinend", iso: "Oberfläche" },
      channelShown: "Kanal anzeigen",
      channelColor: "Kanalfarbe",
      low: "Schwarz unter {value}",
      high: "Voll über {value}",
      isoChannel: "Oberfläche von",
      iso: "Schwelle {value}",
      density: "Dichte {value}",
      brightness: "Helligkeit {value}",
      sampling: "Qualität",
      samplings: { "0.5": "Schnell", "1": "Normal", "2": "Fein" },
      backdrop: "Dunkler Hintergrund",
      shade: "Schattierung",
      voxels: "Voxel",
      voxelSize: "Voxelgröße",
      size: "Größe",
      objective: "Objektiv",
      microscope: "Gerät",
      lasers: "Laser",
      acquired: "Aufgenommen",
      frames: "Zeitpunkte",
      frame: "Zeitpunkt",
      play: "Zeitpunkte abspielen",
      pause: "Anhalten",
      firstFrame: "erster von {total}",
      skipped: "Nicht angezeigt",
      modality: "Modalität",
      bodyPart: "Körperregion",
      window: "Fenster (Zentrum / Breite)",
      windows: { soft: "Weichteile", bone: "Knochen", lung: "Lunge", brain: "Gehirn", full: "Gesamter Bereich" },
    },
    audio: {
      title: "Audio",
      toggle: "Audio-Player",
      expand: "Einstellungen zeigen",
      collapse: "Einstellungen ausblenden",
      play: "Abspielen",
      pause: "Pause",
      stop: "Stopp",
      loop: "Wiederholen",
      back: "{seconds} s zurück",
      forward: "{seconds} s vor",
      position: "Position",
      waveHint: "Wellenform: klicken zum Springen, ziehen zum Auswählen eines Teils",
      region: "Teil {start}–{end}",
      clearRegion: "Ganze Datei",
      markers: "Marker",
      view: "Ansicht",
      views: {
        spectrogram: "Spektrogramm",
        spectrum: "Spektrum (live)",
        scope: "Oszilloskop (live)",
      },
      liveHint: "Abspielen, um den Klang live zu sehen.",
      playback: "Wiedergabe",
      speed: "Geschwindigkeit",
      preservePitch: "Tonhöhe beibehalten",
      volume: "Lautstärke {value}",
      channels: "Kanäle",
      channelModes: {
        stereo: "Wie aufgenommen",
        mono: "Zu Mono gemischt",
        left: "Nur links",
        right: "Nur rechts",
      },
      effects: "Effekte",
      filter: "Filter",
      filters: {
        off: "Aus",
        lowpass: "Tiefpass (schneidet Höhen)",
        highpass: "Hochpass (schneidet Tiefen)",
        bandpass: "Bandpass",
        notch: "Kerbfilter (eine Frequenz)",
      },
      filterFrequency: "Frequenz {value}",
      compressor: "Gleichmäßige Lautstärke (Kompressor)",
      reverb: "Hall",
      reverbs: {
        off: "Aus",
        room: "Zimmer",
        hall: "Saal",
        church: "Kirche",
      },
      reverbMix: "Anteil {value}",
      scene: "3D-Ansicht",
      frequencyScale: "Frequenzachse",
      frequencyScales: {
        log: "Logarithmisch",
        linear: "Linear",
      },
      range: "Gezeigte Pegel: {value} dB",
      height: "Höhe {value}",
      showTerrain: "Spektrogramm als Landschaft",
      showWaveform: "Wellenform",
      notAnalysed: "Zu groß für die Analyse im Browser: wird nur abgespielt.",
      format: "Format",
      duration: "Dauer",
      sampleRate: "Abtastrate",
      channelCount: "Kanäle",
      bitDepth: "Bittiefe",
      bitrate: "Bitrate",
      size: "Dateigröße",
      peak: "Spitzenpegel",
      rms: "Mittlerer Pegel (RMS)",
      clipped: "Übersteuerte Samples",
      software: "Software",
      tags: {
        title: "Titel",
        artist: "Künstler",
        album: "Album",
        date: "Datum",
        genre: "Genre",
        location: "Ort",
        description: "Beschreibung",
        comment: "Kommentar",
        originator: "Urheber",
        copyright: "Urheberrecht",
      },
    },
    liveLink: {
      title: "Live-Verbindung",
      toggle: "Live-Verbindung: Manifest, Modelldatei, Kooperationsmodus",
      stop: "Nicht mehr folgen",
      fileOnce: "Dieser Browser liest eine Datei einmal. In Chrome oder Edge bleibt die Datei verbunden: speichern, und der Viewer folgt.",
      editorApplied: "Angewendet: {blocks}",
      editorInvalid: "Noch nicht angewendet: {error}",
      errors: {
        invalid: "das Manifest ist ungültig",
        object: "ein Objekt wird erwartet",
      },
      status: {
        error: "Konnte nicht gelesen werden: {error}",
        updated: "Letzte Änderung {time}: {what}",
        model: "das Modell",
      },
      manifest: {
        title: "Das Manifest, verfolgt",
        idle: "Wird nicht verfolgt.",
        follow: "Dem Manifest folgen",
        open: "Manifestdatei öffnen…",
        editor: "Einstellungen der Szene (AIM3DViewer), beim Tippen angewendet",
        refill: "Szene erneut lesen",
      },
      model: {
        title: "Die Modelldatei, verfolgt",
        idle: "Wird nicht verfolgt.",
        follow: "Der Modelldatei folgen",
        open: "Modelldatei öffnen…",
        hint: "Das Modell im Programm, in dem es entsteht, erneut speichern: das neue nimmt seinen Platz ein, Kamera, Kommentare und Schnitt bleiben.",
      },
      session: {
        title: "Kooperationsmodus",
        idle: "Keine Sitzung.",
        intro: "Alle, die den Link der Sitzung öffnen, sehen diese Szene so, wie Sie sie bewegen. Ein Telefon wird zur Fernbedienung eines Bildschirms.",
        start: "Sitzung starten",
        link: "Link der Sitzung",
        copy: "Link kopieren",
        copied: "Kopiert",
        leave: "Verlassen",
        send: "Die anderen sehen, was ich tue",
        receive: "Ich sehe, was die anderen tun",
        status: "In der Sitzung: {count}",
        hint: "Den Link auf einem anderen Bildschirm oder Telefon öffnen: Kamera, Jahr, Schnitt und Wetter bewegen sich gemeinsam.",
        browserOnly: "Hier vermittelt kein Server Sitzungen: der Link funktioniert in den anderen Tabs und Fenstern dieses Browsers.",
        nick: "Dein Name in der Sitzung",
        nickPlaceholder: "z. B. Anna",
        nickPrompt: "Dein Name in der Sitzung",
        nickSignedIn: "Angemeldet als {user}: der Name ist der des Kontos, hier für diese Sitzung änderbar.",
        join: "Der Sitzung beitreten",
        joinIntro: "Der Link öffnet die Sitzung {id}. Gib einen Namen an, den die anderen sehen, und tritt bei.",
        joinIdle: "Noch nicht in der Sitzung.",
        startOwn: "Stattdessen eine eigene starten",
        you: "Du: {nick}",
        youTag: "du",
        hostBadge: "Gastgeber",
        activeTitle: "Aktiv: {count}",
        pendingTitle: "Wartend: {count}",
        pendingCount: "wartend: {count}",
        approve: "Einlassen",
        refuse: "Ablehnen",
        remove: "Entfernen",
        autoAccept: "Neue Personen sofort einlassen",
        autoHint: "Wer den Link öffnet, kommt sofort herein.",
        manualHint: "Neue Personen warten in der Liste, bis du sie einlässt.",
        close: "Sitzung schließen",
        reopen: "Sitzung fortsetzen",
        waiting: "Warte darauf, dass der Gastgeber dich einlässt…",
        closedHost: "Die Sitzung ist geschlossen: niemand Neues kommt herein, nichts wird geteilt. Setze sie fort, um weiterzumachen.",
        closedGuest: "Der Gastgeber hat die Sitzung geschlossen. Sie geht hier weiter, sobald sie fortgesetzt wird.",
        closedJoin: "Diese Sitzung ist geschlossen. Beitreten geht wieder, sobald ihr Gastgeber sie fortsetzt.",
        rejected: "Der Gastgeber hat dich nicht eingelassen.",
        knock: "{nick} wartet darauf, in die Sitzung eingelassen zu werden.",
        knocks: "{count} Personen warten darauf, in die Sitzung eingelassen zu werden.",
        removedManual: "Neue Personen warten jetzt auf Einlass, so kommt die entfernte Person nicht sofort zurück.",
        leadingTag: "führt",
        youLead: "du führst",
        leads: "{nick} führt",
        passcode: "Kennwort",
        passcodeNew: "Neues Kennwort (mindestens 4 Zeichen)",
        passcodeSet: "Kennwort verlangen",
        passcodeClear: "Ohne Kennwort",
        passcodeOn: "Neue Personen geben das Kennwort an. Gib es getrennt vom Link weiter.",
        passcodeOff: "Ohne Kennwort: der Link genügt.",
        passcodeWrong: "Falsches Kennwort. Frag den Gastgeber noch einmal danach.",
        passcodeAsked: "Diese Sitzung verlangt ein Kennwort: der Gastgeber gibt es weiter.",
        presentation: "Nur ich führe (Präsentation)",
        presentationHint: "Die anderen schauen zu; in der Liste kannst du jemanden mitführen lassen.",
        everyoneLeads: "Alle können die Szene bewegen.",
        mayLeadTag: "darf führen",
        letLead: "Führen lassen",
        stopLead: "Führen beenden",
        watching: "Präsentation: du schaust zu",
      },
      history: {
        title: "Meine Sitzungen",
        refresh: "Aktualisieren",
        loading: "Deine Sitzungen werden gelesen…",
        empty: "Noch keine Sitzungen. Die angemeldet gestarteten erscheinen hier.",
        open: "offen",
        closed: "geschlossen",
        join: "Beitreten",
        active: "jetzt aktiv: {count}",
        participants: "teilgenommen: {count}",
        peak: "höchstens gleichzeitig: {count}",
        presentation: "Präsentation",
        passcode: "Kennwort",
        rename: "Umbenennen",
        renamePrompt: "Der Name der Sitzung in deiner Liste",
        forget: "Aus der Liste entfernen",
        forgetConfirm: "Diese Sitzung aus deiner Liste entfernen? Wer darin ist, bleibt; schließen oder fortsetzen kannst du sie dann nicht mehr.",
        durationHours: "{hours} Std. {minutes} Min.",
        durationMinutes: "{minutes} Min.",
      },
    },
    liveData: {
      title: "Live-Daten",
      toggle: "Live-Daten am Modell",
      url: "Adresse der Tabelle (CSV, JSON)",
      refresh: "Erneut lesen",
      refreshOff: "einmal",
      everySeconds: "alle {seconds} s",
      openFile: "Datei öffnen…",
      saveCsv: "Als CSV speichern",
      generate: "Aus dem Modell erzeugen",
      generateHint: "Eine Zeile je Teil des Modells, zum Ausfüllen. Eine offene Tabelle erhält die Teile, die ihr noch fehlen.",
      sectionColumns: "Was die Spalten tun",
      sectionSource: "Woher die Tabelle kommt",
      hint: "Zelle ändern (Pfeiltasten verschieben eine Zahl): das Modell folgt.",
      fileOnce: "Dieser Browser liest eine Datei einmal. In Chrome oder Edge bleibt die Datei verbunden: speichern, und das Modell folgt.",
      empty: "Noch keine Tabelle. Adresse angeben, Datei öffnen oder aus dem Modell erzeugen: eine Zeile je Teil des Modells, der Name des Teils in einer der Spalten.",
      none: "—",
      key: "Name des Teils in",
      color: "Farbe aus",
      ramp: "Farben",
      ramps: {
        heat: "Wärme (Gelb bis Rot)",
        viridis: "Viridis",
        blue: "Blautöne",
        green: "Grüntöne",
        traffic: "Grün bis Rot",
        diverging: "Blau – Weiß – Rot",
      },
      range: "Von – bis",
      min: "Niedrigster Wert",
      max: "Höchster Wert",
      label: "Beschriftung aus",
      unit: "Einheit",
      alert: "Alarm aus",
      alertLimits: "Unter / über",
      alertBelow: "Alarm unter",
      alertAbove: "Alarm über",
      alertEquals: "Wenn dort steht",
      visible: "Sichtbar, wenn",
      strength: "Farbstärke {value}",
      matched: "{found} von {total} Zeilen im Modell gefunden.",
      moreRows: "Die ersten {shown} von {total} Zeilen; alle steuern das Modell.",
      status: {
        none: "Keine Tabelle",
        loading: "Tabelle wird gelesen…",
        here: "dieses Fenster",
        live: "Live: {name}, alle {seconds} s",
        watching: "Live: {name}, nach dem Speichern erneut gelesen",
        static: "Tabelle: {name}",
        updated: "Letzte Änderung {time} ({count})",
        error: "Die Tabelle konnte nicht gelesen werden: {error}",
      },
      errors: {
        empty: "keine Tabelle in der Datei",
      },
    },
    sounds: {
      title: "Klänge",
      toggle: "Klänge in der Szene",
      expand: "Einstellungen zeigen",
      collapse: "Einstellungen ausblenden",
      play: "▶ Klänge abspielen",
      stop: "❚❚ Klänge anhalten",
      volume: "Lautstärke {value}",
      autoplay: "Beim Öffnen der Szene abspielen (ab dem ersten Klick)",
      on: "Hörbar",
      remove: "Entfernen",
      types: {
        ambient: "überall",
        point: "Punkt",
        spot: "Kegel",
      },
      typeHints: {
        ambient: "Überall (Umgebung)",
        point: "Von einem Punkt",
        spot: "Von einem Punkt, in einem Kegel",
      },
      empty: "Diese Szene hat noch keine Klänge. Unten hinzufügen: per URL oder aus einer Datei.",
      label: "Name",
      type: "Hörbar",
      sourceVolume: "Lautstärke {value}",
      distance: "Volle Lautstärke bis {value}",
      angle: "Kegel {value}",
      place: "Per Klick platzieren",
      aim: "Per Klick ausrichten",
      placeHint: "Auf das Modell klicken, wo der Klang herkommt.",
      aimHint: "Auf das Modell klicken, wohin der Klang gerichtet ist.",
      loop: "Wiederholen",
      years: "Hörbar in den Jahren (4D-Zeitleiste)",
      yearFrom: "Ab Jahr",
      yearTo: "Bis Jahr",
      fromFile: "Aus einer Datei: nur für diese Sitzung, nicht im Manifest gespeichert.",
      addType: "Neuer Klang, hörbar",
      url: "URL der Audiodatei",
      add: "Hinzufügen",
      addFile: "Aus einer Datei…",
      inRoom: "In der Raumakustik",
      acoustics: {
        title: "Raumakustik",
        on: "Die Klänge im Raum hören (sein Nachhall, aus dem Modell)",
        material: "Wände (wo der Name des Materials es nicht sagt)",
        materials: {
          stone: "Stein, Marmor, Beton",
          plaster: "Putz auf Mauerwerk",
          brick: "Unverputzter Ziegel",
          wood: "Holz",
          glass: "Glas",
          fabric: "Stoff, Vorhänge",
          ground: "Erde, Gras",
        },
        floor: "Böden",
        floors: {
          material: "Nach ihrem Material",
          pews: "Bänke, leer",
          people: "Bänke mit Menschen",
        },
        amount: "Nachhall {value}",
        here: "Hier berechnen (wo die Kamera ist)",
        computing: "Der Schall wird durch das Modell verfolgt… {value}",
        none: "Noch nicht berechnet: ins Gebäude gehen und die Schaltfläche drücken (das Abspielen der Klänge berechnet sie auch).",
        rt: "Nachhall {value}",
        volume: "Raum ≈ {value}",
        open: "offen {value}",
        c80: "Klarheit C80 {value}",
        critical: "der Raum so laut wie eine Quelle in {value}",
        detail: "{rays} Strahlen, {triangles} Dreiecke, {seconds} s",
        assumedUnit: "(das Modell in {unit} angenommen, wie seine Größe nahelegt: seine Einheit wird im Messfenster eingestellt)",
        errors: {
          noSurfaces: "Keine Flächen, die den Schall zurückwerfen: die Raumakustik braucht ein Netzmodell.",
          tooLarge: "Das Modell hat zu viele Dreiecke, um den Schall hindurch zu verfolgen.",
          failed: "Die Raumakustik konnte nicht berechnet werden.",
        },
      },
    },
    narration: {
      listen: "▶ Anhören",
      stop: "❚❚ Anhalten",
      field: "Erzählung: URL der Audiodatei",
      captions: "Untertitel: URL der WebVTT-Datei",
      tourOff: "Erzählungen auslassen",
      tourOn: "Erzählungen abspielen",
    },
    image: {
      title: "Bild",
      toggle: "Bildwerkzeuge",
      expand: "Einstellungen zeigen",
      collapse: "Einstellungen ausblenden",
      grid: "Alle Bilder",
      gridTitle: "Alle Bilder ({count})",
      closeGrid: "Schließen (Esc)",
      previous: "Vorheriges Bild (←)",
      next: "Nächstes Bild (→)",
      histogram: "Histogramm: Schwarz- und Weißpunkt ziehen; Pfeiltasten verschieben den letzten",
      histogramLog: "Logarithmische Skala",
      levelsAuto: "Auto",
      levelsAutoTitle: "Schwarz- und Weißpunkt aus dem Histogramm (je 0,5 % abgeschnitten)",
      levelsReset: "Schwarz- und Weißpunkt zurücksetzen",
      adjust: "Korrektur",
      brightness: "Helligkeit {value}",
      contrast: "Kontrast {value}",
      gamma: "Gamma {value}",
      saturation: "Sättigung {value}",
      channel: "Kanal",
      channels: {
        rgb: "Alle (Farbe)",
        red: "Rot",
        green: "Grün",
        blue: "Blau",
        luminance: "Luminanz (Grau)",
      },
      autoLevels: "Automatische Tonwerte (jeder Kanal auf vollen Umfang)",
      equalize: "Histogramm ausgleichen",
      invert: "Umkehren (Negativ)",
      enhance: "Verstärken",
      sharpen: "Schärfen {value}",
      relief: "Relief {value}",
      reliefAngle: "Licht von {value}",
      light: "Licht",
      lightPad: "Licht: auf der Scheibe ziehen - die Mitte beleuchtet von oben, der Rand streift; Pfeiltasten bewegen es",
      lightAzimuth: "Licht von {value}",
      lightElevation: "Lichthöhe {value}",
      edges: "Kanten {value}",
      dstretch: "Dekorrelationsstreckung (schwache Pigmente)",
      falseColor: "Falschfarben",
      falseColors: {
        none: "Keine",
        inferno: "Inferno",
        viridis: "Viridis",
        turbo: "Turbo",
      },
      compareHeading: "Vergleich",
      compare: "Mit dem Original",
      compareMode: "Zeigen",
      compareModes: {
        loupe: "In einer Lupe unter dem Cursor",
        line: "Links einer Linie",
      },
      loupeZoom: "Vergrößert {value}",
      split: "Linie",
      reset: "Zurücksetzen",
      save: "Bild speichern (PNG)",
      file: "Datei",
      format: "Format",
      pixels: "Pixel",
      shownAt: "gezeigt in {value}",
      deepZoom: "Kacheln bis zur vollen Auflösung beim Vergrößern",
      service: "IIIF-Bilddienst",
      bitDepth: "Farbtiefe",
      resolution: "Auflösung",
      noResolution: "nicht angegeben: Maße in Pixeln",
      physicalSize: "Größe",
      size: "Dateigröße",
      gps: "Ort (GPS)",
      tags: {
        title: "Titel",
        description: "Beschreibung",
        artist: "Autor",
        copyright: "Urheberrecht",
        date: "Aufgenommen",
        camera: "Kamera",
        lens: "Objektiv",
        exposure: "Belichtung",
        aperture: "Blende",
        iso: "Empfindlichkeit",
        focalLength: "Brennweite",
        software: "Software",
      },
    },
    modelKind: {
      forModel: "für dieses Modell",
      mesh: "3D-Modell",
      bim: "IFC-Gebäudemodell",
      pointcloud: "Punktwolke",
      splats: "Gaussian Splats",
      volume: "Volumen",
      audio: "Audio",
      image: "Bild",
    },
    pointCloud: {
      title: "Punktwolke",
      toggle: "Punktwolken-Einstellungen",
      collapse: "Einstellungen ausblenden",
      expand: "Einstellungen anzeigen",
      size: "Punktgröße ×{value}",
      sizeMode: "Größe",
      sizeModes: {
        adaptive: "Adaptiv (Scandichte)",
        fixed: "Fest (Pixel)",
      },
      shape: "Form",
      color: "Farbe",
      edl: "Eye-Dome Lighting {value}%",
      streamed: "Gestreamt: Details laden beim Heranzoomen.",
      points: "{total} Punkte",
      thinned: "{loaded} von {total} Punkten",
      shapes: {
        square: "Quadrat",
        round: "Rund",
        sphere: "Kugel",
      },
      classesTitle: "Klassen",
      autoClassified: "Klassen automatisch aus der Geometrie zugewiesen - bitte prüfen, bevor Sie sich darauf verlassen.",
      autoClassifiedModel: "Klassen automatisch von einem Modell zugewiesen - bitte prüfen, bevor Sie sich darauf verlassen.",
      classOther: "Klasse {value}",
      profile: "Profil",
      drawProfile: "Profil zeichnen",
      cancelProfile: "Abbrechen",
      clearProfile: "Profil entfernen",
      profileWidth: "Profilbreite {value}",
      classNames: {
        0: "Nie klassifiziert",
        1: "Unklassifiziert",
        2: "Boden",
        3: "Niedrige Vegetation",
        4: "Mittlere Vegetation",
        5: "Hohe Vegetation",
        6: "Gebäude",
        7: "Tiefer Punkt (Rauschen)",
        8: "Modell-Schlüsselpunkt",
        9: "Wasser",
        10: "Schiene",
        11: "Straßenoberfläche",
        12: "Überlappung",
        13: "Erdseil",
        14: "Leiterseil",
        15: "Mast",
        16: "Isolator",
        17: "Brückendeck",
        18: "Hohes Rauschen",
      },
      colorModes: {
        rgb: "RGB",
        intensity: "Intensität",
        height: "Höhe",
        classification: "Klassifikation",
        tile: "Detailstufen",
      },
    },
    certainty: {
      short: "LoC",
      field: "Grad der Gewissheit (LoC)",
      legendTitle: "Grad der Gewissheit (LoC)",
      none: "- nicht bewertet -",
      scope: "Gilt für",
      scopeObject: "Objekt",
      scopeGroup: "Gruppe (übergeordnetes Objekt)",
      unassessed: "Nicht bewertet",
      assessedCount: "Bewertete Objekte",
      opacity: "Deckkraft der Überlagerung",
      filter: "Nur diese Stufe anzeigen (erneut klicken zum Aufheben)",
      selectAll: "Alle auswählen",
      selectNone: "Keine auswählen",
      showView: "Grad der Gewissheit anzeigen",
      hideView: "Grad der Gewissheit ausblenden",
    },
    tour: {
      panel: "Geführte Tour",
      start: "Geführte Tour starten",
      stop: "Geführte Tour beenden",
      step: "Schritt {current} / {total}",
      previous: "Vorheriger Schritt (P)",
      next: "Nächster Schritt (N)",
      play: "Tour abspielen",
      pause: "Tour pausieren",
      close: "Tour schließen (Esc)",
      untitled: "Anmerkung ohne Titel",
      saveView: "Aktuelle Kameraansicht für die Tour speichern",
      replaceView: "Gespeicherte Tour-Ansicht durch die aktuelle Kameraansicht ersetzen",
      annotationCount: "Annotationen: {count}",
      idleHint: "Starten Sie die Führung durch die gespeicherten Annotationen oder blättern Sie mit ‹ › durch sie.",
      dismiss: "Führung ausblenden",
      showLeaderLines: "Hinweislinien der Annotationen einblenden",
      hideLeaderLines: "Hinweislinien der Annotationen ausblenden",
      showSpread: "Alle Annotationen rund um das Modell öffnen",
      hideSpread: "Annotationen rund um das Modell schließen",
      spreadLayer: "Annotationen",
      showStack: "Annotationen als Karten anzeigen",
      hideStack: "Annotationskarten ausblenden",
      stackLayer: "Annotationskarten",
    },
    animation: {
      player: "Animationsplayer",
      clip: "Animationsclip",
      allClips: "Alle Clips",
      timeline: "Animationszeit",
      speed: "Wiedergabegeschwindigkeit",
      play: "Abspielen (K)",
      pause: "Pause (K)",
      loopOn: "Schleife: an",
      loopOff: "Schleife: aus",
    },
    xr: {
      toggle: "In VR oder AR ansehen",
      title: "VR und AR",
      close: "Schließen",
      enterVr: "In VR ansehen",
      exitVr: "VR beenden",
      enterAr: "In AR ansehen",
      exitAr: "AR beenden",
      quickLook: "In AR Quick Look öffnen",
      preparing: "Modell wird vorbereitet…",
      arScale: "Größe in AR",
      scaleTable: "Auf dem Tisch",
      scaleReal: "Originalgröße",
      checking: "Prüfe, was dieses Gerät bietet…",
      unsupported: "Dieser Browser bietet weder VR noch AR. Öffnen Sie den Viewer im Browser einer VR-Brille oder auf dem Smartphone.",
      vrHint: "Mit dem Controller auf den Boden zeigen und den Abzug drücken, um dorthin zu springen.",
      hint: "In VR in Originalgröße; in AR auf dem Tisch oder in Originalgröße.",
    },
    sun: {
      title: "Sonne und Schatten",
      close: "Sonne ausschalten",
      time: "Tageszeit",
      date: "Tag",
      followTimeline: "Jahr der Zeitleiste",
      latitude: "Breite",
      longitude: "Länge",
      north: "Norden (°)",
      northHint: "Wo Norden in der Szene liegt: Grad im Uhrzeigersinn von -Z, von oben gesehen",
      play: "Tag abspielen",
      pause: "Tag anhalten",
      position: "Sonne {azimuth}° {compass}, {elevation}° über dem Horizont",
      night: "Die Sonne steht unter dem Horizont",
      riseSet: "Aufgang {sunrise}, Untergang {sunset}",
    },
    weather: {
      title: "Wetter",
      off: "Aus",
      close: "Schließen",
      clear: "Klarer Himmel",
      fog: "Nebel",
      rain: "Regen",
      snow: "Schnee",
      storm: "Gewitter",
      intensity: "Stärke",
      wind: "Wind",
      windDirection: "Windrichtung",
      mistHeight: "Nebelhöhe",
      mistDensity: "Nebeldichte",
      mistSpread: "Nebelverteilung",
      sky: "Himmel",
      surfaces: "Nasse Oberflächen und Schneedecke",
      sound: "Ton",
    },
    seasons: {
      title: "Jahreszeiten",
      off: "Keine",
      spring: "Frühling",
      summer: "Sommer",
      autumn: "Herbst",
      winter: "Winter",
    },
    scene: {
      title: "Vorgeschlagene Szene",
      semantic: {
        button: "Texte mit einem Sprachmodell lesen (etwa {size} MB, einmal geladen)",
        retry: "Sprachmodell erneut versuchen",
        starting: "Sprachmodell wird geladen…",
        loading: "Sprachmodell wird geladen… {percent}%",
        reading: "Texte werden gelesen…",
        failed: "Das Sprachmodell konnte nicht geladen werden.",
        done: "Das Sprachmodell hat {passages} Textabschnitte gelesen.",
        nothing: "Es gibt keinen Text für das Sprachmodell.",
      },
      close: "Schließen",
      intro: "Nach Regeln gewählt aus Dateiname, Metadaten, Manifest sowie Größe und Materialien des Modells. Nichts ändert sich, bevor Sie sie anwenden.",
      basis: "Worauf es beruht",
      apply: "Ausgewählte anwenden",
      undo: "Rückgängig",
      applied: "Angewendet. „Rückgängig“ stellt den vorherigen Zustand wieder her.",
      undone: "Vorheriger Zustand wiederhergestellt.",
      suggested: "(vorgeschlagen)",
      on: "an",
      off: "aus",
      unchanged: "unverändert",
      sunYearTimeline: "das Jahr der Zeitleiste",
      purpose: {
        documentation: "Dokumentation",
        presentation: "Präsentation",
      },
      confidence: {
        high: "sicher",
        medium: "ziemlich sicher",
        low: "unsicher",
      },
      setting: {
        outdoor: "im Freien",
        indoor: "Innenraum",
        studio: "ein einzelnes Objekt",
      },
      size: {
        object: "ein kleines Objekt",
        "large-object": "ein großes Objekt",
        building: "ein Gebäude",
        site: "ein Gelände oder eine Landschaft",
      },
      kind: {
        mesh: "Modell: ein Mesh",
        pointcloud: "Modell: eine Punktwolke",
        splats: "Modell: Gaussian Splats",
        audio: "Modell: das Spektrogramm eines Klangs",
        image: "Modell: ein 2D-Bild",
      },
      unit: {
        user: "Einheit von Ihnen gesetzt",
        manifest: "Einheit aus dem Manifest",
        file: "Einheit aus der Datei",
        config: "Einheit aus den Einstellungen",
        default: "Einheit unbekannt, als Meter angenommen",
      },
      source: {
        manifest: "dem Manifest",
        text: "den Metadaten",
        timeline: "der Zeitleiste",
        year: "einer Jahreszahl in den Metadaten",
        century: "einem Jahrhundert in den Metadaten",
        geonames: "einem in den Texten genannten Ort (GeoNames)",
      },
      season: {
        winter: "Winter",
        spring: "Frühling",
        summer: "Sommer",
        autumn: "Herbst",
      },
      sunTime: {
        sunsetBefore: "{hours} h vor Sonnenuntergang",
        sunsetAfter: "{hours} h nach Sonnenuntergang",
        sunriseBefore: "{hours} h vor Sonnenaufgang",
        sunriseAfter: "{hours} h nach Sonnenaufgang",
      },
      fact: {
        size: "Größe: {size} ({unit})",
        baked: "Beleuchtung bereits in Texturen oder Farben (ein Scan oder Splats)",
        location: "Ort: {place} (aus {source})",
        year: "Jahr: {year} (aus {source})",
        keywords: "Gefundene Wörter: {words}",
        semantic: "Texte von einem Sprachmodell gelesen ({model}, im Browser)",
        shape: "Geometrie: Flächen nach oben {up}, unten {down}, seitlich {sideways}; Boden {ground} der Grundfläche; Wände von innen aus {enclosure} der Richtungen",
        setting: "Umgebung: {setting} ({confidence})",
      },
      uncertain: {
        place: "Der Ort ist unbekannt: Die Sonne steht wie am Standardort (50° N, 10° E). Legen Sie ihn unter „Sonne und Schatten“ fest.",
        placeGuess: "Der Ort ist eine Vermutung: {name}. Prüfen Sie ihn unter „Sonne und Schatten“.",
      },
      reason: {
        keywords: "die Texte nennen {words}",
        size: "Größe: {size}",
        ifc: "ein IFC-Gebäudemodell",
        noEvidence: "nichts verrät, wo es steht",
        splatsBaked: "Gaussian Splats bringen ihre eigene Beleuchtung mit",
        pointsNoNormals: "Punkte ohne Normalen nehmen kein Licht an",
        notOutdoor: "nicht im Freien: {setting}",
        documentationNeutral: "Dokumentation: gleichmäßiges Licht, das nichts verbirgt",
        outdoorPresentation: "im Freien, in seinem eigenen Licht gezeigt",
        bakedSun: "die Texturen haben eigenes Licht und eigene Schatten",
        place: "der Ort aus {source}",
        placeNamed: "die Texte nennen {name} (GeoNames)",
        semantic: "das Sprachmodell liest: {setting} ({percent}%)",
        semanticPurpose: "das Sprachmodell liest: {purpose} ({percent}%)",
        semanticRelief: "das Sprachmodell liest ein Relief zum Lesen ({percent}%)",
        enclosed: "Wände ringsum, von innen gesehen ({percent}% der Richtungen)",
        ceiling: "eine Decke über einem Boden",
        ground: "offener Boden ({percent}% der Grundfläche)",
        flat: "flach und weit: ein Gelände",
        thinPlate: "eine dünne Platte: Relief zum Lesen",
        yearTimeline: "das Jahr folgt der Zeitleiste",
        year: "das Jahr {year}, aus {source}",
        season: "Jahreszeit: {season}",
        timeDawn: "Morgen, wie die Texte sagen",
        timeNoon: "Mittag, wie die Texte sagen",
        timeDusk: "Abend, wie die Texte sagen",
        timeAfternoon: "später Nachmittag: tiefe Sonne und lange Schatten zeigen die Form",
        hidesGeometry: "Dokumentation: ein Wetter würde die Geometrie verdecken",
        weatherNamed: "die Texte nennen {words}",
        clearSky: "klarer Himmel mit Dunst zum Horizont",
        phoneLighter: "leichter auf einem Telefon",
        presentationNoRaking: "Präsentation: Streiflicht dient zum Lesen von Relief",
        relief: "Relief zum Lesen: {words}",
        studioRelief: "ein Objekt: Streiflicht zeigt seine Oberfläche",
        noRelief: "kein Relief erwähnt",
        noNormals: "das Modell hat keine Normalen",
        agxSun: "AgX erhält die Lichter der Sonne",
        neutralColours: "Neutral erhält die Farben treu",
        aoPoints: "nicht für Punktwolken",
        phonePerformance: "zu aufwendig für ein Telefon",
        bakedAo: "die Schattierung steckt schon in den Texturen",
        aoHeavy: "zu viele Dreiecke",
        aoShape: "Kontaktschatten heben die Form hervor",
        unlit: "die Materialien ignorieren Licht",
        surroundingsType: "die Texte nennen die Art: {kind}",
        surroundingsPeriod: "{period} (um {year})",
        surroundingsTypical: "eine typische Umgebung dieser Art und Zeit, nicht die dieses Ortes; als generiert gekennzeichnet",
        surroundingsNoPlace: "die Region ist unbekannt: Mitteleuropa angenommen",
        surroundingsTerrainReal: "das Gelände aus Höhendaten des Ortes (offene Terrain Tiles)",
        surroundingsMoat: "ein Graben um die Burg, mit Brücke",
        surroundingsMasonry: "aus {masonry} gebaut, wie in der Region (ungefähr)",
        surroundingsTimeline: "sie folgen der Zeitleiste: die Epoche und wie weit die Siedlung bis zum Jahr gewachsen ist",
        surroundingsUnitUnknown: "die Einheit des Modells ist unbekannt: sein Maßstab zu den Häusern ist geschätzt",
        surroundingsDocumentation: "Dokumentation: nur, was aufgenommen wurde",
        surroundingsSmall: "kein Gebäude und keine Stätte",
        surroundingsNoType: "die Texte sagen nicht, was für ein Ort es ist",
        surroundingsNoYear: "die Texte nennen weder Jahr noch Jahrhundert",
        surroundingsOtherPeriod: "noch keine Umgebung für das Jahr {year} (nur 900-2025)",
        surroundingsOtherRegion: "noch keine Umgebung für diese Region (nur Europa)",
        surroundingsMediterranean: "Mittelmeerraum: Stein und Putz, flache Ziegeldächer, Zypressen und Olivenhaine",
        surroundingsNordic: "der Norden: Holz in Falunrot und Ocker, Grasdächer, weiß gekalkte Kirchen, Fichten und Kiefern",
        surroundingsBritish: "Britische Inseln: Stein und Backstein, Reet und Schiefer, viereckige Kirchtürme, Felder mit Hecken",
        surroundingsEastern: "Osteuropa: Blockhäuser unter Stroh, Holzkirchen mit Zwiebelkuppeln, Birken und Kiefern",
        surroundingsJapanese: "Japan: Holzhäuser unter Walmdächern aus grauen Ziegeln oder Stroh, Tempel und Pagoden, Reisfelder, Kiefern und Ahorne",
        surroundingsAfrican: "Westafrika, der Sahel: runde Lehmhäuser unter kegelförmigem Stroh, Lehmstädte mit Flachdächern, Lehmmoscheen mit Minaretten, Akazien und Baobabs, kein Schnee in der Trockenzeit",
      },
    },
    surroundings: {
      title: "Generierte Umgebung",
      badge: "Generierte Umgebung: {what}. Typisch, nicht die dieses Ortes.",
      reshuffle: "Andere Anordnung",
      toRealistic: "Realistisches Aussehen",
      toSchematic: "Schematisches Aussehen",
      oldMap: {
        layout: "Straßen und Gebäude von {year} aus der alten Karte",
        overlay: "auf einer alten Karte ({attribution})",
        overlayFailed: "die alte Karte konnte nicht geladen werden",
        read: "Straßen und Gebäude der alten Karte lesen (KI)",
        save: "Das Gelesene speichern (GeoJSON), um es zu prüfen und zu berichtigen",
        layoutAi: "Straßen und Gebäude von der KI aus der alten Karte gelesen - bitte prüfen",
        layoutHistorical: "Straßen und Gebäude von {year} (© OpenHistoricalMap-Mitwirkende)",
        reading: "die KI liest die alte Karte…",
        readFailed: "die alte Karte konnte nicht gelesen werden: {error}",
      },
      masonry: {
        brick: "Backstein",
        stone: "Stein",
      },
      timeline: {
        year: "{year}, der Zeitleiste folgend",
        outside: "keine für {year} (sie umfasst 900-2025)",
      },
      terrain: {
        real: "auf dem echten Gelände des Ortes",
        past: "das Gelände wie damals: spätere {what} entfernt",
        change: { reservoir: "Stauseen", dam: "Dämme", quarry: "Steinbrüche", landfill: "Deponien", heap: "Halden", embankment: "Böschungen" },
        loading: "Gelände wird geladen…",
        failed: "generierte Hügel (das Gelände konnte nicht geladen werden)",
        map: "heutige Flüsse und Seen (© OpenStreetMap-Mitwirkende)",
        mapLoading: "Gewässer werden geladen…",
        mapAi: "die Gewässer von der KI aus der alten Karte gelesen",
        mapFile: "die Gewässer von {year} aus der eigenen Karte des Modells",
        mapHistorical: "die Gewässer von {year} (© OpenHistoricalMap-Mitwirkende)",
      },
      off: "Generierte Umgebung entfernen",
      unitGuessed: "das Modell in {unit} angenommen (seine Einheit ist unbekannt)",
      edit: {
        title: "Die alte Karte, von der KI gelesen",
        correct: "Korrigieren",
        draw: "Zeichnen",
        finish: "Fertig",
        delete: "Löschen",
        undo: "Rückgängig",
        save: "GeoJSON speichern",
        summary: "{count} Objekte gelesen; {edited} von Hand geändert. Über der Karte prüfen, dann speichern.",
        hint: "Einen Punkt ziehen, um ihn zu verschieben; eine Linie anklicken, um sie zu wählen, Entf löscht sie. {count} Objekte, {edited} von Hand geändert.",
        drawing: "Die Punkte auf dem Gelände anklicken (bisher {points}); Doppelklick oder Enter beendet, Esc bricht ab.",
        kind: { road: "Straße", building: "Gebäude", field: "Feld", river: "Fluss", lake: "See oder Teich", wall: "Mauer" },
      },
      panel: {
        show: "Um das Modell zeigen",
        year: "Jahr",
        followTimeline: "Dem Jahr der Zeitleiste folgen",
        kind: "Ort",
        style: "Darstellung",
        season: "Jahreszeit",
        water: "Wasser (Graben, Fluss)",
        terrain: "Das echte Gelände des Ortes",
        pastTerrain: "Das Gelände wie damals (ohne spätere Stauseen, Steinbrüche, Halden)",
        life: "Leben: Menschen, Fuhrwerke und Autos, Boote",
        styles: { schematic: "schematisch", realistic: "realistisch" },
        note: "Eine typische Umgebung dieser Art und Zeit, nach Regeln erzeugt - nicht die dieses Ortes. Jahre 900-2025; Mittel- und Osteuropa, der Norden, die Britischen Inseln, der Mittelmeerraum.",
        noPlace: "Zuerst den Ort setzen (Sonnenstudie), für das echte Gelände",
        noModel: "Zuerst ein Modell öffnen.",
        region: "Region",
        play: "Die Jahre abspielen",
        pause: "Anhalten",
        milestone: "{year}: {period} - {what}",
        changes: {
          medieval: "Stadtgründungen: Mauern mit Türmen, Kirchen aus Backstein oder Stein, Bürgerhäuser giebelständig",
          "early-modern": "höhere Bürgerhäuser, Barockkirchen, Erdwälle mit Bastionen",
          industrial: "die Mauern fallen: ein Ring, die Eisenbahn mit Bahnhof, Fabriken, Mietshäuser",
          modern: "Wohnblocks mit Flachdach in hellem Putz",
          postwar: "bis etwa 1950 Kriegsruinen; dann Plattenbausiedlungen, LPG und Kolchosen, zusammengelegte Felder",
          contemporary: "die Siedlungen in Pastell saniert, Einfamilienhäuser am Rand, ein Markt mit Parkplatz vor der Stadt",
        },
        close: "Schließen",
      },
      kind: {
        castle: "Siedlung unter einer Burg",
        town: "Stadt",
        church: "Dorf um eine Kirche",
        village: "Dorf",
        monastery: "Klosterbezirk",
        manor: "Gutshaus mit Park und Hof",
        "manor-farm": "Vorwerk",
        shtetl: "Schtetl",
        port: "Hafenstadt",
      },
      period: {
        "early-medieval": "Frühmittelalter",
        medieval: "Spätmittelalter",
        "early-modern": "Frühe Neuzeit",
        industrial: "19. Jahrhundert",
        modern: "frühes 20. Jahrhundert",
        postwar: "nach 1945",
        contemporary: "nach 1990",
      },
      region: {
        central: "Mitteleuropa",
        mediterranean: "Mittelmeerraum",
        nordic: "Der Norden",
        british: "Britische Inseln",
        eastern: "Osteuropa",
        japanese: "Japan",
        african: "Westafrika (Sahel)",
      },
    },
    photos: {
      title: "Historische Fotos",
      closePanel: "Schließen",
      empty: "Noch keine Fotos. Fügen Sie eines aus der aktuellen Ansicht hinzu.",
      opacity: "Foto",
      swipe: "Trennlinie statt Überblenden",
      divider: "Ziehen, um Foto und Modell zu vergleichen",
      return: "Zurück zur Ansicht des Fotos",
      hide: "Foto ausblenden",
      align: "Ausrichten",
      cancelAlign: "Ausrichten beenden",
      alignHint: "Bewegen Sie die Kamera, bis das Modell über dem Foto liegt, dann Objektiv und Neigung einstellen.",
      fov: "Objektiv (Bildwinkel)",
      roll: "Neigung",
      save: "Ansicht speichern",
      remove: "Foto entfernen",
      add: "Foto hinzufügen",
      url: "Bild-URL oder IIIF info.json",
      label: "Titel",
      year: "Jahr",
      addUrl: "Hinzufügen",
      addFile: "Aus Datei…",
      onSite: {
        open: "Vor Ort (Kamera)",
        openTitle: "Das Foto mit der Kamera über den Ort legen",
        pick: "Tippen Sie auf das Foto, das Sie vor Ort sehen möchten.",
        title: "Das Foto vor Ort",
        close: "Kamera schließen",
        hint: "Stellen Sie sich dorthin, wo das Foto aufgenommen wurde. Mit einem Finger verschieben, mit zwei zoomen und drehen, bis es über dem Ort liegt.",
        starting: "Kamera wird gestartet…",
        fade: "Überblenden",
        divider: "Trennlinie",
        dividerHandle: "Ziehen, um damals und heute zu vergleichen",
        peek: "Halten: damals",
        peekTitle: "Halten, um nur das Foto zu sehen",
        reset: "Zurücksetzen",
        capture: "Vergleich speichern",
        captured: "Vergleich gespeichert.",
        captureFailed: "Der Vergleich konnte nicht gespeichert werden: der Server des Fotos erlaubt es nicht.",
      },
    },
    menus: {
      hideMenus: "Menüs ausblenden: nur die Szene",
      showMenus: "Menüs einblenden",
      look: "Darstellung",
      analysis: "Analyse",
      measure: "Messen",
      tools: "Werkzeuge",
      story: "Geschichte",
      model: "Modell",
      file: "Datei",
      settings: "Einstellungen & Hilfe",
      more: "Mehr",
      close: "Schließen",
    },
    variantAdd: {
      title: "Rekonstruktionsvariante hinzufügen",
      intro: "{file}, anstelle dessen gezeigt, was sie ersetzt. Als .one4d speichern, um sie zu behalten.",
      name: "Name dieser Variante",
      certainty: "Grad der Gewissheit",
      certaintyNone: "Nicht bewertet",
      original: "Name des Modells, wie es ist",
      originalDefault: "Wie modelliert",
      replaces: "Was sie im Modell ersetzt",
      replacesHint: "Mit dem Modell, wie es ist, sichtbar, mit dieser Variante verborgen. Nichts angehakt: die Variante ist eine Ergänzung.",
      add: "Variante hinzufügen",
      place: "Platzierung",
      placeFile: "Wie in der Datei (Koordinaten des Modells)",
      placeFit: "An das Ersetzte angepasst",
      adjust: "Danach von Hand ausrichten",
      target: "Wovon es eine Variante ist",
      targetGroup: "Eine weitere Hypothese zu: {what}",
      targetNew: "Eine Variante eines anderen Teils des Modells",
      group: "Name dieses Teils",
      groupPlaceholder: "z. B. Turm",
      existingGroup: "Name der vorhandenen Varianten",
      groupPlaceholderExisting: "z. B. Dach",
      button: "Variante aus Datei hinzufügen",
    },
    variantPlace: {
      title: "„{name}“ platzieren",
      open: "Am Modell platzieren…",
      move: "Verschieben",
      rotate: "Drehen",
      scale: "Skalieren",
      scaleValue: "Maßstab",
      units: "Datei in",
      unitsHint: "Einheiten der Datei, das Modell in Metern",
      fit: "An das Ersetzte anpassen",
      fitNone: "Sie ersetzt nichts: eine Ergänzung bleibt, wo sie ist",
      reset: "Wie in der Datei",
      done: "Fertig",
    },
    compare: {
      title: "Vergleichen",
      open: "Zwei Varianten nebeneinander vergleichen",
      close: "Vergleich schließen",
      years: "Zwei Jahre vergleichen",
      left: "Linke Seite",
      right: "Rechte Seite",
      divider: "Ziehen zum Vergleichen (Pfeiltasten verschieben)",
      toSplit: "Nebeneinander",
      toSplitHint: "Beide Seiten nebeneinander zeigen",
      toSwipe: "Wischen",
      toSwipeHint: "Beide Seiten in einer Ansicht, durch eine Trennlinie geteilt",
      variantsGroup: "Varianten",
      timelineGroup: "Zeitleiste",
      shadingGroup: "Schattierung",
      leftLighting: "Linke Seite: Beleuchtung",
      rightLighting: "Rechte Seite: Beleuchtung",
      lightingCurrent: "Beleuchtung wie eingestellt",
      lightingNoEnvironment: "Ohne Umgebungskarte",
      lightingEnvironment: "Umgebung: {name}",
      openLook: "Schattierung/Beleuchtung nebeneinander",
      variantsTitle: "Rekonstruktionsvarianten",
      variantsGroupDefault: "Varianten",
      expand: "Varianten zeigen",
      collapse: "Varianten ausblenden",
    },
    timeline: {
      title: "Zeitleiste",
      year: "Jahr",
      play: "Abspielen (K)",
      pause: "Pause (K)",
      previous: "Vorheriger Punkt",
      next: "Nächster Punkt",
      speed: "Wiedergabegeschwindigkeit",
      collapse: "Zeitleiste einklappen",
      expand: "Zeitleiste ausklappen",
      about: "Über diese Zeitleiste",
      documented: "Belegt",
      modelled: "Modelliert",
      circa: "um {year}",
      bce: "{year} v. Chr.",
      source: "Quelle: {source}",
    },
    measurement: {
      title: "Messungen",
      close: "Messungen schließen (beendet das Messen und löscht sie)",
      distance: "Entfernung",
      angle: "Winkel",
      area: "Fläche",
      dimensions: "Modellabmessungen",
      surface: "Oberfläche",
      volume: "Volumen",
      volumeNote: "Nur für geschlossene Netze gültig",
      perimeter: "Umfang",
      segments: "{count} Segmente",
      finish: "Fertig",
      finishHint: "Aktuelle Messung abschließen (Enter)",
      clear: "Leeren",
      clearAll: "Messungen löschen",
      modelUnit: "Modelleinheit",
      unitLine: "Modelleinheit: {unit} ({source})",
      unitImplausible: "Das Modell ist {size} groß - stimmt die Einheit?",
      unitUse: "Modell als in {unit} gezeichnet behandeln",
      unitKeep: "{unit} ist richtig",
      displaySystem: "Anzeigen in",
      metric: "Metrisch",
      imperial: "Imperial",
      unitSource: {
        user: "Ihre Wahl",
        manifest: "aus dem Manifest",
        file: "aus der Datei",
        config: "Viewer-Einstellungen",
        default: "Standard",
      },
      unitNames: {
        auto: "Automatisch (Manifest, Datei oder Meter)",
        m: "Meter",
        cm: "Zentimeter",
        mm: "Millimeter",
        in: "Zoll",
        ft: "Fuß",
      },
      hint: {
        distance: "Klicken Sie Punkte auf dem Modell an, um einen Pfad zu messen.",
        angle: "Klicken Sie einen Startpunkt, den Scheitelpunkt und einen Endpunkt an.",
        area: "Klicken Sie die Ecken einer Fläche an; klicken Sie erneut auf den ersten Punkt oder drücken Sie Enter, um sie zu schließen.",
      },
    },
    clipping: {
      title: "Schnittebenen",
      toggleAxis: "Schnitt entlang {axis}",
      position: "Position {axis}",
      flip: "Behaltene Seite umkehren",
      fill: "Schnittfüllung",
      planeColor: "In der Farbe der Ebene",
      hatch: "Schraffiert",
      box: "Schnittbox",
      boxTitle: "Jede Achse von beiden Seiten schneiden: eine Box um das, was zu sehen sein soll",
      boxLow: "{axis}: die andere Seite der Box",
      boxValueTitle: "{axis}: die Box von - bis, vom Rand des Modells - beide Werte eingeben",
      alignFace: "An Fläche ausrichten",
      alignFaceTitle: "Tippen Sie auf eine Fläche des Modells: eine Schnittebene dort, parallel zu ihr",
      removeFace: "Ebene an der Fläche entfernen",
      facePosition: "Wie tief die Ebene an der Fläche reicht",
      faceValueTitle: "Wie tief hinter der Fläche - Wert eingeben",
      export: "Zeichnung (SVG)",
      splatsOnly: "Gaussian Splats haben keine Oberfläche: Sie werden geschnitten, ohne Füllung, Zeichnung oder Ebene an einer Fläche",
      exportTitle: "Den Schnitt entlang der zuletzt bewegten Ebene als Zeichnung mit Maßstab herunterladen",
      sectionTitle: "Schnitt",
      ghost: "Weggeschnittenen Teil zeigen",
      valueTitle: "{axis}: vom Rand des Modells ({percent} % weggeschnitten) - Wert eingeben",
      reset: "Zurücksetzen",
    },
    contextMenu: {
      editMaterial: "Material „{name}” bearbeiten",
      aria: "Aktionen",
      ask: "Zu diesem Element fragen",
      hide: "Element ausblenden",
      showHidden: "Ausgeblendete Elemente zeigen ({count})",
      focus: "Auf diesen Punkt zoomen",
      reset: "Ansicht zurücksetzen",
      showAll: "Alle Elemente zeigen",
      sameType: "Alle dieses Typs auswählen",
      sameTypeFound: "{count} Element(e) dieses Typs",
      isolate: "Nur dieses Element zeigen",
      copyGuid: "GlobalId kopieren",
      guidCopied: "Kopiert: {value}",
      measure: "Von hier messen",
      annotate: "Hier annotieren",
      cut: "Hier horizontal schneiden",
      removeCuts: "Schnitte entfernen",
      copyPoint: "Koordinaten kopieren",
      pointCopied: "Kopiert: {value}",
      copyFailed: "Kopieren nicht möglich: {value}",
      finishMeasurement: "Messung abschließen",
      undoPoint: "Letzten Punkt entfernen",
      cancelMeasurement: "Messung verwerfen",
      stopMeasuring: "Messen beenden",
      annotateFaces: "Ausgewählte Flächen annotieren ({count})",
      clearFaces: "Auswahl aufheben",
      stopPicking: "Flächenauswahl beenden",
    },
    materials: {
      applySuggested: "Anwenden",
      applyAllSuggested: "Von den Namen vorgeschlagene Arten anwenden ({count})",
      suggested: "Der Name legt nahe: {type}",
      title: "Materialien",
      unnamed: "Material {number}",
      empty: "Dieses Modell hat keine bearbeitbaren Materialien (eine Punktwolke oder Splats).",
      showOriginal: "Materialien zeigen",
      filter: "Suchen…",
      filterLabel: "Ein Material nach Namen suchen",
      reset: "Zurücksetzen",
      resetHint: "Das Material wie geladen",
      presets: "Materialart",
      group: {
        glass: "Glas",
        wood: "Holz",
        walls: "Wände & Stein",
        metal: "Metall",
        other: "Sonstiges",
      },
      preset: {
        glass: "Glas",
        frostedGlass: "Milchglas",
        tintedGlass: "Getöntes Glas",
        water: "Wasser",
        lightWood: "Helles Holz",
        darkWood: "Dunkles Holz",
        varnishedWood: "Lackiertes Holz",
        plaster: "Putz",
        paintedWall: "Gestrichene Wand",
        concrete: "Beton",
        brick: "Ziegel",
        sandstone: "Sandstein",
        marble: "Marmor",
        terracotta: "Terrakotta",
        ceramic: "Glasierte Keramik",
        steel: "Stahl",
        aluminium: "Aluminium",
        iron: "Eisen",
        brass: "Messing",
        gold: "Gold",
        copper: "Kupfer",
        bronze: "Bronze",
        mirror: "Spiegel",
        plastic: "Kunststoff",
        rubber: "Gummi",
        fabric: "Stoff",
        clay: "Ton",
        light: "Lichtquelle",
      },
      keepTexture: "Textur behalten",
      properties: "Eigenschaften",
      field: {
        color: "Farbe",
        roughness: "Rauheit",
        metalness: "Metallisch",
        opacity: "Deckkraft",
        transmission: "Transmission (Glas)",
        clearcoat: "Klarlack",
        emissive: "Leuchtfarbe",
        emissiveIntensity: "Leuchtstärke",
        doubleSided: "Beide Seiten",
      },
      resetAll: "Alle Materialien zurücksetzen",
      saveNote: "Mit den Einstellungen des Modells gespeichert: Datei > Einstellungen speichern.",
      shadingNote: "Ein anderer Schattierungsmodus ist an: Änderungen zeigen sich mit den Originalmaterialien.",
      picking: "Auf das Modell klicken… (Esc: abbrechen)",
      pick: "Am Modell wählen",
      count: "{count} Materialien",
      edited: "geändert",
      meshes: "{count} Teile",
      basedOn: "Art: {type}",
      editedCopy: "Geändert (das Original bleibt erhalten)",
      asLoaded: "Wie geladen",
    },
    performance: {
      heavy: "Ein schweres Modell für dieses Gerät ({triangles} Mio. Dreiecke).",
      title: "Renderqualität",
      quality: {
        high: "Volle Qualität",
        balanced: "Ausgewogen",
        fast: "Schnell",
      },
      lowered: "Renderqualität: {quality}.",
      undo: "Rückgängig",
      slow: "Die Ansicht ruckelt (etwa {fps} Bilder pro Sekunde).",
      offer: {
        balanced: "Ausgewogen: ohne Umgebungsverdeckung, auf hochauflösenden Bildschirmen etwas weniger scharf.",
        fast: "Schnell: ohne Nachbearbeitung, geringere Auflösung.",
      },
      lower: "Zu „{quality}” wechseln",
    },
    prepare: {
      badge: "{count} zu beheben",
      title: "Für die Veröffentlichung vorbereiten",
      intro: "Bevor die Einstellungen ins Repositorium gehen und die Renderings entstehen: was darin zu sehen wäre und nicht sollte.",
      recheck: "Erneut prüfen",
      next: "Weiter",
      fixed: "Behoben: {count}.",
      fixAll: "Alles beheben ({count})",
      passed: "In Ordnung: {count}",
      orientationHint: "Seine größten flachen Flächen liegen seitlich, nicht unten.",
      summary: {
        wait: "Warte auf das Modell…",
        fix: "Zu beheben: {fixes} · Tipps: {tips}",
        ready: "Bereit zur Veröffentlichung · Tipps: {tips}",
      },
      guard: {
        save: "Vor dem Speichern: {count} Dinge zu beheben",
        preview: "Vor dem Vorschaubild: {count} Dinge zu beheben",
        thumbnails: "Vor den Renderings: {count} Dinge zu beheben",
        review: "Ansehen",
        continue: "Trotzdem fortfahren",
      },
      step: {
        frontNone: "Vorderseite: die Seite, von der die Startansicht blickt (noch keine gespeichert: die Vorderseite der Datei)",
        front: "Vorderseite: die Seite, von der die Startansicht blickt ({angle}°)",
        save: "Einstellungen speichern",
        saved: "Gespeichert um {time}",
        changed: "Seit dem Speichern geändert",
        unsaved: "In dieser Sitzung nicht gespeichert",
        thumbnails: "Renderings erzeugen",
        thumbnailsNote: "Neun Ansichten des Modells, wie es jetzt aussieht",
        preview: "Hauptvorschaubild erzeugen",
        previewNote: "Aus der aktuellen Ansicht",
      },
      fix: {
        suggested: "Arten anwenden",
        orientation: "Aufrichten",
        ground: "Auf den Boden stellen",
        framing: "Modell einpassen",
        brighter: "Aufhellen",
        darker: "Abdunkeln",
        clipping: "Schnitte entfernen",
        measurements: "Entfernen",
        faces: "Auswahl aufheben",
        hide: "Ausblenden",
        off: "Ausschalten",
        clearSelection: "Hervorhebung aufheben",
        shading: "Originalmaterialien",
        quality: "Volle Qualität",
        materials: "Materialien öffnen",
        metadata: "Validierungsbericht",
      },
      check: {
        suggested: "Materialarten aus den Namen: {count}",
        suggestedDetail: "Namen wie „Glas” oder „Holz” bei noch unveränderten Materialien: ihre Arten mit einem Klick (in Ansicht > Materialien rückgängig).",
        loading: "Das Modell lädt noch",
        loadingDetail: "Erneut prüfen, sobald das vollständige Modell angezeigt wird.",
        orientationOk: "Steht aufrecht",
        upsideDown: "Das Modell scheint auf dem Kopf zu stehen",
        onSide: "Das Modell scheint auf der Seite zu liegen",
        orientationDetail: "Seine flache Basis ist nicht unten. Die Hochachse {axis} würde es aufrichten.",
        orientationRotated: "Es wurde von Hand gedreht: die Drehung prüfen.",
        groundOk: "Steht auf dem Boden",
        floating: "Das Modell schwebt über dem Boden",
        sunk: "Das Modell reicht unter den Boden",
        groundDetail: "Um {share} seiner Höhe.",
        framingOk: "Das ganze Modell ist in der Ansicht",
        inside: "Die Ansicht liegt im Modell",
        insideDetail: "Für einen Innenraum in Ordnung; so zeigen ihn die gespeicherte Startansicht und das Vorschaubild.",
        cut: "Ein Teil des Modells liegt außerhalb der Ansicht",
        small: "Das Modell ist in der Ansicht klein",
        cutDetail: "Etwa {percent} davon sind in der gespeicherten Startansicht und im Vorschaubild abgeschnitten.",
        smallDetail: "Es füllt etwa {percent} der Ansicht.",
        exposureOk: "Gut beleuchtet",
        dark: "Das Modell wirkt zu dunkel",
        bright: "Das Modell wirkt zu hell",
        exposureDetail: "Mittlere Helligkeit {percent}.",
        toolsOk: "Keine Werkzeuge mehr an",
        toolDetail: "Sie wären in den Renderings zu sehen.",
        clipping: "Schnittebenen schneiden das Modell",
        measurements: "Messungen liegen auf dem Modell",
        faces: "Flächen sind ausgewählt",
        transform: "Die Griffe zum Verschieben / Drehen sind sichtbar",
        lightTransform: "Die Griffe des Lichts sind sichtbar",
        wireframe: "Drahtgitter ist an",
        certainty: "Die Farben der Gewissheitsstufen sind an",
        selection: "Teile sind hervorgehoben",
        shading: "Schattierung: {mode}",
        shadingDetail: "Die Renderings zeigen diesen Modus, nicht die Materialien.",
        weather: "Wetter: {type}",
        weatherDetail: "Es wäre in den Renderings zu sehen; in Ordnung, wenn gewollt.",
        quality: "Renderqualität gesenkt: {quality}",
        qualityDetail: "Die Renderings hätten eine geringere Auflösung, ohne einige Effekte.",
        unitsLarge: "Stimmt die Einheit? Das Modell misst {size}",
        unitsSmall: "Stimmt die Einheit? Das Modell misst nur {size}",
        unitsDetail: "Die Datei nennt ihre Einheit nicht: im Messmenü einstellen - Maße und Sonne hängen davon ab.",
        black: "Schwarze Materialien",
        invisible: "Unsichtbare Materialien",
        heavy: "Schwer für Telefone",
        heavyDetail: "{triangles} Mio. Dreiecke, Texturen bis {texture} px: die optimierte Kopie des Workers lädt schneller.",
        metadata: "Metadaten und Rechte",
        metadataDetail: "Der Validierungsbericht prüft Titel, Beschreibung und Lizenz.",
      },
    },
    shortcuts: {
      title: "Steuerung",
      mouse: "Maus: ziehen zum Drehen, Mausrad - Zoom, Rechtsklick - Verschieben, Rechtsklick ohne Ziehen - Aktionen, Zurück-Taste - schließt",
      keyboard: "Tastatur: Pfeile - Drehen, Shift+Pfeile - schneller, Ctrl/Cmd+Pfeile - Verschieben, +/- - Zoom, Leertaste - Auto-Rotation, Esc - zurück, Rücktaste - letzten Messpunkt entfernen",
      touch: "Touch: Pinch-to-Zoom, ziehen zum Drehen, Doppeltippen und halten zum Verschieben, gedrückt halten - Aktionen, Tippen mit zwei Fingern oder Zurück-Geste - zurück",
      dragAndDrop: "Oder ziehen Sie ein 3D-Modell per Drag-and-drop in den Viewer",
      helpButtonAria: "Bedienungshinweise anzeigen",
      closeAria: "Schließen",
    }
  },
};

const DEFAULT_LANG = "en";

// Where the current language comes from: the viewer's core.currentLanguage
// (main.js), the admin pages' own choice (exadmin/). Kept out of this module
// so pages without the viewer translate without loading it (core.js pulls
// in three.js).
let languageSource = () => DEFAULT_LANG;

function setLanguageSource(source) {
  languageSource = source;
}

const t=function(key, varsOrFallback = {}, maybeFallback = "") {
  const current = languageSource();
  const lang = ["pl", "de"].includes(current)
    ? current
    : DEFAULT_LANG;

  const dictionary = VIEWER_I18N[lang] || VIEWER_I18N.en;

  const value = String(key || "")
    .split(".")
    .reduce(
      (acc, part) =>
        acc && typeof acc === "object" ? acc[part] : undefined,
      dictionary
    );

  let vars = {};
  let fallback = "";

  if (typeof varsOrFallback === "string") {
    fallback = varsOrFallback;
  } else {
    vars = varsOrFallback || {};
    fallback = maybeFallback;
  }

  const template = typeof value === "string" ? value : fallback || key;

  return template.replace(/\{(\w+)\}/g, (_, v) => {
    let val = vars[v];

    if (typeof val === "boolean") {
      val = t(`state.${val ? "enabled" : "disabled"}`);
    } else if (typeof val === "string") {
      if (val === "enabled" || val === "disabled") {
        val = t(`state.${val}`);
      } else if (val.startsWith("state.")) {
        val = t(val);
      }
    }

    return val ?? `{${v}}`;
  });
};

// A password input with an eye button that shows/hides what was typed.
// Returns { field, input }: `field` goes into the form, `input` is read for
// the value. Styles: .password-field in upload-panel.css.
const EYE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.9M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M2 2l20 20"/></svg>';

function createPasswordField({ autocomplete = "current-password" } = {}) {
  const field = document.createElement("div");
  field.className = "password-field";

  const input = document.createElement("input");
  input.type = "password";
  input.autocomplete = autocomplete;
  input.placeholder = t("uploadPanel.password", "Password");
  input.setAttribute("aria-label", input.placeholder);

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "password-toggle";

  const render = () => {
    const visible = input.type === "text";
    const label = visible
      ? t("uploadPanel.hidePassword", "Hide password")
      : t("uploadPanel.showPassword", "Show password");
    toggle.innerHTML = visible ? EYE_OFF : EYE;
    toggle.title = label;
    toggle.setAttribute("aria-label", label);
    toggle.setAttribute("aria-pressed", String(visible));
  };

  toggle.addEventListener("click", () => {
    input.type = input.type === "password" ? "text" : "password";
    render();
    // Keep typing where it was.
    const end = input.value.length;
    input.focus();
    input.setSelectionRange?.(end, end);
  });

  render();
  field.append(input, toggle);
  return { field, input };
}

// Cloudflare Turnstile in front of a login, a registration, a password
// reset and an administrator's second step (worker/turnstile.py). The
// worker names its site key and the protected actions in GET
// /api/auth/config ("turnstile": {siteKey, actions}); without it nothing
// is shown. Cloudflare's script is loaded the first time a widget is
// needed, straight from Cloudflare (it must not be copied or cached
// elsewhere). The page sends the widget's token as "turnstileToken"; it
// is good once, so the widget starts again after every attempt.

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise = null;

function loadScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("no turnstile")));
      script.onerror = () => {
        scriptPromise = null;
        script.remove();
        reject(new Error("Turnstile could not be loaded"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

// Whether the worker asks for the check before this action.
function turnstileProtects(config, action) {
  return Boolean(config?.siteKey && Array.isArray(config.actions) && config.actions.includes(action));
}

// A widget for a form: { element, token(), reset(), remove() }. token()
// gives the current token, or throws a message to show when the check is
// not done (yet). With the action unprotected: no element, an empty token.
// The page's own light or dark (the viewer's body, the admin pages' <html>),
// else the system's.
function pageTheme() {
  const theme = document.documentElement.dataset.viewerTheme || document.body?.dataset.viewerTheme;
  return theme === "dark" || theme === "light" ? theme : "auto";
}

function createTurnstile(config, action, { theme = pageTheme() } = {}) {
  if (!turnstileProtects(config, action)) {
    return { element: null, token: async () => "", reset() {}, remove() {} };
  }
  const element = document.createElement("div");
  element.className = "viewer-turnstile";
  const note = document.createElement("p");
  note.className = "viewer-turnstile-note";
  note.hidden = true;
  const slot = document.createElement("div");
  element.append(slot, note);

  let widgetId = null;
  let current = "";
  let removed = false;
  const failed = (text) => {
    note.textContent = text;
    note.hidden = false;
  };

  loadScript().then((turnstile) => {
    if (removed) return;
    widgetId = turnstile.render(slot, {
      sitekey: config.siteKey,
      action,
      theme,
      language: document.documentElement.lang || "auto",
      callback: (value) => {
        current = value;
        note.hidden = true;
      },
      "expired-callback": () => {
        current = "";
      },
      "error-callback": () => {
        current = "";
        failed(t("loginPanel.turnstileError", "The check did not work. Reload the page or try again in a moment."));
        // Turnstile's own retry is left to it: returning nothing here.
      },
    });
  }).catch(() => failed(t("loginPanel.turnstileUnavailable", "The check could not be loaded. Check your connection and try again.")));

  return {
    element,
    async token() {
      if (!current) throw new Error(t("loginPanel.turnstilePending", "Confirm that you are not a robot first."));
      return current;
    },
    // A token is good once: after every request, a new one.
    reset() {
      current = "";
      if (widgetId !== null) window.turnstile?.reset(widgetId);
    },
    remove() {
      removed = true;
      if (widgetId !== null) window.turnstile?.remove(widgetId);
      element.remove();
    },
  };
}

// Model thumbnails and the generic images that stand in for missing ones
// (gallery, browse panel, admin pages). No viewer imports: the admin pages
// (exadmin/) use it without loading the viewer.

// Renders of the Explora 4D logo (viewer/examples/gallery/generic/
// explora4d-placeholder-01..09.png), shown wherever a gallery image is
// missing. Resolved against this module like viewer-settings.json: the chunk
// sits in <build>/assets/, the examples next to it in <build>/examples/.
const GENERIC_GALLERY_IMAGE_COUNT = 9;

// Rollup builds turn the gallery PNGs into WebP (rollup.config.js,
// convertGalleryToWebp); the dev server (Parcel, no "test") serves the
// PNGs straight from viewer/examples.
const GALLERY_IMAGE_EXT = "webp" ;

// A file of viewer/examples (`path` inside it), resolved as said above.
function exampleAssetUrl(path) {
  const moduleUrl = new URL(import.meta.url);
  const examplesPath = moduleUrl.pathname.includes("/assets/") ? "../examples/" : "./examples/";
  return new URL(`${examplesPath}${path}`, moduleUrl).href;
}

function getGenericGalleryImageUrl(index) {
  const number = String((index % GENERIC_GALLERY_IMAGE_COUNT) + 1).padStart(2, "0");
  return exampleAssetUrl(`gallery/generic/explora4d-placeholder-${number}.${GALLERY_IMAGE_EXT}`);
}

// True for one of the generic images above (not a view of the model itself).
function isGenericGalleryImageUrl(src) {
  return /\/gallery\/generic\/explora4d-placeholder-\d+\.[a-z0-9]+(?:$|[?#])/i.test(String(src || ""));
}

// One of the generic images for a model without thumbnails (browse and
// admin panels), the same one for the same model every time.
function genericThumbnailUrl(seed = "") {
  let hash = 0;
  for (const char of String(seed)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return getGenericGalleryImageUrl(hash % GENERIC_GALLERY_IMAGE_COUNT);
}

// Fills a list row's thumbnail slot: the model's own image, or a generic one
// when it has none or it fails to load (the slot's CSS placeholder is left
// if even that is missing).
function fillModelThumbnail(slot, imageUrl, seed) {
  const thumb = document.createElement("img");
  thumb.alt = "";
  thumb.loading = "lazy";
  const generic = genericThumbnailUrl(seed);
  thumb.addEventListener("error", function onError() {
    if (thumb.src !== generic && imageUrl) {
      thumb.src = generic;
      return;
    }
    thumb.removeEventListener("error", onError);
    thumb.remove();
  });
  thumb.src = imageUrl || generic;
  slot.appendChild(thumb);
}

// The line under a model's name in the model lists (library, repository,
// admin): small icons instead of words. Each part is an icon, optionally
// followed by a value; the words stay as its tooltip and accessible name.
// The icons themselves are CSS masks (.meta-icon[data-icon] in models-panel.css).

function metaPart(icon, label, value = "") {
  const part = document.createElement("span");
  part.className = "meta-part";
  part.title = label;
  const glyph = document.createElement("span");
  glyph.className = "meta-icon";
  glyph.dataset.icon = icon;
  part.appendChild(glyph);
  if (value) {
    const text = document.createElement("span");
    text.textContent = value;
    part.appendChild(text);
    glyph.setAttribute("aria-hidden", "true");
    part.setAttribute("aria-label", `${label}: ${value}`);
  } else {
    part.setAttribute("role", "img");
    part.setAttribute("aria-label", label);
  }
  return part;
}

// The caption itself; empty parts (null) are left out.
function metaCaption(parts) {
  const caption = document.createElement("span");
  caption.className = "models-panel-item-meta";
  caption.append(...parts.filter(Boolean));
  return caption;
}

// Level of Certainty (LoC) of a reconstruction: the scale a manifest defines
// (AIM3DViewer.certainty) and the assessments its annotations carry
// (annotation.AIM3DViewer.certainty). No three.js here: the manifest
// validation (aim3dviewer-validation.js) also runs in Node.
//
// A level is told apart by its colour, its code (a letter) and its symbol,
// so it reads without colour vision too. A level's `value` is its lower bound
// on the scale: an assessment belongs to the highest level not above it.

const CERTAINTY_SCOPES = ["object", "group"];

// Opacity of the colour overlays in the view: the model shows through.
const DEFAULT_CERTAINTY_OPACITY = 0.4;

const DEFAULT_CERTAINTY_SCALE = Object.freeze({
  min: 0,
  max: 10,
  unassessedColor: "#9ca3af",
  opacity: DEFAULT_CERTAINTY_OPACITY,
  levels: [
    {
      value: 10, code: "A", symbol: "✓", color: "#1a9850",
      label: { en: ["Preserved / surveyed"], pl: ["Stan zachowany / pomiar"], de: ["Erhalten / vermessen"] },
    },
    {
      value: 8, code: "B", symbol: "■", color: "#2166ac",
      label: { en: ["Direct documentation"], pl: ["Dokumentacja bezpośrednia"], de: ["Direkte Dokumentation"] },
    },
    {
      value: 6, code: "C", symbol: "▲", color: "#ffd400",
      label: { en: ["Indirect sources"], pl: ["Źródła pośrednie"], de: ["Indirekte Quellen"] },
    },
    {
      value: 4, code: "D", symbol: "≈", color: "#f46d00",
      label: { en: ["Analogy"], pl: ["Analogia"], de: ["Analogie"] },
    },
    {
      value: 0, code: "E", symbol: "?", color: "#c51b7d",
      label: { en: ["Hypothesis"], pl: ["Hipoteza"], de: ["Hypothese"] },
    },
  ],
});

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function isPlainObject$2(value) {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function toFiniteNumber(value) {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) ? number : null;
}

// A IIIF language map ({ "pl": ["..."] }) or a plain string, as a language map.
function normalizeLanguageMap(value) {
  if (typeof value === "string") return value.trim() ? { none: [value.trim()] } : null;
  if (!isPlainObject$2(value)) return null;
  const entries = Object.entries(value)
    .map(([language, texts]) => [language, (Array.isArray(texts) ? texts : [texts]).map(String).filter(Boolean)])
    .filter(([, texts]) => texts.length > 0);
  return entries.length ? Object.fromEntries(entries) : null;
}

// The text of a language map in `language`, else English, else any.
function certaintyText(map, language = "en") {
  if (!isPlainObject$2(map)) return "";
  const texts = map[language] || map.en || map.none || Object.values(map)[0];
  return Array.isArray(texts) ? texts.join(" ") : String(texts || "");
}

// The manifest's scale, levels sorted from the highest value down; the
// default scale when it has no usable levels. Invalid levels are dropped
// (the validation reports them).
function normalizeCertaintyScale(raw) {
  const source = isPlainObject$2(raw) && Array.isArray(raw.levels) ? raw : DEFAULT_CERTAINTY_SCALE;
  const levels = source.levels
    .map((level) => {
      if (!isPlainObject$2(level)) return null;
      const value = toFiniteNumber(level.value);
      const color = String(level.color || "").trim();
      const code = String(level.code || "").trim();
      if (value === null || !HEX_COLOR.test(color) || !code) return null;
      return {
        value,
        code,
        symbol: String(level.symbol || "").trim(),
        color: color.toLowerCase(),
        label: normalizeLanguageMap(level.label) || { none: [code] },
        ...(normalizeLanguageMap(level.description) ? { description: normalizeLanguageMap(level.description) } : {}),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.value - a.value);
  if (!levels.length) return normalizeCertaintyScale(DEFAULT_CERTAINTY_SCALE);

  const min = toFiniteNumber(source.min) ?? Math.min(...levels.map((level) => level.value));
  const max = toFiniteNumber(source.max) ?? Math.max(...levels.map((level) => level.value));
  const unassessedColor = HEX_COLOR.test(String(source.unassessedColor || ""))
    ? source.unassessedColor.toLowerCase()
    : DEFAULT_CERTAINTY_SCALE.unassessedColor;
  const opacity = toFiniteNumber(source.opacity);
  return {
    min,
    max,
    unassessedColor,
    opacity: opacity !== null && opacity >= 0 && opacity <= 1 ? opacity : DEFAULT_CERTAINTY_OPACITY,
    levels,
    ...(normalizeLanguageMap(source.label) ? { label: normalizeLanguageMap(source.label) } : {}),
    visible: source.visible === true,
  };
}

// The level an assessed value belongs to; null when below every level.
function certaintyLevelForValue(scale, value) {
  const number = toFiniteNumber(value);
  if (number === null || !scale?.levels?.length) return null;
  return scale.levels.find((level) => number >= level.value) || null;
}

// An annotation's assessment ({ value, code?, scope, targetId? }); a code
// alone is resolved against the scale. null when it has none.
function normalizeCertaintyAssessment(raw, scale = null) {
  if (!isPlainObject$2(raw)) return null;
  let value = toFiniteNumber(raw.value);
  const code = String(raw.code || "").trim();
  if (value === null && code && scale) {
    value = scale.levels.find((level) => level.code === code)?.value ?? null;
  }
  if (value === null) return null;
  const scope = CERTAINTY_SCOPES.includes(raw.scope) ? raw.scope : "object";
  const targetId = String(raw.targetId || "").trim();
  return {
    value,
    ...(code ? { code } : {}),
    scope,
    ...(targetId ? { targetId } : {}),
  };
}

// Problems of a manifest's scale, as [path, message] pairs.
function certaintyScaleErrors(raw, path) {
  const errors = [];
  if (!isPlainObject$2(raw)) return [[path, "must be an object"]];
  ["min", "max"].forEach((key) => {
    if (raw[key] !== undefined && toFiniteNumber(raw[key]) === null) errors.push([`${path}.${key}`, "must be a finite number"]);
  });
  if (raw.unassessedColor !== undefined && !HEX_COLOR.test(String(raw.unassessedColor))) {
    errors.push([`${path}.unassessedColor`, "must be a #rrggbb colour"]);
  }
  if (raw.visible !== undefined && typeof raw.visible !== "boolean") errors.push([`${path}.visible`, "must be a boolean"]);
  if (raw.opacity !== undefined && (typeof raw.opacity !== "number" || !(raw.opacity >= 0 && raw.opacity <= 1))) {
    errors.push([`${path}.opacity`, "must be a number within 0..1"]);
  }
  if (!Array.isArray(raw.levels) || raw.levels.length === 0) {
    errors.push([`${path}.levels`, "must be a non-empty array"]);
    return errors;
  }
  const seen = { value: new Set(), code: new Set(), color: new Set() };
  raw.levels.forEach((level, index) => {
    const levelPath = `${path}.levels[${index}]`;
    if (!isPlainObject$2(level)) {
      errors.push([levelPath, "must be an object"]);
      return;
    }
    if (typeof level.value !== "number" || !Number.isFinite(level.value)) errors.push([`${levelPath}.value`, "must be a finite number"]);
    if (typeof level.code !== "string" || !level.code.trim()) errors.push([`${levelPath}.code`, "must be a non-empty string"]);
    if (!HEX_COLOR.test(String(level.color))) errors.push([`${levelPath}.color`, "must be a #rrggbb colour"]);
    if (level.symbol !== undefined && typeof level.symbol !== "string") errors.push([`${levelPath}.symbol`, "must be a string"]);
    if (level.label !== undefined && typeof level.label !== "string" && !isPlainObject$2(level.label)) {
      errors.push([`${levelPath}.label`, "must be a string or a language map"]);
    }
    // Levels must stay apart: no shared value, code or colour.
    ["value", "code", "color"].forEach((key) => {
      const token = key === "color" ? String(level[key]).toLowerCase() : level[key];
      if (level[key] === undefined) return;
      if (seen[key].has(token)) errors.push([`${levelPath}.${key}`, "must be unique among the levels"]);
      seen[key].add(token);
    });
  });
  const min = toFiniteNumber(raw.min);
  const max = toFiniteNumber(raw.max);
  if (min !== null && max !== null && min > max) errors.push([`${path}.min`, "must not exceed max"]);
  return errors;
}

// Problems of an annotation's assessment, checked against the scale.
function certaintyAssessmentErrors(raw, path, scale) {
  if (!isPlainObject$2(raw)) return [[path, "must be an object"]];
  const errors = [];
  if (raw.value === undefined && raw.code === undefined) errors.push([path, "needs a value or a code"]);
  if (raw.value !== undefined) {
    if (typeof raw.value !== "number" || !Number.isFinite(raw.value)) {
      errors.push([`${path}.value`, "must be a finite number"]);
    } else if (scale && (raw.value < scale.min || raw.value > scale.max)) {
      errors.push([`${path}.value`, `must be within ${scale.min}..${scale.max}`]);
    }
  }
  if (raw.code !== undefined && scale && !scale.levels.some((level) => level.code === raw.code)) {
    errors.push([`${path}.code`, `must be one of: ${scale.levels.map((level) => level.code).join(", ")}`]);
  }
  if (raw.scope !== undefined && !CERTAINTY_SCOPES.includes(raw.scope)) {
    errors.push([`${path}.scope`, `must be one of: ${CERTAINTY_SCOPES.join(", ")}`]);
  }
  if (raw.targetId !== undefined && typeof raw.targetId !== "string") errors.push([`${path}.targetId`, "must be a string"]);
  return errors;
}

// A manifest's descriptive metadata, kept once for many manifests.
//
// AIM3DViewer.metadata holds a metadata manifest (type "AIM3DMetadata"):
// - embedded, as an object: the metadata manifest itself;
// - referenced, as a string: its URL, or a path ("./...") resolved like the
//   manifest's model URLs. Every view of one object (its lighting, shading,
//   4D, certainty... manifests) can point at the same file.
//
// A metadata manifest holds the IIIF descriptive and rights properties
// (label, summary, metadata, requiredStatement, rights, provider, homepage,
// navDate, thumbnail, seeAlso) about the object, and `synthetic`: true, or
// { "note": <language map> }, for invented example data. The manifest's own
// label and summary describe its view; the metadata manifest describes the
// object. Without AIM3DViewer.metadata the manifest's own descriptive
// properties are the metadata (older manifests, IIIF manifests).
//
// No DOM and no three.js here: this also runs in Node (the tests, scripts/).

const METADATA_MANIFEST_TYPE = "AIM3DMetadata";

// The keys a metadata manifest carries, in the order the metadata window
// shows them.
const METADATA_DESCRIPTIVE_KEYS = [
  "label", "summary", "metadata", "requiredStatement", "rights", "provider", "homepage", "navDate", "thumbnail", "seeAlso",
];

function isPlainObject$1(value) {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function isString$1(value) {
  return typeof value === "string";
}

function languageMapErrors(value, path) {
  if (isString$1(value)) return [];
  if (!isPlainObject$1(value)) return [[path, "must be a string or a language map"]];
  return Object.entries(value)
    .filter(([, texts]) => !(Array.isArray(texts) && texts.every(isString$1)) && !isString$1(texts))
    .map(([lang]) => [`${path}.${lang}`, "must be an array of strings"]);
}

function labelValueErrors(value, path) {
  if (!isPlainObject$1(value)) return [[path, "must be an object with label and value"]];
  const errors = [];
  if (value.label === undefined) errors.push([`${path}.label`, "is required"]);
  else errors.push(...languageMapErrors(value.label, `${path}.label`));
  if (value.value === undefined) errors.push([`${path}.value`, "is required"]);
  else errors.push(...languageMapErrors(value.value, `${path}.value`));
  return errors;
}

// [[path, message], ...] for a metadata manifest (embedded or fetched).
function metadataManifestErrors(record, path = "$") {
  if (!isPlainObject$1(record)) return [[path, "must be a metadata manifest object"]];
  const errors = [];
  if (record.type !== undefined && record.type !== METADATA_MANIFEST_TYPE) {
    errors.push([`${path}.type`, `must equal "${METADATA_MANIFEST_TYPE}"`]);
  }
  ["id", "version"].forEach((key) => {
    if (record[key] !== undefined && !isString$1(record[key])) errors.push([`${path}.${key}`, "must be a string"]);
  });
  ["label", "summary"].forEach((key) => {
    if (record[key] !== undefined) errors.push(...languageMapErrors(record[key], `${path}.${key}`));
  });
  if (record.metadata !== undefined) {
    if (!Array.isArray(record.metadata)) errors.push([`${path}.metadata`, "must be an array"]);
    else record.metadata.forEach((entry, index) => errors.push(...labelValueErrors(entry, `${path}.metadata[${index}]`)));
  }
  if (record.requiredStatement !== undefined) errors.push(...labelValueErrors(record.requiredStatement, `${path}.requiredStatement`));
  if (record.rights !== undefined && !isString$1(record.rights)) errors.push([`${path}.rights`, "must be a string"]);
  if (record.navDate !== undefined && !isString$1(record.navDate)) errors.push([`${path}.navDate`, "must be a string"]);
  if (record.synthetic !== undefined && typeof record.synthetic !== "boolean") {
    if (!isPlainObject$1(record.synthetic)) errors.push([`${path}.synthetic`, "must be a boolean or an object"]);
    else if (record.synthetic.note !== undefined) errors.push(...languageMapErrors(record.synthetic.note, `${path}.synthetic.note`));
  }
  return errors;
}

// Errors of AIM3DViewer.metadata as written in a manifest: a reference is
// checked when it is fetched.
function metadataFieldErrors(value, path = "$.AIM3DViewer.metadata") {
  if (isString$1(value)) return value.trim() ? [] : [[path, "must not be empty"]];
  if (isPlainObject$1(value)) return metadataManifestErrors(value, path);
  return [[path, "must be a metadata manifest object or its URL"]];
}

// What a manifest's metadata is: { kind: "reference", url } |
// { kind: "embedded", record } | { kind: "manifest", record } (its own
// descriptive properties) | null (none at all).
function metadataSource(manifest) {
  if (!isPlainObject$1(manifest)) return null;
  const field = manifest.AIM3DViewer?.metadata;
  if (isString$1(field) && field.trim()) return { kind: "reference", url: field.trim() };
  if (isPlainObject$1(field)) return { kind: "embedded", record: field };
  const own = Object.fromEntries(METADATA_DESCRIPTIVE_KEYS.filter((key) => manifest[key] !== undefined).map((key) => [key, manifest[key]]));
  return Object.keys(own).length ? { kind: "manifest", record: own } : null;
}

// Fetched metadata manifests by URL: the views of one object share one.
const referenceCache = new Map();

async function defaultFetchJson(url) {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

// The manifest's metadata: { kind, record, url?, error? }, or null.
// `baseUrl`: what a relative reference resolves against (by default the
// page, as the manifest's model URLs). A reference that cannot be read or
// is not a metadata manifest: `record` null and `error` says why - the
// manifest itself still opens.
async function resolveManifestMetadata(manifest, { baseUrl, fetchJson = defaultFetchJson } = {}) {
  const source = metadataSource(manifest);
  if (!source) return null;
  if (source.kind !== "reference") {
    const errors = metadataManifestErrors(source.record);
    return errors.length ? { kind: source.kind, record: null, error: errors.map((e) => e.join(" ")).join("; ") } : source;
  }
  let url = source.url;
  try {
    const base = baseUrl || (typeof window !== "undefined" ? window.location?.href : undefined);
    if (base) url = new URL(url, base).href;
  } catch {
    // Kept as written: fetch() reports it.
  }
  if (!referenceCache.has(url)) {
    referenceCache.set(url, Promise.resolve().then(() => fetchJson(url)));
  }
  try {
    const record = await referenceCache.get(url);
    const errors = metadataManifestErrors(record);
    if (errors.length) return { kind: "reference", url, record: null, error: errors.map((e) => e.join(" ")).join("; ") };
    return { kind: "reference", url, record };
  } catch (error) {
    referenceCache.delete(url);
    return { kind: "reference", url, record: null, error: error?.message || String(error) };
  }
}

// ---- shown in a language ---------------------------------------------------

// A language map's text in `language` (else English, "none", the first).
function languageText(value, language = "en") {
  if (value == null) return "";
  if (isString$1(value)) return value;
  if (Array.isArray(value)) return value.filter(isString$1).join("; ");
  if (!isPlainObject$1(value)) return String(value);
  const keys = Object.keys(value);
  if (!keys.length) return "";
  const wanted = String(language || "en").toLowerCase();
  const key = keys.find((k) => k.toLowerCase() === wanted)
    || keys.find((k) => k.toLowerCase().split("-")[0] === wanted.split("-")[0])
    || (keys.includes("en") ? "en" : null)
    || (keys.includes("none") ? "none" : null)
    || keys[0];
  return languageText(value[key], language);
}

// A rights URI by its usual name: "CC0 1.0", "CC BY-SA 4.0"...
function rightsLabel(uri) {
  if (!isString$1(uri)) return "";
  const cc = uri.match(/creativecommons\.org\/licenses\/([a-z-]+)\/([\d.]+)/i);
  if (cc) return `CC ${cc[1].toUpperCase()} ${cc[2]}`;
  const zero = uri.match(/creativecommons\.org\/publicdomain\/zero\/([\d.]+)/i);
  if (zero) return `CC0 ${zero[1]}`;
  if (/creativecommons\.org\/publicdomain\/mark\//i.test(uri)) return "Public Domain Mark";
  const statement = uri.match(/rightsstatements\.org\/vocab\/([A-Za-z-]+)\//);
  if (statement) return statement[1];
  return uri;
}

function linkOf(value, language) {
  const first = Array.isArray(value) ? value[0] : value;
  if (isString$1(first)) return { href: first, text: first };
  if (!isPlainObject$1(first) || !isString$1(first.id)) return null;
  return { href: first.id, text: languageText(first.label, language) || first.id };
}

// The metadata as rows of the metadata window, in `language`:
// [{ key, label, value, href? }]. `key`: the property ("metadata" for each
// label/value pair); `label` is a translation key's fallback for the
// properties and the pair's own label for "metadata".
function metadataRows(record, language = "en") {
  if (!isPlainObject$1(record)) return [];
  const rows = [];
  const add = (row) => { if (row.value) rows.push(row); };
  add({ key: "label", label: "Title", value: languageText(record.label, language) });
  add({ key: "summary", label: "Summary", value: languageText(record.summary, language) });
  (Array.isArray(record.metadata) ? record.metadata : []).forEach((entry) => {
    const label = languageText(entry?.label, language);
    if (label) add({ key: "metadata", label, value: languageText(entry?.value, language) });
  });
  if (isPlainObject$1(record.requiredStatement)) {
    add({
      key: "requiredStatement",
      label: languageText(record.requiredStatement.label, language) || "Attribution",
      value: languageText(record.requiredStatement.value, language),
    });
  }
  if (isString$1(record.rights)) add({ key: "rights", label: "Licence", value: rightsLabel(record.rights), href: record.rights });
  const providers = (Array.isArray(record.provider) ? record.provider : [record.provider]).filter(isPlainObject$1);
  providers.forEach((provider) => {
    const home = linkOf(provider.homepage, language);
    add({ key: "provider", label: "Provider", value: languageText(provider.label, language), href: home?.href });
  });
  const home = linkOf(record.homepage, language);
  if (home) add({ key: "homepage", label: "Homepage", value: home.text, href: home.href });
  if (isString$1(record.navDate)) add({ key: "navDate", label: "Date", value: record.navDate.slice(0, 10) });
  return rows;
}

// Invented example data (synthetic: true or { note }).
function isSynthetic(record) {
  return isPlainObject$1(record) && Boolean(record.synthetic);
}

// The synthetic data's own note, or "".
function syntheticNote(record, language = "en") {
  return isSynthetic(record) ? languageText(record.synthetic?.note, language) : "";
}

// Keep in sync with TONE_MAPPING_MODES / ANTIALIAS_MODES in viewer/rendering.js
// (not imported: this module also runs in Node without three.js).
const RENDERING_TONE_MAPPINGS = ["none", "linear", "reinhard", "cineon", "aces", "agx", "neutral"];
const RENDERING_ANTIALIAS_MODES = ["msaa", "smaa", "fxaa", "none"];
// Keep in sync with WEATHER_TYPES in viewer/editor/weather-config.js (same reason).
const WEATHER_TYPES = ["clear", "fog", "rain", "snow", "storm"];
// Keep in sync with viewer/editor/surroundings-rules.js (same reason).
const SURROUNDINGS_KINDS = ["castle", "town", "church", "village", "monastery", "manor", "manor-farm", "shtetl", "port"];
const SURROUNDINGS_PERIODS = ["early-medieval", "medieval", "early-modern", "industrial", "modern", "postwar", "contemporary"];
const SURROUNDINGS_REGIONS = ["central", "mediterranean", "nordic", "british", "eastern", "japanese", "african"];
const SURROUNDINGS_SEASONS = ["spring", "summer", "autumn", "winter"];
const SURROUNDINGS_STYLES = ["schematic", "realistic"];
const SURROUNDINGS_TERRAINS = ["generated", "real"];
const SURROUNDINGS_MASONRY = ["brick", "stone"];
const WEATHER_SEASONS = ["spring", "summer", "autumn", "winter"];
// Keep in sync with SHADING_MODES in viewer/editor/shading.js (same reason).
const SHADING_MODES = ["original", "standard", "phong", "lambert", "toon", "flat", "clay", "matcap", "normals", "custom"];
// Keep in sync with MATERIAL_PRESETS in viewer/editor/material-presets.js.
const MATERIAL_PRESET_KEYS = [
  "glass", "frostedGlass", "tintedGlass", "water", "lightWood", "darkWood", "varnishedWood",
  "plaster", "paintedWall", "concrete", "brick", "sandstone", "marble", "terracotta", "ceramic",
  "steel", "aluminium", "iron", "brass", "gold", "copper", "bronze", "mirror",
  "plastic", "rubber", "fabric", "clay", "light",
];
// Keep in sync with UP_AXES in viewer/up-axis.js (same reason).
const MODEL_UP_AXES = ["Y+", "Y-", "Z+", "Z-", "X+", "X-"];
// Keep in sync with TIMELINE_TRANSITIONS / TIMELINE_STAGE_TYPES in viewer/timeline.js.
const TIMELINE_TRANSITIONS = ["interpolate", "step"];
const TIMELINE_STAGE_TYPES = ["documented", "modelled"];
// Keep in sync with COMPARE_MODES / COMPARE_KINDS in viewer/editor/compare.js.
const COMPARE_MODES = ["swipe", "split"];
const COMPARE_KINDS = ["content", "look"];
const COMPARE_LIGHTINGS = ["current", "noEnvironment", "neutral", "sunny", "studio", "goldenHour", "raking"];

function isPlainObject(value) {
  return value != null && typeof value === "object" && Array.isArray(value) === false;
}

function isAIM3DManifest(manifest) {
  return isPlainObject(manifest) && Object.hasOwn(manifest, "AIM3DViewer");
}

function parseFiniteNumber(value) {
  if (isFiniteNumber$1(value)) return value;
  if (typeof value !== "string" || value.trim() === "") return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// Older viewer exports kept values from viewer-settings.json verbatim. Normalize
// those compatible values before validating the canonical AIM3D representation.
function normalizeAIM3DManifest(manifest) {
  const viewer = manifest?.AIM3DViewer?.viewer;
  if (!isPlainObject(viewer)) return manifest;

  if (Array.isArray(viewer.scale)) {
    viewer.scale = viewer.scale.map((value) => parseFiniteNumber(value) ?? value);
  } else if (isPlainObject(viewer.scale)) {
    ["x", "y"].forEach((axis) => {
      viewer.scale[axis] = parseFiniteNumber(viewer.scale[axis]) ?? viewer.scale[axis];
    });
  }

  if (isPlainObject(viewer.performance)) {
    const mode = viewer.performance.Performance ?? viewer.performance.performance;
    if (typeof mode === "string" && mode.trim() !== "") {
      viewer.performance = mode;
    }
  }

  return manifest;
}

function isFiniteNumber$1(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function isString(value) {
  return typeof value === "string";
}

function pushError(errors, path, message) {
  errors.push({ path, message });
}

function validateVector(value, path, errors, expectedLength = 3) {
  if (Array.isArray(value)) {
    if (value.length < expectedLength) {
      pushError(errors, path, `must contain at least ${expectedLength} numbers`);
      return;
    }
    value.slice(0, expectedLength).forEach((item, index) => {
      if (!isFiniteNumber$1(item)) {
        pushError(errors, `${path}[${index}]`, "must be a finite number");
      }
    });
    return;
  }

  if (isPlainObject(value)) {
    const keys = expectedLength === 2 ? ["x", "y"] : ["x", "y", "z"];
    keys.forEach((key) => {
      if (!isFiniteNumber$1(value[key])) {
        pushError(errors, `${path}.${key}`, "must be a finite number");
      }
    });
    return;
  }

  pushError(errors, path, `must be a ${expectedLength}D vector array or object`);
}

function validateBoolean(value, path, errors) {
  if (typeof value !== "boolean") {
    pushError(errors, path, "must be a boolean");
  }
}

function validateNumber(value, path, errors) {
  if (!isFiniteNumber$1(value)) {
    pushError(errors, path, "must be a finite number");
  }
}

function validateString(value, path, errors) {
  if (!isString(value)) {
    pushError(errors, path, "must be a string");
  }
}

// The toolbar's tools for the model's kind (ui/format-tools.js): false to
// keep the toolbar as it is, or { enabled, promote, hide } with tool keys.
function validateToolbarProfile(profile, path, errors) {
  if (profile === false) return;
  if (!isPlainObject(profile)) {
    pushError(errors, path, "must be false or an object");
    return;
  }
  if (profile.enabled !== undefined) validateBoolean(profile.enabled, `${path}.enabled`, errors);
  ["promote", "hide"].forEach((key) => {
    const list = profile[key];
    if (list === undefined) return;
    if (!Array.isArray(list) || !list.every((item) => isString(item) && item.trim() !== "")) {
      pushError(errors, `${path}.${key}`, "must be an array of tool names");
    }
  });
}

function validateEnum(value, allowedValues, path, errors) {
  if (!allowedValues.includes(value)) {
    pushError(errors, path, `must be one of: ${allowedValues.join(", ")}`);
  }
}

function validateLight(light, path, errors) {
  if (!isPlainObject(light)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (light.type !== undefined) validateString(light.type, `${path}.type`, errors);
  if (light.position !== undefined) validateVector(light.position, `${path}.position`, errors, 3);
  if (light.target !== undefined) validateVector(light.target, `${path}.target`, errors, 3);
  if (light.color !== undefined) validateString(light.color, `${path}.color`, errors);
  if (light.intensity !== undefined) validateNumber(light.intensity, `${path}.intensity`, errors);
  if (light.name !== undefined) validateString(light.name, `${path}.name`, errors);
  if (light.castShadow !== undefined) validateBoolean(light.castShadow, `${path}.castShadow`, errors);
}

// AIM3DViewer.rakingLight (editor/raking-light.js): direction 0-360 and
// height 1-89 degrees.
function validateRakingLight(rakingLight, path, errors) {
  if (!isPlainObject(rakingLight)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (rakingLight.enabled !== undefined) validateBoolean(rakingLight.enabled, `${path}.enabled`, errors);
  if (rakingLight.sweep !== undefined) validateBoolean(rakingLight.sweep, `${path}.sweep`, errors);
  if (rakingLight.direction !== undefined) {
    if (!isFiniteNumber$1(rakingLight.direction) || rakingLight.direction < 0 || rakingLight.direction > 360) {
      pushError(errors, `${path}.direction`, "must be a number from 0 to 360");
    }
  }
  if (rakingLight.height !== undefined) {
    if (!isFiniteNumber$1(rakingLight.height) || rakingLight.height < 1 || rakingLight.height > 89) {
      pushError(errors, `${path}.height`, "must be a number from 1 to 89");
    }
  }
}

function validateClipping(clipping, path, errors) {
  if (!isPlainObject(clipping)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (clipping.mode !== undefined) {
    if (!isPlainObject(clipping.mode)) {
      pushError(errors, `${path}.mode`, "must be an object");
    } else {
      ["x", "y", "z"].forEach((axis) => {
        if (clipping.mode[axis] !== undefined) validateBoolean(clipping.mode[axis], `${path}.mode.${axis}`, errors);
      });
    }
  }
  if (clipping.constants !== undefined) validateVector(clipping.constants, `${path}.constants`, errors, 3);
  if (clipping.outlineVisible !== undefined) validateBoolean(clipping.outlineVisible, `${path}.outlineVisible`, errors);
  if (clipping.fillColor !== undefined) validateEnum(clipping.fillColor, ["neutral", "plane"], `${path}.fillColor`, errors);
  if (clipping.ghost !== undefined) validateBoolean(clipping.ghost, `${path}.ghost`, errors);
  if (clipping.fillPattern !== undefined) validateEnum(clipping.fillPattern, ["solid", "hatch"], `${path}.fillPattern`, errors);
  if (clipping.box !== undefined) {
    if (!isPlainObject(clipping.box)) pushError(errors, `${path}.box`, "must be an object");
    else if (clipping.box.enabled !== undefined) validateBoolean(clipping.box.enabled, `${path}.box.enabled`, errors);
  }
  if (clipping.face !== undefined) {
    if (!isPlainObject(clipping.face)) {
      pushError(errors, `${path}.face`, "must be an object");
    } else {
      validateVector(clipping.face.point, `${path}.face.point`, errors, 3);
      validateVector(clipping.face.normal, `${path}.face.normal`, errors, 3);
    }
  }
  if (clipping.outline !== undefined) validateBoolean(clipping.outline, `${path}.outline`, errors);
}

function validateCamera(camera, path, errors) {
  if (!isPlainObject(camera)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (camera.position !== undefined) validateVector(camera.position, `${path}.position`, errors, 3);
  if (camera.target !== undefined) validateVector(camera.target, `${path}.target`, errors, 3);
  if (camera.up !== undefined) validateVector(camera.up, `${path}.up`, errors, 3);
  if (camera.fov !== undefined) validateNumber(camera.fov, `${path}.fov`, errors);
  if (camera.zoom !== undefined) validateNumber(camera.zoom, `${path}.zoom`, errors);
  if (camera.distance !== undefined) validateNumber(camera.distance, `${path}.distance`, errors);
  if (camera.aspect !== undefined) validateNumber(camera.aspect, `${path}.aspect`, errors);
  if (camera.orientation !== undefined) validateEnum(camera.orientation, ["landscape", "portrait"], `${path}.orientation`, errors);
  if (camera.perspectiveMode !== undefined) validateEnum(camera.perspectiveMode, ["perspective", "orthographic"], `${path}.perspectiveMode`, errors);
}

function validatePanelState(panel, path, errors) {
  if (!isPlainObject(panel)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (panel.position !== undefined) validateVector(panel.position, `${path}.position`, errors, 2);
  if (panel.size !== undefined) {
    if (!isPlainObject(panel.size)) {
      pushError(errors, `${path}.size`, "must be an object");
    } else {
      // viewer-settings.json uses null for "not sized yet".
      ["width", "height"].forEach((key) => {
        if (panel.size[key] != null) validateNumber(panel.size[key], `${path}.size.${key}`, errors);
      });
    }
  }
}

function validateIntegration(integration, path, errors) {
  if (!isPlainObject(integration)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (integration.exportViewerUrl !== undefined) validateString(integration.exportViewerUrl, `${path}.exportViewerUrl`, errors);
  if (integration.api !== undefined) {
    if (!isPlainObject(integration.api)) {
      pushError(errors, `${path}.api`, "must be an object");
    } else if (integration.api.thumbnailUploadEndpoint !== undefined) {
      validateString(integration.api.thumbnailUploadEndpoint, `${path}.api.thumbnailUploadEndpoint`, errors);
    }
  }
}

function validateViewer(viewer, path, errors) {
  if (!isPlainObject(viewer)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (viewer.container !== undefined) validateString(viewer.container, `${path}.container`, errors);
  if (viewer.mailUrl !== undefined) validateString(viewer.mailUrl, `${path}.mailUrl`, errors);
  if (viewer.mainUrl !== undefined) validateString(viewer.mainUrl, `${path}.mainUrl`, errors);
  if (viewer.baseModulePath !== undefined) validateString(viewer.baseModulePath, `${path}.baseModulePath`, errors);
  if (viewer.background !== undefined) validateString(viewer.background, `${path}.background`, errors);
  if (viewer.credits !== undefined && !isPlainObject(viewer.credits)) pushError(errors, `${path}.credits`, "must be an object");
  if (viewer.auth !== undefined) {
    if (!isPlainObject(viewer.auth)) {
      pushError(errors, `${path}.auth`, "must be an object");
    } else {
      ["enabled", "allowRegistration"].forEach((key) => {
        if (viewer.auth[key] !== undefined) validateBoolean(viewer.auth[key], `${path}.auth.${key}`, errors);
      });
    }
  }
  ["manifestoForm", "metadataContainer"].forEach((key) => {
    if (viewer[key] !== undefined) validatePanelState(viewer[key], `${path}.${key}`, errors);
  });
  if (viewer.baseNamespace !== undefined) validateString(viewer.baseNamespace, `${path}.baseNamespace`, errors);
  if (viewer.metadataUrl !== undefined) validateString(viewer.metadataUrl, `${path}.metadataUrl`, errors);
  if (viewer.theme !== undefined) validateEnum(viewer.theme, ["light", "dark"], `${path}.theme`, errors);
  if (viewer.language !== undefined) validateEnum(viewer.language, ["en", "pl", "de"], `${path}.language`, errors);
  if (viewer.backgroundColor !== undefined) validateString(viewer.backgroundColor, `${path}.backgroundColor`, errors);
  if (viewer.environmentMap !== undefined) {
    if (!isPlainObject(viewer.environmentMap)) {
      pushError(errors, `${path}.environmentMap`, "must be an object");
    } else {
      if (viewer.environmentMap.intensity !== undefined) validateNumber(viewer.environmentMap.intensity, `${path}.environmentMap.intensity`, errors);
      if (viewer.environmentMap.preset !== undefined) validateString(viewer.environmentMap.preset, `${path}.environmentMap.preset`, errors);
      if (viewer.environmentMap.enabled !== undefined) validateBoolean(viewer.environmentMap.enabled, `${path}.environmentMap.enabled`, errors);
      if (viewer.environmentMap.background !== undefined) validateBoolean(viewer.environmentMap.background, `${path}.environmentMap.background`, errors);
      if (viewer.environmentMap.blur !== undefined) validateNumber(viewer.environmentMap.blur, `${path}.environmentMap.blur`, errors);
    }
  }
  if (viewer.room !== undefined) {
    if (!isPlainObject(viewer.room)) {
      pushError(errors, `${path}.room`, "must be an object");
    } else {
      if (viewer.room.brightness !== undefined) validateNumber(viewer.room.brightness, `${path}.room.brightness`, errors);
      if (viewer.room.wallColor !== undefined && viewer.room.wallColor !== null) validateString(viewer.room.wallColor, `${path}.room.wallColor`, errors);
      if (viewer.room.surface !== undefined && viewer.room.surface !== null) validateEnum(viewer.room.surface, ["oak", "walnut", "marble", "linen", "concrete", "black"], `${path}.room.surface`, errors);
      if (viewer.room.time !== undefined) validateEnum(viewer.room.time, ["morning", "noon", "dusk"], `${path}.room.time`, errors);
      if (viewer.room.shadows !== undefined) validateBoolean(viewer.room.shadows, `${path}.room.shadows`, errors);
    }
  }
  if (viewer.splatLighting !== undefined) {
    const splatLighting = viewer.splatLighting;
    if (!isPlainObject(splatLighting)) {
      pushError(errors, `${path}.splatLighting`, "must be an object");
    } else {
      if (splatLighting.enabled !== undefined) validateBoolean(splatLighting.enabled, `${path}.splatLighting.enabled`, errors);
      ["strength", "occlusion"].forEach((key) => {
        const value = splatLighting[key];
        if (value !== undefined && (!isFiniteNumber$1(value) || value < 0 || value > 1)) {
          pushError(errors, `${path}.splatLighting.${key}`, "must be a number from 0 to 1");
        }
      });
    }
  }
  if (viewer.rendering !== undefined) {
    const rendering = viewer.rendering;
    if (!isPlainObject(rendering)) {
      pushError(errors, `${path}.rendering`, "must be an object");
    } else {
      if (rendering.toneMapping !== undefined) validateEnum(rendering.toneMapping, RENDERING_TONE_MAPPINGS, `${path}.rendering.toneMapping`, errors);
      if (rendering.exposure !== undefined) {
        validateNumber(rendering.exposure, `${path}.rendering.exposure`, errors);
        if (Number.isFinite(rendering.exposure) && rendering.exposure < 0) pushError(errors, `${path}.rendering.exposure`, "must be >= 0");
      }
      if (rendering.postprocessing !== undefined) {
        const postprocessing = rendering.postprocessing;
        if (!isPlainObject(postprocessing)) {
          pushError(errors, `${path}.rendering.postprocessing`, "must be an object");
        } else {
          if (postprocessing.enabled !== undefined) validateBoolean(postprocessing.enabled, `${path}.rendering.postprocessing.enabled`, errors);
          if (postprocessing.antialias !== undefined) validateEnum(postprocessing.antialias, RENDERING_ANTIALIAS_MODES, `${path}.rendering.postprocessing.antialias`, errors);
          if (postprocessing.ao !== undefined) validateBoolean(postprocessing.ao, `${path}.rendering.postprocessing.ao`, errors);
          if (postprocessing.aoIntensity !== undefined) {
            if (!isFiniteNumber$1(postprocessing.aoIntensity) || postprocessing.aoIntensity < 0 || postprocessing.aoIntensity > 2) {
              pushError(errors, `${path}.rendering.postprocessing.aoIntensity`, "must be a number from 0 to 2");
            }
          }
        }
      }
    }
  }
  [
    "presentationMode",
    "sandbox",
    "lightweight",
    "editor",
    "autorotate",
    "disableInteraction",
    "hideUi",
    "hideMetadata",
    "showNotifications",
  ].forEach((key) => {
    if (viewer[key] !== undefined) validateBoolean(viewer[key], `${path}.${key}`, errors);
  });
  if (viewer.autorotateSpeed !== undefined) validateNumber(viewer.autorotateSpeed, `${path}.autorotateSpeed`, errors);
  if (viewer.scale !== undefined) validateVector(viewer.scale, `${path}.scale`, errors, 2);
  if (viewer.window !== undefined) {
    if (!isPlainObject(viewer.window)) {
      pushError(errors, `${path}.window`, "must be an object");
    } else {
      if (viewer.window.position !== undefined) {
        validateVector(viewer.window.position, `${path}.window.position`, errors, 2);
      }
      if (viewer.window.size !== undefined) {
        if (!isPlainObject(viewer.window.size)) {
          pushError(errors, `${path}.window.size`, "must be an object");
        } else {
          if (viewer.window.size.width !== undefined) validateNumber(viewer.window.size.width, `${path}.window.size.width`, errors);
          if (viewer.window.size.height !== undefined) validateNumber(viewer.window.size.height, `${path}.window.size.height`, errors);
        }
      }
    }
  }
  if (viewer.performance !== undefined) validateString(viewer.performance, `${path}.performance`, errors);
  if (viewer.units !== undefined && !(isFiniteNumber$1(viewer.units) || isString(viewer.units))) {
    pushError(errors, `${path}.units`, "must be a finite number or string");
  }
  if (viewer.gallery !== undefined && !isPlainObject(viewer.gallery)) pushError(errors, `${path}.gallery`, "must be an object");
  if (viewer.editorToolbar !== undefined) {
    if (!isPlainObject(viewer.editorToolbar)) {
      pushError(errors, `${path}.editorToolbar`, "must be an object");
    } else {
      if (viewer.editorToolbar.enabled !== undefined) validateBoolean(viewer.editorToolbar.enabled, `${path}.editorToolbar.enabled`, errors);
      if (viewer.editorToolbar.position !== undefined) validateVector(viewer.editorToolbar.position, `${path}.editorToolbar.position`, errors, 2);
      if (viewer.editorToolbar.expanded !== undefined) validateBoolean(viewer.editorToolbar.expanded, `${path}.editorToolbar.expanded`, errors);
      if (viewer.editorToolbar.visible !== undefined) validateBoolean(viewer.editorToolbar.visible, `${path}.editorToolbar.visible`, errors);
      if (viewer.editorToolbar.profile !== undefined) validateToolbarProfile(viewer.editorToolbar.profile, `${path}.editorToolbar.profile`, errors);
    }
  }
  if (viewer.menuToolbar !== undefined) {
    if (!isPlainObject(viewer.menuToolbar)) {
      pushError(errors, `${path}.menuToolbar`, "must be an object");
    } else {
      if (viewer.menuToolbar.enabled !== undefined) validateBoolean(viewer.menuToolbar.enabled, `${path}.menuToolbar.enabled`, errors);
      if (viewer.menuToolbar.position !== undefined) validateVector(viewer.menuToolbar.position, `${path}.menuToolbar.position`, errors, 2);
    }
  }
  if (viewer.clipping !== undefined) validateClipping(viewer.clipping, `${path}.clipping`, errors);
  if (viewer.tour !== undefined) {
    if (!isPlainObject(viewer.tour)) {
      pushError(errors, `${path}.tour`, "must be an object");
    } else {
      ["autostart", "autoplay", "loop"].forEach((key) => {
        if (viewer.tour[key] !== undefined) validateBoolean(viewer.tour[key], `${path}.tour.${key}`, errors);
      });
      if (viewer.tour.stepDuration !== undefined) {
        validateNumber(viewer.tour.stepDuration, `${path}.tour.stepDuration`, errors);
        if (Number.isFinite(viewer.tour.stepDuration) && viewer.tour.stepDuration <= 0) pushError(errors, `${path}.tour.stepDuration`, "must be > 0");
      }
      if (viewer.tour.transitionDuration !== undefined) {
        validateNumber(viewer.tour.transitionDuration, `${path}.tour.transitionDuration`, errors);
        if (Number.isFinite(viewer.tour.transitionDuration) && viewer.tour.transitionDuration < 0) pushError(errors, `${path}.tour.transitionDuration`, "must be >= 0");
      }
    }
  }
}

function validateModelTransform(modelTransform, path, errors) {
  if (!isPlainObject(modelTransform)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (modelTransform.position !== undefined) validateVector(modelTransform.position, `${path}.position`, errors, 3);
  if (modelTransform.scale !== undefined) validateVector(modelTransform.scale, `${path}.scale`, errors, 3);
  if (modelTransform.rotation !== undefined) {
    if (!isPlainObject(modelTransform.rotation)) {
      pushError(errors, `${path}.rotation`, "must be an object");
    } else {
      ["x", "y", "z"].forEach((key) => {
        if (modelTransform.rotation[key] !== undefined) validateNumber(modelTransform.rotation[key], `${path}.rotation.${key}`, errors);
      });
      if (modelTransform.rotation.order !== undefined) validateString(modelTransform.rotation.order, `${path}.rotation.order`, errors);
    }
  }
  if (modelTransform.upAxis !== undefined) validateEnum(modelTransform.upAxis, MODEL_UP_AXES, `${path}.upAxis`, errors);
  if (modelTransform.wireframe !== undefined) validateBoolean(modelTransform.wireframe, `${path}.wireframe`, errors);
  if (modelTransform.shadingMode !== undefined) {
    validateEnum(modelTransform.shadingMode, SHADING_MODES, `${path}.shadingMode`, errors);
  }
  if (modelTransform.customShader !== undefined) {
    if (!isPlainObject(modelTransform.customShader)) {
      pushError(errors, `${path}.customShader`, "must be an object");
    } else {
      if (modelTransform.customShader.vertexShader !== undefined) {
        validateString(modelTransform.customShader.vertexShader, `${path}.customShader.vertexShader`, errors);
      }
      if (modelTransform.customShader.fragmentShader !== undefined) {
        validateString(modelTransform.customShader.fragmentShader, `${path}.customShader.fragmentShader`, errors);
      }
    }
  }
}

// IIIF language map ({ "pl": ["..."] }) or a plain string.
function validateLanguageMap(value, path, errors) {
  if (isString(value)) return;
  if (!isPlainObject(value)) {
    pushError(errors, path, "must be a string or a language map");
    return;
  }
  Object.entries(value).forEach(([lang, texts]) => {
    if (!Array.isArray(texts) || !texts.every(isString)) {
      pushError(errors, `${path}.${lang}`, "must be an array of strings");
    }
  });
}

// AIM3DViewer.thumbnails (ui/thumbnail-gallery.js): URLs, or { src, label }.
function validateThumbnails(thumbnails, path, errors) {
  if (!Array.isArray(thumbnails)) {
    pushError(errors, path, "must be an array");
    return;
  }
  thumbnails.forEach((entry, index) => {
    const entryPath = `${path}[${index}]`;
    if (isString(entry)) {
      if (!entry.trim()) pushError(errors, entryPath, "must not be empty");
      return;
    }
    if (!isPlainObject(entry) || !isString(entry.src) || !entry.src.trim()) {
      pushError(errors, entryPath, "must be a URL or an object with a non-empty src");
      return;
    }
    if (entry.label !== undefined) validateLanguageMap(entry.label, `${entryPath}.label`, errors);
  });
}

// AIM3DViewer.timeline (timeline.js): the 4D stages of the model.
function validateTimeline(timeline, path, errors) {
  if (!isPlainObject(timeline)) {
    pushError(errors, path, "must be an object");
    return;
  }
  ["enabled", "showPanel"].forEach((key) => {
    if (timeline[key] !== undefined) validateBoolean(timeline[key], `${path}.${key}`, errors);
  });
  ["year", "startYear", "endYear"].forEach((key) => {
    if (timeline[key] !== undefined) validateNumber(timeline[key], `${path}.${key}`, errors);
  });
  if (isFiniteNumber$1(timeline.startYear) && isFiniteNumber$1(timeline.endYear) && timeline.startYear > timeline.endYear) {
    pushError(errors, `${path}.endYear`, "must not be before startYear");
  }
  if (timeline.label !== undefined) validateLanguageMap(timeline.label, `${path}.label`, errors);
  if (timeline.description !== undefined) validateLanguageMap(timeline.description, `${path}.description`, errors);
  if (timeline.transition !== undefined) validateEnum(timeline.transition, TIMELINE_TRANSITIONS, `${path}.transition`, errors);
  if (timeline.transitionDuration !== undefined && (!isFiniteNumber$1(timeline.transitionDuration) || timeline.transitionDuration < 0)) {
    pushError(errors, `${path}.transitionDuration`, "must be a number >= 0");
  }
  if (timeline.playback !== undefined) {
    const playback = timeline.playback;
    if (!isPlainObject(playback)) {
      pushError(errors, `${path}.playback`, "must be an object");
    } else {
      if (playback.autoplay !== undefined) validateBoolean(playback.autoplay, `${path}.playback.autoplay`, errors);
      if (playback.loop !== undefined) validateBoolean(playback.loop, `${path}.playback.loop`, errors);
      if (playback.yearsPerSecond !== undefined && (!isFiniteNumber$1(playback.yearsPerSecond) || playback.yearsPerSecond <= 0)) {
        pushError(errors, `${path}.playback.yearsPerSecond`, "must be a number > 0");
      }
      if (playback.speed !== undefined && (!isFiniteNumber$1(playback.speed) || playback.speed <= 0)) {
        pushError(errors, `${path}.playback.speed`, "must be a number > 0");
      }
      if (playback.pauseAtEvents !== undefined && (!isFiniteNumber$1(playback.pauseAtEvents) || playback.pauseAtEvents < 0)) {
        pushError(errors, `${path}.playback.pauseAtEvents`, "must be a number >= 0");
      }
    }
  }
  if (timeline.stages === undefined) return;
  if (!Array.isArray(timeline.stages)) {
    pushError(errors, `${path}.stages`, "must be an array");
    return;
  }
  timeline.stages.forEach((stage, index) => {
    const stagePath = `${path}.stages[${index}]`;
    if (!isPlainObject(stage)) {
      pushError(errors, stagePath, "must be an object");
      return;
    }
    validateNumber(stage.year, `${stagePath}.year`, errors);
    if (stage.type !== undefined) validateEnum(stage.type, TIMELINE_STAGE_TYPES, `${stagePath}.type`, errors);
    if (stage.approximate !== undefined) validateBoolean(stage.approximate, `${stagePath}.approximate`, errors);
    ["yearLabel", "label", "description", "source"].forEach((key) => {
      if (stage[key] !== undefined) validateLanguageMap(stage[key], `${stagePath}.${key}`, errors);
    });
    if (stage.nodes !== undefined && !(Array.isArray(stage.nodes) && stage.nodes.every(isString))) {
      pushError(errors, `${stagePath}.nodes`, "must be an array of node names");
    }
  });
}

// AIM3DViewer.variants (editor/compare.js): reconstruction variants.
function validateVariants(variants, path, errors) {
  if (!isPlainObject(variants)) {
    pushError(errors, path, "must be an object");
    return;
  }
  ["enabled", "showPanel"].forEach((key) => {
    if (variants[key] !== undefined) validateBoolean(variants[key], `${path}.${key}`, errors);
  });
  if (variants.label !== undefined) validateLanguageMap(variants.label, `${path}.label`, errors);
  if (variants.description !== undefined) validateLanguageMap(variants.description, `${path}.description`, errors);
  // An id, or one per group.
  if (variants.active !== undefined && !isString(variants.active)
    && !(Array.isArray(variants.active) && variants.active.length && variants.active.every(isString))) {
    pushError(errors, `${path}.active`, "must be an item's id, or an array of ids (one per group)");
  }
  const groupIds = new Set();
  if (variants.groups !== undefined) {
    if (!Array.isArray(variants.groups)) pushError(errors, `${path}.groups`, "must be an array");
    else {
      variants.groups.forEach((group, index) => {
        const groupPath = `${path}.groups[${index}]`;
        if (!isPlainObject(group)) {
          pushError(errors, groupPath, "must be an object");
          return;
        }
        validateString(group.id, `${groupPath}.id`, errors);
        if (isString(group.id)) {
          if (groupIds.has(group.id)) pushError(errors, `${groupPath}.id`, "must be unique");
          groupIds.add(group.id);
        }
        ["label", "description"].forEach((key) => {
          if (group[key] !== undefined) validateLanguageMap(group[key], `${groupPath}.${key}`, errors);
        });
      });
    }
  }
  if (variants.items === undefined) return;
  if (!Array.isArray(variants.items)) {
    pushError(errors, `${path}.items`, "must be an array");
    return;
  }
  const ids = new Set();
  variants.items.forEach((item, index) => {
    const itemPath = `${path}.items[${index}]`;
    if (!isPlainObject(item)) {
      pushError(errors, itemPath, "must be an object");
      return;
    }
    validateString(item.id, `${itemPath}.id`, errors);
    if (isString(item.id)) {
      if (ids.has(item.id)) pushError(errors, `${itemPath}.id`, "must be unique");
      ids.add(item.id);
    }
    ["label", "description", "source"].forEach((key) => {
      if (item[key] !== undefined) validateLanguageMap(item[key], `${itemPath}.${key}`, errors);
    });
    if (item.certainty !== undefined) validateNumber(item.certainty, `${itemPath}.certainty`, errors);
    if (item.group !== undefined) validateString(item.group, `${itemPath}.group`, errors);
    if (item.nodes !== undefined && !(Array.isArray(item.nodes) && item.nodes.every(isString))) {
      pushError(errors, `${itemPath}.nodes`, "must be an array of node names");
    }
  });
  const actives = isString(variants.active) ? [variants.active] : Array.isArray(variants.active) ? variants.active.filter(isString) : [];
  if (ids.size && actives.some((id) => !ids.has(id))) {
    pushError(errors, `${path}.active`, "must be the id of one of the items");
  }
}

// AIM3DViewer.compare (editor/compare.js): the comparison view.
function validateCompare(compare, path, errors) {
  if (!isPlainObject(compare)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (compare.enabled !== undefined) validateBoolean(compare.enabled, `${path}.enabled`, errors);
  if (compare.mode !== undefined) validateEnum(compare.mode, COMPARE_MODES, `${path}.mode`, errors);
  if (compare.kind !== undefined) validateEnum(compare.kind, COMPARE_KINDS, `${path}.kind`, errors);
  const look = compare.kind === "look";
  if (compare.position !== undefined && (!isFiniteNumber$1(compare.position) || compare.position < 0 || compare.position > 1)) {
    pushError(errors, `${path}.position`, "must be a number from 0 to 1");
  }
  ["left", "right"].forEach((key) => {
    const side = compare[key];
    if (side === undefined) return;
    const sidePath = `${path}.${key}`;
    if (!isPlainObject(side)) {
      pushError(errors, sidePath, look ? "must be an object with a shading mode or a lighting" : "must be an object with a variant or a year");
      return;
    }
    if (look) {
      if (side.shading === undefined && side.lighting === undefined) pushError(errors, sidePath, "must have a shading mode or a lighting");
      if (side.shading !== undefined) validateEnum(side.shading, SHADING_MODES, `${sidePath}.shading`, errors);
      if (side.lighting !== undefined) validateEnum(side.lighting, COMPARE_LIGHTINGS, `${sidePath}.lighting`, errors);
      return;
    }
    if (side.variant !== undefined) validateString(side.variant, `${sidePath}.variant`, errors);
    if (side.year !== undefined) validateNumber(side.year, `${sidePath}.year`, errors);
    if (side.variant === undefined && side.year === undefined) pushError(errors, sidePath, "must have a variant or a year");
  });
}

// AIM3DViewer.photos (editor/photo-overlay.js): historical photos and the
// views they were taken from.
function validatePhotos(photos, path, errors) {
  if (!Array.isArray(photos)) {
    pushError(errors, path, "must be an array");
    return;
  }
  const ids = new Set();
  photos.forEach((photo, index) => {
    const photoPath = `${path}[${index}]`;
    if (!isPlainObject(photo)) {
      pushError(errors, photoPath, "must be an object");
      return;
    }
    const service = typeof photo.service === "string" || isPlainObject(photo.service);
    if (!isString(photo.src) && !service) pushError(errors, photoPath, "must have a src or a IIIF Image API service");
    if (photo.src !== undefined) validateString(photo.src, `${photoPath}.src`, errors);
    if (photo.id !== undefined) {
      validateString(photo.id, `${photoPath}.id`, errors);
      if (ids.has(photo.id)) pushError(errors, `${photoPath}.id`, "must be unique");
      ids.add(photo.id);
    }
    ["label", "description", "source"].forEach((key) => {
      if (photo[key] !== undefined) validateLanguageMap(photo[key], `${photoPath}.${key}`, errors);
    });
    if (photo.year !== undefined) validateNumber(photo.year, `${photoPath}.year`, errors);
    if (photo.opacity !== undefined && (!isFiniteNumber$1(photo.opacity) || photo.opacity < 0 || photo.opacity > 1)) {
      pushError(errors, `${photoPath}.opacity`, "must be a number from 0 to 1");
    }
    if (photo.view === undefined) return;
    const view = photo.view;
    if (!isPlainObject(view)) {
      pushError(errors, `${photoPath}.view`, "must be an object");
      return;
    }
    ["position", "target"].forEach((key) => {
      const value = view[key];
      if (!(Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber$1))) {
        pushError(errors, `${photoPath}.view.${key}`, "must be an array of 3 numbers");
      }
    });
    if (view.fov !== undefined && (!isFiniteNumber$1(view.fov) || view.fov <= 0 || view.fov >= 180)) {
      pushError(errors, `${photoPath}.view.fov`, "must be a number between 0 and 180");
    }
    if (view.roll !== undefined) validateNumber(view.roll, `${photoPath}.view.roll`, errors);
  });
}

// AIM3DViewer.location (editor/sun-study.js): where the model stands.
function validateLocation(location, path, errors) {
  if (!isPlainObject(location)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (!isFiniteNumber$1(location.latitude) || location.latitude < -90 || location.latitude > 90) {
    pushError(errors, `${path}.latitude`, "must be a number from -90 to 90");
  }
  if (!isFiniteNumber$1(location.longitude) || location.longitude < -180 || location.longitude > 180) {
    pushError(errors, `${path}.longitude`, "must be a number from -180 to 180");
  }
  if (location.north !== undefined) validateNumber(location.north, `${path}.north`, errors);
  if (location.utcOffset !== undefined && (!isFiniteNumber$1(location.utcOffset) || location.utcOffset < -14 || location.utcOffset > 14)) {
    pushError(errors, `${path}.utcOffset`, "must be a number of hours from -14 to 14");
  }
}

// AIM3DViewer.sun (editor/sun-study.js): the sun on a day and hour.
function validateSun(sun, path, errors) {
  if (!isPlainObject(sun)) {
    pushError(errors, path, "must be an object");
    return;
  }
  ["enabled", "followTimeline", "animate"].forEach((key) => {
    if (sun[key] !== undefined) validateBoolean(sun[key], `${path}.${key}`, errors);
  });
  if (sun.date !== undefined && !(isString(sun.date) && /^(-?\d{1,4}-)?(0?[1-9]|1[0-2])-(0?[1-9]|[12]\d|3[01])$/.test(sun.date.trim()))) {
    pushError(errors, `${path}.date`, 'must be "MM-DD" or "YYYY-MM-DD"');
  }
  if (sun.time !== undefined && !(isString(sun.time) && /^([01]?\d|2[0-3]):[0-5]\d$|^24:00$/.test(sun.time.trim()))) {
    pushError(errors, `${path}.time`, 'must be "HH:MM"');
  }
}

// AIM3DViewer.weather (editor/weather.js): the weather around the model.
function validateWeather(weather, path, errors) {
  if (!isPlainObject(weather)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (!WEATHER_TYPES.includes(weather.type)) {
    pushError(errors, `${path}.type`, `must be one of ${WEATHER_TYPES.join(", ")}`);
  }
  ["intensity", "wind", "mistHeight", "mistDensity", "mistSpread"].forEach((key) => {
    if (weather[key] !== undefined && (!isFiniteNumber$1(weather[key]) || weather[key] < 0 || weather[key] > 1)) {
      pushError(errors, `${path}.${key}`, "must be a number from 0 to 1");
    }
  });
  if (weather.windDirection !== undefined) validateNumber(weather.windDirection, `${path}.windDirection`, errors);
  if (weather.season !== undefined && weather.season !== null && !WEATHER_SEASONS.includes(weather.season)) {
    pushError(errors, `${path}.season`, `must be one of ${WEATHER_SEASONS.join(", ")}`);
  }
  ["sky", "surfaces"].forEach((key) => {
    if (weather[key] !== undefined) validateBoolean(weather[key], `${path}.${key}`, errors);
  });
}

// AIM3DViewer.materials (editor/materials-editor.js): the materials edited,
// by their place in the model and name.
const MATERIAL_UNIT_PARAMS = ["roughness", "metalness", "opacity", "transmission", "clearcoat", "clearcoatRoughness", "sheen"];
function validateMaterials(materials, path, errors) {
  if (!Array.isArray(materials)) {
    pushError(errors, path, "must be an array");
    return;
  }
  materials.forEach((entry, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isPlainObject(entry)) {
      pushError(errors, itemPath, "must be an object");
      return;
    }
    if (entry.index !== undefined && !(Number.isInteger(entry.index) && entry.index >= 0)) {
      pushError(errors, `${itemPath}.index`, "must be a whole number from 0");
    }
    if (entry.index === undefined && !entry.name) pushError(errors, itemPath, "needs an index or a name");
    if (entry.name !== undefined) validateString(entry.name, `${itemPath}.name`, errors);
    if (entry.preset !== undefined && entry.preset !== null) validateEnum(entry.preset, MATERIAL_PRESET_KEYS, `${itemPath}.preset`, errors);
    if (entry.keepTexture !== undefined) validateBoolean(entry.keepTexture, `${itemPath}.keepTexture`, errors);
    const params = entry.params;
    if (params === undefined) return;
    if (!isPlainObject(params)) {
      pushError(errors, `${itemPath}.params`, "must be an object");
      return;
    }
    ["color", "emissive"].forEach((key) => {
      if (params[key] !== undefined && !(isString(params[key]) && /^#[0-9a-f]{6}$/i.test(params[key]))) {
        pushError(errors, `${itemPath}.params.${key}`, 'must be a colour "#rrggbb"');
      }
    });
    MATERIAL_UNIT_PARAMS.forEach((key) => {
      if (params[key] !== undefined && (!isFiniteNumber$1(params[key]) || params[key] < 0 || params[key] > 1)) {
        pushError(errors, `${itemPath}.params.${key}`, "must be a number from 0 to 1");
      }
    });
    ["thickness", "ior", "emissiveIntensity"].forEach((key) => {
      if (params[key] !== undefined && (!isFiniteNumber$1(params[key]) || params[key] < 0)) {
        pushError(errors, `${itemPath}.params.${key}`, "must be a number from 0");
      }
    });
    if (params.doubleSided !== undefined) validateBoolean(params.doubleSided, `${itemPath}.params.doubleSided`, errors);
  });
}

// AIM3DViewer.measurements (editor/measurement.js): the measurements placed,
// their points in the model's own coordinates.
const MEASUREMENT_MIN_POINTS = { distance: 2, angle: 3, area: 3 };
function validateMeasurements(measurements, path, errors) {
  if (!Array.isArray(measurements)) {
    pushError(errors, path, "must be an array");
    return;
  }
  measurements.forEach((entry, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isPlainObject(entry)) {
      pushError(errors, itemPath, "must be an object");
      return;
    }
    const modes = Object.keys(MEASUREMENT_MIN_POINTS);
    if (!modes.includes(entry.mode)) {
      pushError(errors, `${itemPath}.mode`, `must be one of: ${modes.join(", ")}`);
      return;
    }
    if (!Array.isArray(entry.points) || entry.points.length < MEASUREMENT_MIN_POINTS[entry.mode]) {
      pushError(errors, `${itemPath}.points`, `must be an array of at least ${MEASUREMENT_MIN_POINTS[entry.mode]} points`);
      return;
    }
    entry.points.forEach((point, pointIndex) => {
      if (!Array.isArray(point) || point.length !== 3 || !point.every(isFiniteNumber$1)) {
        pushError(errors, `${itemPath}.points[${pointIndex}]`, "must be [x, y, z]");
      }
    });
  });
}

// AIM3DViewer.surroundings (editor/surroundings.js): the generated
// surroundings drawn round the model.
function validateSurroundings(surroundings, path, errors) {
  if (!isPlainObject(surroundings)) {
    pushError(errors, path, "must be an object");
    return;
  }
  validateEnum(surroundings.kind, SURROUNDINGS_KINDS, `${path}.kind`, errors);
  if (surroundings.period !== undefined) validateEnum(surroundings.period, SURROUNDINGS_PERIODS, `${path}.period`, errors);
  if (surroundings.season !== undefined) validateEnum(surroundings.season, SURROUNDINGS_SEASONS, `${path}.season`, errors);
  if (surroundings.style !== undefined) validateEnum(surroundings.style, SURROUNDINGS_STYLES, `${path}.style`, errors);
  if (surroundings.water !== undefined) validateBoolean(surroundings.water, `${path}.water`, errors);
  if (surroundings.terrain !== undefined) validateEnum(surroundings.terrain, SURROUNDINGS_TERRAINS, `${path}.terrain`, errors);
  if (surroundings.waterUrl !== undefined && (typeof surroundings.waterUrl !== "string" || !surroundings.waterUrl.trim())) {
    pushError(errors, `${path}.waterUrl`, "must be a URL");
  }
  if (surroundings.layoutUrl !== undefined && (typeof surroundings.layoutUrl !== "string" || !surroundings.layoutUrl.trim())) {
    pushError(errors, `${path}.layoutUrl`, "must be a URL");
  }
  if (surroundings.mapOverlay !== undefined) {
    const overlay = surroundings.mapOverlay;
    if (!isPlainObject(overlay)) pushError(errors, `${path}.mapOverlay`, "must be an object");
    else {
      if (typeof overlay.url !== "string" || !["{z}", "{x}", "{y}"].every((part) => overlay.url.includes(part))) {
        pushError(errors, `${path}.mapOverlay.url`, "must be a tile URL with {z}, {x} and {y}");
      }
      if (overlay.opacity !== undefined && (!isFiniteNumber$1(overlay.opacity) || overlay.opacity < 0 || overlay.opacity > 1)) {
        pushError(errors, `${path}.mapOverlay.opacity`, "must be a number from 0 to 1");
      }
      if (overlay.attribution !== undefined && typeof overlay.attribution !== "string") pushError(errors, `${path}.mapOverlay.attribution`, "must be a string");
    }
  }
  if (surroundings.masonry !== undefined) validateEnum(surroundings.masonry, SURROUNDINGS_MASONRY, `${path}.masonry`, errors);
  if (surroundings.region !== undefined) validateEnum(surroundings.region, SURROUNDINGS_REGIONS, `${path}.region`, errors);
  if (surroundings.followTimeline !== undefined) validateBoolean(surroundings.followTimeline, `${path}.followTimeline`, errors);
  if (surroundings.growth !== undefined && (!isFiniteNumber$1(surroundings.growth) || surroundings.growth < 0 || surroundings.growth > 1)) {
    pushError(errors, `${path}.growth`, "must be a number from 0 to 1");
  }
  if (surroundings.latitude !== undefined && (!isFiniteNumber$1(surroundings.latitude) || Math.abs(surroundings.latitude) > 85)) {
    pushError(errors, `${path}.latitude`, "must be a number from -85 to 85");
  }
  if (surroundings.longitude !== undefined && (!isFiniteNumber$1(surroundings.longitude) || Math.abs(surroundings.longitude) > 180)) {
    pushError(errors, `${path}.longitude`, "must be a number from -180 to 180");
  }
  if (surroundings.year !== undefined) validateNumber(surroundings.year, `${path}.year`, errors);
  if (surroundings.seed !== undefined && (!Number.isInteger(surroundings.seed) || surroundings.seed < 0 || surroundings.seed > 4294967295)) {
    pushError(errors, `${path}.seed`, "must be an integer from 0 to 4294967295");
  }
  if (surroundings.density !== undefined && (!isFiniteNumber$1(surroundings.density) || surroundings.density < 0 || surroundings.density > 1)) {
    pushError(errors, `${path}.density`, "must be a number from 0 to 1");
  }
  if (surroundings.generated !== undefined) validateBoolean(surroundings.generated, `${path}.generated`, errors);
  if (surroundings.open !== undefined) validateBoolean(surroundings.open, `${path}.open`, errors);
  if (surroundings.life !== undefined) validateBoolean(surroundings.life, `${path}.life`, errors);
  if (surroundings.pastTerrain !== undefined) validateBoolean(surroundings.pastTerrain, `${path}.pastTerrain`, errors);
}

// AIM3DViewer.sceneSuggest (editor/scene-suggest.js): the Suggested scene
// window open on load, for a purpose.
function validateSceneSuggest(sceneSuggest, path, errors) {
  if (!isPlainObject(sceneSuggest)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (sceneSuggest.open !== undefined) validateBoolean(sceneSuggest.open, `${path}.open`, errors);
  if (sceneSuggest.purpose !== undefined) validateEnum(sceneSuggest.purpose, ["documentation", "presentation"], `${path}.purpose`, errors);
}

// AIM3DViewer.data (editor/live-data.js): a table that drives the model.
function validateLiveData(data, path, errors) {
  if (!isPlainObject(data)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (data.src !== undefined) validateString(data.src, `${path}.src`, errors);
  if (data.key !== undefined) validateString(data.key, `${path}.key`, errors);
  if (data.rows !== undefined) {
    if (!Array.isArray(data.rows)) pushError(errors, `${path}.rows`, "must be an array");
    else data.rows.forEach((row, index) => {
      if (!isPlainObject(row)) pushError(errors, `${path}.rows[${index}]`, "must be an object");
    });
  }
  ["refresh", "transition"].forEach((key) => {
    if (data[key] !== undefined && (!isFiniteNumber$1(data[key]) || data[key] < 0)) pushError(errors, `${path}.${key}`, "must be a number, 0 or more");
  });
  if (data.strength !== undefined && (!isFiniteNumber$1(data.strength) || data.strength < 0 || data.strength > 1)) {
    pushError(errors, `${path}.strength`, "must be a number from 0 to 1");
  }
  ["color", "label", "alert", "visible"].forEach((key) => {
    const channel = data[key];
    if (channel === undefined || channel === null || typeof channel === "string") return;
    if (!isPlainObject(channel)) pushError(errors, `${path}.${key}`, "must be a column's name or an object");
    else if (typeof channel.column !== "string" || !channel.column.trim()) pushError(errors, `${path}.${key}.column`, "must be a column's name");
  });
  if (data.open !== undefined) validateBoolean(data.open, `${path}.open`, errors);
}

function validateAIM3DViewerBlock(block, path, errors) {
  if (!isPlainObject(block)) {
    pushError(errors, path, "must be an object");
    return;
  }
  if (block.version !== undefined) validateString(block.version, `${path}.version`, errors);
  if (block.generatedAt !== undefined) validateString(block.generatedAt, `${path}.generatedAt`, errors);
  if (block.camera !== undefined) validateCamera(block.camera, `${path}.camera`, errors);
  if (block.viewer !== undefined) validateViewer(block.viewer, `${path}.viewer`, errors);
  if (block.integration !== undefined) validateIntegration(block.integration, `${path}.integration`, errors);
  if (block.lights !== undefined) {
    if (!Array.isArray(block.lights)) {
      pushError(errors, `${path}.lights`, "must be an array");
    } else {
      block.lights.forEach((light, index) => validateLight(light, `${path}.lights[${index}]`, errors));
    }
  }
  if (block.modelTransform !== undefined) validateModelTransform(block.modelTransform, `${path}.modelTransform`, errors);
  if (block.clipping !== undefined) validateClipping(block.clipping, `${path}.clipping`, errors);
  if (block.rakingLight !== undefined) validateRakingLight(block.rakingLight, `${path}.rakingLight`, errors);
  if (block.timeline !== undefined) validateTimeline(block.timeline, `${path}.timeline`, errors);
  if (block.variants !== undefined) validateVariants(block.variants, `${path}.variants`, errors);
  if (block.compare !== undefined) validateCompare(block.compare, `${path}.compare`, errors);
  if (block.photos !== undefined) validatePhotos(block.photos, `${path}.photos`, errors);
  if (block.location !== undefined) validateLocation(block.location, `${path}.location`, errors);
  if (block.sun !== undefined) validateSun(block.sun, `${path}.sun`, errors);
  if (block.weather !== undefined) validateWeather(block.weather, `${path}.weather`, errors);
  if (block.surroundings !== undefined) validateSurroundings(block.surroundings, `${path}.surroundings`, errors);
  if (block.sceneSuggest !== undefined) validateSceneSuggest(block.sceneSuggest, `${path}.sceneSuggest`, errors);
  if (block.data !== undefined) validateLiveData(block.data, `${path}.data`, errors);
  if (block.materials !== undefined) validateMaterials(block.materials, `${path}.materials`, errors);
  if (block.measurements !== undefined) validateMeasurements(block.measurements, `${path}.measurements`, errors);
  if (block.thumbnails !== undefined) validateThumbnails(block.thumbnails, `${path}.thumbnails`, errors);
  // The metadata manifest, embedded or referenced (manifest-metadata.js).
  if (block.metadata !== undefined) {
    metadataFieldErrors(block.metadata, `${path}.metadata`).forEach(([errorPath, message]) => pushError(errors, errorPath, message));
  }
  if (block.certainty !== undefined) {
    certaintyScaleErrors(block.certainty, `${path}.certainty`).forEach(([errorPath, message]) => pushError(errors, errorPath, message));
  }
}

// Level of Certainty assessments on the annotations of every Scene and of
// the manifest itself, checked against the manifest's scale (or the default).
function validateCertaintyAssessments(manifest, errors) {
  const scale = normalizeCertaintyScale(manifest.AIM3DViewer?.certainty);
  const pages = [
    ...(Array.isArray(manifest.items) ? manifest.items : []).flatMap((item, itemIndex) => (
      Array.isArray(item?.annotations)
        ? item.annotations.map((page, pageIndex) => [page, `$.items[${itemIndex}].annotations[${pageIndex}]`])
        : []
    )),
    ...(Array.isArray(manifest.annotations)
      ? manifest.annotations.map((page, pageIndex) => [page, `$.annotations[${pageIndex}]`])
      : []),
  ];
  pages.forEach(([page, pagePath]) => {
    (Array.isArray(page?.items) ? page.items : []).forEach((annotation, index) => {
      const certainty = annotation?.AIM3DViewer?.certainty;
      if (certainty === undefined) return;
      certaintyAssessmentErrors(certainty, `${pagePath}.items[${index}].AIM3DViewer.certainty`, scale)
        .forEach(([errorPath, message]) => pushError(errors, errorPath, message));
    });
  });
}

function validateAIM3DManifest(manifest, options = {}) {
  const { requireCustomBlock = false } = options;
  const errors = [];

  if (!isPlainObject(manifest)) {
    pushError(errors, "$", "must be an object");
    return { valid: false, errors };
  }

  if (manifest.id !== undefined) validateString(manifest.id, "$.id", errors);
  if (manifest.type !== undefined) validateString(manifest.type, "$.type", errors);
  if (manifest.type !== undefined && manifest.type !== "Manifest") {
    pushError(errors, "$.type", 'must equal "Manifest"');
  }
  if (manifest.items !== undefined && !Array.isArray(manifest.items)) {
    pushError(errors, "$.items", "must be an array");
  }
  if (requireCustomBlock && !isPlainObject(manifest.AIM3DViewer)) {
    pushError(errors, "$.AIM3DViewer", "is required and must be an object");
  }
  if (manifest.AIM3DViewer !== undefined) {
    validateAIM3DViewerBlock(manifest.AIM3DViewer, "$.AIM3DViewer", errors);
  }
  validateCertaintyAssessments(manifest, errors);

  return {
    valid: errors.length === 0,
    errors,
  };
}

function formatAIM3DManifestValidationErrors(errors, maxErrors = 8) {
  if (!Array.isArray(errors) || errors.length === 0) return "";
  const visibleErrors = errors.slice(0, maxErrors).map((error) => `${error.path} ${error.message}`);
  const remainingCount = errors.length - visibleErrors.length;
  if (remainingCount > 0) {
    visibleErrors.push(`...and ${remainingCount} more error${remainingCount === 1 ? "" : "s"}`);
  }
  return visibleErrors.join("\n");
}

// The version of the AIM3D manifest format (AIM3DViewer.version), and what a
// viewer makes of a manifest written for another one. No DOM here: this also
// runs in Node (the tests, scripts/).
//
// "MAJOR.MINOR":
// - MINOR grows with additions an older viewer can skip (a new block, a new
//   key): it still opens the manifest, without what it does not know, and
//   says that a newer viewer shows all of it;
// - MAJOR grows when an older viewer would read the manifest wrongly: it
//   does not open it, and asks for the viewer to be updated.
// A manifest is written with the version of the viewer that writes it.
// Without a version (or with one that is no "MAJOR.MINOR") it is read as
// one of this viewer's own.
//
// Keep in sync with AIM3D_MANIFEST_VERSION in blender/aim3d_iiif/manifest.py
// and the "Versions" section of AIM3DViewer-schema.md.
const AIM3D_MANIFEST_VERSION = "1.4";

const VERSION_PATTERN = /^\s*v?(\d+)(?:\.(\d+))?(?:\.\d+)*\s*$/i;

// "1.2" / "1" / 1.2 -> { major, minor }; anything else -> null.
function parseManifestVersion(value) {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) value = String(value);
  if (typeof value !== "string") return null;
  const match = VERSION_PATTERN.exec(value);
  if (!match) return null;
  return { major: Number(match[1]), minor: Number(match[2] ?? 0) };
}

// What this viewer makes of the manifest's version:
//   { version, supported, state, newer, blocking }
// state: "current" | "older" | "newer" (MINOR ahead: opens, with less) |
// "incompatible" (MAJOR ahead: does not open) | "unversioned" (none, or not
// "MAJOR.MINOR"). `newer`: a newer viewer is wanted (newer or incompatible);
// `blocking`: this one cannot open it.
function manifestVersionStatus(manifestOrVersion, supported = AIM3D_MANIFEST_VERSION) {
  const raw = manifestOrVersion != null && typeof manifestOrVersion === "object"
    ? manifestOrVersion.AIM3DViewer?.version
    : manifestOrVersion;
  const version = raw == null ? null : String(raw);
  const own = parseManifestVersion(supported);
  const parsed = parseManifestVersion(raw);
  let state = "unversioned";
  if (parsed && own) {
    if (parsed.major > own.major) state = "incompatible";
    else if (parsed.major === own.major && parsed.minor > own.minor) state = "newer";
    else if (parsed.major === own.major && parsed.minor === own.minor) state = "current";
    else state = "older";
  }
  return {
    version,
    supported,
    state,
    newer: state === "newer" || state === "incompatible",
    blocking: state === "incompatible",
  };
}

// Thrown by the manifest loader (manifesto-api.js) when this viewer cannot
// open a manifest of a newer format: `status` is manifestVersionStatus(),
// `detail` the validator's errors, if those were the reason.
class ManifestVersionError extends Error {
  constructor(status, detail = "") {
    super(
      `This AIM3D manifest is of format version ${status.version}; this viewer reads up to ${status.supported}. Update the viewer to open it.`
      + (detail ? `\n${detail}` : ""),
    );
    this.name = "ManifestVersionError";
    this.status = status;
    this.detail = detail;
  }
}

// Live data (editor/live-data.js): the table behind it - read from CSV, TSV
// or JSON, compared with the one before, and turned into colours. No DOM and
// no three.js here: this also runs in Node (the tests).

// Sequential ramps, light to dark, and one diverging. Each is a list of
// stops the value's place between min and max is interpolated through.
const LIVE_DATA_RAMPS = {
  heat: ["#ffffb2", "#fecc5c", "#fd8d3c", "#f03b20", "#bd0026"],
  viridis: ["#fde725", "#5ec962", "#21918c", "#3b528b", "#440154"],
  blue: ["#eff3ff", "#bdd7e7", "#6baed6", "#3182bd", "#08519c"],
  green: ["#edf8e9", "#bae4b3", "#74c476", "#31a354", "#006d2c"],
  traffic: ["#1a9850", "#a6d96a", "#fee08b", "#f46d43", "#d73027"],
  diverging: ["#2166ac", "#92c5de", "#f7f7f7", "#f4a582", "#b2182b"],
};
const LIVE_DATA_RAMP_NAMES = Object.keys(LIVE_DATA_RAMPS);
// Okabe-Ito: told apart with the common colour vision deficiencies.
const LIVE_DATA_CATEGORY_COLORS = ["#0072b2", "#e69f00", "#009e73", "#d55e00", "#cc79a7", "#56b4e9", "#f0e442", "#999999"];
const LIVE_DATA_REFRESH = [0, 1, 2, 5, 15, 60];
const LIVE_DATA_MAX_ROWS = 5000;

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const FALSE_WORDS = new Set(["0", "false", "no", "n", "off", "nie", "nein", "hidden"]);

// "Column_1", "column 1", "Column.1" -> "column1": how a row's key and an
// object's name are compared.
function normalizeDataKey(value) {
  return String(value ?? "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

// A cell as a number: 23, "23", "23.5", "23,5", "23 %", "1 250,5"; else NaN.
function dataNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  if (typeof value !== "string") return NaN;
  let text = value.trim().replace(/[\s ]/g, "").replace(/(%|°c|°|m|cm|mm)$/i, "");
  if (!text) return NaN;
  // A decimal comma, with or without dots between the thousands.
  if (/^-?\d+,\d+$/.test(text)) text = text.replace(",", ".");
  else if (/^-?\d{1,3}(?:\.\d{3})+,\d+$/.test(text)) text = text.replace(/\./g, "").replace(",", ".");
  return /^-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(text) ? Number(text) : NaN;
}

// A cell as yes or no (the `visible` channel): no only when it says so - an
// empty cell hides nothing.
function dataTruthy(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  return !FALSE_WORDS.has(String(value ?? "").trim().toLowerCase());
}

function splitDelimited(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === "\"") {
        if (text[index + 1] === "\"") {
          cell += "\"";
          index += 1;
        } else quoted = false;
      } else cell += char;
    } else if (char === "\"" && cell === "") quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((value) => value.trim() !== ""));
}

// The delimiter of the header line: the one that splits it into most cells
// (a tab, a semicolon - spreadsheets where the comma is the decimal sign -
// or a comma).
function sniffDelimiter(text) {
  const header = text.split(/\r?\n/, 1)[0] || "";
  let best = ",";
  let most = 0;
  ["\t", ";", ","].forEach((delimiter) => {
    const count = splitDelimited(header, delimiter)[0]?.length || 0;
    if (count > most) {
      most = count;
      best = delimiter;
    }
  });
  return best;
}

function uniqueColumns(names) {
  const seen = new Map();
  return names.map((raw, index) => {
    const name = String(raw ?? "").trim() || `column ${index + 1}`;
    const count = seen.get(name) || 0;
    seen.set(name, count + 1);
    return count ? `${name} (${count + 1})` : name;
  });
}

// Rows given as objects (JSON, the manifest's `rows`, the API) -> a table.
// Cells are kept as strings, numbers or booleans; anything else is written
// out as JSON.
function tableFromObjects(list) {
  const columns = [];
  const rows = [];
  (Array.isArray(list) ? list : []).slice(0, LIVE_DATA_MAX_ROWS).forEach((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return;
    const row = {};
    Object.entries(item).forEach(([key, value]) => {
      if (!columns.includes(key)) columns.push(key);
      row[key] = value === null || value === undefined
        ? ""
        : ["string", "number", "boolean"].includes(typeof value) ? value : JSON.stringify(value);
    });
    rows.push(row);
  });
  rows.forEach((row) => columns.forEach((column) => {
    if (!(column in row)) row[column] = "";
  }));
  return { columns, rows };
}

// The text of a CSV / TSV file (first line: the column names) or of a JSON
// one (an array of objects, or { rows | data | items: [...] }, or an object
// of objects keyed by the part's name) -> { columns, rows }.
function parseDataTable(text) {
  const source = String(text ?? "").replace(/^﻿/, "");
  const trimmed = source.trim();
  if (!trimmed) return { columns: [], rows: [] };
  if (trimmed[0] === "[" || trimmed[0] === "{") {
    try {
      const json = JSON.parse(trimmed);
      if (Array.isArray(json)) return tableFromObjects(json);
      const list = [json.rows, json.data, json.items, json.values].find(Array.isArray);
      if (list) return tableFromObjects(list);
      const entries = Object.entries(json).filter(([, value]) => value && typeof value === "object" && !Array.isArray(value));
      if (entries.length) return tableFromObjects(entries.map(([key, value]) => ({ key, ...value })));
      return { columns: [], rows: [] };
    } catch {
      // Not JSON after all: read as delimited text.
    }
  }
  const lines = splitDelimited(source, sniffDelimiter(source));
  if (!lines.length) return { columns: [], rows: [] };
  const columns = uniqueColumns(lines[0]);
  const rows = lines.slice(1, LIVE_DATA_MAX_ROWS + 1).map((cells) => Object.fromEntries(columns.map((column, index) => [column, (cells[index] ?? "").trim()])));
  return { columns, rows };
}

// The table as CSV (saved from the window).
function dataTableToCsv(columns, rows) {
  const cell = (value) => {
    const text = String(value ?? "");
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, "\"\"")}"` : text;
  };
  return [columns, ...rows.map((row) => columns.map((column) => row[column]))]
    .map((cells) => cells.map(cell).join(","))
    .join("\n") + "\n";
}

// Whether a column holds numbers (every filled cell is one) or texts.
function dataColumnKind(rows, column) {
  let numbers = 0;
  for (const row of rows) {
    const value = row?.[column];
    if (value === "" || value === null || value === undefined) continue;
    if (Number.isNaN(dataNumber(typeof value === "boolean" ? String(value) : value))) return "text";
    numbers += 1;
  }
  return numbers ? "number" : "text";
}

// The keys of the rows that differ from the table before: changed, new or
// gone. `key`: the key column.
function diffDataRows(before, after, key) {
  const signature = (row) => JSON.stringify(row);
  const old = new Map((before || []).map((row) => [normalizeDataKey(row?.[key]), signature(row)]));
  const changed = new Set();
  (after || []).forEach((row) => {
    const id = normalizeDataKey(row?.[key]);
    if (!id) return;
    if (old.get(id) !== signature(row)) changed.add(id);
    old.delete(id);
  });
  old.forEach((_, id) => id && changed.add(id));
  return changed;
}

// The column whose cells name most of `names` (the model's objects, already
// normalised), or the first one.
function guessKeyColumn(columns, rows, names) {
  let best = columns[0] || "";
  let most = 0;
  columns.forEach((column) => {
    const seen = new Set();
    rows.forEach((row) => {
      const id = normalizeDataKey(row?.[column]);
      if (id && names.has(id)) seen.add(id);
    });
    if (seen.size > most) {
      most = seen.size;
      best = column;
    }
  });
  return best;
}

function hexToRgb(hex) {
  const value = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, (char) => char + char) : hex;
  return [1, 3, 5].map((start) => parseInt(value.slice(start, start + 2), 16));
}

function rgbToHex(rgb) {
  return `#${rgb.map((value) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, "0")).join("")}`;
}

// The colour at `position` (0-1) along the stops.
function rampColor(stops, position) {
  const list = stops.length ? stops : LIVE_DATA_RAMPS.heat;
  if (list.length === 1) return list[0];
  const scaled = Math.min(1, Math.max(0, Number.isFinite(position) ? position : 0)) * (list.length - 1);
  const index = Math.min(list.length - 2, Math.floor(scaled));
  const from = hexToRgb(list[index]);
  const to = hexToRgb(list[index + 1]);
  const mix = scaled - index;
  return rgbToHex(from.map((value, channel) => value + (to[channel] - value) * mix));
}

// The stops of a `ramp` setting: a name, or a list of colours.
function rampStops(ramp) {
  if (Array.isArray(ramp)) {
    const stops = ramp.filter((value) => typeof value === "string" && HEX.test(value));
    if (stops.length >= 2) return stops;
  }
  return LIVE_DATA_RAMPS[ramp] || LIVE_DATA_RAMPS.heat;
}

// How the `color` setting paints the rows:
//   { kind: "none" }
//   { kind: "number", min, max, stops, colorOf(value) }
//   { kind: "category", categories: [{ value, color }], colorOf(value) }
// A numeric column runs along the ramp between `min` and `max` (the
// column's own lowest and highest when not set). A text column gets a colour
// per value: the `categories` given, then the palette in order of first
// appearance; a cell that is itself a colour ("#c0392b") is used as it is.
function dataColorScale(color, rows) {
  const column = color?.column;
  if (!column || !rows.some((row) => column in row)) return { kind: "none", colorOf: () => null };
  if (dataColumnKind(rows, column) === "number" && !color.categories) {
    const values = rows.map((row) => dataNumber(row[column])).filter((value) => !Number.isNaN(value));
    const low = Number.isFinite(color.min) ? color.min : Math.min(...values);
    const high = Number.isFinite(color.max) ? color.max : Math.max(...values);
    const stops = rampStops(color.ramp);
    const list = color.reverse ? [...stops].reverse() : stops;
    return {
      kind: "number",
      min: low,
      max: high,
      stops: list,
      colorOf(value) {
        const number = dataNumber(value);
        if (Number.isNaN(number)) return null;
        return rampColor(list, high > low ? (number - low) / (high - low) : 0.5);
      },
    };
  }
  const given = color.categories && typeof color.categories === "object" ? color.categories : {};
  const byValue = new Map();
  Object.entries(given).forEach(([value, hex]) => {
    if (typeof hex === "string" && HEX.test(hex)) byValue.set(String(value).trim().toLowerCase(), { value, color: hex });
  });
  let next = 0;
  rows.forEach((row) => {
    const value = String(row[column] ?? "").trim();
    const id = value.toLowerCase();
    if (!value || byValue.has(id) || HEX.test(value)) return;
    byValue.set(id, { value, color: LIVE_DATA_CATEGORY_COLORS[next % LIVE_DATA_CATEGORY_COLORS.length] });
    next += 1;
  });
  return {
    kind: "category",
    categories: [...byValue.values()],
    colorOf(value) {
      const text = String(value ?? "").trim();
      if (!text) return null;
      if (HEX.test(text)) return text;
      return byValue.get(text.toLowerCase())?.color || null;
    },
  };
}

// Whether a row's cell sets off the alert: a number above `above` or below
// `below`, or a text equal to `equals`.
function dataAlert(alert, row) {
  if (!alert?.column || !row || !(alert.column in row)) return false;
  const value = row[alert.column];
  if (alert.equals !== undefined && alert.equals !== null && alert.equals !== "") {
    return String(value ?? "").trim().toLowerCase() === String(alert.equals).trim().toLowerCase();
  }
  const number = dataNumber(value);
  if (Number.isNaN(number)) return false;
  return (Number.isFinite(alert.above) && number > alert.above) || (Number.isFinite(alert.below) && number < alert.below);
}

const optionalNumber = (value) => (value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? null : Number(value));
const columnOf = (value) => {
  const column = typeof value === "string" ? value : value?.column;
  return typeof column === "string" && column.trim() ? column.trim() : null;
};

// AIM3DViewer.data as the manifest, the window or the API gives it -> the
// settings the viewer keeps. A string is the table's URL.
function normalizeLiveData(raw) {
  const config = typeof raw === "string" ? { src: raw } : raw && typeof raw === "object" && !Array.isArray(raw) ? raw : Array.isArray(raw) ? { rows: raw } : {};
  const refresh = Number(config.refresh);
  const strength = Number(config.strength);
  const transition = Number(config.transition);
  const colorColumn = columnOf(config.color);
  const labelColumn = columnOf(config.label);
  const alertColumn = columnOf(config.alert);
  const visibleColumn = columnOf(config.visible);
  const color = typeof config.color === "object" && config.color ? config.color : {};
  const label = typeof config.label === "object" && config.label ? config.label : {};
  const alert = typeof config.alert === "object" && config.alert ? config.alert : {};
  return {
    src: typeof config.src === "string" && config.src.trim() ? config.src.trim() : null,
    refresh: Number.isFinite(refresh) && refresh > 0 ? Math.min(3600, Math.max(0.5, refresh)) : 0,
    rows: Array.isArray(config.rows) ? config.rows : null,
    key: typeof config.key === "string" && config.key.trim() ? config.key.trim() : null,
    color: colorColumn ? {
      column: colorColumn,
      ramp: Array.isArray(color.ramp) ? rampStops(color.ramp) : LIVE_DATA_RAMP_NAMES.includes(color.ramp) ? color.ramp : "heat",
      reverse: color.reverse === true,
      min: optionalNumber(color.min),
      max: optionalNumber(color.max),
      categories: color.categories && typeof color.categories === "object" && !Array.isArray(color.categories) ? { ...color.categories } : null,
    } : null,
    label: labelColumn ? {
      column: labelColumn,
      unit: typeof label.unit === "string" ? label.unit.slice(0, 12) : "",
      name: label.name === true,
    } : null,
    alert: alertColumn ? {
      column: alertColumn,
      above: optionalNumber(alert.above),
      below: optionalNumber(alert.below),
      equals: typeof alert.equals === "string" || typeof alert.equals === "number" ? String(alert.equals) : null,
    } : null,
    visible: visibleColumn ? { column: visibleColumn } : null,
    strength: Number.isFinite(strength) ? Math.min(1, Math.max(0.1, strength)) : 0.75,
    transition: Number.isFinite(transition) ? Math.min(10, Math.max(0, transition)) : 0.9,
    open: config.open !== false,
  };
}

// What an AIM3D/IIIF manifest contains and whether each of its values is
// right: every attribute (every leaf of the JSON) is checked against a
// description of the known attributes below, and the result is grouped into
// features (model, annotations, timeline, photos...) - one icon each in the
// manifest lists. No three.js and no DOM here: this also runs in Node
// (scripts/inspect-manifest.mjs, the tests).
//
//   inspectAIM3DManifest(manifest) -> {
//     status: "ok" | "warning" | "error",
//     summary: { errors, warnings, infos, attributes, unknown },
//     features: [{ id, icon, label, present, count, status, errors, warnings }],
//     attributes: [{ path, value, level, feature, known, issues: [{ level, message }] }],
//     version: manifestVersionStatus(manifest) (manifest-version.js),
//   }
//
// Levels: "error" - the viewer cannot use the value (validateAIM3DManifest
// would reject the manifest, or IIIF requires otherwise); "warning" - it
// loads, but the value is probably wrong (a local URL, an empty text, a
// colour the browser does not know); "info" - worth knowing (an attribute
// the viewer does not know and ignores, a recommended one missing); "ok".
// validateAIM3DManifest stays the authority: its errors always win.


const INSPECTION_SCHEMA = "explora4d-manifest-inspection/1";

const LEVELS = ["ok", "info", "warning", "error"];
const MAX_TEXT = 200;

// Keep in sync with LIGHT_TYPES / CAMERA_TYPES in viewer/IIIF/presentation4.js
// and the light types annotations.js exports.
const LIGHT_TYPES = ["AmbientLight", "DirectionalLight", "PointLight", "SpotLight", "HemisphereLight"];
const CAMERA_TYPES = ["PerspectiveCamera", "OrthographicCamera"];
const SOUND_TYPES = ["AmbientAudio", "PointAudio", "SpotAudio"];
const TRANSFORM_TYPES = ["RotateTransform", "ScaleTransform", "TranslateTransform"];
const MOTIVATIONS = [
  "painting", "supplementing", "commenting", "describing", "tagging", "linking", "highlighting",
  "identifying", "assessing", "bookmarking", "classifying", "editing", "moderating", "questioning",
  "replying", "contentState", "activating", "transforming",
];
const ROTATION_ORDERS = ["XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX"];

// ---- the features (icons) ------------------------------------------------------

const isObject = (value) => value != null && typeof value === "object" && !Array.isArray(value);
const asArray = (value) => (Array.isArray(value) ? value : value === undefined ? [] : [value]);
const typeOf = (value) => (isObject(value) ? value.type || value["@type"] || null : null);
const block = (manifest) => (isObject(manifest.AIM3DViewer) ? manifest.AIM3DViewer : {});
const has = (value) => (value !== undefined ? 1 : 0);
const length = (value) => (Array.isArray(value) ? value.length : 0);

function annotationsOf(manifest, pages) {
  return asArray(manifest.items).flatMap((scene) => asArray(scene?.[pages]))
    .concat(pages === "annotations" ? asArray(manifest.annotations) : [])
    .flatMap((page) => asArray(page?.items))
    .filter(isObject);
}

function paintedBodies(manifest) {
  return annotationsOf(manifest, "items").flatMap((annotation) => asArray(annotation.body))
    .map((body) => (typeOf(body) === "SpecificResource" && isObject(body.source) ? body.source : body))
    .filter(isObject);
}

function bodyFeature(body) {
  const resource = typeOf(body) === "SpecificResource" && isObject(body?.source) ? body.source : body;
  const type = typeOf(resource);
  if (CAMERA_TYPES.includes(type)) return "camera";
  if (LIGHT_TYPES.includes(type)) return "lights";
  if (SOUND_TYPES.includes(type)) return "sounds";
  return "model";
}

// The order is the order of the icons. `count` says whether the manifest has
// the feature (0 = not set) and how much of it.
const MANIFEST_FEATURES = [
  { id: "model", label: "3D model", count: (m) => paintedBodies(m).filter((body) => bodyFeature(body) === "model").length },
  {
    id: "metadata",
    label: "Descriptive metadata",
    count: (m) => ["label", "summary", "metadata", "provider", "homepage", "navDate"].filter((key) => m[key] !== undefined).length,
  },
  { id: "rights", label: "Rights and attribution", count: (m) => has(m.rights) + has(m.requiredStatement) },
  { id: "annotations", label: "Annotations", count: (m) => annotationsOf(m, "annotations").length },
  {
    id: "camera",
    label: "Camera view",
    count: (m) => has(block(m).camera) + paintedBodies(m).filter((body) => bodyFeature(body) === "camera").length,
  },
  {
    id: "lights",
    label: "Lights",
    count: (m) => length(block(m).lights) + paintedBodies(m).filter((body) => bodyFeature(body) === "lights").length,
  },
  { id: "raking-light", label: "Raking light", count: (m) => has(block(m).rakingLight) },
  { id: "clipping", label: "Section planes", count: (m) => has(block(m).clipping) + has(block(m).viewer?.clipping) },
  { id: "timeline", label: "4D timeline", count: (m) => (block(m).timeline ? Math.max(length(block(m).timeline.stages), 1) : 0) },
  { id: "variants", label: "Reconstruction variants", count: (m) => length(block(m).variants?.items) || has(block(m).variants) },
  { id: "compare", label: "Comparison view", count: (m) => has(block(m).compare) },
  { id: "photos", label: "Historical photos", count: (m) => length(block(m).photos) },
  { id: "image", label: "Image tools", count: (m) => has(block(m).image) },
  { id: "volume", label: "Volume rendering", count: (m) => has(block(m).volume) },
  { id: "audio", label: "Audio view and playback", count: (m) => has(block(m).audio) },
  {
    id: "sounds",
    label: "Sounds",
    // The block's sources, else those painted into the scene (the same ones
    // when both are there), and the annotations' narrations.
    count: (m) => (length(block(m).sounds?.sources) || paintedBodies(m).filter((body) => bodyFeature(body) === "sounds").length)
      + annotationsOf(m, "annotations").filter((annotation) => annotation.AIM3DViewer?.audio !== undefined).length,
  },
  { id: "data", label: "Live data", count: (m) => (block(m).data ? Math.max(length(block(m).data.rows), 1) : 0) },
  { id: "location", label: "Geographic location", count: (m) => has(block(m).location) },
  { id: "sun", label: "Sun study", count: (m) => has(block(m).sun) },
  { id: "weather", label: "Weather", count: (m) => has(block(m).weather) },
  { id: "surroundings", label: "Generated surroundings", count: (m) => has(block(m).surroundings) },
  { id: "scene-suggest", label: "Suggested scene", count: (m) => has(block(m).sceneSuggest) },
  { id: "materials", label: "Materials", count: (m) => length(block(m).materials) },
  { id: "measurements", label: "Measurements", count: (m) => length(block(m).measurements) },
  {
    id: "certainty",
    label: "Level of certainty",
    count: (m) => has(block(m).certainty)
      + annotationsOf(m, "annotations").filter((annotation) => annotation.AIM3DViewer?.certainty !== undefined).length,
  },
  { id: "thumbnails", label: "Thumbnails", count: (m) => length(block(m).thumbnails) },
  { id: "transform", label: "Model transform and shading", count: (m) => has(block(m).modelTransform) },
  {
    id: "rendering",
    label: "Rendering and environment",
    count: (m) => has(block(m).viewer?.rendering) + has(block(m).viewer?.environmentMap) + has(block(m).viewer?.backgroundColor)
      + has(block(m).viewer?.splatLighting),
  },
  { id: "tour", label: "Guided tour", count: (m) => has(block(m).viewer?.tour) },
  { id: "settings", label: "Viewer settings", count: (m) => has(block(m).viewer) + has(block(m).integration) },
  { id: "manifest", label: "IIIF structure", count: () => 1 },
];

// ---- value checks ------------------------------------------------------------
// A check returns null (fine) or [level, message].

const isFiniteNumber = (value) => typeof value === "number" && Number.isFinite(value);

function text(value) {
  if (typeof value !== "string") return ["error", "must be a string"];
  if (!value.trim()) return ["warning", "is empty"];
  return null;
}

const anyString = (value) => (typeof value === "string" ? null : ["error", "must be a string"]);
const bool = (value) => (typeof value === "boolean" ? null : ["error", "must be a boolean"]);

function number({ min, max, above, below, integer, level = "error" } = {}) {
  return (value) => {
    if (!isFiniteNumber(value)) return ["error", "must be a finite number"];
    if (integer && !Number.isInteger(value)) return [level, "must be a whole number"];
    if (min !== undefined && value < min) return [level, max !== undefined ? `must be from ${min} to ${max}` : `must be >= ${min}`];
    if (max !== undefined && value > max) return [level, min !== undefined ? `must be from ${min} to ${max}` : `must be <= ${max}`];
    if (above !== undefined && value <= above) return [level, below !== undefined ? `must be between ${above} and ${below}` : `must be > ${above}`];
    if (below !== undefined && value >= below) return [level, above !== undefined ? `must be between ${above} and ${below}` : `must be < ${below}`];
    return null;
  };
}

const num = number();

function oneOf(values, level = "error") {
  return (value) => (values.includes(value) ? null : [level, `must be one of: ${values.join(", ")}`]);
}

const LOCAL_HOST = /^(localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])$/i;

// An absolute URI (http(s), urn, data, mailto...) or a path relative to the
// manifest. Addresses of this computer work for nobody else.
function url(value, fetched = false) {
  const problem = text(value);
  if (problem) return problem;
  const trimmed = value.trim();
  if (/\s/.test(trimmed)) return ["warning", "contains spaces - must be URL-encoded"];
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    // Relative: resolved against the manifest's own URL.
    return null;
  }
  if (/^https?:$/.test(parsed.protocol) && LOCAL_HOST.test(parsed.hostname)) {
    return ["warning", `points at ${parsed.hostname} - works only on the computer that made it`];
  }
  // Identifiers may be http; files the viewer downloads are blocked on https pages.
  if (fetched && parsed.protocol === "http:") return ["info", "uses http - browsers block it on https pages (mixed content)"];
  return null;
}

// Colours the viewer passes to three.js / CSS: #rgb, #rrggbb, rgb(), hsl()
// or a colour name.
function color(value) {
  if (typeof value !== "string") return ["error", "must be a colour string"];
  const trimmed = value.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return null;
  if (/^#([0-9a-f]{4}|[0-9a-f]{8})$/i.test(trimmed)) return ["info", "has an alpha channel, which the viewer ignores"];
  if (/^(rgb|hsl)a?\([^)]*\)$/i.test(trimmed) || /^[a-z]+$/i.test(trimmed)) return null;
  return ["warning", "is not a colour (#rrggbb expected)"];
}

function isoDate(value) {
  if (typeof value !== "string") return ["error", "must be a date string"];
  if (!/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(value.trim()) || Number.isNaN(Date.parse(value))) {
    return ["warning", "is not an ISO 8601 date (YYYY-MM-DDThh:mm:ssZ)"];
  }
  return null;
}

function mediaType(value) {
  if (typeof value !== "string") return ["error", "must be a string"];
  return /^[a-z]+\/[a-z0-9.+-]+$/i.test(value.trim()) ? null : ["warning", "is not a media type (e.g. model/gltf-binary)"];
}

// IIIF rights: a Creative Commons licence or a RightsStatements.org statement.
function rights(value) {
  if (typeof value === "string" && !/^[a-z][a-z0-9+.-]*:/i.test(value.trim())) {
    return ["warning", "must be a licence URI, e.g. https://creativecommons.org/licenses/by/4.0/"];
  }
  const problem = url(value);
  if (problem) return problem;
  if (!/^https?:\/\/(creativecommons\.org\/(licenses|publicdomain)\/|rightsstatements\.org\/vocab\/)/.test(value.trim())) {
    return ["info", "is not a Creative Commons or RightsStatements.org URI, which IIIF expects"];
  }
  return null;
}

const languageKey = (key) => (
  key === "none" || /^[a-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(key) ? null : ["warning", `"${key}" is not a language code (BCP 47, e.g. "en", "pl")`]
);

const sunDate = (value) => (
  typeof value === "string" && /^(-?\d{1,4}-)?(0?[1-9]|1[0-2])-(0?[1-9]|[12]\d|3[01])$/.test(value.trim())
    ? null : ["error", 'must be "MM-DD" or "YYYY-MM-DD"']
);
const sunTime = (value) => (
  typeof value === "string" && /^([01]?\d|2[0-3]):[0-5]\d$|^24:00$/.test(value.trim()) ? null : ["error", 'must be "HH:MM"']
);

// ---- the known attributes ------------------------------------------------------
// leaf(check) a value; obj({...}) an object with these keys (others: "info,
// unknown"), arr(item) an array, map(value) an object with free keys (language
// maps), alt({ string, number, boolean, array, object }) by the value's type,
// ANY a free-form value the viewer passes on as it is. A function is a lazy
// spec (for recursion).

const leaf = (check) => ({ kind: "leaf", check });
const obj = (props, options = {}) => ({ kind: "object", props, ...options });
const arr = (items, options = {}) => ({ kind: "array", items, ...options });
const map = (value, options = {}) => ({ kind: "map", value, ...options });
const alt = (byType, options = {}) => ({ kind: "alt", byType, ...options });
const ANY = { kind: "any" };
const tag = (feature, spec) => ({ ...spec, feature });

const TEXT = leaf(text);
const STRING = leaf(anyString);
const BOOL = leaf(bool);
const NUM = leaf(num);
const URL_ = leaf(url);
// A file the viewer downloads (model, photo, thumbnail, metadata).
const FILE_URL = leaf((value) => url(value, true));
const COLOR = leaf(color);
const DATE = leaf(isoDate);
const LANG = alt({ string: TEXT, object: map(alt({ array: arr(TEXT), string: TEXT }), { key: languageKey }) }, { name: "a string or a language map" });
const NODE_NAMES = arr(TEXT);

const vector = (size) => alt({
  array: arr(NUM, { minLength: size }),
  object: obj(Object.fromEntries(["x", "y", "z"].slice(0, size).map((axis) => [axis, NUM])), { expect: [["x", "error"], ["y", "error"], ...(size === 3 ? [["z", "error"]] : [])] }),
}, { name: `a ${size}D vector array or object` });
const VEC2 = vector(2);
const VEC3 = vector(3);
const TRIPLE = arr(NUM, { exactLength: 3 });

const PANEL = obj({ position: VEC2, size: obj({ width: alt({ number: NUM, null: leaf(() => null) }), height: alt({ number: NUM, null: leaf(() => null) }) }) });
const CLIPPING = tag("clipping", obj({
  mode: obj({ x: BOOL, y: BOOL, z: BOOL }),
  // Planes flipped to keep the other side (editor/clipping.js).
  negated: obj({ x: BOOL, y: BOOL, z: BOOL }),
  constants: VEC3,
  outlineVisible: BOOL,
  outline: BOOL,
  // The cut faces' colour and the part cut away as a ghost (editor/clipping.js).
  fillColor: leaf(oneOf(["neutral", "plane"])),
  fillPattern: leaf(oneOf(["solid", "hatch"])),
  ghost: BOOL,
  // The section box (each axis' other side) and a plane put to a face.
  box: obj({ enabled: BOOL, low: obj({ x: NUM, y: NUM, z: NUM }) }),
  face: obj({ point: TRIPLE, normal: TRIPLE, depth: NUM, negated: BOOL }),
}));

const VIEWER = obj({
  container: TEXT,
  mailUrl: TEXT,
  mainUrl: FILE_URL,
  baseModulePath: STRING,
  background: STRING,
  credits: ANY,
  auth: obj({ enabled: BOOL, allowRegistration: BOOL }),
  manifestoForm: PANEL,
  metadataContainer: PANEL,
  baseNamespace: URL_,
  metadataUrl: FILE_URL,
  theme: leaf(oneOf(["light", "dark"])),
  language: leaf(oneOf(["en", "pl", "de"])),
  backgroundColor: tag("rendering", COLOR),
  environmentMap: tag("rendering", obj({ intensity: leaf(number({ min: 0 })), preset: TEXT, enabled: BOOL })),
  rendering: tag("rendering", obj({
    toneMapping: leaf(oneOf(RENDERING_TONE_MAPPINGS)),
    exposure: leaf(number({ min: 0 })),
    postprocessing: obj({
      enabled: BOOL,
      antialias: leaf(oneOf(RENDERING_ANTIALIAS_MODES)),
      ao: BOOL,
      aoIntensity: leaf(number({ min: 0, max: 2 })),
    }),
  })),
  splatLighting: tag("rendering", obj({
    enabled: BOOL,
    strength: leaf(number({ min: 0, max: 1 })),
    occlusion: leaf(number({ min: 0, max: 1 })),
  })),
  ...Object.fromEntries([
    "presentationMode", "sandbox", "lightweight", "editor", "forceLocalPreview", "autorotate",
    "disableInteraction", "hideUi", "hideMetadata", "showNotifications",
  ].map((key) => [key, BOOL])),
  autorotateSpeed: NUM,
  scale: VEC2,
  window: obj({ position: VEC2, size: obj({ width: NUM, height: NUM }) }),
  performance: leaf((value) => anyString(value) || oneOf(["high-performance", "low-power", "default"], "warning")(value)),
  units: alt({ number: NUM, string: TEXT }),
  gallery: ANY,
  editorToolbar: obj({ enabled: BOOL, position: VEC2, expanded: BOOL, visible: BOOL }),
  menuToolbar: obj({ enabled: BOOL, position: VEC2 }),
  clipping: CLIPPING,
  tour: tag("tour", obj({
    autostart: BOOL,
    autoplay: BOOL,
    loop: BOOL,
    stepDuration: leaf(number({ above: 0 })),
    transitionDuration: leaf(number({ min: 0 })),
  })),
});

const CERTAINTY_LEVEL = obj({ value: NUM, code: TEXT, symbol: STRING, color: COLOR, label: LANG, description: LANG }, {
  expect: [["value", "error"], ["code", "error"], ["color", "error"]],
});

const AIM3D_BLOCK = obj({
  version: TEXT,
  generatedAt: DATE,
  camera: tag("camera", obj({
    position: VEC3,
    target: VEC3,
    up: VEC3,
    fov: leaf(number({ above: 0, below: 180, level: "warning" })),
    zoom: leaf(number({ above: 0, level: "warning" })),
    distance: leaf(number({ min: 0, level: "warning" })),
    perspectiveMode: leaf(oneOf(["perspective", "orthographic"])),
    aspect: leaf(number({ above: 0, level: "warning" })),
    orientation: leaf(oneOf(["landscape", "portrait"])),
  })),
  viewer: tag("settings", VIEWER),
  integration: tag("settings", obj({
    type: TEXT,
    exportViewerUrl: URL_,
    api: obj({ thumbnailUploadEndpoint: STRING }),
  }, { open: true })),
  lights: tag("lights", arr(obj({
    type: leaf(oneOf(LIGHT_TYPES, "warning")),
    position: VEC3,
    target: VEC3,
    color: COLOR,
    groundColor: COLOR,
    intensity: leaf(number({ min: 0, level: "warning" })),
    distance: leaf(number({ min: 0, level: "warning" })),
    decay: leaf(number({ min: 0, level: "warning" })),
    angle: leaf(number({ above: 0, max: Math.PI / 2, level: "warning" })),
    penumbra: leaf(number({ min: 0, max: 1, level: "warning" })),
    visible: BOOL,
    name: TEXT,
    castShadow: BOOL,
  }))),
  certainty: tag("certainty", obj({
    label: LANG,
    min: NUM,
    max: NUM,
    unassessedColor: COLOR,
    visible: BOOL,
    opacity: leaf(number({ min: 0, max: 1 })),
    levels: arr(CERTAINTY_LEVEL, { minLength: 1 }),
  })),
  rakingLight: tag("raking-light", obj({
    enabled: BOOL,
    sweep: BOOL,
    direction: leaf(number({ min: 0, max: 360 })),
    height: leaf(number({ min: 1, max: 89 })),
  })),
  timeline: tag("timeline", obj({
    enabled: BOOL,
    showPanel: BOOL,
    year: NUM,
    startYear: NUM,
    endYear: NUM,
    label: LANG,
    description: LANG,
    transition: leaf(oneOf(TIMELINE_TRANSITIONS)),
    transitionDuration: leaf(number({ min: 0 })),
    playback: obj({
      autoplay: BOOL,
      loop: BOOL,
      yearsPerSecond: leaf(number({ above: 0 })),
      speed: leaf(number({ above: 0 })),
      pauseAtEvents: leaf(number({ min: 0 })),
    }),
    stages: arr(obj({
      year: NUM,
      type: leaf(oneOf(TIMELINE_STAGE_TYPES)),
      approximate: BOOL,
      yearLabel: LANG,
      label: LANG,
      description: LANG,
      source: LANG,
      nodes: NODE_NAMES,
    }, { expect: [["year", "error"], ["label", "info"]] })),
  })),
  variants: tag("variants", obj({
    enabled: BOOL,
    showPanel: BOOL,
    label: LANG,
    description: LANG,
    active: alt({ string: TEXT, array: arr(TEXT) }, { name: "an id, or one per group" }),
    groups: arr(obj({
      id: TEXT,
      label: LANG,
      description: LANG,
    }, { expect: [["id", "error"], ["label", "info"]] })),
    items: arr(obj({
      id: TEXT,
      label: LANG,
      description: LANG,
      source: LANG,
      certainty: NUM,
      group: TEXT,
      nodes: NODE_NAMES,
    }, { expect: [["id", "error"], ["label", "info"]] })),
  })),
  compare: tag("compare", obj({
    enabled: BOOL,
    mode: leaf(oneOf(COMPARE_MODES)),
    kind: leaf(oneOf(COMPARE_KINDS)),
    position: leaf(number({ min: 0, max: 1 })),
    left: obj({ variant: TEXT, year: NUM, shading: leaf(oneOf(SHADING_MODES)), lighting: leaf(oneOf(COMPARE_LIGHTINGS)) }),
    right: obj({ variant: TEXT, year: NUM, shading: leaf(oneOf(SHADING_MODES)), lighting: leaf(oneOf(COMPARE_LIGHTINGS)) }),
  })),
  photos: tag("photos", arr(obj({
    id: TEXT,
    src: FILE_URL,
    service: alt({ string: FILE_URL, object: ANY }),
    label: LANG,
    description: LANG,
    source: LANG,
    year: leaf(number({ integer: true, level: "warning" })),
    opacity: leaf(number({ min: 0, max: 1 })),
    view: obj({
      position: TRIPLE,
      target: TRIPLE,
      fov: leaf(number({ above: 0, below: 180 })),
      roll: NUM,
    }, { expect: [["position", "error"], ["target", "error"]] }),
  }, { expect: [["label", "info"], ["source", "info"]] }))),
  image: tag("image", obj({
    index: leaf(number({ min: 0, integer: true })),
    brightness: leaf(number({ min: -0.5, max: 0.5 })),
    contrast: leaf(number({ min: 0, max: 3 })),
    gamma: leaf(number({ min: 0.2, max: 3 })),
    saturation: leaf(number({ min: 0, max: 3 })),
    invert: BOOL,
    channel: leaf(oneOf(["rgb", "red", "green", "blue", "luminance"])),
    autoLevels: BOOL,
    equalize: BOOL,
    sharpen: leaf(number({ min: 0, max: 2 })),
    relief: leaf(number({ min: 0, max: 1 })),
    reliefAngle: leaf(number({ min: 0, max: 360 })),
    lightAzimuth: leaf(number({ min: 0, max: 360 })),
    lightElevation: leaf(number({ min: 1, max: 90 })),
    edges: leaf(number({ min: 0, max: 1 })),
    dstretch: BOOL,
    falseColor: leaf(oneOf(["none", "inferno", "viridis", "turbo"])),
    black: leaf(number({ min: 0, max: 1 })),
    white: leaf(number({ min: 0, max: 1 })),
    compare: BOOL,
    compareMode: leaf(oneOf(["loupe", "line"])),
    loupeZoom: leaf(number({ min: 1, max: 4 })),
    split: leaf(number({ min: 0, max: 1 })),
  })),
  volume: tag("volume", obj({
    seriesIndex: leaf(number({ min: 0, integer: true })),
    frame: leaf(number({ min: 0, integer: true })),
    mode: leaf(oneOf(["mip", "dvr", "iso"])),
    isoChannel: leaf(number({ min: 0, max: 3, integer: true })),
    iso: leaf(number({ min: 0, max: 1 })),
    density: leaf(number({ above: 0 })),
    brightness: leaf(number({ above: 0 })),
    sampling: leaf(number({ above: 0, max: 8 })),
    shade: BOOL,
    backdrop: BOOL,
    channels: arr(obj({
      on: BOOL,
      color: COLOR,
      auto: BOOL,
      low: leaf(number({ min: 0, max: 1 })),
      high: leaf(number({ min: 0, max: 1 })),
      window: STRING,
    })),
  })),
  audio: tag("audio", obj({
    frequencyScale: leaf(oneOf(["log", "linear"])),
    range: leaf(number({ min: 30, max: 120 })),
    heightScale: leaf(number({ above: 0 })),
    showTerrain: BOOL,
    showWaveform: BOOL,
    playback: obj({
      volume: leaf(number({ min: 0, max: 1 })),
      rate: leaf(number({ above: 0 })),
      preservePitch: BOOL,
      loop: BOOL,
      region: obj({ start: leaf(number({ min: 0 })), end: leaf(number({ min: 0 })) }),
      channelMode: leaf(oneOf(["stereo", "mono", "left", "right"])),
      filter: obj({ type: leaf(oneOf(["off", "lowpass", "highpass", "bandpass", "notch"])), frequency: leaf(number({ above: 0 })), q: leaf(number({ above: 0 })) }),
      compressor: BOOL,
      reverb: leaf(oneOf(["off", "room", "hall", "church"])),
      reverbMix: leaf(number({ min: 0, max: 1 })),
    }),
  })),
  data: tag("data", obj({
    src: FILE_URL,
    refresh: leaf(number({ min: 0 })),
    rows: arr(ANY),
    key: TEXT,
    color: alt({ string: TEXT, object: obj({ column: TEXT, ramp: alt({ string: leaf(oneOf(LIVE_DATA_RAMP_NAMES)), array: arr(COLOR, { minLength: 2 }) }), reverse: BOOL, min: NUM, max: NUM, categories: ANY }, { expect: [["column", "error"]] }) }),
    label: alt({ string: TEXT, object: obj({ column: TEXT, unit: STRING, name: BOOL }, { expect: [["column", "error"]] }) }),
    alert: alt({ string: TEXT, object: obj({ column: TEXT, above: NUM, below: NUM, equals: alt({ string: STRING, number: NUM }) }, { expect: [["column", "error"]] }) }),
    visible: alt({ string: TEXT, object: obj({ column: TEXT }, { expect: [["column", "error"]] }) }),
    strength: leaf(number({ min: 0, max: 1 })),
    transition: leaf(number({ min: 0 })),
    open: BOOL,
  })),
  sounds: tag("sounds", obj({
    autoplay: BOOL,
    volume: leaf(number({ min: 0, max: 1 })),
    sources: arr(obj({
      id: TEXT,
      type: leaf(oneOf(["ambient", "point", "spot"])),
      src: FILE_URL,
      label: TEXT,
      position: TRIPLE,
      lookAt: TRIPLE,
      angle: leaf(number({ above: 0, max: 360 })),
      distance: leaf(number({ above: 0 })),
      volume: leaf(number({ min: 0, max: 1 })),
      loop: BOOL,
      years: ANY,
      on: BOOL,
      acoustics: BOOL,
    }, { expect: [["src", "error"], ["label", "info"]] })),
    acoustics: obj({
      on: BOOL,
      position: TRIPLE,
      material: leaf(oneOf(["stone", "plaster", "brick", "wood", "glass", "fabric", "ground"])),
      floor: leaf(oneOf(["material", "pews", "people"])),
      amount: leaf(number({ min: 0, max: 2 })),
    }),
  })),
  location: tag("location", obj({
    latitude: leaf(number({ min: -90, max: 90 })),
    longitude: leaf(number({ min: -180, max: 180 })),
    north: leaf(number({ min: -360, max: 360, level: "warning" })),
    utcOffset: leaf(number({ min: -14, max: 14 })),
  }, { expect: [["latitude", "error"], ["longitude", "error"]] })),
  sun: tag("sun", obj({ enabled: BOOL, followTimeline: BOOL, animate: BOOL, date: leaf(sunDate), time: leaf(sunTime) })),
  weather: tag("weather", obj({
    type: leaf(oneOf(WEATHER_TYPES)),
    intensity: leaf(number({ min: 0, max: 1 })),
    wind: leaf(number({ min: 0, max: 1 })),
    windDirection: leaf(number({ min: -360, max: 360, level: "warning" })),
    mistHeight: leaf(number({ min: 0, max: 1 })),
    mistDensity: leaf(number({ min: 0, max: 1 })),
    mistSpread: leaf(number({ min: 0, max: 1 })),
    season: leaf(oneOf(WEATHER_SEASONS)),
    sky: BOOL,
    surfaces: BOOL,
  }, { expect: [["type", "error"]] })),
  surroundings: tag("surroundings", obj({
    generated: BOOL,
    kind: leaf(oneOf(SURROUNDINGS_KINDS)),
    period: leaf(oneOf(SURROUNDINGS_PERIODS)),
    year: leaf(number({ integer: true, level: "warning" })),
    season: leaf(oneOf(SURROUNDINGS_SEASONS)),
    seed: leaf(number({ min: 0, integer: true })),
    density: leaf(number({ min: 0, max: 1 })),
    style: leaf(oneOf(SURROUNDINGS_STYLES)),
    water: BOOL,
    terrain: leaf(oneOf(SURROUNDINGS_TERRAINS)),
    masonry: leaf(oneOf(SURROUNDINGS_MASONRY)),
    region: leaf(oneOf(SURROUNDINGS_REGIONS)),
    open: BOOL,
    pastTerrain: BOOL,
    life: BOOL,
    waterUrl: URL_,
    layoutUrl: URL_,
    mapOverlay: obj({ url: STRING, opacity: leaf(number({ min: 0, max: 1 })), attribution: STRING }),
    followTimeline: BOOL,
    growth: leaf(number({ min: 0, max: 1 })),
    latitude: leaf(number({ min: -85, max: 85 })),
    longitude: leaf(number({ min: -180, max: 180 })),
  }, { expect: [["kind", "error"]] })),
  sceneSuggest: tag("scene-suggest", obj({ open: BOOL, purpose: leaf(oneOf(["documentation", "presentation"])) })),
  materials: tag("materials", arr(obj({
    index: leaf(number({ min: 0, integer: true })),
    name: STRING,
    preset: alt({ string: leaf(oneOf(MATERIAL_PRESET_KEYS)), null: leaf(() => null) }),
    keepTexture: BOOL,
    params: obj({
      color: COLOR,
      emissive: COLOR,
      roughness: leaf(number({ min: 0, max: 1 })),
      metalness: leaf(number({ min: 0, max: 1 })),
      opacity: leaf(number({ min: 0, max: 1 })),
      transmission: leaf(number({ min: 0, max: 1 })),
      thickness: leaf(number({ min: 0 })),
      ior: leaf(number({ min: 0 })),
      clearcoat: leaf(number({ min: 0, max: 1 })),
      clearcoatRoughness: leaf(number({ min: 0, max: 1 })),
      sheen: leaf(number({ min: 0, max: 1 })),
      emissiveIntensity: leaf(number({ min: 0 })),
      doubleSided: BOOL,
    }),
  }))),
  // The measurements placed (editor/measurement.js), points in the model's
  // own coordinates; distance from 2 points, angle and area from 3.
  measurements: tag("measurements", arr(obj({
    mode: leaf(oneOf(["distance", "angle", "area"])),
    points: arr(TRIPLE, { minLength: 2 }),
  }, { expect: [["mode", "error"], ["points", "error"]] }))),
  thumbnails: tag("thumbnails", arr(alt({ string: FILE_URL, object: obj({ src: FILE_URL, label: LANG }, { expect: [["src", "error"]] }) }))),
  modelTransform: tag("transform", obj({
    position: VEC3,
    rotation: obj({ x: NUM, y: NUM, z: NUM, order: leaf(oneOf(ROTATION_ORDERS, "warning")) }),
    scale: VEC3,
    upAxis: leaf(oneOf(MODEL_UP_AXES)),
    wireframe: BOOL,
    shadingMode: leaf(oneOf(SHADING_MODES)),
    customShader: obj({ vertexShader: TEXT, fragmentShader: TEXT }),
  })),
  clipping: CLIPPING,
  // The metadata manifest: embedded, or its URL (manifest-metadata.js).
  metadata: tag("metadata", alt({ string: FILE_URL, object: () => METADATA_MANIFEST })),
});

// IIIF Presentation 3/4. Linking and descriptive properties every resource
// may have.
const DESCRIPTIVE = {
  label: LANG,
  summary: LANG,
  metadata: arr(obj({ label: LANG, value: LANG }, { expect: [["label", "error"], ["value", "error"]] })),
  requiredStatement: tag("rights", obj({ label: LANG, value: LANG }, { expect: [["label", "error"], ["value", "error"]] })),
  rights: tag("rights", leaf(rights)),
  provider: ANY,
  homepage: ANY,
  thumbnail: ANY,
  logo: ANY,
  seeAlso: ANY,
  service: ANY,
  services: ANY,
  partOf: ANY,
  rendering: ANY,
  start: ANY,
  navDate: DATE,
  navPlace: ANY,
  behavior: arr(TEXT),
  viewingDirection: leaf(oneOf(["left-to-right", "right-to-left", "top-to-bottom", "bottom-to-top"])),
  created: DATE,
  modified: DATE,
};

// A metadata manifest (type "AIM3DMetadata"), embedded in AIM3DViewer.metadata.
const METADATA_MANIFEST = obj({
  "@context": alt({ string: URL_, array: arr(alt({ string: URL_, object: ANY })) }),
  id: URL_,
  type: leaf(oneOf(["AIM3DMetadata"])),
  version: TEXT,
  synthetic: alt({ boolean: BOOL, object: obj({ note: LANG }) }),
  ...DESCRIPTIVE,
});

const QUANTITY = obj({ type: leaf(oneOf(["Quantity"], "warning")), quantityValue: NUM, unit: TEXT }, { expect: [["quantityValue", "error"]] });
const POINT = obj({ type: TEXT, x: NUM, y: NUM, z: NUM, id: URL_ });
const TRANSFORM = obj({ type: leaf(oneOf(TRANSFORM_TYPES)), x: NUM, y: NUM, z: NUM }, { expect: [["type", "error"]] });
const SELECTOR = obj({ type: TEXT, x: NUM, y: NUM, z: NUM, value: STRING }, { open: true });

// Bodies: a model, a light, a camera, a SpecificResource around one of them,
// a TextualBody of a comment, or a Choice / List of bodies.
const BODY = () => obj({
  id: FILE_URL,
  type: TEXT,
  format: leaf(mediaType),
  // An Image's size in pixels (a large one from its IIIF image service).
  width: leaf(number({ above: 0, level: "warning" })),
  height: leaf(number({ above: 0, level: "warning" })),
  language: alt({ string: TEXT, array: arr(TEXT) }),
  value: STRING,
  label: LANG,
  source: alt({ string: URL_, object: BODY }),
  selector: alt({ object: SELECTOR, array: arr(SELECTOR) }),
  transform: arr(TRANSFORM),
  items: arr(BODY),
  color: COLOR,
  intensity: alt({ number: leaf(number({ min: 0, level: "warning" })), object: QUANTITY }),
  angle: leaf(number({ above: 0, max: 90, level: "warning" })),
  fieldOfView: leaf(number({ above: 0, below: 180, level: "warning" })),
  // An OrthographicCamera's view height (IIIF Presentation 4).
  viewHeight: leaf(number({ above: 0, level: "warning" })),
  near: leaf(number({ min: 0, level: "warning" })),
  far: leaf(number({ above: 0, level: "warning" })),
  lookAt: alt({ string: URL_, object: POINT }),
  // Audio emitters (AmbientAudio, PointAudio, SpotAudio): how loud, and how
  // the file fits the scene's time (loop, trim, scale).
  volume: alt({ number: leaf(number({ min: 0, level: "warning" })), object: QUANTITY }),
  timeMode: leaf(oneOf(["trim", "scale", "loop"])),
  purpose: TEXT,
  ...DESCRIPTIVE,
});

const TARGET = obj({
  id: URL_,
  type: TEXT,
  source: alt({ string: URL_, object: obj({ id: URL_, type: TEXT }) }),
  selector: alt({ object: SELECTOR, array: arr(SELECTOR) }),
});

// annotation.AIM3DViewer: where an annotation sits on the model.
const ANNOTATION_AIM3D = obj({
  certainty: tag("certainty", obj({ value: NUM, code: TEXT, scope: leaf(oneOf(CERTAINTY_SCOPES)), targetId: STRING })),
  faceIndex: leaf(number({ min: 0, integer: true })),
  faceNumbers: arr(leaf(number({ min: 0, integer: true }))),
  groupId: STRING,
  key: alt({ string: STRING, number: NUM }),
  object: STRING,
  point: TRIPLE,
  targetId: STRING,
  view: obj({ position: TRIPLE, target: TRIPLE, fov: leaf(number({ above: 0, below: 180 })) }),
  // Its narration and the narration's captions (editor/narration.js).
  audio: tag("sounds", alt({ string: FILE_URL, object: obj({ src: FILE_URL, captions: FILE_URL }, { expect: [["src", "error"]] }) })),
});

const MOTIVATION = leaf((value) => anyString(value) || oneOf(MOTIVATIONS, "info")(value));

const annotation = (feature) => obj({
  id: URL_,
  type: leaf(oneOf(["Annotation"])),
  motivation: alt({ string: MOTIVATION, array: arr(MOTIVATION) }),
  body: alt({ string: URL_, object: BODY, array: arr(BODY) }),
  bodyValue: STRING,
  target: alt({ string: URL_, object: TARGET, array: arr(TARGET) }),
  scope: ANY,
  stylesheet: ANY,
  timeMode: ANY,
  AIM3DViewer: ANNOTATION_AIM3D,
  ...DESCRIPTIVE,
}, {
  feature,
  expect: [["id", "warning"], ["type", "warning"], ["target", "error"], ["motivation", "info"]],
});

// Painting annotations are the model, its lights and cameras; the others
// are the annotations of the "annotations" feature.
const PAINTING = annotation((value) => bodyFeature(asArray(value?.body)[0]));
const COMMENT = annotation("annotations");

const page = (item) => obj({
  id: URL_,
  type: leaf(oneOf(["AnnotationPage"])),
  items: arr(item),
  ...DESCRIPTIVE,
}, { expect: [["id", "warning"], ["type", "warning"]] });

const SCENE = obj({
  id: URL_,
  type: leaf(oneOf(["Scene", "Canvas"])),
  backgroundColor: tag("rendering", COLOR),
  spatialScale: QUANTITY,
  height: leaf(number({ above: 0 })),
  width: leaf(number({ above: 0 })),
  duration: leaf(number({ above: 0 })),
  items: arr(page(PAINTING)),
  annotations: arr(page(COMMENT)),
  placeholderContainer: ANY,
  accompanyingContainer: ANY,
  ...DESCRIPTIVE,
}, { expect: [["id", "warning"], ["type", "warning"], ["items", "warning"]] });

const MANIFEST = obj({
  "@context": alt({ string: URL_, array: arr(alt({ string: URL_, object: ANY })) }),
  id: URL_,
  type: leaf(oneOf(["Manifest"])),
  items: arr(SCENE),
  structures: ANY,
  annotations: arr(page(COMMENT)),
  AIM3DViewer: AIM3D_BLOCK,
  ...Object.fromEntries(Object.entries(DESCRIPTIVE).map(([key, spec]) => [key, spec.feature ? spec : tag("metadata", spec)])),
}, {
  feature: "manifest",
  expect: [["id", "warning"], ["type", "warning"], ["label", "warning"], ["items", "info"], ["summary", "info"], ["rights", "info"]],
});

// ---- the walk ----------------------------------------------------------------

function kindOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function shown(value) {
  if (typeof value === "string") return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}…` : value;
  if (Array.isArray(value)) return `[${value.length}]`;
  if (isObject(value)) return `{${Object.keys(value).length}}`;
  return value;
}

class Collector {
  constructor() {
    this.entries = new Map();
  }

  entry(path, value, feature, known = true) {
    let entry = this.entries.get(path);
    if (!entry) {
      entry = { path, value: shown(value), level: "ok", feature, known, issues: [] };
      this.entries.set(path, entry);
    }
    return entry;
  }

  issue(path, level, message, value, feature) {
    const entry = this.entry(path, value, feature);
    if (entry.issues.some((issue) => issue.message === message)) return;
    entry.issues.push({ level, message });
    if (LEVELS.indexOf(level) > LEVELS.indexOf(entry.level)) entry.level = level;
  }
}

function walk(value, spec, path, feature, out) {
  if (typeof spec === "function") spec = spec();
  if (spec.feature) feature = typeof spec.feature === "function" ? spec.feature(value) : spec.feature;

  switch (spec.kind) {
    case "any":
      out.entry(path, value, feature);
      return;
    case "leaf": {
      out.entry(path, value, feature);
      const problem = spec.check(value);
      if (problem) out.issue(path, problem[0], problem[1], value, feature);
      return;
    }
    case "alt": {
      const next = spec.byType[kindOf(value)];
      if (!next) {
        const expected = spec.name || Object.keys(spec.byType).join(" or ");
        out.issue(path, "error", `must be ${expected}`, value, feature);
        return;
      }
      walk(value, next, path, feature, out);
      return;
    }
    case "array": {
      if (!Array.isArray(value)) {
        out.issue(path, "error", "must be an array", value, feature);
        return;
      }
      if (value.length === 0) out.entry(path, value, feature);
      if (spec.minLength !== undefined && value.length < spec.minLength) {
        out.issue(path, "error", `must contain at least ${spec.minLength} item${spec.minLength === 1 ? "" : "s"}`, value, feature);
      }
      if (spec.exactLength !== undefined && value.length !== spec.exactLength) {
        out.issue(path, "error", `must contain exactly ${spec.exactLength} items`, value, feature);
      }
      value.forEach((item, index) => walk(item, spec.items, `${path}[${index}]`, feature, out));
      return;
    }
    case "map": {
      if (!isObject(value)) {
        out.issue(path, "error", "must be an object", value, feature);
        return;
      }
      if (Object.keys(value).length === 0) out.issue(path, "warning", "is empty", value, feature);
      Object.entries(value).forEach(([key, item]) => {
        const problem = spec.key?.(key);
        if (problem) out.issue(`${path}.${key}`, problem[0], problem[1], item, feature);
        walk(item, spec.value, `${path}.${key}`, feature, out);
      });
      return;
    }
    case "object": {
      if (!isObject(value)) {
        out.issue(path, "error", "must be an object", value, feature);
        return;
      }
      if (Object.keys(value).length === 0) out.entry(path, value, feature);
      (spec.expect || []).forEach(([key, level]) => {
        if (value[key] === undefined) {
          out.issue(`${path}.${key}`, level, level === "info" ? "is not set (recommended)" : "is missing", undefined, feature);
        }
      });
      Object.entries(value).forEach(([key, item]) => {
        const childPath = `${path}.${key}`;
        const child = spec.props[key];
        if (child) {
          walk(item, child, childPath, feature, out);
        } else if (spec.open) {
          out.entry(childPath, item, feature);
        } else {
          out.entry(childPath, item, feature, false);
          out.issue(childPath, "info", "is not a known attribute - the viewer ignores it", item, feature);
        }
      });
      return;
    }
    default:
      throw new Error(`Unknown spec kind: ${spec.kind}`);
  }
}

// ---- checks across attributes --------------------------------------------------

function crossChecks(manifest, out) {
  const aim = block(manifest);

  // IIIF resources need their own ids; the viewer looks scenes up by id.
  const ids = new Map();
  const remember = (resource, path) => {
    if (!isObject(resource) || typeof resource.id !== "string") return;
    if (ids.has(resource.id)) {
      out.issue(`${path}.id`, "warning", `is the same id as ${ids.get(resource.id)}`, resource.id);
    } else {
      ids.set(resource.id, path);
    }
  };
  const sceneIds = new Set();
  remember(manifest, "$");
  asArray(manifest.items).forEach((scene, sceneIndex) => {
    const scenePath = `$.items[${sceneIndex}]`;
    remember(scene, scenePath);
    if (typeof scene?.id === "string") sceneIds.add(scene.id);
    ["items", "annotations"].forEach((pages) => {
      asArray(scene?.[pages]).forEach((annotationPage, pageIndex) => {
        const pagePath = `${scenePath}.${pages}[${pageIndex}]`;
        remember(annotationPage, pagePath);
        asArray(annotationPage?.items).forEach((item, index) => remember(item, `${pagePath}.items[${index}]`));
      });
    });
  });

  // Annotation targets must be one of the manifest's scenes.
  if (sceneIds.size) {
    asArray(manifest.items).forEach((scene, sceneIndex) => {
      ["items", "annotations"].forEach((pages) => {
        asArray(scene?.[pages]).forEach((annotationPage, pageIndex) => {
          asArray(annotationPage?.items).forEach((item, index) => {
            asArray(item?.target).forEach((target, targetIndex) => {
              const source = typeof target === "string" ? target : typeof target?.source === "string" ? target.source : target?.source?.id ?? target?.id;
              if (typeof source !== "string") return;
              const scene = source.split("#")[0];
              if (sceneIds.has(scene)) return;
              const targets = Array.isArray(item.target) ? `.target[${targetIndex}]` : ".target";
              out.issue(
                `$.items[${sceneIndex}].${pages}[${pageIndex}].items[${index}]${targets}`,
                "warning",
                `points at "${shown(scene)}", which is not a scene of this manifest`,
                target,
              );
            });
          });
        });
      });
    });
  }

  // The comparison view shows variants by id.
  const variantIds = new Set(asArray(aim.variants?.items).map((item) => item?.id).filter((id) => typeof id === "string"));
  ["left", "right"].forEach((side) => {
    const variant = aim.compare?.[side]?.variant;
    if (typeof variant === "string" && !variantIds.has(variant)) {
      out.issue(`$.AIM3DViewer.compare.${side}.variant`, "warning", "is not the id of one of AIM3DViewer.variants.items", variant, "compare");
    }
  });

  // Vectors that make the view or the model degenerate.
  const zero = (vector) => {
    const values = Array.isArray(vector) ? vector.slice(0, 3) : isObject(vector) ? [vector.x, vector.y, vector.z] : null;
    return values && values.every(isFiniteNumber) && values.every((v) => v === 0);
  };
  if (zero(aim.camera?.up)) out.issue("$.AIM3DViewer.camera.up", "warning", "is a zero vector - the camera has no up direction", aim.camera.up, "camera");
  const scale = aim.modelTransform?.scale;
  const scales = Array.isArray(scale) ? scale : isObject(scale) ? [scale.x, scale.y, scale.z] : [];
  if (scales.some((v) => v === 0)) {
    out.issue("$.AIM3DViewer.modelTransform.scale", "warning", "has a zero component - the model becomes flat or invisible", scale, "transform");
  }
  const { startYear, endYear } = aim.timeline || {};
  asArray(aim.timeline?.stages).forEach((stage, index) => {
    if (!isFiniteNumber(stage?.year)) return;
    if ((isFiniteNumber(startYear) && stage.year < startYear) || (isFiniteNumber(endYear) && stage.year > endYear)) {
      out.issue(`$.AIM3DViewer.timeline.stages[${index}].year`, "warning", "lies outside startYear..endYear", stage.year, "timeline");
    }
  });
}

// ---- the result ----------------------------------------------------------------

// The feature an attribute path belongs to, for validator errors at paths
// the walk did not reach (e.g. a missing value).
const LAST_SEGMENT = /(\.[^.[\]]+|\[\d+\])$/;

function featureOfPath(path, out) {
  let prefix = path;
  while (true) {
    const entry = out.entries.get(prefix);
    if (entry) return entry.feature;
    if (!LAST_SEGMENT.test(prefix)) return "manifest";
    prefix = prefix.replace(LAST_SEGMENT, "");
  }
}

function inspectAIM3DManifest(manifest) {
  const out = new Collector();
  if (!isObject(manifest)) {
    out.issue("$", "error", "must be an object", manifest, "manifest");
  } else {
    // As the viewer reads it: older exports keep numbers as strings.
    const normalized = normalizeAIM3DManifest(structuredClone(manifest));
    walk(normalized, MANIFEST, "$", "manifest", out);
    crossChecks(normalized, out);
    // The validator decides what the viewer rejects; an attribute the walk
    // already marked as an error keeps that message.
    validateAIM3DManifest(normalized).errors.forEach(({ path, message }) => {
      if (out.entries.get(path)?.level === "error") return;
      out.issue(path, "error", message, undefined, featureOfPath(path, out));
    });
  }

  const attributes = [...out.entries.values()];
  const count = (level) => attributes.reduce((sum, entry) => sum + entry.issues.filter((issue) => issue.level === level).length, 0);
  const summary = {
    errors: count("error"),
    warnings: count("warning"),
    infos: count("info"),
    attributes: attributes.length,
    unknown: attributes.filter((entry) => !entry.known).length,
  };

  const features = MANIFEST_FEATURES.map((feature) => {
    const own = attributes.filter((entry) => entry.feature === feature.id);
    const issues = own.flatMap((entry) => entry.issues);
    const errors = issues.filter((issue) => issue.level === "error").length;
    const warnings = issues.filter((issue) => issue.level === "warning").length;
    const featureCount = isObject(manifest) ? feature.count(manifest) : 0;
    return {
      id: feature.id,
      icon: feature.id,
      label: feature.label,
      present: featureCount > 0,
      count: featureCount,
      status: errors ? "error" : warnings ? "warning" : "ok",
      errors,
      warnings,
    };
  });

  return {
    schema: INSPECTION_SCHEMA,
    status: summary.errors ? "error" : summary.warnings ? "warning" : "ok",
    summary,
    features,
    attributes,
    // Made for a newer viewer: the up arrow in the lists (ui/manifest-update.js).
    version: manifestVersionStatus(manifest),
  };
}

// The model files a manifest paints (body ids), resolved against its URL.
function manifestModelUrls(manifest, base = undefined) {
  if (!isObject(manifest)) return [];
  return paintedBodies(manifest)
    .filter((body) => bodyFeature(body) === "model" && typeof body.id === "string")
    .map((body) => {
      try {
        return base ? new URL(body.id, base).href : body.id;
      } catch {
        return body.id;
      }
    });
}

// What the manifest lists show: the features that are set, in icon order,
// with their status (the structure itself only when something is wrong).
function manifestFeatureIcons(inspection) {
  return inspection.features
    .filter((feature) => feature.present && (feature.id !== "manifest" || feature.status !== "ok"))
    .map(({ id, icon, label, count, status }) => ({ id, icon, label, count, status }));
}

// Icons of what a manifest contains (manifest-inspection.js features) and of
// the check of its model file (the worker's validation.json), for the model
// lists and the validation report (validation-report.js). Each icon is a
// meta-icon (meta-icons.js) whose mask is set here, coloured by its status:
// data-status="warning" / "error" (models-panel.css).

const SHAPES = {
  model: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M12 12 20 7.5M12 12 4 7.5M12 12v9"/>',
  metadata: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
  rights: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.6a3.5 3.5 0 1 0 0 4.8"/>',
  annotations: '<path d="M5 4h14v11H10l-5 4z"/><path d="M9 8.5h6M9 11.5h4"/>',
  camera: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  lights: '<path d="M9.5 17.5h5M10.5 20.5h3M12 3a6 6 0 0 0-3.5 10.9V15.5h7v-1.6A6 6 0 0 0 12 3z"/>',
  "raking-light": '<path d="M3 19h18M4.5 14.5l15-8M4.5 10l8-4.5"/>',
  clipping: '<rect x="5" y="4" width="14" height="16" rx="1.5"/><path d="M2.5 12h19"/>',
  timeline: '<path d="M3 12h18M7 8.5v7M12 6v12M17 8.5v7"/>',
  variants: '<rect x="3.5" y="3.5" width="11" height="11" rx="1.5"/><rect x="9.5" y="9.5" width="11" height="11" rx="1.5"/>',
  compare: '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M12 2.5v19"/>',
  photos: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.4"/>',
  image: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="m3.5 16.5 5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="9" r="1.6"/>',
  audio: '<path d="M4 11v2M7.5 8v8M11 4.5v15M14.5 7.5v9M18 10v4"/>',
  sounds: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  data: '<rect x="3.5" y="4" width="17" height="9" rx="1.5"/><path d="M3.5 8.5h17M9.5 4v9"/><path d="M3 18h4l2-3 3 5 2-3.5 1.5 1.5H21"/>',
  location: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  weather: '<path d="M7 15.5a4 4 0 0 1-.4-7.98A5.5 5.5 0 0 1 17.2 8.1 3.75 3.75 0 0 1 17 15.5z"/><path d="M8 18.5l-1 2.5M12 18.5l-1 2.5M16 18.5l-1 2.5"/>',
  materials: '<circle cx="12" cy="12" r="8.5"/><path d="M5.5 9.5c3 1.5 10 1.5 13 0M5.5 14.5c3-1.5 10-1.5 13 0"/>',
  measurements: '<path d="M3.5 16.5 16.5 3.5l4 4-13 13z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  certainty: '<path d="M12 3 19 6v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  thumbnails: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  transform: '<path d="M12 3v18M3 12h18M9.5 5.5 12 3l2.5 2.5M9.5 18.5 12 21l2.5-2.5M5.5 9.5 3 12l2.5 2.5M18.5 9.5 21 12l-2.5 2.5"/>',
  rendering: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M12 8h7.5M12 12h8.5M12 16h7.5"/>',
  tour: '<path d="M6 21V4h11l-2.5 4 2.5 4H6"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  manifest: '<path d="M9 4H8a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-1"/>',
  "model-check": '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>',
};

const mask = (shape) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${shape}</svg>`,
)}")`;

// The same shapes as inline SVG in the current colour (the report's rows).
function featureIconSvg(icon) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SHAPES[icon] || SHAPES.manifest}</svg>`;
}

const featureLabel = (feature) => t(`validationReport.features.${feature.id}`, feature.label);

const statusLabel = (status) => ({
  ok: t("validationReport.pass", "Pass"),
  warning: t("validationReport.review", "Needs review"),
  error: t("validationReport.fail", "Fail"),
  missing: t("validationReport.notSet", "Not set"),
  unchecked: t("validationReport.notChecked", "Not checked"),
}[status] || status);

// One icon, its tooltip "<label> (<count>): <status>".
function statusIconPart(icon, label, status = "ok", count = 0) {
  const tooltip = `${label}${count > 1 ? ` (${count})` : ""}: ${statusLabel(status)}`;
  const part = metaPart(icon, tooltip, count > 1 ? String(count) : "");
  const glyph = part.querySelector(".meta-icon");
  glyph.style.setProperty("--meta-icon", mask(SHAPES[icon] || SHAPES.manifest));
  part.title = tooltip;
  if (count > 1) part.setAttribute("aria-label", tooltip);
  part.dataset.status = status;
  part.classList.add("feature-icon");
  return part;
}

// The model check of the worker (validation.json, or its summary in
// GET /api/jobs): one icon with the counts in its tooltip.
function modelCheckPart(validation) {
  if (!validation?.status) return null;
  const counts = [];
  if (validation.errors) counts.push(t("validationReport.errorsCount", { count: validation.errors }, "{count} error(s)"));
  if (validation.warnings) counts.push(t("validationReport.warningsCount", { count: validation.warnings }, "{count} warning(s)"));
  const label = t("validationReport.modelCheck", "Model file check (glTF-Validator)");
  const part = statusIconPart("model-check", counts.length ? `${label} - ${counts.join(", ")}` : label, validation.status);
  part.classList.add("model-check-icon");
  return part;
}

// The caption of a manifest in a list: what it contains, then the model check.
function featureIconsCaption(inspection, modelValidation = null) {
  const parts = manifestFeatureIcons(inspection)
    .map((feature) => statusIconPart(feature.icon, featureLabel(feature), feature.status, feature.count));
  const caption = metaCaption([...parts, modelCheckPart(modelValidation)]);
  caption.classList.add("feature-icons");
  return caption;
}

export { AIM3D_MANIFEST_VERSION as A, manifestVersionStatus as B, certaintyText as C, normalizeCertaintyScale as D, normalizeCertaintyAssessment as E, certaintyLevelForValue as F, GALLERY_IMAGE_EXT as G, dataTableToCsv as H, normalizeDataKey as I, dataNumber as J, dataColumnKind as K, LIVE_DATA_RAMP_NAMES as L, normalizeLiveData as M, dataColorScale as N, dataAlert as O, dataTruthy as P, tableFromObjects as Q, parseDataTable as R, guessKeyColumn as S, diffDataRows as T, LIVE_DATA_REFRESH as U, isAIM3DManifest as V, ManifestVersionError as W, VIEWER_I18N as X, resolveManifestMetadata as Y, metaPart as a, modelCheckPart as b, createTurnstile as c, createPasswordField as d, exampleAssetUrl as e, fillModelThumbnail as f, syntheticNote as g, metadataRows as h, isSynthetic as i, featureIconSvg as j, statusLabel as k, inspectAIM3DManifest as l, metaCaption as m, featureLabel as n, featureIconsCaption as o, manifestFeatureIcons as p, manifestModelUrls as q, turnstileProtects as r, setLanguageSource as s, t, GENERIC_GALLERY_IMAGE_COUNT as u, getGenericGalleryImageUrl as v, isGenericGalleryImageUrl as w, normalizeAIM3DManifest as x, validateAIM3DManifest as y, formatAIM3DManifestValidationErrors as z };
//# sourceMappingURL=feature-icons-BEZM6LPh.js.map
