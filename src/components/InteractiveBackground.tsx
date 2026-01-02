'use client';

import React, { useEffect, useRef } from 'react';

export const InteractiveBackground: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = window.innerWidth;
        let height = window.innerHeight;
        let animationFrameId: number;

        const colors = ['#ec4899', '#8b5cf6', '#3b82f6']; // Pink, Violet, Blue

        interface Particle {
            x: number;
            y: number;
            radius: number;
            color: string;
            vx: number;
            vy: number;
            originalX: number;
            originalY: number;
        }

        const particles: Particle[] = [];
        const particleCount = 25; // Fewer particles for cleaner look

        for (let i = 0; i < particleCount; i++) {
            const x = Math.random() * width;
            const y = Math.random() * height;
            particles.push({
                x,
                y,
                originalX: x,
                originalY: y,
                radius: Math.random() * 500 + 400, // Larger radius for morphing mesh
                color: colors[i % colors.length],
                vx: (Math.random() - 0.5) * 0.2, // Extremely slow
                vy: (Math.random() - 0.5) * 0.2,
            });
        }

        const mouse = { x: -1000, y: -1000 };
        let time = 0;

        const handleResize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
        };

        const handleMouseMove = (e: MouseEvent) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        };

        window.addEventListener('resize', handleResize);
        window.addEventListener('mousemove', handleMouseMove);
        handleResize();

        const animate = () => {
            time += 0.002; // Very slow time progression

            // Absolute black background to prevent grey frames
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, width, height);

            ctx.globalCompositeOperation = 'screen';
            ctx.filter = 'blur(100px)';

            particles.forEach((p, i) => {
                // Seamless circular motion using sin/cos based on time and index
                const offsetX = Math.sin(time + i) * 150;
                const offsetY = Math.cos(time * 0.8 + i) * 150;

                const currentX = p.originalX + offsetX;
                const currentY = p.originalY + offsetY;

                // Subtle mouse reaction
                const dx = mouse.x - currentX;
                const dy = mouse.y - currentY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const maxDist = 500;

                let drawX = currentX;
                let drawY = currentY;

                if (dist < maxDist) {
                    const force = (maxDist - dist) / maxDist;
                    drawX -= dx * force * 0.1;
                    drawY -= dy * force * 0.1;
                }

                ctx.beginPath();
                const gradient = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, p.radius);
                gradient.addColorStop(0, p.color + '88'); // Vivid 50% opacity
                gradient.addColorStop(0.5, p.color + '22'); // Soft falloff
                gradient.addColorStop(1, 'transparent');
                ctx.fillStyle = gradient;
                ctx.arc(drawX, drawY, p.radius, 0, Math.PI * 2);
                ctx.fill();
            });

            animationFrameId = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handleMouseMove);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 z-0 pointer-events-none"
            style={{ filter: 'contrast(1.2) brightness(0.8)' }}
        />
    );
};
