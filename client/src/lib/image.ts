/** Ridimensiona la foto nel browser: 900px (grande) e 240px quadrata (miniatura). */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Non riesco a leggere questa foto. Prova con un'altra."));
    };
    img.src = url;
  });
}

function encode(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL("image/webp", quality);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", quality);
}

export async function prepareImage(file: File): Promise<{ full: string; thumb: string }> {
  if (!file.type.startsWith("image/")) throw new Error("Seleziona un file immagine.");
  const img = await loadImage(file);
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  const scale = Math.min(1, 900 / Math.max(w, h));
  const full = document.createElement("canvas");
  full.width = Math.round(w * scale);
  full.height = Math.round(h * scale);
  full.getContext("2d")!.drawImage(img, 0, 0, full.width, full.height);

  const side = Math.min(w, h);
  const thumb = document.createElement("canvas");
  thumb.width = thumb.height = 240;
  thumb.getContext("2d")!.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 240, 240);

  let fullData = encode(full, 0.8);
  if (fullData.length > 560_000) fullData = encode(full, 0.6);
  return { full: fullData, thumb: encode(thumb, 0.78) };
}
