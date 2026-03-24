/**
 * Universal File Handler - Frontend Integration
 * Connects to universal_file_handler.py backend
 * 
 * Usage:
 * 1. Start Python backend: python universal_file_handler.py
 * 2. Include this script in your HTML
 * 3. Call UniversalFileHandler.upload(file) to upload any file
 * 4. Call UniversalFileHandler.preview(filename) to get preview
 */

const UniversalFileHandler = {
  // Configuration
  apiUrl: 'http://localhost:5000/api',  // Change to your server URL
  
  /**
   * Upload any file to backend
   * Returns: {filename, size, extension, category, preview_available, ...}
   */
  async upload(file) {
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const response = await fetch(`${this.apiUrl}/upload`, {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) throw new Error('Upload failed');
      return await response.json();
    } catch (error) {
      console.error('Upload error:', error);
      throw error;
    }
  },

  /**
   * Get file metadata
   */
  async getFileInfo(filename) {
    try {
      const response = await fetch(`${this.apiUrl}/file-info/${encodeURIComponent(filename)}`);
      if (!response.ok) throw new Error('File not found');
      return await response.json();
    } catch (error) {
      console.error('Error getting file info:', error);
      throw error;
    }
  },

  /**
   * Get preview for file
   * Returns preview data based on file type
   */
  async preview(filename) {
    try {
      const response = await fetch(`${this.apiUrl}/preview/${encodeURIComponent(filename)}`);
      if (!response.ok) throw new Error('Preview failed');
      return await response.json();
    } catch (error) {
      console.error('Preview error:', error);
      throw error;
    }
  },

  /**
   * View file directly (images, PDFs, etc)
   */
  viewUrl(filename) {
    return `${this.apiUrl}/view/${encodeURIComponent(filename)}`;
  },

  /**
   * Download file
   */
  downloadUrl(filename) {
    return `${this.apiUrl}/download/${encodeURIComponent(filename)}`;
  },

  /**
   * Get supported file types
   */
  async getSupportedTypes() {
    try {
      const response = await fetch(`${this.apiUrl}/file-types`);
      if (!response.ok) throw new Error('Failed to get file types');
      return await response.json();
    } catch (error) {
      console.error('Error getting file types:', error);
      throw error;
    }
  },

  /**
   * Health check
   */
  async health() {
    try {
      const response = await fetch(`${this.apiUrl.replace('/api', '')}/health`);
      return response.ok;
    } catch {
      return false;
    }
  },

  /**
   * Handle file upload with universal viewer fallback
   */
  async handleUpload(file, onSuccess, onError) {
    try {
      // First backend upload
      const fileInfo = await this.upload(file);
      console.log('File uploaded:', fileInfo);
      
      // Try preview
      const preview = await this.preview(fileInfo.filename);
      fileInfo.preview = preview;
      
      if (onSuccess) onSuccess(fileInfo);
      return fileInfo;
    } catch (error) {
      console.error('Upload/preview error:', error);
      
      // Fallback: use browser File API (works without backend)
      const fallbackInfo = {
        filename: file.name,
        size: file.size,
        extension: file.name.split('.').pop().toLowerCase(),
        file: file,  // Keep original File object
        preview_available: this.canPreviewInBrowser(file.type),
        backend_error: error.message
      };
      
      if (onError) onError(fallbackInfo);
      return fallbackInfo;
    }
  },

  /**
   * Check if browser can preview file type without backend
   */
  canPreviewInBrowser(mimeType) {
    const previewable = [
      'image/',
      'text/plain',
      'text/html',
      'application/json',
      'application/xml',
      'application/pdf'
    ];
    return previewable.some(type => mimeType.startsWith(type));
  },

  /**
   * Render generic viewer for any file
   * Works with or without backend
   */
  renderGenericViewer(container, fileInfo) {
    const isBackendFile = fileInfo.filename && !fileInfo.file;
    const downloadUrl = isBackendFile 
      ? this.downloadUrl(fileInfo.filename)
      : URL.createObjectURL(fileInfo.file);
    
    const filename = fileInfo.filename || fileInfo.file.name;
    const ext = fileInfo.extension.toUpperCase();
    
    container.innerHTML = `
      <div style="padding:3rem;text-align:center;color:#333;font-family:sans-serif;">
        <div style="font-size:4rem;margin-bottom:1rem;opacity:0.6;">📦</div>
        <p style="font-size:1.3rem;font-weight:600;margin-bottom:0.5rem;">File Preview</p>
        <p style="margin-bottom:0.3rem;color:#666;">${filename}</p>
        <p style="font-size:0.9rem;color:#999;">Format: <code style="background:#f0f0f0;padding:2px 6px;border-radius:3px;">${ext}</code></p>
        <p style="font-size:0.85rem;color:#999;margin-top:1rem;">
          Preview not available for this file type
        </p>
        <a href="${downloadUrl}" download="${filename}" style="
          margin-top:1.5rem;
          display:inline-block;
          padding:0.8rem 2rem;
          background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);
          color:white;
          border-radius:8px;
          text-decoration:none;
          font-weight:600;
          cursor:pointer;
          transition:transform 0.2s;
        " onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
          ⬇️ Download ${filename}
        </a>
      </div>
    `;
  }
};

/**
 * Example usage:
 * 
 * // Check backend health
 * if (await UniversalFileHandler.health()) {
 *   console.log('Backend available');
 * }
 * 
 * // Handle file upload with fallback
 * fileInput.addEventListener('change', async (e) => {
 *   const file = e.target.files[0];
 *   const info = await UniversalFileHandler.handleUpload(file,
 *     (fileInfo) => {
 *       console.log('Success:', fileInfo);
 *     },
 *     (fallbackInfo) => {
 *       console.log('Using browser fallback:', fallbackInfo);
 *     }
 *   );
 * });
 * 
 * // Render generic viewer
 * UniversalFileHandler.renderGenericViewer(
 *   document.getElementById('viewer'),
 *   { filename: 'document.xyz', extension: 'xyz', size: 1024 }
 * );
 */
