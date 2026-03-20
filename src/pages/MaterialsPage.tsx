import { useParams } from "react-router-dom";
import { PageWrapper } from "@/components/PageWrapper";
import { MATERIAL_CATEGORIES, SECTIONS } from "@/data/sections";
import { useMaterials, getMaterialUrl } from "@/hooks/useMaterials";
import { FileText, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

const MaterialsPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const category = MATERIAL_CATEGORIES.find((c) => c.slug === slug);
  const { data: materials, isLoading } = useMaterials(slug);

  if (!category) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4 text-center">
        <h1 className="text-xl font-bold text-foreground">Раздел не найден</h1>
      </div>
    );
  }

  const getMaterialsForSection = (sectionNumber: number) =>
    materials?.filter((m) => m.section_number === sectionNumber) ?? [];

  return (
    <PageWrapper className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex items-center gap-3 mb-8">
        <FileText className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">{category.title}</h1>
      </div>

      {isLoading && <p className="text-muted-foreground">Загрузка...</p>}

      <div className="space-y-4">
        {SECTIONS.filter((s) => s.group === "part2").map((section) => {
          const sectionMaterials = getMaterialsForSection(section.number);

          return (
            <div
              key={section.number}
              className="rounded-xl border border-border bg-card overflow-hidden card-hover"
            >
              <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/30">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded text-xs font-bold text-primary-foreground ${section.colorClass}`}
                >
                  {section.number}
                </span>
                <h2 className="font-semibold text-foreground">{section.title}</h2>
              </div>

              <div className="px-5 py-4">
                {sectionMaterials.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">
                    Материалы пока не добавлены
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {sectionMaterials.map((mat) => (
                      <Button
                        key={mat.id}
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        asChild
                      >
                        <a
                          href={getMaterialUrl(mat.file_path)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <FileText className="h-4 w-4 text-primary" />
                          {mat.title}
                          <ExternalLink className="h-3 w-3 text-muted-foreground" />
                        </a>
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </PageWrapper>
  );
};

export default MaterialsPage;
