/** Generator kartu polaroid siap bagikan/unduh (canvas). */
import type { Memory } from "../data";
import { formatDate } from "../data";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function makePolaroid(memory: Memory): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Latar kertas
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(0, 0, W, H);

  // Bintik halus
  ctx.fillStyle = "rgba(59,47,42,0.05)";
  for (let y = 0; y < H; y += 26)
    for (let x = 0; x < W; x += 26) {
      ctx.beginPath();
      ctx.arc(x, y, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

  // Foto
  const img = await loadImage(memory.src);
  const pad = 70;
  const imgSize = W - pad * 2;
  const imgY = pad;
  ctx.save();
  ctx.shadowColor = "rgba(59,47,42,0.25)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#e7ddcd";
  ctx.fillRect(pad, imgY, imgSize, imgSize);
  ctx.restore();
  const scale = Math.max(imgSize / img.width, imgSize / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, imgY, imgSize, imgSize);
  ctx.clip();
  ctx.drawImage(img, pad + (imgSize - dw) / 2, imgY + (imgSize - dh) / 2, dw, dh);
  ctx.restore();

  // Pita
  ctx.save();
  ctx.translate(W / 2, imgY - 14);
  ctx.rotate(-0.05);
  ctx.fillStyle = "rgba(240,220,170,0.85)";
  ctx.fillRect(-110, -22, 220, 44);
  ctx.restore();

  // Judul tangan
  ctx.fillStyle = "#3b2f2a";
  ctx.textAlign = "center";
  ctx.font = "700 84px Caveat, cursive";
  ctx.fillText(memory.title, W / 2, imgY + imgSize + 110, W - pad * 2);

  ctx.font = "500 34px Inter, sans-serif";
  ctx.fillStyle = "#78716c";
  ctx.fillText(
    `${formatDate(memory.date)}${memory.location ? " · " + memory.location : ""}`,
    W / 2,
    imgY + imgSize + 165
  );

  // Kaki kartu
  ctx.font = "italic 600 40px 'Playfair Display', serif";
  ctx.fillStyle = "#c8553d";
  ctx.fillText("marmir_life 💌 Mario & Miranda", W / 2, H - 70);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal membuat kartu"))), "image/png")
  );
}

export async function sharePolaroid(memory: Memory): Promise<"shared" | "downloaded"> {
  const blob = await makePolaroid(memory);
  const file = new File([blob], `marmir_life-${memory.id}.png`, { type: "image/png" });
  const text = `“${memory.title}” — ${formatDate(memory.date)}${memory.location ? ` di ${memory.location}` : ""}. Dari marmir_life 💌 Mario & Miranda`;
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    await nav.share({ files: [file], text, title: memory.title });
    return "shared";
  }
  if (nav.share) {
    await nav.share({ text, title: memory.title });
    return "shared";
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  URL.revokeObjectURL(a.href);
  return "downloaded";
}

export async function downloadPolaroid(memory: Memory) {
  const blob = await makePolaroid(memory);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `marmir_life-${memory.id}.png`;
  a.click();
  URL.revokeObjectURL(a.href);
}
