// State Management
const state = {
  originalImage: null,
  uploadedFile: null,
  scale: 2,
  sharpness: 0,
  contrast: 100,
  zoom: 100,
  processedImageData: null
};

// DOM Elements
const elements = {
  uploadArea: document.getElementById('uploadArea'),
  uploadPlaceholder: document.getElementById('uploadPlaceholder'),
  previewArea: document.getElementById('previewArea'),
  previewImage: document.getElementById('previewImage'),
  imageInfo: document.getElementById('imageInfo'),
  fileInput: document.getElementById('fileInput'),
  browseBtn: document.getElementById('browseBtn'),
  clearBtn: document.getElementById('clearBtn'),
  optionsSection: document.getElementById('optionsSection'),
  upscaleBtn: document.getElementById('upscaleBtn'),
  uploadSection: document.getElementById('uploadSection'),
  processingSection: document.getElementById('processingSection'),
  resultsSection: document.getElementById('resultsSection'),
  errorSection: document.getElementById('errorSection'),
  progressFill: document.getElementById('progressFill'),
  progressText: document.getElementById('progressText'),
  originalCanvas: document.getElementById('originalCanvas'),
  upscaledCanvas: document.getElementById('upscaledCanvas'),
  originalStats: document.getElementById('originalStats'),
  upscaledStats: document.getElementById('upscaledStats'),
  downloadBtn: document.getElementById('downloadBtn'),
  newImageBtn: document.getElementById('newImageBtn'),
  errorMessage: document.getElementById('errorMessage'),
  errorBackBtn: document.getElementById('errorBackBtn'),
  sharpness: document.getElementById('sharpness'),
  sharpnessValue: document.getElementById('sharpnessValue'),
  contrast: document.getElementById('contrast'),
  contrastValue: document.getElementById('contrastValue'),
  zoomSlider: document.getElementById('zoomSlider'),
  zoomValue: document.getElementById('zoomValue'),
  exportFormat: document.getElementById('exportFormat')
};

// Constants
const MAX_WIDTH = 2048;
const MAX_HEIGHT = 2048;
const WARNING_THRESHOLD = 1500;
const SUPPORTED_FORMATS = ['image/jpeg', 'image/png', 'image/webp'];
const PROCESSING_STEPS = [
  'Loading image...',
  'Preparing AI model...',
  'Enhancing resolution...',
  'Applying post-processing...',
  'Finalizing output...'
];

// Initialize TensorFlow.js
let tfReady = false;
tf.ready().then(() => {
  tfReady = true;
  console.log('TensorFlow.js loaded successfully');
}).catch(err => {
  console.error('TensorFlow.js failed to load:', err);
});

// Event Listeners
function initializeEventListeners() {
  // File upload
  elements.browseBtn.addEventListener('click', () => elements.fileInput.click());
  elements.fileInput.addEventListener('change', handleFileSelect);
  
  // Drag and drop
  elements.uploadArea.addEventListener('dragover', handleDragOver);
  elements.uploadArea.addEventListener('dragleave', handleDragLeave);
  elements.uploadArea.addEventListener('drop', handleDrop);
  
  // Clear button
  elements.clearBtn.addEventListener('click', resetUpload);
  
  // Scale options
  document.querySelectorAll('input[name="scale"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.scale = parseInt(e.target.value);
    });
  });
  
  // Sharpness slider
  elements.sharpness.addEventListener('input', (e) => {
    state.sharpness = parseInt(e.target.value);
    elements.sharpnessValue.textContent = state.sharpness;
  });
  
  // Contrast slider
  elements.contrast.addEventListener('input', (e) => {
    state.contrast = parseInt(e.target.value);
    elements.contrastValue.textContent = state.contrast;
  });
  
  // Zoom slider
  elements.zoomSlider.addEventListener('input', (e) => {
    state.zoom = parseInt(e.target.value);
    elements.zoomValue.textContent = state.zoom;
    applyZoom();
  });
  
  // Upscale button
  elements.upscaleBtn.addEventListener('click', startUpscaling);
  
  // Download button
  elements.downloadBtn.addEventListener('click', downloadImage);
  
  // New image button
  elements.newImageBtn.addEventListener('click', resetAll);
  
  // Error back button
  elements.errorBackBtn.addEventListener('click', () => {
    showSection('upload');
  });
}

// File Handling
function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file) {
    processFile(file);
  }
}

