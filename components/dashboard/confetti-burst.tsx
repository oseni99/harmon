"use client"

import { useEffect, useState, useCallback, useId } from "react"

interface Particle {
  id: string
  x: number
  y: number
  rotation: number
  color: string
  size: number
  velocityX: number
  velocityY: number
  rotationSpeed: number
  opacity: number
  shape: "circle" | "rect" | "star"
}

const COLORS = [
  "hsl(340, 80%, 65%)",
  "hsl(40, 90%, 60%)",
  "hsl(200, 80%, 65%)",
  "hsl(145, 80%, 55%)",
  "hsl(280, 70%, 65%)",
  "hsl(20, 90%, 65%)",
]

const SHAPES: Particle["shape"][] = ["circle", "rect", "star"]

export function ConfettiBurst({ trigger }: { trigger: boolean }) {
  const [particles, setParticles] = useState<Particle[]>([])
  const uniqueId = useId()

  const generateParticles = useCallback(() => {
    const newParticles: Particle[] = []
    for (let i = 0; i < 24; i++) {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.6
      const speed = 2 + Math.random() * 4
      newParticles.push({
        id: `${uniqueId}-${i}`,
        x: 50,
        y: 50,
        rotation: Math.random() * 360,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: 4 + Math.random() * 5,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed - 2,
        rotationSpeed: (Math.random() - 0.5) * 15,
        opacity: 1,
        shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
      })
    }
    return newParticles
  }, [uniqueId])

  useEffect(() => {
    if (!trigger) return

    const initial = generateParticles()
    setParticles(initial)

    let frame: number
    let currentParticles = initial

    const animate = () => {
      currentParticles = currentParticles
        .map((p) => ({
          ...p,
          x: p.x + p.velocityX,
          y: p.y + p.velocityY,
          velocityY: p.velocityY + 0.15,
          velocityX: p.velocityX * 0.98,
          rotation: p.rotation + p.rotationSpeed,
          opacity: Math.max(0, p.opacity - 0.012),
        }))
        .filter((p) => p.opacity > 0)

      setParticles([...currentParticles])

      if (currentParticles.length > 0) {
        frame = requestAnimationFrame(animate)
      }
    }

    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [trigger, generateParticles])

  if (particles.length === 0) return null

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.shape === "rect" ? p.size * 0.6 : p.size,
            backgroundColor: p.shape !== "star" ? p.color : "transparent",
            borderRadius: p.shape === "circle" ? "50%" : p.shape === "rect" ? "1px" : undefined,
            transform: `rotate(${p.rotation}deg)`,
            opacity: p.opacity,
            ...(p.shape === "star" ? {
              width: 0,
              height: 0,
              borderLeft: `${p.size / 2}px solid transparent`,
              borderRight: `${p.size / 2}px solid transparent`,
              borderBottom: `${p.size}px solid ${p.color}`,
              backgroundColor: "transparent",
            } : {}),
          }}
        />
      ))}
    </div>
  )
}
