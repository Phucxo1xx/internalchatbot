import React, { useState, useEffect, useRef } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, RotateCw, Move, Scissors, RefreshCw } from 'lucide-react';

const WORKSPACE_SIZE = 280;
const CROP_SIZE = 220;
const OUTPUT_SIZE = 512;

const CROP_MODAL_TEXT = {
  vi: {
    title: 'Chỉnh sửa & Cắt Logo',
    closeLabel: 'Đóng trình chỉnh sửa logo',
    loadError: 'Không tải được ảnh logo. Vui lòng kiểm tra lại URL hoặc tải ảnh từ máy.',
    imageAlt: 'Chỉnh sửa logo',
    dragHint: 'Kéo ảnh trực tiếp để căn vị trí, cuộn chuột hoặc dùng thanh trượt để phóng to/thu nhỏ',
    zoomLabel: 'Thu phóng (Zoom)',
    zoomOut: 'Thu nhỏ',
    zoomSliderLabel: 'Mức thu phóng logo',
    zoomIn: 'Phóng to',
    rotateLabel: 'Xoay góc (Rotate)',
    rotateLeft90: 'Xoay trái 90°',
    rotateSliderLabel: 'Góc xoay logo',
    rotateRight90: 'Xoay phải 90°',
    cropBgLabel: 'Nền vùng cắt:',
    bgWhite: 'Trắng',
    bgDark: 'Tối',
    bgTransparent: 'Trong suốt',
    resetBtn: 'Đặt lại',
    corsFallbackNote: 'Ảnh từ URL ngoài chặn xuất file trực tiếp — đã áp dụng vị trí/zoom/xoay.',
    cancelBtn: 'Hủy',
    applyBtn: 'Cắt & Áp dụng Logo',
    applyingBtn: 'Đang cắt & tải lên...',
  },
  en: {
    title: 'Edit & Crop Logo',
    closeLabel: 'Close logo editor',
    loadError: 'Unable to load logo image. Please check the URL or upload an image from your device.',
    imageAlt: 'Edit logo',
    dragHint: 'Drag the image to reposition, scroll or use the slider to zoom in/out',
    zoomLabel: 'Zoom',
    zoomOut: 'Zoom out',
    zoomSliderLabel: 'Logo zoom level',
    zoomIn: 'Zoom in',
    rotateLabel: 'Rotation',
    rotateLeft90: 'Rotate left 90°',
    rotateSliderLabel: 'Logo rotation angle',
    rotateRight90: 'Rotate right 90°',
    cropBgLabel: 'Crop background:',
    bgWhite: 'White',
    bgDark: 'Dark',
    bgTransparent: 'Transparent',
    resetBtn: 'Reset',
    corsFallbackNote: 'External URL blocks direct export (CORS) — saved position, zoom, and rotation instead.',
    cancelBtn: 'Cancel',
    applyBtn: 'Crop & Apply Logo',
    applyingBtn: 'Cropping & uploading...',
  },
  de: {
    title: 'Logo bearbeiten & zuschneiden',
    closeLabel: 'Logo-Editor schließen',
    loadError: 'Logo konnte nicht geladen werden. Bitte URL prüfen oder Bild vom Gerät hochladen.',
    imageAlt: 'Logo bearbeiten',
    dragHint: 'Bild zum Positionieren ziehen, scrollen oder Regler zum Zoomen nutzen',
    zoomLabel: 'Zoom',
    zoomOut: 'Verkleinern',
    zoomSliderLabel: 'Logo-Zoomstufe',
    zoomIn: 'Vergrößern',
    rotateLabel: 'Drehung',
    rotateLeft90: 'Um 90° nach links drehen',
    rotateSliderLabel: 'Logo-Drehwinkel',
    rotateRight90: 'Um 90° nach rechts drehen',
    cropBgLabel: 'Hintergrund:',
    bgWhite: 'Weiß',
    bgDark: 'Dunkel',
    bgTransparent: 'Transparent',
    resetBtn: 'Zurücksetzen',
    corsFallbackNote: 'Externe URL blockiert direkten Export (CORS) — Position, Zoom und Drehung wurden direkt gespeichert.',
    cancelBtn: 'Abbrechen',
    applyBtn: 'Zuschneiden & anwenden',
    applyingBtn: 'Zuschneiden & hochladen...',
  },
};

