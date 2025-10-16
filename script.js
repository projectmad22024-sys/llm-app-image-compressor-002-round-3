const folderInput = document.getElementById('folderInput');
const startBtn = document.getElementById('startBtn');
const outputDiv = document.getElementById('output');

startBtn.onclick = () => {
  const files = folderInput.files;
  if (!files.length) {
    alert('Please select a folder with images.');
    return;
  }
  outputDiv.textContent = '';
  processFiles(Array.from(files));
};

async function processFiles(fileList) {
  const imageFiles = fileList.filter(f => /\.(png|jpe?g)$/i.test(f.name));
  if (!imageFiles.length) {
    outputDiv.textContent = 'No PNG/JPG images found in the selected folder.';
    return;
  }
  for (const file of imageFiles) {
    await compressImage(file);
  }
}

async function compressImage(file) {
  const reader = new FileReader();
  reader.onload = async (e) => {
    const imgBlob = new Blob([e.target.result], { type: file.type });
    const imgURL = URL.createObjectURL(imgBlob);
    const img = new Image();
    img.src = imgURL;
    await img.decode();

    const beforeSize = file.size;
    outputDiv.textContent += `Processing: ${file.name} (Before: ${beforeSize} bytes)\n`;

    // Use Canvas to re-encode image preserving at least 85% quality
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    const qualityLevels = [0.85, 0.95, 1.0]; // try different qualities
    let compressedBlob = null;
    let finalQuality = 0.85;
    for (const q of qualityLevels) {
      const mimeType = file.type;
      const dataURL = canvas.toDataURL(mimeType, q);
      const blob = dataURItoBlob(dataURL);
      if (blob.size <= beforeSize * 0.85 || q === 1.0) {
        compressedBlob = blob;
        finalQuality = q;
        if (blob.size <= beforeSize * 0.85) break;
      }
    }

    const compressedSize = compressedBlob.size;
    // Save the compressed image
    const compressedFileName = `compressed_${file.name}`;
    // Trigger download
    const downloadLink = document.createElement('a');
    downloadLink.href = URL.createObjectURL(compressedBlob);
    downloadLink.download = compressedFileName;
    downloadLink.click();

    outputDiv.textContent += `Compressed: ${compressedFileName} (Size: ${compressedSize} bytes, saved ${(beforeSize - compressedSize)} bytes)\n\n`;
    URL.revokeObjectURL(imgURL);
  };
  reader.readAsArrayBuffer(file);
}

function dataURItoBlob(dataURI) {
  const byteString = atob(dataURI.split(',')[1]);
  const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeString });
}
