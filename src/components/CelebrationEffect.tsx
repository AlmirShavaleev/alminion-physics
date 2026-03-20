import { useEffect, useState } from "react";
import { CheckCircle2, Star, Sparkles } from "lucide-react";

interface CelebrationEffectProps {
  show: boolean;
  onComplete?: () => void;
}

export function CelebrationEffect({ show, onComplete }: CelebrationEffectProps) {
  const [visible, setVisible] = useState(false);
  const [confetti, setConfetti] = useState<Array<{ id: number; left: number; delay: number; color: string }>>([]);

  useEffect(() => {
    if (show) {
      setVisible(true);
      
      // Play celebration sound
      const audio = new Audio("/sounds/celebration.mp3");
      audio.volume = 0.5;
      audio.play().catch(() => {
        // Ignore autoplay errors
      });
      
      // Generate confetti particles
      const particles = Array.from({ length: 50 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        color: [
          "hsl(var(--primary))",
          "hsl(45, 100%, 60%)",
          "hsl(280, 70%, 60%)",
          "hsl(160, 70%, 50%)",
          "hsl(340, 80%, 60%)",
        ][Math.floor(Math.random() * 5)],
      }));
      setConfetti(particles);

      const timer = setTimeout(() => {
        setVisible(false);
        onComplete?.();
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {/* Confetti particles */}
      {confetti.map((particle) => (
        <div
          key={particle.id}
          className="absolute w-3 h-3 rounded-sm animate-confetti"
          style={{
            left: `${particle.left}%`,
            top: "-20px",
            backgroundColor: particle.color,
            animationDelay: `${particle.delay}s`,
          }}
        />
      ))}

      {/* Center celebration */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="animate-celebration-pop bg-card border border-border rounded-2xl p-8 shadow-2xl flex flex-col items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 animate-ping-slow">
              <CheckCircle2 className="h-16 w-16 text-primary/30" />
            </div>
            <CheckCircle2 className="h-16 w-16 text-primary" />
          </div>
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-500 animate-star-spin" />
            <h2 className="text-xl font-bold text-foreground">Отлично!</h2>
            <Star className="h-5 w-5 text-yellow-500 animate-star-spin" style={{ animationDelay: "0.2s" }} />
          </div>
          <p className="text-muted-foreground text-center">
            Тема успешно пройдена! 🎉
          </p>
          <div className="flex gap-1">
            <Sparkles className="h-4 w-4 text-primary animate-sparkle" />
            <Sparkles className="h-4 w-4 text-yellow-500 animate-sparkle" style={{ animationDelay: "0.1s" }} />
            <Sparkles className="h-4 w-4 text-primary animate-sparkle" style={{ animationDelay: "0.2s" }} />
          </div>
        </div>
      </div>
    </div>
  );
}
