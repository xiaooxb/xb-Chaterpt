function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvg(svg, name = 'desain.svg') {
  saveBlob(new Blob([svg], { type: 'image/svg+xml' }), name);
}

export function downloadPng(svg, width, height, name = 'desain.png') {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error('PNG gagal dibuat.'));
        saveBlob(blob, name);
        resolve();
      }, 'image/png');
    };
    img.onerror = () => reject(new Error('Gambar gagal dimuat.'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
