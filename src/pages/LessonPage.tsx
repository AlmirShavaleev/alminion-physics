import { useParams, Link } from "react-router-dom";
import { PageWrapper } from "@/components/PageWrapper";
import { useLesson, useLessons, getStorageUrl } from "@/hooks/useLessons";
import { getSectionMeta, SECTIONS } from "@/data/sections";
import { FileText, BookOpen, Download, ClipboardList, ArrowLeft, ArrowRight, PlayCircle, CheckSquare, PartyPopper, Lock, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProgress } from "@/hooks/useProgress";
import { useActivity } from "@/hooks/useActivity";
import { useHomeworkSubmission } from "@/hooks/useHomework";
import { HomeworkUpload } from "@/components/HomeworkUpload";
import { LessonStatusBadge } from "@/components/LessonStatusBadge";
import { CelebrationEffect } from "@/components/CelebrationEffect";
import { useMemo, useEffect, useState, useRef } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const LessonPage = () => {
  const { id } = useParams<{ id: string }>();
  const { data: lesson, isLoading } = useLesson(id);
  const { getLessonStatus, startLesson, refreshProgress } = useProgress();
  const { track } = useActivity();
  const { data: hwSubmission } = useHomeworkSubmission(id);
  const [showCelebration, setShowCelebration] = useState(false);
  const previousStatusRef = useRef<string | null>(null);

  // Track lesson open
  useEffect(() => {
    if (lesson?.id) {
      track({ eventType: "lesson_opened", entityType: "lesson", entityId: lesson.id, metadata: { section_number: lesson.section_number } });
    }
  }, [lesson?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Refresh progress when homework submission changes (trigger may have updated it)
  useEffect(() => {
    if (hwSubmission) {
      refreshProgress();
    }
  }, [hwSubmission?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Detect when status changes to 'completed' and show celebration
  const currentStatus = lesson ? getLessonStatus(lesson.id) : null;
  useEffect(() => {
    if (currentStatus === "completed" && previousStatusRef.current && previousStatusRef.current !== "completed") {
      setShowCelebration(true);
    }
    previousStatusRef.current = currentStatus;
  }, [currentStatus]);

  // Poll progress every 10s when lesson is not yet completed (to catch admin approval)
  useEffect(() => {
    if (!lesson?.id || currentStatus === "completed" || currentStatus === "not_started") return;
    const interval = setInterval(() => {
      refreshProgress();
    }, 10000);
    return () => clearInterval(interval);
  }, [lesson?.id, currentStatus, refreshProgress]);

  // Fetch all lessons in this section for navigation
  const { data: sectionLessons } = useLessons(lesson?.section_number);

  const { prevLesson, nextLesson, nextSection, currentIndex, totalLessons } = useMemo(() => {
    if (!lesson || !sectionLessons || sectionLessons.length === 0) {
      return { prevLesson: null, nextLesson: null, nextSection: null, currentIndex: 0, totalLessons: 0 };
    }
    const sorted = [...sectionLessons].sort((a, b) => a.sort_order - b.sort_order);
    const idx = sorted.findIndex((l) => l.id === lesson.id);
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const next = idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : null;

    const sectionNumbers = SECTIONS.map((s) => s.number as number).sort((a, b) => a - b);
    const secIdx = sectionNumbers.indexOf(lesson.section_number);
    const nextSec = secIdx >= 0 && secIdx < sectionNumbers.length - 1 ? sectionNumbers[secIdx + 1] : null;

    return { prevLesson: prev, nextLesson: next, nextSection: nextSec, currentIndex: idx + 1, totalLessons: sorted.length };
  }, [lesson, sectionLessons]);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-[60vh] text-muted-foreground">Загрузка...</div>;
  }

  if (!lesson) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-muted-foreground text-lg">Урок не найден</p>
        <Link to="/course"><Button variant="outline"><ArrowLeft className="mr-2 h-4 w-4" /> На главную</Button></Link>
      </div>
    );
  }

  const section = getSectionMeta(lesson.section_number);
  const lessonStatus = getLessonStatus(lesson.id);
  const pdfUrl = getStorageUrl(lesson.pdf_path);
  const theoryUrl = getStorageUrl(lesson.theory_path);
  const worksheetUrl = getStorageUrl(lesson.worksheet_path);
  const worksheetHwUrl = getStorageUrl(lesson.worksheet_hw_path);
  const solutionsHwUrl = getStorageUrl(lesson.solutions_hw_path);
  const nextSectionMeta = nextSection ? getSectionMeta(nextSection) : null;

  return (
    <>
      <CelebrationEffect show={showCelebration} onComplete={() => setShowCelebration(false)} />
      <PageWrapper className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6 flex-wrap">
        <Link to="/course" className="hover:text-foreground transition-colors">Главная</Link>
        <span>/</span>
        <Link to={`/section/${lesson.section_number}`} className="hover:text-foreground transition-colors flex items-center gap-1.5">
          {section && (
            <span className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold text-primary-foreground ${section.colorClass}`}>
              {section.number}
            </span>
          )}
          {section?.title}
        </Link>
      </div>

      {/* Title + status */}
      <div className="flex items-start gap-3 mb-3">
        <div className="mt-1 shrink-0">
          <LessonStatusBadge status={lessonStatus} compact />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">{lesson.title}</h1>
      </div>

      <div className="flex items-center gap-3 ml-9 mb-6">
        <LessonStatusBadge status={lessonStatus} />
        {lessonStatus === "not_started" && (
          <Button
            size="sm"
            onClick={() => {
              startLesson(lesson.id);
              track({ eventType: "lesson_started", entityType: "lesson", entityId: lesson.id, metadata: { section_number: lesson.section_number } });
            }}
            className="gap-1.5"
          >
            <Rocket className="h-3.5 w-3.5" /> Начать тему
          </Button>
        )}
      </div>

      <p className="text-muted-foreground leading-relaxed mb-8 ml-9">{lesson.description}</p>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 mb-10">
        {pdfUrl && (
          <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" className="gap-2"><FileText className="h-4 w-4" /> Конспект</Button>
          </a>
        )}
        {theoryUrl && (
          <a href={theoryUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" className="gap-2"><BookOpen className="h-4 w-4" /> Теория</Button>
          </a>
        )}
        {worksheetUrl && (
          <a href={worksheetUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" className="gap-2"><ClipboardList className="h-4 w-4" /> Рабочий лист</Button>
          </a>
        )}
        {solutionsHwUrl && (
          hwSubmission ? (
            <a href={solutionsHwUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="gap-2"><CheckSquare className="h-4 w-4" /> Решение ДЗ</Button>
            </a>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="inline-flex">
                  <Button variant="outline" className="gap-2 opacity-50 cursor-not-allowed pointer-events-none" disabled>
                    <Lock className="h-4 w-4" /> Решение ДЗ
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p>Загрузите выполненное ДЗ, чтобы открыть решение</p>
              </TooltipContent>
            </Tooltip>
          )
        )}
      </div>

      {/* Homework upload section */}
      {(worksheetHwUrl || lesson.worksheet_hw_path) && (
        <div className="mb-10">
          <h2 className="text-lg font-semibold text-foreground mb-4">Домашнее задание</h2>
          <HomeworkUpload lessonId={lesson.id} worksheetHwUrl={worksheetHwUrl} />
        </div>
      )}

      {/* Video */}
      {lesson.video_url ? (
        <>
          <div className="relative w-full rounded-xl overflow-hidden border border-border" style={{ paddingTop: '56.25%' }}>
            <iframe
              src={(() => {
                let url = lesson.video_url!;
                url = url.replace('/play/', '/embed/');
                url = url.replace(/[?&]autoplay=1/g, '').replace(/[?&]auto_play=true/g, '');
                const separator = url.includes('?') ? '&' : '?';
                url += `${separator}autoplay=false&preload=true&responsive=true`;
                return url;
              })()}
              title={lesson.title}
              className="absolute inset-0 w-full h-full"
              loading="lazy"
              allow="accelerometer; gyroscope; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              style={{ border: 'none' }}
            />
          </div>
          {window.location.hostname.includes('lovableproject.com') && (
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Видео может не воспроизводиться в preview из-за ограничений среды. Проверьте на{' '}
              <a href={`https://alminion.lovable.app/lesson/${lesson.id}`} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
                production сайте
              </a>.
            </p>
          )}
        </>
      ) : (
        <div className="w-full max-w-[900px] mx-auto rounded-xl border border-border bg-secondary flex flex-col items-center justify-center text-muted-foreground" style={{ aspectRatio: '16 / 9' }}>
          <PlayCircle className="h-12 w-12 mb-3 opacity-30" />
          <p className="text-sm">Видео скоро будет добавлено</p>
        </div>
      )}

      {/* Navigation */}
      <div className="mt-10 border-t border-border pt-8">
        {totalLessons > 0 && (
          <p className="text-sm text-muted-foreground text-center mb-4">
            Урок {currentIndex} из {totalLessons}
          </p>
        )}

        {nextLesson === null && !prevLesson ? null : nextLesson === null ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex items-center gap-2 text-primary">
              <PartyPopper className="h-6 w-6" />
              <p className="text-lg font-semibold">Вы прошли этот раздел!</p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
              {prevLesson && (
                <Link to={`/lesson/${prevLesson.id}`} className="w-full sm:w-auto">
                  <Button variant="outline" className="w-full gap-2">
                    <ArrowLeft className="h-4 w-4" /> Предыдущий урок
                  </Button>
                </Link>
              )}
              {nextSectionMeta && (
                <Link to={`/section/${nextSectionMeta.number}`} className="w-full sm:w-auto sm:ml-auto">
                  <Button className="w-full gap-2">
                    Перейти к разделу {nextSectionMeta.number} <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            {prevLesson ? (
              <Link to={`/lesson/${prevLesson.id}`}>
                <Button variant="outline" className="gap-2">
                  <ArrowLeft className="h-4 w-4" /> Предыдущий урок
                </Button>
              </Link>
            ) : (
              <div />
            )}
            {nextLesson && (
              <Link to={`/lesson/${nextLesson.id}`}>
                <Button variant="outline" className="gap-2">
                  Следующий урок <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        )}
      </div>
    </PageWrapper>
    </>
  );
};

export default LessonPage;