export default function LogoCropModal({
  isOpen,
  imageUrl,
  initialTransform,
  lang = 'vi',
  onClose,
  onApplyCroppedBlob,
  onApplyTransformFallback,
}) {
  const txt = CROP_MODAL_TEXT[lang] || CROP_MODAL_TEXT.vi;
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [imgMeta, setImgMeta] = useState({ width: 0, height: 0, loaded: false, error: false, corsOk: true });
  const [isDragging, setIsDragging] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const dragStartRef = useRef({ pointerX: 0, pointerY: 0, startX: 0, startY: 0 });
  const imgRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setOffsetX(initialTransform?.x || 0);
    setOffsetY(initialTransform?.y || 0);
    setZoom(initialTransform?.zoom || 1);
    setRotation(initialTransform?.rotation || 0);
    setBgColor('#ffffff');
    setStatusNote('');
    setImgMeta({ width: 0, height: 0, loaded: false, error: false, corsOk: true });
  }, [isOpen, imageUrl, initialTransform]);

  if (!isOpen || !imageUrl) return null;

  const baseScale = imgMeta.width && imgMeta.height
    ? Math.max(CROP_SIZE / imgMeta.width, CROP_SIZE / imgMeta.height)
    : 1;

  const drawWidth = imgMeta.width * baseScale;
  const drawHeight = imgMeta.height * baseScale;

  const handleImageLoad = (e) => {
    const el = e.currentTarget;
    setImgMeta((prev) => ({
      ...prev,
      width: el.naturalWidth || 220,
      height: el.naturalHeight || 220,
      loaded: true,
      error: false,
    }));
  };

  const handleImageError = () => {
    if (imgMeta.corsOk) {
      // Thử tải lại không kèm crossOrigin nếu máy chủ ảnh ngoài không hỗ trợ CORS
      setImgMeta({ width: 0, height: 0, loaded: false, error: false, corsOk: false });
    } else {
      setImgMeta({ width: 0, height: 0, loaded: false, error: true, corsOk: false });
    }
  };

  const handlePointerDown = (e) => {
    if (!imgMeta.loaded) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: offsetX,
      startY: offsetY,
    };
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffsetX(Math.round(Math.max(-220, Math.min(220, dragStartRef.current.startX + dx))));
    setOffsetY(Math.round(Math.max(-220, Math.min(220, dragStartRef.current.startY + dy))));
  };

  const handlePointerUp = (e) => {
    if (!isDragging) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setIsDragging(false);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((prev) => Number(Math.max(0.5, Math.min(3, prev + delta)).toFixed(2)));
  };

  const handleReset = () => {
    setOffsetX(0);
    setOffsetY(0);
    setZoom(1);
    setRotation(0);
    setStatusNote('');
  };

  const rotateBy = (deg) => {
    setRotation((prev) => {
      let next = prev + deg;
      if (next > 180) next -= 360;
      if (next < -180) next += 360;
      return next;
    });
  };

  const handleApply = async () => {
    if (!imgMeta.loaded || !imgRef.current) return;
    setIsExporting(true);
    setStatusNote('');

    const fallbackPayload = {
      x: Math.round((offsetX / CROP_SIZE) * 100),
      y: Math.round((offsetY / CROP_SIZE) * 100),
      zoom,
      rotation,
    };

    try {
      if (!imgMeta.corsOk) {
        onApplyTransformFallback(fallbackPayload);
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');

      if (bgColor !== 'transparent') {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      }

      const ratio = OUTPUT_SIZE / CROP_SIZE;
      ctx.save();
      ctx.translate(OUTPUT_SIZE / 2 + offsetX * ratio, OUTPUT_SIZE / 2 + offsetY * ratio);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);
      const outW = drawWidth * ratio;
      const outH = drawHeight * ratio;
      ctx.drawImage(imgRef.current, -outW / 2, -outH / 2, outW, outH);
      ctx.restore();

      const blob = await new Promise((resolve, reject) => {
        try {
          canvas.toBlob((result) => {
            if (result) resolve(result);
            else reject(new Error('Không thể xuất ảnh cắt từ canvas'));
          }, 'image/png');
        } catch (err) {
          reject(err);
        }
      });

      await onApplyCroppedBlob(blob);
    } catch {
      // Nếu ảnh từ URL ngoài chặn CORS khi xuất canvas, lưu vị trí/zoom/xoay trực tiếp
      setStatusNote(txt.corsFallbackNote);
      onApplyTransformFallback(fallbackPayload);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/65 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logo-crop-modal-title"
        className="bg-white rounded-2xl w-full max-w-lg max-h-[92dvh] overflow-y-auto shadow-2xl border border-slate-200"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scissors className="w-5 h-5 text-[#1456F0]" />
            <h3 id="logo-crop-modal-title" className="font-bold text-slate-800 text-base">
              {txt.title}
            </h3>
          </div>
          <button
            type="button"
            aria-label={txt.closeLabel}
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Vùng kéo thả & khung cắt hình tròn */}
          <div className="flex flex-col items-center">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              style={{
                width: `${WORKSPACE_SIZE}px`,
                height: `${WORKSPACE_SIZE}px`,
                backgroundColor: bgColor === 'transparent' ? '#e2e8f0' : bgColor,
                backgroundImage:
                  bgColor === 'transparent'
                    ? 'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)'
                    : 'none',
                backgroundSize: '16px 16px',
                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              }}
              className={`relative rounded-2xl overflow-hidden select-none touch-none border border-slate-300 flex items-center justify-center ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {imgMeta.error ? (
                <div className="text-xs text-rose-600 px-4 text-center">
                  {txt.loadError}
                </div>
              ) : (
                <img
                  ref={imgRef}
                  src={imageUrl}
                  alt={txt.imageAlt}
                  crossOrigin={imgMeta.corsOk ? 'anonymous' : undefined}
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                  draggable={false}
                  style={{
                    width: imgMeta.loaded ? `${drawWidth}px` : 'auto',
                    height: imgMeta.loaded ? `${drawHeight}px` : 'auto',
                    maxWidth: 'none',
                    transform: `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="pointer-events-none select-none"
                />
              )}

              {/* Lớp phủ tối bên ngoài vòng tròn cắt */}
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div
                  style={{
                    width: `${CROP_SIZE}px`,
                    height: `${CROP_SIZE}px`,
                    boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.58)',
                  }}
                  className="rounded-full border-2 border-white/90 relative"
                >
                  {/* Lưới căn giữa nhẹ khi kéo */}
                  <div className="absolute inset-0 rounded-full overflow-hidden opacity-35">
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/80" />
                    <div className="absolute top-1/2 left-0 right-0 h-px bg-white/80" />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Move className="w-3.5 h-3.5 text-[#1456F0]" />
              <span>{txt.dragHint}</span>
            </div>
          </div>

          {/* Điều khiển Zoom, Xoay & Nền */}
          <div className="space-y-3.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
            {/* Zoom */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                <span>{txt.zoomLabel}</span>
                <span className="font-mono text-[#1456F0] font-semibold tabular-nums">{Math.round(zoom * 100)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={txt.zoomOut}
                  onClick={() => setZoom((z) => Number(Math.max(0.5, z - 0.1).toFixed(2)))}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  aria-label={txt.zoomSliderLabel}
                  min="0.5"
                  max="3"
                  step="0.05"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="flex-1 accent-[#1456F0] cursor-pointer"
                />
                <button
                  type="button"
                  aria-label={txt.zoomIn}
                  onClick={() => setZoom((z) => Number(Math.min(3, z + 0.1).toFixed(2)))}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Xoay */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                <span>{txt.rotateLabel}</span>
                <span className="font-mono text-[#1456F0] font-semibold tabular-nums">{rotation}°</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={txt.rotateLeft90}
                  title={txt.rotateLeft90}
                  onClick={() => rotateBy(-90)}
                  className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> -90°
                </button>
                <input
                  type="range"
                  aria-label={txt.rotateSliderLabel}
                  min="-180"
                  max="180"
                  step="1"
                  value={rotation}
                  onChange={(e) => setRotation(parseInt(e.target.value, 10))}
                  className="flex-1 accent-[#1456F0] cursor-pointer"
                />
                <button
                  type="button"
                  aria-label={txt.rotateRight90}
                  title={txt.rotateRight90}
                  onClick={() => rotateBy(90)}
                  className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  +90° <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Màu nền cắt + Đặt lại */}
            <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-slate-600">{txt.cropBgLabel}</span>
                {[
                  { label: txt.bgWhite, value: '#ffffff' },
                  { label: txt.bgDark, value: '#0f172a' },
                  { label: txt.bgTransparent, value: 'transparent' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setBgColor(opt.value)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                      bgColor === opt.value
                        ? 'bg-[#1456F0] text-white border-[#1456F0]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-medium text-slate-600 hover:text-indigo-600 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> {txt.resetBtn}
              </button>
            </div>
          </div>

          {statusNote && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {statusNote}
            </p>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer"
          >
            {txt.cancelBtn}
          </button>
          <button
            type="button"
            disabled={!imgMeta.loaded || isExporting}
            onClick={handleApply}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-[#1456F0] hover:bg-[#0F46C8] disabled:bg-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Scissors className="w-4 h-4" />
            <span>{isExporting ? txt.applyingBtn : txt.applyBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