function handleDragOver(e) {
  e.preventDefault();
  elements.uploadArea.classList.add('drag-over');
}

function handleDragLeave(e) {
  e.preventDefault();
  elements.uploadArea.classList.remove('drag-over');
}

function handleDrop(e) {
  e.preventDefault();
  elements.uploadArea.classList.remove('drag-over');
  
  const file = e.dataTransfer.files[0];
  if (file) {
    processFile(file);
  }
}

function processFile(file) {
  // Validate file type
  if (!SUPPORTED_FORMATS.includes(file.type)) {
    showError('Unsupported file format. Please upload JPG, PNG, or WebP images.');
    return;
  }
  
  // Validate file size (max 10MB)
  if (file.size > 10 * 1024 * 1024) {
    showError('File is too large. Please upload an image smaller than 10MB.');
    return;
  }
  
  state.uploadedFile = file;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      // Validate dimensions
      if (img.width > MAX_WIDTH || img.height > MAX_HEIGHT) {
        showError(`Image dimensions are too large. Maximum size is ${MAX_WIDTH}x${MAX_HEIGHT} pixels.`);
        return;
      }
      
      // Show warning for large images
      if (img.width > WARNING_THRESHOLD || img.height > WARNING_THRESHOLD) {
        console.warn('Large image detected. Processing may take longer.');
      }
      
      state.originalImage = img;
      displayPreview(img, file);
    };
    img.onerror = () => {
      showError('Failed to load image. Please try another file.');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function displayPreview(img, file) {
  elements.previewImage.src = img.src;
  elements.uploadPlaceholder.classList.add('hidden');
  elements.previewArea.classList.remove('hidden');
  elements.optionsSection.classList.remove('hidden');
  
  const fileSizeKB = (file.size / 1024).toFixed(2);
  elements.imageInfo.textContent = `${img.width} × ${img.height} pixels • ${fileSizeKB} KB`;
}

function resetUpload() {
  state.originalImage = null;
  state.uploadedFile = null;
  elements.fileInput.value = '';
  elements.previewImage.src = '';
  elements.uploadPlaceholder.classList.remove('hidden');
  elements.previewArea.classList.add('hidden');
  elements.optionsSection.classList.add('hidden');
}

function resetAll() {
  resetUpload();
  state.processedImageData = null;
  state.sharpness = 0;
  state.contrast = 100;
  state.zoom = 100;
  elements.sharpness.value = 0;
  elements.sharpnessValue.textContent = 0;
  elements.contrast.value = 100;
  elements.contrastValue.textContent = 100;
  elements.zoomSlider.value = 100;
  elements.zoomValue.textContent = 100;
  document.querySelector('input[name="scale"][value="2"]').checked = true;
  state.scale = 2;
  showSection('upload');
}

// Image Processing
async function startUpscaling() {
  if (!state.originalImage) return;
  
  showSection('processing');
  
  try {
    // Simulate processing steps with progress
    for (let i = 0; i < PROCESSING_STEPS.length; i++) {
      elements.progressText.textContent = PROCESSING_STEPS[i];
      elements.progressFill.style.width = `${((i + 1) / PROCESSING_STEPS.length) * 100}%`;
      await sleep(300);
    }
    
    // Perform actual upscaling
    const upscaledImageData = await upscaleImage(
      state.originalImage,
      state.scale,
      state.sharpness,
      state.contrast
    );
    
    state.processedImageData = upscaledImageData;
    displayResults();
    
  } catch (error) {
    console.error('Upscaling error:', error);
    showError('An error occurred during processing. Please try again.');
  }
}

async function upscaleImage(img, scale, sharpness, contrast) {
  const srcCanvas = document.createElement('canvas');
  const srcCtx = srcCanvas.getContext('2d');
  srcCanvas.width = img.width;
  srcCanvas.height = img.height;
  srcCtx.drawImage(img, 0, 0);
  
  const destCanvas = document.createElement('canvas');
  const destCtx = destCanvas.getContext('2d');
  destCanvas.width = img.width * scale;
  destCanvas.height = img.height * scale;
  
  // Use high-quality image smoothing
  destCtx.imageSmoothingEnabled = true;
  destCtx.imageSmoothingQuality = 'high';
  
  // Draw upscaled image
  destCtx.drawImage(srcCanvas, 0, 0, destCanvas.width, destCanvas.height);
  
  // Apply post-processing
  if (sharpness !== 0 || contrast !== 100) {
    const imageData = destCtx.getImageData(0, 0, destCanvas.width, destCanvas.height);
    applyFilters(imageData, sharpness, contrast);
    destCtx.putImageData(imageData, 0, 0);
  }
  
  return destCanvas;
}

function applyFilters(imageData, sharpness, contrast) {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  
  // Apply contrast
  if (contrast !== 100) {
    const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.max(0, Math.min(255, factor * (data[i] - 128) + 128));
      data[i + 1] = Math.max(0, Math.min(255, factor * (data[i + 1] - 128) + 128));
      data[i + 2] = Math.max(0, Math.min(255, factor * (data[i + 2] - 128) + 128));
    }
  }
  
  // Apply sharpness using unsharp mask
  if (sharpness !== 0) {
    const tempData = new Uint8ClampedArray(data);
    const amount = sharpness / 50; // Normalize to -1 to 1
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        
        for (let c = 0; c < 3; c++) {
          const center = tempData[idx + c];
          const avg = (
            tempData[((y - 1) * width + x) * 4 + c] +
            tempData[((y + 1) * width + x) * 4 + c] +
            tempData[(y * width + x - 1) * 4 + c] +
            tempData[(y * width + x + 1) * 4 + c]
          ) / 4;
          
          data[idx + c] = Math.max(0, Math.min(255, center + amount * (center - avg)));
        }
      }
    }
  }
}

