import { useEffect, useRef, useState } from 'react';
import { TAU, normalizeAngle } from './wheelMath.js';

const COLORS = [
  '#ff6685', '#ff9e54', '#ffd15b', '#a8d95b', '#45c9aa', '#4bb7e8',
  '#7589f5', '#a17bea', '#d975c6', '#e87991', '#f0a85c', '#75cbb8',
];

function wrapText(context, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';

  words.forEach((word) => {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  });
  if (line) lines.push(line);

  if (lines.length > 3) {
    lines.length = 3;
    const last = lines[2];
    lines[2] = last.length > 7 ? `${last.slice(0, 6)}…` : `${last}…`;
  }
  return lines;
}

function getWheelLabel(activity, count) {
  if (count <= 16) return activity;
  const words = activity.split(/\s+/);
  if (words.length > 1) {
    const characters = count > 32 ? 1 : 3;
    return words.map((word) => `${word.slice(0, characters)}.`).join(' ');
  }
  const characters = count > 32 ? 3 : 6;
  return activity.length > characters ? `${activity.slice(0, characters)}…` : activity;
}

export default function CanvasWheel({ activities, rotation, spinning }) {
  const canvasRef = useRef(null);
  const [canvasSize, setCanvasSize] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const observer = new ResizeObserver((entries) => {
      const bounds = entries[0]?.contentRect;
      if (bounds) setCanvasSize(Math.min(bounds.width, bounds.height));
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    const bounds = canvas.getBoundingClientRect();
    const size = Math.max(1, Math.min(bounds.width, bounds.height));
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * pixelRatio);
    canvas.height = Math.round(size * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const center = size / 2;
    const radius = center - 8;
    const slice = TAU / activities.length;
    context.clearRect(0, 0, size, size);

    activities.forEach((activity, index) => {
      const start = rotation - Math.PI / 2 + index * slice;
      const end = start + slice;
      context.beginPath();
      context.moveTo(center, center);
      context.arc(center, center, radius, start, end);
      context.closePath();
      context.fillStyle = COLORS[index % COLORS.length];
      context.fill();
      context.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      context.lineWidth = Math.max(1, size * 0.004);
      context.stroke();

      const middle = start + slice / 2;
      const labelRadius = radius * 0.64;
      const chord = Math.max(12, 2 * labelRadius * Math.sin(slice / 2) * 0.76);
      const radialWidth = chord;
      const fontSize = Math.max(7, Math.min(13, 170 / activities.length, chord * 0.28));
      context.save();
      context.translate(center + labelRadius * Math.cos(middle), center + labelRadius * Math.sin(middle));
      context.rotate(middle);
      if (Math.cos(middle) < 0) context.rotate(Math.PI);
      context.fillStyle = '#fffdf8';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = `700 ${fontSize}px system-ui, sans-serif`;
      context.shadowColor = 'rgba(35, 18, 39, 0.35)';
      context.shadowBlur = 3;
      const lines = wrapText(context, getWheelLabel(activity, activities.length), radialWidth);
      const lineHeight = fontSize * 1.12;
      lines.forEach((line, lineIndex) => {
        context.fillText(
          line,
          0,
          (lineIndex - (lines.length - 1) / 2) * lineHeight,
          radialWidth,
        );
      });
      context.restore();
    });

    const hubRadius = Math.max(19, size * 0.105);
    context.beginPath();
    context.arc(center, center, hubRadius + 5, 0, TAU);
    context.fillStyle = 'rgba(35, 24, 47, 0.75)';
    context.fill();
    context.beginPath();
    context.arc(center, center, hubRadius, 0, TAU);
    const hubGradient = context.createRadialGradient(
      center - hubRadius * 0.35,
      center - hubRadius * 0.4,
      1,
      center,
      center,
      hubRadius,
    );
    hubGradient.addColorStop(0, '#fff0bd');
    hubGradient.addColorStop(1, '#ffbe50');
    context.fillStyle = hubGradient;
    context.fill();
    context.fillStyle = '#32243f';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `900 ${hubRadius * 0.64}px system-ui, sans-serif`;
    context.fillText('F', center, center + 1);

    context.save();
    context.translate(center, 5);
    context.beginPath();
    context.moveTo(-size * 0.037, 0);
    context.lineTo(0, size * 0.145);
    context.lineTo(size * 0.037, 0);
    context.closePath();
    context.fillStyle = '#fff4df';
    context.shadowColor = 'rgba(0, 0, 0, 0.4)';
    context.shadowBlur = 8;
    context.fill();
    context.restore();
  }, [activities, rotation, spinning, canvasSize]);

  return (
    <canvas
      ref={canvasRef}
      className={`wheel-canvas${spinning ? ' wheel-canvas-spinning' : ''}`}
      aria-label={`Activity wheel with ${activities.length} activities: ${activities.join(', ')}`}
    />
  );
}
