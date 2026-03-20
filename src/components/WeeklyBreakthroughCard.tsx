import { Trophy, ArrowRight, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";

interface WeeklyBreakthroughProps {
  studentName?: string;
  topicsCount?: number;
  userTopicsCount?: number;
  targetTopicsCount?: number;
}

export const WeeklyBreakthroughCard = ({
  studentName = "Артур",
  topicsCount = 5,
  userTopicsCount = 2,
  targetTopicsCount = 5,
}: WeeklyBreakthroughProps) => {
  const remaining = Math.max(0, targetTopicsCount - userTopicsCount);
  const pct = targetTopicsCount > 0 ? Math.round((userTopicsCount / targetTopicsCount) * 100) : 0;
  const reached = remaining === 0;

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardContent className="p-5 space-y-4">
        {/* Main highlight */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            <h3 className="text-base font-bold text-foreground">Прорыв недели</h3>
          </div>

          <p className="text-sm text-foreground">
            <span className="font-semibold">{studentName}</span> прошёл{" "}
            <span className="font-semibold text-primary">{topicsCount} тем</span>{" "}
            за последние 7 дней.
          </p>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Спасибо тебе за старание, дисциплину и стремление к знаниям. Именно
            такие ученики показывают, что платформа действительно приносит пользу, и
            для нас это очень ценно.
          </p>
        </div>

        {/* Personal progress */}
        <div className="rounded-lg border border-border bg-background/60 p-4 space-y-2.5">
          <div className="flex items-center gap-1.5">
            <Target className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">Твой прогресс</span>
          </div>

          <p className="text-sm text-foreground">
            Ты прошёл <span className="font-semibold text-primary">{userTopicsCount} {pluralTopics(userTopicsCount)}</span> за 7 дней.
          </p>

          {!reached && (
            <p className="text-xs text-muted-foreground">
              До прорыва недели: ещё <span className="font-medium text-foreground">{remaining} {pluralTopics(remaining)}</span>.
            </p>
          )}

          <div className="space-y-1">
            <Progress value={pct} className="h-2" />
            <p className="text-[11px] text-muted-foreground text-right">
              {reached ? "🎉 Ты уже на вершине!" : "Ты уже близко 💪"}
            </p>
          </div>
        </div>

        <Link to="/course">
          <Button variant="outline" size="sm" className="mt-1 gap-1.5">
            Начать новую тему
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
};

function pluralTopics(n: number): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return "тем";
  if (last === 1) return "тему";
  if (last >= 2 && last <= 4) return "темы";
  return "тем";
}