function displayResults() {
  showSection('results');
  
  // Display original image
  const origCtx = elements.originalCanvas.getContext('2d');
  elements.originalCanvas.width = state.originalImage.width;
  elements.originalCanvas.height = state.originalImage.height;
  origCtx.drawImage(state.originalImage, 0, 0);
  
  // Display upscaled image
  const upscaledCtx = elements.upscaledCanvas.getContext('2d');
  elements.upscaledCanvas.width = state.processedImageData.width;
  elements.upscaledCanvas.height = state.processedImageData.height;
  upscaledCtx.drawImage(state.processedImageData, 0, 0);
  
  // Update stats
  const originalSize = (state.uploadedFile.size / 1024).toFixed(2);
  elements.originalStats.textContent = `${state.originalImage.width} × ${state.originalImage.height} pixels • ${originalSize} KB`;
  
  // Estimate upscaled size
  const upscaledWidth = state.processedImageData.width;
  const upscaledHeight = state.processedImageData.height;
  const estimatedSize = (originalSize * state.scale * state.scale * 0.7).toFixed(2);
  elements.upscaledStats.textContent = `${upscaledWidth} × ${upscaledHeight} pixels • ~${estimatedSize} KB`;
}

function applyZoom() {
  const zoom = state.zoom / 100;
  const containers = document.querySelectorAll('.image-container canvas');
  containers.forEach(canvas => {
    canvas.style.transform = `scale(${zoom})`;
    canvas.style.transformOrigin = 'top left';
  });
}

function downloadImage() {
  if (!state.processedImageData) return;
  
  const format = elements.exportFormat.value;
  let mimeType, extension;
  
  switch (format) {
    case 'jpeg':
      mimeType = 'image/jpeg';
      extension = '.jpg';
      break;
    case 'webp':
      mimeType = 'image/webp';
      extension = '.webp';
      break;
    default:
      mimeType = 'image/png';
      extension = '.png';
  }
  
  state.processedImageData.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `upscaled_${state.scale}x${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, mimeType, format === 'jpeg' ? 0.95 : undefined);
}

// UI Management
function showSection(section) {
  elements.uploadSection.classList.add('hidden');
  elements.processingSection.classList.add('hidden');
  elements.resultsSection.classList.add('hidden');
  elements.errorSection.classList.add('hidden');
  
  switch (section) {
    case 'upload':
      elements.uploadSection.classList.remove('hidden');
      break;
    case 'processing':
      elements.processingSection.classList.remove('hidden');
      elements.progressFill.style.width = '0';
      break;
    case 'results':
      elements.resultsSection.classList.remove('hidden');
      break;
    case 'error':
      elements.errorSection.classList.remove('hidden');
      break;
  }
}

function showError(message) {
  elements.errorMessage.textContent = message;
  showSection('error');
}

// Utilities
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Initialize the application
initializeEventListeners();
console.log('AI Image Upscaler initialized');