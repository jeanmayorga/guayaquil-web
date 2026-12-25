"use client";
import { useEffect, useRef, useState } from "react";
export function Scan({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, set] = useState("");
  useEffect(() => {
    let stream: MediaStream | undefined,
      timer = 0,
      alive = true;
    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
      clearTimeout(timer);
    }
    async function start() {
      try {
        const jsQR = (await import("jsqr")).default;
        if (!alive) return;
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
        });
        if (!video.current || !alive) return stop();
        const v = video.current;
        v.srcObject = stream;
        await v.play();
        const canvas = document.createElement("canvas"),
          ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        const read = () => {
          if (!alive) return;
          if (v.videoWidth && v.readyState >= 2) {
            canvas.width = Math.min(640, v.videoWidth);
            canvas.height = Math.round(
              (canvas.width * v.videoHeight) / v.videoWidth,
            );
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
            const qr = jsQR(
              ctx.getImageData(0, 0, canvas.width, canvas.height).data,
              canvas.width,
              canvas.height,
            );
            if (qr && /^[A-F0-9]{12}$/.test(qr.data)) {
              stop();
              onCode(qr.data);
              return;
            }
          }
          timer = window.setTimeout(read, 180);
        };
        read();
      } catch {
        stop();
        if (alive)
          set("No pudimos usar la cámara. Escribe el código del pase.");
      }
    }
    void start();
    return () => {
      alive = false;
      stop();
    };
  }, [onCode]);
  return error ? (
    <p role="alert">{error}</p>
  ) : (
    <video
      ref={video}
      playsInline
      muted
      aria-label="Apunta la cámara al pase QR"
      className="my-3 max-h-64 w-full rounded-xl"
    />
  );
}
